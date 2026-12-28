const { test, expect, ready, simulation } = require("./helpers");
function field() {
  p.lv = 120;
  travel(1);
  p.r.afk = false;
  p.r.autoEquip = false;
  W.mobs = [];
  W.nodes = [];
  const old = drop;
  drop = (g) => ({ ...old(g), i: 0 });
  window.kill80 = () => {
    const m = spawn(W.hero.x + 80, W.hero.y, 0, true, true);
    m.hp = 1;
    m.lv = 120;
    deal(m, 9999999);
    return p.bag[0];
  };
  window.advance80 = (dt) => {
    const q = lootFrame80(dt);
    worldStep(q);
    drawWorld();
    return q;
  };
}
test("new field tier: 250 ms slow, 36 frames centred at 30Hz, repeat is quiet", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(field);
  const result = await page.evaluate(() => {
    const item = kill80(),
      seq = [],
      recognized = p.bag.includes(item) && !!W.bossFall;
    let elapsed = 0;
    for (let n = 0; n < 80; n++) {
      elapsed += advance80(1 / 30);
      seq.push($("showGear80").dataset.phase);
    }
    kill80();
    return [
      recognized,
      Math.round((80 / 30 - elapsed) * 1000),
      seq.indexOf("beam"),
      seq.indexOf("fly"),
      seq.filter((s) => s === "show").length,
      !!reveal80,
      !$("find80").hidden,
    ];
  });
  expect(result).toEqual([true, 180, 11, 25, 36, false, true]);
});
test("one tap wears the original drop even after bag reordering, close does not equip", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(field);
  await page.evaluate(() => {
    window.found80 = kill80();
    window.prev80 = p.gear[0];
    p.bag.unshift(drop(0));
    lootFrame80(1.25);
  });
  await page.locator("#wear80").tap();
  expect(
    await page.evaluate(() => [
      p.gear[0] === found80,
      p.bag.includes(prev80),
      !!reveal80,
    ]),
  ).toEqual([true, true, false]);
  await page.evaluate(() => {
    fastForward(605);
    p.lv = 220;
    W.dropping80 = W.hero;
    addLoot({ ...drop(6), i: 0 });
    W.dropping80 = null;
    lootFrame80(1.22);
  });
  await page.locator("#showGear80 [aria-label='收起展示']").tap();
  expect(
    await page.evaluate(() => [p.gear[0] === found80, !!reveal80, p.bag[0].g]),
  ).toEqual([true, false, 6]);
});
test.describe("accessibility", () => {
  test("auto hunt, locked gear and reduced motion preserve inventory without interrupting combat", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await ready(page);
    await simulation(page);
    await page.evaluate(field);
    expect(await page.evaluate(() => reduceMotion.matches)).toBe(true);
    const result = await page.evaluate(() => {
      p.r.afk = true;
      kill80();
      let idle = [!!reveal80, lootFrame80(0.1), menu, p.r.afk];
      p.r.afk = false;
      W.dropping80 = W.hero;
      const next = { ...drop(5), i: 0 };
      addLoot(next);
      p.gear[0].keep = true;
      const rate = lootFrame80(0.1);
      lootFrame80(1.1);
      lootWear80();
      const still = p.bag.includes(next) && p.gear[0].keep;
      const lite = reveal80.lite;
      p.r.afk = true;
      lootFrame80(0.05);
      return [idle, rate, still, lite, !!reveal80, menu];
    });
    expect(result).toEqual([
      [false, 0.1, "", true],
      0.1,
      true,
      true,
      false,
      "",
    ]);
  });
});
test("six firsts in an hour at saturation, cooldown and per-slot highs survive reload", async ({
  page,
  fastForward,
}) => {
  await page.evaluate(field);
  const result = await page.evaluate(() => {
    W.mobs = [];
    const shows = [];
    for (let i = 0; i < 12; i++) {
      W.dropping80 = W.hero;
      addLoot({ ...drop(1 + Math.floor(i / 6)), i: i % 6 });
      W.dropping80 = null;
      if (reveal80) shows.push(i);
      lootDone80(true);
      fastForward(300);
    }
    saveWorld();
    return [shows, p.r.lootHigh80, p.r.lootShown80];
  });
  expect(result[0]).toEqual([0, 2, 4, 6, 8, 10]);
  expect(result[1]).toEqual([2, 2, 2, 2, 2, 2]);
  await page.reload();
  await page.waitForFunction(() => W.cam);
  expect(await page.evaluate(() => [p.r.lootHigh80, p.r.lootShown80])).toEqual(
    result.slice(1),
  );
});
