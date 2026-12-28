const { test, expect, ready } = require("../helpers");
test("216 soldiers at 4x CPU throttle render at 30+ FPS with continuous movement", async ({
  page,
}) => {
  await ready(page);
  await page.evaluate(() => enterBridge(0));
  await page.frameLocator("#threeFront").locator("#driver").waitFor();
  const f = page.frames().find((v) => v.url().includes("three.html"));
  await f.evaluate(() => {
    if (!fullMap) changeView();
    pause(true);
    // Aim straight through the central crossing, not into a river bank.
    b.hero.y = lanes[1];
    b.hero.x = 222;
    window.sample80 = [];
    const sprite = unit;
    unit = function (u, t) {
      if (u.me) sample80.push([performance.now(), u.x, b.frame]);
      return sprite(u, t);
    };
  });
  const dev = await page.context().newCDPSession(page);
  await dev.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const data = await f.evaluate(
    () =>
      new Promise((done) => {
        const start = performance.now();
        pause(false);
        b.keys.axis = { dx: 1, dy: 0, speed: 1 };
        b.manual = 1;
        let calls = 0;
        function sample(now) {
          calls++;
          if (now - start < 2800) {
            requestAnimationFrame(sample);
            return;
          }
          const run = sample80.slice(4);
          const diff =
            run.length > 1 ? run[run.length - 1][0] - run[0][0] : Infinity;
          done({
            calls,
            frames: sample80.length,
            fps: (1000 * (run.length - 1)) / diff,
            sim: new Set(run.map((s) => s[2])).size,
            moves: new Set(run.map((s) => s[1])).size,
            run: run.length,
            alive: b.units.filter((u) => !u.dead).length,
          });
        }
        requestAnimationFrame(sample);
      }),
  );
  await dev.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  console.log("Bridge 4x CPU", JSON.stringify(data));
  expect(data.alive).toBe(216);
  expect(data.frames).toBe(data.calls);
  expect(data.moves).toBe(data.run);
  expect(data.fps).toBeGreaterThanOrEqual(30);
});
