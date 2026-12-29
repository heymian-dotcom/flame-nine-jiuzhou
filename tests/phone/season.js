"use strict";
// Each day is a new page using the previous day's browser storage.
// Only time is accelerated. Movement, menu actions and attacks go through CDP.
const { run } = require("./run");
const { simulation, observe, touchUI } = require("../helpers");
const assert = require("node:assert/strict");
const epoch = Date.UTC(2026, 11, 1, 1);
const seeds = [1461, 3881, 7403, 8879, 9901];
async function day(ctx, d, job, seed, profile) {
  const { c, base, errors } = ctx;
  const page = d === 1 ? ctx.page : await c.newPage();
  if (d !== 1) {
    observe(page, errors);
    await page.clock.setFixedTime(epoch + (d - 1) * 86400000);
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 60000 });
  }
  await page.waitForFunction(
    () =>
      typeof W !== "undefined" &&
      W.cam &&
      saves80.allowed() &&
      typeof menu !== "undefined",
    null,
    { timeout: 35000 },
  );
  const tick = await simulation(page),
    ui = await touchUI(page);
  await page.evaluate(
    ({ s, job, d }) => {
      Math.random = () =>
        (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
      if (d === 1) p.r.job = job;
    },
    { s: seed + d, job, d },
  );
  const log = (...a) => {
    if (process.env.TRACE) console.error(...a);
  };
  async function tap(target) {
    await tick(0.55);
    if (target === "確定" || String(target).includes("一鍵強化"))
      await page.waitForTimeout(510);
    const current = await page.evaluate(() => menu);
    log(d, current, target);
    try {
      if (typeof target === "string" && target.startsWith("#"))
        await ui.tap(target);
      else await ui.tapText(target);
      await page.waitForTimeout(55);
    } catch (e) {
      console.error(
        await page.evaluate(() => [menu, $("content").innerText.slice(-430)]),
      );
      throw e;
    }
  }
  const close = async () => {
    for (let i = 0; i < 3 && (await page.evaluate(() => !!menu)); i++)
      await tap("#content .close");
    assert.equal(await page.evaluate(() => menu), "");
  };
  const stats = () =>
    page.evaluate(() => ({
      lv: p.lv,
      gate: p.r.gate80,
      zone: p.r.zone,
      offline: p.r.idleNotice80[5],
      xp: p.xp,
      pool: p.r.pool80,
      days: p.r.day,
      claims: p.r.claimed.length,
      minutes: p.r.dailyMinutes,
      bag: p.bag.length,
      depot: p.r.depot.length,
      smelted: p.r.smeltCount,
      // Both new equipment to collect and a fresh field with its own boss
      // are visible objectives even between two dispatches.
      targets:
        gradeStarts80.filter((lv) => lv <= p.lv).length +
        zones.slice(1).filter((z) => z[1] <= p.lv).length +
        p.r.gate80 +
        seasonStory80.filter(
          ([lv], i) =>
            p.lv >= lv &&
            (i < 2
              ? !!(p.r.counts.boss || p.r.counts.dungeon || p.r.bridgeVictories)
              : p.r.gate80 >= Math.floor(lv / 200)),
        ).length,
      job: p.r.job,
      talent: p.r.talent,
      forge: p.forge,
      gear: p.gear.map((a) => a.g),
      kills: p.kills,
      playing: !!W.training,
      menu,
      rate: p.r.idleRate80,
    }));
  const before = await stats();
  log(before);
  if (d > 1) {
    assert.equal(before.menu, "offlineReport");
    await tap("繼續冒險");
  }
  assert.equal(before.job, job);
  if (d === 1 && profile !== "idle") {
    await tap("#paths80");
    await tap("角色");
    await tap("天賦");
    await tap("一鍵配點");
    await tap('#content [onclick="spreadTo(2)"]');
    await close();
  }
  async function forge() {
    if (
      await page.evaluate(() => p.forge.every((v) => v === 30) || p.cash < 750)
    )
      return;
    await tap("#paths80");
    await tap("角色");
    await tap("鍛造");
    for (let i = 0; i < 6; i++) {
      if (
        !(await page
          .locator('#content [onclick="batchForge()"]:enabled')
          .count())
      )
        break;
      const prior = await page.evaluate(() => p.forge.join(","));
      await tap(/^一鍵強化/);
      await page.locator("dialog[open]").waitFor({ state: "visible" });
      await tap("確定");
      await page.waitForFunction(
        (v) =>
          !document.querySelector("dialog[open]") && p.forge.join(",") !== v,
        prior,
        { polling: 30 },
      );
    }
    await close();
  }
  async function train(sec) {
    if (profile !== "idle" && (await page.evaluate(() => p.bag.length >= 30))) {
      await tap("#paths80");
      await tap("背包");
      const sell = page.locator('#content [onclick="recycle()"]');
      if (await sell.isEnabled()) await tap("回收舊裝");
      // A player can also turn outdated collection pieces into steel.
      // The standard recycler deliberately retains different high grades.
      if (await page.evaluate(() => p.bag.length > 63)) {
        await tap('#content [onclick="smithPanel()"]');
        await tap("熔裝");
        for (let slot = 0; slot < 6; slot++) {
          if (slot)
            await tap(
              '#content .atlasTabs [onclick="smeltPanel(' + slot + ')"]',
            );
          for (let count = 0; count < 90; count++) {
            const scrap = await page.evaluate((i) => {
              const b = Array.from(
                document.querySelectorAll('#content [onclick^="smeltOne("]'),
              );
              const n = b.findIndex((row) => {
                const a =
                  p.bag[Number(row.getAttribute("onclick").split(",")[1])];
                return a && !a.keep && a.g < p.gear[i].g && a.l < p.gear[i].l;
              });
              return n < 0
                ? null
                : [b[n].getAttribute("onclick"), p.bag.length];
            }, slot);
            if (!scrap) break;
            await tap('#content [onclick="' + scrap[0] + '"]');
            await page.locator("dialog[open]").waitFor({ state: "visible" });
            await tick(0.55);
            await ui.tapText("確定");
            await page.waitForFunction(
              (n) => p.bag.length === n - 1,
              scrap[1],
              { polling: 40 },
            );
          }
        }
      }
      await close();
    }
    await tap("#hunt");
    await tap("4 時");
    await tap(/^(開始掛機|整理舊裝再開始)$/);
    assert.ok((await stats()).playing, JSON.stringify(await stats()));
    const used = await page.evaluate(
      ({ sec, idle }) => {
        let i = 0;
        while (
          i < sec &&
          W.training &&
          !menu &&
          (idle || p.lv < (p.r.gate80 + 1) * 200 || p.r.gate80 === 12)
        ) {
          const t = Math.min(5, sec - i);
          fastForward(t);
          i += t;
        }
        return i;
      },
      { sec, idle: profile === "idle" },
    );
    log("after hunt", used, await stats());
    if ((await stats()).playing) {
      await tap("#hunt");
      await tap("我接手");
    }
    await close();
    return used;
  }
  async function gate() {
    await tap("#paths80");
    await tap("遊戲設定");
    await tap("升級路線");
    await tap("立即挑戰");
    assert.ok(await page.evaluate(() => !!W.voyage?.heaven));
    let t = 0;
    const f = ui.f,
      h = await f.point("#realm .strikeKey", 1);
    await f.start(h);
    try {
      while (t < 230) {
        const state = await page.evaluate(() => {
          let ticks = 0;
          while (!W.dangers && !W.clear && !menu && ticks < 30) {
            fastForward(0.05);
            ticks++;
          }
          const d = W.dangers,
            hero = W.hero;
          const q = d && towardSpot(d);
          return {
            done: W.clear || !!menu,
            danger: !!d,
            dx: q ? q.x - hero.x : 0,
            dy: q ? q.y - hero.y : 0,
            ticks,
            speed: W.stats.speed,
            slot:
              hero.hp < W.stats.hp * 0.6 && !W.cool[3]
                ? 3
                : !W.cool[2]
                  ? 2
                  : -1,
          };
        });
        t += state.ticks * 0.05;
        if (state.done) break;
        const len = Math.hypot(state.dx, state.dy);
        if (state.danger && len > 14) {
          const dir = await f.point(
            "#realm .direction",
            2,
            (44 * state.dx) / len,
            (44 * state.dy) / len,
          );
          await f.start(h, dir);
          const dt = Math.min(0.35, Math.max(0.05, len / state.speed));
          await tick(dt);
          t += dt;
          await f.end(dir);
        } else if (state.danger) {
          await tick(0.2);
          t += 0.2;
        } else if (state.slot >= 0) {
          const button = await f.point(
            '#hotbar [data-slot="' + state.slot + '"]',
            2,
          );
          await f.start(h, button);
          await f.end(button);
        }
      }
    } finally {
      await f.end(h);
    }
    for (let i = 0; i < 45 && !(await page.evaluate(() => !!menu)); i++)
      await tick(0.1);
    assert.equal(await page.evaluate(() => menu), "courtResult");
    log("gate", t, await stats());
    for (
      let i = 0;
      i < 3 && (await page.evaluate(() => menu === "courtResult"));
      i++
    ) {
      await tick(0.8);
      await page.waitForTimeout(510);
      await tap('#content [onclick="leaveVoyage()"]');
      await page.waitForTimeout(100);
    }
    assert.equal(await page.evaluate(() => menu), "");
    return t;
  }
  const limit = profile === "active" ? 10800 : 9000;
  let spent = 0,
    attempts = 0;
  while (spent < limit - 0.01) {
    const state = await stats();
    if (
      profile !== "idle" &&
      state.lv >= (state.gate + 1) * 200 &&
      state.gate < 12
    ) {
      assert.ok(++attempts < 6, "gate stalled " + JSON.stringify(state));
      await forge();
      spent += await gate();
    } else {
      const sec = Math.min(
        limit - spent,
        profile !== "idle" && state.forge.some((n) => n < 30) ? 1800 : limit,
      );
      const used = await train(sec);
      assert.ok(used > 0, "stalled " + JSON.stringify(await stats()));
      spent += used;
      if (profile !== "idle") await forge();
    }
  }
  if (profile !== "idle") {
    await tap("#paths80");
    await tap("每日");
    await tap("一鍵領賞");
    await close();
  }
  const row = {
    d,
    profile,
    seed,
    attempts,
    seconds: spent,
    offlineXP: before.offline,
    ...(await stats()),
  };
  console.log(JSON.stringify(row));
  assert.ok(row.minutes >= (limit / 60) * 0.95);
  if (profile !== "idle") {
    assert.ok(row.claims > 0);
    assert.ok(row.forge.some((n) => n > 0));
    assert.ok(row.talent.reduce((a, b) => a + b, 0) >= row.lv - 1);
  }
  await page.close({ runBeforeUnload: true });
  return row;
}
async function simulate(job, seed, profile = "normal", days = 21) {
  return run(
    async (ctx) => {
      const rows = [];
      for (let d = 1; d <= days; d++)
        rows.push(await day(ctx, d, job, seed, profile));
      return rows;
    },
    { profile: [50, 30], epoch },
  );
}
if (require.main === module)
  simulate(
    +process.argv[2] || 0,
    +process.argv[3] || 1461,
    process.argv[4],
    +process.argv[5] || 21,
  );
module.exports = { simulate, seeds };
