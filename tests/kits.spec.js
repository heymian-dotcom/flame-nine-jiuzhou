const { test, expect, simulation, ready, fingers } = require("./helpers");
const sample = require("./kit-sim");
function arrangeKits() {
  window.scene80 = (job) => {
    p.lv = 120;
    p.sound = false;
    p.r.job = job;
    p.r.afk = false;
    p.r.tapOnly = false;
    newMap("town", "校場", "village", 120);
    W.stats = worldStats();
    W.time = 0;
    W.hero.cd = 9;
    return W.hero;
  };
  window.target80 = (x, y = 0, boss = false) => {
    const m = spawn(W.hero.x + x, W.hero.y + y, 1, boss, boss);
    Object.assign(m, { max: 1e9, hp: 1e9, stun: 99, atk: 0, face: -1 });
    return m;
  };
  window.resolve80 = (dt) => {
    W.time += dt;
    resolveStrikes(dt);
  };
}
test("same-level sustained power, distinct crowd and movement profiles", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(sample);
  console.log("KITS [single,spirit%,pack,travel]", JSON.stringify(data));
  const values = (i) => data.map((row) => row[i]),
    spread = (i) => Math.max(...values(i)) / Math.min(...values(i));
  expect(Math.min(...values(0))).toBeGreaterThan(0);
  expect(spread(0)).toBeLessThanOrEqual(1.12);
  expect(spread(2)).toBeGreaterThanOrEqual(1.25);
  expect(data[3][3] / data[0][3]).toBeGreaterThanOrEqual(1.25);
  expect(data[4][1]).toBeGreaterThanOrEqual(40);
  expect(data[4][1]).toBeLessThanOrEqual(60);
});
test("every basic and skill uses its preview footprint at contact", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(arrangeKits);
  const rows = await page.evaluate(() => {
    const results = [];
    for (let job = 0; job < 6; job++)
      for (const [index, spec] of [
        ...jobKits[job].basic,
        ...jobKits[job].skills,
      ].entries()) {
        const h = scene80(job),
          n = jobKits[job].basic.length,
          slot = index - n;
        const self =
          spec.shape === "ring" || (spec.shape === "circle" && !spec.ground);
        const x = self
          ? 65
          : spec.ground
            ? spec.length * 0.85
            : Math.min(spec.length * 0.7, 85);
        const inside = target80(x),
          behind = target80(-x),
          outside = target80(122, 520);
        W.target = inside;
        h.hp = W.stats.hp / 3;
        if (slot < 0) {
          if (index)
            blows.set(h, { at: -0.22, life: 0.2, slot: -1, step: index });
          kitAttack(inside, true);
        } else worldCast(slot, false, { x: 1, y: 0, power: 0.85 });
        const s = W.strikes[0];
        const shape = kitArea(s);
        const hp = h.hp;
        const preview = [
          shape.contains(inside),
          shape.contains(behind),
          shape.contains(outside),
        ];
        resolve80(s.contact + 0.0001);
        results.push({
          job,
          index,
          self,
          slot,
          preview,
          actual: [
            inside.hp < inside.max,
            behind.hp < behind.max,
            outside.hp < outside.max,
          ],
          heal: h.hp > hp,
        });
      }
    return results;
  });
  expect(rows).toHaveLength(43);
  for (const r of rows) {
    const message = JSON.stringify(r);
    expect(r.preview, message).toEqual([true, r.self, false]);
    if (r.slot === 3) {
      expect(r.actual, message).toEqual([false, false, false]);
      expect(r.heal, message).toBe(true);
    } else expect(r.actual, message).toEqual(r.preview);
  }
});
test("rage, charge, distance, burning, freeze, backstab, executions and marks", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(arrangeKits);
  const results = await page.evaluate(() => {
    const failures = [];
    const check = (ok, name) => {
      if (!ok) failures.push(name);
    };
    Math.random = () => 0.55;
    let h = scene80(0);
    const blade = target80(40);
    for (let i = 0; i < 20; i++) kitIncoming(1);
    blows.set(h, { at: -0.25, step: 2, life: 0.2, slot: -1 });
    kitAttack(blade, true);
    check(h.anger === 0 && W.strikes[0].mult === 2, "rage");
    h = scene80(0);
    worldCast(1, false, { x: 0, y: -1 });
    check(h.y === 395 && W.cool[1] > 0, "empty dash");
    const arrow = (d, charge) => {
      scene80(1);
      const foe = target80(d);
      worldCast(0, false, { x: 1, y: 0, charge });
      resolve80(0.3);
      return foe.max - foe.hp;
    };
    const base = arrow(100, 0);
    check(arrow(260, 0) > base * 1.24 && arrow(120, 1) > base * 2, "archer");
    h = scene80(1);
    const frozen = target80(120);
    worldCast(1);
    resolve80(0.18);
    check(frozen.rootUntil > W.time, "ice net");
    h = scene80(2);
    const fire = target80(122, 0, true);
    fire.boss = true;
    for (let i = 0; i < 7; i++) {
      kitAttack(fire, true);
      resolve80(0.21);
    }
    check(fire.burn === 5, "stack cap");
    worldCast(1);
    fire.boss = false;
    resolve80(0.2);
    check(fire.frozenUntil > W.time, "freeze");
    worldCast(0);
    resolve80(0.22);
    check(!fire.burn, "detonation");
    h = scene80(3);
    worldCast(0);
    check(h.immune === 0.2 && h.charges === 1 && W.cool[0] === 0, "first dash");
    worldCast(0);
    check(h.charges === 0 && W.cool[0] > 0, "second dash");
    h = scene80(3);
    const marked = target80(90);
    marked.hp = 1;
    worldCast(1);
    resolve80(0.16);
    check(!marked.alive && !W.cool[1], "blink reset");
    const stab = (face) => {
      scene80(3);
      const foe = target80(60);
      foe.face = face;
      kitAttack(foe, true);
      resolve80(0.1);
      return foe.max - foe.hp;
    };
    check(stab(1) > stab(-1) * 1.8, "backstab");
    h = scene80(3);
    const low = target80(65);
    low.hp = low.max * 0.29;
    worldCast(2);
    resolve80(0.12);
    check(!low.alive, "execute");
    h = scene80(4);
    const focus = target80(164);
    worldCast(0);
    resolve80(0.22);
    check(h.marked === focus && h.markUntil > 8, "mark");
    worldCast(1);
    resolve80(0.23);
    check(focus.kx < 0, "pull");
    h = scene80(5);
    worldCast(3);
    resolve80(0.28);
    check(h.ward > 0, "overheal");
    h = scene80(5);
    const right = target80(114),
      left = target80(-112);
    worldCast(2, false, { x: 1, y: 0 });
    resolve80(0.2);
    check(right.hp < right.max && left.hp === left.max, "channel");
    keys.axis = { dx: -1, dy: 0, speed: 1 };
    resolve80(0.3);
    check(left.hp < left.max, "channel turn");
    return failures;
  });
  expect(results).toEqual([]);
});
test("manual empty casts, retained investments and repeated skill timings", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(arrangeKits);
  const rows = await page.evaluate(() => {
    const invalid = [];
    p.r.tech.fill(15);
    p.r.pathway.fill(1);
    p.r.studyRank.fill(3);
    p.r.auxiliary.fill(6);
    const fields = () =>
      JSON.stringify([
        p.r.tech,
        p.r.pathway,
        p.r.studyRank,
        p.r.auxiliary,
        p.r.book,
        p.cash,
      ]);
    const initial = fields();
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++) {
        scene80(j);
        worldCast(i);
        if (j === 3 && i === 0) worldCast(i);
        if (!W.cool[i]) invalid.push([j, i]);
      }
    if (initial !== fields()) invalid.push("progress");
    for (const [j, i, count, gap] of [
      [0, 0, 8, 0.2],
      [1, 2, 10, 0.2],
      [2, 2, 8, 0.5],
      [4, 2, 3, 0.35],
      [5, 2, 6, 0.3],
    ]) {
      scene80(j);
      const m = target80(60, 0, true);
      worldCast(i);
      const delay = W.strikes[0].contact;
      for (let w = 0; w < count; w++) {
        const hp = m.hp;
        resolve80(w ? gap : delay);
        if (hp === m.hp) invalid.push([j, i, w]);
      }
      if (W.strikes.length) invalid.push([j, "extra wave"]);
    }
    return invalid;
  });
  expect(rows).toEqual([]);
});
test("drag far to fire, drag into the top band to cancel", async ({
  page,
  browserName,
}) => {
  await ready(page);
  await simulation(page);
  await page.evaluate(arrangeKits);
  await page.evaluate(() => {
    scene80(1);
    updateWorldUI(true);
  });
  const f = browserName === "chromium" ? await fingers(page) : null;
  const selector = '#hotbar [data-slot="0"]';
  const box = await page.locator(selector).boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  async function drag(x, y) {
    if (f) {
      await f.start(at);
      await f.move({ x, y, id: 1 });
    } else {
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 3 });
    }
    await page.evaluate(() => fastForward(0.8));
    const state = await page.evaluate(() => [
      !!skillAim.cancel,
      skillAim.vector?.power,
    ]);
    if (f) await f.end();
    else await page.mouse.up();
    return state;
  }
  expect(await drag(180, 12)).toEqual([true, 1]);
  expect(await page.evaluate(() => W.cool[0])).toBe(0);
  expect(await drag(365, 402)).toEqual([false, 1]);
  expect(
    await page.evaluate(() => [
      W.cool[0] > 0,
      W.strikes[0].mult,
      $("cancel80").hidden,
    ]),
  ).toEqual([true, 2.3, true]);
});
test("city and bridge use the equipped job for both signature slots", async ({
  page,
}) => {
  await ready(page);
  const city = await page.evaluate(() => {
    const rows = [];
    for (let job = 0; job < 6; job++)
      for (const k of [0, 2]) {
        p.r.job = job;
        const b = m21Create(0, 0);
        const u = m21Spawn(b, b.h.x + 60, b.h.y, 0, 10000);
        b.aim = u;
        m21Use(b, k);
        const s = b.strikes[0],
          hp = u.hp;
        b.t += s.contact + 0.001;
        resolveStrikes(s.contact + 0.001, b);
        if (s.job !== job || s.spec !== jobKits[job].skills[k] || u.hp >= hp)
          rows.push([job, k]);
      }
    p.lv = 120;
    p.r.enemies = (p.r.origin + 1) % 10;
    enterBridge(0);
    return rows;
  });
  expect(city).toEqual([]);
  await page.waitForSelector('iframe[src*="three"]');
  const f = page.frames().find((x) => x.url().includes("three.html"));
  await f.waitForFunction(() => typeof b !== "undefined" && !!b?.hero);
  const bridge = await f.evaluate(() => {
    paused = true;
    const failed = [];
    if (b.kit.job !== 5) failed.push("initial");
    for (let job = 0; job < 6; job++)
      for (const k of [0, 2]) {
        b.kit = parent.fieldKit(job);
        const h = b.hero,
          u = b.units.find((q) => q.s !== h.s);
        Object.assign(u, { x: h.x + 60, y: h.y, hp: 1e5, max: 1e5, shield: 0 });
        h.aim = u;
        b.cd[k] = 0;
        b.strikes = [];
        tactic(b, k);
        const s = b.strikes[0];
        b.t += s.contact + 0.001;
        b.resolve(s.contact + 0.001, b);
        if (s.job !== job || s.slot !== k || u.hp >= 1e5) failed.push([job, k]);
      }
    return failed;
  });
  expect(bridge).toEqual([]);
});
