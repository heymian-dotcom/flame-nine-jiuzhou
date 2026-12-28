"use strict";
const { run, profiles, mapTest } = require("./run");
const assert = require("node:assert/strict");
const fixture = require("../fixtures/7.2.json");
async function main() {
  const names = process.argv.slice(2);
  const queue = [];
  for (const profile of profiles)
    for (const device of ["phone", "eco", "desktop"]) {
      if (names.length && !names.includes(profile[0] + "-" + device)) continue;
      for (const zone of [1, 2, 3, 6, 15, 21]) {
        const seed = structuredClone(fixture);
        Object.assign(seed.r, {
          ecoMode: device === "eco",
          zone,
          hpRatio: 1,
          afk: false,
          x: 1152,
          y: 651,
          restBank: 0,
        });
        queue.push(async () => {
          const result = await run(
            async (ctx) => {
              if (device !== "desktop")
                assert.equal(
                  await ctx.page.evaluate(() => p.r.ecoMode),
                  device === "eco",
                );
              return mapTest(ctx, device, zone);
            },
            { device, profile, seed },
          );
          console.log("PASS", profile[0], device, JSON.stringify(result));
        });
      }
    }
  assert(queue.length > 0);
  const total = queue.length;
  let fail = 0;
  async function worker() {
    while (queue.length) {
      const job = queue.shift();
      try {
        await job();
      } catch (e) {
        fail++;
        console.error("FAIL", e.message.slice(0, 280));
      }
    }
  }
  await Promise.all(
    Array.from({ length: Number(process.env.WORKERS || 3) }, worker),
  );
  console.log("Cold maps", total - fail, "/", total);
  assert.equal(fail, 0);
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
