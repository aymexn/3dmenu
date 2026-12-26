'use client';

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { IconAlert, IconPause, IconPlay, IconReset } from '@/components/Icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ArSessionState, ArViewerPhase } from '@/types/ar';
import type { ModelViewerElement } from './model-viewer';
import { ModelPlaceholder3D } from './ModelPlaceholder3D';
import type { DimensionsMeters } from '@/types/asset';

export interface ArViewerClientHandle {
  activateAr: () => Promise<boolean>;
}

interface ArViewerClientProps {
  viewerRef?: Ref<ArViewerClientHandle>;
  productName: string;
  glbUrl: string;
  iosQuickLookUrl: string | null;
  posterPath: string;
  dimensions: DimensionsMeters;
  volumeOrWeight?: string;
  onStatusChange?: (phase: ArViewerPhase) => void;
  onArSessionChange?: (state: ArSessionState) => void;
  onArAvailabilityChange?: (canActivate: boolean) => void;
}

/**
 * Client-only Google <model-viewer> component.
 * Never imported during SSR — loaded dynamically through ArViewerAdapter.
 */
export function ArViewerClient({
  viewerRef: forwardedViewerRef,
  productName,
  glbUrl,
  iosQuickLookUrl,
  posterPath,
  dimensions,
  volumeOrWeight,
  onStatusChange,
  onArSessionChange,
  onArAvailabilityChange,
}: ArViewerClientProps) {
  const viewerRef = useRef<ModelViewerElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [elementDefined, setElementDefined] = useState(false);
  const [phase, setPhase] = useState<ArViewerPhase>('initializing');
  const [progress, setProgress] = useState(0);
  const [autoRotateEnabled, setAutoRotateEnabled] = useState(true);
  const [arPresenting, setArPresenting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updatePhase = (next: ArViewerPhase) => {
    setPhase(next);
    onStatusChange?.(next);
  };

  useEffect(() => {
    let active = true;

    async function loadModelViewer() {
      try {
        const mvModule = await import('@google/model-viewer');
        const ModelViewerCtor = (
          mvModule as { ModelViewerElement?: { meshoptDecoderLocation?: string } }
        ).ModelViewerElement;
        if (ModelViewerCtor) {
          ModelViewerCtor.meshoptDecoderLocation = '/decoders/meshopt_decoder.js';
        }
        if (!active) {
          return;
        }
        setElementDefined(true);
        updatePhase('loading');
      } catch {
        if (!active) {
          return;
        }
        setErrorMessage('Could not initialize the 3D AR viewer library.');
        updatePhase('error');
      }
    }

    void loadModelViewer();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const element = viewerRef.current;
    if (!element || !elementDefined) {
      return;
    }

    const handleProgress = (event: Event) => {
      const detail = (event as CustomEvent<{ totalProgress?: number }>).detail;
      const value = typeof detail?.totalProgress === 'number' ? detail.totalProgress : 0;
      setProgress(Math.max(0, Math.min(1, value)));
    };

    const handleLoad = () => {
      setProgress(1);
      setErrorMessage(null);
      updatePhase('ready');
      onArAvailabilityChange?.(Boolean(element.canActivateAR));
    };

    const handleError = () => {
      setErrorMessage('The 3D model could not be loaded.');
      updatePhase('error');
      onArAvailabilityChange?.(false);
    };

    const handleArStatus = (event: Event) => {
      const status = (event as CustomEvent<{ status?: ArSessionState }>).detail?.status;
      if (!status) {
        return;
      }
      setArPresenting(status === 'session-started' || status === 'object-placed');
      onArSessionChange?.(status);
    };

    element.addEventListener('progress', handleProgress);
    element.addEventListener('load', handleLoad);
    element.addEventListener('error', handleError);
    element.addEventListener('ar-status', handleArStatus);

    return () => {
      element.removeEventListener('progress', handleProgress);
      element.removeEventListener('load', handleLoad);
      element.removeEventListener('error', handleError);
      element.removeEventListener('ar-status', handleArStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elementDefined, glbUrl]);

  useImperativeHandle(
    forwardedViewerRef,
    () => ({
      activateAr: async () => {
        const element = viewerRef.current;
        if (!element || typeof element.activateAR !== 'function') {
          return false;
        }
        try {
          await element.activateAR();
          return true;
        } catch {
          onArSessionChange?.('failed');
          return false;
        }
      },
    }),
    [onArSessionChange],
  );

  const shouldAutoRotate = autoRotateEnabled && !reducedMotion && !arPresenting;

  if (phase === 'error') {
    return (
      <div className="space-y-3">
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl border border-[#F5B942]/40 bg-[#1A1610] px-4 py-3 text-xs text-white/85"
        >
          <IconAlert className="h-4 w-4 shrink-0 text-[#F5B942]" />
          <span>{errorMessage ?? 'Model unavailable. Showing safe fallback preview.'}</span>
        </div>
        <ModelPlaceholder3D
          productName={productName}
          posterPath={posterPath}
          dimensions={dimensions}
          volumeOrWeight={volumeOrWeight}
          badgeLabel="Fallback • Load Error"
          reasonMessage="The configured GLB file could not be loaded."
        />
      </div>
    );
  }

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[#07070A] sm:h-[580px]">
      {/* Subtle cobalt + amber studio rim backdrop behind WebGL canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 50% 56% at 32% 48%, rgba(47,124,246,0.16) 0%, transparent 72%), radial-gradient(ellipse 46% 52% at 72% 52%, rgba(245,185,66,0.14) 0%, transparent 72%)',
        }}
      />
      {elementDefined && (
        <model-viewer
          ref={viewerRef}
          src={glbUrl}
          ios-src={iosQuickLookUrl ?? undefined}
          poster={posterPath}
          alt={`3D model of ${productName} at 1:1 physical scale`}
          ar
          ar-modes="webxr scene-viewer quick-look"
          ar-scale="fixed"
          camera-controls
          shadow-intensity="1"
          shadow-softness="0.85"
          environment-image="neutral"
          auto-rotate={shouldAutoRotate ? true : undefined}
          auto-rotate-delay="1200"
          rotation-per-second="18deg"
          interaction-prompt="none"
          camera-orbit="20deg 78deg 145%"
          field-of-view="32deg"
          reveal="auto"
          loading="eager"
          style={{
            width: '100%',
            height: '100%',
            backgroundColor: 'transparent',
          }}
        />
      )}

      {/* Loading progress overlay */}
      {(phase === 'initializing' || phase === 'loading') && (
        <div
          className="pointer-events-none absolute inset-x-4 bottom-16 z-20 rounded-2xl border border-white/10 bg-[#0A0A0A]/85 p-3 backdrop-blur-md"
          aria-live="polite"
        >
          <div className="flex items-center justify-between text-xs text-white/80">
            <span>Loading 3D model…</span>
            <span className="tabular-nums text-[#F5B942]">{Math.round(progress * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#F5B942] transition-[width] duration-200"
              style={{ width: `${Math.max(6, Math.round(progress * 100))}%` }}
            />
          </div>
        </div>
      )}

      {/* Subtle viewer controls */}
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        {!reducedMotion && (
          <button
            type="button"
            onClick={() => setAutoRotateEnabled((prev) => !prev)}
            aria-label={autoRotateEnabled ? 'Pause auto-rotation' : 'Resume auto-rotation'}
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0A0A0A]/80 text-white backdrop-blur-md transition-colors hover:border-[#F5B942] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
          >
            {autoRotateEnabled ? <IconPause className="h-4 w-4" /> : <IconPlay className="h-4 w-4" />}
          </button>
        )}
        <button
          type="button"
          onClick={() => viewerRef.current?.jumpCameraToGoal?.()}
          aria-label="Reset camera view"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-[#0A0A0A]/80 text-white backdrop-blur-md transition-colors hover:border-[#F5B942] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
        >
          <IconReset className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
