const { test, expect, ready } = require("./helpers");
test("one council awards the crown exactly once via votes or service", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    const r = p.r,
      h = r.origin,
      output = [];
    r.crowned[h] = 0;
    r.nationalRep[h] = 0;
    const initial = r.warCash,
      start = r.exchequer[h];
    courtPanel();
    output.push(
      document.querySelectorAll('#content button[onclick*="claimCrown"]')
        .length,
    );
    familyCouncil7();
    output.push(
      document.querySelectorAll('#content button[onclick*="poll7"]').length,
    );
    poll7();
    output.push(r.crowned[h], r.bVotes[h], r.bPollDay[h] === serial7());
    r.bTrust.fill(100);
    poll7();
    output.push(r.crowned[h]);
    // The alternative earned during a failed election is still honoured.
    r.nationalRep[h] = 150;
    r.expeditionWins = 1;
    poll7();
    poll7();
    output.push(r.crowned[h], r.warCash - initial, r.exchequer[h] - start);
    r.origin = (h + 1) % 10;
    r.nationalRep[r.origin] = 0;
    poll7();
    poll7();
    output.push(
      r.crowned[r.origin],
      r.bVotes[r.origin] >= 55,
      r.warCash - initial,
    );
    return output;
  });
  expect(data).toEqual([0, 1, 0, 36, true, 0, 1, 18, 40, 1, true, 36]);
});
test("village vows, five officers, signed bonuses, letters and marriage survive together", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    const q = blank();
    q.sworn = [1, 1, 1, 1, 1, 0];
    q.friendly.fill(20);
    q.partner = 2;
    q.ties = [2, 4, 0];
    q.guild = 3;
    q.ally = 2;
    q.swornMarks = 12;
    q.tokenOath = 3;
    const r = (p.r = readRealm(q));
    partnerPanel();
    const result = [menu, swornList(), oathBattleBonus(0) > 0];
    familyLetter();
    const gem = r.gem;
    familyLetter();
    result.push(gem === r.gem);
    travel(1);
    r.tokenOath = 3;
    result.push(oathCall(W, true), W.oathComrades.length, r.tokenOath);
    petStep(0.05, null);
    result.push(W.companions.filter((u) => u.id === 7).length);
    const copy = readRealm(JSON.parse(JSON.stringify(r)));
    result.push(swornList(copy).length, copy.swornMarks, copy.tokenOath);
    q.marriage = true;
    const married = readRealm(q);
    result.push(swornList(married).length, married.partner, married.marriage);
    const solo = (p.r = readRealm({
      ...q,
      sworn: Array(6).fill(0),
      marriage: false,
      partner: 0,
      promised: 2,
      vowKind: 1,
      vowStep: 2,
      prepared: 1,
    }));
    result.push(solo.vowStep, solo.prepared);
    solo.vowStep = vows.length - 1;
    solo.prepared = vows.at(-1)[1];
    vowAction();
    signOath80(solo, 7);
    result.push(
      solo.tokenOath,
      solo.swornMarks,
      swornList(),
      oathBattleBonus(0) > 0,
    );
    return result;
  });
  expect(data).toEqual([
    "oath",
    [0, 1, 2, 3, 4, 7],
    true,
    true,
    true,
    5,
    2,
    1,
    6,
    13,
    2,
    5,
    2,
    true,
    2,
    1,
    5,
    14,
    [7],
    true,
  ]);
});
test("stable, shop and divine looks retain the same learned ability and distinct silhouettes", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(async () => {
    const r = p.r;
    await rigSheet(0).ready;
    r.animals[6] = 1;
    r.horseTack = [1, 2, 3, 4];
    r.wardrobe[3] = 1;
    equipRide80("stable", 1);
    const initial = [
      riding80().name,
      tackBonus(2),
      worldStats().speed,
      kit7().speed,
    ];
    setLook(4);
    const skin = [
      riding80().name,
      tackBonus(2),
      worldStats().speed,
      kit7().speed,
    ];
    r.bPhoenix = true;
    equipRide80("glory", 1, true);
    const full = readRealm(JSON.parse(JSON.stringify(r)));
    const look = [
      riding80(full).name,
      full.stable,
      mountBonus80(2, full),
      worldStats().speed,
      kit7().speed,
      full.skinMount,
    ];
    const drawings = [1, 2, 3].map((n) => {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 240;
      const a = cv.getContext("2d");
      a.translate(120, 211);
      rigDraw(a, { face: 1 }, 190, 0, 1, false, {
        ride: true,
        n,
        preview: true,
      });
      return cv.toDataURL();
    });
    equipRide80("toggle", 0, false);
    const off = [tackBonus(2), kit7().speed];
    return {
      initial,
      skin,
      look,
      off,
      distinct: new Set(drawings).size,
      denied: equipRide80("garb", 12),
    };
  });
  const [name, bonus, speed, bridge] = data.initial;
  expect(name).toBe("金栗");
  expect(bonus).toBeCloseTo(0.144);
  expect(data.skin).toEqual(["雪嶺白虎", bonus, speed, bridge]);
  expect(data.look).toEqual(["獄火烏騅", 1, bonus, speed, bridge, 1]);
  expect(data.off).toEqual([0, 0]);
  expect(data.distinct).toBe(3);
  expect(data.denied).toBe(false);
});
test("all enemy mission shortcuts use the capital and settle the right city only once", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    const r = p.r,
      i = r.enemies,
      results = [];
    for (const [k, key] of ["spy", "brick", "raid"].entries()) {
      const start = r.counts[key] || 0,
        prior = r.counts.capital || 0,
        index = i * 5 + k,
        recorded = r.raidCount[index],
        before = r.clue,
        supply = r.warSupplies;
      seek(key);
      const b = W.citadel;
      results.push([W.type, b.i === i, b.k, !b.friendly]);
      b.t = 21;
      b.grade = 3;
      endStreet(true);
      endStreet(true);
      results.push([
        r.counts[key] - start,
        r.counts.capital - prior,
        r.raidCount[index] - recorded,
        r.clue - before,
        r.warSupplies - supply,
      ]);
      leaveStreet();
    }
    r.allyCountry = i + 1;
    goCity80(0);
    results.push([menu, W.type]);
    return results;
  });
  expect(data.slice(0, 6)).toEqual([
    ["city", true, 0, true],
    [1, 1, 1, 1, 2],
    ["city", true, 1, true],
    [1, 1, 1, 1, 0],
    ["city", true, 2, true],
    [1, 1, 1, 0, 6],
  ]);
  expect(data.at(-1)[1]).not.toBe("city");
});
test("61 cities are authoritative across attacks, stale mirrors, conquest records and reloads", async ({
  page,
  fastForward,
}) => {
  const actual = await page.evaluate(() => {
    const raw = blank();
    raw.origin = 0;
    raw.enemies = 1;
    raw.hold[0] = 1;
    raw.cityOwners[0] = 3;
    raw.bLands[7] = 0;
    raw.vassals[5] = 1;
    raw.palaceMaster = 1;
    const r = (p.r = readRealm(raw));
    const out = [
      new Set([warCentral, ...r.eastCap, ...seatList80(r)]).size,
      r.hold[0],
      r.bLands[7],
      r.cityOwners[0],
      r.palaceMaster,
      countConquered(),
      flagConflicts80(),
    ];
    r.eastOwner[seatsFor80(r, "hold")[0]] = 2;
    r.eastOwner[warCentral] = 2;
    r.eastOwner[r.eastCap[5]] = 6;
    out.push(r.hold[0], r.palaceMaster, countConquered());
    W.seat = 0;
    finishFront();
    r.clan = 1;
    r.guild = 2;
    clanPayout({ kind: 3, town: 0 });
    out.push(
      r.eastOwner[seatsFor80(r, "hold")[0]],
      r.eastOwner[seatsFor80(r, "cityOwners")[0]],
    );
    const capture = movePost(0, 1);
    out.push(!!capture, r.eastOwner[seatsFor80(r, "bLands")[capture - 1]]);
    const dirty = JSON.parse(JSON.stringify(r));
    dirty.bLands.fill(9);
    dirty.hold.fill(0);
    dirty.palaceMaster = 10;
    const reload = readRealm(dirty);
    out.push(
      reload.hold[0],
      reload.palaceMaster,
      reload.bLands[capture - 1],
      flagConflicts80(reload),
    );
    return out;
  });
  expect(actual).toEqual([
    61,
    1,
    0,
    3,
    1,
    1,
    0,
    0,
    2,
    0,
    1,
    1,
    true,
    1,
    1,
    2,
    0,
    0,
  ]);
});
test("active legacy map wins every flag conflict, with one explicit compensation receipt", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    const raw = blank();
    raw.origin = 0;
    setupTerritory(raw, 1, 441);
    raw.eastYear = 25;
    raw.eastKeep[4] = 5;
    raw.hold[4] = 1;
    raw.palaceMaster = 1;
    raw.vassals[2] = 1;
    const original = JSON.stringify([
      raw.eastOwner,
      raw.eastKeep,
      raw.eastCap,
      raw.eastYear,
    ]);
    const r = (p.r = readRealm(raw)),
      count = flagConflicts80();
    const values = () => [p.cash, p.gold, p.r.shards, p.r.warCash];
    const initial = values();
    paths80();
    const notice = $("content").innerText.includes("舊領地補償");
    reconcile80();
    reconcile80();
    p.r = readRealm(JSON.parse(JSON.stringify(r)));
    reconcile80();
    return [
      original ===
        JSON.stringify([
          p.r.eastOwner,
          p.r.eastKeep,
          p.r.eastCap,
          p.r.eastYear,
        ]),
      count,
      notice,
      p.r.flagsPaid80,
      values().map((v, j) => (v - initial[j]) / count),
    ];
  });
  expect(data).toEqual([true, 3, true, true, [8000, 20, 2, 20]]);
});

