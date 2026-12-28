const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const root = process.argv[2] || path.join(process.cwd(), "summaries");
const lines = (name) =>
  readFileSync(path.join(root, name + ".jsonl"), "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
const read = (profile, seed = 1461) => {
  const diary = lines(profile + "-" + seed);
  assert.equal(diary.length, 21);
  for (const [index, entry] of diary.entries()) {
    assert.equal(entry.seconds, profile === "active" ? 10800 : 9000);
    assert.equal(entry.seed, seed);
    assert.equal(entry.profile, profile);
    assert.equal(entry.d, index + 1);
    assert(entry.lv > 0 && entry.lv <= Math.min(2400, 200 * (entry.gates + 1)));
    assert(
      entry.mins >= (0.95 * entry.d * entry.seconds) / 60,
      "simulation paused",
    );
    if (profile === "idle") {
      assert.equal(entry.gates, 0);
      assert.equal(entry.attempts, 0);
    }
  }
  return diary.map((x) => x.lv);
};
const normals = [1461, 3881, 7403].map((n) => read("normal", n));
const idle = read("idle"),
  active = read("active");
const median = (day) => normals.map((r) => r[day - 1]).sort((a, b) => a - b)[1];
for (const [day, min, max] of [
  [1, 180, 260],
  [3, 480, 650],
  [7, 950, 1200],
  [14, 1600, 1900],
  [21, 2200, 2400],
]) {
  const value = median(day);
  console.log({
    day,
    idle: idle[day - 1],
    median: value,
    active: active[day - 1],
  });
  assert(
    value >= min && value <= max,
    "day " + day + " median " + value + " outside " + min + "-" + max,
  );
}
assert(idle[20] <= median(21) * 0.75);
const modes = lines("hours");
assert.deepEqual(
  modes.map((x) => x.mode),
  ["wild", "tower", "spy", "brick", "raid", "arena", "guild", "dungeon", "omen"],
);
for (const row of modes) {
  const rest = modes
    .filter((t) => t !== row)
    .map((t) => t.total)
    .sort((a, b) => a - b);
  const ratio = row.total / ((rest[3]+rest[4])/2);
  console.log(row.mode, row.total, ratio);
  assert(ratio > 0 && ratio <= 1.6 && row.elapsed === 3600);
}
