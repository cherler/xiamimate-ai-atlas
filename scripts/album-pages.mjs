/** Build only the artwork referenced by the public catalogue. Keep local studies out of Pages. */
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { runInNewContext } from "node:vm";
import { BASE_PATH } from "../site.config.mjs";

const mode = process.argv[2];
assert(["build", "check"].includes(mode), "Expected build or check");
const catalog = readFileSync("public/model-giants/catalog.js", "utf8");
const families = runInNewContext(catalog + "\ngiantFamilies");
const cards = families.flatMap(f => f.releases);
assert.equal(families.length, 6);
assert.equal(new Set(cards.map(c => c.id)).size, 12);
assert.equal(cards.length, 12);

const assets = new Set([
  "assets/brand/mark-on-dark.svg", "assets/brand/apple-touch-icon.png",
  "assets/brand/favicon-32.png", "favicon.svg", "model-giants/album.css",
  "model-giants/album.js", "model-giants/catalog.js", "model-giants/motion.js"
]);
for (const card of cards) {
  assert.match(card.id, /^[a-z0-9-]+$/);
  assert(card.profile && card.example && card.alt && card.source.startsWith("https://"), card.id);
  const art = card.art || "./model-giants/art/" + card.id + ".webp";
  assert.match(art, /^\.\/(model-rivals|model-giants\/art)\/[\w.-]+\.webp$/);
  assets.add(art.slice(2));
  for (const face of ["front", "back"]) assets.add("model-giants/cards/" + card.id + "-" + face + ".jpg");
}
const landing = readFileSync("public/model-giants.html", "utf8");
assert(!/atlas-library|home-album" src=|资料 Atlas/.test(landing));
assert.match(BASE_PATH, /^(\/[\w-]+)*$/);
const fallback = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AI 诸神</title>' +
  '<meta http-equiv="refresh" content="0;url=' + BASE_PATH + '/"><a href="' + BASE_PATH + '/">打开 AI 诸神卡册</a></html>';
const pages = new Map([["index.html", landing], ["model-giants.html", landing], ["404.html", fallback]]);
if (mode === "build") {
  rmSync("out", {recursive: true, force: true});
  mkdirSync("out");
  for (const [path, source] of pages) writeFileSync("out/" + path, source);
  for (const path of assets) {
    mkdirSync(dirname("out/" + path), {recursive: true});
    copyFileSync("public/" + path, "out/" + path);
  }
}
for (const [path, source] of pages) assert.equal(readFileSync("out/" + path, "utf8"), source, path);
for (const path of assets) {
  const file = readFileSync("out/" + path);
  assert(file.length && file.equals(readFileSync("public/" + path)), path);
}
const legal = new Set([".nojekyll", "NOTICE", "LICENSE", "LICENSING.md"]);
for (const entry of readdirSync("out", {recursive: true, withFileTypes: true})) {
  if (entry.isDirectory()) continue;
  const path = (entry.parentPath + "/" + entry.name).replaceAll("\\", "/").replace(/^out\//, "");
  assert(assets.has(path) || pages.has(path) || legal.has(path), "Unexpected file " + path);
}
console.log("Album checked: 6 families, 12 illustrations, 24 printable faces and legacy entry.");
