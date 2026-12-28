const { test, expect, sizes, ready, fingers } = require("./helpers");
for (const [width, height] of sizes) {
  test("fresh start " + width + "x" + height, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await ready(page);
    await expect(page.locator("#land")).toBeVisible();
    await expect(page.locator("#realm .direction")).toBeVisible();
    await expect(page.locator("#realm .strikeKey")).toBeVisible();
    expect(
      await page.evaluate(() => [
        p.lv,
        W.type,
        document.documentElement.scrollWidth <= innerWidth,
      ]),
    ).toEqual([1, "town", true]);
  });
}
// Keep the original 2,000 coordinates in order. Each batch gets its own
// test context: a random dispatch can legitimately pause the next launch.
let seed = 0x9080;
function random(n) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * n);
}
for (let batch = 0; batch < 8; batch++) {
  const taps = Array.from({ length: 250 }, () => [random(390), random(844)]);
  test(
    "2,000 random taps, batch " + (batch + 1) + "/8",
    async ({ page, baseURL }) => {
      await page.route("**/*", (route) =>
        new URL(route.request().url()).origin === new URL(baseURL).origin
          ? route.continue()
          : route.fulfill({ status: 204 }),
      );
      await ready(page);
      for (const [x, y] of taps) await page.touchscreen.tap(x, y);
      // Let the last release and synthesized click reach the document.
      await page.waitForTimeout(100);
      expect(page.isClosed()).toBe(false);
    },
  );
}
test("a pending dispatch reopens paused, then resumes via recall", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => aidBegin(true));
  await page.reload();
  await expect(page.getByText("即時收隊", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => menu)).toBe("aidAway");
  await page.waitForTimeout(500);
  await page.getByText("即時收隊", { exact: true }).tap();
  await page.waitForFunction(() => menu === "aidReport" && !p.r.aidStart);
  await page.waitForTimeout(500);
  await page.tap(".close");
  await page.waitForFunction(() => W.cam && !menu);
  await ready(page);
  expect(await page.evaluate(() => p.r.aidStart)).toBe(0);
});
test("save and reload preserve a non-default character", async ({ page }) => {
  await ready(page);
  const stats = () =>
    page.evaluate(() => {
      const { name, lv, xp, cash, gold, kills, wins, gear, bag, forge } = p;
      const { m21Front, job, warCash, origin, horse, ore, tapOnly } = p.r;
      return {
        name,
        lv,
        xp,
        cash,
        gold,
        kills,
        wins,
        gear,
        bag,
        forge,
        m21Front,
        job,
        warCash,
        origin,
        horse,
        ore,
        tapOnly,
      };
    });
  await page.evaluate(() => {
    Object.assign(p, {
      name: "測試甲",
      lv: 321,
      xp: 260,
      cash: 213510,
      gold: 3749,
      kills: 332,
      wins: [3, 2, 4],
    });
    Object.assign(p.r, {
      origin: 2,
      job: 3,
      horse: 6,
      ore: 17,
      warCash: 96,
      tapOnly: true,
    });
    p.r.m21Front[0] = 2;
    p.forge[1] = 7;
    p.gear[1] = { g: 4, i: 1, l: 260, mod: 3, keep: true };
    p.bag.push({ g: 3, i: 4, l: 197, keep: true });
    saveWorld();
  });
  const before = await stats();
  await ready(page);
  expect(await stats()).toEqual(before);
});
test("fast-forward advances the simulation and clocks together", async ({
  page,
  fastForward,
}) => {
  const read = () =>
    page.evaluate(() => [
      W.time,
      Date.now(),
      new Date().getTime(),
      performance.now(),
      p.r.minutes,
    ]);
  const initial = await read();
  await fastForward(3.25);
  const diff = (await read()).map((v, i) => v - initial[i]);
  [3.25, 3250, 3250, 3250, 3.25 / 60].forEach((n, i) =>
    expect(diff[i]).toBeCloseTo(n, 5),
  );
});
test("touch attack and independent CDP releases on Chromium", async ({
  page,
  browserName,
}) => {
  await ready(page);
  if (browserName === "webkit") {
    // Playwright's WebKit backend supports real single taps but has no CDP.
    await page.tap("#realm .strikeKey");
    await page.waitForFunction(() => blows.has(W.hero) && !keys.striking);
    return;
  }
  const f = await fingers(page);
  const left = await f.point("#realm .direction", 1, 35, 10);
  const right = await f.point("#realm .strikeKey", 2);
  await f.start(left);
  await f.start(left, right);
  await page.waitForFunction(
    () => keys.axis?.dx > 0.8 && keys.striking && blows.has(W.hero),
  );
  await f.end(right);
  await page.waitForFunction(() => !keys.striking && keys.axis?.dx > 0.8);
  await f.end();
  await page.waitForFunction(() => !keys.axis && !keys.striking);
});
