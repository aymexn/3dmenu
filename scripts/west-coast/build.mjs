// West Coast | metric construction in millimetres. +Y up, +Z facing the guest.
import {
  Euler,
  Quaternion,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import { quantize, weld } from "@gltf-transform/functions";
import { KHRMeshQuantization } from "@gltf-transform/extensions";
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";
import fs from "node:fs/promises";
import { join } from "node:path";
import { homedir } from "node:os";
import { validateBytes } from "gltf-validator";
const out = process.argv[2] || ".",
  draft = process.argv.includes("--draft");
const photos =
  process.env.WEST_COAST_PHOTOS ||
  join(homedir(), "Downloads/Telegram Desktop");
const { PI, sin, cos, sqrt, pow, abs, exp, min, max, hypot, floor, round } =
    Math,
  tau = 2 * PI;
let seed = 98304;
const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  rnd = (a, b) => a + (b - a) * rand();
const clamp = (x, a = 0, b = 1) => max(a, min(x, b)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (t) => t * t * (3 - 2 * t);
const hash = Float32Array.from({ length: 65536 }, () => rnd(-1, 1));
function n(x, y, z = 0) {
  let i = floor(x),
    j = floor(y),
    k = floor(z),
    u = smooth(x - i),
    v = smooth(y - j),
    w = smooth(z - k),
    h = i + j * 197 + k * 3377;
  function bil(a) {
    return mix(
      mix(hash[a & 65535], hash[(a + 1) & 65535], u),
      mix(hash[(a + 197) & 65535], hash[(a + 198) & 65535], u),
      v,
    );
  }
  return mix(bil(h), bil(h + 3377), w);
}
const gauss = (x, w) => exp((-x * x) / (w * w)),
  bump = (a, b, w) => gauss(2 * sin((a - b) / 2), w);
const tint = (c, k) => c.map((x) => x * k);
const doc = new Document(),
  buf = doc.createBuffer(),
  root = doc.createNode("West Coast");
doc.createScene("Black & White Burger").addChild(root);
const parts = [],
  mats = {};
function part(name, color, rough = 0.6) {
  const mat = doc
    .createMaterial(name)
    .setRoughnessFactor(rough)
    .setMetallicFactor(0)
    .setDoubleSided(true);
  const p = { name, mat, color, pos: [], uv: [], rgb: [], idx: [], norm: [] };
  parts.push(p);
  mats[name] = mat;
  return p;
}
function vert(p, [x, y, z, u, v, c = 1]) {
  const i = p.pos.length / 3;
  p.pos.push(x, y, z);
  p.uv.push(u, v);
  p.rgb.push(...(typeof c === "number" ? tint(p.color, c) : c));
  return i;
}
function grid(p, N, M, fn, wrap = true) {
  const first = p.pos.length / 3;
  (p.patches ??= []).push({ first, N, M });
  let rows = [];
  for (let j = 0; j <= M; j++) {
    const row = [];
    for (let i = 0; i <= N; i++) row.push(vert(p, fn(i / N, j / M, i, j)));
    rows.push(row);
    if (!j) continue;
    for (let i = 0; i < N; i++) {
      let a = rows[j - 1][i],
        b = a + 1,
        c = row[i],
        d = c + 1;
      if (dist(p.pos, a, b) > 0.00001) p.idx.push(a, b, c);
      if (dist(p.pos, c, d) > 0.00001) p.idx.push(c, b, d);
    }
  }
}
function dist(a, i, j) {
  return hypot(...[0, 1, 2].map((k) => a[i * 3 + k] - a[j * 3 + k]));
}
// Cubic interpolation through measured surface profiles.
function profile(rows, t) {
  let f = t * (rows.length - 1),
    k = min(rows.length - 2, floor(f)),
    s = f - k;
  return rows[k].map((b, j) => {
    const a = rows[max(0, k - 1)][j],
      c = rows[k + 1][j],
      d = rows[min(rows.length - 1, k + 2)][j];
    return (
      b +
      0.5 *
        s *
        (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)))
    );
  });
}
function lathe(p, rows, N, M, fn) {
  grid(p, N, M, (u, v) => {
    let [r, y] = profile(rows, v);
    return fn(u * tau, r, y, u, v);
  });
}
function oval(
  p,
  x,
  y,
  z,
  rx,
  ry,
  rz,
  a = 0,
  tilt = 0,
  colour = 1,
  N = 12,
  M = 7,
) {
  grid(p, N, M, (u, v) => {
    let b = PI * (v - 0.5),
      s = cos(b),
      xx = rx * sin(tau * u) * s,
      zz = rz * cos(tau * u) * s,
      yy = ry * sin(b);
    if (p === crisp || p === jam) {
      const k = p === crisp ? 1 : 0.79;
      const flake =
        1 +
        k *
          (0.37 * n(xx * 0.81 + x, yy * 0.91, z + zz * 0.62) +
            0.105 * sin(5 * xx + yy));
      yy = yy * flake + k * (0.27 * xx + 0.57 * sin(x + xx));
      xx *= flake;
      zz = zz * flake + k * 0.37 * sin(xx * 2 + z);
    }
    let h = yy * cos(tilt) - zz * sin(tilt),
      w = zz * cos(tilt) + yy * sin(tilt);
    return [
      x + xx * cos(a) + w * sin(a),
      y + h,
      z + w * cos(a) - xx * sin(a),
      u,
      v,
      colour,
    ];
  });
}
const heel = part("01 · Pain noir", [31, 30, 33], 0.65);
const sauce = part("02 · Sauce West Coast", [217, 101, 27], 0.294);
const greens = part("03 · Iceberg", [192, 202, 122], 0.46);
const beef = part("04 · Steak Angus", [100, 54, 37], 0.38);
const lower = part("05 · Cheddar fondu", [218, 136, 8], 0.34);
const upper = part("06 · Cheddar supérieur", [235, 159, 9], 0.294);
const jam = part("07 · Oignons caramélisés", [67, 25, 8], 0.27);
const pickles = part("08 · Cornichons", [151, 137, 28], 0.36);
const crisp = part("09 · Oignons frits", [227, 131, 35], 0.444);
const spread = part("10 · Sauce sous le pain", [209, 107, 48], 0.42);
const crown = part("11 · Brioche", [185, 87, 18], 0.264);
const seeds = part("12 · Pavot", [52, 46, 43], 0.53);
const topRows = [
  [0, 59],
  [25, 59],
  [45, 58.4],
  [51, 57.8],
  [54, 59],
  [54.5, 64],
  [53, 72],
  [49, 79.6],
  [44.5, 86.5],
  [36.5, 91.7],
  [28, 95.8],
  [19, 98.1],
  [9, 98.8],
  [0, 99.1],
];
function dome(a, r, h, u, v) {
  let q = r / 55,
    x = r * sin(a),
    z = r * cos(a),
    f = (h - 59) / 41;
  let wrinkle =
    n(x * 0.12, z * 0.12, h * 0.1) * 0.76 +
    n(x * 0.32, z * 0.32, h * 0.3) * 0.53 +
    0.18 * sin(2 * x + z * 0.55) * n(x * 0.06, z * 0.06) +
    0.38 * gauss(h - 65, 8) * sin(a * 59 + h * 0.33) * n(x * 0.08, z * 0.08);
  let d =
    q *
    (0.68 * sin(3 * a + 0.3) +
      0.44 * cos(7 * a) +
      0.23 * sin(9 * a) +
      wrinkle * 0.53);
  let dy =
    0.031 * x -
    0.009 * z +
    (0.5 + q * 0.5) * (1.14 * n(x * 0.044, z * 0.044) + wrinkle * 0.51) +
    q * (1 - f) * sin(5 * a + 0.1) * 0.9;
  dy -= 1.04 * gauss(z + 4, 3.8) * gauss(x + 3, 23) * clamp(f);
  const edge = clamp((h - 58.2 + wrinkle * 2.4 + sin(a * 16) * 0.55) / 10.2);
  let base = [235, 192, 133].map((c, k) =>
    mix(c, crown.color[k], smooth(edge)),
  );
  return [
    -1 + (r + d) * sin(a),
    h + dy + 0.62 * cos(2 * a) * q - (1 - clamp(f)) * 0.36,
    -1 + (r + d) * cos(a) * 0.985,
    u,
    1 - v,
    tint(base, 1 + 0.108 * n(x * 0.08, z * 0.08)),
  ];
}
lathe(crown, topRows, 144, 50, dome);
lathe(
  heel,
  [
    [0, 0],
    [24, 0],
    [39, 0.4],
    [48, 2],
    [52, 5],
    [53.5, 10],
    [53.8, 16],
    [52.6, 20],
    [49, 22],
    [22, 22],
    [0, 22],
  ],
  136,
  35,
  (a, r, y, u, v) => {
    const x = r * sin(a),
      z = r * cos(a),
      d =
        (r / 54) *
        (n(x * 0.15, z * 0.15, y * 0.14) * 0.84 +
          0.7 * sin(6 * a) +
          0.6 * cos(9 * a) +
          0.35 * n(x * 0.55, y * 0.45, z * 0.34));
    return [
      -1 +
        (r + d - 1.04 * smooth(clamp((y - 10) / 6)) * clamp(r / 46)) * sin(a),
      max(
        0,
        y * 0.699 +
          clamp(y / 8) *
            ((0.8 * sin(a * 3) * r) / 54 + 0.55 * n(x * 0.14, z * 0.14)),
      ),
      z + (d - 1.04 * smooth(clamp((y - 10) / 6)) * clamp(r / 46)) * cos(a),
      0.5 + ((r + y * 1.45) * sin(a)) / 183,
      0.5 + ((r + y * 1.45) * cos(a)) / 183,
    ];
  },
);
// Hand pressed edge with clustered mince and scored crevices. The outer ring
// has its own strip of the UV map so details do not smear over the rim.
function mince(x, y, z) {
  const X = floor(x),
    Y = floor(y),
    Z = floor(z);
  let nearest = 4,
    next = 4;
  for (let a = X - 1; a <= X + 1; a++)
    for (let b = Y - 1; b <= Y + 1; b++)
      for (let c = Z - 1; c <= Z + 1; c++) {
        const i = a + 197 * b + 3377 * c;
        const dx = x - a - 0.5 - 0.44 * hash[i & 65535],
          dy = y - b - 0.5 - 0.44 * hash[(i + 236) & 65535],
          dz = z - c - 0.5 - 0.44 * hash[(i + 778) & 65535];
        const d = dx * dx + dy * dy + dz * dz;
        if (d < nearest) {
          next = nearest;
          nearest = d;
        } else if (d < next) next = d;
      }
  return [sqrt(nearest), sqrt(next) - sqrt(nearest)];
}
function pressed(a) {
  const x = sin(a),
    z = cos(a);
  return (
    51.08 +
    2.14 * n(4 * x, 4 * z) +
    1.24 * n(10 * x, 10 * z) +
    0.64 * n(19 * x, 19 * z) -
    1.03 * bump(a, -0.42, 0.29) +
    0.85 * bump(a, 1.28, 0.6) +
    1.03 * sin(3 * a + 0.14)
  );
}
const topOfSteak = (x, z) =>
  38.93 +
  0.63 * n(x * 0.075, z * 0.075) +
  0.47 * n(x * 0.18, z * 0.18) +
  0.2 * n(x * 0.36, z * 0.36);
