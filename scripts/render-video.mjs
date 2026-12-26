import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const STUDIO_DIR = path.join(ROOT_DIR, 'apps', 'video-studio');
const STUDIO_PUBLIC_MODELS_DIR = path.join(STUDIO_DIR, 'public', 'models');
const STUDIO_OUT_DIR = path.join(STUDIO_DIR, 'out');
const WEB_MODELS_DIR = path.join(ROOT_DIR, 'apps', 'web', 'public', 'models');
const WEB_MEDIA_DIR = path.join(ROOT_DIR, 'apps', 'web', 'public', 'media');

const FORMAT_ARG = process.argv.find((arg) => arg.startsWith('--format='))?.split('=')[1] ?? 'portrait';

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ensureCommandAvailable(command, args = ['-version']) {
  const res = spawnSync(command, args, {
    encoding: 'utf8',
    shell: false,
  });
  if (res.error || res.status !== 0) {
    throw new Error(
      `Required tool "${command}" is missing or not executable on PATH. Please install it and retry.`,
    );
  }
}

async function getRemotionEntry() {
  const localStudio = path.join(STUDIO_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  const rootHoisted = path.join(ROOT_DIR, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  if (await fileExists(localStudio)) return localStudio;
  if (await fileExists(rootHoisted)) return rootHoisted;
  throw new Error(
    'Remotion CLI entry not found. Run "npm install" at the repository root first.',
  );
}

function runChecked(command, args, cwd = ROOT_DIR) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const res = spawnSync(command, args, {
    cwd,
    stdio: 'inherit',
    shell: false,
  });
  if (res.error) {
    throw res.error;
  }
  if (res.status !== 0) {
    throw new Error(`Command failed with exit code ${res.status}: ${command} ${args.join(' ')}`);
  }
}

async function syncOptionalPepsiModel() {
  const srcGlb = path.join(WEB_MODELS_DIR, 'pepsi.glb');
  const destGlb = path.join(STUDIO_PUBLIC_MODELS_DIR, 'pepsi.glb');

  await fs.mkdir(STUDIO_PUBLIC_MODELS_DIR, { recursive: true });

  if (await fileExists(srcGlb)) {
    await fs.copyFile(srcGlb, destGlb);
    console.log('Detected optimized pepsi.glb — synced into video-studio/public/models/pepsi.glb.');
    return 'models/pepsi.glb';
  }

  console.log('No pepsi.glb found yet — rendering with deterministic metallic studio placeholder.');
  return null;
}

async function renderPortrait(remotionEntry, propsFile) {
  const rawMp4 = path.join(STUDIO_OUT_DIR, 'welcome-hero-raw.mp4');
  const rawPosterPng = path.join(STUDIO_OUT_DIR, 'welcome-poster-raw.png');
  const finalMp4 = path.join(WEB_MEDIA_DIR, 'welcome-hero.mp4');
  const finalPosterWebp = path.join(WEB_MEDIA_DIR, 'welcome-poster.webp');

  runChecked(
    process.execPath,
    [
      remotionEntry,
      'render',
      'src/index.ts',
      'WelcomeHeroLoop',
      rawMp4,
      `--props=${propsFile}`,
      '--codec=h264',
      '--pixel-format=yuv420p',
    ],
    STUDIO_DIR,
  );

  // Compress strictly with requested FFmpeg profile for mobile web autoplay loop
  runChecked('ffmpeg', [
    '-y',
    '-i',
    rawMp4,
    '-an',
    '-vcodec',
    'libx264',
    '-crf',
    '26',
    '-preset',
    'slow',
    '-vf',
    'scale=720:-2',
    '-movflags',
    '+faststart',
    finalMp4,
  ]);

  // Render hero poster frame deterministically at frame 0 (matching loop start)
  runChecked(
    process.execPath,
    [
      remotionEntry,
      'still',
      'src/index.ts',
      'WelcomeHeroLoop',
      rawPosterPng,
      '--frame=0',
      `--props=${propsFile}`,
    ],
    STUDIO_DIR,
  );

  // Convert poster PNG to lightweight WebP using FFmpeg
  runChecked('ffmpeg', [
    '-y',
    '-i',
    rawPosterPng,
    '-vcodec',
    'libwebp',
    '-lossless',
    '0',
    '-q:v',
    '78',
    '-vf',
    'scale=720:-2',
    finalPosterWebp,
  ]);

  const mp4Stats = await fs.stat(finalMp4);
  const posterStats = await fs.stat(finalPosterWebp);

  console.log('\n=== Measured Portrait Outputs ===');
  console.log(`Video : ${path.relative(ROOT_DIR, finalMp4)} — ${mp4Stats.size} bytes (${formatBytes(mp4Stats.size)})`);
  console.log(`Poster: ${path.relative(ROOT_DIR, finalPosterWebp)} — ${posterStats.size} bytes (${formatBytes(posterStats.size)})`);
  if (mp4Stats.size > 1.5 * 1024 * 1024) {
    console.warn('[WARN] Compressed welcome-hero.mp4 exceeds 1.50 MB. Consider raising CRF or reducing duration.');
  }
}

async function renderSquare(remotionEntry, propsFile) {
  const rawSquareMp4 = path.join(STUDIO_OUT_DIR, 'welcome-hero-square-raw.mp4');
  const finalSquareMp4 = path.join(STUDIO_OUT_DIR, 'welcome-hero-square.mp4');

  runChecked(
    process.execPath,
    [
      remotionEntry,
      'render',
      'src/index.ts',
      'WelcomeHeroLoopSquare',
      rawSquareMp4,
      `--props=${propsFile}`,
      '--codec=h264',
      '--pixel-format=yuv420p',
    ],
    STUDIO_DIR,
  );

  runChecked('ffmpeg', [
    '-y',
    '-i',
    rawSquareMp4,
    '-an',
    '-vcodec',
    'libx264',
    '-crf',
    '26',
    '-preset',
    'slow',
    '-vf',
    'scale=1080:-2',
    '-movflags',
    '+faststart',
    finalSquareMp4,
  ]);

  const squareStats = await fs.stat(finalSquareMp4);
  console.log('\n=== Measured Square Output ===');
  console.log(`Square: ${path.relative(ROOT_DIR, finalSquareMp4)} — ${squareStats.size} bytes (${formatBytes(squareStats.size)})`);
}

async function main() {
  console.log('=== Black & White Burger Mons — Remotion Video Render ===');
  ensureCommandAvailable('ffmpeg', ['-version']);
  const remotionEntry = await getRemotionEntry();

  await fs.mkdir(STUDIO_OUT_DIR, { recursive: true });
  await fs.mkdir(WEB_MEDIA_DIR, { recursive: true });

  const modelStaticPath = await syncOptionalPepsiModel();
  const propsFile = path.join(STUDIO_OUT_DIR, 'render-props.json');
  const props = {
    modelStaticPath,
    eyebrowText: 'TABLETOP AUGMENTED REALITY',
    headlineText: 'BLACK & WHITE BURGER',
    footerText: 'BLACK & WHITE BURGER • MONS',
  };
  await fs.writeFile(propsFile, JSON.stringify(props, null, 2), 'utf8');

  if (FORMAT_ARG === 'portrait' || FORMAT_ARG === 'all') {
    await renderPortrait(remotionEntry, propsFile);
  }
  if (FORMAT_ARG === 'square' || FORMAT_ARG === 'all') {
    await renderSquare(remotionEntry, propsFile);
  }
  if (!['portrait', 'square', 'all'].includes(FORMAT_ARG)) {
    throw new Error(`Unsupported --format=${FORMAT_ARG}. Use portrait, square, or all.`);
  }

  console.log('\nVideo render pipeline completed.');
}

main().catch((error) => {
  console.error('\n[FATAL] Video render failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
