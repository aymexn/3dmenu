import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WEB_DIR = path.join(ROOT_DIR, 'apps', 'web');
const WEB_SRC_DIR = path.join(WEB_DIR, 'src');

const results = [];

async function test(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    results.push({ name, ok: false, error: err instanceof Error ? err.message : String(err) });
    console.error(`  [FAIL] ${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function listFilesRecursive(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listFilesRecursive(full)));
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

async function run() {
  console.log('=== Automated Verification Suite ===\n');

  // 1. Workspace isolation: apps/web must NEVER depend on or import three/remotion/@gltf-transform
  await test('Web package.json isolates Remotion, Three.js, and glTF Transform dependencies', async () => {
    const pkg = JSON.parse(await fs.readFile(path.join(WEB_DIR, 'package.json'), 'utf8'));
    const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    const forbidden = ['three', 'remotion', '@remotion/three', '@remotion/cli', '@react-three/fiber', '@gltf-transform/cli', '@gltf-transform/core'];
    for (const dep of forbidden) {
      assert.equal(dep in allDeps, false, `Forbidden dependency "${dep}" found in apps/web/package.json`);
    }
  });

  await test('Web source files do not import three, remotion, or @gltf-transform', async () => {
    const files = await listFilesRecursive(WEB_SRC_DIR);
    const forbiddenImport = /from\s+['"](three|remotion|@remotion\/|@react-three\/|@gltf-transform\/)|import\s*\(\s*['"](three|remotion|@remotion\/|@react-three\/|@gltf-transform\/)/;
    for (const file of files) {
      if (!/\.(ts|tsx|js|jsx|mjs)$/.test(file)) continue;
      const content = await fs.readFile(file, 'utf8');
      assert.equal(
        forbiddenImport.test(content),
        false,
        `Forbidden rendering/pipeline import found in ${path.relative(ROOT_DIR, file)}`,
      );
    }
  });

  // 2. Centralized asset manifest sanity
  await test('Asset manifest contains pepsi-can entry with valid dimensions and consistent state', async () => {
    const manifest = JSON.parse(
      await fs.readFile(path.join(WEB_SRC_DIR, 'data', 'asset-manifest.json'), 'utf8'),
    );
    assert.equal(manifest.schemaVersion, 1);
    const pepsi = manifest.assets['pepsi-can'];
    assert.ok(pepsi, 'Missing pepsi-can entry in asset-manifest.json');
    assert.equal(pepsi.modelKey, 'pepsi');
    assert.equal(pepsi.glbPath, '/models/pepsi.glb');
    assert.equal(pepsi.usdzPath, '/models/pepsi.usdz');
    assert.deepEqual(pepsi.report.expectedDimensions, {
      width: 0.06,
      height: 0.146,
      depth: 0.059,
    });
    assert.ok(['pending', 'ready', 'error'].includes(pepsi.status));
  });

  // 3. Static poster asset exists (prevents broken image icons)
  await test('Configured Pepsi poster asset exists in apps/web/public/media/', async () => {
    const posterPath = path.join(WEB_DIR, 'public', 'media', 'pepsi-poster.webp');
    const stat = await fs.stat(posterPath);
    assert.ok(stat.size > 0, 'pepsi-poster.webp is empty');
  });

  // 4. Required model-viewer attributes configured in ArViewerClient
  await test('ArViewerClient configures all required model-viewer AR attributes', async () => {
    const viewerSrc = await fs.readFile(
      path.join(WEB_SRC_DIR, 'features', 'ar', 'ArViewerClient.tsx'),
      'utf8',
    );
    for (const token of [
      'ar-modes="webxr scene-viewer quick-look"',
      'ar-scale="fixed"',
      'camera-controls',
      'shadow-intensity="1"',
      'environment-image="neutral"',
      'auto-rotate={shouldAutoRotate ? true : undefined}',
      'reveal="auto"',
    ]) {
      assert.ok(viewerSrc.includes(token), `Missing required model-viewer attribute: ${token}`);
    }
  });

  // 5. Required privacy & in-app banner copy
  await test('Pre-permission sheet and in-app banner contain exact required guidance text', async () => {
    const sheetSrc = await fs.readFile(
      path.join(WEB_SRC_DIR, 'features', 'ar', 'ArPrePermissionSheet.tsx'),
      'utf8',
    );
    assert.ok(sheetSrc.includes('Point at table'));
    assert.ok(sheetSrc.includes('Move phone slowly'));
    assert.ok(sheetSrc.includes('Tap to place'));
    assert.ok(sheetSrc.includes('Camera stays on your device. Nothing is recorded.'));

    const bannerSrc = await fs.readFile(
      path.join(WEB_SRC_DIR, 'features', 'device', 'BrowserCompatibilityBanner.tsx'),
      'utf8',
    );
    assert.ok(bannerSrc.includes('Open in Chrome or Safari for the best AR experience.'));
  });

  // 6. Test URL & Device Detection pure logic (imported directly via Node TypeScript stripping)
  await test('ar-url.ts builds safe iOS Quick Look URL with #allowsContentScaling=0 after query params', async () => {
    const arUrl = await import('../apps/web/src/lib/ar-url.ts');
    assert.equal(
      arUrl.buildIosQuickLookUrl('/models/pepsi.usdz', 'abc123'),
      '/models/pepsi.usdz?v=abc123#allowsContentScaling=0',
    );
    assert.equal(
      arUrl.buildIosQuickLookUrl('/models/pepsi.usdz', null),
      '/models/pepsi.usdz#allowsContentScaling=0',
    );
    assert.throws(() => arUrl.buildIosQuickLookUrl('javascript:alert(1)', null));
    assert.throws(() => arUrl.buildIosQuickLookUrl('/models/pepsi.glb', null));
    assert.equal(arUrl.validateShareableUrl('https://example.com/item/pepsi#frag'), 'https://example.com/item/pepsi');
    assert.equal(arUrl.validateShareableUrl('javascript:alert(1)'), null);
  });

  await test('device-detection.ts correctly classifies Instagram, Facebook, TikTok, Android Chrome, iOS Safari, and Desktop', async () => {
    const dd = await import('../apps/web/src/lib/device-detection.ts');

    const ig = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 330.0.0.0.1',
      maxTouchPoints: 5,
      supportsQuickLookRel: true,
      supportsWebXrImmersiveAr: false,
    });
    assert.equal(ig.os, 'ios');
    assert.equal(ig.inAppBrowser.isInApp, true);
    assert.equal(ig.inAppBrowser.appId, 'instagram');

    const fb = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 [FBAN/FBIOS;FBAV/460.0]',
      maxTouchPoints: 5,
      supportsQuickLookRel: false,
      supportsWebXrImmersiveAr: false,
    });
    assert.equal(fb.os, 'android');
    assert.equal(fb.inAppBrowser.isInApp, true);
    assert.equal(fb.inAppBrowser.appId, 'facebook');

    const tt = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-S928B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0 Mobile Safari/537.36 BytedanceWebview/d8a21c6',
      maxTouchPoints: 5,
      supportsQuickLookRel: false,
      supportsWebXrImmersiveAr: false,
    });
    assert.equal(tt.inAppBrowser.isInApp, true);
    assert.equal(tt.inAppBrowser.appId, 'tiktok');

    const androidChrome = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      maxTouchPoints: 5,
      supportsQuickLookRel: false,
      supportsWebXrImmersiveAr: true,
    });
    assert.equal(androidChrome.isChromeAndroid, true);
    assert.equal(androidChrome.inAppBrowser.isInApp, false);
    assert.equal(androidChrome.preferredMode, 'webxr');
    assert.equal(androidChrome.exitsBrowserWhenLaunching, false);

    const iosSafari = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      maxTouchPoints: 5,
      supportsQuickLookRel: true,
      supportsWebXrImmersiveAr: false,
    });
    assert.equal(iosSafari.isSafariIos, true);
    assert.equal(iosSafari.preferredMode, 'quick-look');
    assert.equal(iosSafari.exitsBrowserWhenLaunching, true);

    const desktop = dd.evaluateArCapabilities({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      maxTouchPoints: 0,
      supportsQuickLookRel: false,
      supportsWebXrImmersiveAr: false,
    });
    assert.equal(desktop.os, 'desktop');
    assert.equal(desktop.isMobile, false);
    assert.equal(desktop.preferredMode, 'none');
  });

  // Match the actual Next header routes independently of config formatting.
  await test('Next.js serves the correct MIME and cache headers for GLB and USDZ files', async () => {
    const { default: next } = await import('../apps/web/next.config.ts');
    const rules = await next.headers();
    const headers = source => {
      const rule = rules.find(r => r.source === source);
      assert.ok(rule, 'Missing route ' + source);
      return Object.fromEntries(rule.headers.map(h => [h.key, h.value]));
    };
    for (const [ext, mime] of [['glb', 'model/gltf-binary'], ['usdz', 'model/vnd.usdz+zip']]) {
      const live = headers('/models/:file([^/]+\\.' + ext + ')');
      const versioned = headers('/models/v/:hash/:file(.*\\.' + ext + ')');
      assert.equal(live['Content-Type'], mime);
      assert.equal(versioned['Content-Type'], mime);
      assert.equal(live['Cache-Control'], 'public, max-age=3600, stale-while-revalidate=86400');
      assert.equal(versioned['Cache-Control'], 'public, max-age=31536000, immutable');
    }
    assert.ok(headers('/:path*')['Permissions-Policy']);
  });

  await test('West Coast AR contains the same food as the web GLB without pick, flag or motion', async () => {
    const { NodeIO } = await import('@gltf-transform/core');
    const { KHRMeshQuantization, EXTMeshoptCompression } = await import('@gltf-transform/extensions');
    const { MeshoptDecoder } = await import('meshoptimizer');
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression])
      .registerDependencies({'meshopt.decoder': MeshoptDecoder});
    const model = async variant => {
      const file = path.join(WEB_DIR, 'public', 'models', 'west-coast-' + variant + '.glb');
      const { json } = await io.readAsJSON(file);
      const root = (await io.read(file)).getRoot();
      return { ...json, root };
    };
    const [web, ar] = await Promise.all([model('web'), model('ar')]);
    assert.equal(ar.meshes.length, 12);
    // Accessor offsets differ because the web file also contains the pick and clip.
    for (const [i, mesh] of ar.root.listMeshes().entries()) {
      const other = web.root.listMeshes()[i];
      assert.equal(mesh.getName(), other.getName());
      const [a] = mesh.listPrimitives(), [b] = other.listPrimitives();
      assert.deepEqual(a.getIndices().getArray(), b.getIndices().getArray());
      for (const key of a.listSemantics()) {
        assert.deepEqual(a.getAttribute(key).getArray(), b.getAttribute(key).getArray());
      }
      const node = scene => scene.nodes.find(n => n.mesh === i);
      for (const key of ['translation', 'rotation', 'scale']) {
        assert.deepEqual(node(ar)[key], node(web)[key]);
      }
    }
    for (const [i, map] of ar.root.listTextures().entries()) {
      assert.deepEqual(map.getImage(), web.root.listTextures()[i].getImage());
    }
    assert.deepEqual(ar.materials, web.materials.slice(0, 12));
    assert.equal(ar.animations?.length ?? 0, 0);
    assert.ok(ar.images.every(img => img.bufferView !== undefined));
    assert.equal(web.meshes.length, 14);
    assert.equal(web.nodes.filter(n => n.extras?.pull > 0).length, 2);
    assert.ok(web.animations.length);
    // Compare the file served by the phone viewer after decoding, including the web-only morphs.
    const mobile = await model('mobile');
    assert.equal(mobile.meshes.length, web.meshes.length);
    assert.equal(mobile.meshes.filter(m => m.primitives[0].targets).length, 4);
    assert.equal(mobile.animations[0].channels.filter(c => c.target.path === 'weights').length, 4);
    for (const [i, mesh] of mobile.root.listMeshes().entries()) {
      const [a] = mesh.listPrimitives(), [b] = web.root.listMeshes()[i].listPrimitives();
      assert.equal(a.getIndices().getCount(), b.getIndices().getCount());
      for (const key of a.listSemantics()) {
        assert.deepEqual(a.getAttribute(key).getArray(), b.getAttribute(key).getArray());
      }
      for (const [j, target] of a.listTargets().entries()) {
        assert.deepEqual(target.getAttribute('POSITION').getArray(), b.listTargets()[j].getAttribute('POSITION').getArray());
        assert.deepEqual(mesh.getWeights(), [0]);
      }
    }
    for (const [i, map] of mobile.root.listTextures().entries()) {
      assert.deepEqual(map.getImage(), web.root.listTextures()[i].getImage());
    }
  });

  // 8. Required docs present
  await test('All required documentation files exist', async () => {
    for (const rel of [
      'README.md',
      'docs/ARCHITECTURE.md',
      'docs/AR_COMPATIBILITY.md',
      'docs/ASSET_PIPELINE.md',
      'docs/TESTING_CHECKLIST.md',
    ]) {
      const stat = await fs.stat(path.join(ROOT_DIR, rel));
      assert.ok(stat.size > 200, `${rel} is unexpectedly short`);
    }
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('[FATAL] Verification failed:', err);
  process.exit(1);
});