const rimProfile = [
  [0, 24],
  [13, 24],
  [27, 23.7],
  [38, 23.35],
  [44, 23],
  [47, 23.7],
  [49, 25],
  [50, 27],
  [50.3, 29],
  [50, 31],
  [49.9, 33],
  [49.4, 35],
  [48.5, 37],
  [46, 38.4],
  [42, 38.9],
  [34, 39],
  [25, 39],
  [14, 39],
  [0, 39],
];
for (const [begin, end, steps, cap] of [
  [0, 4, 10, -1],
  [4, 14, 36, 0],
  [14, 18, 11, 1],
])
  grid(beef, 356, steps, (u, local) => {
    const v = mix(begin, end, local) / 18,
      a = tau * u,
      [r, y] = profile(rimProfile, v);
    const rad = r + (pressed(a) - 50.2) * smooth(clamp((r - 34) / 15)),
      x = rad * sin(a),
      z = rad * cos(a);
    const edge = smooth(clamp((r - 36) / 13));
    const q = n(x * 0.23, y * 0.29, z * 0.23),
      fine = n(x * 0.82, y * 0.87, z * 0.82);
    const [l, g] = mince(
      x * 0.24 + 0.25 * q,
      y * 0.31 + 0.23 * fine,
      z * 0.24 + 0.21 * q,
    );
    const pore =
      gauss(g, 0.115) * clamp(0.65 + n(0.41 * x, 0.41 * y, 0.41 * z));
    const lump =
      1.74 * (0.54 - l) -
      1.19 * pore +
      q * 0.65 +
      0.46 * fine +
      0.18 * n(1.7 * x, y * 1.7, z * 1.7);
    // The crust pinches in below the two melted corners, with larger
    // pressed fissures interrupting the smaller clusters of ground meat.
    const fault =
      gauss(n(x * 0.105, z * 0.12, y * 0.082) + 0.13 * q, 0.105) *
      clamp(0.5 + n(x * 0.17, y * 0.18, z * 0.17));
    const R =
      rad +
      edge *
        (lump +
          1.15 * n(x * 0.12, z * 0.12, y * 0.18) -
          1.52 * fault +
          gauss(y - 29, 3.8) * (0.7 + 1.25 * n(x * 0.075, z * 0.08, y * 0.1)));
    const top = smooth(clamp((y - 31) / 7)),
      base = smooth(clamp((32 - y) / 7));
    const H =
      y +
      (topOfSteak(x, z) - 39) * top +
      base * (1.13 * n(0.12 * x, 0.12 * z) + 0.31) +
      lump * (0.31 * top - 0.61 * base) +
      edge * (0.47 * q + 0.48 * fine);
    const scorch =
      0.93 -
      0.24 * gauss(y - 36.8, 1.8) -
      0.13 * gauss(y - 25, 1.6) +
      0.11 * n(x * 0.09, y * 0.15, z * 0.1);
    const pigment =
      (0.95 +
        0.15 * lump -
        0.33 * fault * edge -
        0.22 * pore +
        0.1 * n(x * 0.42, y * 0.3, z * 0.38)) *
      scorch;
    const uv = cap
      ? [0.5 + cap * 0.25 + x / 204, 0.25 + z / 204]
      : [u, 0.965 - 0.43 * local];
    return [
      R * sin(a),
      H,
      R * cos(a),
      ...uv,
      tint([133, 79, 56], clamp(pigment, 0.25, 1.32)),
    ];
  });

