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
      deviceScaleFactor: 3,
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
    else if (scene === "crown") {
      await page.evaluate(() => {
        p.r.nationalRep[p.r.origin] = 150;
        p.r.expeditionWins = 1;
        familyCouncil7();
      });
      await page.waitForLoadState("networkidle");
      await page.clock.runFor(500);
    } else if (scene === "rides") {
      await page.setViewportSize({ width: 900, height: 350 });
      await page.evaluate(async () => {
        await rigSheet(0).ready;
        const cv = document.createElement("canvas");
        cv.id = "beasts80";
        cv.width = 900;
        cv.height = 350;
        cv.style.cssText =
          "position:fixed;left:0;top:0;z-index:300000;width:900px;height:350px";
        document.body.append(cv);
        const g = cv.getContext("2d");
        g.fillStyle = "#221a20";
        g.fillRect(0, 0, 900, 350);
        for (let n = 1; n <= 3; n++) {
          g.save();
          g.translate(150 + (n - 1) * 300, 285);
          rigDraw(g, { face: 1 }, 251, 0, 1, false, {
            n,
            ride: true,
            preview: true,
          });
          g.font = "21px serif";
          g.textAlign = "center";
          g.fillStyle = "#fffbd4";
          g.fillText(glorySets[n][1], 0, 43);
          g.restore();
        }
      });
      await page.screenshot({
        scale: "css",
        path: resolve(dir, name + ".png"),
        timeout: 8000,
      });
      return;
    } else if (scene === "cities") {
      await page.evaluate(() => {
        p.r.m21Choice[0] = 1;
        m21Town(0);
      });
    } else if (scene === "bridge") {
      await page.evaluate(() => enterBridge(0));
      await page.waitForLoadState("networkidle");
      await page.clock.runFor(120);
      const tab = page.frames().find((f) => f.url().includes("three.html"));
      await tab.waitForLoadState("load");
      await tab.evaluate(async () => {
        await ready;
        await document.fonts.ready;
      });
      await page.clock.runFor(250);
      await tab.evaluate(() => {
        while (b.frame < 482) advance(b, stepS);
        info();
        draw();
      });
      await page.screenshot({
        scale: "css",
        path: resolve(dir, name + ".png"),
        timeout: 8000,
      });
      return;
    } else if (scene === "idle") {
      await page.evaluate(() => aidPanel());
    } else if (scene === "pool") {
      await page.evaluate(() => {
        p.lv = 199;
        grantLevels(30);
        seasonPanel(0);
      });
      await page.waitForLoadState("networkidle");
    } else if (scene === "aim") {
      await page.evaluate(() => {
        p.lv = 120;
        p.r.job = 1;
        travel(1);
        p.r.afk = false;
        W.mobs = [];
        W.nodes = [];
        W.hero.x = 1100;
        W.hero.y = 660;
        W.stats = worldStats();
        for (const [x, y] of [
          [112, -46],
          [215, -89],
          [276, 44],
          [-163, -44],
          [92, 118],
        ]) {
          const foe = spawn(1100 + x, 660 + y, 2);
          foe.stun = 5;
        }
        W.announceTime = 0;
        worldArt("beast");
        skillAim = {
          i: 0,
          vector: { x: 0.921, y: -0.39, power: 1 },
          start: performance.now() - 700,
        };
      });
      await page.evaluate(async () => {
        await Promise.all([W.back.decode(), worldArt("beast").decode()]);
        if (typeof rigSheet === "function") await rigSheet(p.r.job).ready;
      });
      await page.waitForLoadState("networkidle");
    } else if (scene === "strike") {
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
    await page.screenshot({
      scale: "css",
      path: resolve(dir, name + ".png"),
      timeout: 8000,
    });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
