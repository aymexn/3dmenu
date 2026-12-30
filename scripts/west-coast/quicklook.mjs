// Bake vertex colour × photographic pigment into per-layer UV islands for Apple Quick Look.
// The same regular surface grids that generate the GLBs supply an unambiguous UV chart.
import sharp from "sharp";
import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
const clamp = (x) => Math.min(1, Math.max(0, x));
export async function makeCharts(food, out) {
  const dir = join(out, "apple-source");
  await mkdir(dir, { recursive: true });
  const shapes = [];
  for (const [index, p] of food.entries()) {
    const source = p.mat.getBaseColorTexture();
    const raw = source
      ? await sharp(source.getImage())
          .raw()
          .toBuffer({ resolveWithObject: true })
      : null;
    const [W, H] = [
      [1024, 512],
      [512, 256],
      [1024, 1024],
      [1536, 512],
      [512, 256],
      [512, 256],
      [1024, 1024],
      [512, 512],
      [1024, 1024],
      [512, 256],
      [1536, 768],
      [512, 512],
    ][index];
    const cols = Math.ceil(Math.sqrt(p.patches.length)),
      rows = Math.ceil(p.patches.length / cols);
    const tw = Math.floor(W / cols),
      th = Math.floor(H / rows);
    const pixels = Buffer.alloc(3 * W * H),
      st = new Array(p.uv.length);
    for (const [j, { first, N, M }] of p.patches.entries()) {
      const ox = (j % cols) * tw,
        oy = Math.floor(j / cols) * th;
      for (let b = 0; b <= M; b++)
        for (let a = 0; a <= N; a++) {
          const k = first + b * (N + 1) + a;
          st[2 * k] = (ox + 2.5 + (a * (tw - 5)) / N) / W;
          st[2 * k + 1] = 1 - (oy + 2.5 + (b * (th - 5)) / M) / H;
        }
      for (let y = 0; y < th; y++)
        for (let x = 0; x < tw; x++) {
          const U = N * clamp((x - 2) / (tw - 5)),
            V = M * clamp((y - 2) / (th - 5));
          const a = Math.min(Math.floor(U), N - 1),
            b = Math.min(Math.floor(V), M - 1);
          const u = U - a,
            v = V - b,
            k = first + b * (N + 1) + a;
          function bil(arr, stride, ch) {
            const o = k * stride + ch,
              r = o + stride * (N + 1);
            return (
              (arr[o] * (1 - u) + arr[o + stride] * u) * (1 - v) +
              (arr[r] * (1 - u) + arr[r + stride] * u) * v
            );
          }
          const offset = raw
            ? 3 *
              (Math.round(clamp(bil(p.uv, 2, 0)) * (raw.info.width - 1)) +
                raw.info.width *
                  Math.round(clamp(bil(p.uv, 2, 1)) * (raw.info.height - 1)))
            : 0;
          for (let i = 0; i < 3; i++)
            pixels[3 * ((oy + y) * W + ox + x) + i] = Math.round(
              (raw ? raw.data[offset + i] : 255) *
                clamp(bil(p.rgb, 3, i) / 255),
            );
        }
    }
    await sharp(pixels, { raw: { width: W, height: H, channels: 3 } })
      .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
      .toFile(join(dir, "layer" + index + ".jpg"));
    shapes.push({
      name: p.name,
      points: p.pos.map((x) => Math.round(x * 1e4) * 1e-7),
      normals: p.norm,
      uv: st,
      indices: p.idx,
      rough: p.originalRough ?? p.mat.getRoughnessFactor(),
    });
  }
  await writeFile(join(dir, "geometry.json"), JSON.stringify(shapes));
}
