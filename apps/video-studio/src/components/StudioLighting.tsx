import React from 'react';
import { getNormalizedProgress } from '../types';

interface StudioLightingProps {
  frame: number;
  durationInFrames: number;
}

/**
 * Rich obsidian studio lighting with molten amber-gold key light and
 * crisp electric-cobalt rim light (matching the upgraded product palette).
 */
export const StudioLighting: React.FC<StudioLightingProps> = ({
  frame,
  durationInFrames,
}) => {
  const t = getNormalizedProgress(frame, { durationInFrames });
  const angle = t * Math.PI * 2;

  const keyX = Math.sin(angle) * 3.9;
  const keyZ = Math.cos(angle) * 3.9 + 1.2;
  const rimX = -Math.sin(angle + 0.5) * 4.4;
  const rimZ = -Math.cos(angle + 0.5) * 3.6 - 1.2;

  return (
    <>
      <color attach="background" args={['#050507']} />
      <fog attach="fog" args={['#050507', 6.5, 16]} />

      <ambientLight intensity={0.42} color="#e4eaf5" />
      <hemisphereLight args={['#ffecd0', '#111827', 0.9]} />

      {/* Molten amber-gold sweeping key light */}
      <directionalLight
        position={[keyX, 4.4, keyZ]}
        intensity={3.1}
        color="#f5b942"
      />

      {/* Electric cobalt-blue cool rim light */}
      <directionalLight
        position={[rimX, 2.8, rimZ]}
        intensity={3.2}
        color="#4a90ff"
      />

      {/* Broad soft studio side cards so metallic curves glow cleanly */}
      <directionalLight
        position={[-4.5, 1.2, 3.2]}
        intensity={1.6}
        color="#5fa0ff"
      />
      <directionalLight
        position={[4.5, 0.8, 2.8]}
        intensity={1.45}
        color="#ffcb66"
      />

      {/* Dramatic warm ember backlight */}
      <pointLight
        position={[0, 1.3, -2.8]}
        intensity={22}
        distance={9}
        decay={2}
        color="#e86f2d"
      />

      {/* Subtle front fill */}
      <pointLight
        position={[0, 0.1, 3.8]}
        intensity={4.0}
        distance={8}
        decay={2}
        color="#faf9f6"
      />
    </>
  );
};
