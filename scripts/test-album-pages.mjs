/** Exercise the exported site with a directory-based static host like Pages. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";
import { BASE_PATH, stripBasePath } from "../site.config.mjs";

const root = resolve("out");
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain", ".xml": "application/xml", ".woff2": "font/woff2" };
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (BASE_PATH && pathname !== BASE_PATH && pathname !== `${BASE_PATH}.txt` && !pathname.startsWith(`${BASE_PATH}/`)) {
    res.writeHead(404).end("Outside project site");
    return;
  }
  const path = stripBasePath(pathname);
  const candidates = [join(root, path), join(root, path, "index.html"), join(root, `${path.replace(/\/$/, "")}.html`)];
  const file = candidates.find(f => f.startsWith(`${root}/`) && existsSync(f) && statSync(f).isFile());
  if (!file) { res.writeHead(404).end("Not found"); return; }
  res.writeHead(200, { "content-type": mime[extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => { if (!response.ok()) errors.push(response.url()); });
  page.setDefaultTimeout(6000);
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    await page.setViewportSize({width, height});
    await page.goto(origin + BASE_PATH + "/");
    await page.locator(".piece[data-slot=current][data-face=front]").waitFor();
    assert.equal(await page.locator("iframe, #library-link, #ask-card:visible").count(), 0);
    assert.equal(await page.locator(".intro h1").innerText(), "AI 诸神");
    await page.locator("#selector [data-family=kimi]").click();
    await page.locator("#editions [data-card=kimi-k2-5]").click();
    await page.locator("#flip").click();
    await page.locator('.piece[data-card="kimi-k2-5"][data-face=back]').waitFor();
    assert(await page.locator("#ask-card").isVisible());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.match(await page.locator("#save").getAttribute("href"), /kimi-k2-5-back\.jpg$/);
    const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
    assert.equal(await download.failure(), null);
    await page.locator("#view-link").click();
    await page.locator("#wall .wall-card").first().waitFor();
    assert.equal(await page.locator("#wall .wall-card").count(), 12);
    await page.locator("#wall .wall-card").last().click();
    await page.locator('.piece[data-card="qwen25-coder"][data-slot=current]').waitFor();
    await page.goto(origin + BASE_PATH + "/model-giants.html#kimi-k2-5/back");
    await page.locator('.piece[data-card="kimi-k2-5"][data-face=back]').waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Album passed on desktop and mobile.");
} finally {
  await browser.close();
  server.close();
}
