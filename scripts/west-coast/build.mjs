// West Coast | metric construction in millimetres. +Y up, +Z facing the guest.
import { BufferGeometry, Float32BufferAttribute } from "three";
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
          (0.48 * n(xx * 0.81 + x, yy * 0.91, z + zz * 0.62) +
            0.15 * sin(8 * xx + yy));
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
const heel = part("01 · Pain noir", [47, 46, 46], 0.73);
const sauce = part("02 · Sauce West Coast", [206, 103, 34], 0.36);
const greens = part("03 · Iceberg", [192, 202, 122], 0.55);
const beef = part("04 · Steak Angus", [97, 57, 38], 0.76);
const lower = part("05 · Cheddar fondu", [200, 130, 13], 0.44);
const upper = part("06 · Cheddar supérieur", [212, 151, 15], 0.4);
const jam = part("07 · Oignons confits", [140, 65, 21], 0.36);
const pickles = part("08 · Cornichons", [151, 137, 28], 0.36);
const crisp = part("09 · Oignons frits", [187, 105, 41], 0.62);
const spread = part("10 · Sauce sous le pain", [209, 107, 48], 0.42);
const crown = part("11 · Brioche", [183, 108, 38], 0.52);
const seeds = part("12 · Pavot", [52, 46, 43], 0.53);
const topRows = [
  [0, 55],
  [26, 54.8],
  [45, 54],
  [51, 54.4],
  [54, 57.5],
  [54.8, 62],
  [54.2, 68],
  [52, 74],
  [48, 79],
  [41, 84],
  [31, 87.6],
  [20, 89.3],
  [10, 90],
  [0, 90.2],
];
function dome(a, r, h, u, v) {
  let q = r / 55,
    x = r * sin(a),
    z = r * cos(a),
    f = (h - 55) / 35;
  let wrinkle =
    n(x * 0.12, z * 0.12, h * 0.1) * 0.76 +
    n(x * 0.32, z * 0.32, h * 0.3) * 0.53 +
    0.18 * sin(2 * x + z * 0.55) * n(x * 0.06, z * 0.06) +
    0.38 * gauss(h - 65, 8) * sin(a * 59 + h * 0.33) * n(x * 0.08, z * 0.08);
  let d =
    q *
    (1.35 * sin(3 * a + 0.3) + 0.8 * cos(7 * a) + 0.5 * sin(9 * a) + wrinkle);
  let dy =
    0.031 * x -
    0.024 * z +
    (0.5 + q * 0.5) * (1.95 * n(x * 0.044, z * 0.044) + wrinkle) +
    q * (1 - f) * sin(5 * a + 0.1) * 0.9;
  dy -= 2.7 * gauss(z + 4, 3.8) * gauss(x + 3, 23) * clamp(f);
  const edge = clamp((h - 54 + wrinkle * 6 + sin(a * 16) * 1.2) / 9);
  let base = [233, 190, 122].map((c, k) =>
    mix(c, crown.color[k], smooth(edge)),
  );
  return [
    4 + (r + d) * sin(a),
    h + dy,
    -1 + (r + d) * cos(a) * 0.975,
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
      -3 + (r + d) * sin(a),
      max(
        0,
        y +
          clamp(y / 8) *
            ((0.8 * sin(a * 3) * r) / 54 + 0.55 * n(x * 0.14, z * 0.14)),
      ),
      z + d * cos(a),
      0.5 + ((r + y * 1.45) * sin(a)) / 183,
      0.5 + ((r + y * 1.45) * cos(a)) / 183,
    ];
  },
);
lathe(
  beef,
  [
    [0, 25],
    [27, 25],
    [40, 24],
    [46, 25],
    [47.4, 28],
    [47.7, 33],
    [46.9, 38],
    [45, 41],
    [36, 42],
    [0, 42],
  ],
  176,
  36,
  (a, r, y, u, v) => {
    const x = r * sin(a),
      z = r * cos(a),
      d =
        ((0.94 * n(x * 0.34, y * 0.34, z * 0.34) +
          0.65 * n(x * 0.73, z * 0.73, y * 0.73) +
          1.4 * n(x * 0.13, z * 0.13) +
          sin(5 * a)) *
          r) /
        48;
    return [
      (r + d) * sin(a),
      y + n(x * 0.13, z * 0.13) * 1.2 + d * 0.25,
      (r + d) * cos(a),
      u,
      v,
      1 + 0.22 * d,
    ];
  },
);

