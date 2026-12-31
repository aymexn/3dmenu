// Source: https://bnwburger.com/la-carte/ . Keep the food photography intact.
// Optional first argument: folder of previously downloaded <slug>.png files.
import { readFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
const sources = JSON.parse(
  await readFile(new URL("./carte-sources.json", import.meta.url), "utf8"),
);
const out = "apps/web/public/media/carte";
await mkdir(join(out, "mini"), { recursive: true });
for (const [id, url] of Object.entries(sources)) {
  const local = process.argv[2];
  let input;
  if (local) input = await readFile(join(local, id + ".png"));
  else {
    const response = await fetch(url);
    if (!response.ok) throw Error(url + " " + response.status);
    input = Buffer.from(await response.arrayBuffer());
  }
  await Promise.all(
    [
      [out, 1080, 91],
      [join(out, "mini"), 360, 84],
    ].map(([folder, size, quality]) =>
      sharp(input)
        .resize({ width: size, withoutEnlargement: true })
        .webp({ quality })
        .toFile(join(folder, id + ".webp")),
    ),
  );
}
