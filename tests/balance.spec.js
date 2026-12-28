const { test, expect } = require("./helpers");
test("fixed region, recommended attacks, four boss patterns and crushing", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(() => {
    const original = JSON.stringify(p);
    function opponent(zone, level, rank) {
      Object.assign(p, JSON.parse(original));
      p.lv = level;
      p.r.job = 0;
      p.sound = false;
      let seed = 713;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      newMap("wild", "竹林", "meadow", zone);
      p.r.zone = 1;
      W.mobs = [];
      W.bossClock = 1e5;
      p.r.bossTime[1] = Date.now() + 1e7;
      const m = spawn(
        W.hero.x + 60,
        W.hero.y,
        0,
        rank >= 1,
        rank === 2,
        rank === 2 ? 1.1 : 1,
      );
      W.stats = worldStats();
      return m;
    }
    function blows80(rank, level) {
      const m = opponent(1, level, rank);
      let hits = 0;
      const initial = [m.max, m.atk];
      while (m.alive && hits < 25) {
        deal(m, W.stats.atk);
        hits++;
      }
      return [hits, initial];
    }
    function fight(level) {
      const m = opponent(1, level, 2),
        ratio = W.stats.power / m.recommended;
      keys.striking = true;
      p.r.afk = true;
      W.target = m;
      let time = 0;
      while (m.alive && time < 120) {
        fastForward(0.25);
        time += 0.25;
      }
      keys.striking = false;
      return { ratio, time, patterns: m.pattern80, crush: crushing80(m) };
    }
    const normal = blows80(0, 1),
      elite = blows80(1, 1),
      strong = blows80(0, 13);
    const fair = fight(1),
      crush = fight(13);
    const m = opponent(12, 1, 2);
    p.r.afk = false;
    W.hero.cd = 100;
    let death = 0;
    while (!W.dead && death < 45) {
      fastForward(0.05);
      death += 0.05;
    }
    return { normal, elite, strong, fair, crush, death };
  });
  console.log("DANGER", JSON.stringify(result));
  expect(result.normal[1]).toEqual(result.strong[1]);
  expect(result.normal[0]).toBeGreaterThanOrEqual(2);
  expect(result.normal[0]).toBeLessThanOrEqual(4);
  expect(result.elite[0]).toBeGreaterThanOrEqual(6);
  expect(result.elite[0]).toBeLessThanOrEqual(10);
  expect(result.strong[0]).toBe(1);
  expect(result.fair.ratio).toBeCloseTo(1, 1);
  expect(result.fair.patterns).toBeGreaterThanOrEqual(4);
  expect(result.fair.time).toBeGreaterThanOrEqual(45);
  expect(result.fair.time).toBeLessThanOrEqual(75);
  expect(result.crush.ratio).toBeGreaterThanOrEqual(2);
  expect(result.crush.time).toBeLessThanOrEqual(20);
  expect(result.crush.crush).toBe(true);
  expect(result.death).toBeLessThanOrEqual(40);
});
test("exact refunds, retained graduate records and reimport idempotence", async ({
  page,
  fastForward,
}) => {
  const values = await page.evaluate(() => {
    const q = fresh();
    Object.assign(q.r, {
      bless: 35,
      jewels: [31, 29, 33, 7, 1, 1],
      graduates: [3, 1, 1, 3, 0, 0],
      house: 22,
    });
    const before = [
      q.cash,
      q.r.tokens,
      q.r.ore,
      q.r.contribution,
      q.r.gem,
      q.r.kindness,
    ];
    settle80(q);
    const first = JSON.stringify(q);
    settle80(q);
    const r = q.r;
    const delta = [
      q.cash,
      r.tokens,
      r.ore,
      r.contribution,
      r.gem,
      r.kindness,
    ].map((v, i) => v - before[i]);
    return {
      delta,
      again: first === JSON.stringify(q),
      fields: [r.bless, r.jewels[0], r.jewels[2], r.house, ...r.graduates],
    };
  });
  expect(values.delta).toEqual([(441 + 484) * 3500, 20, 49, 86, 127, 24]);
  expect(values.again).toBe(true);
  expect(values.fields).toEqual([30, 30, 30, 20, 3, 1, 1, 3, 0, 0]);
});
test("XP pool cannot spill through two gates or be claimed by a practice win", async ({
  page,
  fastForward,
}) => {
  const rows = await page.evaluate(() => {
    p.lv = 199;
    p.xp = 0;
    const result = [];
    grantLevels(255);
    result.push([p.lv, p.xp, p.r.pool80]);
    gateWin80({ i: 0, heaven: true, personal: true, trial: true });
    gateWin80({ i: 0, heaven: true, personal: false });
    result.push([p.lv, p.xp, p.r.pool80]);
    gateWin80({ i: 0, heaven: true, personal: true });
    result.push([p.lv, p.xp, p.r.pool80]);
    gateWin80({ i: 1, heaven: true, personal: true });
    result.push([p.lv, p.xp, p.r.pool80]);
    return result;
  });
  expect(rows[0][0]).toBe(200);
  expect(rows[0][2]).toBeGreaterThan(0);
  expect(rows[1]).toEqual(rows[0]);
  expect(rows[2][0]).toBe(400);
  expect(rows[2][2]).toBeLessThan(rows[1][2]);
  expect(rows[3]).toEqual([454, 0, 0]);
});
test("gather remaining tasks, gear lock, independent travel and altar extraction", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    p.lv = 300;
    travel(1);
    p.r.bounty = 2;
    p.r.done = 3;
    guide("ore");
    const left = W.harvest;
    p.bag.push({ i: 0, g: 7, l: 300 });
    dungeon(0);
    const item = p.gear[0];
    swap(0);
    wearBest();
    const locked = p.gear[0] === item;
    const cleared = [];
    for (const type of ["spy", "brick"]) {
      enterEvent(type);
      p.r.afk = true;
      for (const m of W.mobs) m.alive = false;
      fastForward(36);
      cleared.push([W.carry, W.clear]);
      closePanel();
    }
    return { left, locked, cleared };
  });
  expect(data.left).toBe(1);
  expect(data.locked).toBe(true);
  expect(data.cleared).toEqual([
    [2, true],
    [1, true],
  ]);
});

