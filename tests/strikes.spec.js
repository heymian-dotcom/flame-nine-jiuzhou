const { test, expect, ready, simulation } = require("./helpers");
const reference = require("./fixtures/dps-72.json");
const simulate = require("./dummy");
function spar() {
  window.reset80 = (job = 0, boss = false, elite = false, range = 62) => {
    Object.assign(p.r, { job, afk: false });
    p.lv = 120;
    newMap("town", "木樁", "village", 120);
    const h = W.hero;
    const m = spawn(h.x + range, h.y, 0, elite, boss);
    W.target = m;
    W.stats = worldStats();
    m.hp = m.max = 1e9;
    m.stun = 100;
    m.atk = 0;
    W.time = 0;
    keys.striking = true;
    return m;
  };
}
test("7.2 reference damage, six jobs × manual and automatic for 60 seconds", async ({
  page,
  fastForward,
}) => {
  const results = await page.evaluate(simulate);
  expect(results.length).toBe(12);
  const errors = results.map(({ job, manual, total }, i) => {
    expect([job, manual]).toEqual([reference[i].job, reference[i].manual]);
    return Math.abs(total / reference[i].total - 1);
  });
  console.log("DPS maximum relative error", Math.max(...errors));
  expect(Math.max(...errors)).toBeLessThan(0.03);
});
test("60 Hz wall clock includes manual hit stop without lowering DPS", async ({
  page,
  fastForward,
}) => {
  const baseline = require("./fixtures/dps-72-wall.json");
  const current = await page.evaluate(simulate, true);
  const errors = current.map((v, i) =>
    Math.abs(1 - v.total / baseline[i].total),
  );
  expect(errors).toHaveLength(12);
  console.log("DPS at 60Hz maximum relative error", Math.max(...errors));
  expect(Math.max(...errors)).toBeLessThan(0.03);
});
test("contact pose and damage agree frame by frame for every combo step and attack skill", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  const data = await page.evaluate(() => {
    const rows = [];
    for (let job = 0; job < 6; job++) {
      for (let i = -1; i < 3; i++)
        for (let n = 1; n <= (i < 0 ? (job === 3 ? 4 : 3) : 1); n++) {
          const m = reset80(job);
          if (n > 1)
            blows.set(W.hero, { at: -0.3, step: n - 1, life: 0.2, slot: -1 });
          if (i < 0) approachTarget(m, 0);
          else worldCast(i);
          const a = blows.get(W.hero);
          // Isolate the current swing from the next basic attack. The
          // spirit also attacks on frame 1, so measure only this move's
          // actual damage, not the companion hit on the same target.
          W.hero.cd = 1;
          const original = deal;
          let applied = false;
          deal = (u, amount, hero = true) => {
            const before = u.hp;
            original(u, amount, hero);
            if (resolvingStrike?.pose === a && u === m && u.hp < before)
              applied = true;
          };
          W.target = null;
          keys.striking = false;
          let pose = -1,
            damage = -1;
          for (let f = 0; f <= 20; f++) {
            if (
              pose < 0 &&
              visibleStroke(W.hero, W.time) === a &&
              posePhase(a, W.time) >= 1
            )
              pose = f;
            if (damage < 0 && applied) damage = f;
            if (pose >= 0 && damage >= 0) break;
            worldStep(1 / 60);
          }
          deal = original;
          rows.push({
            job,
            i,
            n,
            pose,
            damage,
            delay: a.contact,
            step: a.step,
          });
        }
    }
    return rows;
  });
  expect(data).toHaveLength(37);
  for (const row of data) {
    const { job, i, n, pose, damage, delay, step } = row;
    const want =
      job === 0
        ? i < 0
          ? [0.11, 0.1, 0.18][n - 1]
          : 0.161
        : job === 3
          ? i < 0
            ? [0.07, 0.06, 0.07, 0.11][n - 1]
            : 0.11
          : 0.08;
    expect(delay, JSON.stringify(row)).toBeCloseTo(want, 5);
    expect(step).toBe(i < 0 ? n : 0);
    expect(damage, JSON.stringify(row)).toBeGreaterThan(0);
    expect(pose).toBeGreaterThan(0);
    expect(Math.abs(damage - pose), JSON.stringify(row)).toBeLessThanOrEqual(1);
  }
});
test("dodge after windup, ranged flight, shield and immunity", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  const value = await page.evaluate(() => {
    const m = reset80();
    worldCast(0);
    m.x += 650;
    keys.striking = false;
    W.target = null;
    fastForward(0.22);
    const f = reset80(1, false, false, 180);
    worldCast(1);
    const delay = blows.get(W.hero).contact;
    const g = reset80(2, false, false, 335);
    worldCast(2);
    const cap = blows.get(W.hero).contact;
    const d = reset80(0, true, true);
    d.demon = true;
    W.trial = { guards: [{ alive: true }] };
    approachTarget(d, 0);
    W.target = null;
    keys.striking = false;
    W.time = 0.15;
    resolveStrikes(0.15);
    return [m.hp === m.max, delay, cap, d.hp === d.max, d.staggerUntil ?? 0];
  });
  expect(value).toEqual([true, 0.2, 0.26, true, 0]);
});
test("knockback decays, elites resist and a boss briefly stops", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  const values = await page.evaluate(() => {
    const out = [];
    for (const [boss, elite] of [
      [false, false],
      [false, true],
      [true, true],
    ]) {
      const m = reset80(0, boss, elite);
      const x = m.x;
      blows.set(W.hero, { at: -0.3, step: 2, life: 0.2, slot: -1 });
      approachTarget(m, 0);
      keys.striking = false;
      W.target = null;
      fastForward(0.2);
      const stun = (m.staggerUntil || 0) - W.time;
      const before = m.cd;
      thinkMob(m, 0.01);
      const still = before === m.cd;
      fastForward(0.4);
      out.push([m.x - x, stun, still]);
    }
    return out;
  });
  expect(values[0][0]).toBeGreaterThanOrEqual(50);
  expect(values[1][0] / values[0][0]).toBeCloseTo(0.4, 3);
  expect(values[2][0]).toBe(0);
  expect(values[2][1]).toBeCloseTo(0.09, 5);
  expect(values[2][2]).toBe(true);
});
test("death remains drawable, loot accounting precedes the boss reveal and results", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  await page.evaluate(() => {
    worldArt("beast");
    worldArt("lords");
  });
  await page.waitForFunction(
    () => worldArt("beast").naturalWidth && worldArt("lords").naturalWidth,
    null,
    { polling: 40 },
  );
  const result = await page.evaluate(() => {
    const paint = paintUnit;
    const frames = [];
    paintUnit = (u) => {
      if (u.falling) frames.push(W.time);
      paint(u);
    };
    const a = reset80();
    a.hp = 1;
    deal(a, 999);
    keys.striking = false;
    for (let i = 0; i < 28; i++) {
      worldStep(1 / 60);
      drawWorld();
    }
    const gone = W.corpses.length;
    const boss = reset80(0, true, true);
    const bag = p.bag.length;
    boss.hp = 1;
    deal(boss, 999);
    const got = p.bag.length - bag;
    W.clear = true;
    modal("pass", "戰利品", "已入袋");
    fastForward(1.35);
    drawWorld();
    const before = [menu, W.corpses.length, !!W.lootUntil];
    fastForward(0.1);
    const after = [menu, W.corpses.length, W.lootUntil > 0];
    for (let i = 0; i < 35; i++) rememberFall(a);
    return {
      shown: frames[frames.length - 2] - frames[0],
      gone,
      got,
      before,
      after,
      count: W.corpses.length,
    };
  });
  expect(result.shown).toBeGreaterThanOrEqual(0.3);
  expect(result.gone).toBe(0);
  expect(result.got).toBe(1);
  expect(result.before).toEqual(["", 1, false]);
  expect(result.after).toEqual(["pass", 0, true]);
  expect(result.count).toBe(24);
});
test("manual hit stop uses a sliding 180ms budget, input stays buffered", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  const value = await page.evaluate(() => {
    const m = reset80();
    const move = { manual: true, state: W };
    requestHitStop(move, 0.16);
    const first = W.hitStops[0];
    const at = stopRemaining(W);
    W.cool[0] = 0.27;
    castByHand(0, null);
    const buffered = queuedCast?.i === 0;
    keys.striking = false;
    fastForward(0.2);
    requestHitStop(move, 0.16);
    const used = W.hitStops.reduce((n, x) => n + x.end - x.start, 0);
    fastForward(0.1);
    const cast = W.cool[0] > 2;
    W.hitStops = [];
    requestHitStop({ manual: false, state: W }, 0.1);
    p.r.ecoMode = true;
    requestHitStop(move, 0.1);
    return [
      Math.round(first.end - first.start),
      at,
      buffered,
      Math.round(used),
      cast,
      W.hitStops.length,
    ];
  });
  expect(value).toEqual([160, true, true, 180, true, 0]);
});
test("camp, city and league wait for contact", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(() => {
    const out = [];
    p.lv = 120;
    p.r.job = 0;
    let b = m21Create(0, 0);
    const foe = m21Spawn(b, b.h.x + 65, b.h.y, 0, 1000);
    const hp = foe.hp;
    m21Use(b, 0);
    out.push(hp === foe.hp && b.cd[0] > 0);
    b.t = 0.19;
    resolveStrikes(0.19, b);
    out.push(hp > foe.hp);
    startCup();
    let a = W.cup.actors.find((u) => u.team !== W.hero.team);
    a.x = W.hero.x + 30;
    a.y = W.hero.y;
    W.target = a;
    let prev = a.hp;
    cupCast(0);
    out.push(prev === a.hp && W.cool[0] > 0);
    W.time += 0.18;
    resolveStrikes(0.18);
    out.push(prev > a.hp);
    mode = 0;
    start();
    const m = game.units.find((u) => u.side);
    m.x = game.hero.x + 20;
    m.y = game.hero.y;
    prev = m.hp;
    cast(0);
    out.push(prev === m.hp && game.cd[0] > 0);
    game.t = 0.18;
    resolveStrikes(0.18, game);
    out.push(prev > m.hp);
    return out;
  });
  expect(result).toEqual(Array(6).fill(true));
});
test("bridge iframe and parent use the same clock contract at 24Hz", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => {
    p.lv = 120;
    p.r.enemies = (p.r.origin + 1) % 10;
    enterBridge(0);
  });
  await page.waitForSelector('iframe[src*="three"]');
  const f = page.frames().find((x) => x.url().includes("three.html"));
  await f.waitForFunction(() => typeof b !== "undefined" && !!b?.hero);
  const result = await f.evaluate(() => {
    paused = true;
    const h = b.hero;
    const u = b.units.find((q) => q.s !== h.s);
    u.x = h.x + 25;
    u.y = h.y;
    u.shield = 0;
    const before = u.hp;
    tactic(b, 0);
    const start = u.hp;
    for (let i = 0; i < 5; i++) {
      b.t += 1 / 24;
      b.resolve(1 / 24, b);
    }
    return [start === before, u.hp < before, b.cd[0] > 0];
  });
  expect(result).toEqual([true, true, true]);
});

test("all 18 schools and secondary branches wait for the main skill", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(spar);
  const failures = await page.evaluate(() => {
    const failures = [];
    for (const s of schools) {
      const m = reset80(s.job, true, true);
      p.r.pathway[s.job] = s.slot + 1;
      p.r.auxiliary[s.job] = ((s.i + 5) % 18) + 1;
      const before = m.hp;
      worldCast(s.slot);
      if (m.hp !== before || !W.strikes.length) failures.push(s.i);
      W.time += 0.27;
      resolveStrikes(0.27);
      if (m.hp === before) failures.push(s.spell);
    }
    return failures;
  });
  expect(failures).toEqual([]);
});
