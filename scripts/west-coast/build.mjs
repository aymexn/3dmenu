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
const heel = part("01 · Pain noir", [38, 37, 39], 0.57);
const sauce = part("02 · Sauce West Coast", [221, 110, 30], 0.31);
const greens = part("03 · Iceberg", [192, 202, 122], 0.55);
const beef = part("04 · Steak Angus", [100, 54, 37], 0.38);
const lower = part("05 · Cheddar fondu", [200, 130, 13], 0.44);
const upper = part("06 · Cheddar supérieur", [222, 155, 15], 0.32);
const jam = part("07 · Oignons caramélisés", [79, 33, 12], 0.3);
const pickles = part("08 · Cornichons", [151, 137, 28], 0.36);
const crisp = part("09 · Oignons frits", [212, 115, 36], 0.52);
const spread = part("10 · Sauce sous le pain", [209, 107, 48], 0.42);
const crown = part("11 · Brioche", [179, 84, 19], 0.321);
const seeds = part("12 · Pavot", [52, 46, 43], 0.53);
const topRows = [
  [0, 59],
  [25, 59],
  [45, 58.4],
  [51, 57.8],
  [54, 59],
  [54.5, 64],
  [53, 72],
  [49.5, 80],
  [44.5, 86.5],
  [37, 92],
  [28, 95.8],
  [19, 98.1],
  [9, 99.5],
  [0, 99.8],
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
    0.017 * x -
    0.024 * z +
    (0.5 + q * 0.5) * (1.14 * n(x * 0.044, z * 0.044) + wrinkle * 0.51) +
    q * (1 - f) * sin(5 * a + 0.1) * 0.9;
  dy -= 1.32 * gauss(z + 4, 3.8) * gauss(x + 3, 23) * clamp(f);
  const edge = clamp((h - 58.2 + wrinkle * 2.4 + sin(a * 16) * 0.55) / 9);
  let base = [233, 190, 122].map((c, k) =>
    mix(c, crown.color[k], smooth(edge)),
  );
  return [
    -1 + (r + d) * sin(a),
    h + dy + 0.62 * cos(2 * a) * q,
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
      -1 + (r + d) * sin(a),
      max(
        0,
        y * 0.725 +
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
    [18, 25],
    [32, 25],
    [40, 24],
    [46, 25],
    [47.4, 28],
    [47.7, 33],
    [46.8, 38],
    [45, 41],
    [40, 42],
    [34, 42.2],
    [24, 42.1],
    [12, 42.2],
    [0, 42],
  ],
  208,
  53,
  (a, r, y, u, v) => {
    const x = r * sin(a),
      z = r * cos(a),
      d =
        ((1.24 * n(x * 0.34, y * 0.34, z * 0.34) +
          1.04 * n(x * 0.73, z * 0.73, y * 0.73) +
          1.4 * n(x * 0.13, z * 0.13) +
          sin(5 * a)) *
          r) /
        48;
    return [
      (r * 1.065 + d * 0.86) * sin(a),
      23.3 +
        (y - 25) * 0.94 +
        n(x * 0.13, z * 0.13) * 0.75 +
        d * 0.35 +
        n(0.53 * x, 0.53 * z) * 0.6,
      (r * 1.065 + d * 0.86) * cos(a),
      0.5 + (sin(a) * (r * 0.86 + (42 - y) * r * 0.021)) / 120,
      0.5 + (cos(a) * (r * 0.86 + (42 - y) * r * 0.021)) / 120,
      1 +
        0.19 * d +
        0.33 * n(0.45 * x, 0.45 * z, y * 0.65) -
        0.24 * gauss(y - 37, 2.4),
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
    // The two visible corners fold down on either side of the front beef band.
    const corners =
      bump(a, top ? 0.64 : 0.7, 0.163) * 11 +
      bump(a, top ? -1.02 : -0.98, 0.17) * 10 +
      bump(a, -1.45, 0.11) * 5;
    const drop =
      1.45 +
      corners +
      smooth(clamp(-cos(a) * 2 + 0.42)) *
        (corner * 8 + 1.1 * sin(8 * a) + 2.1) +
      0.67 * sin(8 * a) +
      0.43 * n(27 * cos(a), 27 * sin(a));
    const R =
      50.55 +
      corner * 1.3 +
      (top ? 1.05 : 0) +
      0.6 * sin(a * 8) +
      0.39 * n(13 * sin(a), 13 * cos(a)) +
      corners * 0.25;
    const turn = clamp((t - 0.68) / 0.32);
    const rad =
      R * (t + 0.083 * sin(turn * PI)) +
      0.23 * dy * turn +
      turn * 0.87 * sin(8 * a + 3 * turn);
    const y =
      level +
      dy +
      0.24 * n(sin(a) * t * 21, cos(a) * t * 21) +
      0.59 * n(sin(a) * t * 5, cos(a) * t * 5) -
      drop * turn ** 2.08;
    return [
      rad * sin(a),
      y,
      rad * cos(a),
      0.5 + 0.49 * t * sin(a),
      0.5 + 0.49 * t * cos(a),
      0.96 + 0.03 * sin(a * 14),
    ];
  });
}
cheese(lower, -0.09, 40.55);
cheese(upper, -0.19, 42.12);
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
    128,
    24,
    (a, t, dy, u, v) => {
      const spill =
        1.3 * bump(a, -0.42, 0.19) +
        1.2 * bump(a, 0.4, 0.4) +
        0.94 * bump(a, 1.14, 0.21) +
        bump(a, 2.4, 0.15) +
        0.85 * bump(a, -1.69, 0.2);
      const rim =
        1.7 * n(10 * sin(a), 10 * cos(a)) +
        0.7 * n(32 * sin(a), 32 * cos(a)) +
        0.6 * sin(8 * a);
      const R =
        t * (r + rim + (p === sauce ? 2.45 * spill + 1.6 * cos(a) - 3 : 0));
      return [
        (p === sauce ? -1 : 0) + R * sin(a),
        y +
          dy *
            (p === sauce
              ? 1.54 + t ** 4 * (spill * 0.47 + 0.19 * sin(9 * a))
              : 1) +
          t * n(4 * sin(a), 4 * cos(a)) * 0.84 -
          (p === sauce
            ? t ** 6 *
              (2.2 +
                1.7 * spill +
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
sauceLayer(sauce, 17.75, 54.45);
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
      size * 0.81 * n(t * 11, 2*cos(u*tau), r + 2*sin(u*tau));
    const h =
      y +
      1.98 * sin(t * 3 + phase) +
      0.6 * n(t * 6, r) +
      sin(tau * u + t * 0.66) * size * w * 0.58 +
      t * k +
      0.43 * size * n(2*cos(u*tau), t * 12, phase+2*sin(u*tau)) - 1.18*(1-size);
    return [
      sin(theta) * d,
      h,
      cos(theta) * d,
      u,
      v,
      1 + 0.35 * fold + 0.32 * n(t * 9, y, 2*cos(u*tau)),
    ];
  });
}
for (let i = 0; i < 38; i++)
  onion(
    rnd(0, tau),
    rnd(13, 42),
    rnd(43.6, 46),
    rnd(8, 19),
    rnd(2, 4),
    rnd(-3, 4),
    rnd(-1.6, 1.6),
  );
for (let i = 0; i < 18; i++)
  onion(
    (i * tau) / 18,
    rnd(44, 48),
    rnd(43.7, 45.6),
    rnd(10, 21),
    rnd(2.4, 4),
    rnd(0, 4),
    rnd(-1.9, 1.9),
  );
onion(0.05, 49, 45.4, 18, 3.65, 2.25, 3.2);
onion(-0.79, 47, 44, 21, 3.1, 3, -1.2);
for (const [x, y, z, r, tilt] of [
  [-21, 48.6, 31.8, 14.7, 0.09],
  [28, 48.3, 23, 15.5, 0.08],
  [-13, 48, -27, 16, -0.1],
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
        t > 0.9 ? [103, 90, 12] : [164, 151, 26],
      ];
    },
  );
}
for (let i = 0; i < 755; i++) {
  const a = rnd(0, tau),
    r = i < 228 ? rnd(6, 44) : rnd(42, 52.15);
  oval(
    crisp,
    sin(a) * r,
    54.6 + rnd(-2.15, 2.45),
    cos(a) * r,
    rnd(1.7, 5.3),
    rnd(1.15, 2.7),
    rnd(1.35, 3.6),
    rnd(0, tau),
    rnd(-1.6, 1.6),
    rnd(0.54, 1.32),
    7,
    4,
  );
}
// A broken, compressed bed of fine fried onion retains the larger crisp pieces.
lathe(
  crisp,
  [
    [0, 52.7],
    [15, 52.5],
    [32, 52],
    [46, 52.1],
    [50, 52.8],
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
    const R = r + (crunch * r) / 54;
    return [
      R * sin(a),
      y + crunch * 0.8,
      R * cos(a),
      0.5 + x / 108,
      0.5 + z / 108,
      0.76 + crunch * 0.21,
    ];
  },
);
// Folded, scalloped iceberg. The centre is filled too, for the open view.
function leaf(a, w, r, drop, h, twist, inner = 22) {
  const f = rnd(0, tau),
    shade = rand();
  grid(
    greens,
    17,
    11,
    (u, v) => {
      u = 1 - u;
      const q = sin(u * 14 + f + v * 1.9) + 0.32 * sin(u * 32 + v + f);
      const roll = sin(PI * v);
      const x = (u - 0.5) * w * (0.76 + 0.24 * v) + 1.86 * sin(v * 4 + f);
      const d =
        inner + (r - inner) * v + (1.6 * q + 0.91 * n(16 * u, 8 * v, f)) * v;
      const edge = smooth(clamp((d - 48) / 9));
      const y =
        h +
        (0.68 + edge * 1.85) * q +
        1.05 * roll +
        twist * x * v -
        drop * edge * v ** 2 +
        0.46 * n(u * 15, v * 11, f);
      const colour = [97 + 42 * shade, 149 + 32 * shade, 22 + 47 * shade].map(
        (c, k) => mix([209, 220, 154][k], c, smooth(clamp((d - 23) / 33))),
      );
      return [
        sin(a) * d + x * cos(a),
        y,
        cos(a) * d - x * sin(a),
        u,
        v,
        tint(colour, 1 + 0.11 * q + 0.08 * n(u * 6, v * 2, f)),
      ];
    },
    false,
  );
  // Rounded leaf edge with a 0.32 mm return.
  const first = greens.pos.length / 3 - 216;
  grid(
    greens,
    17,
    2,
    (u, v, i) => {
      const j = first + 198 + i;
      return [
        greens.pos[j * 3],
        greens.pos[j * 3 + 1] - 0.32 * v,
        greens.pos[j * 3 + 2],
        1 - u,
        1 - v * 0.035,
        greens.rgb.slice(3 * j, 3 * j + 3),
      ];
    },
    false,
  );
}
for (let i = 0; i < 22; i++)
  leaf(
    (i * tau) / 22,
    rnd(19, 35),
    rnd(49, 53),
    rnd(0.1, 2),
    rnd(21.3, 23.1),
    rnd(-0.11, 0.11),
    rnd(7, 29),
  );