// Rolled edges are built as a continuous return, from underneath to the top.
// The upper, offset slice rolls over the two front shoulders of the lower one.
function cheese(p, top) {
  const drops = top
    ? [
        [0.663, 0.308, 14.7],
        [-0.917, 0.31, 11.9],
        [-1.45, 0.113, 3],
        [2.28, 0.245, 9.3],
        [-2.65, 0.21, 11.1],
      ]
    : [
        [0.15, 0.062, 1.43],
        [-1.38, 0.22, 10.9],
        [1.42, 0.26, 7.3],
        [2.91, 0.198, 10.4],
        [-2.36, 0.1, 3.1],
      ];
  const prof = [
    [0, -1],
    [0.36, -1],
    [0.63, -1],
    [0.79, -1],
    [0.875, -1],
    [0.942, -1],
    [0.978, -1],
    [0.995, -0.82],
    [1, 0],
    [0.995, 0.82],
    [0.978, 1],
    [0.942, 1],
    [0.875, 1],
    [0.79, 1],
    [0.63, 1],
    [0.36, 1],
    [0, 1],
  ];
  lathe(p, prof, 196, 36, (a, t, face, u, v) => {
    let fall = 0;
    for (const [b, w, h] of drops) {
      const d = abs(2 * sin((a - b) / 2)) / w;
      fall += h * max(0, 1.06 - sqrt(d * d + 0.006)) ** 1.25;
    }
    const ca = cos(a),
      sa = sin(a);
    const lip = top ? 1 : 0;
    let common = 0;
    for (const [b, w, h] of [
      [0.663, 0.308, 14.7],
      [-0.917, 0.31, 11.9],
      [2.28, 0.245, 9.3],
      [-2.65, 0.21, 11.1],
    ]) {
      common +=
        h *
        max(0, 1.06 - sqrt(((2 * sin((a - b) / 2)) / w) ** 2 + 0.006)) ** 1.25;
    }
    const outer =
      pressed(a) -
      0.61 +
      lip * 1.42 +
      0.47 * n(5 * sa, 5 * ca) +
      0.24 * n(14 * sa, 14 * ca);
    const free = clamp(fall / 7);
    if (!top) fall += 0.23 * common;
    const k = clamp((t - 0.805) / 0.195);
    const rim = clamp((t - 0.72) / 0.28);
    const radius =
      t * outer -
      (1 - lip) * clamp(common / 7) * 1.78 * k +
      (1.89 + lip * 0.58) * sin(k * PI) * k +
      free * 1.52 * k +
      0.93 * k;
    const x = sa * radius,
      z = ca * radius;
    const thin =
      (0.53 + 0.073 * n(0.17 * x, 0.17 * z) + 0.04 * n(0.55 * x, 0.55 * z)) *
      (1 - 0.28 * k);
    const roll = smooth(clamp((k - 0.3) / 0.61)) * clamp(free + 0.22);
    let R;
    const dip =
      fall * (0.98 * k ** 2.5 + 0.02 * rim) +
      rim *
        rim *
        (1.29 + 0.51 * n(10 * sa, 10 * ca) + 0.23 * n(23 * sa, 23 * ca));
    const H =
      topOfSteak(x, z) +
      0.51 +
      lip * 1.115 +
      thin * face * (1 - 0.84 * roll) -
      dip +
      rim * (0.34 * n(7 * sa, 7 * ca, lip) + 0.18 * n(x * 0.37, z * 0.37));
    // The melted sheet rolls over the shoulder before falling. Ease each sample
    // outside the measured patty envelope to keep the grilled edge covered.
    // Ease both sides over a common curve before offsetting the faces.
    // Moving the inner face independently can invert the sheet at a corner.
    const wrap = smooth(clamp((fall - 1) / 5));
    const drape = smooth(clamp((k - 0.15) / 0.74));
    const edgeRadius =
      pressed(a) + 2.21 + lip * 1.64 + 0.46 * n(sa * 7, ca * 7);
    const contour = mix(outer * 0.835, edgeRadius, smooth(clamp(k * 1.23)));
    R = mix(radius, contour + 0.34 * k, wrap * drape) + roll * thin * face;
    return [
      sa * R,
      H,
      ca * R,
      0.5 + x / 118,
      0.5 + z / 118,
      1 + 0.03 * n(x * 0.24, z * 0.24) - 0.07 * rim,
    ];
  });
}
cheese(lower, false);
cheese(upper, true);
function sauceLayer(p, y, r) {
  lathe(
    p,
    [
      [0, -2],
      [0.8, -2],
      [0.954, -1.32],
      [1, 0],
      [0.949, 1.19],
      [0.6, 1.7],
      [0, 1.7],
    ],
    148,
    23,
    (a, t, dy, u, v) => {
      const spill =
        1.3 * bump(a, -0.42, 0.19) +
        1.2 * bump(a, 0.4, 0.4) +
        1.13 * bump(a, 1.14, 0.21) +
        bump(a, 2.4, 0.15) +
        0.85 * bump(a, -1.69, 0.2);
      const rim =
        1.7 * n(10 * sin(a), 10 * cos(a)) +
        0.7 * n(32 * sin(a), 32 * cos(a)) +
        0.6 * sin(8 * a);
      const R =
        t *
        (r +
          0.88 * rim +
          (p === sauce
            ? 3.85 * spill +
              1.7 * cos(a) -
              5.29 -
              5.4 * bump(a, -0.08, 0.133) -
              4.7 * bump(a, 0.87, 0.105) -
              4.9 * bump(a, -0.93, 0.19)
            : 0));
      return [
        (p === sauce ? -1 : 0) + R * sin(a),
        y +
          dy *
            (p === sauce
              ? 1.39 + t ** 4 * (spill * 0.64 + 0.24 * sin(9 * a))
              : 1) +
          t * n(4 * sin(a), 4 * cos(a)) * 0.84 -
          (p === sauce
            ? t ** 6 *
              (0.08 +
                2.43 * spill +
                0.88 * sin(a * 5) +
                0.64 * cos(a * 9) -
                0.23 * rim)
            : 0),
        R * cos(a),
        0.5 + t * 0.48 * sin(a),
        0.5 + t * 0.48 * cos(a),
      ];
    },
  );
}
sauceLayer(sauce, 17.64, 54.34);
sauceLayer(spread, 58.15, 50.3);
// Sautéed onion ribbons. Each cut strip has a flattened, twisting cross section.
function onion(a, r, y, len, w, arc, k) {
  const phase = rnd(0, tau);
  grid(jam, 9, 22, (u, v) => {
    u = 1 - u;
    const t = v * 2 - 1,
      theta = a + (t * len) / r,
      fold = sin(phase + t * 4);
    const size =
      (1 - 0.26 * abs(t)) *
      (0.86 + 0.15 * fold) *
      smooth(clamp((1 - abs(t)) * 6));
    const d =
      r +
      arc * (1 - t * t) +
      1.7 * fold +
      cos(tau * u) * size * w +
      size * 0.81 * n(t * 11, 2 * cos(u * tau), r + 2 * sin(u * tau));
    const h =
      y +
      1.45 * sin(t * 3 + phase) +
      0.6 * n(t * 6, r) +
      sin(tau * u + t * 0.66) * size * w * 0.575 +
      t * k +
      0.43 * size * n(2 * cos(u * tau), t * 12, phase + 2 * sin(u * tau)) -
      1.18 * (1 - size);
    return [
      sin(theta) * d,
      h,
      cos(theta) * d,
      u,
      v,
      1 + 0.35 * fold + 0.32 * n(t * 9, y, 2 * cos(u * tau)),
    ];
  });
}
for (let i = 0; i < 38; i++)
  onion(
    rnd(0, tau),
    rnd(13, 42),
    rnd(42.85, 44.65),
    rnd(8, 19),
    rnd(2, 4),
    rnd(-3, 4),
    rnd(-1.6, 1.6),
  );
for (let i = 0; i < 13; i++)
  onion(
    (i * tau) / 13 + rnd(-0.19, 0.17),
    rnd(35, 46),
    rnd(43.1, 44.6),
    rnd(8, 17),
    rnd(2.65, 4.8),
    rnd(0, 4),
    rnd(-1.9, 1.9),
  );
