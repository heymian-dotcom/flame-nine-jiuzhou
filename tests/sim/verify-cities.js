const { readFileSync } = require("node:fs");
const assert = require("node:assert/strict");
const [first, bots] = process.argv.slice(2);
const load = (f) =>
  readFileSync(f, "utf8")
    .trim()
    .split("\n")
    .map((s) => JSON.parse(s));
const clears = load(first),
  battles = load(bots);
assert.equal(clears.length, 126);
for (let job = 0; job < 6; job++) {
  const section = clears.slice(job * 21, job * 21 + 21);
  const durations = section.map((row, i) => {
    const minutes = row.reduce((s, u) => s + u.t, 0) / 60;
    assert.ok(
      row.length === 9 &&
        row.every((u) => u.job === job && u.i === i && u.win === 1) &&
        minutes >= 25 &&
        minutes <= 40,
      "first clear " + job + " city " + (i + 1) + " in " + minutes + " minutes",
    );
    return minutes;
  });
  console.log(
    JSON.stringify({
      job,
      min: Math.min(...durations),
      max: Math.max(...durations),
    }),
  );
}
assert.equal(battles.length, 420);
let rates = [];
for (let i = 0; i < 21; i++) {
  const c = clears[i],
    runs = battles.filter((row) => row[0].i === i);
  assert.equal(runs.length, 20);
  for (const row of [c, ...runs]) {
    assert.deepEqual(
      row.map((v) => v.l),
      [0, 0, 1, 1, 2, 2, 3, 4, 5],
    );
    for (const [j, v] of row.entries()) {
      assert.equal(v.i, i);
      assert.ok(v.win === -1 || v.win === 1, "no stalled maps");
      if (i) assert.ok(v.danger > clears[i - 1][j].danger);
    }
  }
  const minutes = c.reduce((s, u) => s + u.t, 0) / 60,
    wins = runs.flat().filter((b) => b.win === 1).length;
  rates.push(wins / 180);
  console.log(
    JSON.stringify({
      city: i + 1,
      minutes,
      won: wins,
      attempts: 180,
      rate: Math.round((100 * wins) / 180),
    }),
  );
  assert.ok(
    c.every((v) => v.win === 1) && minutes >= 25 && minutes <= 40,
    "city " + (i + 1),
  );
}
assert.equal(Math.round(100 * rates[0]), 95);
assert.ok(rates[20] >= 0.45 && rates[20] <= 0.6);
for (let i = 1; i < rates.length; i++)
  assert.ok(rates[i] < rates[i - 1], "difficulty inversion at " + (i + 1));
