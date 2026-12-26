export type AssetStatus = 'pending' | 'ready' | 'error';

export type ScaleValidationStatus = 'pending' | 'ok' | 'warning' | 'mismatch';

export interface DimensionsMeters {
  width: number;
  height: number;
  depth: number;
}

export interface BoundingBoxSummary {
  min: number[];
  max: number[];
  size: number[];
}

export interface TextureSummary {
  name: string;
  mimeType: string;
  width: number | null;
  height: number | null;
  byteLength: number;
}

export interface AssetValidationReport {
  originalSizeBytes: number | null;
  optimizedSizeBytes: number | null;
  triangleCount: number | null;
  boundingBox: BoundingBoxSummary | null;
  actualDimensions: DimensionsMeters | null;
  expectedDimensions: DimensionsMeters;
  scaleValidationStatus: ScaleValidationStatus;
  scaleNotes: string[];
  textures: TextureSummary[];
  warnings: string[];
  errors: string[];
  optimizationsApplied: string[];
  processedAt: string | null;
}

export interface AssetManifestEntry {
  productId: string;
  modelKey: string;
  status: AssetStatus;
  glbPath: string;
  usdzPath: string | null;
  glbAvailable: boolean;
  usdzAvailable: boolean;
  version: string | null;
  sourceFile: string | null;
  usdzSourceFile: string | null;
  report: AssetValidationReport;
}

export interface AssetManifest {
  schemaVersion: number;
  generatedAt: string;
  generator: string;
  assets: Record<string, AssetManifestEntry>;
}
