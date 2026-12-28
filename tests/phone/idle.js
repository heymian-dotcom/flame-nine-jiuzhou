"use strict";
const { run } = require("./run");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
const wait = (page) => page.waitForTimeout(570);
async function panel(page, ui) {
  await page.waitForFunction(() => W.cam && saves80.allowed());
  await wait(page);
  if (await page.evaluate(() => menu === "refund80"))
    await ui.tapText("知道喇");
  await ui.tap("#hunt");
  await wait(page);
  await ui.tapText("4 時");
  await wait(page);
}
async function check({ page, ui, shot }, mode) {
  await panel(page, ui);
  const initial = await page.evaluate(() => {
    window.initialItems = [...p.gear, ...p.bag, ...p.r.depot];
    return [
      p.lv,
      p.bag.length,
      p.r.aidRecycle,
      p.r.aidCompact,
      p.r.idleOverflow80,
      p.r.aidMinutes,
    ];
  });
  console.log(mode, "initial", initial);
  if (mode === "450" && process.env.SHOT === "after") await shot("f4-panel");
  if (mode === "patrol" || mode === "route") {
    await ui.tapText("連刷");
    await wait(page);
    if (mode === "route") {
      await ui.tapText("路線");
      await wait(page);
      await ui.tap('#content button[onclick="setHuntMode(1)"]');
      await wait(page);
      await ui.tapText("出發巡獵");
      await wait(page);
      if (await page.evaluate(() => !!menu)) await ui.tapText("整理舊裝再開始");
    } else await ui.tapText(/^(開始|整理舊裝再開始)$/);
    await page.waitForTimeout(150);
    const tick = await simulation(page);
    await tick(600);
    const status = await page.evaluate(() => [
      menu,
      !!W.training?.patrol,
      W.training?.boss,
      p.r.counts.boss,
      W.training?.quarries,
      initialItems.filter(
        (a) => ![...p.gear, ...p.bag, ...p.r.depot].includes(a),
      ).length,
    ]);
    console.log(mode, status);
    assert.equal(status[0], "");
    assert.ok(status[1] && status[2] > 0);
    assert.equal(status[5], 0);
    return;
  }
  await ui.tapText(/^(開始掛機|整理舊裝再開始)$/);
  await page.waitForTimeout(500);
  if (mode === "450") await shot("f4");
  const begun = await page.evaluate(() => [
    menu,
    !!W.training?.assistant,
    $("toast").textContent,
    p.bag.length,
  ]);
  console.log(mode, "begin", begun);
  assert.ok(begun[1]);
  const tick = await simulation(page);
  for (let i = 0; i < 24; i++) {
    await tick(600);
    if (!(await page.evaluate(() => !!W.training))) break;
  }
  const result = await page.evaluate(() => {
    const all = [...p.gear, ...p.bag, ...p.r.depot];
    return {
      menu,
      receipt: p.r.aidReceipt,
      bag: p.bag.length,
      missing: initialItems.filter((a) => !all.includes(a)).length,
      zone: p.r.zone,
      top: grade80(Math.min(p.lv, zones[p.r.zone][1])),
      worn: p.gear.map((a) => a.g),
    };
  });
  console.log(mode, "finish", JSON.stringify(result));
  if (mode === "450" && process.env.SHOT === "after") await shot("f4-result");
  assert.equal(result.missing, 0);
  assert.equal(initial[4], false);
  assert.equal(initial[5], 4);
  assert.equal(result.menu, "aidReport");
  assert.deepEqual(result.receipt.slice(0, 2), [3, 14400]);
  assert.ok(result.receipt[4] > 1000 && result.receipt[9] > 0);
  assert.ok(result.worn.every((g) => g >= result.top));
}
async function main() {
  const cases = process.argv.slice(2);
  if (!cases.length)
    cases.push("150", "450", "1200", "patrol", "route", "empty", "overflow");
  async function worker() {
    while (cases.length) {
      const mode = cases.shift();
      const seed = structuredClone(
        require(
          "../fixtures/natural" +
            (["patrol", "route"].includes(mode) ? 1200 : Number(mode) || 450) +
            ".json",
        ),
      );
      if (mode === "empty") {
        seed.r.afk = false;
        seed.bag = [];
        seed.r.aidCompact = seed.r.aidRecycle = true;
      }
      if (mode === "overflow") {
        seed.bag = seed.bag.slice(0, 89).map((a) => ({ ...a, keep: true }));
        seed.r.idleOverflow80 = true;
        seed.r.afk = false;
        seed.gear = seed.gear.map((a) => ({ ...a, g: 6, l: 355, mod: 0 }));
      }
      try {
        await run(
          (ctx) => (mode === "overflow" ? overflow(ctx) : check(ctx, mode)),
          {
            seed,
            profile: [50, 30],
            init: () => {
              let seed = 311;
              Math.random = () =>
                (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) /
                4294967296;
            },
          },
        );
      } catch (e) {
        console.error(mode, e.stack.slice(0, 480));
        process.exitCode = 1;
      }
    }
  }
  await Promise.all([worker(), worker()]);
}
async function overflow({ page, ui }) {
  await panel(page, ui);
  await ui.tapText("開始掛機");
  await page.waitForTimeout(350);
  const tick = await simulation(page);
  await tick(600);
  const data = await page.evaluate(() => ({
    kills: W.training?.kills,
    picked: W.training?.picked,
    locked: p.bag.filter((a) => a.keep).length,
    levels: p.gear.map((a) => a.g),
    swaps: W.training?.swaps,
    old: [...p.bag, ...p.r.depot].filter(
      (a) => a.l === 355 && a.g === 6 && !a.keep,
    ).length,
  }));
  console.log("overflow", data);
  assert.equal(data.locked, 89);
  assert.ok(data.swaps > 0 && data.levels.every((g) => g > 6));
  assert.ok(data.old >= 6);
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
module.exports = { panel };
