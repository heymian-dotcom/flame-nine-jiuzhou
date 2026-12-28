"use strict";
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const fs = require("node:fs");
const { ready } = require("./helpers");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      baseURL: process.argv[2] || "http://127.0.0.1:3873/",
      viewport: { width: 390, height: 844 },
      hasTouch: true,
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
    assert.deepEqual(errors, []);
    console.log(
      "Release OK • single hashed pair • five tabs • field LRU • 216 soldiers • lazy guide",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
