const { chromium } = require("playwright");
const { simulation } = require("../helpers");
const hour = require("./hour");
(async () => {
  const browser = await chromium.launch();
  try {
    const modes = [
      "wild",
      "tower",
      "spy",
      "brick",
      "raid",
      "arena",
      "guild",
      "dungeon",
      "omen",
    ];
    const data = [];
    for (const mode of modes) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      });
      page.on("dialog", (d) => d.dismiss());
      const errors = [];
      page.on("pageerror", (e) => errors.push(e));
      await page.clock.setFixedTime(new Date("2026-04-06T12:00:00Z"));
      await page.goto(process.env.SIM_URL || "http://127.0.0.1:3867/");
      await page.waitForFunction(() => W.cam);
      await simulation(page);
      const run = await page.evaluate(hour, mode);
      if (errors.length) throw errors[0];
      data.push(run);
      console.log(JSON.stringify(run));
      await page.close();
    }
    for (const r of data) {
      const others = data
        .filter((t) => t !== r)
        .map((t) => t.total)
        .sort((a, b) => a - b);
      const median = (others[Math.floor((others.length-1)/2)] + others[Math.floor(others.length/2)])/2;
      if (r.total > median * 1.6 || r.elapsed !== 3600 || r.total <= 0) {
        console.error(
          "outside range",
          r.mode,
          r.total,
          median,
          r.total / median,
        );
        process.exitCode = 1;
      }
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
