const { test, expect, ready } = require("./helpers");
const compare = require("./rig-pixels");
test("six original costumes, 42 adjacent weapon changes and alternating running legs", async ({
  page,
  fastForward,
}, info) => {
  const { classes, tiers, bounds, proof } = await page.evaluate(compare);
  const image = Buffer.from(proof.split(",")[1], "base64");
  await info.attach("six-jobs", { body: image, contentType: "image/png" });
  if (process.env.RIG_CAPTURE && info.project.name === "chromium")
    require("node:fs").writeFileSync("tests/screenshots/wp4-six.png", image);
  console.log("CLASS", classes.join(","), "TIER", tiers.join(","));
  expect(classes.length).toBe(15);
  expect(tiers.length).toBe(42);
  expect(Math.min(...classes)).toBeGreaterThanOrEqual(25);
  expect(Math.min(...tiers)).toBeGreaterThanOrEqual(6);
  expect(bounds).toEqual(Array(6).fill([1, -1]));
});
test("world, city, camp and the bridge render the selected job, weapon and regalia", async ({
  page,
}) => {
  await ready(page);
  const first = await page.evaluate(async () => {
    p.lv = 180;
    p.r.job = 4;
    p.gear[0].g = 12;
    p.r.bPhoenix = true;
    p.r.bRegalia = 1;
    p.r.mounted = true;
    await rigSheet(4).ready;
    drawWorld();
    p.r.m21Choice[0] = 1;
    m21Start(0, 0);
    const b = m21Battle;
    m21Draw(b, $("m21Play").getContext("2d"));
    const rows = [rigUsed.get(W.hero), rigUsed.get(b.h)];
    m21Exit(false);
    closePanel();
    const render = drawBridgeHero;
    drawBridgeHero = (g, h, ...args) => {
      const ok = render(g, h, ...args);
      if (ok) window.bridgeSnapshot = rigUsed.get(h);
      return ok;
    };
    p.r.enemies = (p.r.origin + 1) % 10;
    enterBridge(0);
    return rows;
  });
  const look = { job: 4, tier: 6, n: 1, ride: true };
  for (const row of first) expect(row).toMatchObject(look);
  await page.waitForSelector('iframe[src*="three"]');
  const f = page.frames().find((x) => x.url().includes("three.html"));
  await f.waitForFunction(() => typeof b !== "undefined" && !!b?.hero);
  await f.evaluate(() => {
    paused = true;
    draw();
  });
  const result = await page.evaluate(() => {
    mode = 0;
    start();
    unit(game.hero);
    return [window.bridgeSnapshot, rigUsed.get(game.hero)];
  });
  for (const row of result) expect(row).toMatchObject(look);
});
test("contact events, idle, alternating lift, hit, fall, ride and quiet mode", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(async () => {
    const failures = [],
      check = (v, k) => {
        if (!v) failures.push(k);
      };
    await rigSheet(0).ready;
    const meta = rigSheet(0).meta;
    const h = { x: 0, y: 0, hp: 20 },
      m = (time, ride = false, walk = false) =>
        rigMotion(h, time, walk, ride, 0, false);
    check(m(0).name === "idle", "idle");
    check(m(0, true).name === "ride", "ride");
    const a = rigJoints(meta, m(0.25 / 2.26, false, true), false);
    const b = rigJoints(meta, m(0.75 / 2.26, false, true), false);
    check(a.legF.y < a.legB.y && b.legF.y > b.legB.y, "lift");
    check(
      rigMotion(h, 1, true, false, 0, true).name === "idle",
      "reduced motion",
    );
    h.guardFlash = 1;
    check(m(1.05).name === "hit", "hit");
    h.hp = 0;
    check(m(2).name === "fall", "fall");
    h.hp = 1;
    for (let j = 0; j < 6; j++)
      for (const slot of [-1, -1, -1, 0, 1, 2]) {
        p.r.job = j;
        const s = queueStrike({ src: h, foe: { x: 117, y: 0 }, job: j, slot });
        check(m(s.at + s.contact - 0.001).phase === 0, "windup " + j);
        check(m(s.at + s.contact).phase === 1, "contact " + j);
        check(
          m(s.at + s.contact + s.active + 0.001).phase === 2,
          "recovery " + j,
        );
      }
    return failures;
  });
  expect(result).toEqual([]);
});
test("new milestone, legacy ownership and independent accessory toggles", async ({
  page,
  fastForward,
}) => {
  const values = await page.evaluate(() => {
    const initial = [p.r.bRegalia, gloryOpen(1)];
    const legacy = readRealm({ bRegalia: 0 }),
      wearing = readRealm({ bRegalia: 1 });
    p.lv = 179;
    p.xp = 0;
    tallyXP(need());
    const unlocked = gloryOpen(1);
    wearGlory(1, false);
    rigAccessory("bPlume", 1, false);
    const first = [p.r.bPlume, p.r.bCloak];
    rigAccessory("bCloak", 1, false);
    const loaded = readRealm(p.r);
    return [
      initial,
      gloryOpen(1, legacy),
      wearing.bRegalia,
      unlocked,
      first,
      loaded.bCloak,
      loaded.bRegalia,
    ];
  });
  expect(values).toEqual([[0, false], true, 1, true, [false, true], false, 1]);
});
test("missing rig uses the three poses then falls back to single-image animation", async ({
  page,
  fastForward,
}) => {
  const result = await page.evaluate(async () => {
    const fetch0 = window.fetch;
    window.fetch = (path, options) =>
      String(path).includes("rig_3.json")
        ? Promise.reject(new Error("synthetic missing art"))
        : fetch0(path, options);
    p.r.job = 3;
    const r = rigSheet(3);
    await r.ready;
    const u = W.hero;
    const restored = r.poses?.filter(Boolean).length;
    const ok = rigDraw(c, u, 120, 0, 1, false);
    r.poses = null;
    const single = !rigDraw(c, u, 120, 0, 1, false);
    drawWorld();
    return [restored, ok, single];
  });
  expect(result).toEqual([3, true, true]);
});
test("opaque feet meet the ground and regalia still draws both earned layers", async ({
  page,
  fastForward,
}) => {
  const data = await page.evaluate(async () => {
    const img = worldArt("beast");
    await Promise.all([
      img.decode(),
      rigSheet(0).ready,
      worldArt("regalia").decode(),
      worldArt("hunterCloak0").decode(),
    ]);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 260;
    const g = cv.getContext("2d", { willReadFrequently: true });
    const foot = [];
    for (let i = 0; i < 6; i++) {
      const w = img.naturalWidth / 3,
        h = img.naturalHeight / 2;
      const box = [(i % 3) * w + 2, ((i / 3) | 0) * h + 1, w - 4, h - 2];
      const pad = rigFoot(img, ...box);
      g.clearRect(0, 0, 260, 260);
      g.drawImage(img, ...box, 0, 200 - 180 * (1 - pad), 180, 180);
      const px = g.getImageData(0, 0, 260, 260).data;
      let bottom = 0;
      for (let j = 3; j < px.length; j += 4)
        if (px[j] > 60) bottom = Math.floor(j / 1040);
      foot.push(bottom);
    }
    Object.assign(p.r, {
      job: 0,
      bGleam: 0,
      bRegalia: 1,
      bPhoenix: true,
      wing: 1,
      huntWear: 1,
      huntShow: true,
    });
    const draw = (bPlume, bCloak) => {
      Object.assign(p.r, { bPlume, bCloak });
      g.clearRect(0, 0, 260, 260);
      g.save();
      g.translate(130, 200);
      rigDraw(g, W.hero, 124, 0.5, 1, false);
      g.restore();
      return cv.toDataURL();
    };
    const both = draw(true, true);
    return {
      foot,
      plume: draw(false, true) !== both,
      cloak: draw(true, false) !== both,
    };
  });
  expect(data.plume).toBe(true);
  expect(data.cloak).toBe(true);
  for (const v of data.foot) expect(Math.abs(v - 199)).toBeLessThanOrEqual(3);
});
