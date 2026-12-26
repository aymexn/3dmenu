import React from 'react';
import {
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { KineticTitle } from '../components/KineticTitle';
import { StudioLighting } from '../components/StudioLighting';
import { HeroProductStage } from '../scenes/HeroProductStage';
import { getNormalizedProgress, type WelcomeHeroLoopProps } from '../types';

/**
 * Deterministic ember particles seeded by index — strictly zero Math.random().
 * Wraps cleanly over [0, 1) so frame 0 matches frame 180 seamlessly.
 */
const EMBER_SPECS = Array.from({ length: 24 }, (_, i) => {
  const seed = (i * 9301 + 49297) % 233280;
  const r1 = seed / 233280;
  const r2 = ((seed * 7 + 131) % 233280) / 233280;
  const r3 = ((seed * 13 + 733) % 233280) / 233280;
  return {
    id: i,
    baseX: 12 + r1 * 76, // % horizontally across burger stage
    phaseOffset: r2,
    size: 2.2 + r3 * 4.4,
    driftAmp: 12 + r1 * 24,
    isWarm: i % 5 !== 0,
    speedTurns: i % 3 === 0 ? 2 : 1,
  };
});

export const WelcomeHeroLoop: React.FC<WelcomeHeroLoopProps> = ({
  modelStaticPath,
  eyebrowText,
  headlineText,
  footerText,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const isPortrait = height > width;
  const t = getNormalizedProgress(frame, { durationInFrames });
  const angle = t * Math.PI * 2;

  // Before the real Pepsi GLB is supplied, animate the photorealistic studio
  // smash burger with seamless 3D parallax, molten-amber light sweeps, and rising embers.
  if (!modelStaticPath) {
    const zoom = 1.045 + Math.sin(angle) * 0.032;
    const panX = Math.sin(angle) * 1.4;
    const panY = Math.cos(angle * 2) * 0.65;
    const tiltY = Math.sin(angle) * 2.2;
    const tiltX = Math.cos(angle) * 1.1;
    const glowShift = 50 + Math.sin(angle) * 18;
    const glowIntensity = 0.24 + (Math.cos(angle * 2) * 0.5 + 0.5) * 0.14;
    const coolGlowShift = 50 - Math.sin(angle) * 20;

    return (
      <AbsoluteFill
        style={{
          backgroundColor: '#050507',
          overflow: 'hidden',
          perspective: '1100px',
        }}
      >
        {/* Seamless 3D breathing photorealistic studio burger plane */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `scale(${zoom.toFixed(4)}) translate3d(${panX.toFixed(2)}%, ${panY.toFixed(2)}%, 0) rotateY(${tiltY.toFixed(2)}deg) rotateX(${tiltX.toFixed(2)}deg)`,
            transformOrigin: '50% 45%',
          }}
        >
          <Img
            src={staticFile(
              isPortrait
                ? 'media/hero-burger-portrait.jpg'
                : 'media/hero-burger-square-src.jpg',
            )}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: isPortrait ? '50% 42%' : '70% 50%',
            }}
          />
        </div>

        {/* Dynamic molten-amber & ember light bloom breathing behind the crust */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            background: `radial-gradient(ellipse 68% 42% at ${glowShift.toFixed(1)}% 44%, rgba(245,185,66,${glowIntensity.toFixed(3)}) 0%, rgba(232,111,45,0.10) 42%, rgba(5,5,7,0) 76%)`,
          }}
        />

        {/* Subtle cool electric-cobalt rim counter-sweep for chromatic richness */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            mixBlendMode: 'screen',
            background: `radial-gradient(ellipse 52% 36% at ${coolGlowShift.toFixed(1)}% 32%, rgba(47,124,246,0.14) 0%, rgba(5,5,7,0) 72%)`,
          }}
        />

        {/* Rising seamless golden embers */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
          }}
        >
          {EMBER_SPECS.map((ember) => {
            const p = (t * ember.speedTurns + ember.phaseOffset) % 1;
            const yPct = 66 - p * 54; // rises from basalt slab up through steam
            const xOffset = Math.sin((p + ember.phaseOffset) * Math.PI * 2) * ember.driftAmp;
            const alpha = Math.sin(p * Math.PI) * (ember.isWarm ? 0.85 : 0.45);
            const color = ember.isWarm ? '#ffca5c' : '#6fb2ff';
            const glow = ember.isWarm
              ? '0 0 12px rgba(245,185,66,0.9), 0 0 24px rgba(232,111,45,0.55)'
              : '0 0 10px rgba(47,124,246,0.85)';

            return (
              <div
                key={ember.id}
                style={{
                  position: 'absolute',
                  left: `${ember.baseX.toFixed(2)}%`,
                  top: `${yPct.toFixed(2)}%`,
                  width: ember.size,
                  height: ember.size,
                  borderRadius: '999px',
                  backgroundColor: color,
                  boxShadow: glow,
                  opacity: Number(alpha.toFixed(3)),
                  transform: `translate3d(${xOffset.toFixed(1)}px, 0, 0)`,
                }}
              />
            );
          })}
        </div>

        {/* Clean dark obsidian top/bottom vignette protecting HTML header & CTA */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: isPortrait
              ? 'linear-gradient(180deg, rgba(5,5,7,0.82) 0%, rgba(5,5,7,0.08) 22%, rgba(5,5,7,0) 56%, rgba(5,5,7,0.75) 78%, rgba(5,5,7,0.98) 100%)'
              : 'radial-gradient(ellipse at 50% 48%, rgba(5,5,7,0) 40%, rgba(5,5,7,0.82) 100%)',
          }}
        />

        {!isPortrait && (
          <KineticTitle
            frame={frame}
            durationInFrames={durationInFrames}
            width={width}
            height={height}
            eyebrowText={eyebrowText}
            headlineText={headlineText}
            footerText={footerText}
          />
        )}
      </AbsoluteFill>
    );
  }

  // Real 3D GLB stage (activated automatically once raw-assets/pepsi.glb is processed)
  return (
    <AbsoluteFill style={{ backgroundColor: '#050507' }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{
          fov: isPortrait ? 38 : 34,
          position: [0, isPortrait ? 0.2 : 0.45, isPortrait ? 7.6 : 5.7],
          near: 0.1,
          far: 40,
        }}
        style={{ width: '100%', height: '100%' }}
      >
        <StudioLighting frame={frame} durationInFrames={durationInFrames} />
        <group position={[0, isPortrait ? 0.65 : 0, 0]}>
          <HeroProductStage
            frame={frame}
            durationInFrames={durationInFrames}
            modelStaticPath={modelStaticPath}
          />
        </group>
      </ThreeCanvas>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'radial-gradient(ellipse at 50% 42%, rgba(5,5,7,0) 38%, rgba(5,5,7,0.8) 100%)',
        }}
      />

      {!isPortrait && (
        <KineticTitle
          frame={frame}
          durationInFrames={durationInFrames}
          width={width}
          height={height}
          eyebrowText={eyebrowText}
          headlineText={headlineText}
          footerText={footerText}
        />
      )}
    </AbsoluteFill>
  );
};
