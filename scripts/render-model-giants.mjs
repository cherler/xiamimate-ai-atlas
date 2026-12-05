// Export the exact card layouts used in the album. The JPG files also work from file://.
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const pageUrl = new URL("../public/model-giants.html", import.meta.url);
const assetRoot = fileURLToPath(new URL("../public/model-giants/", import.meta.url));
const destination = join(assetRoot, "cards");
const offlineDir = join(assetRoot, "offline");
const browser = await chromium.launch({ executablePath: chromium.executablePath() });
let staging;

try {
  staging = await mkdtemp(join(assetRoot, ".printing-"));
  const page = await browser.newPage({
    viewport: { width: 1000, height: 740 },
    deviceScaleFactor: 3,
    reducedMotion: "reduce"
  });
  await page.goto(pageUrl.href);
  await page.locator(".piece[data-slot=current]").waitFor();
  await page.addStyleTag({ content: `
    #print-sheet { position: fixed; z-index: 99; inset: 0 auto auto 0; width: 300px; height: 450px; }
    #print-sheet .plate { border-radius: 0; box-shadow: none; transform: none; backface-visibility: visible; }
  ` });
  await page.evaluate(() => {
    const sheet = document.createElement("div");
    sheet.id = "print-sheet";
    document.body.append(sheet);
  });

  const ids = await page.locator(".piece").evaluateAll(pieces => pieces.map(piece => piece.dataset.card));
  const files = [];
  for (const id of ids) {
    const packed = {};
    for (const face of ["front", "back"]) {
      await page.evaluate(async ({ id, face }) => {
        const piece = document.querySelector('.piece[data-card="' + id + '"]');
        const plate = piece.querySelector("." + face).cloneNode(true);
        const sheet = document.getElementById("print-sheet");
        sheet.style.cssText = piece.style.cssText;
        sheet.replaceChildren(plate);
        await Promise.all(Array.from(plate.querySelectorAll("img"), image => image.decode()));
        await document.fonts.ready;
      }, { id, face });
      const filename = id + "-" + face + ".jpg";
      const jpeg = await page.locator("#print-sheet").screenshot({
        path: join(staging, filename), type: "jpeg", quality: 90, animations: "disabled"
      });
      packed[face] = jpeg.toString("base64");
      files.push([filename, destination]);
    }
    // Browsers restrict downloads between file:// URLs. Load just the selected card's
    // two prints as a classic local script, so the album can offer native blob downloads.
    const bundle = id + ".offline.js";
    await writeFile(join(staging, bundle),
      "window.registerGiantPrint(" + JSON.stringify(id) + "," + JSON.stringify(packed) + ");\n");
    files.push([bundle, offlineDir]);
  }
  await page.setViewportSize({ width: 1200, height: 675 });
  await page.addStyleTag({ content: `
    #album-cover { position: fixed; z-index: 100; inset: 0; overflow: hidden; display: flex;
      align-items: center; justify-content: center; background: radial-gradient(ellipse at center, #384b57, #142129 76%); }
    #album-cover > div { position: relative; width: 320px; height: 480px; }
    #album-cover > :first-child { transform: translate(12px,14px) rotate(-8deg); }
    #album-cover > :nth-child(2) { transform: scale(1.1); z-index: 1; }
    #album-cover > :last-child { transform: translate(-12px,14px) rotate(8deg); }
  ` });
  await page.evaluate(async () => {
    const cover = document.createElement("div");
    cover.id = "album-cover";
    for (const id of ["deepseek", "kimi", "gemini"]) {
      const piece = document.querySelector('.piece[data-card="' + id + '"]');
      const holder = document.createElement("div");
      holder.style.cssText = piece.style.cssText;
      holder.append(piece.querySelector(".front").cloneNode(true));
      cover.append(holder);
    }
    document.body.append(cover);
    await Promise.all(Array.from(cover.querySelectorAll("img"), img => img.decode()));
  });
  await page.locator("#album-cover").screenshot({
    path: join(staging, "cover.jpg"), type: "jpeg", quality: 89, scale: "css", animations: "disabled"
  });
  files.push(["cover.jpg", assetRoot]);
  await mkdir(destination, { recursive: true });
  await mkdir(offlineDir, { recursive: true });
  for (const [filename, directory] of files) await rename(join(staging, filename), join(directory, filename));
  console.log("Exported " + ids.length + " complete cards to " + destination);
} finally {
  await browser.close();
  if (staging) await rm(staging, { recursive: true, force: true });
}
