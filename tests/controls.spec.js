const {
  test,
  expect,
  ready,
  sizes,
  fingers,
  simulation,
} = require("./helpers");

function bossTestSetup() {
  const initial = JSON.stringify(p);
  window.stage80 = (mode) => {
    let seed = 0x4815;
    Math.random = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    Object.assign(p, JSON.parse(initial));
    // Compare held vs assisted at the encounter's own level. A 2400
    // character now kills the level 18 demon before the 8 s sample ends.
    p.lv = mode==="sanctum"?demonBook[0][1]:mode==="hall"?palaces[0].lv:mode==="voyage"?horizons[0].lv:2400;
    if(["voyage","sanctum","hall"].includes(mode))p.gear=p.gear.map(a=>({...a,l:p.lv,g:grade80(p.lv)}));
    Object.assign(p.r, {
      afk: true,
      job: 0,
      kinTier: 1,
      outAuto: true,
      labAuto: true,
    });
    p.r.palacePart[0] = 4;
    p.r.palaceTier[0] = 1;
    p.r.palaceSeed[0] = 19435;
    newMap("town", "測試", "village", p.lv, 920, 655);
    switch (mode) {
      case "out":
        outStart(0, 0, 0, true);
        break;
      case "hall":
        enterHall(0, 1);
        break;
      case "voyage":
        beginVoyage(0, 1, false);
        break;
      case "lab":
        labStart(0, 0, 5);
        break;
      case "sanctum":
        startSanctum(0, 2);
        break;
      case "kin":
        startKin(true);
        break;
    }
    const b =
      W.out?.boss || W.hall?.boss || W.voyage?.b || W.lab?.boss || W.trial?.b;
    if (!b) throw Error(mode + " failed to enter " + W.type);
    updateWorldUI(true);
    window.boss80 = b;
  };
}

