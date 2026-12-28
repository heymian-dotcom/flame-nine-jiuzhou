const { run } = require("./run");
const assert = require("node:assert/strict");
run(
  async ({ page, c, base, ui }) => {
    await page.waitForFunction(() => !!localStorage.getItem(key + "-head"));
    await ui.tap("#paths80");
    await page.waitForSelector("#content[data-type=paths80]");
    const prev = await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      return JSON.parse(localStorage.getItem(key + "-head")).writer;
    });
    const b = await c.newPage();
    await b.goto(base);
    await b.waitForFunction(
      (w) => JSON.parse(localStorage.getItem(key + "-head")).writer !== w,
      prev,
    );
    await b.evaluate(() => {
      p.lv = 500;
    });
    await b.close({ runBeforeUnload: true });
    await page.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await page.waitForSelector("#rescue80[open]");
    assert.equal(
      await page
        .locator("#overlay:visible #content[data-type=paths80]")
        .count(),
      1,
    );
    await page.waitForTimeout(530);
    await Promise.all([
      page.waitForEvent("load", { timeout: 7000 }),
      ui.tapText("載入較新"),
    ]);
    await page.waitForFunction(() => typeof W !== "undefined" && W.hero);
    assert.equal(await page.evaluate(() => p.lv), 500);
    console.log("PASS conflict over active panel loaded newer Lv.500");
  },
  { profile: process.env.FAST ? [0, 0] : [50, 30] },
).catch((e) => {
  console.error(e.message.slice(0, 300));
  process.exitCode = 1;
});
