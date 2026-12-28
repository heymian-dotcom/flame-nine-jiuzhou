const { chromium } = require("playwright"),
  { simulation } = require("../helpers");
const { readFileSync } = require("node:fs");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => {
      errors.push(e);
      console.error(e.message);
    });
    await page.addInitScript(
      (initial) => {
        let seed = initial;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      },
      Number(process.argv[3] || 1461),
    );
    await page.goto(process.env.SIM_URL || "http://127.0.0.1:3867/");
    await page.waitForFunction(
      () => window.worldStep && W?.cam,
      {},
      { timeout: 5000 },
    );
    await simulation(page);
    const [profile = "normal", seed = "1461", days = "21", sec] =
      process.argv.slice(2);
    const seconds = Number(sec) || (profile === "active" ? 10800 : 9000);
    const source = readFileSync(__dirname + "/player.js", "utf8");
    await page.addScriptTag({ content: source });
    await page.evaluate((args) => player80(args), {
      profile,
      seed: Number(seed),
    });
    const started = Date.now();
    for (let d = 1; d <= Number(days); d++) {
      const snapshot = await page.evaluate(
        (seconds) => day80(seconds),
        seconds,
      );
      if (errors.length) throw errors[0];
      console.log(
        JSON.stringify({
          d,
          seed: Number(seed),
          seconds,
          ...snapshot,
          wall: Math.round((Date.now() - started) / 100) / 10,
        }),
      );
      if (d < Number(days) && !sec)
        await page.evaluate((seconds) => skipNight80(86400 - seconds), seconds);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
