import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { referencedImages } from "./image-assets.mjs";

const output = "public/optimized";
// Vercel restores .next/cache between builds, but starts with a fresh public directory.
const cache = ".next/cache/toki-images";
const manifestFile = "lib/image-manifest.json";
const sizes = [64, 128, 256, 384, 640, 960, 1280, 1920];
const recipe = "webp-q78-effort4-v1";
const [cachedFiles, publishedFiles, sources] = await Promise.all([
  listFiles(cache),
  listFiles(output),
  referencedImages(),
]);
const manifest = {};
const expected = new Set();
let created = 0;

// A small worker pool avoids exhausting memory on image-heavy deployments.
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < sources.length) {
    const src = sources[next++];
    const input = await readFile(`public${src}`);
    const metadata = await sharp(input).metadata();
    const maxWidth = Math.min(metadata.width, 1920);
    const widths = [...new Set([...sizes.filter((width) => width < maxWidth), maxWidth])];
    // Small logo variants matter; photographs never need tiny icon sizes.
    const variants = metadata.width <= 512 ? widths : widths.filter((width) => width >= 384);
    const id = createHash("sha256").update(input).update(recipe).digest("hex").slice(0, 16);
    manifest[src] = { id, widths: variants };
    for (const width of variants) {
      const filename = `${id}-${width}.webp`;
      if (expected.has(filename)) continue;
      expected.add(filename);
      const cachedFile = `${cache}/${filename}`;
      if (!cachedFiles.has(filename)) {
        await writeAtomically(cachedFile, (temporary) =>
          sharp(input).resize({ width, withoutEnlargement: true })
            .webp({ quality: 78, effort: 4 }).toFile(temporary),
        );
        created++;
      }
      if (!publishedFiles.has(filename)) {
        await writeAtomically(`${output}/${filename}`, (temporary) => copyFile(cachedFile, temporary));
      }
    }
  }
}));

// Source changes get a fresh hash; old generated versions must not accumulate.
await Promise.all([
  pruneVariants(cache, cachedFiles),
  pruneVariants(output, publishedFiles),
]);
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
const json = `${JSON.stringify(sorted)}\n`;
let previous;
try {
  previous = await readFile(manifestFile, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (previous !== json) {
  await writeAtomically(manifestFile, (temporary) => writeFile(temporary, json));
}
console.log(`Images: ${sources.length} sources, ${expected.size} responsive WebP files (${created} generated).`);

async function listFiles(directory) {
  await mkdir(directory, { recursive: true });
  return new Set(await readdir(directory));
}

async function writeAtomically(filename, write) {
  const temporary = `${filename}.${process.pid}.tmp`;
  try {
    await write(temporary);
    await rename(temporary, filename);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

async function pruneVariants(directory, files) {
  for (const filename of files) {
    if (filename.endsWith(".webp") && !expected.has(filename)) {
      await rm(`${directory}/${filename}`, { force: true });
    }
  }
}
