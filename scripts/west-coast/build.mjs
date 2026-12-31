// West Coast | metric construction in millimetres. +Y up, +Z facing the guest.
import {
  Euler,
  Quaternion,
  Vector3,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import { quantize, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import {
  EXTMeshoptCompression,
  KHRMeshQuantization,
} from "@gltf-transform/extensions";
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
const heel = part("01 · Pain noir", [25, 24, 26], 0.71);
const sauce = part("02 · Sauce West Coast", [226, 114, 30], 0.294);
const greens = part("03 · Iceberg", [192, 202, 122], 0.46);
const beef = part("04 · Steak Angus", [100, 54, 37], 0.38);
const lower = part("05 · Cheddar fondu", [218, 136, 8], 0.34);
const upper = part("06 · Cheddar supérieur", [235, 159, 9], 0.294);
const jam = part("07 · Oignons caramélisés", [100, 42, 13], 0.306);
const pickles = part("08 · Cornichons", [151, 137, 28], 0.36);
const crisp = part("09 · Oignons frits", [227, 131, 35], 0.444);
const spread = part("10 · Sauce sous le pain", [209, 107, 48], 0.42);
const crown = part("11 · Brioche", [184, 91, 13], 0.264);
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
    tint(
      base,
      1 +
        0.087 * n(x * 0.08, z * 0.08) +
        0.053 * n(x * 0.16, z * 0.14, h * 0.11),
    ),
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
      q * 0.48 +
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
          2.14 * fault +
          gauss(y - 29, 3.8) * (0.7 + 1.25 * n(x * 0.075, z * 0.08, y * 0.1)));
    const top = smooth(clamp((y - 31) / 7)),
      base = smooth(clamp((32 - y) / 7));
    const H =
      y +
      (topOfSteak(x, z) - 39) * top +
      base * (1.13 * n(0.12 * x, 0.12 * z) + 0.31) +
      lump * (0.31 * top - 0.61 * base) +
      edge * (0.54 * q + 0.32 * fine);
    const scorch =
      0.972 -
      0.24 * gauss(y - 36.8, 1.8) -
      0.13 * gauss(y - 25, 1.6) +
      0.215 * n(x * 0.105, y * 0.14, z * 0.109);
    const pigment =
      (0.95 +
        0.112 * lump -
        0.46 * fault * edge -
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
      tint([133, 79, 56], clamp(pigment, 0.17, 1.55)),
    ];
  });

