const { run } = require("./run"),
  assert = require("node:assert/strict");
run(
  async ({ page }) => {
    await page.waitForFunction(() => W.back.complete && !!W.cam);
    await page.waitForTimeout(2500);
    const names = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((v) => new URL(v.name).pathname.slice(1)),
    );
    const missing = ["beast", "bandits0", "lords", "meadow"].filter(
      (k) => !names.includes(k + ".webp"),
    );
    assert.deepEqual(missing, []);
    console.log("PASS town idle loads all four field sheets");
  },
  { profile: [50, 30] },
).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
