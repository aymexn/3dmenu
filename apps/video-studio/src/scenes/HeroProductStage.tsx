import React from 'react';
import { getNormalizedProgress } from '../types';
import { useOptionalGlbModel } from '../assets/model-loader';

interface HeroProductStageProps {
  frame: number;
  durationInFrames: number;
  modelStaticPath: string | null;
}

/**
 * Deterministic 3D product stage.
 * - Renders the real GLB when modelStaticPath is provided and loads cleanly.
 * - Falls back seamlessly to a polished metallic studio cylinder matching the
 *   0.066m : 0.115m aspect ratio of a 330 ml beverage can before integration.
 */
export const HeroProductStage: React.FC<HeroProductStageProps> = ({
  frame,
  durationInFrames,
  modelStaticPath,
}) => {
  const t = getNormalizedProgress(frame, { durationInFrames });
  const angle = t * Math.PI * 2;
  const loadedModel = useOptionalGlbModel(modelStaticPath);

  const bobY = Math.sin(angle * 2) * 0.06;
  const tiltZ = Math.sin(angle) * 0.045;
  const ringRotationY = -angle;

  const hasValidRealModel =
    Boolean(loadedModel) && !loadedModel?.error && (loadedModel?.scene.children.length ?? 0) > 0;

  return (
    <group>
      {/* Reflective dark obsidian studio plinth */}
      <mesh position={[0, -1.26, 0]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.82, 0.24, 64]} />
        <meshStandardMaterial
          color="#121214"
          metalness={0.78}
          roughness={0.28}
        />
      </mesh>

      {/* Gold inlaid turntable rim (offset +0.006 above plinth top to prevent z-fighting) */}
      <mesh position={[0, -1.134, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.42, 1.49, 96]} />
        <meshStandardMaterial
          color="#C8A45D"
          emissive="#C8A45D"
          emissiveIntensity={0.45}
          metalness={0.85}
          roughness={0.26}
        />
      </mesh>

      {/* Orbiting subtle halo ring sized clear of top/bottom typography */}
      <group rotation={[0.2, ringRotationY, -0.14]} position={[0, 0.0, 0]}>
        <mesh>
          <torusGeometry args={[1.32, 0.011, 16, 128]} />
          <meshStandardMaterial
            color="#C8A45D"
            emissive="#C8A45D"
            emissiveIntensity={0.55}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* Subtle studio floor backdrop */}
      <mesh position={[0, -1.39, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial
          color="#0a0a0c"
          metalness={0.62}
          roughness={0.42}
        />
      </mesh>

      {/* Hero rotating product */}
      <group
        position={[0, bobY, 0]}
        rotation={[0.04, angle, tiltZ]}
      >
        {hasValidRealModel && loadedModel ? (
          <primitive object={loadedModel.scene} />
        ) : (
          <PlaceholderCan />
        )}
      </group>
    </group>
  );
};

/**
 * Polished brushed-metal cylinder matching 330 ml EU can proportions
 * (width 0.066m : height 0.115m ≈ 1 : 1.742).
 */
const PlaceholderCan: React.FC = () => {
  const radius = 0.62;
  const bodyHeight = radius * 2 * (0.115 / 0.066) * 0.88; // ≈ 1.90

  return (
    <group position={[0, -0.04, 0]}>
      {/* Main metallic body tuned for clean softbox readability */}
      <mesh>
        <cylinderGeometry args={[radius, radius, bodyHeight, 64, 1, false]} />
        <meshStandardMaterial
          color="#2c3a54"
          metalness={0.62}
          roughness={0.32}
        />
      </mesh>

      {/* Signature warm-gold equatorial studio band */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[radius + 0.005, radius + 0.005, 0.11, 64, 1, true]} />
        <meshStandardMaterial
          color="#C8A45D"
          emissive="#C8A45D"
          emissiveIntensity={0.32}
          metalness={0.78}
          roughness={0.24}
        />
      </mesh>

      {/* Brushed silver upper shoulder */}
      <mesh position={[0, bodyHeight / 2 + 0.065, 0]}>
        <cylinderGeometry args={[radius * 0.86, radius, 0.13, 64]} />
        <meshStandardMaterial
          color="#cfd5df"
          metalness={0.95}
          roughness={0.18}
        />
      </mesh>

      {/* Upper chime rim */}
      <mesh position={[0, bodyHeight / 2 + 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius * 0.84, 0.032, 16, 64]} />
        <meshStandardMaterial
          color="#e4e8ef"
          metalness={0.96}
          roughness={0.14}
        />
      </mesh>

      {/* Pull-tab silhouette */}
      <mesh position={[0.04, bodyHeight / 2 + 0.155, 0.08]} rotation={[0.05, 0.2, 0]}>
        <boxGeometry args={[0.14, 0.022, 0.28]} />
        <meshStandardMaterial
          color="#d5dae4"
          metalness={0.96}
          roughness={0.2}
        />
      </mesh>

      {/* Lower brushed aluminum taper */}
      <mesh position={[0, -bodyHeight / 2 - 0.065, 0]}>
        <cylinderGeometry args={[radius, radius * 0.86, 0.13, 64]} />
        <meshStandardMaterial
          color="#b9c0cc"
          metalness={0.94}
          roughness={0.22}
        />
      </mesh>
    </group>
  );
};
