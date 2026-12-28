const { test, expect, ready } = require("./helpers");
test.setTimeout(25000);
const key = "flame9-v1";
async function seed(page, raw) {
  await page.goto("/OFL.txt");
  await page.evaluate(
    ([key, raw]) => localStorage.setItem(key, raw),
    [key, raw],
  );
}
async function saved(page) {
  await page.waitForFunction((k) => localStorage.getItem(k + "-head"), key);
  return page.evaluate((k) => {
    const head = JSON.parse(localStorage.getItem(k + "-head"));
    return {
      slot: head.slot,
      ...JSON.parse(localStorage.getItem(k + "-" + head.slot)),
    };
  }, key);
}
function progress(q) {
  const { name, lv, xp, gear, bag, cash, gold, forge, wins, kills } = q;
  return {
    name,
    lv,
    xp,
    gear,
    bag,
    cash,
    gold,
    forge,
    wins,
    kills,
    realm: Object.fromEntries(
      Object.entries(q.r).filter(([k]) =>
        /^(m21|far|lab|warCash$|ore$|gem$|coin|book$)/.test(k),
      ),
    ),
  };
}
for (const version of ["7.0", "7.1", "7.2"])
  test(
    "upgrade legacy " +
      version +
      " without a lost item, level or campaign field",
    async ({ page }) => {
      const before = require("./fixtures/" + version + ".json"),
        raw = JSON.stringify(before);
      // Match the fixture's day, so the normal rollover cannot change daily fields.
      const day = String(before.r.day);
      await page.clock.setFixedTime(
        new Date(
          day.slice(0, 4) +
            "-" +
            day.slice(4, 6) +
            "-" +
            day.slice(6) +
            "T04:00:00Z",
        ),
      );
      await seed(page, raw);
      await ready(page);
      const initial = await saved(page);
      expect(initial.schema).toBe(80);
      if(version==="7.2"){
        // A cold, unstarted campaign receives a new map. The live clock
        // and town recovery may tick between boot and the first commit.
        const audit=require("../tools/save-diff").diff(before,initial.data);
        expect(audit.missing).toEqual([]);
        expect(audit.changed.filter(path=>!/^\/r\/(eastSeed|eastSelected|eastCap|eastOwner|eastPlace|eastPlan|minutes|dailyMinutes|hpRatio)(?:\/|$)/.test(path))).toEqual([]);
        expect(initial.data.r.hpRatio).toBeGreaterThanOrEqual(before.r.hpRatio);
      }
      // All three legacy fixtures have 5–7 first-lane wins and no lord.
      // Require the original fields AND the exact additive 8.0 projection.
      const expected = progress(before);
      Object.assign(expected.realm, {
        m21CycleDay80: before.r.m21Start,
        m21Road80: [1, ...Array(62).fill(0)],
        m21Old80: Array.from({ length: 21 }, (_, i) =>
          (i === 0 ? before.r.m21Front[0] : 0) + ((before.r.m21Gold >> i) & 1)
        ),
        m21Event80: 0,
        m21Week80: 0,
        m21WeekBest80: Array(21).fill(0),
        m21Times80: Array(147).fill(0),
      });
      expect(progress(initial.data)).toEqual(expected);
      await page.evaluate(() => saveWorld());
      const next = await saved(page);
      expect(next.rev).toBeGreaterThan(initial.rev);
      expect(next.slot).not.toBe(initial.slot);
      expect(
        await page.evaluate(
          (k) => [localStorage.getItem(k), localStorage.getItem(k + "-pre80")],
          key,
        ),
      ).toEqual([raw, raw]);
      await ready(page);
      expect(await page.evaluate(() => p.lv)).toBe(before.lv);
      expect(progress((await saved(page)).data)).toEqual(expected);
    },
  );
