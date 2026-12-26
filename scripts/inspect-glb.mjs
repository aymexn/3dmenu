import fs from 'node:fs/promises';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { getBounds } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';

/**
 * Inspects a GLB file using @gltf-transform/core and returns accurate
 * world-space bounding box dimensions, triangle counts, node transform notes,
 * and texture metadata without mutating the source file.
 */
export async function inspectGlbFile(filePath, expectedDimensions = null) {
  const stats = await fs.stat(filePath);
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const document = await io.read(filePath);
  const root = document.getRoot();

  const warnings = [];
  const errors = [];
  const scaleNotes = [];

  // Triangle count across all mesh primitives
  let triangleCount = 0;
  for (const mesh of root.listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const mode = prim.getMode();
      // glTF TRIANGLES = 4, TRIANGLE_STRIP = 5, TRIANGLE_FAN = 6
      const indices = prim.getIndices();
      const position = prim.getAttribute('POSITION');
      const vertexCount = indices ? indices.getCount() : position ? position.getCount() : 0;

      if (mode === 4) {
        triangleCount += Math.floor(vertexCount / 3);
      } else if ((mode === 5 || mode === 6) && vertexCount >= 3) {
        triangleCount += vertexCount - 2;
      }
    }
  }

  // World-space bounding box across the default scene (respects node transforms)
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  let boundingBox = null;
  let actualDimensions = null;

  if (scene) {
    const bounds = getBounds(scene);
    const size = [
      round4(bounds.max[0] - bounds.min[0]),
      round4(bounds.max[1] - bounds.min[1]),
      round4(bounds.max[2] - bounds.min[2]),
    ];
    boundingBox = {
      min: [round4(bounds.min[0]), round4(bounds.min[1]), round4(bounds.min[2])],
      max: [round4(bounds.max[0]), round4(bounds.max[1]), round4(bounds.max[2])],
      size,
    };
    actualDimensions = {
      width: size[0],
      height: size[1],
      depth: size[2],
    };

    // Flag non-identity node scales or elevated/offset origins to aid diagnosis
    for (const node of root.listNodes()) {
      const s = node.getScale();
      if (Math.abs(s[0] - 1) > 0.001 || Math.abs(s[1] - 1) > 0.001 || Math.abs(s[2] - 1) > 0.001) {
        scaleNotes.push(
          `Node "${node.getName() || 'unnamed'}" has non-uniform or non-unit scale [${s.map(round4).join(', ')}].`,
        );
      }
    }

    if (Math.abs(bounds.min[1]) > 0.01) {
      scaleNotes.push(
        `Model bottom Y (${round4(bounds.min[1])}m) is offset from origin Y=0. Check placement pivot/origin.`,
      );
    }
  } else {
    errors.push('GLB contains no scene node to compute bounding box.');
  }

  // Texture metadata
  const textures = [];
  for (const tex of root.listTextures()) {
    const image = tex.getImage();
    const mimeType = tex.getMimeType() || 'unknown';
    const sizeArr = tex.getSize();
    const width = sizeArr ? sizeArr[0] : null;
    const height = sizeArr ? sizeArr[1] : null;
    const byteLength = image ? image.byteLength : 0;

    if (!image || byteLength === 0) {
      warnings.push(`Texture "${tex.getName() || 'unnamed'}" has missing or empty image data.`);
    }
    if (mimeType === 'unknown') {
      warnings.push(`Texture "${tex.getName() || 'unnamed'}" has an unrecognized MIME type.`);
    }

    textures.push({
      name: tex.getName() || path.basename(filePath),
      mimeType,
      width,
      height,
      byteLength,
    });
  }

  if (textures.length === 0) {
    warnings.push('No embedded textures detected. Verify whether the model uses untextured PBR materials.');
  }

  // Dimension / scale checks
  let scaleValidationStatus = 'ok';
  if (actualDimensions) {
    const maxAxis = Math.max(actualDimensions.width, actualDimensions.height, actualDimensions.depth);
    if (maxAxis > 1.0) {
      warnings.push(
        `Largest dimension (${maxAxis.toFixed(3)}m) exceeds 1.0m limit for food/drink items. Likely authored in cm or mm instead of meters.`,
      );
      scaleValidationStatus = 'mismatch';
      scaleNotes.push(
        'Do not auto-scale silently. Re-export from the DCC tool (Blender/Maya/etc.) in meters with applied transforms.',
      );
    }

    if (expectedDimensions) {
      const checkAxis = (label, actual, expected) => {
        if (expected <= 0) {
          return { severity: 'ok', note: null };
        }
        const diffRatio = Math.abs(actual - expected) / expected;
        const diffMeters = Math.abs(actual - expected);
        if (diffRatio > 0.2 && diffMeters > 0.01) {
          return {
            severity: 'mismatch',
            note: `${label} mismatch: actual ${actual.toFixed(3)}m vs expected ${expected.toFixed(3)}m (${(diffRatio * 100).toFixed(1)}% off). Check units, node transforms, and geometry bounds.`,
          };
        }
        if (diffRatio > 0.08 && diffMeters > 0.004) {
          return {
            severity: 'warning',
            note: `${label} drift: actual ${actual.toFixed(3)}m vs expected ${expected.toFixed(3)}m (${(diffRatio * 100).toFixed(1)}% off).`,
          };
        }
        return { severity: 'ok', note: null };
      };

      const checks = [
        checkAxis('Width (X)', actualDimensions.width, expectedDimensions.width),
        checkAxis('Height (Y)', actualDimensions.height, expectedDimensions.height),
        checkAxis('Depth (Z)', actualDimensions.depth, expectedDimensions.depth),
      ];

      for (const c of checks) {
        if (c.note) {
          scaleNotes.push(c.note);
          if (c.severity === 'mismatch') {
            warnings.push(c.note);
            scaleValidationStatus = 'mismatch';
          } else if (c.severity === 'warning' && scaleValidationStatus !== 'mismatch') {
            warnings.push(c.note);
            scaleValidationStatus = 'warning';
          }
        }
      }
    }
  } else {
    scaleValidationStatus = 'mismatch';
  }

  return {
    fileSizeBytes: stats.size,
    triangleCount,
    boundingBox,
    actualDimensions,
    textures,
    scaleValidationStatus,
    scaleNotes,
    warnings,
    errors,
  };
}

function round4(value) {
  return Math.round(value * 10000) / 10000;
}
