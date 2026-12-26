'use client';

import {
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { IconCube, IconReset } from '@/components/Icons';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatDimensionsCm } from '@/lib/assets';
import type { DimensionsMeters } from '@/types/asset';

interface ModelPlaceholder3DProps {
  productName: string;
  posterPath: string;
  dimensions: DimensionsMeters;
  volumeOrWeight?: string;
  badgeLabel?: string;
  reasonMessage?: string;
}

/**
 * Interactive 3D perspective tilt preview backed by the photorealistic studio
 * product render. Tilts smoothly in 3D space with dynamic cobalt/amber specular
 * light sweeps and parallax calibration callouts without importing Three.js
 * into apps/web.
 */
export function ModelPlaceholder3D({
  productName,
  posterPath,
  dimensions,
  volumeOrWeight,
  badgeLabel = 'Preview • Model Pending',
  reasonMessage,
}: ModelPlaceholder3DProps) {
  const reducedMotion = useReducedMotion();
  const [rotX, setRotX] = useState(0);
  const [rotY, setRotY] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [glareX, setGlareX] = useState(50);
  const [glareY, setGlareY] = useState(38);
  const [isDragging, setIsDragging] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragOriginRef = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragOriginRef.current = {
        x: event.clientX,
        y: event.clientY,
        rx: rotX,
        ry: rotY,
      };
      setIsDragging(true);
    },
    [reducedMotion, rotX, rotY],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (reducedMotion) return;
      const stage = stageRef.current;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        const nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
        const ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
        setGlareX(nx * 100);
        setGlareY(ny * 100);

        if (!isDragging) {
          // Gentle hover parallax tilt on desktop pointers
          setRotY((nx - 0.5) * 16);
          setRotX((0.5 - ny) * 10);
          return;
        }
      }

      const origin = dragOriginRef.current;
      if (!origin) return;
      const dx = event.clientX - origin.x;
      const dy = event.clientY - origin.y;
      setRotY(Math.max(-24, Math.min(24, origin.ry + dx * 0.14)));
      setRotX(Math.max(-16, Math.min(16, origin.rx - dy * 0.12)));
    },
    [isDragging, reducedMotion],
  );

  const handlePointerUp = useCallback(() => {
    dragOriginRef.current = null;
    setIsDragging(false);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (!isDragging) {
      setRotX(0);
      setRotY(0);
      setGlareX(50);
      setGlareY(38);
    }
  }, [isDragging]);

  const handleReset = useCallback(() => {
    setRotX(0);
    setRotY(0);
    setZoom(1);
    setGlareX(50);
    setGlareY(38);
  }, []);

  return (
    <div className="relative flex h-full min-h-[400px] w-full flex-col overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[#07070A] sm:min-h-[500px]">
      {/* Vivid electric-cobalt + molten-amber studio glow behind product */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 28% 46%, rgba(47,124,246,0.22) 0%, transparent 72%), radial-gradient(ellipse 44% 50% at 74% 50%, rgba(245,185,66,0.2) 0%, transparent 72%)',
        }}
      />

      {/* Top floating status + reset control */}
      <div className="relative z-20 flex items-center justify-between gap-2 px-4 pt-4">
        <span className="liquid-glass liquid-glass-dark inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F5B942] sm:text-[11px]">
          <IconCube className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{badgeLabel}</span>
        </span>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset 3D tilt view"
          className="liquid-glass liquid-glass-dark inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white transition-transform hover:scale-[1.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B942]"
        >
          <IconReset className="h-4 w-4" />
        </button>
      </div>

      {/* Interactive 3D perspective studio stage */}
      <div
        ref={stageRef}
        role="img"
        aria-label={`Interactive 3D studio preview of ${productName}. Drag to tilt and inspect light reflections. Real 3D GLB model pending.`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onWheel={(event) => {
          event.preventDefault();
          setZoom((prev) => Math.max(0.88, Math.min(1.2, prev - event.deltaY * 0.0006)));
        }}
        className={`relative z-10 flex flex-1 touch-none select-none items-center justify-center px-6 py-4 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{ perspective: '1100px' }}
      >
        {/* 3D tilting product pedestal */}
        <div
          className="relative flex items-center justify-center"
          style={{
            transformStyle: 'preserve-3d',
            transform: `scale(${zoom}) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`,
            transition: isDragging ? 'none' : 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Floating ground calibration ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-2 left-1/2 h-14 w-[82%] -translate-x-1/2 rounded-full border border-[#F5B942]/30"
            style={{
              transform: 'translateZ(-18px) rotateX(68deg)',
              boxShadow: '0 0 36px rgba(47,124,246,0.22), 0 0 60px rgba(245,185,66,0.12)',
            }}
          />

          {/* Photorealistic studio product frame */}
          <div
            className="relative overflow-hidden rounded-[1.5rem]"
            style={{
              width: 'min(290px, 68vw)',
              aspectRatio: '3 / 4',
              boxShadow:
                '0 32px 68px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.08)',
              transform: 'translateZ(10px)',
            }}
          >
            {!imgFailed ? (
              <img
                src={posterPath}
                alt={`Chilled ${productName} studio render`}
                draggable={false}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-[#101015] text-white/70">
                <IconCube className="h-10 w-10 text-[#F5B942]" />
                <span className="mt-2 text-xs uppercase tracking-[0.2em]">{productName}</span>
              </div>
            )}

            {/* Dynamic pointer-reactive dual-tone specular glare */}
            {!reducedMotion && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 mix-blend-screen"
                style={{
                  background: `radial-gradient(circle 160px at ${glareX.toFixed(1)}% ${glareY.toFixed(1)}%, rgba(255,235,190,0.22) 0%, rgba(47,124,246,0.12) 45%, transparent 78%)`,
                }}
              />
            )}

            {/* Seamless obsidian inner edge vignette */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[1.5rem]"
              style={{
                boxShadow: 'inset 0 0 40px rgba(5,5,7,0.55)',
              }}
            />
          </div>

          {/* Floating parallax physical-height callout chip */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-3 bottom-10 hidden items-center gap-2 rounded-full border border-[#F5B942]/45 bg-[#0A0A0E]/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5B942] shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-md sm:flex"
            style={{ transform: 'translateZ(42px)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#2F7CF6]" />
            <span>{(dimensions.height * 100).toFixed(1)} cm</span>
          </div>
        </div>
      </div>

      {/* Minimal footer metadata */}
      <div className="relative z-20 border-t border-white/[0.08] bg-[#050507]/90 px-4 py-3 text-center backdrop-blur-md">
        <p className="text-xs font-medium text-white/90">
          Target 1:1 scale: {formatDimensionsCm(dimensions)}
          {volumeOrWeight ? ` • ${volumeOrWeight}` : ''}
        </p>
        <p className="mt-0.5 text-[11px] text-white/55">
          {reasonMessage ?? 'Drag or move over preview to tilt in 3D. Real GLB pending.'}
        </p>
      </div>
    </div>
  );
}
