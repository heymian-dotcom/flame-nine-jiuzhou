// Deterministic controller. Read public field positions and use real movement and skills.
function fight80({
  i,
  l,
  n,
  x,
  seed = 71,
  skill = 0.75,
  hold = true,
  level = 450,
  job = 0,
  formation = 1,
  reaction = 0.24,
  citySkill = true,
  casts = true,
  equip = false,
}) {
  const route = level === "route";
  if (Array.isArray(reaction))
    reaction =
      reaction[0] + ((reaction[1] - reaction[0]) * ((x * 7) % 20)) / 19;
  if (level === "route") {
    const at = [
        [0, 222],
        [2, 576],
        [6, 1093],
        [13, 1878],
        [20, 2400],
      ],
      j = at.findIndex(([n]) => n >= i);
    const [x, y] = at[j],
      [a, c] = at[j - 1] || [0, 222];
    level = Math.round(y + ((i - x) * (y - c)) / Math.max(1, x - a));
  }
  p.lv = level;
  const r = p.r;
  Object.assign(r, { job, ecoMode: true, m21Formation: formation });
  p.sound = false;
  r.m21Front.fill(0);
  r.m21Road80.fill(0);
  r.m21Wins.fill(0);
  r.m21Gold = 0;
  if (route) {
    r.m21Front.fill(24, 0, i * 3);
    r.m21Road80.fill(2, 0, i * 3);
    r.m21Wins.fill(1, 0, i);
    r.m21Gold = (1 << i) - 1;
  }
  for (let j = 0; j < Math.min(l, 3); j++) {
    r.m21Front[i * 3 + j] = 24;
    r.m21Road80[i * 3 + j] = 2;
  }
  if (l < 3) {
    r.m21Front[i * 3 + l] = 12 * n;
    r.m21Road80[i * 3 + l] = n;
  }
  if (l > 3) r.m21Wins[i] = 1;
  for (const g of p.gear) {
    g.g = grade80(level);
    if (equip) g.l = level;
  }
  r.m21Choice[i] = 1;
  if (l >= 3) {
    r.m21Front.fill(24, i * 3, i * 3 + 3);
    r.m21Road80?.fill(2, i * 3, i * 3 + 3);
  }
  let random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const b = m21Create(i, l, n),
    h = b.h;
  b.pad = { active: () => hold, swing() {}, reset() {} };
  let think = 0,
    cast = 0,
    hits = 0;
  while (!b.result && b.t < 540) {
    if (b.t >= think) {
      think = b.t + reaction * (0.7 + 1.6 * random());
      const units = b.units.filter((u) => u.hp && !u.barrier);
      let enemy = units.find((u) => u.kind === 4) || nearest(h, units);
      const e = b.event;
      let target = e && !e.done && !e.wait ? m21EventTarget(e) : enemy;
      if (!target) target = b.l === 0 ? b.wagon : b.goal;
      if (b.l === 0 && !e && distance(h, b.wagon) > 130) target = b.wagon;
      if (b.herb && h.hp < h.max * 0.65 && distance(h, b.herb) < 220)
        target = b.herb;
      if (
        e?.k !== 2 &&
        b.zones.some((z) => z.t < 0.85 && m21ZoneHit(z, h)) &&
        random() < skill
      ) {
        target =
          [
            [-120, 0],
            [120, 0],
            [0, 125],
            [0, -125],
          ]
            .map(([x, y]) => ({ x: h.x + x, y: h.y + y }))
            .find(
              (q) =>
                q.x >= 34 &&
                q.x <= 966 &&
                q.y >= 100 &&
                q.y < 480 &&
                !b.zones.some((z) => m21ZoneHit(z, q)),
            ) || target;
      }
      b.aim = enemy;
      b.to =
        target &&
        distance(h, target) >
          (target === enemy ? Math.min(66, b.kit.range * 0.65) : 14)
          ? { x: target.x, y: target.y }
          : null;
      if (casts && b.t >= cast && random() < skill) {
        let k = -1;
        if (
          (h.hp < h.max * 0.83 || b.wagon.hp < b.wagon.max * 0.85) &&
          !b.cd[1]
        )
          k = 1;
        else if (enemy && distance(h, enemy) < 160) {
          if (!b.cd[0]) k = 0;
          else if (!b.cd[2]) k = 2;
          else if (citySkill && !b.cd[3]) k = 3;
        }
        if (k >= 0) {
          m21Use(b, k);
          cast = b.t + 0.5;
          hits++;
        }
      }
    }
    m21Step(b, 1 / 30);
  }
  return {
    i,
    l,
    n,
    job,
    t: Math.round(30 * b.t) / 30,
    win: b.result || 0,
    hp: Math.round(h.hp),
    wagon: Math.round(b.wagon.hp),
    waves: b.wave,
    cast: hits,
    event: b.event?.k,
    remain: b.units.length,
    atk: Math.round(b.strength * 100),
    danger: b.danger,
  };
}
