# Black & White Burger Mons — WebAR Menu & Remotion Studio

A zero-install, QR-triggered Augmented Reality food experience for **Black & White Burger, Mons, Belgium**, paired with an isolated offline **Remotion + Three.js** video studio.

No backend, database, authentication, ordering, POS integration, payments, or telemetry are included.

## Monorepo Structure

```text
/
├── apps/
│   ├── web/            # Next.js App Router customer WebAR app (no Three.js/Remotion imports)
│   └── video-studio/   # Standalone Remotion + @remotion/three rendering studio
├── raw-assets/         # Untouched original GLB/USDZ source files
├── scripts/            # Asset optimization, inspection, video render & verification scripts
├── docs/               # Architecture, AR compatibility, asset pipeline & QA docs
├── package.json        # npm workspaces root
└── README.md
```

## Requirements

- **Node.js** LTS (v20+ recommended) & **npm**
- **FFmpeg** (required for `npm run video:render` compression and WebP poster encoding)
- Modern Chromium/WebKit browser (Remotion downloads/uses Chromium automatically when rendering)

## Installation

```bash
npm install
```

> **Windows PowerShell note**: If script execution policy blocks `npm`, use `npm.cmd` (for example `npm.cmd install`).

## Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js WebAR app (`http://localhost:3000`) |
| `npm run build` | Build production WebAR app |
| `npm run start` | Serve production WebAR build |
| `npm run typecheck` | Run strict TypeScript check across both workspaces |
| `npm run verify` | Run automated unit & workspace-isolation verification checks |
| `npm run assets:inspect` | Inspect raw GLBs without optimizing or updating manifest |
| `npm run assets:process` | Optimize GLBs, copy USDZs, validate scale & update asset manifest |
| `npm run video:studio` | Launch interactive Remotion Studio preview |
| `npm run video:render` | Render portrait hero loop MP4 + WebP poster into `apps/web/public/media/` |
| `npm run video:render:square` | Render optional 1080×1080 promo MP4 into `apps/video-studio/out/` |
| `npm run video:render:all` | Render both portrait and square compositions |

## Placeholder Architecture

Until real 3D models are dropped into `/raw-assets/`:
- `apps/web/src/data/asset-manifest.json` marks `pepsi-can` as `"pending"`.
- `/menu` and `/item/pepsi` render cleanly using `/media/pepsi-poster.svg` and an interactive CSS-3D turntable placeholder proportional to `0.066m × 0.115m × 0.066m`.
- AR launch buttons display an honest unavailable state (no fake AR success messages, no broken images, no console errors).
- `WelcomeHeroLoop` renders a deterministic obsidian metallic studio cylinder placeholder until `apps/web/public/models/pepsi.glb` exists.

## Final Pepsi Asset Drop-In Instructions

When the real 3D files are ready:

1. Place unmodified files in:
   - `raw-assets/pepsi.glb` (required, authored in meters: `0.066 × 0.115 × 0.066 m`)
   - `raw-assets/pepsi.usdz` (optional, recommended for iOS Quick Look)
2. Inspect and process:
   ```bash
   npm run assets:process
   ```
   Review reported file size, triangle count, texture sizes, bounding box, and scale validation warnings.
3. Re-render the Remotion hero video and poster (automatically picks up `apps/web/public/models/pepsi.glb`):
   ```bash
   npm run video:render
   ```
4. Verify types, automated tests, and production build:
   ```bash
   npm run typecheck
   npm run verify
   npm run build
   ```
5. Deploy over **HTTPS** and validate physical AR placement on real Android (Chrome / ARCore) and iOS (Safari / Quick Look) devices.

## Deployment

Deploy `apps/web` as a standard Next.js frontend application (Vercel, Netlify, Cloudflare, or Node.js host) **over HTTPS**. Ensure the host preserves the custom MIME types and caching headers defined in `apps/web/next.config.ts` (or mirror them in CDN config for `.glb` and `.usdz` files).

## Known AR Limitations

- WebXR `immersive-ar` is primarily available on Android Chrome devices with ARCore.
- Google Scene Viewer opens outside Chrome and requires ARCore; availability cannot be guaranteed prior to launch.
- Apple AR Quick Look requires a matching `.usdz` file and opens outside Safari.
- Embedded in-app browsers (Instagram, Facebook, TikTok, etc.) often block camera/AR intents; visitors are prompted to open in Chrome or Safari.
- Physical 1:1 scale accuracy depends on correctly authored model units and transforms.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/AR_COMPATIBILITY.md](docs/AR_COMPATIBILITY.md)
- [docs/ASSET_PIPELINE.md](docs/ASSET_PIPELINE.md)
- [docs/TESTING_CHECKLIST.md](docs/TESTING_CHECKLIST.md)
