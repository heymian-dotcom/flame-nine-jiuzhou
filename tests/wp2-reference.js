// Historical fixture suite for the WP2 threshold, run at bfb0eea. WP3 uses the six-job balance gate.
const { test, expect, ready, simulation } = require("./helpers");
const reference = require("./fixtures/dps-72.json");
const simulate = require("./dummy");
test("7.2 reference damage, six jobs × manual and automatic for 60 seconds", async ({
  page,
  fastForward,
}) => {
  const results = await page.evaluate(simulate);
  expect(results.length).toBe(12);
  const errors = results.map(({ job, manual, total }, i) => {
    expect([job, manual]).toEqual([reference[i].job, reference[i].manual]);
    return Math.abs(total / reference[i].total - 1);
  });
  console.log("DPS maximum relative error", Math.max(...errors));
  expect(Math.max(...errors)).toBeLessThan(0.03);
});
test("60 Hz wall clock includes manual hit stop without lowering DPS", async ({
  page,
  fastForward,
}) => {
  const baseline = require("./fixtures/dps-72-wall.json");
  const current = await page.evaluate(simulate, true);
  const errors = current.map((v, i) =>
    Math.abs(1 - v.total / baseline[i].total),
  );
  expect(errors).toHaveLength(12);
  console.log("DPS at 60Hz maximum relative error", Math.max(...errors));
  expect(Math.max(...errors)).toBeLessThan(0.03);
});
