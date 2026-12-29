"use strict";
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { serve, profiles } = require("../server");
const { isolated, touchUI, observe } = require("../helpers");
const { once } = require("node:events");
const root = process.env.BUILT ? "dist" : ".";
const devices = {
  phone: {},
  eco: {},
  desktop: {
    viewport: { width: 1280, height: 720 },
    isMobile: false,
    deviceScaleFactor: 1,
  },
  wide: { viewport: { width: 844, height: 390 } },
};
async function run(
  fn,
  {
    device = "phone",
    profile = profiles[1],
    mouse = false,
    epoch,
    seed,
    route = "",
    init,
  } = {},
) {
  const server = serve(root, profile).listen(0, "127.0.0.1");
  await once(server, "listening");
  const browser = await chromium.launch();
  const c = await isolated(browser, devices[device]),
    page = await c.newPage();
  const errors = [];
  observe(page, errors);
  page.setDefaultTimeout(9000);
  try {
    if (epoch != null) await page.clock.setFixedTime(epoch);
    if (seed)
      await page.addInitScript(
        (q) => localStorage.setItem("flame9-v1", JSON.stringify(q)),
        seed,
      );
    if (init) await page.addInitScript(init);
    const base = "http://127.0.0.1:" + server.address().port + "/";
    await page.goto(base + route, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    await page.waitForFunction(
      () =>
        typeof W !== "undefined" &&
        W.hero &&
        !document.body.hasAttribute("inert"),
      null,
      { timeout: 25000 },
    );
    const ui = await touchUI(page, mouse);
    const shot = async (name) => {
      if (process.env.SHOT)
        await page.screenshot({
          path: "tests/screenshots/" + name + "-" + process.env.SHOT + ".png",
          scale: "css",
        });
    };
    const result = await fn({ page, c, base, ui, shot, errors });
    assert.deepEqual(errors, []);
    return result;
  } finally {
    await browser.close();
    server.close();
  }
}
async function hunt({ page, ui }) {
  await ui.tap("#pages80 button");
  await page.waitForTimeout(510);
  await ui.tap("#content button[onclick*=firstHunt]");
  await page.waitForFunction(() => W.type === "wild");
}
function pixels() {
  const t = document.createElement("canvas");
  t.width = t.height = 48;
  const g = t.getContext("2d", { willReadFrequently: true });
  function blank(src) {
    g.clearRect(0, 0, 48, 48);
    g.drawImage(src, 0, 0, 48, 48);
    return !g
      .getImageData(0, 0, 48, 48)
      .data.some((v, i) => i % 4 === 3 && v > 8);
  }
  let black = 0;
  const data = c.getImageData(0, 0, land.width, land.height).data;
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 6; j++) {
      const k =
        4 *
        (Math.floor((land.width * (i + 0.5)) / 11) +
          land.width * Math.floor((land.height * (j + 0.5)) / 6));
      if (data[k] + data[k + 1] + data[k + 2] === 0) black++;
    }
  return {
    zone: p.r.zone,
    dpr: devicePixelRatio,
    tiles: scaled80.size,
    blank: [...scaled80.values()].filter(blank).length,
    black,
    peak: pics.size,
  };
}
async function settled(page) {
  await page.waitForFunction(
    () =>
      W.cam &&
      W.back?.complete &&
      W.back.naturalWidth &&
      [...pics.values()].every((v) => v.complete && v.naturalWidth),
    null,
    { timeout: 40000 },
  );
  await page.waitForTimeout(600);
  return page.evaluate(pixels);
}
async function mapTest({ page, ui, shot }, device, zone) {
  if (!zone) {
    await hunt({ page, ui });
    await page.waitForTimeout(210);
    if (process.env.CAPTURE_WIRE) await shot("f0");
  } else {
    await page.waitForFunction(() => W.cam);
    await ui.tap("#land");
  }
  const result = await settled(page);
  if (!zone) await shot("f1");
  assert.equal(result.zone, zone || 1);
  assert.equal(result.dpr, device === "desktop" ? 1 : 3);
  assert.ok(result.tiles > 0, JSON.stringify(result));
  assert.equal(result.black + result.blank, 0, JSON.stringify(result));
  return result;
}
async function forgeTest({ page, ui, shot }) {
  await ui.tap("#paths80");
  for (const label of ["角色", "鍛造", /^一鍵強化/]) {
    await page.waitForTimeout(510);
    await ui.tapText(label);
  }
  await page.waitForSelector("#ask80[open]");
  await page.waitForTimeout(520);
  await ui.tapText("確定");
  await page.waitForTimeout(240);
  await shot("f2");
  const result = await page.evaluate(() => ({
    open: $("ask80").open,
    levels: p.forge.reduce((a, b) => a + b),
  }));
  assert.ok(!result.open && result.levels > 0, JSON.stringify(result));
  return result;
}
async function rangedTest({ page, ui, shot }) {
  await hunt({ page, ui });
  await page.evaluate(() => {
    p.lv = 120;
    p.r.job = 1;
    p.r.afk = false;
    W.to = null;
    W.aim = null;
    const m = W.mobs.find((a) => a.alive && !a.boss);
    W.mobs = [m];
    W.target = m;
    Object.assign(m, {
      x: W.hero.x + 245,
      y: W.hero.y,
      stun: 99,
      hp: 1e12,
      max: 1e12,
    });
    W.cool.fill(0);
    W.dirty = true;
  });
  await page.waitForTimeout(450);
  return ui.holdAttackAnd(async () => {
    await page.waitForFunction(
      () => W.recovery?.slot === -1 && !!keys.striking,
    );
    for (let i = 0; i < 4; i++) {
      await ui.tap('#hotbar [data-slot="1"]');
      await page.waitForTimeout(400);
      if (await page.evaluate(() => W.cool[1] > 0)) break;
    }
    await shot("f3");
    const result = await page.evaluate(() => ({
      held: !!keys.striking,
      cooldown: W.cool[1],
    }));
    assert.ok(result.held && result.cooldown > 0, JSON.stringify(result));
    return result;
  });
}
async function main() {
  const names = process.argv.slice(2);
  let failed = 0;
  for (const [name, fn] of Object.entries({
    F1: (ctx) => mapTest(ctx, "phone", 0),
    F2: forgeTest,
    F3: rangedTest,
  })) {
    if (names.length && !names.includes(name)) continue;
    try {
      console.log(
        name,
        "PASS",
        await run(fn, { profile: process.env.FAST ? [0, 0] : profiles[1] }),
      );
    } catch (e) {
      console.error(name, "FAIL", e.stack.slice(0, 480));
      failed++;
    }
  }
  if (failed) process.exitCode = 1;
}
module.exports = { run, mapTest, settled, pixels, profiles, hunt };
if (require.main === module) main();