for (const [desc, mutate] of [
  ["truncated JSON", () => '{ "name": "未完成",'],
  [
    "null equipment",
    (q) => {
      q.gear = null;
      return JSON.stringify(q);
    },
  ],
  [
    "empty slot",
    (q) => {
      q.gear[1] = null;
      return JSON.stringify(q);
    },
  ],
  [
    "invalid bag",
    (q) => {
      q.bag = [null];
      return JSON.stringify(q);
    },
  ],
  [
    "invalid forge",
    (q) => {
      q.forge[1] = -2;
      return JSON.stringify(q);
    },
  ],
  [
    "invalid wins",
    (q) => {
      q.wins = null;
      return JSON.stringify(q);
    },
  ],
  [
    "invalid level",
    (q) => {
      q.lv = -3;
      return JSON.stringify(q);
    },
  ],
])
  test(
    "quarantine " + desc + " without writing a new character",
    async ({ page }) => {
      const raw = mutate(structuredClone(require("./fixtures/7.2.json")));
      await seed(page, raw);
      await page.goto("/");
      await expect(page.locator("#rescue80")).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "存檔救援" }),
      ).toBeVisible();
      await page.evaluate(() => {
        saveWorld();
        today();
        window.dispatchEvent(new Event("pagehide"));
      });
      if (desc === "truncated JSON") await page.waitForTimeout(4100);
      const report = await page.evaluate(
        (k) => [
          localStorage.getItem(k),
          localStorage.getItem(
            Object.keys(localStorage).find((n) =>
              n.startsWith(k + "-corrupt-"),
            ),
          ),
          localStorage.getItem(k + "-head"),
          localStorage.getItem(k + "-a"),
          localStorage.getItem(k + "-b"),
        ],
        key,
      );
      expect(report).toEqual([raw, raw, null, null, null]);
    },
  );
test("damaged checksum offers the previous verified slot and snapshots", async ({
  page,
}) => {
  await ready(page);
  await saved(page);
  await page.evaluate(() => {
    p.lv = 321;
    saveWorld();
    writeSnapshot("自動備份");
    p.lv = 500;
    saveWorld();
  });
  const old = await saved(page);
  await page.evaluate((k) => {
    const n = k + "-" + JSON.parse(localStorage.getItem(k + "-head")).slot;
    const item = JSON.parse(localStorage.getItem(n));
    item.data.gold += 1;
    localStorage.setItem(n, JSON.stringify(item));
  }, key);
  await page.reload();
  await expect(page.locator("#rescue80")).toContainText("自動備份");
  await page.getByRole("button", { name: /槽 [AB].*321/ }).tap();
  await page.waitForFunction(
    () =>
      !document.querySelector("#rescue80")?.open &&
      typeof W !== "undefined" &&
      W.cam,
  );
  const restored = await saved(page);
  expect(restored.rev).toBeGreaterThan(old.rev);
  expect(restored.data.lv).toBe(321);
});
test("a short array and a corrupt cell do not erase adjacent progress", async ({
  page,
}) => {
  await ready(page);
  const result = await page.evaluate(() => {
    const old = {
      ...p.r,
      m21Front: [5, 2, 3, 4],
      forge: [1],
      m21Choice: [1, NaN, 2],
      claimed: [3, 9],
      labWins: [5, -1, 2],
      bossTime: Array(69).fill(Date.now() + 21000),
    };
    const r = readRealm(old);
    return [
      r.m21Front.slice(0, 5),
      r.m21Front.length,
      r.m21Choice.slice(0, 3),
      r.claimed,
      r.labWins.slice(0, 3),
      r.bossTime.length,
      r.bossTime[68] > 0,
    ];
  });
  expect(result).toEqual([
    [5, 2, 3, 4, 0],
    63,
    [1, 0, 2],
    [3, 9],
    [5, 0, 2],
    69,
    true,
  ]);
});
for (const fallback of [false, true])
  test(
    "background Lv.321 cannot overwrite Lv.500 via " +
      (fallback ? "heartbeat" : "Web Locks"),
    async ({ page, context }) => {
      if (fallback)
        await context.addInitScript(() =>
          Object.defineProperty(navigator, "locks", { value: undefined }),
        );
      await ready(page);
      await saved(page);
      await page.evaluate(() => {
        p.lv = 321;
        saveWorld();
      });
      const previous = await saved(page);
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          value: true,
          configurable: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      const b = await context.newPage();
      await ready(b);
      await b.waitForFunction(
        (w) => JSON.parse(localStorage.getItem(key + "-head")).writer !== w,
        previous.writer,
      );
      await b.evaluate(() => {
        p.lv = 500;
        saveWorld();
      });
      expect((await saved(b)).data.lv).toBe(500);
      await b.close();
      await page.evaluate(() => {
        delete document.hidden;
        document.dispatchEvent(new Event("visibilitychange"));
        saveWorld();
      });
      await expect(page.locator("#rescue80")).toContainText(
        "另一個分頁有較新進度",
      );
      await page.waitForTimeout(4050);
      expect((await saved(page)).data.lv).toBe(500);
      await Promise.all([
        page.waitForEvent("load"),
        page.getByRole("button", { name: "載入較新" }).tap(),
      ]);
      await page.waitForFunction(
        () =>
          typeof p !== "undefined" &&
          p.lv === 500 &&
          typeof W !== "undefined" &&
          W.cam,
      );
    },
  );
