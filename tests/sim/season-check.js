"use strict";
// Run one job per browser shard. Each JSONL file contains complete days only.
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const { seeds } = require("../phone/season");
const milestones = [
  [1, 180, 260],
  [3, 480, 650],
  [7, 950, 1200],
  [14, 1600, 1900],
  [21, 2200, 2400],
];
const median = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const root = process.argv[2] || "summaries";
function read(job, seed, profile) {
  const filename = path.join(root, [job, seed, profile].join("-") + ".jsonl");
  const data = fs
    .readFileSync(filename, "utf8")
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));
  assert.equal(data.length, 21, filename);
  const sec = profile === "active" ? 10800 : 9000;
  for (let i = 0; i < 21; i++) {
    const r = data[i],
      prior = data[i - 1];
    assert.deepEqual(
      [r.d, r.job, r.seed, r.profile],
      [i + 1, job, seed, profile],
    );
    assert.ok(r.seconds >= sec - 0.01 && r.seconds < sec + 230, filename);
    assert.ok(
      r.minutes >= (sec * 0.95) / 60 &&
        r.lv > 0 &&
        r.lv <= Math.min(2400, (r.gate + 1) * 200),
    );
    if (i)
      assert.ok(r.days > prior.days && r.offlineXP > 0 && r.lv >= prior.lv);
    if (profile === "idle") assert.deepEqual([r.gate, r.attempts], [0, 0]);
    else {
      assert.ok(
        r.claims > 0 &&
          r.forge.some((x) => x > 0) &&
          r.talent.reduce((a, b) => a + b) >= r.lv - 1,
      );
      if (i >= 2 && r.lv < 2400)
        assert.ok(
          r.targets > data[i - 2].targets,
          "three days without a new objective " + filename + " d" + r.d,
        );
    }
  }
  return data;
}
for (let job = 0; job < 6; job++) {
  const normals = seeds.map((seed) => read(job, seed, "normal"));
  const idle = read(job, seeds[0], "idle"),
    active = read(job, seeds[0], "active");
  for (const [day, lo, hi] of milestones) {
    const level = median(normals.map((a) => a[day - 1].lv));
    console.log({
      job,
      day,
      level,
      idle: idle[day - 1].lv,
      active: active[day - 1].lv,
    });
    assert.ok(
      level >= lo && level <= hi,
      "out of band job " + job + " day " + day,
    );
    if (day === 21) assert.ok(idle[day - 1].lv <= level * 0.75);
  }
}