onion(0.06, 48.5, 44.5, 15, 5.17, 2.1, 2.3);
onion(0.86, 46, 43.4, 17, 4.12, 2.45, -2.37);
onion(-0.1, 43, 43.4, 19, 4.7, 1.12, 1.3);
onion(-0.79, 47, 44, 21, 3.1, 3, -1.2);
// The cooked centres of the onions form a shallow, sticky mound.
lathe(
  jam,
  [
    [0, 40],
    [19, 40.5],
    [30, 40.3],
    [39, 41],
    [43, 43.8],
    [37, 46.6],
    [29, 47.6],
    [16, 47.3],
    [0, 46.1],
  ],
  100,
  20,
  (a, r, y, u, v) => {
    const x = r * sin(a),
      z = r * cos(a),
      ridge = n(x * 0.27, z * 0.27, y * 0.18);
    const R = r * (1 + 0.07 * n(x * 0.073, z * 0.073) + 0.042 * ridge);
    return [R * sin(a), y + ridge * 1.1, R * cos(a), u, v, 0.84 + 0.32 * ridge];
  },
);
for (const [x, y, z, r, tilt] of [
  [-35.9, 48.28, 22.2, 15.3, 0.19],
  [23.3, 48.3, 24.7, 15.1, -0.06],
  [-8, 48, -26, 16, -0.1],
]) {
  lathe(
    pickles,
    [
      [0, -4],
      [0.71, -4],
      [0.94, -3],
      [1, 0],
      [0.94, 3],
      [0.74, 4],
      [0, 4],
    ],
    60,
    18,
    (a, t, h, u, v) => {
      const R = t * (r + 0.27 * sin(13 * a) + 0.44 * cos(5 * a)),
        xx = R * sin(a),
        zz = R * cos(a);
      h = h * 0.83 + sin(xx * 1.22) * 0.35 + 0.35 * n(xx * 0.27, zz * 0.31);
      return [
        x + xx,
        y + h * cos(tilt) - zz * sin(tilt) + (x < -30 ? 0.135 * xx : 0),
        z + zz * cos(tilt) + h * sin(tilt),
        0.5 + xx / 34,
        clamp(0.5 + zz / 34 + h * 0.017),
        t > 0.9 ? [103, 90, 12] : [164, 151, 26],
      ];
    },
  );
}
for (let i = 0; i < 587; i++) {
  const a = rnd(0, tau),
    r = i < 228 ? rnd(6, 44) : rnd(40, 51.2) + 2.24 * n(9 * sin(a), 9 * cos(a));
  oval(
    crisp,
    sin(a) * r,
    53.62 + rnd(-2.48, 2.39),
    cos(a) * r,
    rnd(1.7, 5.62),
    rnd(0.55, 1.97),
    rnd(1.0, 3.42),
    rnd(0, tau),
    rnd(-1.6, 1.6),
    rnd(0.5, 1.23),
    i < 228 ? 6 : 9,
    i < 228 ? 3 : 5,
  );
}
// Thin strips curl back around a tangential axis, darker at the fried ends.
for (let i = 0; i < 148; i++) {
  const a = rnd(0, tau),
    radius = rnd(44, 51.8) + n(8 * sin(a), 8 * cos(a)) * 1.6,
    h = rnd(50.26, 55.09),
    twist = rnd(-1.9, 1.9),
    l = rnd(2, 6.6),
    width = rnd(0.98, 2.67),
    tone = rnd(0.74, 1.36),
    phase = rnd(0, tau);
  grid(crisp, 7, 10, (u, v) => {
    const t = 2 * v - 1,
      theta = a + (t * l) / radius,
      k = sin(PI * v) ** 0.44,
      w = width * k * cos(tau * u),
      d = 0.58 * k * sin(tau * u),
      fold = twist * t + phase;
    const r =
      radius + 1.19 * sin(t * 3 + phase) + w * cos(fold) - d * sin(fold);
    return [
      sin(theta) * r,
      h +
        twist * t +
        1.2 * cos(t * 4 + phase) +
        w * sin(fold) +
        d * cos(fold) +
        0.26 * k * n(u * 5, v * 13, i),
      cos(theta) * r,
      u,
      v,
      tone * (0.57 + 0.56 * k + 0.14 * n(v * 8, u * 2, i)),
    ];
  });
}
// A broken, compressed bed of fine fried onion retains the larger crisp pieces.
lathe(
  crisp,
  [
    [0, 52.7],
    [15, 52.5],
    [32, 51.34],
    [46, 49.8],
    [50, 51.45],
    [51, 54.1],
    [50, 55.6],
    [42, 56.5],
    [26, 56.2],
    [11, 56.3],
    [0, 56.1],
  ],
  124,
  24,
  (a, r, y, u, v) => {
    const x = r * sin(a),
      z = r * cos(a),
      crunch = n(x * 0.42, z * 0.42, y * 0.61) + 0.47 * n(x * 0.85, z * 0.85);
    const R = r + ((crunch * 1.7 + 1.12 * n(x * 0.14, z * 0.14)) * r) / 54;
    return [
      R * sin(a),
      y + crunch * 1.14,
      R * cos(a),
      0.5 + x / 108,
      0.5 + z / 108,
      0.76 + crunch * 0.21,
    ];
  },
);
// Chopped iceberg. Each piece bends around its own midrib. Curl the last
// millimetres around a changing axis, keeping a compressed root under the beef.
function leaf(
  a,
  w,
  start,
  length,
  drop,
  skew,
  shade,
  roll,
  height,
  outer = true,
) {
  const seed = rnd(1, 63),
    k = rnd(0.29, 0.77),
    bend = rnd(-0.19, 0.22);
  const pale = [219, 224, 159],
    green = [66, 122, 8],
    c = green.map((x, j) => mix(x, pale[j], shade));
  const offset = rand() * 0.32,
    offsetY = rand() * 0.22;
  const N = outer ? 26 : 10,
    M = outer ? 17 : 8;
  function surface(U, v) {
    const u = 1 - U,
      across = u - 0.5,
      ax = across * w;
    const rib = k + 0.11 * sin(v * 2.7 + seed),
      l = u - rib;
    const scallop =
      1.76 * n(u * 5, seed) + 0.94 * n(u * 13, seed) + 0.38 * n(u * 23, seed);
    const L =
      length + skew * across + scallop - 0.7 * w * max(0, abs(across) - 0.375);
    const V = v * L;
    const fold = smooth(clamp((v - 0.41) / 0.59)),
      air = smooth(clamp((start + V - 45) / 9));
    const curve =
      roll * (0.68 + 0.54 * sin(4 * u + seed) + 0.25 * sin(11 * u + v + seed));
    const arc = (drop + curve * 2.71) / max(4, L * 0.46);
    const extent = max(0, (v - 0.54) * L),
      t = (arc * extent) / max(1, 0.46 * L);
    const dx = abs(t) < 0.005 ? extent : (extent * sin(t)) / t,
      dy = abs(t) < 0.005 ? 0 : (extent * (1 - cos(t))) / t;
    const fold1 =
      sin(8 * u + seed + v * 1.35) + 0.5 * sin(15 * u + v * 0.54 + seed * 3);
    const ripple =
      sin(u * 24 + v * 2 + seed) * 0.38 + 0.26 * n(11 * u, 5 * v, seed);
    const crease = gauss(l, 0.05);
    const width =
      w *
      (0.79 +
        0.21 * smooth(clamp(v * 1.5)) -
        0.115 * fold -
        0.065 * fold * sin(u * 9 + v * 6 + seed));
    const X =
      width * across +
      bend * V +
      (outer ? 2.08 * sin(seed) * v * v : 0) +
      1.12 * fold1 * fold +
      0.56 * n(4 * v, seed);
    let D = start + V - extent + dx + (0.53 * fold1 + 0.49 * scallop) * v;
    let Z =
      height +
      (0.78 + air * 1.7) * (fold1 + 0.46 * ripple) +
      air * (curve * 0.75 + 1.09 * sin(11 * v + seed + u * 5)) +
      0.58 * sin(v * PI) +
      0.55 * crease -
      dy * 1.47 -
      0.13 * fold * drop +
      0.24 * n(u * 6, v * 4, seed);
    // Keep fine shreds pressed to the sauce. Only the larger cuts hang free.
    if (outer && drop < 5) Z = max(Z, 16.8 + 1.32 * fold1);
    if (outer) {
      const hang =
        smooth(clamp((21 - Z) / 5)) * smooth(clamp((start + V - 48) / 5));
      D += hang * max(0, 55.8 + 1.37 * fold1 - D);
    }
    const colour = c.map((g, j) =>
      mix(
        g,
        [225, 230, 167][j],
        0.72 * crease +
          0.16 * (1 - v) +
          0.17 * n(u * 5, v * 4, seed) +
          0.16 *
            gauss(sin(14 * v - 9 * abs(l) + 0.41 * sin(u * 12 + v * 4)), 0.18),
      ),
    );
    return [
      sin(a) * D + cos(a) * X,
      Z,
      cos(a) * D - sin(a) * X,
      offset + u * 0.63,
      offsetY + v * 0.74,
      colour,
    ];
  }
  grid(greens, N, M, surface, false);
  if (outer)
    grid(
      greens,
      N,
      2,
      (u, v) => {
        const pt = surface(u, 1);
        pt[1] -= 0.185 * v;
        pt[0] += 0.09 * sin(a) * sin(v * PI);
        pt[2] += 0.09 * cos(a) * sin(v * PI);
        return pt;
      },
      false,
    );
}
for (let i = 0; i < 41; i++) {
  const a = rnd(0, tau),
    r = rnd(-10, 27);
  leaf(
    a,
    rnd(12, 26),
    r,
    rnd(16, 25),
    0,
    rnd(-5, 5),
    rnd(0.37, 0.95),
    0.12,
    rnd(20.3, 22.4),
    false,
  );
}
// Irregular bed. Short outer folds leave the sauce visible. A light rib and
// green tip project over the near side and longer strips hang at the rear.
for (let i = 0; i < 16; i++) {
  const r = rnd(21, 30);
  leaf(
    (i * tau) / 16 + rnd(-0.095, 0.095),
    rnd(20, 29),
    r,
    rnd(47.8, 53.8) - r,
    rnd(0.3, 3),
    rnd(-6, 6),
    rnd(0.06, 0.68),
    rnd(-1.3, 1.3),
    rnd(20.8, 22.1),
  );
}
for (const [a, w, d, drop, skew, shade, curl] of [
  [-1.4, 14, 55, 2, 2, 0.56, -1.7],
  [-0.92, 23, 58, 4.5, 4, 0.04, -1.55],
  [-0.63, 13, 56, 2, 2, 0.41, 1.23],
  [-0.105, 18, 60, 9.5, 1.3, 0.074, 0.82],
  [0.26, 14, 53, 0.6, 6, 0.18, -1.95],
  [0.98, 23, 55, 2.25, -6, 0.14, -1.69],
  [1.44, 15, 57, 3, 1, 0.3, 1.6],
  [1.73, 14, 62, 12, 4, 0.68, 0.71],
  [2.5, 20, 57, 4, -3, 0.74, 0.57],
  [-2.2, 15, 60, 8, -2, 0.53, 0.42],
  [-2.84, 18, 57, 3, -4, 0.71, -0.79],
])
  leaf(a, w, 34, d - 34, drop, skew, shade, curl, 21.4);
