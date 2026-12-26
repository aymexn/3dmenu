import type { AssetStatus, DimensionsMeters, ScaleValidationStatus } from '@/types/asset';

export function formatDimensionsMeters(dimensions: DimensionsMeters): string {
  return `${dimensions.width.toFixed(3)}m × ${dimensions.height.toFixed(3)}m × ${dimensions.depth.toFixed(3)}m`;
}

export function formatDimensionsCm(dimensions: DimensionsMeters): string {
  const w = (dimensions.width * 100).toFixed(1);
  const h = (dimensions.height * 100).toFixed(1);
  const d = (dimensions.depth * 100).toFixed(1);
  return `${w} × ${h} × ${d} cm`;
}

export function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getAssetStatusLabel(status: AssetStatus): string {
  switch (status) {
    case 'ready':
      return 'AR Model Ready';
    case 'error':
      return 'Asset Validation Error';
    case 'pending':
    default:
      return '3D Asset Pending';
  }
}

export function getScaleStatusLabel(status: ScaleValidationStatus): string {
  switch (status) {
    case 'ok':
      return '1:1 Scale Verified';
    case 'warning':
      return 'Scale Warning';
    case 'mismatch':
      return 'Scale Mismatch';
    case 'pending':
    default:
      return 'Awaiting Measurement';
  }
}
