'use client';

import { useCallback, useRef, useState } from 'react';
import { IconAlert, IconArCamera, IconCube } from '@/components/Icons';
import { ArPrePermissionSheet } from '@/features/ar/ArPrePermissionSheet';
import { ArViewerAdapter } from '@/features/ar/ArViewerAdapter';
import type { ArViewerClientHandle } from '@/features/ar/ArViewerClient';
import { BrowserCompatibilityBanner } from '@/features/device/BrowserCompatibilityBanner';
import { DeviceCapabilityCard } from '@/features/device/DeviceCapabilityCard';
import { useArCapabilities } from '@/hooks/useArCapabilities';
import { formatBytes, getAssetStatusLabel } from '@/lib/assets';
import type { ArSessionState, ArViewerPhase } from '@/types/ar';
import type { ResolvedProduct } from '@/types/catalog';
import { DesktopQrCard } from './DesktopQrCard';
import { DimensionBadge } from './DimensionBadge';

interface ProductExperienceProps {
  product: ResolvedProduct;
}

export function ProductExperience({ product }: ProductExperienceProps) {
  const capabilities = useArCapabilities();
  const viewerRef = useRef<ArViewerClientHandle | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [viewerPhase, setViewerPhase] = useState<ArViewerPhase>(
    product.isAssetReady ? 'initializing' : 'pending',
  );
  const [arSessionState, setArSessionState] = useState<ArSessionState>('not-presenting');
  const [canViewerActivateAr, setCanViewerActivateAr] = useState(false);
  const [launchFeedback, setLaunchFeedback] = useState<string | null>(null);

  const isIosWithoutUsdz = capabilities.os === 'ios' && !product.hasUsdz;
  const arUnavailableReason = !product.isAssetReady
    ? 'Real 3D GLB model is pending final asset integration. Interactive preview is active.'
    : viewerPhase === 'error'
      ? 'The 3D model failed to load, so AR launch is currently unavailable.'
      : isIosWithoutUsdz
        ? 'An iOS-compatible USDZ file is not configured yet. Interactive 3D preview remains available.'
        : capabilities.ready && !capabilities.isMobile
          ? 'AR tabletop placement requires a compatible mobile device. Scan the QR code with your phone.'
          : capabilities.ready && capabilities.inAppBrowser.isInApp
            ? 'Open this page in Chrome or Safari to launch tabletop AR reliably.'
            : capabilities.ready && capabilities.preferredMode === 'none'
              ? 'This browser did not report AR launch support. Use the interactive 3D viewer instead.'
              : null;

  const canOfferArLaunch =
    product.isAssetReady &&
    viewerPhase === 'ready' &&
    capabilities.ready &&
    capabilities.isMobile &&
    !isIosWithoutUsdz &&
    capabilities.preferredMode !== 'none' &&
    !capabilities.inAppBrowser.isInApp;

  const handleOpenArSheet = useCallback(() => {
    setLaunchFeedback(null);
    setSheetOpen(true);
  }, []);

  const handleConfirmLaunch = useCallback(async () => {
    setSheetOpen(false);
    setLaunchFeedback(null);

    if (!viewerRef.current) {
      setLaunchFeedback('AR viewer is not ready yet. Please try again in a moment.');
      return;
    }

    const launched = await viewerRef.current.activateAr();
    if (!launched) {
      setLaunchFeedback(
        'This device or browser could not start an AR session. Use the interactive 3D viewer instead.',
      );
    }
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:pb-12">
      {capabilities.ready && capabilities.inAppBrowser.isInApp && (
        <div className="mb-5">
          <BrowserCompatibilityBanner inAppBrowser={capabilities.inAppBrowser} />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(340px,0.75fr)] lg:items-start">
        {/* Main 3D / AR Stage */}
        <div className="space-y-3">
          <ArViewerAdapter
            product={product}
            viewerRef={viewerRef}
            onStatusChange={setViewerPhase}
            onArSessionChange={setArSessionState}
            onArAvailabilityChange={setCanViewerActivateAr}
          />

          {arSessionState === 'failed' && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-2xl border border-[#F5B942]/40 bg-[#1A1610] px-4 py-3 text-xs text-white/85"
            >
              <IconAlert className="h-4 w-4 shrink-0 text-[#F5B942]" />
              <span>
                AR session could not start on this device. You can continue inspecting in 3D.
              </span>
            </div>
          )}

          {launchFeedback && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-2xl border border-[#F5B942]/40 bg-[#1A1610] px-4 py-3 text-xs text-white/85"
            >
              <IconAlert className="h-4 w-4 shrink-0 text-[#F5B942]" />
              <span>{launchFeedback}</span>
            </div>
          )}
        </div>

        {/* Product info, dimensions, AR status, QR fallback */}
        <div className="space-y-4">
          <div className="rounded-[1.75rem] border border-white/[0.1] bg-[#0D0D12] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-medium uppercase tracking-[0.26em] text-[#F5B942]">
                {product.category}
              </span>
              <span
                className={`liquid-glass liquid-glass-dark inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] ${
                  product.isAssetReady ? 'text-[#F5B942]' : 'text-white/80'
                }`}
              >
                <IconCube className="h-3.5 w-3.5 text-[#2F7CF6]" />
                <span>{getAssetStatusLabel(product.asset.status)}</span>
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-3">
              <h1 className="text-4xl font-medium tracking-[-0.03em] text-white">
                {product.name}
              </h1>
              {product.volumeOrWeight && (
                <span className="font-serif text-lg italic text-white/65">
                  {product.volumeOrWeight}
                </span>
              )}
            </div>

            <p className="mt-3 text-sm leading-relaxed text-white/65">
              {product.description}
            </p>

            {/* Primary desktop/tablet AR CTA or honest unavailable state */}
            <div className="mt-6 hidden lg:block">
              <ArActionButton
                canOfferArLaunch={canOfferArLaunch}
                canViewerActivateAr={canViewerActivateAr}
                isAssetReady={product.isAssetReady}
                unavailableReason={arUnavailableReason}
                onStartAr={handleOpenArSheet}
              />
            </div>
          </div>

          <DimensionBadge
            dimensions={product.dimensions}
            scaleStatus={product.asset.report.scaleValidationStatus}
          />

          {/* Show honest asset telemetry when available */}
          {product.isAssetReady && (
            <section
              aria-label="Optimized model details"
              className="grid grid-cols-2 gap-3 rounded-3xl border border-white/10 bg-[#151515] p-5 text-xs"
            >
              <div>
                <p className="text-white/50">GLB Size</p>
                <p className="mt-0.5 font-semibold tabular-nums text-white">
                  {formatBytes(product.asset.report.optimizedSizeBytes)}
                </p>
              </div>
              <div>
                <p className="text-white/50">Triangles</p>
                <p className="mt-0.5 font-semibold tabular-nums text-white">
                  {product.asset.report.triangleCount !== null
                    ? product.asset.report.triangleCount.toLocaleString('en-US')
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-white/50">iOS USDZ</p>
                <p className="mt-0.5 font-semibold text-white">
                  {product.hasUsdz ? 'Configured (fixed scale)' : 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-white/50">Format</p>
                <p className="mt-0.5 font-semibold text-white">GLB + Meshopt</p>
              </div>
            </section>
          )}

          <DeviceCapabilityCard capabilities={capabilities} />

          {/* Desktop / non-mobile QR handoff card */}
          {(!capabilities.ready || !capabilities.isMobile) && (
            <DesktopQrCard productName={product.name} slug={product.slug} />
          )}
        </div>
      </div>

      {/* Bottom-anchored mobile AR control bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#050507]/92 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto max-w-lg">
          <ArActionButton
            canOfferArLaunch={canOfferArLaunch}
            canViewerActivateAr={canViewerActivateAr}
            isAssetReady={product.isAssetReady}
            unavailableReason={arUnavailableReason}
            onStartAr={handleOpenArSheet}
          />
        </div>
      </div>

      <ArPrePermissionSheet
        open={sheetOpen}
        productName={product.name}
        capabilities={capabilities}
        onClose={() => setSheetOpen(false)}
        onConfirmLaunch={() => void handleConfirmLaunch()}
      />
    </div>
  );
}

interface ArActionButtonProps {
  canOfferArLaunch: boolean;
  canViewerActivateAr: boolean;
  isAssetReady: boolean;
  unavailableReason: string | null;
  onStartAr: () => void;
}

function ArActionButton({
  canOfferArLaunch,
  canViewerActivateAr,
  isAssetReady,
  unavailableReason,
  onStartAr,
}: ArActionButtonProps) {
  if (!canOfferArLaunch) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          disabled
          className="inline-flex h-14 w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-full border border-white/15 bg-[#202020] px-6 text-sm font-semibold text-white/50"
        >
          <IconArCamera className="h-5 w-5" />
          <span>{isAssetReady ? 'AR Unavailable on This Device' : 'AR Unavailable — Model Pending'}</span>
        </button>
        {unavailableReason && (
          <p className="text-center text-xs leading-relaxed text-white/55">
            {unavailableReason}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onStartAr}
        className="cta-amber inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-full px-6 text-sm font-semibold transition-transform hover:brightness-110 active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <IconArCamera className="h-5 w-5" />
        <span>Start AR</span>
      </button>
      {!canViewerActivateAr && (
        <p className="text-center text-[11px] text-white/50">
          Native AR launch may hand off to your device viewer if supported.
        </p>
      )}
    </div>
  );
}