// Rolled edges are built as a continuous return, from underneath to the top.
// The upper, offset slice rolls over the two front shoulders of the lower one.
function cheese(p, top) {
  const drops = top
    ? [
        [0.633, 0.35, 14.4],
        [-0.88, 0.348, 11.44],
        [-1.45, 0.113, 3],
        [2.28, 0.245, 9.3],
        [-2.65, 0.21, 11.1],
      ]
    : [
        [-0.13, 0.076, 3.55],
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
      [0.633, 0.35, 14.4],
      [-0.88, 0.348, 11.44],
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
      0.97 * n(5 * sa, 5 * ca) +
      0.24 * n(14 * sa, 14 * ca);
    const free = clamp(fall / 7);
    if (!top) fall += 0.23 * common;
    const k = clamp((t - 0.805) / 0.195);
    const rim = clamp((t - 0.72) / 0.28);
    const radius =
      t * outer -
      (1 - lip) * clamp(common / 7) * 1.78 * k +
      (1.25 + lip * 0.44) * sin(k * PI) * k +
      free * 1.52 * k +
      0.93 * k;
    const x = sa * radius,
      z = ca * radius;
    const thin =
      (0.37 + 0.084 * n(0.17 * x, 0.17 * z) + 0.04 * n(0.55 * x, 0.55 * z)) *
      (1 - 0.28 * k);
    const roll = smooth(clamp((k - 0.3) / 0.61)) * clamp(free + 0.22);
    let R;
    const dip =
      fall * (0.98 * k ** 2.5 + 0.02 * rim) +
      rim *
        rim *
        (1.01 + 0.37 * n(5 * sa, 5 * ca) + 0.09 * bump(a, -0.135, 0.24));
    const H =
      topOfSteak(x, z) +
      0.39 +
      lip * 0.768 +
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
      pressed(a) + 0.69 + lip * 1.18 + 0.46 * n(sa * 7, ca * 7);
    const contour = mix(outer * 0.835, edgeRadius, smooth(clamp(k * 1.23)));
    R =
      mix(radius, contour + 0.34 * k, wrap * drape) +
      roll * thin * face -
      smooth(clamp((k - 0.69) / 0.31)) * free * 0.76;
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
      [0.967, -1.35],
      [1, 0],
      [0.978, 1.16],
      [0.83, 1.7],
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
          1.47 * rim +
          (p === sauce
            ? 3.43 * spill +
              1.7 * cos(a) -
              4.34 -
              5.4 * bump(a, -0.08, 0.133) -
              4.7 * bump(a, 0.87, 0.105) -
              4.9 * bump(a, -0.93, 0.19)
            : 0));
      return [
        (p === sauce ? -1 : 0) + R * sin(a),
        y +
          t ** 5 * 0.66 * n(23 * sin(a), 23 * cos(a), dy * 0.3) +
          dy *
            (p === sauce
              ? 1.19 + t ** 4 * (spill * 0.43 + 0.28 * sin(9 * a))
              : 1) +
          t * n(4 * sin(a), 4 * cos(a)) * 0.63 +
          0.36 * n(R * sin(a) * 0.24, R * cos(a) * 0.21) -
          (p === sauce
            ? t ** 6 *
              (0.08 +
                1.77 * spill +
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
// The cooked onion in the preparation photo is a loose heap of folded
// translucent strips. Give each strip its own path, curl and caramelisation.
function onion(x, z, angle, length, width, y, bend) {
  const phase = rnd(0, tau),
    twist = rnd(-2, 2),
    colour = rnd(0.8, 1.42);
  grid(jam, 10, 23, (u, v) => {
    const t = 2 * v - 1,
      a = tau * u,
      end = sin(v * PI) ** 0.36;
    const wave = sin(phase + t * 4);
    const roll = phase + twist * t + 0.28 * wave;
    const strip = width * end * (0.91 + 0.14 * wave + 0.11 * n(7 * t, phase));
    const across = strip * cos(a),
      thick = strip * 0.39 * sin(a);
    const along = length * t + 0.36 * wave;
    const offset =
      bend * (t * t - 0.45) +
      wave * 1.94 +
      across * cos(roll) -
      thick * sin(roll);
    return [
      x + along * cos(angle) + offset * sin(angle),
      y +
        1.58 * wave +
        1.1 * t * cos(phase) +
        across * sin(roll) +
        thick * cos(roll) +
        0.39 * end * n(t * 9, cos(a), phase),
      z - along * sin(angle) + offset * cos(angle),
      u,
      v,
      colour *
        (0.72 + 0.35 * end + 0.2 * wave + 0.16 * n(13 * v, cos(a), phase)),
    ];
  });
}
for (let i = 0; i < 64; i++) {
  const a = rnd(0, tau),
    r = 40 * sqrt(rand());
  onion(
    r * sin(a),
    r * cos(a),
    a + rnd(-0.84, 0.84),
    rnd(8, 18),
    rnd(2, 4.7),
    rnd(42.4, 45.9),
    rnd(-7, 7),
  );
}
for (const [a, r, l, w, b] of [
  [-1.74, 46, 16, 3.8, -5],
  [-1.28, 45, 11, 3.6, 2],
  [-0.72, 44, 13, 3.3, 1],
  [-0.43, 47, 15, 3.9, -4],
  [0.01, 49, 13, 4.3, -4],
  [0.28, 46, 12, 4.8, 1],
  [0.76, 47, 18, 3.4, -5],
  [1.27, 45, 13, 3.1, -3],
  [2.12, 45, 10, 3.4, 1],
  [2.4, 46, 18, 4.4, -2],
  [-2.65, 46, 14, 3.3, -4],
])
  onion(sin(a) * r, cos(a) * r, a, l, w, 44.1, b);
for (const [x, y, z, r, tilt] of [
  [-35.8, 48.28, 16.4, 15.3, 0.16],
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
        clamp(0.5 + zz / 36 + h * 0.006),
        t > 0.9 ? [95, 86, 13] : [207, 183, 56],
      ];
    },
  );
}
// Short fried fragments packed in clusters, with a denser outer edge.
for (let i = 0; i < 445; i++) {
  const a = rnd(0, tau),
    r = i < 265 ? 44 * sqrt(rand()) : rnd(41, 50);
  oval(
    crisp,
    r * sin(a),
    rnd(51.5, 55.25),
    r * cos(a),
    rnd(2.5, 6.1),
    rnd(0.83, 2.1),
    rnd(1.6, 3.5),
    rnd(0, tau),
    rnd(-1.25, 1.25),
    rnd(0.56, 1.26),
    7,
    4,
  );
}
// Thin strips curl back around a tangential axis, darker at the fried ends.
for (let i = 0; i < 283; i++) {
  const a = rnd(0, tau),
    radius =
      (i < 132 ? rnd(9, 43) : rnd(43, 51.8)) + n(8 * sin(a), 8 * cos(a)) * 1.6,
    h = rnd(50.26, 55.09),
    twist = rnd(-1.9, 1.9),
    l = rnd(3.2, 8.3),
    width = rnd(1.14, 2.86),
    tone = rnd(0.74, 1.36),
    phase = rnd(0, tau);
  grid(crisp, 7, 10, (u, v) => {
    const t = 2 * v - 1,
      theta = a + (t * l) / radius,
      k = sin(PI * v) ** 0.44,
      w = width * k * cos(tau * u),
      d = 0.46 * k * sin(tau * u),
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
// Each chopped leaf follows a bent midrib. Curl the free edge in an arc
// around the rib instead of stretching it over a flat radial fan.
function iceberg(cx, cz, angle, width, length, height, shade, hang, outer) {
  const phase = rnd(0, tau),
    warp = rnd(-0.52, 0.52),
    curl = rnd(0.65, 1.56),
    slope = rnd(-0.25, 0.25),
    rib = rnd(0.36, 0.65),
    skew = rnd(-0.27, 0.27);
  const base = [77, 139, 9].map((c, i) => mix(c, [216, 224, 153][i], shade));
  const cols = outer ? 28 : 15,
    rows = outer ? 17 : 10;
  const first = greens.pos.length;
  function surface(U, v) {
    const u = 1 - U,
      a = u - 0.5,
      mid = rib + 0.064 * sin(v * 4 + phase);
    const side = u - mid,
      d = abs(side);
    const end = smooth(clamp((v - 0.52) / 0.48));
    const notch =
      1.16 * n(u * 5, phase) +
      0.63 * n(u * 12, phase) +
      0.38 * n(u * 26, phase);
    const cut =
      length * (1 + a * skew) - width * 0.83 * max(0, abs(a) - 0.359) + notch;
    const fold =
      sin(u * 8.6 + phase + v * 1.51) + 0.38 * sin(17 * u + phase * 2 - v * 3);
    const omega = 2.7 * side * curl * (0.44 + 0.56 * v);
    const cross = width * side * (abs(omega) < 0.001 ? 1 : sin(omega) / omega);
    const cup = (width * d * (1 - cos(omega))) / (abs(omega) + 0.001);
    const vein = gauss(side, 0.032 + 0.04 * (1 - v));
    const edge = smooth(clamp((abs(a) - 0.26) / 0.24));
    const frill = sin(21 * u + phase + v * 9) + 0.52 * n(13 * u, v * 9, phase);
    const X =
      cross +
      warp * length * (v - 0.5) +
      0.74 * frill * edge +
      1.15 * sin(phase + v * 4);
    const along = (v - 0.5) * cut;
    const lift =
      (0.68 + end * 1.77) * fold +
      slope * cross +
      (edge + 0.84 * end) * frill * 0.82 +
      cup * 0.58 +
      0.56 * vein +
      0.28 * n(u * 8, v * 6, phase);
    const drop = hang * end * (0.91 + 0.2 * fold);
    let depth = along + 0.68 * fold + end * notch * 0.48;
    if (outer) depth += end * (max(0, hang - 4) * 0.26 - 0.32 * cup);
    let x = cx + cos(angle) * X + sin(angle) * depth,
      z = cz - sin(angle) * X + cos(angle) * depth;
    const r = hypot(x, z),
      air = smooth(clamp((r - 44) / 10));
    const freeY =
      height + lift * (0.41 + air * 0.66) - drop * (0.28 + air * 0.72);
    const y =
      freeY > 22
        ? 22 + (1.15 + 1.6 * air) * Math.tanh((freeY - 22) / 3)
        : freeY;
    if (outer && y < 19 && r > 47) {
      const size = mix(r, max(55.2, r), smooth(clamp((19 - y) / 3)));
      x *= size / r;
      z *= size / r;
    }
    const pigment = base.map((c, i) =>
      mix(
        c,
        [232, 235, 174][i],
        0.68 * vein +
          0.17 * (1 - v) +
          0.13 * n(u * 5, v * 5, phase) -
          0.13 * edge,
      ),
    );
    return [
      x,
      y,
      z,
      clamp(0.43 + side * 0.6 + 0.055 * sin(6 * (0.08 + 0.83 * v))),
      0.08 + 0.83 * v,
      pigment,
    ];
  }
  grid(greens, cols, rows, surface, false);
  if (outer)
    grid(
      greens,
      cols,
      2,
      (u, v) => {
        const pt = surface(u, 1);
        pt[1] -= 0.135 * v;
        return pt;
      },
      false,
    );
  // Released leaves spring apart by different amounts when lifted.
  const relax = rnd(-3.2, 3.5);
  for (let j = first; j < greens.pos.length; j += 3) {
    const [x, y, z] = greens.pos.slice(j, j + 3);
    // Uncompress individual folded leaves, keeping a soft lower envelope
    // above the sauce. Spread across the rib more than along the stalk.
    const across = (x - cx) * cos(angle) - (z - cz) * sin(angle);
    const rise =
      relax +
      (y - height) * 1.95 +
      warp * (x - cx) * 0.48 +
      2.45 * sin(across * 0.29 + phase) -
      (outer ? 2.3 : 0);
    const fan = outer ? 0.63 : 0.32;
    greens.release.push(
      (x - cx) * 0.23 + fan * across * cos(angle),
      height + 12 * Math.tanh(rise / 10) - y,
      (z - cz) * 0.23 - fan * across * sin(angle),
    );
  }
}
greens.release = [];
for (let i = 0; i < 56; i++) {
  const a = rnd(0, tau),
    r = 39 * sqrt(rand());
  iceberg(
    sin(a) * r,
    cos(a) * r,
    rnd(0, tau),
    rnd(10, 24),
    rnd(13, 27),
    rnd(19.6, 22.35),
    rnd(0.23, 0.94),
    0,
    false,
  );
}
for (let i = 0; i < 17; i++) {
  const a = (tau * i) / 17 + rnd(-0.13, 0.13),
    r = rnd(40, 44);
  iceberg(
    sin(a) * r,
    cos(a) * r,
    a + rnd(-0.86, 0.86),
    rnd(15, 27),
    rnd(17, 24),
    rnd(19.8, 21.5),
    rnd(0.04, 0.65),
    rnd(0.2, 3.8),
    true,
  );
}
for (const [angle, r, w, l, drop, shade] of [
  [-1.59, 45, 19, 21, 5, 0.43],
  [-1.07, 42, 18, 28, 2, 0.07],
  [-0.72, 43, 23, 24, 3, 0.18],
  [-0.086, 44, 24, 28, 8.6, 0.09],
  [0.38, 41, 21, 22, 1, 0.17],
  [0.96, 44, 26, 23, 2, 0.05],
  [1.32, 45, 19, 26, 5, 0.31],
  [1.76, 46, 14, 28, 10, 0.64],
  [2.4, 45, 16, 25, 4, 0.63],
  [-2.7, 44, 19, 29, 6, 0.48],
  [-2.21, 44, 16, 28, 8, 0.35],
])
  iceberg(sin(angle) * r, cos(angle) * r, angle, w, l, 21.1, shade, drop, true);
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
    if (i === 3) p.pos[k + 1] -= press + 0.105 * (y - 24);
    if (i >= 4 && i <= 6) p.pos[k + 1] -= press + 1.65;
    if (i === 6) p.pos[k + 1] -= 1.02 + 0.47 * n(x * 0.1, z * 0.1);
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
// Seat loose flakes on their closest neighbour before baking contact shade.
function seatFlakes(food, supports) {
  const cells = new Map(),
    cell = (x, y, z) =>
      floor(x / 4) + 128 * floor(y / 4) + 16384 * floor(z / 4);
  function add(p, start, end) {
    for (let j = start; j < end; j += 3) {
      const x = p.pos[j],
        y = p.pos[j + 1],
        z = p.pos[j + 2];
      const id = cell(x, y, z);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id).push(x, y, z);
    }
  }
  for (const p of supports) add(p, 0, p.pos.length);
  for (const { first, N, M } of food.patches) {
    let nearest = Infinity,
      dx = 0,
      dy = 0,
      dz = 0;
    const start = first * 3,
      end = start + (N + 1) * (M + 1) * 3;
    for (let j = start; j < end && nearest > 0.22; j += 3) {
      const x = food.pos[j],
        y = food.pos[j + 1],
        z = food.pos[j + 2],
        id = cell(x, y, z);
      for (let i = -1; i <= 1; i++)
        for (let k = -1; k <= 1; k++)
          for (let l = -1; l <= 1; l++) {
            const points = cells.get(id + i + k * 128 + l * 16384);
            if (!points) continue;
            for (let q = 0; q < points.length; q += 3) {
              const X = points[q] - x,
                Y = points[q + 1] - y,
                Z = points[q + 2] - z,
                d = X * X + Y * Y + Z * Z;
              if (d < nearest) {
                nearest = d;
                dx = X;
                dy = Y;
                dz = Z;
              }
            }
          }
    }
    if (nearest > 0.41)
      for (let j = start; j < end; j += 3) {
        food.pos[j] += dx;
        food.pos[j + 1] += dy;
        food.pos[j + 2] += dz;
      }
    add(food, start, end);
  }
}
seatFlakes(jam, [upper, pickles]);
seatFlakes(crisp, [spread, crown, pickles, jam]);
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
            .jpeg({ quality: q - 6, chromaSubsampling: "4:4:4" })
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
          0.258 +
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
    1280,
    512,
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
      const surrounding = mix(
        crust(k, f),
        crust(k + 1, f - 1),
        smooth(clamp((f - 0.28) * 2.25)),
      );
      // Preserve the photographed clusters along the visible front band.
      const sourceX = clamp(531 + X * 6.22, 355, 661);
      const sourceY = clamp(659 + (v - 0.51) * 126 + 2.25 * wave, 629, 689);
      const [red, green, blue] = sample("product", sourceX, sourceY);
      const value = clamp(
        0.65 * red + 0.32 * green + 0.12 * blue - 95,
        -87,
        116,
      );
      const photographed = mix(
        surrounding,
        value,
        smooth(clamp((Z - 41) / 6)) * smooth(clamp((22 - abs(X)) / 5)),
      );
      const char = clamp(0.6 + n(0.34 * X, 0.28 * Y, 0.34 * Z));
      const d =
        photographed * (0.96 + 1.28 * side) +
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
        clamp(0.516 - 0.585 * oil + 0.106 * gap + 0.083 * grain, 0.172, 0.68),
      ];
    },
    0.317,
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
      const d = contrast + detail * 15 + rib * 62 + veins * 54 + fine * 28;
      return [
        243 + d + 0.19 * (r - g),
        247 + d * 0.82,
        231 + d * 1.44 + 0.29 * (b - 90),
        0.72 * rib +
          0.36 * veins +
          0.12 * fine +
          0.008 * contrast +
          0.22 * detail,
        0.39 + 0.083 * detail,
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
      const flesh = 28 * n(12 * u, 12 * v) + 19 * n(32 * u, 32 * v);
      return [
        r * 1.83 + flesh,
        g * 2.15 + flesh,
        b * 3.1 + flesh,
        0.007 * g + 0.005 * flesh + rand() * 0.1,
        0.33 + 0.052 * n(17 * u, 29 * v),
      ];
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
          (p === sauce ? 0.007 : 0.011) * d + rand() * 0.19,
          (p === crisp ? 0.49 : p === jam ? 0.29 : 0.328) +
            0.053 * n(u * 15, v * 11) -
            0.00046 * d,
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
        0.31 + 0.052 * f + 0.033 * n(x * 0.14, y * 0.2),
      ];
    },
    0.125,
  );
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
  // Target lift, release and settling times, drift X/Z, pitch, roll, yaw,
  // local pivot height, then open scale across and up. Only the inspection
  // pose expands. Frame zero keeps every original metric transform.
  const lid = [236, 0.154, 0.883, -2, -4, -4.7, 1.1, -4, 72, 1.24, 1.18];
  const pin = [256, 0, 0.92, 7, 4, 0, -8, 5, 109, 1.21, 1.08];
  const flight = [
    [0, 0, 1, 0, 0, 0, 0, 0, 0, 1.16, 1.39],
    [29, 0.414, 1, 0, 1, 1.3, -0.7, 2, 17, 1.19, 1.48],
    [56, 0.365, 0.985, 0, 3, 1.3, 0, -4, 21, 1.06, 1.14],
    [83, 0.346, 0.971, -1, -2, 2.3, -0.3, 2, 28, 1.19, 1.83],
    [110, 0.317, 0.957, 1, 3, 4.3, 0.7, -4, 32, 1.19, 1.08],
    [133, 0.288, 0.945, -1, -1, 3.9, -1.4, 6, 32, 1.19, 1.02],
    [155, 0.254, 0.934, 1, 4, 1.1, 0.6, -3, 44, 1.21, 1.38],
    [181, 0.225, 0.915, 0, 1, 3, -0.6, 0, 48, 1.16, 1.38],
    [211, 0.19, 0.903, -3, 2, -0.2, -1, -5, 50, 1.16, 1.32],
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
  // Release individual pieces only in the web clip. Match the welded vertex
  // indices back to the original patches using their shared triangle stream.
  function releasePieces(node, p) {
    if (![greens, crisp, jam, pickles].includes(p)) return false;
    const offsets = p.release ?? new Float32Array(p.pos.length);
    if (!p.release)
      for (const [i, { first, N, M }] of p.patches.entries()) {
        const count = (N + 1) * (M + 1);
        const ctr = new Vector3();
        for (let j = first; j < first + count; j++)
          ctr.add(new Vector3().fromArray(p.pos, j * 3));
        ctr.divideScalar(count);
        const flakes = p === crisp;
        const [x, y, z, tilt, roll] =
          p === pickles
            ? [
                [4, -1.5, 2, 0.14, -0.25],
                [9, -1.5, 1, 0.3, 0.11],
                [8, 3, 0, 0.31, -0.09],
              ][i]
            : [
                ctr.x * 0.052,
                rnd(-1, 1) * (flakes ? (i % 17 === 0 ? 7 : 3.85) : 2.73),
                ctr.z * 0.046,
                rnd(-0.19, 0.25),
                rnd(-0.17, 0.23),
              ];
        const rot = new Euler(tilt, 0, roll);
        for (let j = first; j < first + count; j++) {
          const point = new Vector3().fromArray(p.pos, j * 3),
            r = point.clone().sub(ctr);
          if (p === pickles) r.multiply(new Vector3(1.13, 1.1, 1.13));
          if (p === jam) {
            r.y *= 1.25;
            r.y += 4.1 * gauss(hypot(ctr.x, ctr.z), 30) - 1.7;
          }
          if (flakes) r.multiply(new Vector3(1.08, 1.19, 1.08));
          r.applyEuler(rot)
            .add(ctr)
            .sub(point)
            .add(new Vector3(x, y, z))
            .toArray(offsets, j * 3);
        }
      }
    const mesh = node.getMesh(),
      prim = mesh.listPrimitives()[0],
      pos = prim.getAttribute("POSITION"),
      ids = prim.getIndices().getArray(),
      scale = node.getScale()[0] * 1000;
    // Bake the changed vertex normals into the morph as well, so curled
    // surfaces catch the studio panels in their released orientation.
    const released = {
      pos: p.pos.map((v, i) => v + offsets[i]),
      idx: p.idx,
      norm: [],
    };
    normals(released);
    const deltaNormals = new Float32Array(pos.getCount() * 3);
    const target = new Int16Array(pos.getCount() * 3),
      base = node.getTranslation(),
      v = [];
    for (let j = 0; j < ids.length; j++) {
      const index = ids[j],
        orig = p.idx[j];
      pos.getElement(index, v);
      for (let c = 0; c < 3; c++) {
        if (abs(v[c] * scale + base[c] * 1000 - p.pos[orig * 3 + c]) > 0.02)
          throw Error("Patch mismatch " + p.name);
        // Snap normal deltas to a 10-bit grid for Meshopt's byte filter.
        deltaNormals[index * 3 + c] =
          round(512 * (released.norm[orig * 3 + c] - p.norm[orig * 3 + c])) /
          512;
        target[index * 3 + c] = round((32767 * offsets[orig * 3 + c]) / scale);
      }
    }
    prim.addTarget(
      doc
        .createPrimitiveTarget()
        .setAttribute("NORMAL", attr("VEC3", deltaNormals))
        .setAttribute("POSITION", attr("VEC3", target, true)),
    );
    mesh.setWeights([0]).setExtras({ targetNames: ["Déploiement"] });
    return true;
  }
  for (const [i, node] of root.listChildren().entries()) {
    const row = flight[i],
      [height, begin, end, dx, dz, rx, rz, ry, centre, across, up] = row;
    const pick = row === pin;
    const lift = height / 1000,
      pull = pick ? 0.024 : 0;
    node.setExtras({ lift, pull, layer: i + 1 });
    const restScale = new Vector3(...node.getScale());
    const pivot = new Vector3(0, centre / 1000, 0);
    const start = new Vector3(...node.getTranslation()).sub(pivot);
    const translations = [],
      rotations = [],
      scales = [];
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
      // Wait until layers are clear of their neighbours before adding volume.
      const release = ease(t, 0.43, 1);
      const width = mix(1, across, release);
      const size = new Vector3(width, mix(1, up, release), width);
      const move = start.clone().multiply(size).applyQuaternion(q).add(pivot);
      scales.push(...size.multiply(restScale).toArray());
      move.x += 0.101 * pull * draw + (dx * sway) / 1000;
      move.z += (dz * (u + 0.88 * breeze)) / 1000;
      move.y += pull * draw + (lift - pull) * u;
      // The light pieces coast slightly past their seats. No idle loop.
      if (i === 2 || i === 7 || i === 8)
        move.y += 0.0028 * sin(PI * ease(t, 0.74, end));
      translations.push(...move.toArray());
      rotations.push(...q.toArray());
    }
    const channels = [
      ["translation", "VEC3", translations],
      ["rotation", "VEC4", rotations],
      ["scale", "VEC3", scales],
    ];
    if (releasePieces(node, parts[i]))
      channels.push([
        "weights",
        "SCALAR",
        frames.map((sec) => ease(sec / frames.at(-1), begin + 0.089, end)),
      ]);
    for (const [path, type, values] of channels) {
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
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const mobileIO = new NodeIO()
    .registerExtensions([KHRMeshQuantization, EXTMeshoptCompression])
    .registerDependencies({
      "meshopt.encoder": MeshoptEncoder,
      "meshopt.decoder": MeshoptDecoder,
    });
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const mobile = await mobileIO.writeBinary(doc);
  const reopened = await mobileIO.readBinary(mobile);
  if (reopened.getRoot().listMeshes().length !== 14)
    throw Error("Mobile decode failed");
  await fs.writeFile(join(out, "west-coast-mobile.glb"), mobile);
  console.log("Mobile bytes", mobile.length);
  if (process.argv.includes("--apple")) {
    const { makeCharts } = await import("./quicklook.mjs");
    await makeCharts(parts.slice(0, 12), out);
  }
}