// Individual poppy seeds, scattered towards the left side of the crown.
for (let i = 0; i < 1160; i++) {
  let a = rnd(0, tau),
    r = 54.1 * sqrt(rand());
  if (
    rand() >
    clamp(
      1.3 -
        0.013 * r -
        0.31 * cos(a) +
        0.21 * n(sin(a) * r * 0.09, cos(a) * r * 0.09),
    )
  )
    continue;
  let lo = 0.41,
    hi = 1;
  for (let j = 0; j < 12; j++) {
    const m = (lo + hi) / 2;
    if (profile(topRows, m)[0] > r) lo = m;
    else hi = m;
  }
  const [R, H] = profile(topRows, lo),
    [x, y, z] = dome(a, R, H, a / tau, lo);
  oval(
    seeds,
    x,
    y + 0.09,
    z,
    rnd(0.4, 0.67),
    0.42,
    rnd(0.38, 0.61),
    rnd(0, tau),
    0,
    rnd(0.63, 1.65),
    5,
    3,
  );
}
// Compression in the served pose. Let the crown seat lower on the
// pickle-free side. The same displacement field applies to its seeds.
for (const [i, p] of parts.entries()) {
  for (let k = 0; k < p.pos.length; k += 3) {
    const x = p.pos[k],
      y = p.pos[k + 1],
      z = p.pos[k + 2];
    const press = 1.27 + 0.012 * x + 0.57 * n(0.04 * x, 0.04 * z);
    if (i === 3) p.pos[k + 1] -= press + 0.144 * (y - 24);
    if (i >= 4 && i <= 6) p.pos[k + 1] -= press + 2.17;
    if (i === 7) p.pos[k + 1] -= press + 2.32;
    if (i === 8) p.pos[k + 1] -= press + 2.54 + 0.83 * n(0.082 * x, 0.076 * z);
    if (i >= 9) p.pos[k + 1] -= press + 3.12 + 0.58 * n(0.053 * x, 0.056 * z);
  }
}
// Shape the crust to the inside of both actual cheese returns. Use a
// soft minimum across neighbouring samples to retain deep crevices.
const collar = Array.from({ length: 360 }, () => []);
const sector = (x, z) => Math.round((Math.atan2(x, z) * 360) / tau + 360) % 360;
for (const p of [lower, upper])
  for (let j = 0; j < p.pos.length; j += 3) {
    const [x, y, z] = p.pos.slice(j, j + 3),
      r = hypot(x, z);
    if (r > 46 && y < 34.9) collar[sector(x, z)].push([r, y]);
  }
