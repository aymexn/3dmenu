import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { inspectGlbFile } from './inspect-glb.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const RAW_ASSETS_DIR = path.join(ROOT_DIR, 'raw-assets');
const WEB_MODELS_DIR = path.join(ROOT_DIR, 'apps', 'web', 'public', 'models');
const MANIFEST_PATH = path.join(ROOT_DIR, 'apps', 'web', 'src', 'data', 'asset-manifest.json');
const CATALOG_PATH = path.join(ROOT_DIR, 'apps', 'web', 'src', 'data', 'catalog.ts');

const MAX_OPTIMIZED_BYTES = 3 * 1024 * 1024; // 3 MB
const MAX_TRIANGLES = 60_000;
const MAX_TEXTURE_SIZE = 1024;

const args = new Set(process.argv.slice(2));
const INSPECT_ONLY = args.has('--inspect-only');
const STRICT = args.has('--strict');

/**
 * Product targets synced with apps/web/src/data/catalog.ts.
 * Kept explicitly readable by pure Node ESM without TypeScript transpilation.
 */
const EXPECTED_PRODUCTS = [
  {
    productId: 'pepsi-can',
    modelKey: 'pepsi',
    glbPath: '/models/pepsi.glb',
    usdzPath: '/models/pepsi.usdz',
    // Real uploaded 3DModel.glb is a 330 ml EU sleek Pepsi can (aspect ratio 2.45:1).
    // Standard EU sleek 330 ml can height is 0.146m (146mm), diameter ~0.058–0.060m.
    expectedDimensions: {
      width: 0.06,
      height: 0.146,
      depth: 0.059,
    },
    // Explicit, documented uniform scale correction applied ONLY to a temp copy
    // before optimization — raw-assets/pepsi.glb is NEVER modified.
    documentedScaleCorrection: {
      targetHeightMeters: 0.146,
      reason:
        'Photogrammetry scan exported at 0.8049m height (~5.51× real sleek 330 ml EU Pepsi can). Uniformly scaled to 0.146m height preserving exact 2.45:1 proportions and Y=0 origin.',
    },
  },
];

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function computeShortSha256(filePath) {
  const buffer = await fs.readFile(filePath);
  return crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 10);
}

