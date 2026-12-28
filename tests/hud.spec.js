const {
  test,
  expect,
  sizes,
  ready,
  fingers,
  simulation,
} = require("./helpers");
function inspect80() {
  const controls = [...document.querySelectorAll("button,.direction")].filter(
    (e) =>
      e.getClientRects().length &&
      !e.closest("#overlay,#home,#break,#end,dialog,#m21Rest"),
  );
  const failures = [];
  const notch = innerWidth > innerHeight ? 44 : 0;
  const task = document.getElementById("quest80");
  if (
    task?.offsetWidth &&
    task.getBoundingClientRect().bottom + 12 >
      document.querySelector("#realm .direction").getBoundingClientRect().top
  )
    failures.push(["quest clipped"]);

  let keys = [];
  const name = (e) => e.id || e.dataset.k80 || e.textContent.trim().slice(0, 5);
  for (const e of controls) {
    const r = e.getBoundingClientRect(),
      n = name(e),
      k = e.dataset.k80;
    const min = k === "hit" ? 84 : /^s\d|^dash/.test(k) ? 56 : 40;
    if (
      Math.min(r.width, r.height) < min - 0.1 ||
      r.x < notch - 0.1 ||
      r.right > innerWidth - notch + 0.1 ||
      r.top < 0 ||
      r.bottom > innerHeight + 0.1
    )
      failures.push([n, "size or inset", r.x, r.y, r.width, r.height]);
    if (k) keys.push(k);
    for (const el of [e, ...e.querySelectorAll("*")]) {
      if (
        el.getClientRects().length &&
        [...el.childNodes].some(
          (v) => v.nodeType === 3 && v.nodeValue.trim(),
        ) &&
        parseFloat(getComputedStyle(el).fontSize) < 12
      )
        failures.push([n, "font", el.tagName, getComputedStyle(el).fontSize]);
    }
    const target = document.elementFromPoint(
      r.x + r.width / 2,
      r.y + r.height / 2,
    );
    if (!e.contains(target))
      failures.push([n, "covered", target?.id || target?.className]);
    for (const other of controls.slice(0, controls.indexOf(e))) {
      const q = other.getBoundingClientRect(),
        d = Math.hypot(
          Math.max(0, r.left - q.right, q.left - r.right),
          Math.max(0, r.top - q.bottom, q.top - r.bottom),
        );
      if (d < 11.9) failures.push([name(other), n, "gap", d.toFixed(2)]);
    }
  }
  for (const id of ["stick", "hit", "s0", "s1", "pause"])
    if (!keys.includes(id)) failures.push(["missing", id]);
  return failures;
}
test("seven sizes, both hands, eight battlefields and village use safe, spaced controls", async ({
  page,
}) => {
  test.setTimeout(120000);
  const failures = [];
  for (const mode of [
    "town",
    "wild",
    "cup",
    "shoal",
    "boat",
    "watch",
    "camp",
    "city",
    "bridge",
  ]) {
    await ready(page);
    await page.evaluate((mode) => {
      p.lv = 150;
      const entry = {
        town: () => {},
        wild: () => travel(1),
        cup: startCup,
        shoal: startShoal,
        boat: () => startBoat(0),
        watch: () => watchStart(false, true),
        camp: () => start(),
        city: () => {
          p.r.m21Choice[0] = 1;
          m21Start(0, 0);
        },
        bridge: () => enterBridge(0),
      };
      entry[mode]();
      if (!$("realm").hidden) updateWorldUI(true);
      fishButton80();
    }, mode);
    if (mode === "bridge")
      await page.frameLocator("#threeFront").locator("#driver").waitFor();
    const frame =
      mode === "bridge"
        ? page.frames().find((f) => f.url().includes("three.html"))
        : page;
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await frame.waitForFunction((w) => innerWidth === w, width, {
        polling: 40,
      });
      for (const left of [false, true]) {
        await page.evaluate(
          ({ width, height, left }) => {
            const doc = document.documentElement;
            for (const key of ["L", "R"])
              doc.style.setProperty(
                "--notch" + key,
                (width > height ? 44 : 0) + "px",
              );
            Object.assign(p.r, {
              padSize: left ? 1 : 0,
              padLeft80: left,
              padX80: left ? 2 : 0,
              padY80: left ? 2 : 0,
            });
            for (const { box } of touchPads) size80(box.ownerDocument);
          },
          { width, height, left },
        );
        const found = await frame.evaluate(inspect80);
        if (found.length) failures.push([mode, width, left, found]);
      }
    }
  }
  console.log("HUD80", JSON.stringify(failures));
  expect(failures.slice(0, 4)).toEqual([]);
});
test("first boss from a new character, no level grant, nine gestures or fewer", async ({
  page,
  browserName,
}) => {
  await page.addInitScript(() => {
    let seed = 7284;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  });
  await ready(page);
  let touches = 0;
  const tap = async (selector) => {
    touches++;
    await page.waitForFunction(() => !menu || performance.now() > panelInputAt);
    await page.locator(selector).tap({ timeout: 6000 });
  };
  if (browserName === "chromium") {
    const f = await fingers(page);
    const slide = async (selector, x, y) => {
      touches++;
      const pt = await f.point(selector, 3);
      await f.start(pt);
      const end = { ...pt, x: pt.x + x, y: pt.y + y };
      await f.move(end);
      await f.end(end);
    };
    await slide("#realm .direction", 32, 0);
    const attack = await f.point("#realm .strikeKey", 2);
    touches++;
    await f.start(attack);
    await page.waitForFunction(() => p.r.lesson80 === 3, null, {
      timeout: 6000,
    });
    await f.end(attack);
    await slide("#hotbar [data-slot='0']", 15, -68);
    await page.waitForFunction(() => !!W.practiceRing80, null, {
      timeout: 6000,
    });
    await tap("#leapNow");
    expect(await page.evaluate(() => p.r.lesson80)).toBe(15);
  }
  await tap("#quest80");
  await tap("#content [onclick='applyMuster()']");
  await tap("#content [onclick='firstHunt80()']");
  await page.waitForFunction(
    () => W.type === "wild" && W.mobs.some((m) => m.boss && m.alive),
  );
  await simulation(page);
  if (browserName === "chromium") {
    const f = await fingers(page);
    touches++;
    await f.start(await f.point("#realm .strikeKey", 1));
  } else await tap("#realm .strikeKey");
  const result = await page.evaluate(() => {
    const boss = W.mobs.find((m) => m.boss);
    let seconds = 0;
    while (boss.alive && seconds < 180 && !menu) {
      fastForward(1);
      seconds++;
    }
    return [boss.alive, p.r.counts.boss, seconds, menu];
  });
  console.log("FIRST80", touches, result);
  expect(touches).toBeLessThanOrEqual(9);
  expect(result.slice(0, 2)).toEqual([false, 1]);
});
test("dialog cancel preserves state, settings and selected hand survive reload", async ({
  page,
}) => {
  await ready(page);
  async function tap(selector) {
    await page.waitForTimeout(510);
    await page.locator(selector).first().tap();
  }
  await tap("#paths80");
  await tap('#content [onclick="controlsPanel()"]');
  for (const key of ["padLeft80", "padX80", "padY80"])
    await tap('#content [onclick*="' + key + '"]');
  await tap("#content .close");
  await tap("#paths80");
  await tap('#content [onclick="character80()"]');
  await tap('#content [onclick*="forge"]');
  const before = await page.evaluate(() => [p.cash, p.forge]);
  await tap('#content [onclick="batchForge()"]');
  await tap('#ask80[open] button[value=no]');
  await expect(page.locator("#ask80")).not.toBeVisible();
  expect(await page.evaluate(() => [p.cash, p.forge])).toEqual(before);
  await ready(page);
  expect(
    await page.evaluate(() => [p.r.padLeft80, p.r.padX80, p.r.padY80]),
  ).toEqual([true, 1, 1]);
});
test("real pad steers and activates the drummer and the watch post", async ({
  page,
}) => {
  await ready(page);
  const actions = await page.evaluate(() => {
    p.lv = 150;
    function gesture() {
      const pad = document.querySelector("#realm .direction"),
        box = pad.getBoundingClientRect();
      const press = (e, x, y) => {
        // Keyboard/accessibility test via the same app handlers.
        const held = e.setPointerCapture;
        e.setPointerCapture = () => {};
        e.onpointerdown({
          pointerId: 8,
          button: 0,
          preventDefault() {},
          clientX: x,
          clientY: y,
        });
        e.setPointerCapture = held;
        e.dispatchEvent(new PointerEvent("pointerup", { pointerId: 8 }));
      };
      press(pad, box.right - 8, box.top + box.height / 2);
      press(document.querySelector("#realm .strikeKey"), 0, 0);
    }
    startBoat(0);
    updateWorldUI(true);
    W.boat.t = 1;
    gesture();
    const dir = W.boat.dir80,
      ok = W.boat.pressed === W.boat.stroke;
    travel(0);
    watchStart(false, true);
    updateWorldUI(true);
    gesture();
    return [dir, ok, W.watch.cursor80, W.watch.pads[1].type >= 0];
  });
  expect(actions).toEqual([2, true, 1, true]);
});
