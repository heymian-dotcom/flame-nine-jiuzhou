const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const [policy, file] = process.argv.slice(2);
const rows = readFileSync(file, "utf8")
  .trim()
  .split("\n")
  .map((s) => JSON.parse(s));
assert.equal(rows.length, 72);
for (const [i, r] of rows.entries()) {
  assert.equal(r.i, i);
  assert.equal(r.policy, policy);
  assert.equal(r.side, i % 2);
  assert.equal(r.map, Math.floor(i / 2) % 3);
  assert.equal(r.job, Math.floor(i / 6) % 6);
  assert.ok(r.t > 0 && r.t <= 360);
  assert.ok(Number.isFinite(r.hits));
}
const bounds = { orders: [35, 50], full: [60, 75], auto: [45, 55] };
const [lo, hi] = bounds[policy];
const victories = (a) => a.filter((r) => r.win).length;
const wins = victories(rows),
  percent = (100 * wins) / rows.length;
console.log(
  JSON.stringify({
    policy,
    games: rows.length,
    wins,
    percent,
    attack: victories(rows.filter((r) => !r.side)),
    defence: victories(rows.filter((r) => r.side)),
    byMap: [0, 1, 2].map((m) => victories(rows.filter((r) => r.map === m))),
  }),
);
assert.ok(percent >= lo && percent <= hi, `${policy} outside ${lo}–${hi}%`);
