// Bake hemispherical visibility at each vertex. Rasterize from a Fibonacci sphere.
export function bake(parts) {
  const S = 448,
    depth = new Float32Array(S * S),
    dirs = 80;
  const xyz = [],
    idx = [],
    nor = [];
  for (const p of parts) {
    const first = xyz.length / 3;
    for (let i of p.idx) idx.push(i + first);
    for (let a of p.pos) xyz.push(a);
    for (let a of p.norm) nor.push(a);
  }
  const count = xyz.length / 3,
    U = new Float32Array(count),
    V = new Float32Array(count),
    Z = new Float32Array(count),
    A = new Float32Array(count),
    B = A.slice();
  for (let pass = 0; pass < dirs; pass++) {
    const h = ((pass + 0.5) / dirs) * 2 - 1,
      w = Math.sqrt(1 - h * h),
      a = 2.39996323 * pass,
      s = Math.sin(a),
      c = Math.cos(a);
    depth.fill(-200);
    for (let i = 0; i < count; i++) {
      const x = xyz[3 * i],
        y = xyz[3 * i + 1] - 46,
        z = xyz[3 * i + 2];
      U[i] = S / 2 + 2.6 * (x * c - z * s);
      V[i] = S / 2 + 2.6 * (w * y - h * (s * x + c * z));
      Z[i] = h * y + w * (s * x + c * z);
    }
    for (let i = 0; i < idx.length; i += 3) {
      let j = idx[i],
        k = idx[i + 1],
        l = idx[i + 2];
      const x = U[j],
        y = V[j],
        u = U[k],
        v = V[k],
        r = U[l],
        t = V[l],
        z = Z[j],
        dz = Z[k] - z,
        ez = Z[l] - z;
      const x0 = Math.ceil(Math.min(x, u, r)),
        y0 = Math.ceil(Math.min(y, v, t)),
        x1 = Math.max(x, u, r),
        y1 = Math.max(y, v, t);
      const det = (u - x) * (t - y) - (v - y) * (r - x);
      if (Math.abs(det) < 0.00001) continue;
      for (let Y = y0; Y <= y1; Y++)
        for (let X = x0; X <= x1; X++) {
          const f = ((X - x) * (t - y) - (Y - y) * (r - x)) / det,
            g = ((Y - y) * (u - x) - (X - x) * (v - y)) / det;
          if (f < 0 || g < 0 || f + g > 1) continue;
          const o = X + Y * S;
          depth[o] = Math.max(depth[o], z + f * dz + g * ez);
        }
    }
    for (let i = 0; i < count; i++) {
      const dot =
        nor[3 * i] * s * w + nor[3 * i + 1] * h + nor[3 * i + 2] * c * w;
      if (dot <= 0) continue;
      const d = depth[Math.round(U[i]) + S * Math.round(V[i])] - Z[i];
      A[i] += dot;
      if (d > 0.32 + 0.16 / (dot + 0.01)) B[i] += dot;
    }
  }
  let i = 0;
  for (const p of parts) {
    for (let j = 0; j < p.rgb.length; j += 3, i++) {
      let f = B[i] / Math.max(0.001, A[i]),
        scale = Math.pow(1 - 0.925 * f, 0.52);
      // Soft contact at the rim, but restore pigment on surfaces revealed when lifted.
      const centre = Math.max(
        0,
        Math.min(1, (54 - Math.hypot(p.pos[j], p.pos[j + 2])) / 12),
      );
      const restore = Math.max(
        0.12,
        centre * 0.91,
        p.name.startsWith("03") ? 0.44 : 0,
      );
      scale = restore + (1 - restore) * scale;
      for (let k = 0; k < 3; k++) p.rgb[j + k] *= scale;
    }
  }
}
