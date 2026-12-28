const { run, hunt } = require("./run");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
async function matrix({ page, ui }, job) {
  await hunt({ page, ui });
  await page.evaluate((job) => {
    p.lv = 120;
    p.r.job = job;
    p.r.afk = false;
    p.r.lesson80 = 15;
    W.to = null;
    W.aim = null;
    W.target = null;
    const m = W.mobs.find((a) => a.alive && !a.boss);
    W.mobs = [m];
    Object.assign(m, { x: 2100, y: 651, stun: 1e9, hp: 1e15, max: 1e15 });
    W.dirty = true;
    W.firstTrail80 = false;
  }, job);
  await page.waitForFunction(() => W.stats && W.hero && W.target === null);
  await page.waitForTimeout(250);
  await simulation(page);
  const press = "#realm .strikeKey";
  const rows = [];
  for (const fraction of [0.3, 0.6, 0.9])
    for (const hold of [true, false]) {
      const delays = [];
      async function volley() {
        for (let n = 0; n < 20; n++) {
          const slot = n % 4;
          await page.evaluate(
            ([fraction, slot]) => {
              // Let the actual cooldown expire and establish the next distance.
              // The only dummy is immobile and has enough HP for a whole session.
              fastForward(Math.max(0.9, W.cool[slot] + 0.15));
              const m = W.mobs[0],
                h = W.hero;
              Object.assign(h, { x: 1050, y: 651 });
              Object.assign(m, {
                x: 1050 + fraction * W.stats.range,
                y: 651,
                kx: 0,
                ky: 0,
                stun: 1e9,
              });
              W.target = m;
              W.to = null;
              if (menu || W.dead || W.cool[slot] > 0 || !m.alive)
                throw Error(
                  "invalid trial " + [menu, W.dead, W.cool[slot], m.alive],
                );
            },
            [fraction, slot],
          );
          for (let j = 0; j < 3; j++) {
            if (!hold) await ui.tap(press);
            await page.evaluate(
              (ms) => fastForward(ms / 1000),
              j === 2 ? 12 + ((n * 47) % 200) : 118,
            );
          }
          await page.evaluate((hold) => {
            if (!!keys.striking !== hold) throw Error("wrong attack contact");
            const s = W.recovery;
            if (s?.slot !== -1 || W.time - s.at > 0.57)
              throw Error("missing basic attack " + [s?.slot, W.time - s?.at]);
          }, hold);
          await ui.tap('#hotbar [data-slot="' + slot + '"]');
          let result = -1;
          for (let j = 0; j < 4; j++) {
            result = await page.evaluate(
              ([slot, j, hold]) => {
                if (!!keys.striking !== hold) throw Error("contact dropped");
                for (let step = 0; step <= 12; step++) {
                  const action = W.strikes.find(
                    (a) => a.slot === slot && a.manual && a.wave === 0,
                  );
                  if (action) return j * 120 + step * 10;
                  if (step < 12) fastForward(0.01);
                }
                return -1;
              },
              [slot, j, hold],
            );
            if (result >= 0) break;
            if (!hold) await ui.tap(press);
          }
          if (result >= 0) delays.push(result);
        }
      }
      if (hold) await ui.holdAttackAnd(volley);
      else await volley();
      delays.sort((a, b) => a - b);
      const median = delays.length
        ? (delays[Math.floor((delays.length - 1) / 2)] +
            delays[Math.floor(delays.length / 2)]) /
          2
        : Infinity;
      const row = { job, fraction, hold, count: delays.length, median };
      console.log(JSON.stringify(row));
      rows.push(row);
    }
  return rows;
}
async function main() {
  const jobs = process.argv.slice(2).map(Number);
  if (!jobs.length) jobs.push(0, 1, 2, 3, 4, 5);
  const failed = [];
  const total = jobs.length * 6;
  let groups = 0,
    success = 0,
    slow = 0;
  async function worker() {
    while (jobs.length) {
      const job = jobs.shift();
      try {
        const rows = await run((ctx) => matrix(ctx, job), {
          profile: [50, 30],
        });
        for (const row of rows) {
          groups++;
          success += row.count;
          slow = Math.max(slow, row.median);
          if (row.count < 19 || row.median > 200) failed.push(row);
        }
      } catch (e) {
        console.error(job, e.stack.slice(0, 520));
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  console.log({
    groups,
    success,
    total: total * 20,
    worstMedian: slow,
    failed: failed.length,
  });
  assert.equal(groups, total);
  assert.equal(failed.length, 0);
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
