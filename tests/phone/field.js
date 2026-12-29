"use strict";
const { run } = require("./run");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
const cases = [1, 4, 9, 13, 25, 38, 45, 53, 65, 68];
const jobs = process.env.JOBS?.split(",").map(Number) || [0, 1, 2, 3, 4, 5];
async function matrix({ page, ui }, z) {
  await page.waitForFunction(() => W.cam && W.mobs.some((m) => m.boss));
  await simulation(page);
  const meta = await page.evaluate((z) => {
    window.testLayout80 = W.mobs.map((m) => ({ ...m }));
    window.testHero80 = { ...W.hero };
    window.testProfile80 = structuredClone(p);
    let lv = z === 68 ? 2400 : zones[z][1];
    let g = gradeStarts80.findLastIndex((n) => n <= lv);
    return { lv, g };
  }, z);
  const rows = [];
  for (const load of [0, 1, 2])
    for (const job of jobs) {
      const start = await page.evaluate(
        ({ load, job, lv, g }) => {
          Object.assign(p, structuredClone(testProfile80));
          const first = Math.min(160, Math.floor(lv * 0.33)),
            n = Math.round((lv - first) / 2);
          p.r.talent = load
            ? [n, lv - first - n, Math.ceil(first / 2), Math.floor(first / 2)]
            : [0, 0, 0, 0];
          p.forge.fill(load === 2 ? 30 : 0);
          Object.assign(p.r, { afk: false, job, lesson80: 15 });
          p.r.mastery[job] = Math.min(5000, lv * 24);
          p.gear = p.gear.map((a, i) => ({
            i,
            g,
            l: lv,
            mod: g >= 3 ? i % 4 : null,
          }));
          p.lv = lv;
          const h = { ...testHero80 },
            b = { ...testLayout80.find((m) => m.boss) };
          Object.assign(W, {
            relicClock: 4,
            shield: 0,
            buff: 0,
            kitEffects: [],
            strikes: [],
            recovery: null,
            bufferedAction: null,
            hitStops: [],
            corpses: [],
            bossFall: null,
            fallRewards: [],
            hero: h,
            dead: 0,
            target: null,
            to: null,
            aim: null,
            manual: 0,
            clear: false,
            companions: [],
            warnings: [],
            mobs: [b],
            fieldDanger: null,
            riftNext: 1.35,
            riftClock: 0,
          });
          W.cool.fill(0);
          Object.assign(b, {
            x: h.x + 62,
            y: h.y,
            alive: true,
            hp: b.max,
            pattern80: 0,
            next: 2.1,
          });
          b.home = { x: b.x, y: b.y };
          h.cd = 0;
          h.hp = 1e12;
          let s = 8317;
          Math.random = () =>
            (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
          fastForward(0.05);
          h.hp = W.stats.hp;
          const a = W.stats;
          window.testFoe80 = b;
          window.preKill80 = structuredClone(p);
          return {
            lv,
            job,
            load,
            power: a.power,
            ratio: +(a.power / b.recommended).toFixed(3),
            atk: a.atk,
            hp: a.hp,
            cd: a.cd,
            crit: a.crit,
            enemy: b.max,
          };
        },
        { ...meta, job, load },
      );
      let finish;
      const test = async () => {
        finish = await page.evaluate((weak) => {
          p.r.afk = !weak;
          let t = 0;
          while (testFoe80.alive && !W.dead && t < 95 && !menu) {
            fastForward(0.05);
            t += 0.05;
          }
          return {
            t: +t.toFixed(2),
            dead: !!W.dead,
            kill: !testFoe80.alive,
            patterns: testFoe80.pattern80,
            menu,
          };
        }, start.ratio < 0.7);
      };
      if (start.ratio < 0.7) await test();
      else await ui.holdAttackAnd(test);
      const blows = [];
      if (start.ratio >= 0.7) {
        await ui.holdAttackAnd(async () => {
          blows.push(
            ...(await page.evaluate(() => {
              const values = [];
              for (const elite of [false, true]) {
                // A boss kill can grant levels, gear and skill mastery. Measure each
                // opponent against the same pre-combat build, without a queued swing.
                Object.assign(p, structuredClone(preKill80));
                const m = {
                  ...testLayout80.find((a) => !a.boss && a.elite === elite),
                };
                const h = { ...testHero80 };
                Object.assign(W, {
                  relicClock: 4,
                  shield: 0,
                  buff: 0,
                  kitEffects: [],
                  strikes: [],
                  recovery: null,
                  bufferedAction: null,
                  hitStops: [],
                  corpses: [],
                  bossFall: null,
                  fallRewards: [],
                  hero: h,
                  mobs: [m],
                  dead: 0,
                  companions: [],
                  warnings: [],
                  fieldDanger: null,
                  target: null,
                  manual: 0,
                });
                p.r.afk = false;
                Object.assign(m, {
                  x: h.x + 60,
                  y: h.y,
                  hp: m.max,
                  alive: true,
                  stun: 100,
                });
                m.home = { x: m.x, y: m.y };
                h.cd = 0;
                h.hp = W.stats.hp;
                W.cool.fill(0);
                let hits = 0;
                for (let n = 0; n < 220 && m.alive; n++) {
                  const cd = h.cd;
                  fastForward(0.05);
                  if (h.cd > cd) hits++;
                }
                values.push(m.alive ? Infinity : hits);
              }
              return values;
            })),
          );
        });
      }
      const row = { ...start, ...finish, blows };
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  return rows;
}
async function measure({ page, ui }, z) {
  await page.evaluate(() => {
    let s = 517;
    Math.random = () =>
      (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  const tick = await simulation(page);
  await ui.tap("#hunt");
  await tick(0.6);
  await ui.tapText("4 時");
  await tick(0.6);
  await ui.tapText(/^(開始掛機|整理舊裝再開始)$/);
  await tick(600);
  return page.evaluate(() => ({
    lv: p.lv,
    job: p.r.job,
    kills: W.training?.kills,
    dead: W.dead,
    xp: W.training?.xp,
    zone: p.r.zone,
    rec: W.mobs[0].recommended,
    power: W.stats.power,
  }));
}
async function main() {
  const speed = !!process.env.RATES;
  const q = (
    process.argv.length > 2 ? process.argv.slice(2).map(Number) : cases
  ).flatMap((z) => (speed ? jobs : [0]).map((job) => ({ z, job })));
  const out = [];
  async function worker() {
    while (q.length) {
      const { z, job } = q.shift();
      const seed = structuredClone(require("../fixtures/natural1200.json"));
      seed.lv = z >= 54 ? 2400 : 1200;
      seed.r.afk = false;
      seed.r.zone = z;
      seed.r.bossTime.fill(0);
      seed.bag = [];
      seed.r.job = job;
      seed.r.mastery[job] = 5000;
      if (speed) {
        seed.r.talentMode = 2;
        seed.r.talent = [520, 520, 80, 80];
        seed.forge.fill(30);
        seed.gear = seed.gear.map((a, i) => ({
          i,
          g: 14,
          l: 1200,
          mod: i % 4,
        }));
      }
      const result = await run((ctx) => (speed ? measure : matrix)(ctx, z), {
        seed,
        profile: [50, 30],
      });
      if (speed) {
        console.log(JSON.stringify(result));
        out.push(result);
      } else out.push(...result);
    }
  }
  await Promise.all(Array.from({ length: +process.env.WORKERS || 2 }, worker));
  if (speed) {
    const rates = out.map((a) => a.kills);
    assert.ok(
      Math.min(...rates) > 0 && Math.max(...rates) / Math.min(...rates) <= 1.15,
    );
    return;
  }
  assert.equal(
    out.length,
    (process.argv.length > 2 ? process.argv.length - 2 : cases.length) *
      jobs.length *
      3,
  );
  for (const r of out) {
    assert.ok(
      Number.isFinite(r.ratio) && r.ratio > 0 && r.t > 0,
      JSON.stringify(r),
    );
    if (r.load === 2 && r.lv >= 300)
      assert.ok(r.ratio >= 0.85 && r.ratio <= 1.15, JSON.stringify(r));
    if (r.ratio < 0.7) assert.ok(r.dead && r.t <= 40, JSON.stringify(r));
    else if (r.ratio >= 2)
      assert.ok(r.blows[0] === 1 && r.kill && r.t <= 20, JSON.stringify(r));
    else if (Math.abs(r.ratio - 1) <= 0.15)
      assert.ok(
        r.blows[0] >= 2 &&
          r.blows[0] <= 4 &&
          r.blows[1] >= 6 &&
          r.blows[1] <= 10 &&
          r.kill &&
          r.t >= 45 &&
          r.t <= 75 &&
          r.patterns >= 4,
        JSON.stringify(r),
      );
    else {
      // Between the three specified power bands, still require a full fight
      // and completed normal and elite samples. Report timings individually.
      assert.ok(
        r.kill &&
          !r.dead &&
          r.patterns >= 4 &&
          r.blows.length === 2 &&
          r.blows.every((n) => n > 0),
        JSON.stringify(r),
      );
    }
  }
}
main();
