const { test, expect, ready, simulation, touchUI } = require("../helpers");
const { panel } = require("../phone/idle");
test("four active hours have bounded retained heap on the live training loop", async ({
  page,
}) => {
  test.setTimeout(120000);
  await ready(page);
  const ui = await touchUI(page);
  const dev = await page.context().newCDPSession(page);
  const measure = async () => {
    await dev.send("HeapProfiler.collectGarbage");
    return (await dev.send("Runtime.getHeapUsage")).usedSize;
  };
  await page.evaluate(() => {
    let seed = 311;
    Math.random = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  });
  await panel(page, ui);
  await ui.tapText("開始掛機");
  await page.waitForFunction(() => W.training?.assistant);
  const tick = await simulation(page);
  await tick(12);
  expect(await page.evaluate(() => p.r.idleOverflow80)).toBe(false);
  const start = await measure();
  for (let i = 0; i < 24; i++)
    await page.evaluate((i) => {
      fastForward(i === 23 ? 588 : 600);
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
  expect(data[2]).toBe(14400);
  expect(data[5]).toBeGreaterThan(1000);
  expect(data.at(-2)).toBeLessThanOrEqual(89);
  expect(data.at(-1)).toBe(0);
  expect(end - start).toBeLessThan(5000000);
});