for (let j = 0; j < beef.pos.length; j += 3) {
  const [x, y, z] = beef.pos.slice(j, j + 3),
    r = hypot(x, z);
  if (r < 44) continue;
  const bin = sector(x, z);
  let rr = r;
  for (let k = -3; k <= 3; k++)
    for (const [R, H] of collar[(bin + k + 360) % 360]) {
      const limit = R - 0.39 + 0.116 * k * k + 0.29 * (H - y) ** 2;
      rr = min(rr, limit);
    }
  beef.pos[j] *= rr / r;
  beef.pos[j + 2] *= rr / r;
}
if (!draft) {
  // Arc lengths in millimetres. UV textures sourced solely from the kitchen and assembled photos.
  const raw = async (i) =>
    sharp(join(photos, "photo_" + i + "_2026-12-30_04-34-45.jpg"))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  const source = {
    product: await sharp("apps/web/public/media/West-coast.webp")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  };
  for (const i of [1, 7, 8, 10, 13, 16, 22]) source[i] = await raw(i);
  function sample(i, x, y) {
    const { data, info } = source[i];
    const k = (round(x) + round(y) * info.width) * 3;
    return [data[k], data[k + 1], data[k + 2]];
  }
  // Encode the local texture contrast relative to a vertex colour base.
  async function material(p, W, H, pixel, bump = 0) {
    const exposure =
      p === sauce || p === crisp || p === upper
        ? 0.94
        : p === greens || p === crown
          ? 0.88
          : 0.72;
    const rgb = Buffer.alloc(3 * W * H),
      relief = new Float32Array(W * H),
      rough = Buffer.alloc(W * H * 3);
    let hasRoughness = false;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = j * W + i,
          [r, g, b, h, wax] = pixel(i / W, j / H, i, j);
        for (let k = 0; k < 3; k++)
          rgb[3 * a + k] = round(clamp([r, g, b][k] * exposure, 0, 255));
        relief[a] = h || 0;
        if (wax !== undefined) {
          hasRoughness = true;
          rough.fill(round(255 * clamp(wax / 0.75)), a * 3, a * 3 + 3);
        }
      }
    const tex = async (data, label, q) =>
      doc
        .createTexture(p.name + label)
        .setImage(
          await sharp(data, { raw: { width: W, height: H, channels: 3 } })
            .jpeg({ quality: q, chromaSubsampling: "4:4:4" })
            .toBuffer(),
        )
        .setMimeType("image/jpeg");
    p.mat.setBaseColorTexture(await tex(rgb, " · pigment", 92));
    if (hasRoughness) {
      p.originalRough = p.mat.getRoughnessFactor();
      p.mat
        .setRoughnessFactor(0.75)
        .setMetallicRoughnessTexture(await tex(rough, " · rugosité", 87));
    }
    for (let k = 0; k < p.rgb.length; k++) p.rgb[k] /= exposure;
    if (bump) {
      const delta = Buffer.alloc(W * H * 3);
      for (let j = 0; j < H; j++)
        for (let i = 0; i < W; i++) {
          let a = j * W + i,
            dx =
              (relief[((i + W - 1) % W) + j * W] -
                relief[((i + 1) % W) + j * W]) *
              bump,
            dy =
              (relief[i + ((j + H - 1) % H) * W] -
                relief[i + ((j + 1) % H) * W]) *
              bump;
          let m = 127 / hypot(dx, dy, 1);
          delta[a * 3] = round(128 + dx * m);
          delta[a * 3 + 1] = round(128 + dy * m);
          delta[a * 3 + 2] = round(128 + m);
        }
      p.mat.setNormalTexture(await tex(delta, " · relief", 90));
    }
  }
  const grey = (v, h) => [v, v, v, h];
  const mirror = (x) => 1 - abs((x % 2) - 1);
  await material(
    crown,
    1024,
    512,
    (u, v, x, y) => {
      let a = tau * u,
        X = sin(a) * 40,
        Z = cos(a) * 40,
        Y = 52 * v;
      const cloud = n(X * 0.37, Y * 0.93, Z * 0.37),
        toasted = n(X * 0.18, Z * 0.18, Y * 0.5);
      const crease = abs(n(X * 1.6, Y * 1.35, Z * 1.6)),
        crack = gauss(crease, 0.135) * clamp((v - 0.12) * 2.8);
      const grain = n(X * 4.3, Y * 5, Z * 4.3),
        pore = clamp((-grain - 0.38) * 2.6);
      const light = sample(
        16,
        246 + mirror(u * 10) * 98,
        612 + mirror(v * 5) * 68,
      )[0];
      const d =
        14 * toasted +
        13 * cloud +
        12 * grain -
        36 * pore -
        19 * crack +
        0.29 * (light - 158) +
        rnd(-8, 8);
      return [
        255 + d,
        257 + 1.25 * d,
        238 + 1.4 * d,
        cloud * 0.47 +
          grain * 0.38 -
          pore * 0.62 -
          crack * 0.33 +
          rand() * 0.32,
        clamp(
          0.229 +
            0.035 * toasted +
            0.042 * grain +
            0.143 * pore +
            0.078 * crack,
          0.18,
          0.49,
        ),
      ];
    },
    0.087,
  );
  await material(
    heel,
    512,
    512,
    (u, v, x, y) => {
      const X = u - 0.5,
        Y = v - 0.5,
        r = hypot(X, Y),
        nx = X / (r || 1),
        ny = Y / (r || 1);
      const radius = mirror(r * 2.88) * 173;
      const [R, G, B] = sample(13, 266 + nx * radius, 656 + ny * radius);
      const l = 0.33 * (R + G + B),
        a = n(x * 0.19, y * 0.19),
        pore = clamp((-a - 0.29) * 2.6);
      const d =
        clamp((l - 43) * 2.7, -98, 140) +
        n(x * 0.37, y * 0.37) * 22 +
        n(x * 0.045, y * 0.045) * 25 -
        pore * 54;
      return [
        254 + d + max(0, R - B - 20),
        256 + d,
        260 + d,
        0.013 * d + rand() * 0.45,
      ];
    },
    0.31,
  );
  // Project overlapping pieces of the photographed crust onto a cylindrical
  // unwrap. The window crosses the seam at the front. Caps fade to toasted mince.
  const strips = [
    [498, 1, 1],
    [506, -1, 0.93],
    [486, 1, 0.68],
    [534, -1, 0.76],
    [468, 1, 0.71],
    [536, 1, 0.87],
    [469, -1, 0.81],
    [518, 1, 0.87],
    [493, -1, 0.7],
    [523, 1, 0.85],
  ];
  await material(
    beef,
    1024,
    1024,
    (u, v, x, y) => {
      if (v < 0.5) {
        const X = u * 204,
          Z = v * 204;
        const [cell, margin] = mince(X * 0.64, 2, Z * 0.69);
        const detail = n(X * 0.47, Z * 0.47),
          fine = n(X * 1.31, Z * 1.31),
          char = gauss(margin, 0.11);
        const d =
          45 * detail +
          55 * fine +
          22 * n(X * 0.21, Z * 0.21) -
          55 * char -
          42 * (cell - 0.57) +
          rnd(-32, 32);
        return [
          219 + d,
          209 + d * 1.28,
          199 + d * 1.46,
          0.92 * (0.6 - cell) -
            0.46 * char +
            0.37 * detail +
            0.33 * fine +
            rand() * 0.32,
          0.46 + 0.11 * detail + 0.056 * fine,
        ];
      }
      v = (v - 0.75) * 1.292 + 0.5;
      const a = tau * u,
        X = 50 * sin(a),
        Z = 50 * cos(a),
        Y = (v - 0.55) * 63;
      const wave = n(0.44 * X, 0.44 * Z, 0.45 * Y),
        grain = n(X * 1.25, Z * 1.25, Y * 1.42);
      const [cell, margin] = mince(
        X * 0.68 + 0.24 * wave,
        Y * 0.84,
        Z * 0.68 + 0.23 * grain,
      );
      const gap = gauss(margin, 0.109);
      const side =
        smooth(clamp((v - 0.225) * 12)) * smooth(clamp((0.835 - v) * 12));
      const pos = u * strips.length,
        k = floor(pos),
        f = pos - k;
      function crust(index, t) {
        const [cx, dir, zoom] = strips[index % strips.length];
        const sx =
          cx + dir * (t * 184 * zoom + 6 * wave + 4 * sin(11 * v + index));
        const sy = 657 + clamp(105 * (v - 0.5) + 6 * wave + 4 * grain, -28, 28);
        const [r, g, b] = sample(
          "product",
          clamp(sx, 344, 652),
          clamp(sy, 628, 688),
        );
        return clamp(
          0.82 * (r - 96) + 0.35 * (g - 56) + 0.1 * (b - 43),
          -106,
          92,
        );
      }
      const photographed = mix(
        crust(k, f),
        crust(k + 1, f - 1),
        smooth(clamp((f - 0.28) * 2.25)),
      );
      const char = clamp(0.6 + n(0.34 * X, 0.28 * Y, 0.34 * Z));
      const d =
        photographed * (0.74 + 0.98 * side) +
        31 * wave +
        33 * grain -
        64 * gap * char +
        22 * (0.6 - cell) +
        rnd(-13, 13);
      const pores =
        0.86 * (0.65 - cell) -
        0.51 * gap * char +
        0.25 * wave +
        0.39 * grain +
        0.0066 * d +
        rand() * 0.35;
      const oil = clamp(
        0.36 +
          0.35 * wave +
          0.22 * n(X * 0.21, Y * 0.33, Z * 0.21) +
          0.0032 * photographed,
      );
      return [
        248 + d,
        246 + 1.27 * d,
        239 + 1.35 * d,
        pores,
        clamp(0.49 - 0.41 * oil + 0.106 * gap + 0.083 * grain, 0.198, 0.665),
      ];
    },
    0.49,
  );
  await material(
    greens,
    512,
    512,
    (u, v, x, y) => {
      const [r, g, b] = sample(7, 300 + u * 113, 742 + v * 113);
      const w = u - 0.43 - 0.055 * sin(6 * v);
      const rib = gauss(w, 0.011 + 0.016 * (1 - v));
      const curve = v - 0.58 * abs(w) + w * w * 0.19 + 0.009 * n(9 * u, 8 * v);
      const veins = gauss(
        sin(curve * 20 + 0.58 * sin(curve * 4.4) + 0.55 * n(curve * 6, 1)),
        0.066,
      );
      const fine = gauss(
        sin(68 * curve + 2.8 * sin(13 * u + 2 * v) + 0.51 * n(u * 38, v * 40)),
        0.155,
      );
      const detail =
        0.47 * n(0.5 * x, 0.5 * y) +
        0.85 * n(0.11 * x, 0.16 * y) +
        0.64 * n(0.04 * x, 0.04 * y);
      const contrast = clamp((g - 177) * 0.85, -42, 37);
      const d = contrast + detail * 15 + rib * 51 + veins * 39 + fine * 17;
      return [
        243 + d + 0.19 * (r - g),
        247 + d * 0.82,
        231 + d * 1.44 + 0.29 * (b - 90),
        0.72 * rib +
          0.36 * veins +
          0.12 * fine +
          0.008 * contrast +
          0.22 * detail,
        0.408 + 0.068 * detail,
      ];
    },
    0.455,
  );
  await material(
    pickles,
    256,
    256,
    (u, v) => {
      const [r, g, b] = sample(7, 240 + 90 * (u - 0.5), 512 + 87 * (v - 0.5));
      return [r * 1.49, g * 1.88, b * 2.6, 0.008 * g + rand() * 0.15];
    },
    0.21,
  );
  for (const [p, id, x0, y0, w, h, L] of [
    [jam, 1, 289, 436, 118, 63, 131],
    [crisp, "product", 300, 490, 260, 52, 181],
    [sauce, 10, 225, 373, 171, 105, 182],
  ]) {
    await material(
      p,
      128,
      128,
      (u, v) => {
        const [r, g, b] = sample(id, x0 + mirror(u * 2) * w, y0 + v * h);
        let d =
          (r - L) * (p === sauce ? 0.87 : 1.75) +
          n(26 * u, 17 * v) * (p === sauce ? 14 : 35);
        return [
          250 + d,
          245 + d * 1.5,
          238 + d * 1.6,
          (p === sauce ? 0.006 : 0.014) * d + rand() * 0.22,
        ];
      },
      0.29,
    );
  }
  await material(
    upper,
    256,
    128,
    (u, v, x, y) => {
      const f = n(x * 0.07, y * 0.15) * 0.72 + n(x * 0.21, y * 0.25) * 0.41;
      return [
        ...grey(254 + f * 14, f * 0.61 + 0.18 * rand()),
        0.242 + 0.039 * f + 0.033 * n(x * 0.14, y * 0.2),
      ];
    },
    0.125,
  );
  lower.originalRough = 0.33;
  lower.mat
    .setMetallicRoughnessTexture(upper.mat.getMetallicRoughnessTexture())
    .setRoughnessFactor(0.81);
  spread.mat
    .setBaseColorTexture(sauce.mat.getBaseColorTexture())
    .setNormalTexture(sauce.mat.getNormalTexture());
  for (let i = 0; i < spread.rgb.length; i++) spread.rgb[i] /= 0.94;
  lower.originalRough = 0.307;
  lower.mat
    .setMetallicRoughnessTexture(upper.mat.getMetallicRoughnessTexture())
    .setRoughnessFactor(0.83)
    .setNormalTexture(upper.mat.getNormalTexture())
    .setBaseColorTexture(upper.mat.getBaseColorTexture());
  for (let i = 0; i < lower.rgb.length; i++) lower.rgb[i] /= 0.94;
}

