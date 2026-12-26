import type { AssetManifestEntry, DimensionsMeters } from './asset';

export type ProductCategoryId = 'all' | 'burgers' | 'drinks' | 'sides' | 'desserts';

export interface ProductCategory {
  id: ProductCategoryId;
  label: string;
  icon: 'grid' | 'burger' | 'drink' | 'sides' | 'dessert';
}

export interface ProductCatalogItem {
  id: string;
  slug: string;
  modelKey: string;
  name: string;
  shortLabel: string;
  category: Exclude<ProductCategoryId, 'all'>;
  description: string;
  volumeOrWeight?: string;
  dimensions: DimensionsMeters;
  posterPath: string;
  posterAlt: string;
  modelPaths: {
    glb: string;
    usdz: string;
  };
  accentTone: 'gold' | 'obsidian' | 'silver';
}

export interface ResolvedProduct extends ProductCatalogItem {
  asset: AssetManifestEntry;
  isAssetReady: boolean;
  hasUsdz: boolean;
  resolvedGlbUrl: string | null;
  resolvedUsdzUrl: string | null;
  resolvedIosQuickLookUrl: string | null;
}
