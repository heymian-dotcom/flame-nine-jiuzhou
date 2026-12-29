"use strict";
// Reproduction for F5. A real page close and reopen on the same origin
// allows the normal writer lock to settle the night exactly once.
const { run } = require("./run");
const { panel } = require("./idle");
const { simulation, touchUI, observe } = require("../helpers");
const assert = require("node:assert/strict");
const opts = {
  profile: [50, 30],
  init: () => {
    let seed = 1461;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  },
};
async function night({ page, ui, c, base, errors }, atGate = false) {
  if (atGate)
    await page.evaluate(() => {
      p.lv = 200;
      p.xp = 0;
      p.r.gate80 = 0;
    });
  await panel(page, ui);
  await ui.tapText("開始掛機");
  await page.waitForFunction(() => !!W.training?.assistant);
  const tick = await simulation(page);
  for (let i = 0; i < (atGate ? 2 : 15); i++) await tick(600);
  await ui.tap("#hunt");
  await tick(0.6);
  await ui.tapText("我接手");
  const info = await page.evaluate(() => ({
    at: Date.now(),
    day: p.r.day,
    lv: p.lv,
    xp: p.xp,
    rate: p.r.idleRate80.slice(),
    online: p.r.aidReceipt[5],
    seconds: p.r.aidReceipt[1],
    pool: p.r.pool80,
    job: p.r.job,
  }));
  assert.ok(
    info.online > 0 && info.seconds >= (atGate ? 1200 : 9000),
    JSON.stringify(info),
  );
  await page.close({ runBeforeUnload: true });
  const other = await c.newPage();
  observe(other, errors);
  await other.clock.setFixedTime(info.at + 21.5 * 3600000);
  await other.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
  await other.waitForFunction(
    () => typeof menu !== "undefined" && menu === "offlineReport",
    null,
    { timeout: 25000 },
  );
  const stats = await other.evaluate(() => ({
    lv: p.lv,
    xp: p.xp,
    day: p.r.day,
    offline: p.r.idleNotice80[5],
    seconds: p.r.idleNotice80[0],
    pool: p.r.pool80,
  }));
  console.log(
    "night",
    JSON.stringify({ info, stats, ratio: stats.offline / info.online }),
  );
  await other.waitForTimeout(650);
  if (process.env.SHOT && !atGate)
    await other.screenshot({
      path: "tests/screenshots/f5-" + process.env.SHOT + ".png",
      scale: "css",
    });
  await (await touchUI(other)).tapText("繼續冒險");
  assert.notEqual(info.day, stats.day);
  assert.equal(stats.seconds, 43200);
  assert.equal(await other.evaluate(() => p.r.idleNotice80[0]), 0);
  assert.ok(info.rate[1] >= 60000);
  const expected = Math.floor(
    (info.rate[4] * (60000 / info.rate[1]) * stats.seconds * 0.15) / 60,
  );
  assert.equal(stats.offline, expected);
  const n = stats.lv - info.lv;
  const applied =
    n * (280 + 95 * info.lv) + (95 * n * (n - 1)) / 2 + stats.xp - info.xp;
  assert.equal(stats.pool - info.pool + applied, stats.offline);
  if (atGate) assert.equal(info.lv, 200);
  if (info.lv === 200) {
    assert.equal(stats.lv, 200);
    assert.equal(stats.pool - info.pool, stats.offline);
  }
}
async function highest({ page, ui }) {
  await panel(page, ui);
  await ui.tapText(/^(開始掛機|整理舊裝再開始)$/);
  await page.waitForFunction(() => !!W.training?.assistant);
  const tick = await simulation(page);
  await tick(600);
  const row = await page.evaluate(() => ({
    lv: p.lv,
    z: p.r.zone,
    area: zones[p.r.zone][1],
    effective: W.lv,
    zones: zones.length - 1,
    kills: W.training?.kills,
    picked: W.training?.picked,
    top: W.training?.gear.findLastIndex((n) => n > 0) + 3,
    expected: grades.length - 1,
  }));
  console.log("highest", JSON.stringify(row));
  assert.equal(row.z, row.zones);
  assert.ok(row.picked >= 20);
  assert.equal(row.top, row.expected);
  assert.equal(row.effective, 2320);
}
(async () => {
  const seed = structuredClone(require("../fixtures/natural1200.json"));
  seed.lv = 2400;
  seed.r.zone = 68;
  seed.r.afk = false;
  seed.gear = seed.gear.map((a) => ({ ...a, g: 19, l: 1780 }));
  for (const [name, fn, o] of [
    ["night", night, { ...opts, epoch: Date.UTC(2026, 11, 28, 1) }],
    [
      "gated",
      (ctx) => night(ctx, true),
      { ...opts, epoch: Date.UTC(2026, 11, 28, 3) },
    ],
    ["highest", highest, { ...opts, seed }],
  ]) {
    if (process.argv[2] && name !== process.argv[2]) continue;
    try {
      await run(fn, o);
    } catch (e) {
      console.error(name, e.stack.slice(0, 520));
      process.exitCode = 1;
    }
  }
})();
