# Testing & QA Checklist

Verification results must always distinguish between **build checks**, **automated tests**, **browser simulation**, and **physical-device AR validation**.

## 1. Automated Build & Type Checks

- [ ] `npm install` completes cleanly at workspace root.
- [ ] `npm run typecheck` passes strict TypeScript checks in both `@bw-mons/web` and `@bw-mons/video-studio`.
- [ ] `npm run build` succeeds for `@bw-mons/web`.
- [ ] `npm run assets:process` exits `0` when `/raw-assets` is empty and preserves `pending` status in `asset-manifest.json`.
- [ ] `npm run verify` passes unit checks (in-app browser detection, OS detection, URL/USDZ fragment construction, QR validation, workspace isolation check verifying no `three`/`remotion` imports in `apps/web`).
- [ ] `npm run video:render` renders portrait MP4 and WebP poster with the placeholder and reports actual measured file sizes.

## 2. Browser Simulation (Desktop & Mobile Viewport)

- [ ] `/` loads immediately with CTA (`Explore in AR`) never blocked by video loading.
- [ ] `/` handles missing/blocked `/media/welcome-hero.mp4` gracefully with CSS ambient background fallback.
- [ ] `/` respects `prefers-reduced-motion: reduce` (video skipped / ambient animation paused).
- [ ] `/menu` filters products cleanly (`All`, `Drinks`, `Burgers`, `Sides`, `Desserts`), shows honest empty state for empty categories, and renders no broken images.
- [ ] `/item/pepsi` renders the interactive `ModelPlaceholder3D` with zero console errors and zero hydration warnings.
- [ ] `/item/pepsi` shows honest disabled AR button while status is `pending`.
- [ ] Desktop viewport shows validated QR code pointing to `http(s)://<origin>/item/pepsi`.
- [ ] Simulated Instagram / Facebook / TikTok user-agent displays `"Open in Chrome or Safari for the best AR experience."`.
- [ ] Unknown route `/item/does-not-exist` renders clean 404 page.
- [ ] Response headers verify `model/gltf-binary` (`.glb`), `model/vnd.usdz+zip` (`.usdz`), non-immutable caching on unversioned `/models/*`, and security headers.

## 3. Physical-Device AR Validation (Required After Real Pepsi Asset Drop-In)

*Do NOT mark these complete until tested on physical phones over HTTPS.*

- [ ] Android Chrome (ARCore-supported phone): WebXR `immersive-ar` places Pepsi can flush on table at ~6.6 × 11.5 × 6.6 cm (`ar-scale="fixed"` prevents resizing).
- [ ] Android Chrome (Scene Viewer fallback): Opens native viewer cleanly and respects fixed scale.
- [ ] iPhone Safari (AR Quick Look): Launches USDZ with `#allowsContentScaling=0` at accurate physical scale compared to a real 330 ml can.
- [ ] Android/iOS inside Instagram & TikTok in-app browser: Shows banner cleanly and guides user to Chrome/Safari without blocking 3D preview.
- [ ] Camera permission prompt appears **only** after tapping **Launch AR Camera** inside the pre-permission sheet.
- [ ] Auto-rotation pauses properly while entering AR.
- [ ] Low-light tabletop detection and recovery tested.