function normals(p) {
  const m = new Map(),
    tmp = [];
  for (let i = 0; i < p.pos.length; i += 3) {
    let key = p.pos
      .slice(i, i + 3)
      .map((x) => round(x * 1000))
      .join(",");
    if (!m.has(key)) m.set(key, [0, 0, 0]);
    tmp.push(m.get(key));
  }
  const arr = p.pos;
  for (let i = 0; i < p.idx.length; i += 3) {
    const a = p.idx[i],
      b = p.idx[i + 1],
      c = p.idx[i + 2];
    let [x, y, z] = [0, 1, 2].map((j) => arr[3 * b + j] - arr[3 * a + j]),
      [X, Y, Z] = [0, 1, 2].map((j) => arr[3 * c + j] - arr[3 * a + j]);
    for (const k of [a, b, c]) {
      tmp[k][0] += y * Z - z * Y;
      tmp[k][1] += z * X - x * Z;
      tmp[k][2] += x * Y - y * X;
    }
  }
  for (const v of tmp) {
    let l = hypot(...v);
    p.norm.push(...(l ? v.map((t) => t / l) : [0, 1, 0]));
  }
}
for (const p of parts) normals(p);
import { bake } from "./occlusion.mjs";
if (!draft) bake(parts);
const attr = (type, array, normalized = false) =>
  doc
    .createAccessor()
    .setBuffer(buf)
    .setType(type)
    .setArray(array)
    .setNormalized(normalized);
