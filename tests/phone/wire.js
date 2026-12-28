const { serve, profiles } = require("../server");
const { once } = require("node:events");
const assert = require("node:assert/strict");
(async () => {
  for (const [speed, ms] of profiles) {
    const server = serve(".", [speed, ms]).listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
      const start = performance.now(),
        times = [];
      const results = await Promise.all(
        ["beast", "bandits0", "lords"].map(async (name) => {
          const r = await fetch(
            "http://127.0.0.1:" + server.address().port + "/" + name + ".webp",
          );
          times.push(performance.now() - start);
          assert.equal(r.status, 200);
          return (await r.arrayBuffer()).byteLength;
        }),
      );
      const elapsed = performance.now() - start,
        min = ms + (results.reduce((a, b) => a + b) * 8) / (speed * 1000);
      console.log(
        speed + " Mbps",
        ms + " ms",
        Math.round(elapsed),
        "ms shared, expected at least",
        Math.floor(min),
      );
      assert(Math.min(...times) >= ms - 1 && elapsed >= min - 4);
    } finally {
      server.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