function cheese(p, rot, level) {
  // Each slice rolls over the rim of the steak and falls into soft rounded corners.
  const top = p === upper;
  const profileRows = [
    [0, -2],
    [0.55, -2],
    [0.86, -2],
    [0.97, -1.7],
    [1, -0.9],
    [0.982, -0.23],
    [0.93, 0],
    [0.82, 0],
    [0.55, 0],
    [0, 0],
  ];
  lathe(p, profileRows, 144, 31, (a, t, dy, u, v) => {
    const A = a - rot;
    const corner =
      (1 / pow(abs(cos(A)) ** 10 + abs(sin(A)) ** 10, 0.1) - 1) / 0.32;
    const local = top
      ? bump(a, 0.19, 0.16) * 3 +
        bump(a, -0.52, 0.11) * 5 +
        3 * bump(a, 1.7, 0.26)
      : 6 * bump(a, 0.08, 0.08) +
        5 * bump(a, -0.48, 0.12) +
        4 * bump(a, 3, 0.14);
    const drop =
      (top ? 4.4 : 5.6) +
      (8 + 3 * sin(5 * a)) * corner +
      local +
      2.3 * sin(a * 7) +
      1.4 * sin(a * 12) +
      1.55 * n(27 * cos(a), 27 * sin(a));
    const R =
      50.55 +
      corner * 1.5 +
      (top ? 1.66 : 0) +
      0.65 * sin(a * 9) +
      0.8 * n(13 * sin(a), 13 * cos(a));
    const turn = clamp((t - 0.68) / 0.32);
    const rad =
      R * (t + 0.083 * sin(turn * PI)) +
      0.23 * dy * turn +
      turn * 0.87 * sin(8 * a + 3 * turn);
    const y =
      level +
      dy +
      0.42 * n(sin(a) * t * 21, cos(a) * t * 21) +
      1.04 * n(sin(a) * t * 5, cos(a) * t * 5) -
      drop * turn ** 2.08;
    return [rad * sin(a), y, rad * cos(a), u, v, 0.96 + 0.03 * sin(a * 14)];
  });
}
cheese(lower, -0.27, 44.3);
cheese(upper, -0.74, 46.6);
function sauceLayer(p, y, r) {
  lathe(
    p,
    [
      [0, -2],
      [0.8, -2],
      [0.98, -1.5],
      [1, 0],
      [0.96, 1.3],
      [0.6, 1.7],
      [0, 1.7],
    ],
    112,
    14,
    (a, t, dy, u, v) => {
      let R = t * (r + 2 * cos(5 * a) + 2 * n(9 * sin(a), 9 * cos(a)));
      return [
        (p === sauce ? -3 : 3) + R * sin(a),
        y +
          dy +
          t * n(4 * sin(a), 4 * cos(a)) * 0.84 -
          (p === sauce ? 1.2 * t ** 5 * (1 + sin(a * 14)) : 0),
        R * cos(a),
        u,
        v,
      ];
    },
  );
}
sauceLayer(sauce, 22.15, 51.9);
sauceLayer(spread, 54.9, 46);
// Compressed onion filling, beneath the individual glossy pieces.
lathe(
  jam,
  [
    [0, 45],
    [32, 45],
    [40, 46],
    [42, 49],
    [41, 52.4],
    [32, 54],
    [0, 54],
  ],
  84,
  13,
  (a, r, y, u, v) => {
    const d = (r / 42) * n(8 * sin(a), 8 * cos(a), y * 0.42) * 2;
    return [(r + d) * sin(a), y + d * 0.31, (r + d) * cos(a), u, v, 0.82];
  },
);
for (let i = 0; i < 38; i++) {
  let x = rnd(-29, 30),
    z = rnd(-18, 34);
  oval(
    jam,
    x,
    48 + rnd(-1, 2),
    z,
    rnd(6, 15),
    rnd(2, 4),
    rnd(3, 7),
    rnd(0, 5),
    rnd(-0.2, 0.2),
    rnd(0.75, 1.2),
  );
}
for (const [x, y, z, r, tilt] of [
  [-27, 47.5, 37, 15.2, 0.31],
  [22, 50, -23, 16, 0.05],
  [-26, 50, -17, 16, -0.1],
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
      h += sin(xx * 1.22) * 0.39;
      return [
        x + xx,
        y + h * cos(tilt) - zz * sin(tilt),
        z + zz * cos(tilt) + h * sin(tilt),
        0.5 + xx / 34,
        clamp(0.5 + zz / 34 + h * 0.017),
        t > 0.9 ? [124, 104, 17] : [191, 165, 33],
      ];
    },
  );
}
for (let i = 0; i < 24; i++) {
  let a = rnd(-0.19, 1.25),
    r = rnd(36, 48);
  oval(
    jam,
    r * sin(a),
    47 + rnd(-2, 3),
    r * cos(a),
    rnd(4, 11),
    rnd(1.3, 3.8),
    rnd(2, 5),
    a,
    rnd(-0.35, 0.35),
    rnd(0.64, 1.1),
    10,
    5,
  );
}
for (let i = 0; i < 196; i++) {
  const a = rnd(0, tau),
    r = rnd(34, 51);
  oval(
    crisp,
    3 + sin(a) * r,
    53.35 + rnd(-1.2, 1.65),
    cos(a) * r,
    rnd(2, 6.1),
    rnd(1.5, 3.2),
    rnd(1.6, 4.2),
    rnd(0, tau),
    rnd(-1, 1),
    rnd(0.65, 1.28),
    7,
    4,
  );
}
function leaf(a, w, r, drop, h, twist) {
  const shade = rand(),
    c = [182 + 38 * shade, 207 + 21 * shade, 132 + 61 * shade];
  const f = rnd(0, tau);
  grid(
    greens,
    10,
    9,
    (u, v) => {
      u = 1 - u;
      const x = (u - 0.5) * w + 2.35 * sin(v * 4 + f);
      const d =
        37 + (r - 37) * v + 1.1 * sin(5 * u + f) + 0.6 * n(u * 12, v * 10, f);
      const dist = drop > 7 ? d + 2.55 * sin(v * PI * 0.8) : d;
      const fold = smooth(clamp((dist - 50) / 6));
      const y =
        h +
        1.73 * sin(6 * u + f + v * 2) +
        1.1 * sin(6 * v + f) +
        twist * x * v -
        drop * fold * v ** 2.3 +
        0.64 * n(12 * u, 7 * v, f);
      return [
        -2 + sin(a) * dist + x * cos(a),
        y,
        cos(a) * dist - x * sin(a),
        u,
        v,
        tint(c, 0.81 + 0.16 * n(4 * u, v, f)),
      ];
    },
    false,
  );
}
for (let i = 0; i < 43; i++)
  leaf(
    (i * tau) / 43,
    rnd(13, 23),
    rnd(48, 56),
    rnd(0, 6),
    rnd(22, 27),
    rnd(-0.28, 0.28),
  );
