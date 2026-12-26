# Raw 3D Assets Drop-In Directory

Place **unmodified** original source assets here. `scripts/process-assets.mjs` never overwrites files in this directory.

## Expected Files for Initial Integration

- `pepsi.glb` (required) — Target real-world dimensions: `0.066m (W) × 0.115m (H) × 0.066m (D)` (standard 330 ml EU can).
- `pepsi.usdz` (optional, recommended for iOS Quick Look) — Must be authored at matching 1:1 physical scale in meters.

## Naming Convention

Filenames (without extension) must match the product `id` / `modelKey` defined in `apps/web/src/data/catalog.ts`.

For example:
- `raw-assets/pepsi.glb` -> `apps/web/public/models/pepsi.glb`
- `raw-assets/pepsi.usdz` -> `apps/web/public/models/pepsi.usdz`

## Processing Command

From the repository root:

```bash
npm run assets:process
```

See `docs/ASSET_PIPELINE.md` for full inspection, compression, and scale validation rules.
