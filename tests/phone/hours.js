"use strict";
const { run } = require("./run");
const { open, pin } = require("./economy");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
const routes = {
  wild: [""],
  campaign: ["十國戰事", "launchGrand(0)"],
  defence: ["十國戰事", "launchGrand(1)"],
  throne: ["皇城爭帝", "launchGrand(2)"],
  clan: ["幫會", "cityPanel(0)", "launchGrand(3,0)"],
  freight: ["幫會", "launchGrand(4)"],
  siege: ["王城會戰", "startSiege()"],
  tower: ["通天塔"],
  arena: ["比武擂台"],
  guild: ["家族", "enterEvent('guild')"],
  omen: ["七曜試煉", "startOmen()"],
  dungeon: ["秘境副本", "dungeon(0)"],
  sanctum: ["封魔台", "sanctumDetail(0)", "startSanctum(0)"],
  spy: ["敵境行動", "startStreet(", 0],
  brick: ["敵境行動", "startStreet(", 1],
  raid: ["敵境行動", "startStreet(", 2],
};
const campaign = ["campaign", "defence", "throne", "clan", "freight", "siege"];
function fixture(lv, mode) {
  const seed = structuredClone(require("../fixtures/natural450.json"));
  const g = { 150: 4, 450: 8, 1000: 13, 1800: 19 }[lv];
  assert.ok(g);
  seed.auto = true;
  seed.speed = 1;
  seed.lv = lv;
  seed.xp = 0;
  seed.bag = [];
  seed.gear = seed.gear.map((a, i) => ({ i, g, l: lv, mod: i % 4 }));
  seed.forge.fill(Math.min(30, Math.floor(lv / 10)));
  const r = seed.r,
    first = Math.min(160, Math.floor(lv * 0.33)),
    n = Math.round((lv - first) / 2);
  Object.assign(r, {
    gate80: Math.floor(lv / 200),
    job: 0,
    rebirth: 0,
    afk: false,
    zone: 0,
    talentMode: 2,
    talent: [n, lv - first - n, Math.ceil(first / 2), Math.floor(first / 2)],
    pool80: 0,
    sovereignTier: 0,
    siegeTier: 0,
    clan: 1,
    guild: 6,
    origin: 0,
    enemies: 1,
    eastOrigin: 0,
    master: 0,
    tower: Math.floor(lv / 1.55) - 1,
    arena: Math.floor(lv / 4) - 1,
    autoEquip: true,
    run: null,
    hard: 0,
  });
  r.crowned[0] = 1;
  r.vassals.fill(0);
  r.vassals[2] = r.vassals[3] = r.vassals[4] = 1;
  r.mastery[0] = Math.min(lv * 24, 5000);
  r.bossTime.fill(0);
  if (process.env.EDICT) {
    r.policy = 2;
    r.policyEnd = r.minutes * 60 + 1200;
    r.pathMarks.fill(255);
  }
  if (mode !== "wild") pin(r, routes[mode][0]);
  return seed;
}
async function hour(ctx, lv, mode, horizon) {
  const { page, ui } = ctx;
  const [label, ...actions] = routes[mode];
  let elapsed = 0,
    runs = 0;
  try {
    if (label) await open(ctx, label === "敵境行動" ? "王都行動" : label);
    const tick = await simulation(page);
    async function press(sel, index = 0) {
      await tick(0.62);
      const loc = page.locator(sel).nth(index);
      await ui.tap(loc);
      await page.waitForTimeout(50);
    }
    if (!label) {
      await press("#hunt");
      await tick(0.6);
      await ui.tapText("4 時");
      await tick(0.6);
      await ui.tapText("開始掛機");
    }
    for (const a of actions)
      if (typeof a === "string")
        await press(
          '#content button[onclick*="' + a + '"]',
          typeof actions[1] === "number" ? actions[1] : 0,
        );
    const initialMarks = await page.evaluate(() => p.r.pathMarks.slice());
    const war = campaign.includes(mode);
    const f = ui.f;
    while (elapsed < horizon - 0.01) {
      let finger;
      if (
        mode === "dungeon" &&
        (await page.evaluate(() => !menu && W.room === 4))
      ) {
        finger = await f.point("#realm .strikeKey", 1);
        await f.start(finger);
      }
      const state = await page.evaluate(
        ({ left, war }) => {
          let dt = 0;
          if (war) {
            if (!game || game.ended || menu) return { dt, menu };
            while (dt < left - 0.0001 && !game.ended) {
              const stepTime = Math.min(0.05, left - dt);
              step(stepTime * game.speed);
              dt += stepTime;
            }
            fastForward(dt);
          } else {
            if (menu || W.type === "town") return { dt, menu };
            while (dt < left - 0.001 && !menu) {
              let t = Math.min(0.25, left - dt);
              fastForward(t);
              dt += t;
            }
          }
          return {
            dt,
            menu,
            type: W.type,
            lv: p.lv,
            ended: war ? game.ended : W.clear,
          };
        },
        { left: horizon - elapsed, war },
      );
      if (finger) await f.end(finger);
      assert.ok(state.dt > 0, JSON.stringify({ mode, elapsed, state }));
      elapsed += state.dt;
      if (!state.menu && !state.ended) break;
      runs++;
      if (elapsed >= horizon - 0.01) break;
      if (mode === "omen" && state.menu === "pass")
        await press('#content button[onclick*="openOmen()"]');
      if (state.menu === "coach80") {
        await press('#content button[onclick*="p.r.afk=false"]');
        continue;
      }
      const sel = war
        ? '[onclick^="launchGrand("],[onclick="startSiege()"]'
        : '[onclick^="nextRoom("],[onclick^="dungeon("],[onclick^="climb("],[onclick^="startStreet("],[onclick^="enterEvent("],[onclick^="startSanctum("],[onclick="startOmen()"]';
      await press(
        sel
          .split(",")
          .map((x) => "#content button" + x)
          .join(","),
      );
    }
    const result = await page.evaluate(
      ({ lv, initialMarks }) => {
        const n = p.lv - lv;
        const total =
          n * (280 + 95 * lv) + (95 * n * (n - 1)) / 2 + p.xp + p.r.pool80;
        const journeyLevels = p.r.pathMarks.reduce((sum, mask, i) => {
          const fresh = (mask & ~initialMarks[i])
            .toString(2)
            .replace(/0/g, "").length;
          return sum + fresh * (i ? 6 : 3);
        }, 0);
        // The upper bound check always uses total, including journey awards.
        return {
          total,
          journeyLevels,
          level: p.lv,
          gate: p.r.gate80,
          zone: p.r.zone,
        };
      },
      { lv, initialMarks },
    );
    const row = { mode, lv, elapsed: Math.round(elapsed), runs, ...result };
    console.log(JSON.stringify(row));
    assert.equal(row.elapsed, horizon);
    if (process.env.EDICT)
      assert.ok(
        row.total <= horizon * 500,
        "國探令 bonus bypasses combat timing " + JSON.stringify(row),
      );
    assert.ok(row.total > 0, JSON.stringify(row));
    return row;
  } catch (e) {
    console.error(
      mode,
      await page.evaluate(() => [
        menu,
        W.type,
        $("content").innerText.slice(-180),
      ]),
    );
    throw e;
  }
}
async function main() {
  const lv = +process.argv[2] || 450;
  const modes =
    process.argv.length > 3 ? process.argv.slice(3) : Object.keys(routes);
  const q = modes.slice(),
    rows = [],
    errors = [];
  async function worker() {
    while (q.length) {
      const mode = q.shift();
      try {
        const row = await run(
          (ctx) => hour(ctx, lv, mode, +process.env.SECONDS_TO_PLAY || 3600),
          { profile: [50, 30], seed: fixture(lv, mode) },
        );
        rows.push(row);
      } catch (e) {
        errors.push(e.message);
        console.error(mode, e.stack.slice(0, 260));
      }
    }
  }
  await Promise.all(Array.from({ length: +process.env.WORKERS || 2 }, worker));
  assert.deepEqual(errors, []);
  if (modes.length === Object.keys(routes).length) {
    for (const row of rows) {
      const other = rows
        .filter((x) => x !== row)
        .map((x) => x.total)
        .sort((a, b) => a - b);
      const median =
        (other[Math.floor((other.length - 1) / 2)] +
          other[Math.floor(other.length / 2)]) /
        2;
      assert.ok(row.total <= 1.6 * median, JSON.stringify({ row, median }));
    }
  }
}
if (require.main === module) main();
module.exports = { hour, fixture, routes };
