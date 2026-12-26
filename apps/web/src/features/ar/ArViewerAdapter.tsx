'use client';

import dynamic from 'next/dynamic';
import type { Ref } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import type { ArSessionState, ArViewerPhase } from '@/types/ar';
import type { ResolvedProduct } from '@/types/catalog';
import { ModelPlaceholder3D } from './ModelPlaceholder3D';
import type { ArViewerClientHandle } from './ArViewerClient';

const DynamicArViewerClient = dynamic(
  () => import('./ArViewerClient').then((mod) => mod.ArViewerClient),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[380px] items-center justify-center rounded-[2rem] border border-white/10 bg-[#121212] text-sm text-white/60 sm:min-h-[460px]">
        Preparing 3D viewer…
      </div>
    ),
  },
);

interface ArViewerAdapterProps {
  product: ResolvedProduct;
  viewerRef?: Ref<ArViewerClientHandle>;
  onStatusChange?: (phase: ArViewerPhase) => void;
  onArSessionChange?: (state: ArSessionState) => void;
  onArAvailabilityChange?: (canActivate: boolean) => void;
}

/**
 * Hydration-safe adapter switching between the deliberate placeholder preview
 * (when a product's asset manifest entry is pending or missing) and the real
 * client-only Google <model-viewer> component.
 */
export function ArViewerAdapter({
  product,
  viewerRef,
  onStatusChange,
  onArSessionChange,
  onArAvailabilityChange,
}: ArViewerAdapterProps) {
  if (!product.isAssetReady || !product.resolvedGlbUrl) {
    const reason =
      product.asset.status === 'error'
        ? 'Asset validation reported an error. Run npm run assets:process after inspecting raw-assets.'
        : 'Real 3D GLB model pending final integration. Drag to preview real-world proportions.';

    return (
      <ModelPlaceholder3D
        productName={product.name}
        posterPath={product.posterPath}
        dimensions={product.dimensions}
        volumeOrWeight={product.volumeOrWeight}
        badgeLabel={
          product.asset.status === 'error'
            ? 'Fallback • Asset Error'
            : 'Preview • Model Pending'
        }
        reasonMessage={reason}
      />
    );
  }

  return (
    <ErrorBoundary
      title="3D Viewer Interrupted"
      description="Your device could not initialize the interactive 3D viewer. Try retrying."
    >
      <DynamicArViewerClient
        viewerRef={viewerRef}
        productName={product.name}
        glbUrl={product.resolvedGlbUrl}
        iosQuickLookUrl={product.resolvedIosQuickLookUrl}
        posterPath={product.posterPath}
        dimensions={product.dimensions}
        volumeOrWeight={product.volumeOrWeight}
        onStatusChange={onStatusChange}
        onArSessionChange={onArSessionChange}
        onArAvailabilityChange={onArAvailabilityChange}
      />
    </ErrorBoundary>
  );
}