function addMesh(p) {
  if (p.pos.length / 3 > 65535) throw Error(p.name + " overflow");
  const prim = doc
    .createPrimitive()
    .setMaterial(p.mat)
    .setIndices(attr("SCALAR", new Uint16Array(p.idx)))
    .setAttribute(
      "POSITION",
      attr(
        "VEC3",
        Float32Array.from(p.pos, (x) => x / 1000),
      ),
    )
    .setAttribute("NORMAL", attr("VEC3", new Float32Array(p.norm)))
    .setAttribute(
      "COLOR_0",
      attr(
        "VEC3",
        Uint8Array.from(p.rgb, (x) => round(255 * pow(clamp(x / 255), 2.2))),
        true,
      ),
    );
  if (p.mat.getBaseColorTexture()) {
    prim.setAttribute("TEXCOORD_0", attr("VEC2", new Float32Array(p.uv)));
    const g = new BufferGeometry();
    g.setIndex(p.idx);
    for (const [name, data, size] of [
      ["position", p.pos, 3],
      ["normal", p.norm, 3],
      ["uv", p.uv, 2],
    ])
      g.setAttribute(name, new Float32BufferAttribute(data, size));
    g.computeTangents();
    const tan = g.attributes.tangent.array;
    for (let i = 0; i < tan.length; i += 4) {
      const j = (i * 3) / 4;
      if (!(hypot(tan[i], tan[i + 1], tan[i + 2]) > 0.99)) {
        const [x, y, z] = p.norm.slice(j, j + 3),
          d = hypot(x, z);
        tan.set(d > 1e-5 ? [z / d, 0, -x / d, 1] : [1, 0, 0, 1], i);
      }
    }
    if (p.mat.getNormalTexture())
      prim.setAttribute("TANGENT", attr("VEC4", tan));
  }
  root.addChild(
    doc.createNode(p.name).setMesh(doc.createMesh(p.name).addPrimitive(prim)),
  );
}
for (const p of parts) addMesh(p);
const file = draft ? "assembled-draft.glb" : "west-coast-ar.glb";
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
await doc.transform(
  weld(),
  quantize({
    quantizePosition: 15,
    quantizeNormal: 14,
    quantizeTexcoord: 14,
    quantizationVolume: "scene",
  }),
);
const bytes = await io.writeBinary(doc);
await fs.writeFile(join(out, file), bytes);
const result = await validateBytes(bytes, { maxIssues: 12 });
console.log(
  file,
  bytes.length,
  "bytes",
  parts.reduce((s, p) => s + p.idx.length / 3, 0),
  "triangles",
  result.issues,
);
await fs.writeFile(join(out, file + ".json"), JSON.stringify(result, null, 2));
if (result.issues.numErrors) throw Error("Invalid food geometry");
if (!draft) {
  // Web additions are created only after the clean camera file is sealed.
  const wood = part("13 · Pique en bois", [222, 177, 106], 0.61);
  const paper = part("14 · Drapeau", [255, 255, 255], 0.71);
  lathe(
    wood,
    [
      [0, 88],
      [0.86, 94],
      [0.92, 119],
      [0.86, 132],
      [0.75, 134],
      [0, 134],
    ],
    16,
    16,
    (a, r, y, u, v) => [
      4 + (y - 100) * 0.101 + r * sin(a),
      y,
      -4 + r * cos(a),
      u,
      v,
      0.98 + 0.11 * n(22 * u, v),
    ],
  );
  const logo = await sharp(
    Buffer.from(
      `<svg width="512" height="256" preserveAspectRatio="none" viewBox="0 0 512 320" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="320" fill="#121212"/><rect x="14" y="14" width="484" height="292" rx="18" stroke="#fdfcf8" stroke-width="6" fill="none"/><g fill="#fffdf9" font-family="Arial Black, Arial" font-weight="900" text-anchor="middle"><text x="256" y="170" font-size="152" letter-spacing="-8">B&amp;W</text><text x="256" y="251" font-size="69" letter-spacing="9">BURGER</text></g></svg>`,
    ),
  )
    .png()
    .toBuffer();
  paper.mat.setBaseColorTexture(
    doc.createTexture("Black & White").setImage(logo).setMimeType("image/png"),
  );
  // One piece of black stock folded around the wooden pin. Artwork reads both ways.
  for (const side of [1, -1])
    grid(paper, 32, 8, (u, v) => {
      const q = side === 1 ? 1 - u : u,
        y = 113 + v * 18 + q * 1.35;
      const crease = sin(q * PI * 2 - 0.25) * 1.6;
      return [
        4 + (y - 100) * 0.101 - q * 30,
        y,
        -4 + crease + 0.8 * v * q + side * (0.14 + 0.92 * gauss(q, 0.07)),
        u,
        1 - v,
      ];
    });
  for (const p of [wood, paper]) {
    normals(p);
    addMesh(p);
  }
  // Target lift, release time, settling time, lateral/depth drift, pitch,
  // roll, yaw and pivot height (mm / normalized time / degrees).
  const lid = [240, 0.154, 0.883, -3, -4, -3.3, 2.6, -4, 72];
  const pin = [264, 0, 0.92, 12, 4, 0, -6, 5, 109];
  const flight = [
    [0, 0, 1, 0, 0, 0, 0, 0, 0],
    [24, 0.414, 1, -1, 1, -1.7, -1, 2, 17],
    [55, 0.365, 0.985, 4, 4, 3.8, 3, -4, 21],
    [79, 0.346, 0.971, -2, -2, 2.6, -2, 2, 28],
    [111, 0.317, 0.957, 3, 3, 3.5, 2, -4, 35],
    [136, 0.288, 0.945, -4, -1, -2.5, -3, 6, 36],
    [158, 0.254, 0.934, 2, 4, 2.4, 3, -3, 40],
    [183, 0.225, 0.915, 5, 1, 5.3, -4.3, 8, 45],
    [207, 0.19, 0.903, -4, 2, 2.8, -2, -5, 50],
    lid,
    lid,
    lid,
    pin,
    pin,
  ];
  const frames = Array.from({ length: 35 }, (_, i) => i / 30);
  const clip = doc.createAnimation("Voir les ingrédients");
  const input = attr("SCALAR", Float32Array.from(frames));
  const ease = (t, a, b) => smooth(clamp((t - a) / (b - a)));
  for (const [i, node] of root.listChildren().entries()) {
    const row = flight[i],
      [height, begin, end, dx, dz, rx, rz, ry, centre] = row;
    const pick = row === pin;
    const lift = height / 1000,
      pull = pick ? 0.024 : 0;
    node.setExtras({ lift, pull, layer: i + 1 });
    if (!lift) continue;
    const pivot = new Vector3(0, centre / 1000, 0);
    const start = new Vector3(...node.getTranslation()).sub(pivot);
    const translations = [],
      rotations = [];
    for (const seconds of frames) {
      const t = seconds / frames.at(-1),
        u = pick ? ease(t, 0.154, 0.883) : ease(t, begin, end);
      const draw = pick ? ease(t, 0, 0.175) : 0;
      const breeze = sin(PI * u);
      const sway = u + breeze * 0.45;
      const flutter = i === 2 ? sin(3 * PI * u) * breeze : 0;
      const rad = PI / 180;
      const q = new Quaternion().setFromEuler(
        new Euler(
          (rx * sway + 3.1 * flutter) * rad,
          ry * sway * rad,
          (rz * sway - 2.7 * flutter) * rad,
        ),
      );
      const move = start.clone().applyQuaternion(q).add(pivot);
      move.x += 0.101 * pull * draw + (dx * sway) / 1000;
      move.z += (dz * (u + 0.88 * breeze)) / 1000;
      move.y += pull * draw + (lift - pull) * u;
      // The light pieces coast slightly past their seats. No idle loop.
      if (i === 2 || i === 7 || i === 8)
        move.y += 0.0028 * sin(PI * ease(t, 0.74, end));
      translations.push(...move.toArray());
      rotations.push(...q.toArray());
    }
    for (const [path, type, values] of [
      ["translation", "VEC3", translations],
      ["rotation", "VEC4", rotations],
    ]) {
      const sampler = doc
        .createAnimationSampler()
        .setInput(input)
        .setOutput(attr(type, Float32Array.from(values)));
      clip
        .addSampler(sampler)
        .addChannel(
          doc
            .createAnimationChannel()
            .setSampler(sampler)
            .setTargetNode(node)
            .setTargetPath(path),
        );
    }
  }
  const web = await io.writeBinary(doc);
  const report = await validateBytes(web, { maxIssues: 12 });
  console.log("web", web.length, report.issues);
  if (report.issues.numErrors) throw Error("Invalid web model");
  await fs.writeFile(join(out, "west-coast-web.glb"), web);
  await fs.writeFile(
    join(out, "west-coast-web.glb.json"),
    JSON.stringify(report, null, 2),
  );
  if (process.argv.includes("--apple")) {
    const { makeCharts } = await import("./quicklook.mjs");
    await makeCharts(parts.slice(0, 12), out);
  }
}
