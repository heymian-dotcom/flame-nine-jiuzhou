// Run with the same simulation clock against be67f01 or the candidate.
// A rooted, non-attacking dummy with no phase gates. 60 seconds game time.
function benchmark80(wall = false) {
  let ms = performance.now();
  if (wall)
    Object.defineProperty(performance, "now", {
      configurable: true,
      value: () => ms,
    });
  const original = JSON.stringify(p),
    results = [];
  for (let job = 0; job < 6; job++)
    for (const manual of [false, true]) {
      Object.assign(p, JSON.parse(original));
      p.lv = 120;
      p.r.job = job;
      p.r.afk = !manual;
      p.sound = false;
      p.gear = p.gear.map(({ i }) => ({ i, g: 3, l: 120 }));
      Math.random = () => 0.55;
      newMap("town", "木樁", "village", 120);
      W.time = 0;
      const m = spawn(W.hero.x + 68, W.hero.y, 0, true, true);
      m.hp = m.max = 1e12;
      m.stun = 120;
      m.atk = 0;
      W.target = m;
      keys.striking = manual;
      if (wall) {
        W.last = ms;
        W.saved = W.ui = Infinity;
        for (let i = 0; i < 3600; i++) {
          ms += 1000 / 60;
          W.dirty = false;
          W.paint = Infinity;
          worldFrame(ms);
        }
      } else fastForward(60);
      if (
        (!wall && Math.abs(W.time - 60) > 0.01) ||
        W.clear ||
        menu ||
        !m.alive
      )
        throw Error("interrupted " + job + " " + W.time + " " + menu);
      results.push({ job, manual, total: m.max - m.hp });
    }
  return results;
}
module.exports = benchmark80;
