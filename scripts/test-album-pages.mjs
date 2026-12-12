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
  page.setDefaultTimeout(10000);
  const start = origin + BASE_PATH + "/";
  // No network, credentials or inference quota required to verify this integration.
  let requests = 0;
  await page.route("https://api.xiamimate.com/api/llm/atlas/panel", route => {
    requests++;
    return route.fulfill({contentType: "text/html",body: '<script>onmessage=e=>{document.body.textContent=JSON.stringify(e.data)}</script><body></body>'});
  });
  async function ask(button, title) {
    const before = requests;
    await page.locator(button).click();
    const panel = page.frameLocator("#card-dialog iframe");
    await panel.locator("body:not(:empty)").waitFor();
    const context = JSON.parse(await panel.locator("body").innerText());
    assert.equal(context.type, "xiamimate:context");
    assert.equal(context.project, "atlas");
    assert.equal(context.title, title);
    assert.match(context.material, /https:\/\//);
    assert.equal(requests, before + 1);
    await page.locator("#card-dialog button").click();
    await page.locator("iframe").waitFor({state:"detached"});
  }
  async function download(selector, file) {
    const [dl] = await Promise.all([page.waitForEvent("download"), page.locator(selector).click()]);
    assert.equal(await dl.failure(), null);
    assert(readFileSync(await dl.path()).equals(readFileSync("anthology/prints/" + file)), file);
  }
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) {
    const before = requests;
    await page.setViewportSize({width, height});
    await page.goto(start);
    assert.equal(await page.locator("#title").innerText(), "纸鹤东飞");
    assert.equal(await page.locator("#total").textContent(), "30");
    assert.equal(await page.locator("#chapters button").count(), 6);
    assert.equal(await page.locator("iframe, #library-link, .ask:visible").count(), 0);
    assert.equal(await page.locator(".piece").count(), 3);
    await page.locator(".piece[data-key=seedance]").click();
    assert.equal(await page.locator(".piece.backup").count(), 1);
    assert.equal(requests, before);
    await ask(".entry:first-child .ask", "Seedance 2.5");
    await download(".entry:first-child .save", "seedance-back.jpg");
    await page.click("#flip");
    assert.equal(await page.locator(".piece.backup").count(), 3);
    await page.click(".credits .rightsLink");
    assert.match(await page.locator("#rights").innerText(), /cherler（虾米伙伴）的书面授权/);
    await page.keyboard.press("Escape");
    await page.click("#openShelf");
    assert.equal(await page.locator("#library button").count(), 30);
    await page.fill("#search", "智谱");
    await page.click("#library button:only-child");
    assert.equal(await page.locator("#enlarged").getAttribute("data-key"), "glm");
    await page.click("#enlarged");
    await ask("#askLarge", "GLM-5.4");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 &&
      document.querySelector("#shelf").scrollWidth <= innerWidth + 1));
    await page.click("#toStage");
    assert.equal(await page.locator("#title").textContent(), "星图之夜");
    await page.goto(start + "model-giants.html#kimi-k2-5/back");
    await page.locator('#enlarged.backup[data-key="kimi-k2-5"]').waitFor();
    await ask("#askLarge", "Kimi K2.5");
    await download("#getFile", "kimi-k2-5-back.jpg");
    await page.goto(start + "#gpt-6-2-astra");
    await page.locator('#enlarged[data-key="gpt"][aria-pressed=false]').waitFor();
    await page.goto(start + "#gallery");
    await page.locator("#library").waitFor();
    assert.equal(await page.locator("#library button").count(), 30);
    await page.goto(start + "#lucy/back");
    await page.locator('.piece.backup[data-key="lucy"]').waitFor();
    assert.equal(await page.locator("#title").textContent(), "海市蜃楼");
    assert.equal(requests, before + 3);
  }
  await page.goto(start + "verify.html");
  await page.setInputFiles("#files", ["out/model-giants/cards/seedance-front.jpg", "out/model-giants/cards/kimi-k2-5-back.jpg"]);
  await page.locator("#items li:nth-child(2)").waitFor();
  assert.deepEqual(await page.locator("#items b").allTextContents(), ["cherler（虾米伙伴）", "cherler（虾米伙伴）"]);
  assert.deepEqual(errors, []);
  console.log("Pages passed on desktop and mobile: 30 cards, search, legacy links, on-demand Q&A, downloads and signatures.");
} finally {
  await browser.close();
  server.close();
}
