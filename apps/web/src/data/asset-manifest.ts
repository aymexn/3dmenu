import manifestJson from './asset-manifest.json';
import { CATALOG } from './catalog';
import type { AssetManifest, AssetManifestEntry } from '@/types/asset';
import type { ProductCatalogItem, ResolvedProduct } from '@/types/catalog';
import { appendCacheBust, buildIosQuickLookUrl } from '@/lib/ar-url';

const rawManifest: AssetManifest = {
  ...manifestJson,
  assets: manifestJson.assets as Record<string, AssetManifestEntry>,
};

function createFallbackEntry(product: ProductCatalogItem): AssetManifestEntry {
  return {
    productId: product.id,
    modelKey: product.modelKey,
    status: 'pending',
    glbPath: product.modelPaths.glb,
    usdzPath: product.modelPaths.usdz,
    glbAvailable: false,
    usdzAvailable: false,
    version: null,
    sourceFile: null,
    usdzSourceFile: null,
    report: {
      originalSizeBytes: null,
      optimizedSizeBytes: null,
      triangleCount: null,
      boundingBox: null,
      actualDimensions: null,
      expectedDimensions: product.dimensions,
      scaleValidationStatus: 'pending',
      scaleNotes: ['No processed asset metadata found for this product yet.'],
      textures: [],
      warnings: [],
      errors: [],
      optimizationsApplied: [],
      processedAt: null,
    },
  };
}

export function getAssetManifest(): AssetManifest {
  return rawManifest;
}

export function getAssetEntry(product: ProductCatalogItem): AssetManifestEntry {
  const entry = rawManifest.assets[product.id];
  if (!entry) {
    return createFallbackEntry(product);
  }
  return entry;
}

export function resolveProduct(product: ProductCatalogItem): ResolvedProduct {
  const asset = getAssetEntry(product);
  const isAssetReady = asset.status === 'ready' && asset.glbAvailable;
  const hasUsdz = isAssetReady && asset.usdzAvailable && Boolean(asset.usdzPath);

  const resolvedGlbUrl = isAssetReady
    ? appendCacheBust(asset.glbPath, asset.version)
    : null;

  const resolvedUsdzUrl = hasUsdz && asset.usdzPath
    ? appendCacheBust(asset.usdzPath, asset.version)
    : null;

  const resolvedIosQuickLookUrl = hasUsdz && asset.usdzPath
    ? buildIosQuickLookUrl(asset.usdzPath, asset.version)
    : null;

  return {
    ...product,
    asset,
    isAssetReady,
    hasUsdz,
    resolvedGlbUrl,
    resolvedUsdzUrl,
    resolvedIosQuickLookUrl,
  };
}

export function getResolvedCatalog(): ResolvedProduct[] {
  return CATALOG.map(resolveProduct);
}

export function getResolvedProductBySlug(slug: string): ResolvedProduct | undefined {
  const product = CATALOG.find((item) => item.slug === slug);
  if (!product) {
    return undefined;
  }
  return resolveProduct(product);
}
