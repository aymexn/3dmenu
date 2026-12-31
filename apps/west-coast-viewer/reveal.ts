import * as T from "three";

type Piece = T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;

// Linear light RGB gain and relative roughness. The assembled materials have
// contact shading baked in that needs lifting when the stack separates.
const finish: Record<number, number[]> = {
  1: [1.51, 1.51, 1.51, 0.85],
  2: [1.24, 1.11, 0.86, 0.75],
  3: [0.98, 1.26, 0.53, 1.12],
  4: [1.46, 1.09, 0.83, 0.75],
  5: [1.24, 1.16, 0.86, 0.78],
  6: [1.33, 1.18, 0.77, 0.82],
  7: [1.51, 1.15, 0.81, 0.84],
  8: [0.78, 0.77, 0.59, 0.87],
  9: [1.95, 1.39, 0.75, 0.88],
  10: [0.76, 0.93, 0.93, 1.18],
  11: [1.04, 0.98, 0.83, 0.94],
};

export function stageReveal(pieces: Piece[]) {
  // Match the reference on a 2:1 phone. Fit other aspect ratios with a
  // single horizontal correction for the food, leaving the flag undistorted.
  const food = new T.Group();
  pieces[0]!.parent!.add(food);
  for (const piece of pieces) if (piece.userData.layer <= 12) food.add(piece);
  const surfaces = pieces.map((m) => {
    const mat = m.material,
      base = mat.color.clone();
    const [r = 1, g = 1, b = 1, k = 1] = finish[m.userData.layer] ?? [];
    const relief = mat.normalScale.clone();
    const depth =
      ({ 1: 2.8, 2: 1.55, 3: 0.73, 4: 0.9, 8: 0.8 } as Record<number, number>)[
        m.userData.layer
      ] ?? 1;
    return {
      mat,
      base,
      relief,
      depth,
      gain: base.clone().multiply(new T.Color(r, g, b)),
      rough: mat.roughness,
      k,
    };
  });
  return (amount: number, breadth: number) => {
    const fit = T.MathUtils.lerp(1, breadth / 1.24, amount);
    food.scale.set(fit, 1, fit);
    for (const { mat, base, relief, depth, gain, rough, k } of surfaces) {
      mat.normalScale
        .copy(relief)
        .multiplyScalar(T.MathUtils.lerp(1, depth, amount));
      mat.color.lerpColors(base, gain, amount);
      mat.roughness = rough * T.MathUtils.lerp(1, k, amount);
    }
  };
}