for (const [a, w, r, drop] of [
  [-1.42, 19, 69, -4],
  [-0.79, 11, 57, 13],
  [-0.24, 13, 56, 7],
  [0.02, 14, 56, 13],
  [0.19, 20, 57, 11],
  [0.81, 16, 60, 17],
  [1.5, 15, 57, 4],
  [2.94, 14, 61, 10],
  [-2.2, 16, 63, 5],
])
  leaf(a, w, r, drop, 25, 0.33);

// Individual poppy seeds, scattered towards the left side of the crown.
for (let i = 0; i < 2260; i++) {
  let a = rnd(0, tau),
    r = 54.1 * sqrt(rand());
  if (rand() > clamp(1.05 - 0.006 * r - 0.007 * r * sin(a))) continue;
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
    rnd(0.36, 0.6),
    0.42,
    rnd(0.36, 0.56),
    rnd(0, tau),
    0,
    rnd(0.63, 1.65),
    5,
    3,
  );
}
// Drops and glaze follow the local rim, with the longer streak on the right.
function drip(p, a, path, width, k = 1) {
  lathe(p, path, 12, 16, (t, w, y, u, v) => {
    const r = profile(path, v)[2],
      x = w * width * sin(t) + sin(v * 4) * 1.5,
      z = r + w * width * 0.56 * cos(t);
    return [
      (p === sauce ? -3 : 0) + x * cos(a) + z * sin(a),
      y,
      z * cos(a) - x * sin(a),
      u,
      v,
      k,
    ];
  });
}
for (const [a, w, d] of [
  [-0.43, 6, 4],
  [1.83, 6, 4],
  [3.6, 4, 4],
]) {
  drip(
    sauce,
    a,
    [
      [0, 21 - d, 53.8],
      [0.45, 22 - d, 53.6],
      [0.51, 22 - d * 0.6, 53.5],
      [1, 22.6, 52.3],
      [1.38, 23.5, 49],
      [0, 23, 45],
    ],
    w,
  );
}
drip(
  upper,
  0.13,
  [
    [0, 19, 55],
    [0.13, 20, 55],
    [0.11, 23, 54.4],
    [0.29, 27, 53],
    [1, 32, 49],
    [0, 37, 44],
  ],
  3,
);
drip(
  upper,
  -0.37,
  [
    [0, 27, 50.4],
    [0.66, 28, 51],
    [0.85, 34, 50.1],
    [1.02, 39, 49.2],
    [0, 43, 47],
  ],
  4,
);
for (const [a, w, d] of [
  [0.27, 10, 6],
  [0.42, 8, 11],
  [0.61, 6, 4],
]) {
  drip(
    jam,
    a,
    [
      [0, 43 - d, 52.6],
      [0.36, 44 - d, 52.6],
      [0.59, 45 - d * 0.55, 51.65],
      [0.99, 46, 48],
      [1.2, 48, 42],
      [0, 49, 39],
    ],
    w,
    1.08,
  );
}
// Small leaf curls under the visible edge of the patty.
for (let i = 0; i < 15; i++)
  leaf(
    (i * tau) / 15 + 0.04,
    rnd(12, 21),
    rnd(50, 56),
    rnd(1, 4),
    rnd(24, 27),
    rnd(-0.14, 0.28),
  );