test("the prior slot stays downloadable and versioned routes lead to the release notes", async ({
  page,
}) => {
  const seed = JSON.stringify(require("./fixtures/7.2.json"));
  await page.goto("/OFL.txt");
  await page.evaluate((raw) => localStorage.setItem("flame9-v1", raw), seed);
  await ready(page);
  await page.waitForFunction(() => localStorage.getItem("flame9-v1-pre80"));
  expect(await page.title()).toContain("8.0");
  const value = await page.evaluate(() => {
    closePanel();
    vaultPanel();
    const available = !!document.querySelector(
      '#content [onclick*="exportBefore"]',
    );
    paths80();
    const notes = !!document.querySelector(
      '#content [onclick*="patchNotes80"]',
    );
    patchNotes80();
    const oldId = quickId("敵境行動"),
      newId = quickId("王都行動");
    const raw = localStorage.getItem("flame9-v1-pre80");
    return [
      available,
      notes,
      menu,
      oldId === newId,
      raw === localStorage.getItem("flame9-v1"),
      raw,
    ];
  });
  expect(value).toEqual([true, true, "patch80", true, true, seed]);
  await page.goto("/guide.html");
  expect(await page.locator("footer").innerText()).not.toMatch(/征途|懷舊版/);
  expect(await page.locator('footer a[href^="http"]').count()).toBe(0);
});