test("six boss modes: held attack vs assisted, 8 seconds each", async ({
  page,
  browserName,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00+08:00"));
  await ready(page);
  await simulation(page);
  await page.evaluate(bossTestSetup);
  const f = browserName === "chromium" ? await fingers(page) : null;
  const data = [];
  for (const mode of ["out", "hall", "voyage", "lab", "sanctum", "kin"]) {
    const pair = [];
    for (const hold of [false, true]) {
      await page.evaluate((m) => stage80(m), mode);
      if (hold) {
        if (f) await f.start(await f.point("#realm .strikeKey", 2));
        else
          await page.evaluate(() => {
            keys.striking = true;
          });
      }
      const result = await page.evaluate(() => {
        const b = boss80,
          initial = b.hp;
        fastForward(8);
        return [(initial - b.hp) / b.max, !!keys.striking, W.type];
      });
      expect(result[1], mode).toBe(hold);
      if (hold && f) await f.end();
      else
        await page.evaluate(() => {
          keys.striking = false;
        });
      pair.push(result[0]);
    }
    data.push([mode, ...pair, pair[1] / pair[0]]);
  }
  console.log("BOSS", JSON.stringify(data));
  for (const [name, a, b] of data) {
    expect.soft(a, name).toBeGreaterThan(0);
    expect.soft(b, name).toBeGreaterThanOrEqual(a * 1.2);
  }
});

test("boss HUD leaves the joystick and leap reachable at nine sizes", async ({
  page,
}) => {
  await ready(page);
  await simulation(page);
  await page.evaluate(() => {
    p.lv = 120;
    startSanctum(0, 0);
    updateWorldUI(true);
  });
  for (const [width, height] of [...sizes, [932, 430], [1024, 768]]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction((w) => innerWidth === w, width, { polling: 50 });
    const value = await page.evaluate(() => {
      updateWorldUI(true);
      const d = document.querySelector("#realm .direction");
      const r = d.getBoundingClientRect(),
        radius = r.width / 2;
      let pass = 0,
        total = 0;
      for (let x = -radius + 0.5; x < radius; x += 2)
        for (let y = -radius + 0.5; y < radius; y += 2) {
          if (Math.hypot(x, y) > radius) continue;
          total++;
          if (
            d.contains(
              document.elementFromPoint(
                r.left + radius + x,
                r.top + radius + y,
              ),
            )
          )
            pass++;
        }
      const b = $("leapNow"),
        l = b.getBoundingClientRect();
      return {
        reach: pass / total,
        leap:
          document.elementFromPoint(
            l.left + l.width / 2,
            l.top + l.height / 2,
          ) === b,
      };
    });
    expect.soft(value.reach, width + " pad").toBeGreaterThanOrEqual(0.95);
    expect.soft(value.leap, width + " leap").toBe(true);
  }
  await page.touchscreen.tap(
    ...(await page.evaluate(() => {
      const r = $("leapNow").getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    })),
  );
  expect(await page.evaluate(() => !!W.jump)).toBe(true);
});

test("one counter per press even while the timer changes", async ({
  page,
  browserName,
}) => {
  await ready(page);
  await simulation(page);
  await page.evaluate(bossTestSetup);
  await page.evaluate(() => {
    stage80("out");
    window.hits80 = 0;
    window.firstKey80 = $("counter").querySelector("button");
    const real = outKey;
    outKey = (i) => {
      window.hits80++;
      real(i);
    };
  });
  const f = browserName === "chromium" ? await fingers(page) : null;
  const selector = "#counter button:first-of-type";
  const button = page.locator(selector);
  let count = 0;
  for (const delay of f ? [60, 200, 320, 500] : [0]) {
    for (let i = 0; i < 10; i++) {
      await page.evaluate(() => {
        W.out.cd[0] = 0;
        outHud();
      });
      if (f) {
        const q = await f.point(selector, 1);
        await f.start(q);
        await page.evaluate(() => {
          W.out.at += 0.18;
          outHud();
        });
        await page.waitForTimeout(delay);
        await f.end();
      } else await button.tap();
      expect(
        await page.evaluate(() => [
          hits80,
          firstKey80 === $("counter").querySelector("button"),
        ]),
      ).toEqual([++count, true]);
    }
  }
});

test("delayed compatibility click after DOM replacement, then keyboard activation", async ({
  page,
}) => {
  await ready(page);
  await simulation(page);
  await page.evaluate(bossTestSetup);
  const result = await page.evaluate(() => {
    stage80("out");
    const node = $("counter").querySelector("button");
    let times = 0;
    outKey = () => {
      times++;
    };
    const q = {
      clientX: 97,
      clientY: 217,
      pointerType: "touch",
      pointerId: 89,
      bubbles: true,
    };
    node.setPointerCapture = () => {};
    node.dispatchEvent(new PointerEvent("pointerdown", q));
    node.dispatchEvent(new PointerEvent("pointerup", q));
    const next = node.cloneNode(true);
    node.replaceWith(next);
    const rawClick = () =>
      next.dispatchEvent(new MouseEvent("click", { ...q, detail: 1 }));
    fastForward(0.68);
    rawClick();
    const ghost = times;
    next.click();
    return [ghost, times];
  });
  expect(result).toEqual([1, 2]);
});

test("a new result survives repeated attack taps, timed taps and backdrop touches", async ({
  page,
  browserName,
}) => {
  await ready(page);
  const advance = await simulation(page);
  const f = browserName === "chromium" ? await fingers(page) : null;
  const button = await page.locator("#realm .strikeKey").boundingBox();
  const xy = [button.x + button.width / 2, button.y + button.height / 2];
  const tap = () => page.touchscreen.tap(...xy);
  for (let i = 0; i < 4; i++) await tap();
  if (f) await f.start(await f.point("#realm .strikeKey", 2));
  await page.evaluate(() => {
    W.type = "guild";
    clearRoom();
  });
  if (f) await f.end();
  for (let i = 0; i < 8; i++) {
    await tap();
    await advance(0.05);
  }
  expect(await page.evaluate(() => [menu, striking()])).toEqual([
    "pass",
    false,
  ]);
  await advance(0.1);
  await page.touchscreen.tap(2, 2);
  expect(await page.evaluate(() => menu)).toBe("pass");
  await page.evaluate(() => modal("loot", "戰利品", "神裝"));
  await page.locator(".close").tap();
  await advance(0.6);
  await page.touchscreen.tap(2, 2);
  expect(await page.evaluate(() => menu)).toBe("loot");
  await page.locator(".close").tap();
  expect(await page.evaluate(() => menu)).toBe("");
});

test("backdrop needs a complete gesture on the current panel", async ({
  page,
}) => {
  await ready(page);
  const advance = await simulation(page);
  const open = () => page.evaluate(() => modal("settings", "設定", "測試"));
  await open();
  await advance(0.49);
  await page.mouse.move(2, 2);
  await page.mouse.down();
  await open();
  await advance(0.55);
  await page.mouse.up();
  expect(await page.evaluate(() => menu)).toBe("settings");
  await page.mouse.move(195, 422);
  await page.mouse.down();
  await page.mouse.move(2, 2);
  await page.mouse.up();
  expect(await page.evaluate(() => menu)).toBe("settings");
  await page.mouse.down();
  await page.mouse.move(195, 422);
  await page.mouse.up();
  expect(await page.evaluate(() => menu)).toBe("settings");
  await page.touchscreen.tap(2, 2);
  expect(await page.evaluate(() => menu)).toBe("");
});

test("steering, automatic skills and aimed dash can coexist", async ({
  page,
  browserName,
}) => {
  await ready(page);
  await simulation(page);
  await page.evaluate(() => {
    p.lv = 120;
    p.r.job = 0;
    startSanctum(0, 0);
    const b = W.trial.b;
    Object.assign(W.hero, { x: b.x - 66, y: b.y });
    updateWorldUI(true);
  });
  const f = browserName === "chromium" ? await fingers(page) : null;
  let left;
  if (f) {
    left = await f.point("#realm .direction", 1, -36, 0);
    await f.start(left);
  } else
    await page.evaluate(() => {
      keys.axis = { dx: -1, dy: 0, speed: 1 };
    });
  expect(
    await page.evaluate(() => {
      fastForward(0.05);
      return W.cool[0];
    }),
  ).toBeGreaterThan(0);
  const x = await page.evaluate(() => {
    p.r.afk = false;
    return W.hero.x;
  });
  if (f) {
    const right = await f.point('#hotbar [data-slot="1"]', 2);
    await f.start(left, right);
    await f.end(right);
  } else await page.tap('#hotbar [data-slot="1"]');
  const res = await page.evaluate(() => [W.hero.x, keys.axis?.dx, W.cool[1]]);
  expect(res[0]).toBeCloseTo(x - 320, 0);
  expect(res[1]).toBeLessThan(-0.9);
  expect(res[2]).toBeGreaterThan(0);
  if (f) await f.end();
  const vector = await page.evaluate(() => {
    W.cool[1] = 0;
    const x = W.hero.x,
      y = W.hero.y;
    keys.axis = { dx: -1, dy: 0, speed: 1 };
    worldCast(1, false, { x: 0, y: -1 });
    return [W.hero.x - x, W.hero.y - y];
  });
  expect(vector).toEqual([0, -320]);
});

test("steering in camp keeps automatic combat active", async ({ page }) => {
  await ready(page);
  await simulation(page);
  const result = await page.evaluate(() => {
    mode = 0;
    start();
    const h = game.hero;
    const foe = game.units.find((u) => u.side && u.hp > 0);
    Object.assign(foe, { x: h.x + 50, y: h.y });
    game.auto = true;
    keys.axis = { dx: 0, dy: 1, speed: 1 };
    const y = h.y;
    control(game, [foe], 0.05);
    return [h.y - y, game.cd[0]];
  });
  expect(result[0]).toBeGreaterThan(0);
  expect(result[1]).toBeGreaterThan(0);
});
