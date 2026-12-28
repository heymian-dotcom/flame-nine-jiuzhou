const { test, expect } = require("./helpers");
test("convert all 75 legacy totals once and retain the permanent ledger", async ({
  page,
  fastForward,
}) => {
  const failures = await page.evaluate(() => {
    const bad = [];
    for (let n = 0; n <= 74; n++) {
      const r = blank(),
        old = r.m21Front;
      for (let k = 0; k < 3; k++) old[k] = clamp(n - 24 * k, 0, 24);
      r.m21Wins[0] = +(n > 72);
      r.m21Choice[0] = 1;
      r.m21Gold = +(n === 74);
      r.m21Best[0] = 814;
      delete r.m21Road80;
      p.r = r;
      const amp = empireAmp();
      p.r = readRealm(r);
      const expected =
        Math.ceil(Math.min(n, 72) / 12) + Number(n > 72) + 2 * Number(n === 74);
      if (
        m21Total(0) !== expected ||
        m21Total(0, readRealm(p.r)) !== expected ||
        p.r.m21Front[0] !== old[0] ||
        empireAmp() < amp ||
        p.r.m21Best[0] !== 814 ||
        (n >= 4 && !m21CanFight(0, 3))
      )
        bad.push(n);
    }
    const v = blank();
    delete v.m21Road80;
    v.m21Front.splice(0, 3, 19, 10, 8);
    p.r = readRealm(v);
    if (m21Total(0) !== 4 || p.r.m21Old80[0] !== 37) bad.push("mixed");
    return bad;
  });
  expect(failures).toEqual([]);
});
test("nine distinct wins complete a city and three stars enable level-banded sweep without a first-clear exploit", async ({
  page,
  fastForward,
}) => {
  const results = await page.evaluate(() => {
    const r = p.r;
    r.m21Choice[0] = 1;
    p.lv = 1100;
    r.warSupplies = 2;
    r.autoEquip = false;
    m21Sweep80(0);
    const a = [r.warSupplies, m21CanFight(0, 3), m21CanFight(0, 5)];
    for (const l of [0, 0, 1, 1, 2, 2, 3, 4, 5]) {
      if (!m21CanFight(0, l)) throw Error("stage locked " + l);
      const b = m21Create(0, l, l < 3 ? r.m21Road80[l] : 0);
      b.t = 154;
      b.result = 1;
      m21Prize(b);
      a.push(m21Total(0));
    }
    const victories = r.m21Wins[0],
      grade = grade80();
    m21Sweep80(0);
    a.push(
      m21Stars(0),
      r.warSupplies,
      p.bag[0].g === grade,
      r.m21Wins[0] === victories,
    );
    p.bag = Array.from({ length: 90 }, () => drop(grade));
    m21Sweep80(0);
    a.push(r.warSupplies, p.bag.length);
    return a;
  });
  expect(results).toEqual([
    2,
    false,
    false,
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    9,
    3,
    1,
    true,
    true,
    1,
    90,
  ]);
});
test("week one starts on day 22, has three playable city modifiers, keeps best comparisons through reload and rollover", async ({
  page,
  fastForward,
}) => {
  const out = await page.evaluate(() => {
    const r = p.r,
      now = restSerial(dayKey());
    r.m21Start = now - 20;
    const a = [m21Round80().week];
    r.m21Start--;
    const round = m21Round80(),
      i = round.towns[0];
    a.push(
      round.week,
      new Set(round.towns).size,
      round.towns.every((j) => m21CanFight(j, 6)),
    );
    m21Panel();
    a.push($("content").textContent.includes("輪迴征"));
    let b = m21Create(i, 6);
    const saved = b.mod;
    b.t = 166;
    b.result = 1;
    m21Prize(b);
    b.t = 157;
    const line = m21Prize(b).join("");
    a.push(
      line.includes("快咗9 秒"),
      readRealm(r).m21Times80[i * 7 + saved],
      r.m21Wins[i],
    );
    r.m21Start -= 7;
    const two = m21Round80();
    a.push(two.week, JSON.stringify(round.towns) !== JSON.stringify(two.towns));
    const other = m21Create(two.towns[0], 6);
    other.t = 188;
    other.result = 1;
    m21Prize(other);
    a.push(r.m21Week80, r.m21Times80[i * 7 + saved]);
    return a;
  });
  expect(out).toEqual([0, 1, 3, true, true, true, 1570, 0, 2, true, 2, 1570]);
});
test("21 local effects and every lane have strict difficulty curves, shared kit and bounded gear", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(() => {
    const forms = new Set(),
      bad = [];
    p.r.job = 3;
    for (const l of [0, 1, 2, 3, 4, 5]) {
      let D = 0;
      for (let i = 0; i < 21; i++) {
        const b = m21Create(i, l);
        if (b.danger <= D || b.kit.job !== 3 || b.relic !== steelIndex())
          bad.push([i, l]);
        D = b.danger;
        b.t = 7;
        m21Terrain80(b, 0.032);
        forms.add(b.terrain.title);
        if (l === 5 && (!b.event || b.terrainAt !== 15)) bad.push(i);
      }
    }
    return [forms.size, bad, m21Boost80({ atk: 1e24 })];
  });
  expect(result).toEqual([21, [], 1.5]);
});

test("live city entry, terrain render, next battle and weekly controller", async ({
  page,
  fastForward,
}) => {
  const paths = await page.evaluate(() => {
    const r = p.r;
    r.m21Choice.fill(1);
    r.m21Start = restSerial(dayKey()) - 21;
    let rows = [];
    m21Start(0, 0);
    const b = m21Battle;
    b.result = 1;
    b.t = 140;
    m21Exit(true);
    rows.push($("content").textContent.includes("下一戰"), r.m21Road80[0]);
    for (let i = 0; i < 21; i++) {
      closePanel();
      r.m21Gold |= 1 << i;
      m21Start(i, 5);
      const m = m21Battle;
      if (!m) throw Error("no event for " + i);
      m.t = 7;
      m21Step(m, 1 / 30);
      m21Draw(m, $("m21Play").getContext("2d"));
      if (!m.terrain || !m.event) throw Error("missing event or mechanic");
      m21Exit(false);
    }
    closePanel();
    m21Story80();
    rows.push(m21Battle.cycle, m21Battle.l);
    m21Exit(false);
    return rows;
  });
  expect(paths).toEqual([true, 1, 1, 6]);
});