for (let i = 0; i < 10; i++)
  leaf((i * tau) / 10, rnd(24, 33), 34, 1, 21, 0.09, -6);
for (const [a, w, r, drop] of [
  [-0.85, 29, 55, 1],
  [-0.46, 21, 55, 2],
  [-0.1, 24, 59, 6.6],
  [0.26, 23, 56, 1],
  [0.98, 32, 57, 1],
  [1.45, 22, 57, 0],
  [2.5, 20, 56, 4],
  [-2.2, 22, 58, 4],
])
  leaf(a, w, r, drop, 21, 0.13);
// Individual poppy seeds, scattered towards the left side of the crown.
for (let i = 0; i < 970; i++) {
  let a = rnd(0, tau),
    r = 54.1 * sqrt(rand());
  if (rand() > clamp(1.16 - 0.009 * r - 0.19 * cos(a))) continue;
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
      ];
    },
    0.097,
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
    512,
    512,
    (u, v, x, y) => {
      const X = 145 * u,
        Z = 145 * v,
        Y = 5;
      const t = n(X * 0.61, Y, Z * 0.61),
        b = n(X * 1.52, Z * 1.52),
        ch = abs(t) + 0.4 * b;
      const crust = sample(
        "product",
        365 + mirror(u * 3.1) * 275,
        632 + mirror(v * 10) * 55,
      );
      let d =
        clamp((crust[0] - 105) * 1.45, -80, 80) +
        54 * t +
        38 * b +
        rnd(-24, 24) -
        65 * gauss(ch, 0.14);
      return [
        250 + d,
        244 + 1.19 * d,
        237 + 1.4 * d,
        t * 0.7 + 0.41 * b + 0.004 * d + rand() * 0.42,
      ];
    },
    0.55,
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
        r * 1.33 + 12 * vein,
        g * 1.29 + 9 * vein,
        b * 1.7 + 34 + 14 * vein,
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
      return grey(256 + f * 18, f + 0.35 * rand());
    },
    0.25,
  );
  spread.mat
    .setBaseColorTexture(sauce.mat.getBaseColorTexture())
    .setNormalTexture(sauce.mat.getNormalTexture());
  for (let i = 0; i < spread.rgb.length; i++) spread.rgb[i] /= 0.94;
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
function addMesh(p) {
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
  const lifts = [
    0, 22, 44, 65, 93, 111, 132, 153, 172, 196, 196, 196, 196, 196,
  ];
  const clip = doc.createAnimation("Voir les ingrédients");
  const input = attr("SCALAR", Float32Array.of(0, 1));
  for (const [i, node] of root.listChildren().entries()) {
    const lift = lifts[i] / 1000;
    node.setExtras({ lift, layer: i + 1 });
    if (!lift) continue;
    const [x, y, z] = node.getTranslation();
    const samp = doc
      .createAnimationSampler()
      .setInput(input)
      .setOutput(attr("VEC3", Float32Array.of(x, y, z, x, y + lift, z)));
    clip
      .addSampler(samp)
      .addChannel(
        doc
          .createAnimationChannel()
          .setSampler(samp)
          .setTargetNode(node)
          .setTargetPath("translation"),
      );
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
