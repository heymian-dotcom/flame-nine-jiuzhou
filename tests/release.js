"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fs = require("node:fs");
const { settled } = require("./phone/run");
const { serve } = require("./server");
const { ready, touchUI } = require("./helpers");
(async () => {
  const browser = await chromium.launch();
  const wire = serve("dist", [50, 30]).listen(0, "127.0.0.1");
  try {
    const page = await browser.newPage({
      baseURL: process.argv[2] || "http://127.0.0.1:3873/",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      deviceScaleFactor: 3,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.stack || String(e)));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await ready(page);
    assert.equal(await page.locator("script[src]").count(), 1);
    assert.match(
      await page.locator("script[src]").getAttribute("src"),
      /^jiuzhou-[a-f0-9]{16}\.js$/,
    );
    assert.match(
      await page.locator("link[rel=stylesheet]").getAttribute("href"),
      /^jiuzhou-[a-f0-9]{16}\.css$/,
    );
    assert.equal(await page.locator("#pages80 button").count(), 5);
    await page.tap("#paths80");
    assert.equal(await page.evaluate(() => menu), "paths80");
    await page.evaluate(() => {
      closePanel();
      travel(1);
    });
    await page.waitForFunction(
      () => W.back.naturalWidth && W.cam && nodes80.size > 0,
    );
    assert.equal(await page.evaluate(() => pics.has("village")), false);
    // Use existing sheets. Check the eviction order synchronously before the next frame.
    const sheets = fs
      .readdirSync("dist")
      .filter((v) => /^[a-zA-Z0-9]+\.webp$/.test(v))
      .sort(
        (a, b) => fs.statSync("dist/" + a).size - fs.statSync("dist/" + b).size,
      )
      .slice(0, 44)
      .map((v) => v.slice(0, -5));
    assert.equal(sheets.length, 44);
    assert.deepEqual(
      await page.evaluate((names) => {
        names.slice(0, 40).forEach(worldArt);
        worldArt(names[0]);
        names.slice(40).forEach(worldArt);
        return [pics.size, pics.has(names[0]), pics.has(names[1])];
      }, sheets),
      [40, true, false],
    );
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => {
      travel(0);
      enterBridge(0);
    });
    await page
      .frameLocator("#threeFront")
      .locator("#driver")
      .waitFor({ timeout: 10000 });
    const frame = page.frames().find((f) => f.url().includes("three.html"));
    await frame.waitForFunction(() => b?.units.length === 216, null, {
      timeout: 10000,
    });
    await page.goto("guide.html");
    assert.equal(
      await page.locator('img[loading=lazy][src^="guide-"]').count(),
      37,
    );
    assert.equal(await page.locator("img[src^='data:']").count(), 0);
    await page.locator("figure button.image").first().click();
    await page.waitForFunction(
      () => document.querySelector("dialog[open] img")?.naturalWidth > 0,
      null,
      { timeout: 4000 },
    );
    // Start with a fresh profile. Make every destination available on a fake
    // graduate, then check for stale map pixels as well as failed requests.
    const world = await browser.newPage({
      baseURL: "http://127.0.0.1:" + wire.address().port + "/",
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    world.on("pageerror", (e) => errors.push(e.stack || String(e)));
    world.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await world.addInitScript(() =>
      Object.defineProperty(window, "OffscreenCanvas", { value: undefined }),
    );
    await ready(world);
    const { tap } = await touchUI(world);
    await world.evaluate(() => {
      p.lv = 2400;
      p.r.gate80 = 12;
      p.r.riftPass.fill(1);
    });
    const count = await world.evaluate(() => zones.length);
    let peak = 0;
    for (let i = 0; i < count; i++) {
      await tap("#radar");
      await world.waitForTimeout(500);
      await tap(".destination[onclick='travel(" + i + ")']");
      await world.waitForFunction((z) => p.r.zone === z && !menu, i);
      const result = await settled(world);
      assert.equal(result.blank + result.black, 0, JSON.stringify(result));
      assert.ok(
        await world.evaluate(
          () =>
            (!baseMap80 || baseMap80.source === W.back) &&
            radar80?.back === W.back,
        ),
        "stale zone " + i,
      );
      peak = Math.max(peak, result.peak);
    }
    const checked = await world.evaluate(
      ({ count, peak }) => {
        const icon = nodePlate80(nodeArt.ore, 42),
          w = icon.width;
        const pixels = icon.getContext("2d").getImageData(0, 0, w, w).data;
        return {
          count,
          peak,
          corner: pixels[3],
          centre: pixels[4 * (w / 2) * (w + 1) + 3],
        };
      },
      { count, peak },
    );
    console.log("Map and fallback canvas checks", checked);
    assert.equal(checked.count, 69);
    assert.ok(checked.peak <= 40);
    assert.equal(checked.corner, 0);
    assert.ok(checked.centre > 80);
    assert.deepEqual(errors, []);
    console.log(
      "Release OK • single hashed pair • five tabs • field LRU • 216 soldiers • lazy guide",
    );
  } finally {
    wire.close();
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
