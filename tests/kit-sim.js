function kitSamples() {
  const original = JSON.stringify(p),
    rows = [];
  for (let job = 0; job < 6; job++) {
    const row = [];
    for (const group of [false, true]) {
      let seed = 0x910f83;
      Math.random = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      Object.assign(p, JSON.parse(original));
      p.lv = 120;
      p.gear = p.gear.map(({ i }) => ({ i, l: 120, g: 3 }));
      p.sound = false;
      p.r.job = job;
      p.r.afk = true;
      newMap("town", "測試", "village", 120);
      W.time = 0;
      const h = W.hero;
      const enemies = [];
      for (let i = 0; i < (group ? 8 : 1); i++) {
        const angle = i * 0.785;
        const m = spawn(
          h.x + 66 * Math.cos(angle),
          h.y + 66 * Math.sin(angle),
          0,
          true,
          true,
        );
        m.hp = m.max = 1e12;
        m.stun = 1e4;
        m.atk = 0;
        enemies.push(m);
      }
      W.target = enemies[0];
      keys.striking = true;
      const time = group ? 20 : 120;
      fastForward(time);
      const total = enemies.reduce((n, m) => n + m.max - m.hp, 0);
      row.push(Math.round(total / time));
      if (!group) row.push(Math.round(((h.spiritDamage || 0) / total) * 100));
    }
    p.r.afk = false;
    newMap("town", "走位", "village", 120);
    const h = W.hero,
      start = h.x;
    for (let i = 0; i < 3; i++) worldCast(i, false, { x: 1, y: 0, power: 1 });
    row.push(Math.round(h.x - start));
    rows.push(row);
  }
  return rows;
}
module.exports = kitSamples;
