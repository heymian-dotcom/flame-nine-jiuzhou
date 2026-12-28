const { run, hunt } = require("./run");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
async function battle({ page, ui }, bridge) {
  async function press(selector) {
    await page.waitForTimeout(510);
    await ui.tap(selector);
  }
  let root = page;
  if (bridge) {
    await press('#content [onclick="enterBridge(0)"]');
    await page.frameLocator("#threeFront").locator(".strikeKey").waitFor();
    root = page.frames().find((f) => f.url().includes("three.html"));
  } else {
    await press('#content [onclick="m21Town(0)"]');
    await press('#content [onclick="m21Pick(0,1)"]');
    await press('#content [onclick="m21Ready(0,0)"]');
    await press('#content [onclick="m21Start(0,0)"]');
  }
  const finger = await ui.f.point(
    bridge ? "#hud .strikeKey" : ".m21Stage .strikeKey",
    1,
    0,
    0,
    root,
  );
  await ui.f.start(finger);
  try {
    for (const slot of [0, 2]) {
      const s = await ui.f.point(
        bridge ? '.spell[onclick="use(' + slot + ')"]' : "#m21Key" + slot,
        2,
        0,
        0,
        root,
      );
      await ui.f.start(finger, s);
      await ui.f.end(s);
      const result = await root.evaluate(
        ([slot, bridge]) => {
          const state = bridge ? b : m21Battle;
          return { held: state.keys.striking, cd: state.cd[slot] };
        },
        [slot, bridge],
      );
      console.log(bridge ? "bridge" : "city", slot, result);
      assert.ok(result.held && result.cd > 0);
      if (slot === 2) {
        await page.waitForTimeout(350);
        await ui.f.start(finger, s);
        await ui.f.end(s);
        const reason = await page.locator("#toast").textContent();
        console.log("cooldown", bridge, reason);
        assert.match(reason, /回氣/);
      }
    }
  } finally {
    await ui.f.end(finger);
  }
}
async function feedback({ page, ui }) {
  await hunt({ page, ui });
  await simulation(page);
  await page.evaluate(() => {
    p.r.job = 2;
    p.r.afk = false;
    W.cool.fill(0);
    W.target = null;
  });
  await ui.tap('#hotbar [data-slot="2"]');
  const before = await page.locator("#toast").textContent();
  await ui.tap('#hotbar [data-slot="0"]');
  const after = await page.locator("#toast").textContent();
  assert.ok(await page.evaluate(() => W.cool[2] > 0));
  console.log("feedback", JSON.stringify([before, after]));
  assert(before !== after && /收招/.test(after));
}
(async () => {
  for (const name of ["bridge", "city", "feedback"]) {
    if (process.argv[2] && process.argv[2] !== name) continue;
    try {
      await run(
        name === "feedback"
          ? feedback
          : (ctx) => battle(ctx, name === "bridge"),
        {
          route:
            name === "feedback"
              ? ""
              : "?" + name.replace("bridge", "war") + "=1",
          profile: [50, 30],
        },
      );
    } catch (e) {
      console.error(name, e.stack.slice(0, 400));
      process.exitCode = 1;
    }
  }
})();