if (!draft) {
  // Arc lengths in millimetres. UV textures sourced solely from the kitchen and assembled photos.
  const raw = async (i) =>
    sharp(join(photos, "photo_" + i + "_2026-12-30_04-34-45.jpg"))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
  const source = {};
  for (const i of [1, 7, 8, 10, 13, 16, 22]) source[i] = await raw(i);
  function sample(i, x, y) {
    const { data, info } = source[i];
    const k = (round(x) + round(y) * info.width) * 3;
    return [data[k], data[k + 1], data[k + 2]];
  }
  // Encode the local texture contrast relative to a vertex colour base.
  async function material(p, W, H, pixel, bump = 0) {
    const exposure =
      p === greens ? 0.9 : p === crown ? 0.84 : p === upper ? 0.94 : 0.72;
    const rgb = Buffer.alloc(3 * W * H),
      relief = new Float32Array(W * H);
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const a = j * W + i,
          [r, g, b, h] = pixel(i / W, j / H, i, j);
        for (let k = 0; k < 3; k++)
          rgb[3 * a + k] = round(clamp([r, g, b][k] * exposure, 0, 255));
        relief[a] = h || 0;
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
    p.mat.setBaseColorTexture(await tex(rgb, " · pigment", 89));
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
        12 * toasted +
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
      ];
    },
    0.29,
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
  await material(
    beef,
    1024,
    128,
    (u, v, x, y) => {
      let a = tau * u,
        X = cos(a) * 57,
        Z = sin(a) * 57,
        Y = v * 56;
      let t = n(X * 0.6, Y * 0.63, Z * 0.6),
        b = n(X * 1.1, Y * 1.14, Z * 1.1),
        ch = abs(t) + 0.4 * b;
      let crust = sample(
        22,
        158 + mirror(u * 18) * 28,
        728 + mirror(v * 3) * 14,
      );
      let d =
        clamp((crust[0] - 75) * 1.3, -80, 80) +
        85 * t +
        57 * b +
        rnd(-24, 24) -
        65 * gauss(ch, 0.14);
      return [
        250 + d,
        244 + 1.19 * d,
        237 + 1.4 * d,
        t * 0.7 + 0.41 * b + 0.004 * d + rand() * 0.42,
      ];
    },
    0.43,
  );
  await material(
    greens,
    256,
    256,
    (u, v, x, y) => {
      const [r, g, b] = sample(10, 323 + 99 * u, 749 + 111 * v);
      const vein = gauss(
        sin(u * 14 + v * 0.48 + n(x * 0.04, y * 0.035) * 0.24),
        0.15,
      );
      return [
        r * 1.49 + 12 * vein,
        g * 1.29 + 9 * vein,
        b * 1.98 + 41 + 14 * vein,
        0.01 * g + 0.32 * vein + rand() * 0.19,
      ];
    },
    0.34,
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
    [crisp, 8, 237, 390, 77, 64, 178],
    [sauce, 10, 225, 373, 171, 105, 182],
  ]) {
    await material(
      p,
      128,
      128,
      (u, v) => {
        const [r, g, b] = sample(id, x0 + mirror(u * 2) * w, y0 + v * h);
        let d = (r - L) * 1.26;
        return [
          250 + d,
          245 + d * 1.5,
          238 + d * 1.6,
          0.01 * d + rand() * 0.22,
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
      return grey(256 + f * 18, f + 0.35 * rand());
    },
    0.25,
  );
  lower.mat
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
for (const p of parts) {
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
    prim.setAttribute("TANGENT", attr("VEC4", tan));
  }
  root.addChild(
    doc.createNode(p.name).setMesh(doc.createMesh(p.name).addPrimitive(prim)),
  );
}
const file = draft ? "assembled-draft.glb" : "west-coast-burger.glb";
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