test("hard voyages penalize three misses, dash obeys input, daily fatigue has a floor", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    p.lv = 1200;
    beginVoyage(0, 1, false);
    const v = W.voyage,
      m = v.b,
      h = W.hero;
    const attack = m.atk,
      left = (m.hp = Math.floor(m.max * 0.3));
    let dash, heal, mult;
    for (let i = 0; i < 3; i++) {
      initDanger(0, { x: 1152, y: 676 }, i, 1, false);
      if (!i) {
        const x = h.x,
          y = h.y;
        keys.axis = { dx: -1, dy: 0, speed: 0.8 };
        voyageDash();
        dash = [h.x - x, h.y - y];
        keys.axis = null;
      }
      W.dangers.fault = 1;
      W.dangers.time = W.dangers.duration - 0.01;
      advanceDanger(0.02);
      if (!i) {
        heal = (m.hp - left) / m.max;
        mult = m.atk / attack;
      }
    }
    series = { kind: "army" };
    const rewards = Array.from({ length: 22 }, () => chainReward80({}, 100));
    p.r.day -= 1;
    today();
    const reset = chainReward80({}, 100);
    series = null;
    return {
      dash,
      heal,
      mult,
      strikes: v.strikes,
      finished: v.closed,
      clear: W.clear,
      rewards,
      reset,
    };
  });
  expect(data.dash).toEqual([-300, 0]);
  expect(data.heal).toBeCloseTo(0.08, 4);
  expect(data.mult).toBeCloseTo(1.2);
  expect(data.strikes).toBe(3);
  expect(data.finished && data.clear).toBe(true);
  expect(data.rewards.slice(8, 11)).toEqual([100, 90, 80]);
  expect(data.rewards[21]).toBe(10);
  expect(data.reset).toBe(100);
});
test("fourteen dispatches open live encounters through the story journal", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    const result = [];
    if (
      gradeStarts80.some(
        (lv, i) => grade80(lv) !== i || (i && factors[i] <= factors[i - 1]),
      )
    )
      throw Error("non-monotonic tier");
    p.r.counts.boss = 1;
    for (const i of [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 7, 13, 0]) {
      closePanel();
      game = null;
      $("realm").hidden = false;
      travel(0);
      p.lv = seasonStory80[i][0];
      p.r.gate80 = Math.floor(p.lv / 200);
      storyBrief80(i);
      openStory80(i);
      result.push([i, W.type, !!(game||m21Battle), !!bridgeSession, !!menu]);
      if(m21Battle)m21Exit(false);
    }
    return result;
  });
  console.log("STORY80", JSON.stringify(data));
  expect(data.filter(([, type, g, b]) => type === "town" && !g && !b)).toEqual(
    [],
  );
});

test("convoy raiders, campaign and siege use their own region even after a large upgrade", async ({
  page,
  fastForward,
}) => {
  const readings = await page.evaluate(() => {
    const init = JSON.stringify(p);
    return [50, 1700].map((lv) => {
      Object.assign(p, JSON.parse(init));
      p.lv = lv;
      p.gear = p.gear.map((a) => ({ ...a, l: lv, g: grade80(lv) }));
      p.r.wayRush = true;
      game = null;
      mode = 1;
      start();
      const convoy = game.waybill;
      const stats = [convoy.unit, convoy.regionHP];
      game = null;
      mode = 0;
      start(true);
      stats.push(game.siege.unit, game.siege.regionHP);
      game = null;
      challengeArmy(0, 0);
      stats.push(game.grand.unit, game.grand.regionHP);
      return stats;
    });
  });
  expect(readings[0].every((x) => Number.isFinite(x) && x > 0)).toBe(true);
  expect(readings[1]).toEqual(readings[0]);
});

test("a slow veteran reload cannot dispatch a HUD click before realm.js arrives", async ({
  page,
}) => {
  let resume, entered;
  const blocked = new Promise((r) => (resume = r));
  const inFlight = new Promise((r) => (entered = r));
  await page.route(/\/realm\.js(?:\?|$)/, async (route) => {
    entered();
    await blocked;
    await route.continue();
  });
  const navigation = page.goto("/?hero=veteran");
  await inFlight;
  try {
    await page.locator("#wallet").waitFor({ state: "attached" });
    expect(
      await page.evaluate(() => [
        document.body.hasAttribute("inert"),
        typeof worldPanel,
      ]),
    ).toEqual([true, "undefined"]);
    const box = await page.locator("#wallet").boundingBox();
    expect(box).toBeTruthy();
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  } finally {
    resume();
    await navigation;
  }
  expect(
    await page.evaluate(() => [
      document.body.hasAttribute("inert"),
      typeof worldPanel,
    ]),
  ).toEqual([false, "function"]);
});
