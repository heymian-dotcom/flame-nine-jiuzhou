"use strict";
const assert = require("node:assert/strict");
const { run } = require("./run");
const { simulation } = require("../helpers");
function pin(r, label) {
  let id = 1;
  for (const ch of label) id = (id * 31 + ch.codePointAt(0)) % 2147483647;
  r.quickList = [id, 0, 0, 0, 0, 0];
}
async function open({ ui, page }, label) {
  await page.waitForTimeout(550);
  await ui.tap("#paths80");
  for (const item of label === "遊戲設定" ? [label] : ["更多玩法", label]) {
    await page.waitForTimeout(535);
    await ui.tapText(item);
  }
  await page.waitForTimeout(510);
}
const modes = {
  returning: "遊戲設定",
  speed: "遊戲設定",
  rebirth: "角色天賦",
  tower: "通天塔",
  war: "十國戰事",
  talent: "角色天賦",
  dispatch: "主線",
};
async function check(ctx, mode) {
  const { page, ui } = ctx;
  if (await page.evaluate(() => menu === "refund80")) {
    await page.waitForTimeout(600);
    await ui.tapText("知道喇");
  }
  await open(ctx, modes[mode]);
  if (mode === "returning") {
    const btn = page.locator('#content [onclick="paceToggle()"]');
    assert.ok(await btn.isEnabled());
    await ui.tap(btn);
    await page.waitForTimeout(550);
    const entry = await page.evaluate(() => [
      Date.now(),
      p.r.returnUntil80,
      p.r.quickCampaign,
    ]);
    console.log("return", entry);
    assert.equal(entry[1] - entry[0], 7200000);
    assert.ok(entry[2]);
    await page.close({ runBeforeUnload: true });
    const back = await ctx.c.newPage();
    const { observe, touchUI } = require("../helpers");
    observe(back, ctx.errors);
    await back.clock.setFixedTime(entry[1] + 1000);
    await back.goto(ctx.base, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await back.waitForFunction(
      () =>
        typeof W !== "undefined" &&
        W.cam &&
        saves80.allowed() &&
        menu === "offlineReport",
      null,
      { timeout: 30000 },
    );
    const touch = await touchUI(back);
    await back.waitForTimeout(600);
    await touch.tapText("繼續冒險");
    await open({ page: back, ui: touch }, modes.returning);
    const expired = await back.evaluate(() => [
      p.r.returnUntil80,
      p.r.quickCampaign,
      $("content").innerText.includes("回歸 ×2"),
    ]);
    console.log("expired", expired);
    assert.deepEqual(expired, [entry[1], false, false]);
    assert.ok(
      await back.locator('#content [onclick="paceToggle()"]').isDisabled(),
    );
  }
  if (mode === "speed") {
    const btn = page.locator('#content [onclick="paceToggle()"]');
    if ((await btn.count()) && (await btn.isEnabled())) await ui.tap(btn);
    const data = await page.evaluate(() => [
      p.r.quickCampaign,
      $("content").innerText.includes("回歸"),
    ]);
    console.log(mode, data);
    assert.deepEqual(data, [false, true]);
  }
  if (mode === "rebirth") {
    await ui.tap('#content [onclick*="rebirth"]');
    await page.waitForTimeout(530);
    const msg = await page.locator("#askText80").innerText();
    await ui.tapText("確定");
    await page.waitForFunction(() => p.r.rebirth === 21, null, { polling: 40 });
    const row = await page.evaluate(() => [p.lv, p.r.rebirth, p.gear.length]);
    console.log(mode, msg, row);
    assert.deepEqual(row, [1, 21, 6]);
    assert.match(msg, /遞減|上限/);
  }
  if (mode === "tower") {
    const tick = await simulation(page);
    await tick(60);
    const row = await page.evaluate(() => [
      p.r.tower,
      W.lv,
      Math.max(...p.bag.map((a) => a.g)),
      Math.max(...p.bag.map((a) => a.l)),
    ]);
    console.log(mode, row);
    assert.ok(row[0] === 1 && row[2] === 0 && row[3] <= 6);
  }
  if (mode === "war") {
    await ui.tap('#content [onclick="launchGrand(0)"]');
    await page.waitForFunction(() => game?.grand);
    await simulation(page);
    const row = await page.evaluate(() => {
      for (let i = 0; i < 4000 && !game.ended; i++) step(0.05);
      const levels = p.lv - 450;
      return {
        ended: game.ended,
        t: game.t,
        levels,
        xp:
          levels * (280 + 95 * 450) +
          (95 * levels * (levels - 1)) / 2 +
          p.xp +
          p.r.pool80,
      };
    });
    console.log(mode, row);
    assert.ok(row.ended && row.xp > 0);
    assert.ok(
      row.xp / row.t < (280 + 95 * 110) * 0.04,
      "repeatable expedition pays over 144 enemy levels/hour",
    );
  }
  if (mode === "talent") {
    await ui.tapText("一鍵配點");
    await page.waitForTimeout(540);
    await ui.tap('#content [onclick="spreadTo(2)"]');
    await page.waitForTimeout(550);
    const row = await page.evaluate(() => [
      p.r.talentMode,
      W.stats.power,
      W.mobs.find((m) => m.boss)?.recommended,
    ]);
    console.log(mode, row);
    assert.equal(row[0], 2);
    assert.ok(row[2] > 0 && row[1] < row[2] * 2);
  }
  if (mode === "dispatch") {
    const rows = await page.evaluate(() => seasonStory80.map((a) => a[0]));
    console.log(mode, rows);
    assert.equal(rows.length, 14);
    assert.ok(rows.slice(1).every((v, i) => v - rows[i] <= 300));
  }
}
async function main() {
  const jobs = process.argv.slice(2);
  if (!jobs.length) jobs.push(...Object.keys(modes));
  async function worker() {
    while (jobs.length) {
      const mode = jobs.shift();
      const seed = structuredClone(require("../fixtures/natural450.json"));
      Object.assign(seed, {
        lv: mode === "tower" ? 2400 : 450,
        bag: [],
        xp: 0,
        auto: true,
      });
      Object.assign(seed.r, {
        afk: false,
        zone: mode === "talent" ? 25 : 0,
        rebirth: mode === "rebirth" ? 20 : 0,
        sovereignTier: 0,
        tower: 0,
      });
      seed.r.bossTime.fill(0);
      seed.gear = seed.gear.map((a) => ({ ...a, g: 8, l: 450, mod: a.i % 4 }));
      if (mode === "returning")
        Object.assign(seed.r, {
          day: 20261225,
          restThrough: 0,
          quickCampaign: false,
        });
      pin(seed.r, modes[mode]);
      try {
        await run((ctx) => check(ctx, mode), {
          seed,
          profile: [50, 30],
          epoch: Date.UTC(2026, 11, 28, 1),
        });
      } catch (e) {
        console.error(mode, e.stack.slice(0, 385));
        process.exitCode = 1;
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
}
if (require.main === module) main();
module.exports = { open, pin };
