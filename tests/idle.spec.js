const { test, expect, ready } = require("./helpers");
test("returning after 8 hours pays 60% exactly once, respects the 12 hour cap and leaves old gear", async ({
  page,
  context,
}) => {
  const epoch = Date.UTC(2026, 3, 20, 1);
  await page.clock.setFixedTime(epoch);
  await ready(page);
  await page.waitForFunction(() => saves80.allowed());
  await page.evaluate(() => {
    p.r.idleRate80 = [1, 60000, 80, 20, 2200, 5000, 10];
    p.r.idleSite80 = 1;
    p.bag = Array.from({ length: 89 }, () => ({
      g: 3,
      l: 1,
      i: 2,
      mod: 1,
      keep: true,
    }));
    toggleQuiet(false);
    saveWorld();
  });
  await page.close();
  const other = await context.newPage();
  await other.clock.setFixedTime(epoch + 8 * 3600000);
  await other.goto("/");
  await other.waitForFunction(() => menu === "offlineReport");
  const receipt = await other.evaluate(() => ({
    a: p.r.idleNotice80,
    quiet: quietSession,
    bag: p.bag.filter((x) => x.keep).length,
    counts: p.r.counts,
    gates: p.r.gate80,
  }));
  expect(receipt.a[0]).toBe(8 * 3600);
  expect(receipt.a.slice(3, 6)).toEqual([23040, 5760, 633600]);
  expect(receipt.a[10]).toBe(2880);
  expect(receipt.bag).toBe(89);
  expect(receipt.quiet).toBe(true);
  expect(receipt.counts.boss || 0).toBe(0);
  expect(receipt.gates).toBe(0);
  const progress = await other.evaluate(() => [p.lv, p.xp, p.cash, p.r.pool80]);
  await other.reload();
  await other.waitForFunction(() => menu === "offlineReport");
  expect(await other.evaluate(() => [p.lv, p.xp, p.cash, p.r.pool80])).toEqual(
    progress,
  );
  await other.evaluate(() => offlineAck80());
  await other.reload();
  await other.waitForFunction(() => saves80.allowed());
  expect(await other.evaluate(() => p.r.idleNotice80[0])).toBe(0);
  await other.close();
  const latest = await context.newPage();
  await latest.clock.setFixedTime(epoch + 32 * 3600000);
  await latest.goto("/");
  await latest.waitForFunction(() => menu === "offlineReport");
  expect(await latest.evaluate(() => p.r.idleNotice80[0])).toBe(43200);
});
test("manual ultimate, steering resume, pause and sound persistence", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(() => {
    travel(1);
    p.r.afk = true;
    W.mobs = [];
    const m = spawn(W.hero.x + 64, W.hero.y, 0, true, true);
    m.hp = m.max = 1e10;
    m.atk = 0;
    W.target = m;
    fastForward(6);
    const idle = W.cool[2];
    castByHand(2);
    fastForward(0.3);
    const used = W.cool[2];
    keys.axis = { dx: 1, dy: 0, speed: 1 };
    fastForward(0.1);
    keys.axis = null;
    fastForward(1);
    const first = idleStatus80();
    fastForward(0.15);
    const next = idleStatus80();
    const at = W.time;
    fish80();
    fastForward(12);
    const paused = W.time === at && quietSession && $("plain80").open;
    fish80();
    fastForward(0.2);
    return {
      idle,
      used,
      first,
      next,
      paused,
      resumed: W.time > at && !quietSession,
    };
  });
  expect(result.idle).toBe(0);
  expect(result.used).toBeGreaterThan(1);
  expect(result.first).toContain("↻");
  expect(result.next).toContain("▶");
  expect(result.paused && result.resumed).toBe(true);
});
test("first clears require a player hit, companion clears cannot unlock repeat mode", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(() => {
    p.lv = 350;
    startSeries("dungeon", 0, 3, 1);
    const locked = series === null;
    dungeon(0);
    p.r.run.room = 4;
    dungeon(0, 0, true);
    const m = W.mobs.find((x) => x.boss);
    W.stats = worldStats();
    deal(m, 1e10, false);
    const protectedBoss = m.alive && menu === "coach80";
    approveRoom80();
    deal(m, 1e10, false);
    const allow = clearedRoom80(0, 0);
    closePanel();
    travel(0);
    p.r.run.room = 4;
    dungeon(0, 0, true);
    const boss = W.mobs.find((x) => x.boss);
    W.hero.x = boss.x - 44;
    W.hero.y = boss.y;
    W.target = boss;
    boss.hp = 1;
    keys.striking = true;
    for (let i = 0; i < 30 && boss.alive; i++) fastForward(0.1);
    return {
      locked,
      protectedBoss,
      allow,
      manual: clearedRoom80(0, 0),
      hard: clearedRoom80(0, 1),
    };
  });
  expect(data).toEqual({
    locked: true,
    protectedBoss: true,
    allow: false,
    manual: true,
    hard: false,
  });
});
test("four active hours have bounded retained heap on the live training loop", async ({
  page,
  fastForward,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "CDP heap accounting requires Chromium",
  );
  test.setTimeout(120000);
  const dev = await page.context().newCDPSession(page);
  const measure = async () => {
    await dev.send("HeapProfiler.collectGarbage");
    return (await dev.send("Runtime.getHeapUsage")).usedSize;
  };
  await page.evaluate(() => {
    p.sound = false;
    Object.assign(p.r, {
      ecoMode: true,
      aidMinutes: 4,
      aidRecycle: true,
      aidCompact: true,
      idleOverflow80: true,
      aidStop: 0,
    });
    aidBegin();
    fastForward(12);
  });
  const start = await measure();
  for (let i = 0; i < 24; i++)
    await page.evaluate((i) => {
      fastForward(i === 23 ? 592 : 600);
      updateWorldUI(true);
      drawWorld();
    }, i);
  const end = await measure();
  const data = await page.evaluate(() => [
    menu,
    ...p.r.aidReceipt,
    p.bag.length,
    p.r.gate80,
  ]);
  console.log(
    "HEAP80",
    JSON.stringify({ start, end, delta: end - start, data }),
  );
  expect(data[0]).toBe("aidReport");
  expect(data[1]).toBe(3);
  expect(data[2]).toBeGreaterThanOrEqual(14400);
  expect(data[5]).toBeGreaterThan(1000);
  expect(data.at(-2)).toBeLessThanOrEqual(89);
  expect(data.at(-1)).toBe(0);
  expect(end - start).toBeLessThan(5000000);
});
test("text-only mode has no inherited artwork and returns with one real tap", async ({
  page,
}) => {
  await ready(page);
  await page.locator("#aidOpen").tap();
  await expect(page.locator("#plain80")).toBeVisible();
  const clean = await page.evaluate(() =>
    [...document.querySelectorAll("#plain80,#plain80 *")].every(
      (el) => getComputedStyle(el).backgroundImage === "none",
    ),
  );
  expect(clean).toBe(true);
  await page.locator("#plain80 button").tap();
  await expect(page.locator("#plain80")).toBeHidden();
  expect(await page.evaluate(() => [window.fishing80, quietSession])).toEqual([
    false,
    false,
  ]);
});
test("leaving a focused bridge iframe for the text screen never opens a second pause sheet", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => enterBridge(0));
  const frame = page.frameLocator("#threeFront");
  await frame.locator("#driver").tap();
  const tab = page.frames().find((f) => f.url().includes("three.html"));
  await tab.waitForFunction(() => b.frame >= 3);
  await page.locator("#fish80").tap();
  await expect(page.locator("#plain80")).toBeVisible();
  const before = await tab.evaluate(() => b.frame);
  await page.waitForTimeout(250);
  expect(await tab.evaluate(() => b.frame)).toEqual(before);
  await page.locator("#plain80 button").tap();
  await tab.waitForFunction((n) => b.frame > n, before, { timeout: 4000 });
  expect(await tab.evaluate(() => paused)).toBe(false);
});
