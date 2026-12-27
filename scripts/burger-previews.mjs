import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";

// Approximate profiles in source pixels, top to bottom. Mirror the front projection around the rear.
const profiles = [
  [
    "smash-west-coast.png",
    545,
    [
      [382, 0],
      [390, 106],
      [414, 200],
      [462, 259],
      [525, 294],
      [565, 301],
      [581, 310],
      [597, 280],
      [613, 315],
      [647, 357],
      [662, 324],
      [688, 370],
      [707, 384],
      [731, 340],
      [755, 308],
      [791, 289],
      [820, 220],
      [831, 122],
      [835, 0],
    ],
  ],
  [
    "Big-smash.webp",
    555,
    [
      [275, 0],
      [284, 93],
      [311, 183],
      [357, 235],
      [409, 262],
      [451, 271],
      [483, 261],
      [517, 300],
      [552, 334],
      [575, 312],
      [610, 348],
      [632, 308],
      [664, 337],
      [691, 305],
      [726, 277],
      [761, 270],
      [810, 248],
      [838, 192],
      [851, 98],
      [854, 0],
    ],
  ],
  [
    "West-coast.webp",
    540,
    [
      [242, 0],
      [255, 110],
      [282, 192],
      [331, 253],
      [392, 291],
      [454, 314],
      [491, 311],
      [514, 290],
      [548, 302],
      [586, 309],
      [605, 326],
      [625, 307],
      [664, 301],
      [686, 322],
      [708, 297],
      [742, 316],
      [792, 298],
      [821, 258],
      [842, 171],
      [851, 0],
    ],
  ],
];
for (const [file, cx, rings] of profiles) {
  const doc = new Document(),
    buffer = doc.createBuffer();
  const tex = doc
    .createTexture()
    .setImage(
      await sharp("apps/web/public/media/" + file)
        .jpeg({ quality: 92 })
        .toBuffer(),
    )
    .setMimeType("image/jpeg");
  const mat = doc
    .createMaterial()
    .setBaseColorTexture(tex)
    .setMetallicFactor(0)
    .setRoughnessFactor(0.83)
    .setDoubleSided(true);
  const pos = [],
    uv = [],
    idx = [],
    scale = 0.12 / (2 * Math.max(...rings.map((r) => r[1])));
  for (let j = 0; j < rings.length; j++) {
    const [y, r] = rings[j];
    for (let i = 0; i < 128; i++) {
      const a = (i * Math.PI) / 64,
        s = Math.sin(a),
        noise = Math.sin(9 * a + j) * 0.009 + Math.cos(17 * a - j) * 0.006;
      const radius = r * (1 + noise);
      pos.push(
        radius * s * scale,
        (rings.at(-1)[0] - y + noise * r) * scale,
        radius * Math.cos(a) * scale,
      );
      uv.push((cx + s * r * 0.985) / 1080, y / 1080);
      if (j) {
        const k = j * 128 + i,
          l = j * 128 + ((i + 1) % 128);
        idx.push(k - 128, k, l, l, l - 128, k - 128);
      }
    }
  }
  const attr = (type, array) =>
    doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
  const prim = doc
    .createPrimitive()
    .setMaterial(mat)
    .setIndices(attr("SCALAR", new Uint16Array(idx)))
    .setAttribute("POSITION", attr("VEC3", new Float32Array(pos)))
    .setAttribute("TEXCOORD_0", attr("VEC2", new Float32Array(uv)));
  doc
    .createScene()
    .addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)));
  await new NodeIO().write(
    "apps/web/public/models/" + file.split(".")[0] + ".glb",
    doc,
  );
}
