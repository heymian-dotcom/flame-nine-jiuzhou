const { test, expect, ready } = require("./helpers");
async function front(page, side, map, counter = false) {
  await ready(page);
  await page.evaluate(
    ({ side, map, counter }) => {
      const r = p.r,
        h = r.origin;
      p.lv = 100;
      window.samplePlayer = p;
      window.mine = states[h].color;
      r.enemies = (h + 1) % 10;
      r.bMap80 = map;
      r.allyCountry = ((h + 2) % 10) + 1;
      r.crowned[h] = 1;
      if (counter) {
        r.bVendetta[h] = r.enemies + 1;
        r.bAfter[h] = serial7();
      }
      enterBridge(side, counter);
    },
    { side, map, counter },
  );
  await page.frameLocator("#threeFront").locator("#driver").waitFor();
  return page.frames().find((f) => f.url().includes("three.html"));
}
test("mission route, five tiers and an ignored invasion cost exactly one recoverable post", async ({
  page,
}) => {
  await ready(page);
  const actual = await page.evaluate(() => {
    seek("war");
    const r = p.r,
      h = r.origin,
      d = (h + 1) % 10;
    const out = [menu, modes[0], r.bTier80];
    for (let i = 0; i < 8; i++) promote80(r, true);
    out.push(r.bTier80);
    for (let i = 0; i < 10; i++) promote80(r, false);
    out.push(r.bTier80);
    r.invasion = d + 1;
    standardDawn();
    r.bAlert80--;
    standardDawn();
    standardDawn();
    out.push(
      r.bLands.filter((v) => v === h).length,
      vengeance7(),
      r.bLands[r.bLoss80 - 1] === d,
    );
    out.push(
      movePost(h, d) === r.bLoss80,
      r.bLands.filter((v) => v === h).length,
    );
    return out;
  });
  expect(actual).toEqual([
    "standard",
    "練兵場",
    3,
    5,
    1,
    2,
    true,
    true,
    true,
    3,
  ]);
});
test("open grassland and mountain alleys share formation orders and regroup after ten casualties", async ({
  page,
}) => {
  const f = await front(page, 0, 1, true);
  const result = await f.evaluate(() => {
    const out = [
      brief.map80,
      b.calls80,
      ground(802, 309).y,
      sides[b.side] === parent.mine,
    ];
    const hero = b.hero;
    moveOrder(b, 2);
    requestAid(b);
    out.push(hero.clan.morale > 1, !!b.support, b.support?.g.morale > 1);
    b.call = { lane: 1, until: b.t + 10 };
    answer(b);
    out.push(b.rescues);
    for (const bit of [1, 2, 4]) {
      kingCall();
      document.querySelector("#commands80 button").click();
      out.push(b.calls80);
    }
    paused = true;
    const g = b.groups[3];
    out.push(new Set(g.members.map((u) => u.form)).size);
    for (const u of g.members.slice(0, 10)) u.dead = 11;
    formations80(b);
    out.push(g.drill);
    b.t += 6.5;
    formations80(b);
    out.push(g.drill);
    return out;
  });
  expect(result).toEqual([
    1,
    7,
    309,
    true,
    true,
    true,
    true,
    1,
    6,
    4,
    0,
    3,
    "撤退重整",
    "結陣",
  ]);
  await page.evaluate(() => {
    exitBridge();
    p.r.bMap80 = 2;
    enterBridge(1);
  });
  await page.frameLocator("#threeFront").locator("#driver").waitFor();
  const other = page.frames().find((t) => t.url().includes("three.html"));
  expect(
    await other.evaluate(() => [
      ground(802, 309).y,
      sides[b.side] === parent.mine,
      !!assets.road,
    ]),
  ).toEqual([205, true, true]);
});
for (const delegated of [true, false])
  test(
    "settlement credits the real bridge once including defence, delegated=" +
      delegated,
    async ({ page }) => {
      const f = await front(page, delegated ? 1 : 0, 0);
      const result = await f.evaluate((delegated) => {
        if (delegated) {
          drive();
          drive();
        }
        paused = true;
        Object.assign(b, { finish: b.side, t: 100, score: 0, takedowns: 0 });
        const player = parent.samplePlayer,
          r = player.r;
        const before = player.wins[0];
        const text = parent.settle7(window, b);
        return [
          r.today.war,
          r.bridgeVictories,
          r.today.defence || 0,
          player.wins[0] === before,
          text.includes(delegated ? "代戰六成" : "元寶 +88"),
          text.includes(delegated ? "元寶 +53" : "元寶 +88"),
          parent.settle7(window, b),
        ];
      }, delegated);
      expect(result).toEqual([1, 1, delegated ? 1 : 0, true, true, true, ""]);
    },
  );
test("display poses interpolate two 24 Hz samples and predict new joystick input without changing simulation", async ({
  page,
}) => {
  const f = await front(page, 0, 0);
  const stats = await f.evaluate(() => {
    paused = true;
    const u = b.hero,
      seen = [];
    const normal = draw;
    draw = () => seen.push(u.x);
    u.x = 200;
    u.px = 190;
    u.py = u.y;
    present80(0.3);
    present80(0.9);
    b.keys.axis = { dx: 1, dy: 0, speed: 1 };
    present80(0.4);
    draw = normal;
    return [seen[0], seen[1], seen[2] > 200, u.x];
  });
  expect(stats).toEqual([193, 199, true, 200]);
});
