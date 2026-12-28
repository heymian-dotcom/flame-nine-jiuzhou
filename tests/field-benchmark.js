"use strict";
const { chromium } = require("playwright");
const { ready } = require("./helpers");
const assert = require("node:assert/strict");
async function trial(browser, baseURL, version, deviceScaleFactor) {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor,
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(() => {
    let seed = 953;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  });
  await ready(page);
  await page.waitForLoadState("networkidle");
  const bytes = await page.evaluate(() =>
    performance
      .getEntriesByType("navigation")
      .concat(performance.getEntriesByType("resource"))
      .filter(r => !(r.startTime >= performance.getEntriesByName("field-preload")[0]?.startTime &&
        /\/(beast|bandits0|lords|meadow)\.webp$/.test(r.name)))
      .reduce((n, r) => n + r.transferSize, 0),
  );
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
        window.requestAnimationFrame = () => 0;
      }),
  );
  await page.evaluate(() => {
    travel(1);
    // Every build uses the same view size, player and world positions.
    W.hero.x = 1152;
    W.hero.y = 651;
    W.mobs.forEach((v, i) => {
      if (!v.boss) {
        v.x = 250 + (i % 7) * 294;
        v.y = 324 + Math.floor(i / 7) * 136;
      }
    });
    W.nodes
      .filter((n) => ["ore", "herb"].includes(n.kind))
      .forEach((v, i) => {
        v.x = 300 + (i % 4) * 529;
        v.y = 330 + Math.floor(i / 4) * 320;
      });
    p.r.afk = false;
    for (const k of ["beast", "lords", "emblems"]) worldArt(k);
  });
  await page.waitForLoadState("networkidle");
  const draw = await page.evaluate(async () => {
    await Promise.all([
      W.back.decode(),
      worldArt("beast").decode(),
      worldArt("emblems").decode(),
    ]);
    for (let i = 0; i < 8; i++) drawWorld();
    const samples = [];
    // Flush the same number of complete frames on both sides. No partial mock context.
    for (let i = 0; i < 11; i++) {
      const t = performance.now();
      for (let k = 0; k < 12; k++) {
        W.time += 1 / 60;
        drawWorld();
        c.getImageData(0, 0, 1, 1);
      }
      samples.push((performance.now() - t) / 12);
    }
    return {
      ms: samples.sort((a, b) => a - b)[5],
      mobs: W.mobs.length,
      nodes: W.nodes.filter((a) => a.kind === "ore" || a.kind === "herb")
        .length,
    };
  });
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ version, bytes, ...draw }));
  await page.close();
  return { bytes, ...draw };
}
async function live(browser, baseURL, deviceScaleFactor) {
  const page = await browser.newPage({
    baseURL,
    deviceScaleFactor,
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await page.addInitScript(() => {
    let seed = 953;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  });
  await ready(page);
  await page.evaluate(() => {
    travel(1);
    p.r.afk = true;
  });
  await page.waitForLoadState("networkidle");
  const dev = await page.context().newCDPSession(page);
  await dev.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const value = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const orig = drawWorld,
          t0 = performance.now(),
          frames = [];
        drawWorld = function () {
          orig();
          if (performance.now() - t0 >= 600) frames.push(performance.now());
        };
        function count() {
          if (performance.now() - t0 < 6600)
            return requestAnimationFrame(count);
          resolve({
            painted: frames.length,
            fps: (1000 * (frames.length - 1)) / (frames.at(-1) - frames[0]),
            mobs: W.mobs.length,
          });
        }
        requestAnimationFrame(count);
      }),
  );
  console.log(JSON.stringify(value));
  await page.close();
  return value.fps;
}
(async () => {
  const browser = await chromium.launch();
  try {
    const [
      base = "http://127.0.0.1:3872/",
      candidate = "http://127.0.0.1:3873/",
    ] = process.argv.slice(2);
    for (const ratio of [2, 3]) {
      console.log("DPR", ratio);
      const before = await trial(browser, base, "7.2", ratio),
        after = await trial(browser, candidate, "8.0", ratio);
      const fps = await live(browser, candidate, ratio),
        improved = 1 - after.ms / before.ms;
      console.log(JSON.stringify({ reduction: improved }));
      assert.equal(before.mobs, after.mobs);
      assert.equal(before.nodes, 12);
      assert.equal(after.nodes, 12);
      assert.ok(after.bytes <= 3500000, "cold bytes");
      assert.ok(improved >= 0.6, "frame time");
      assert.ok(fps >= 30, "4x fps");
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
