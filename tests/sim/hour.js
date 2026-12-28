// A full hour per repeatable activity. Same start, gear, clock and PRNG.
// Sum real progress, including XP banked at a gate, even across level-ups.
module.exports = function hour80(mode) {
  let seed = 58990;
  Math.random = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  p.lv = 450;
  p.sound = false;
  const r = p.r;
  r.gate80 = 2;
  r.job = 0;
  r.ecoMode = true;
  r.mastery[0] = 5100;
  r.arena = 111;
  r.tower = 281;
  p.gear = p.gear.map((item, i) => ({ i, l: p.lv, g: grade80(), mod: i % 4 }));
  r.autoEquip = true;
  r.guild = 6;
  p.wins = [75, 75, 75];
  p.stage = 76;
  let wins = 0,
    losses = 0;
  const launch = () => {
    closePanel();
    if (mode === "wild") travel(levelZone());
    else if (mode === "dungeon") dungeon(0, 0, !!r.run);
    else if (mode === "omen") startOmen();
    else enterEvent(mode);
    r.afk = true;
  };
  launch();
  for (let i = 0; i < 7200; i++) {
    if (menu === "coach80")
      throw Error("Unexpected coach during manual dungeon combat");
    if (menu || W.clear) {
      if (menu === "failed" || menu === "streetFail") losses++;
      else wins++;
      if (mode === "dungeon" && r.run && menu === "pass") nextRoom(1);
      else if (mode === "dungeon" && r.run) {
        closePanel();
        dungeon(0, 0, true);
      } else launch();
    }
    if (W.dead) losses += 0.5 / 4;
    // Clear the first boss by hand before repeating a dungeon.
    keys.striking = mode === "dungeon" && !clearedRoom80(0, 0) && W.room === 4;
    fastForward(0.5);
  }
  const n = p.lv - 450,
    total = n * (280 + 95 * 450) + (95 * n * (n - 1)) / 2 + p.xp + r.pool80;
  return {
    mode,
    total,
    level: p.lv,
    wins,
    losses,
    elapsed: 3600,
    minutes: Math.round(r.minutes),
    kills: p.kills,
  };
};
