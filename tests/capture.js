const { chromium } = require("@playwright/test");
const { resolve } = require("node:path");
const { mkdirSync } = require("node:fs");

(async () => {
  const [name, base = "http://127.0.0.1:3867/", scene = "town"] =
    process.argv.slice(2);
  if (!/^[\w-]+$/.test(name || ""))
    throw new Error("Use node tests/capture.js wp0-before [local URL] [scene]");
  const dir = resolve("tests/screenshots");
  mkdirSync(dir, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
    await page.clock.install({ time: new Date("2026-04-08T12:00:00Z") });
    await page.clock.pauseAt(new Date("2026-04-08T12:00:01Z"));
    await page.addInitScript(() => {
      let seed = 458;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    });
    if (scene === "rescue") {
      await page.addInitScript(() =>
        localStorage.setItem("flame9-v1", '{"name":"舊角","lv":321,"gear":['),
      );
    }
    await page.goto(base);
    await page.evaluate(() => document.fonts.ready);
    await page.clock.runFor(96);
    await page.waitForLoadState("networkidle");
    await page.clock.runFor(480);
    if (scene === "rescue") await page.clock.fastForward(4200);
    else if (scene === "strike") {
      await page.evaluate(() => {
        p.lv = 120;
        travel(1);
        p.r.afk = false;
        W.mobs = [];
        W.nodes = [];
        W.hero.x = 1100;
        W.hero.y = 660;
        W.stats = worldStats();
        W.target = spawn(1170, 660, 1, false, true);
        W.target.hp = 1;
        W.target.stun = 10;
        W.announceTime = 0;
        W.lootUntil = 0;
        worldArt("lords");
        worldArt("items");
      });
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => {
        keys.striking = true;
        for (let i = 0; i < 17; i++) worldStep(1 / 60);
        keys.striking = false;
      });
    } else if (scene === "sanctum") {
      await page.evaluate(() => {
        p.lv = 120;
        startSanctum(0, 0);
        updateWorldUI(true);
      });
      await page.waitForLoadState("networkidle");
      await page.clock.runFor(2800);
    } else if (scene !== "town") throw Error("Unknown scene " + scene);
    await page.evaluate(() => {
      updateWorldUI(true);
      drawWorld();
    });
    await page.screenshot({ path: resolve(dir, name + ".png"), timeout: 8000 });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
