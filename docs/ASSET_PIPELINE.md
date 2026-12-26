# 3D Asset Processing Pipeline

## Overview

The pipeline lives in `scripts/process-assets.mjs` and `scripts/inspect-glb.mjs`. It strictly separates untouched source files in `/raw-assets` from optimized runtime files in `/apps/web/public/models`.

Command:

```bash
npm run assets:process
```

Inspection-only mode (does not optimize or overwrite manifest):

```bash
npm run assets:inspect
```

Strict CI mode (exits non-zero if any warning or scale mismatch is emitted):

```bash
node scripts/process-assets.mjs --strict
```

## What the Pipeline Performs

1. Scans `/raw-assets` for `.glb` and matching `.usdz` files.
2. Gracefully handles an empty `/raw-assets` folder (exits `0`, keeps products in `pending` state).
3. Inspects the unmodified source GLB using `@gltf-transform/core` + `@gltf-transform/functions`:
   - File size (bytes / KB / MB)
   - Total triangle count across primitives
   - World-space bounding box (`min`, `max`, `size`) respecting scene and node transforms
   - Physical dimensions in meters (`width`, `height`, `depth`)
   - Node scale and Y-origin diagnostic notes
   - Embedded texture MIME types, pixel dimensions, and byte lengths
4. Verifies installed `@gltf-transform/cli` options dynamically from `gltf-transform optimize --help` before passing flags:
   - Meshopt compression (`--compress meshopt`)
   - WebP texture compression (`--texture-compress webp`)
   - Maximum texture dimension (`--texture-size 1024`)
   - Preserves original geometry without automatic decimation (`--simplify false`) when available
5. Writes optimized GLB to `apps/web/public/models/<modelKey>.glb` (never overwriting `/raw-assets`).
6. Copies matching `<modelKey>.usdz` unmodified to `apps/web/public/models/<modelKey>.usdz`.
7. Computes a 10-character SHA-256 content hash for cache busting and updates `apps/web/src/data/asset-manifest.json` as the single centralized switch.

## Validation Budgets & Warnings

| Metric | Threshold | Action |
| --- | --- | --- |
| Optimized GLB size | `> 3.0 MB` | Warning emitted |
| Triangle count | `> 60,000` | Warning emitted |
| Any axis dimension | `> 1.0 m` | Scale mismatch warning (likely cm/mm export error) |
| Missing/empty texture | Any | Warning emitted |
| Missing GLB | Expected item | Leaves item `pending` cleanly |
| Missing USDZ | Expected item | Warning emitted; iOS Quick Look stays unavailable |

## Physical Scale Strategy (Pepsi 330 ml)

Initial stubby-can placeholder assumption was `0.066 × 0.115 × 0.066 m`. The real uploaded photogrammetry scan (`apps/3DModel.glb`, copied untouched to `raw-assets/pepsi.glb`) is a **330 ml EU sleek can** (`2.45:1` height/width ratio), exported at `0.3290 × 0.8049 × 0.3225 m` (~`5.51×` real life).

- **Catalog & target dimensions** (updated to match the real sleek scan):
  - Width (`X`): `0.060 m` (6.0 cm)
  - Height (`Y`): `0.146 m` (14.6 cm)
  - Depth (`Z`): `0.059 m` (5.9 cm)
- **Documented uniform scale correction**: `scripts/process-assets.mjs` reads `documentedScaleCorrection` (`0.18139×` uniform scale on a temporary copy before optimization, never mutating `raw-assets/pepsi.glb`), producing `0.0597 × 0.1460 × 0.0585 m` with `min.y = 0`.
- **Self-hosted Meshopt decoder**: `@google/model-viewer` 4.4.0 requires `ModelViewerElement.meshoptDecoderLocation` for `EXT_meshopt_compression` GLBs. The classic UMD decoder from `meshoptimizer` is vendored locally at `apps/web/public/decoders/meshopt_decoder.js` (`29 KB`) so decoding works with zero external CDN requests.

### No Silent Rescaling

If the inspected bounding box differs from expected dimensions by:
- **> 8% and > 4 mm**: `warning`
- **> 20% and > 10 mm**: `mismatch`

The pipeline **never silently forces scale**. Scaling is performed only when explicitly declared via `documentedScaleCorrection` with a written `reason`, or by re-exporting from the DCC tool in meters with applied transforms.

## Adding Future Menu Items

1. Add the product metadata and expected dimensions (meters) to `apps/web/src/data/catalog.ts`.
2. Add the matching entry to `EXPECTED_PRODUCTS` in `scripts/process-assets.mjs`.
3. Drop `<modelKey>.glb` (and optional `<modelKey>.usdz`) into `/raw-assets/`.
4. Run `npm run assets:process`.
