import React from 'react';
import { getNormalizedProgress } from '../types';

interface KineticTitleProps {
  frame: number;
  durationInFrames: number;
  width: number;
  height: number;
  eyebrowText: string;
  headlineText: string;
  footerText: string;
}

/**
 * Minimal, seamless-looping kinetic typography anchored to the studio margins.
 * Uses only deterministic sinusoidal motion so frame 0 matches frame 180.
 */
export const KineticTitle: React.FC<KineticTitleProps> = ({
  frame,
  durationInFrames,
  width,
  height,
  eyebrowText,
  headlineText,
  footerText,
}) => {
  const t = getNormalizedProgress(frame, { durationInFrames });
  const phase = t * Math.PI * 2;
  const isPortrait = height > width;

  const headlineDriftY = Math.sin(phase) * (isPortrait ? 5 : 4);
  const trackingPx = (isPortrait ? 4.2 : 5.0) + Math.sin(phase) * 0.7;
  const lineWidthPct = 36 + Math.sin(phase * 2) * 8;
  const eyebrowOpacity = 0.76 + Math.sin(phase) * 0.14;
  const shimmerX = (t * 160 - 30);

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isPortrait ? '74px 48px 82px' : '58px 64px 62px',
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        color: '#FFFFFF',
      }}
    >
      {/* Top branding block */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: isPortrait ? 18 : 14,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 22px',
            borderRadius: 999,
            border: '1px solid rgba(200, 164, 93, 0.45)',
            backgroundColor: 'rgba(10, 10, 10, 0.6)',
            opacity: eyebrowOpacity,
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              backgroundColor: '#C8A45D',
            }}
          />
          <span
            style={{
              fontSize: isPortrait ? 14 : 15,
              fontWeight: 600,
              letterSpacing: '0.24em',
              color: '#C8A45D',
            }}
          >
            {eyebrowText}
          </span>
        </div>

        <h1
          style={{
            margin: 0,
            fontSize: isPortrait ? 40 : 46,
            fontWeight: 700,
            letterSpacing: `${trackingPx}px`,
            lineHeight: 1.12,
            textTransform: 'uppercase',
            transform: `translateY(${headlineDriftY}px)`,
            textShadow: '0 8px 32px rgba(0, 0, 0, 0.75)',
          }}
        >
          {headlineText}
        </h1>

        <div
          style={{
            position: 'relative',
            width: `${lineWidthPct}%`,
            height: 2,
            backgroundColor: 'rgba(200, 164, 93, 0.25)',
            overflow: 'hidden',
            borderRadius: 999,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: `${shimmerX}%`,
              width: '32%',
              background:
                'linear-gradient(90deg, transparent, #C8A45D, #FFFFFF, #C8A45D, transparent)',
            }}
          />
        </div>
      </div>

      {/* Bottom location signature */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          textAlign: 'center',
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: isPortrait ? 18 : 20,
            fontWeight: 600,
            letterSpacing: '0.28em',
            color: 'rgba(255, 255, 255, 0.92)',
            textTransform: 'uppercase',
          }}
        >
          {footerText}
        </p>
        <p
          style={{
            margin: 0,
            fontSize: isPortrait ? 13 : 14,
            fontWeight: 500,
            letterSpacing: '0.26em',
            color: 'rgba(200, 164, 93, 0.8)',
            textTransform: 'uppercase',
          }}
        >
          1:1 WEB AR MENU • ZERO INSTALL
        </p>
      </div>
    </div>
  );
};