function resolveGltfTransformEntry() {
  return path.join(ROOT_DIR, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
}

function runGltfTransform(cliArgs) {
  const entry = resolveGltfTransformEntry();
  return spawnSync(process.execPath, [entry, ...cliArgs], {
    cwd: ROOT_DIR,
    encoding: 'utf8',
    shell: false,
  });
}

function getCliVersion() {
  const res = runGltfTransform(['--version']);
  if (res.status !== 0) {
    return null;
  }
  return (res.stdout || '').trim() || 'unknown';
}

function getOptimizeHelp() {
  const res = runGltfTransform(['optimize', '--help']);
  if (res.status !== 0) {
    return '';
  }
  return `${res.stdout || ''}\n${res.stderr || ''}`;
}

function buildVerifiedOptimizeArgs(inputPath, outputPath, helpText) {
  const cliArgs = ['optimize', inputPath, outputPath];
  const applied = [];

  // Check each flag strictly against the installed @gltf-transform/cli help output.
  if (helpText.includes('--compress')) {
    cliArgs.push('--compress', 'meshopt');
    applied.push('meshopt-compression');
  }
  if (helpText.includes('--texture-compress')) {
    cliArgs.push('--texture-compress', 'webp');
    applied.push('webp-texture-compression');
  }
  if (helpText.includes('--texture-size')) {
    cliArgs.push('--texture-size', String(MAX_TEXTURE_SIZE));
    applied.push(`texture-resize-max-${MAX_TEXTURE_SIZE}px`);
  }
  if (helpText.includes('--simplify') && helpText.includes('false')) {
    cliArgs.push('--simplify', 'false');
    applied.push('geometry-preserved-no-simplify');
  }

  return { cliArgs, applied };
}

async function readExistingManifest() {
  if (!(await fileExists(MANIFEST_PATH))) {
    return {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      generator: 'scripts/process-assets.mjs',
      assets: {},
    };
  }
  const raw = await fs.readFile(MANIFEST_PATH, 'utf8');
  return JSON.parse(raw);
}

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function main() {
  console.log('=== Black & White Burger Mons — 3D Asset Pipeline ===');
  await fs.mkdir(RAW_ASSETS_DIR, { recursive: true });
  await fs.mkdir(WEB_MODELS_DIR, { recursive: true });

  // Verify catalog file exists
  if (!(await fileExists(CATALOG_PATH))) {
    console.warn(`[WARN] Catalog file not found at ${CATALOG_PATH}`);
  }

  const rawEntries = await fs.readdir(RAW_ASSETS_DIR, { withFileTypes: true });
  const rawGlbs = rawEntries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.glb'))
    .map((entry) => entry.name);

  console.log(`Raw directory: ${RAW_ASSETS_DIR}`);
  console.log(`Found ${rawGlbs.length} raw GLB file(s).`);

  const cliVersion = getCliVersion();
  const optimizeHelp = cliVersion ? getOptimizeHelp() : '';
  if (cliVersion) {
    console.log(`@gltf-transform/cli version: ${cliVersion}`);
  } else {
    console.warn('[WARN] @gltf-transform/cli binary not found in node_modules/.bin.');
  }

  const manifest = await readExistingManifest();
  const nextAssets = { ...(manifest.assets || {}) };

  let hasFatalError = false;
  let totalWarnings = 0;

  for (const product of EXPECTED_PRODUCTS) {
    const rawGlbPath = path.join(RAW_ASSETS_DIR, `${product.modelKey}.glb`);
    const rawUsdzPath = path.join(RAW_ASSETS_DIR, `${product.modelKey}.usdz`);
    const outGlbPath = path.join(WEB_MODELS_DIR, `${product.modelKey}.glb`);
    const outUsdzPath = path.join(WEB_MODELS_DIR, `${product.modelKey}.usdz`);

    const hasRawGlb = await fileExists(rawGlbPath);
    const hasRawUsdz = await fileExists(rawUsdzPath);

    console.log(`\n--- Product: ${product.productId} (${product.modelKey}) ---`);

    if (!hasRawGlb) {
      console.log(`Status: PENDING (missing ${path.relative(ROOT_DIR, rawGlbPath)})`);
      if (hasRawUsdz) {
        console.log(
          `[WARN] Found ${product.modelKey}.usdz without matching ${product.modelKey}.glb; leaving asset pending.`,
        );
        totalWarnings += 1;
      }

      nextAssets[product.productId] = {
        productId: product.productId,
        modelKey: product.modelKey,
        status: 'pending',
        glbPath: product.glbPath,
        usdzPath: product.usdzPath,
        glbAvailable: false,
        usdzAvailable: false,
        version: null,
        sourceFile: null,
        usdzSourceFile: hasRawUsdz ? `raw-assets/${product.modelKey}.usdz` : null,
        report: {
          originalSizeBytes: null,
          optimizedSizeBytes: null,
          triangleCount: null,
          boundingBox: null,
          actualDimensions: null,
          expectedDimensions: product.expectedDimensions,
          scaleValidationStatus: 'pending',
          scaleNotes: [
            `Awaiting real source asset at /raw-assets/${product.modelKey}.glb (optional /raw-assets/${product.modelKey}.usdz).`,
          ],
          textures: [],
          warnings: hasRawUsdz
            ? [`Found ${product.modelKey}.usdz without matching ${product.modelKey}.glb.`]
            : [],
          errors: [],
          optimizationsApplied: [],
          processedAt: null,
        },
      };
      continue;
    }

    // Inspect unmodified original source GLB
    console.log(`Inspecting original: ${path.relative(ROOT_DIR, rawGlbPath)}`);
    const originalReport = await inspectGlbFile(rawGlbPath, product.expectedDimensions);

    console.log(`  Original size : ${formatBytes(originalReport.fileSizeBytes)}`);
    console.log(`  Triangles     : ${originalReport.triangleCount.toLocaleString('en-US')}`);
    if (originalReport.actualDimensions) {
      const d = originalReport.actualDimensions;
      console.log(
        `  Bounds (m)    : W ${d.width.toFixed(4)}m × H ${d.height.toFixed(4)}m × D ${d.depth.toFixed(4)}m`,
      );
      const e = product.expectedDimensions;
      console.log(
        `  Expected (m)  : W ${e.width.toFixed(4)}m × H ${e.height.toFixed(4)}m × D ${e.depth.toFixed(4)}m`,
      );
    }
    console.log(`  Textures      : ${originalReport.textures.length}`);
    for (const tex of originalReport.textures) {
      console.log(
        `    - ${tex.name} | ${tex.mimeType} | ${tex.width ?? '?'}×${tex.height ?? '?'} | ${formatBytes(tex.byteLength)}`,
      );
    }

    const warnings = [...originalReport.warnings];
    const errors = [...originalReport.errors];
    const optimizationsApplied = [];

    if (originalReport.triangleCount > MAX_TRIANGLES) {
      warnings.push(
        `Triangle count (${originalReport.triangleCount}) exceeds recommended budget (${MAX_TRIANGLES}).`,
      );
    }

    if (INSPECT_ONLY) {
      console.log('Inspect-only mode enabled: skipping optimization and manifest write.');
      totalWarnings += warnings.length;
      continue;
    }

    // Optional explicit, documented uniform scale correction (writes temp file; raw-assets never mutated)
    let optimizationInputPath = rawGlbPath;
    let tempScaledPath = null;
    const scaleNotesFromCorrection = [];

    if (
      product.documentedScaleCorrection &&
      originalReport.actualDimensions &&
      originalReport.actualDimensions.height > 0
    ) {
      const targetH = product.documentedScaleCorrection.targetHeightMeters;
      const actualH = originalReport.actualDimensions.height;
      const factor = targetH / actualH;
      if (Math.abs(factor - 1) > 0.02) {
        tempScaledPath = path.join(ROOT_DIR, 'apps', 'web', 'public', 'models', `.${product.modelKey}-scaled-tmp.glb`);
        const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
        const doc = await io.read(rawGlbPath);
        const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
        if (scene) {
          const wrapper = doc.createNode('ScaleCorrection_1to1');
          wrapper.setScale([factor, factor, factor]);
          for (const child of scene.listChildren()) {
            scene.removeChild(child);
            wrapper.addChild(child);
          }
          scene.addChild(wrapper);
          await io.write(tempScaledPath, doc);
          optimizationInputPath = tempScaledPath;
          const note = `Applied documented uniform scale factor ${factor.toFixed(5)}× to output copy (${actualH.toFixed(4)}m -> ${targetH.toFixed(4)}m). ${product.documentedScaleCorrection.reason}`;
          scaleNotesFromCorrection.push(note);
          optimizationsApplied.push(`documented-uniform-scale-${factor.toFixed(5)}x`);
          console.log(`  Scale fix     : ${factor.toFixed(5)}× (${actualH.toFixed(4)}m -> ${targetH.toFixed(4)}m height)`);
        }
      }
    }

    if (!cliVersion) {
      errors.push('@gltf-transform/cli is required for optimization.');
      hasFatalError = true;
    } else {
      const { cliArgs, applied } = buildVerifiedOptimizeArgs(optimizationInputPath, outGlbPath, optimizeHelp);
      console.log(`Optimizing with: gltf-transform ${cliArgs.join(' ')}`);
      const optResult = runGltfTransform(cliArgs);
      if (tempScaledPath) {
        await fs.rm(tempScaledPath, { force: true });
      }
      if (optResult.status !== 0) {
        errors.push(`gltf-transform failed: ${(optResult.stderr || optResult.stdout || '').trim()}`);
        hasFatalError = true;
      } else {
        optimizationsApplied.push(...applied);
        console.log(`  Optimized GLB saved to: ${path.relative(ROOT_DIR, outGlbPath)}`);
      }
    }

    let optimizedReport = originalReport;
    let glbAvailable = false;
    let version = null;

    if (errors.length === 0 && (await fileExists(outGlbPath))) {
      glbAvailable = true;
      optimizedReport = await inspectGlbFile(outGlbPath, product.expectedDimensions);
      version = await computeShortSha256(outGlbPath);
      console.log(`  Optimized size: ${formatBytes(optimizedReport.fileSizeBytes)}`);

      if (optimizedReport.fileSizeBytes > MAX_OPTIMIZED_BYTES) {
        warnings.push(
          `Optimized GLB (${formatBytes(optimizedReport.fileSizeBytes)}) exceeds 3.00 MB budget.`,
        );
      }

      if (optimizedReport.triangleCount > MAX_TRIANGLES) {
        warnings.push(
          `Optimized triangle count (${optimizedReport.triangleCount}) exceeds ${MAX_TRIANGLES}.`,
        );
      }
    }

    // Copy matching USDZ without modification (never alter Apple Quick Look package)
    let usdzAvailable = false;
    if (hasRawUsdz) {
      await fs.copyFile(rawUsdzPath, outUsdzPath);
      usdzAvailable = true;
      console.log(`  Copied USDZ   : ${path.relative(ROOT_DIR, outUsdzPath)} (unmodified)`);
    } else {
      warnings.push(
        `No matching ${product.modelKey}.usdz found in /raw-assets. iOS Quick Look will be unavailable until provided.`,
      );
    }

    totalWarnings += warnings.length;
    for (const w of warnings) {
      console.warn(`  [WARN] ${w}`);
    }
    for (const e of errors) {
      console.error(`  [ERROR] ${e}`);
    }

    const status = errors.length > 0 ? 'error' : glbAvailable ? 'ready' : 'pending';
    nextAssets[product.productId] = {
      productId: product.productId,
      modelKey: product.modelKey,
      status,
      glbPath: product.glbPath,
      usdzPath: product.usdzPath,
      glbAvailable,
      usdzAvailable,
      version,
      sourceFile: `raw-assets/${product.modelKey}.glb`,
      usdzSourceFile: hasRawUsdz ? `raw-assets/${product.modelKey}.usdz` : null,
      report: {
        originalSizeBytes: originalReport.fileSizeBytes,
        optimizedSizeBytes: glbAvailable ? optimizedReport.fileSizeBytes : null,
        triangleCount: optimizedReport.triangleCount,
        boundingBox: optimizedReport.boundingBox,
        actualDimensions: optimizedReport.actualDimensions,
        expectedDimensions: product.expectedDimensions,
        scaleValidationStatus: optimizedReport.scaleValidationStatus,
        scaleNotes: [...scaleNotesFromCorrection, ...optimizedReport.scaleNotes],
        textures: optimizedReport.textures,
        warnings,
        errors,
        optimizationsApplied,
        processedAt: new Date().toISOString(),
      },
    };
  }

  // Flag any extra unrecognized GLB files in /raw-assets
  const knownKeys = new Set(EXPECTED_PRODUCTS.map((p) => `${p.modelKey}.glb`));
  for (const fileName of rawGlbs) {
    if (!knownKeys.has(fileName.toLowerCase())) {
      console.warn(
        `[WARN] Unmapped raw asset "${fileName}" found in /raw-assets. Add it to catalog.ts and EXPECTED_PRODUCTS to process it.`,
      );
      totalWarnings += 1;
    }
  }

  if (!INSPECT_ONLY) {
    const nextManifest = {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      generator: 'scripts/process-assets.mjs',
      assets: nextAssets,
    };
    await fs.writeFile(MANIFEST_PATH, `${JSON.stringify(nextManifest, null, 2)}\n`, 'utf8');
    console.log(`\nManifest updated: ${path.relative(ROOT_DIR, MANIFEST_PATH)}`);
  }

  console.log(`\nPipeline completed with ${totalWarnings} warning(s).`);

  if (hasFatalError) {
    process.exitCode = 1;
  } else if (STRICT && totalWarnings > 0) {
    console.error('[STRICT] Failing due to asset warnings.');
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error('[FATAL] Asset pipeline failed:', error);
  process.exit(1);
});
