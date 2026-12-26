import { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

export interface LoadedStudioModel {
  scene: THREE.Group;
  error: string | null;
}

/**
 * Loads an optional GLB placed in apps/video-studio/public/ using Remotion's
 * delayRender/continueRender lifecycle so frame 0 waits until geometry is ready.
 * Supports Meshopt-compressed GLBs via Three.js MeshoptDecoder.
 */
export function useOptionalGlbModel(modelStaticPath: string | null): LoadedStudioModel | null {
  const [state, setState] = useState<LoadedStudioModel | null>(null);

  useEffect(() => {
    if (!modelStaticPath) {
      setState(null);
      return;
    }

    const handle = delayRender(`Loading GLB asset: ${modelStaticPath}`);
    let cancelled = false;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    const url = staticFile(modelStaticPath);
    loader.load(
      url,
      (gltf) => {
        if (cancelled) {
          continueRender(handle);
          return;
        }

        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Normalize visual height to 2.15 studio units while preserving aspect ratio
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 2.15 / maxDim;
        root.scale.setScalar(scale);
        root.position.set(
          -center.x * scale,
          -box.min.y * scale - 1.05,
          -center.z * scale,
        );

        setState({ scene: root, error: null });
        continueRender(handle);
      },
      undefined,
      (err) => {
        if (!cancelled) {
          setState({
            scene: new THREE.Group(),
            error: err instanceof Error ? err.message : 'Failed to load GLB',
          });
        }
        continueRender(handle);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [modelStaticPath]);

  return state;
}
