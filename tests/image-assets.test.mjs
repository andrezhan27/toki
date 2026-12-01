import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import ts from "typescript";
import { filesIn, referencedImages } from "../scripts/image-assets.mjs";

const manifest = JSON.parse(await readFile(new URL("../lib/image-manifest.json", import.meta.url), "utf8"));
const source = (await readFile(new URL("../lib/image-loader.ts", import.meta.url), "utf8"))
  .replace('import manifest from "./image-manifest.json";', `const manifest = ${JSON.stringify(manifest)};`);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { default: loader } = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);

test("every rendered and metadata image exists and has generated responsive files", async () => {
  const sources = await referencedImages();
  assert.deepEqual(Object.keys(manifest).sort(), sources);
  for (const src of sources) {
    await access(`public${src}`);
    const { widths, id } = manifest[src];
    assert.ok(widths.length > 0);
    assert.deepEqual([...widths].sort((a, b) => a - b), widths);
    for (const width of widths) await access(`public/optimized/${id}-${width}.webp`);
  }
});

test("each responsive variant decodes as WebP at the advertised width", async () => {
  for (const image of Object.values(manifest)) {
    for (const width of image.widths) {
      const metadata = await sharp(`public/optimized/${image.id}-${width}.webp`).metadata();
      assert.equal(metadata.format, "webp");
      assert.equal(metadata.width, width);
    }
  }
});

test("the loader selects a sufficient width and caps requests at the source size", () => {
  for (const [src, image] of Object.entries(manifest)) {
    for (const width of [64, 384, 700, 1280, 3840]) {
      const selected = image.widths.find((candidate) => candidate >= width) ?? image.widths.at(-1);
      assert.equal(loader({ src, width }), `/optimized/${image.id}-${selected}.webp`);
    }
  }
  assert.throws(() => loader({ src: "/missing.webp", width: 640 }), /Image not prepared/);
});

test("preparation restores responsive files from the build cache on a fresh checkout", async (t) => {
  const root = await mkdtemp(path.join(tmpdir(), "toki-images-"));
  t.after(() => rm(root, { force: true, recursive: true }));
  const src = "/images/photo.webp";
  await Promise.all(["app", "components", "lib", "public/images"].map((dir) =>
    mkdir(path.join(root, dir), { recursive: true }),
  ));
  await writeFile(path.join(root, "app/page.tsx"), `const photo = "${src}";`);
  await sharp({ create: { width: 32, height: 32, channels: 3, background: "red" } })
    .webp().toFile(path.join(root, `public${src}`));

  const script = fileURLToPath(new URL("../scripts/prepare-images.mjs", import.meta.url));
  const prepare = () => execFileSync(process.execPath, [script], { cwd: root, encoding: "utf8" });
  const manifestPath = path.join(root, "lib/image-manifest.json");
  const output = path.join(root, "public/optimized");
  assert.match(prepare(), /\(1 generated\)/);
  const firstManifest = await readFile(manifestPath, "utf8");
  const { id } = JSON.parse(firstManifest)[src];
  const variant = path.join(output, `${id}-32.webp`);
  const firstVariant = await readFile(variant);

  await Promise.all([rm(output, { recursive: true }), rm(manifestPath)]);
  assert.match(prepare(), /\(0 generated\)/);
  assert.equal(await readFile(manifestPath, "utf8"), firstManifest);
  assert.deepEqual(await readFile(variant), firstVariant);
});

test("public source folders contain no unused photos or original duplicates", async () => {
  const referenced = new Set(await referencedImages());
  const photos = (await Promise.all(["public/images", "public/menu"].map(filesIn))).flat()
    .filter((filename) => /\.(webp|png|jpe?g)$/i.test(filename));
  assert.deepEqual(photos.filter((filename) => !referenced.has(filename.slice("public".length))), []);
});