test("writing stops before a torn readback can become authoritative", async ({
  page,
}) => {
  await ready(page);
  const before = await saved(page);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      return write.call(this, k, /-(a|b)$/.test(k) ? v.slice(0, -3) : v);
    };
    p.lv = 501;
    saveWorld();
  });
  await expect(page.locator("#storageWarning80")).toBeVisible();
  const current = await saved(page);
  expect(current.rev).toBe(before.rev);
  expect(current.data.lv).toBe(before.data.lv);
});
for (const denied of ["SecurityError", "QuotaExceededError"])
  test("visible export warning for " + denied, async ({ page }) => {
    await page.addInitScript((name) => {
      const fail = () => {
        throw new DOMException("test only", name);
      };
      if (name === "SecurityError")
        Object.defineProperty(window, "localStorage", { get: fail });
      else Storage.prototype.setItem = fail;
    }, denied);
    await ready(page);
    await expect(page.locator("#storageWarning80")).toContainText("匯出");
  });
test("calendar rollback, refund and backup boundaries", async ({ page }) => {
  await ready(page);
  await saved(page);
  const report = await page.evaluate(() => {
    const r = p.r;
    r.minutes = 9.995;
    p.lv = 49;
    scheduleSnapshot();
    r.minutes = 10;
    saveWorld();
    p.lv = 50;
    saveWorld();
    const count = historyEntries().length;
    r.day = dayKey() - 1;
    r.dailyMinutes = 25;
    today();
    const after = historyEntries().length;
    r.day = dayKey() + 1;
    r.today = { kill: 26 };
    r.claimed = [3];
    r.paid = 4;
    today();
    const posts = r.practicePosts;
    drillStart(0);
    r.drillStart = Date.now() + 50000;
    r.drillEnd = r.drillStart + 1800000;
    cancelFutureDrill();
    cancelFutureDrill();
    r.aidStart = Date.now() + 50000;
    cancelFutureAid();
    return [
      count,
      after,
      r.paid,
      r.claimed,
      r.today.kill,
      posts === r.practicePosts,
      r.drillType,
      r.aidStart,
    ];
  });
  expect(report).toEqual([2, 3, 4, [3], 26, true, 0, 0]);
});
test("import is backed up, while a rejected import never changes progress", async ({
  page,
}) => {
  await ready(page);
  await saved(page);
  await page.evaluate(() => {
    p.lv = 127;
    saveWorld();
  });
  await page.evaluate(() => {
    window.import80 = loadCharacter({ ...p, lv: 200, name: "匯入甲" }, "匯入前");
  });
  await page.locator('#ask80 [value="yes"]').tap();
  await page.evaluate(() => window.import80);
  const data = await saved(page);
  expect(data.data.lv).toBe(200);
  expect(
    await page.evaluate(
      () => historyEntries().find((h) => h.label === "匯入前").data.lv,
    ),
  ).toBe(127);
  expect(
    await page.evaluate(async () => {
      try {
        await loadCharacter({ ...p, bag: [null] }, "匯入前");
        return false;
      } catch {
        return true;
      }
    }),
  ).toBe(true);
  expect((await saved(page)).data.lv).toBe(200);
});
test("recovery never overwrites the veteran slot", async ({ page }) => {
  const original = JSON.stringify(require("./fixtures/7.0.json"));
  await seed(page, "{");
  await page.evaluate(
    ([k, val]) => localStorage.setItem(k + "-veteran", val),
    [key, original],
  );
  await page.goto("/");
  await page.getByText("開新角", { exact: true }).tap();
  await Promise.all([
    page.waitForEvent("load"),
    page.getByText(/確認開新角/).tap(),
  ]);
  expect((await saved(page)).data.lv).toBe(1);
  expect(
    await page.evaluate((k) => localStorage.getItem(k + "-veteran"), key),
  ).toBe(original);
});
