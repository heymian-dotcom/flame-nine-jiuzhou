"use strict";
// Simulation is independent from drawing. Enemies, damage and objectives advance in the foreground only.
let m21Battle = null;
// Earlier terrain is more forgiving where the player is exposed to extra
// archers, crossfire or overlapping ground warnings. Values are percent cover.
const m21Cover80 = [
  0, 0, 19.25, 9, 9, 9, 1, 0, 0, 7, 6, 8, 15, 7, 9, 2, 9, 5, 10.5, 0, 0,
];
function m21Boost80(a) {
  return Math.min(1.5, Math.log10(1 + a.atk / 100) * 0.22);
}
function m21Create(i, l, n = 0) {
  const r = p.r,
    boss = l === 3 || l === 4 || l === 6 || l === 7,
    hard = l === 4 || l === 6,
    cycle = l === 6 ? m21Round80().week : 0,
    a = worldStats(),
    boost = m21Boost80(a),
    relic = steelIndex(),
    seal = r.m21Seal,
    f = r.m21Formation,
    support = r.m21Choice[i] !== 2,
    hp =
      (support ? 156 : 125) +
      (f === 1 ? 24 : 0) +
      Math.min(26, Math.log10(1 + a.hp / 500) * 8),
    strength =
      (1 + boost) *
      (support ? 1 : 1.12) *
      (f === 0 ? 1.09 : 1) *
      (seal === 7 ? 1.1 : 1) *
      (boss ? 1 + 0.09 * m21Stars(i) : 1),
    mod = cycle ? m21Affix80(i, cycle) : m21Mod(i, l, n),
    danger = (1.27 + i * 0.013) * (hard ? 1.13 : boss ? 1 : 1 + 0.04 * n),
    b = {
      i,
      l,
      n,
      kit: fieldKit(),
      boss,
      hard,
      mod,
      danger,
      cover: m21Cover80[i],
      cycle,
      boost,
      relic,
      terrainAt: 6,
      terrainCount: 0,
      terrain: null,
      f,
      support,
      seal,
      strength,
      t: 0,
      next: 1.5,
      hazard: 3.7,
      pat: 0,
      phase: -1,
      h: { x: 124, y: 302, hp, max: hp, fire: 0 },
      wagon: { x: 125, y: 332, hp: 158, max: 158 },
      wave: 0,
      waves: boss ? 1 : l === 5 ? 13 : 16 + n,
      units: [],
      allies: [
        { x: 72, y: 238 },
        { x: 64, y: 347 },
        { x: 49, y: 282 },
      ],
      effects: [],
      zones: [],
      shots: [],
      cd: [0, 0, 0, 0],
      grace: 1,
      focus: 0,
      saved: 0,
      guard: 0,
      aid: 0,
      aim: null,
      keys: new Set(),
      flag: 0,
      halt: false,
    };
  b.rng = (((i + 1) * 1061 + (l + 1) * 232 + n * 313) | 0) >>> 0;
  m21Wave(b);
  return b;
}
function m21Dice(b) {
  b.rng = (Math.imul(b.rng, 1664525) + 1013904223) >>> 0;
  return b.rng / 4294967296;
}
function m21Move(a, q, s) {
  let d = distance(a, q) || 0.0001;
  a.flip = q.x - a.x < 0;
  a.x = clamp(a.x + (q.x - a.x) * Math.min(1, s / d), 34, 966);
  a.y = clamp(a.y + (q.y - a.y) * Math.min(1, s / d), 98, 483);
}
function m21Spawn(b, x, y, kind, hp) {
  let a = {
    x: clamp(x, 32, 968),
    y: clamp(y, 90, 480),
    hp: hp * (kind === 5 ? 1 : 2.25) * (1 + b.i * 0.011),
    max: hp * (kind === 5 ? 1 : 2.25) * (1 + b.i * 0.011),
    kind,
    fire: 1.3 + m21Dice(b),
    id: (b.seq = (b.seq || 0) + 1),
    stun: 0,
    flash: 0,
    flip: true,
  };
  b.units.push(a);
  return a;
}
function m21Wave(b) {
  b.wave++;
  b.flag = 0;
  const w = b.wave,
    cy = (w + b.i + b.n) % 4;
  if (b.boss) {
    b.king = m21Spawn(b, 779, 294, 5, b.hard ? 23000 : 21200);
    if (b.cycle) m21Reinforce80(b);
    return;
  }
  if (b.l === 5) {
    m21Event(b);
    return;
  }
  if (w % 3 === 1) b.mod = m21Mod(b.i, b.l, b.n + Math.floor(w / 3));
  // Each objective moves the front line. There is no timer to run out.
  b.goal = {
    x:
      b.l === 0
        ? 125 + (735 * w) / b.waves
        : b.l === 1
          ? [251, 748, 507, 211, 807, 481, 624][(w + b.i + b.n) % 7]
          : [713, 245, 519, 805, 385, 167, 612][(w + b.n) % 7],
    y: [161, 347, 248, 415][cy],
  };
  let q = b.goal,
    size = 6 + (w % 3) + (b.mod === 4 ? 2 : 0) + (b.mod === 2 ? 1 : 0);
  if (b.l === 2) b.tower = m21Spawn(b, q.x, q.y, 4, 204 + 10 * w);
  for (let j = 0; j < size; j++) {
    let k = (j + cy + b.i) % 5 == 2 ? 1 : 0;
    if ((j === 0 && b.mod === 1) || (j === 3 && w % 2 === 0)) k = 2;
    if (j === size - 1 && b.mod === 2) k = 1;
    if (j === 2 && b.mod === 6) k = 3;
    const t = (Math.PI * 2 * j) / size + b.n * 0.5,
      span = 100 + m21Dice(b) * 104;
    m21Spawn(
      b,
      q.x + Math.cos(t) * span,
      q.y + Math.sin(t) * span * 0.72,
      k,
      [72, 62, 148, 58][k],
    );
  }
  // Two lieutenants contest the halfway supply post and the last push.
  if (w === 8 || w === b.waves)
    m21Spawn(b, q.x, q.y - 54, 6, b.n === 1 ? 620 : 470);
  if (w % 2 === 0)
    b.herb = {
      x: clamp(q.x + (q.x > 510 ? -105 : 105), 60, 940),
      y: clamp(q.y + 47, 132, 444),
    };
  b.message =
    ["護送糧車", "擊退敵軍，站入旗圈", "擊碎箭樓，掃清殘兵"][b.l] +
    "　" +
    w +
    " / " +
    b.waves;
  b.msg = 2;
}
function m21Hurt(b, u, amount) {
  if (u.hp <= 0) return;
  if (u === b.h || u === b.wagon) {
    if (b.guard > 0 || b.grace > 0) return;
    u.hp = Math.max(
      0,
      u.hp -
        amount *
          b.danger *
          (1 - b.cover / 100) *
          (b.f === 1 ? 0.79 : 1) *
          (b.wards > 0 ? 0.37 : 1),
    );
    u.flash = 0.17;
    if (u === b.h) u.guardFlash = b.t;
  } else {
    if (u.barrier) return;
    if (
      b.king === u &&
      (b.event || b.units.some((k) => k.kind === 4 && k.hp > 0))
    )
      return;
    const direct = resolvingStrike?.src === b.h;
    // Give the single-target class its finishers in dense garrison fights.
    if (direct && b.kit.job === 3 && u.hp < u.max * 0.5) amount *= 1.3;
    if (direct && b.relic === 1 && u.kind !== 5)
      u.stun = Math.max(u.stun, 0.28);
    if (direct && b.relic === 4) b.h.hp = Math.min(b.h.max, b.h.hp + 0.12);
    const rune = direct
      ? b.relic === 0
        ? 1.05
        : b.relic === 1
          ? 1.03
          : b.relic === 2 && u.kind === 4
            ? 1.19
            : b.relic === 3 && u.kind !== 5
              ? 1.09
              : 1
      : 1;
    u.hp = Math.max(
      0,
      u.hp - amount * b.strength * rune * (b.focus > 0 ? 1.35 : 1),
    );
    if (resolvingStrike?.src === b.h)
      registerContact(b.h, u, b.t, false, !u.hp);
    u.flash = 0.13;
    if (!u.hp) {
      b.effects.push({ ...u, kind: "death", t: 0.43, life: 0.43 });
      if (u.mirror?.hp > 0) m21Hurt(b, u.mirror, 225);
      if (b.aim === u) b.aim = null;
    }
  }
}
function m21Use(b, k) {
  if (!b || b.halt || b.result || !Number.isInteger(k) || k < 0 || k > 3)
    return;
  if (b === m21Battle && cooling80(b.cd[k])) return;
  if (bufferAction(b, b.cd[k], () => m21Use(b, k))) return;
  const h = b.h;
  b.cd[k] = [
    (b.f === 2 ? 4.5 : 5.8) - (b.seal === 1 ? 0 : b.seal === 6 ? 1 : 0),
    b.f === 1 ? 10 : 14,
    b.f === 2 ? 10 : 14,
    24,
  ][k];
  if (k === 0 || k === 2) {
    const foes = () => b.units.filter((u) => u.hp > 0 && !u.barrier);
    const aim = b.aim?.hp > 0 ? b.aim : nearest(h, foes());
    if (k === 2) b.focus = 5;
    fieldKitAttack(
      b,
      h,
      aim,
      k,
      foes,
      (u, mult) => {
        m21Hurt(
          b,
          u,
          mult * (k === 2 ? (b.seal === 4 ? 80 : 66) : b.seal === 1 ? 112 : 82),
        );
        if (k === 0 && u.kind !== 5) u.stun = 1.4;
      },
      m21KitMove,
      !!b.pad,
    );
    return;
  }
  queueStrike({
    state: b,
    src: h,
    foe: b.aim,
    slot: [0, 3, 2, 1][k],
    manual: !!b.pad,
    resolve: () => m21Resolve(b, k),
  });
}
function m21KitMove(h, x, y) {
  h.x = clamp(x, 32, 968);
  h.y = clamp(y, 90, 480);
}
function m21Resolve(b, k) {
  if (k === 3) return m21Technique(b);
  b.guard = b.seal === 2 ? 4 : 3;
  for (const u of [b.h, b.wagon])
    u.hp = Math.min(
      u.max,
      u.hp + (b.support ? 26 : 18) + (b.seal === 5 ? 12 : 0),
    );
  if (b === m21Battle) tone(310, 860, 0.22);
}
function m21Zone(b, kind) {
  const h = b.h,
    x = h.x,
    y = h.y;
  function mark(x, y, w, h, r = 0, delay = 1.65) {
    b.zones.push({ x, y, w, h, r, t: delay, life: delay });
  }
  switch (kind) {
    case 0:
      mark(x, y, 0, 0, 104);
      break;
    case 1:
      mark(500, y, 1000, 126);
      break;
    case 2:
      mark(x, y, 0, 0, 159, 1.95);
      break;
    case 3:
      mark(x, 265, 172, 550);
      break;
    case 4:
      for (let j = -1; j <= 1; j++)
        mark(x + 155 * j, y + 83 * j, 0, 0, 93, 1.65 + j * 0.19);
      break;
    case 5:
      mark(x, 265, 116, 554);
      mark(500, y, 1000, 96);
      break;
    case 6:
      mark(500, y, 1000, 95);
      mark(x, 265, 175, 550, 0, 2.35);
      break;
  }
  if (b.mod === 3 && kind !== 0) mark(x - 42, y - 26, 0, 0, 84, 2.6);
}
function m21ZoneHit(z, q) {
  return z.r
    ? distance(q, z) < z.r
    : Math.abs(q.x - z.x) < z.w / 2 && Math.abs(q.y - z.y) < z.h / 2;
}
function m21Reinforce80(b) {
  // Movement, double warnings and long bows use the common combat rules.
  const company = { 1: [2], 2: [1], 4: [0, 0], 6: [3] }[b.mod] || [];
  company.forEach((kind, j) =>
    m21Spawn(
      b,
      b.king.x - 74 + j * 148,
      b.king.y + 55,
      kind,
      kind === 2 ? 154 : 85,
    ),
  );
}
function m21King(b) {
  let k = b.king;
  let phase = Math.min(3, Math.floor(4 * (1 - k.hp / k.max)));
  if (phase > b.phase) {
    b.phase = phase;
    if (phase) {
      let x = k.x > 500 ? 263 : 740,
        y = phase % 2 === 1 ? 221 : 397;
      k.x = x;
      k.y = y;
      b.herb = { x: 500, y: phase % 2 === 1 ? 385 : 137 };
      // Break a different ambush at each change of the ruler's stance.
      m21Event(b);
      if (b.cycle) m21Reinforce80(b);
      k.barrier = true;
      let strategy = (b.i + phase) % 3;
      if (strategy === 0 || b.hard) m21Spawn(b, 1000 - x, 510 - y, 4, 224);
      if (strategy === 1 || b.hard)
        for (let j = 0; j < 4; j++)
          m21Spawn(b, x - 94 + 65 * j, y + 78, j % 2, 92);
      if (strategy === 2) m21Spawn(b, 1000 - x, 278, 6, 327);
      if (b.hard) {
        b.h.hp = Math.min(b.h.max, b.h.hp + 38);
        b.guard = Math.max(b.guard, 2.5);
      }
      b.message =
        strategy === 0 || b.hard
          ? "城主免傷 · 先破金色陣眼"
          : strategy === 1
            ? "親兵增援 · 先解軍令"
            : "副將突襲 · 留神背後";
      b.msg = 3.2;
    }
  }
}
function m21Step(b, dt) {
  if (b.halt || b.result) return;
  b.t += dt;
  b.msg = (b.msg || 0) - dt;
  b.guard -= dt;
  b.focus -= dt;
  b.frost = (b.frost || 0) - dt;
  b.lifesteal = (b.lifesteal || 0) - dt;
  b.wards = (b.wards || 0) - dt;
  b.speed = (b.speed || 0) - dt;
  b.grace -= dt;
  for (let i = 0; i < 4; i++) b.cd[i] = Math.max(0, b.cd[i] - dt);
  resolveStrikes(dt, b);
  const h = b.h,
    q = b.goal,
    w = b.wagon,
    K = b.keys;
  h.flash = (h.flash || 0) - dt;
  w.flash = (w.flash || 0) - dt;
  let dx =
      +(K.has("d") || K.has("arrowright")) -
      +(K.has("a") || K.has("arrowleft")),
    dy =
      +(K.has("s") || K.has("arrowdown")) - +(K.has("w") || K.has("arrowup"));
  if (K.axis) ({ dx, dy } = K.axis);
  if (dx || dy) b.to = null;
  let dest = dx || dy ? { x: h.x + dx * 60, y: h.y + dy * 60 } : b.to;
  h.walk = !!dest && distance(h, dest) > 2;
  if (h.walk)
    m21Move(
      h,
      dest,
      dt *
        (K.axis?.speed || 1) *
        (b.seal === 3 ? 285 : 235) *
        (b.speed > 0 ? 1.6 : 1),
    );
  if (b.herb && distance(b.herb, h) < 45) {
    h.hp = Math.min(h.max, h.hp + 25);
    w.hp = Math.min(w.max, w.hp + 20);
    b.herb = null;
  }
  b.allies.forEach((a, j) =>
    m21Move(
      a,
      { x: h.x - 42 + (j % 2) * 100, y: h.y + [-33, 36, 39][j] },
      dt * 205,
    ),
  );
  m21Terrain80(b, dt);
  if (b.event) m21EventTick(b, dt);
  if (b.l === 0 && !b.event && distance(h, w) < 170) m21Move(w, q, dt * 64);
  if (b.boss && !b.event) m21King(b);
  let alive = b.units.filter((u) => u.hp > 0),
    targets = alive
      .filter(
        (u) =>
          !u.barrier &&
          distance(h, u) < b.kit.range &&
          !(u.kind === 5 && alive.some((v) => v.kind === 4)),
      )
      .sort((a, d) => distance(a, h) - distance(d, h));
  h.fire -= dt;
  if (targets.length && h.fire <= 0) {
    h.fire = b.pad?.active() ? 0.26 : b.speed > 0 ? 0.29 : 0.48;
    if (b.lifesteal > 0) h.hp = Math.min(h.max, h.hp + 4);
    h.flip = (b.aim || targets[0]).x < h.x;
    let u = targets.includes(b.aim) ? b.aim : targets[0];
    fieldKitAttack(
      b,
      h,
      u,
      -1,
      () => b.units.filter((m) => !m.barrier),
      (m, n) => m21Hurt(b, m, 17 * n),
      m21KitMove,
      b.pad?.active(),
    );
    if (b.kit.range > 150)
      b.shots.push({ x: h.x, y: h.y, target: u, t: 0.17, color: b.kit.color });
    b.allies.forEach((a, j) => {
      let v = targets[(j + (b.f === 2 ? 1 : 0)) % targets.length];
      m21Hurt(b, v, 3.5);
      b.shots.push({ x: a.x, y: a.y, target: v, t: 0.14, color: "#a5fff0" });
    });
  }
  if (h.fire <= 0) b.pad?.swing(h, b.t);
  b.hazard -= dt;
  if (b.hazard <= 0) {
    let index =
      ((b.i % 7) +
        (b.pat++ % 7) * (1 + Math.floor(b.i / 7)) +
        Math.max(0, b.phase)) %
      7;
    m21Zone(b, b.event?.k === 2 ? 0 : index);
    m21Special(b);
    b.hazard = b.event
      ? 6.7
      : b.hard
        ? 4.15
        : b.boss
          ? 4.8 - b.phase * 0.27
          : 6.7;
  }
  for (let z of b.zones) {
    z.t -= dt;
    if (z.t <= 0) {
      if (z.all)
        for (const u of b.units) if (m21ZoneHit(z, u)) m21Hurt(b, u, 188);
      if (m21ZoneHit(z, h) && (!b.struck80 || b.t - b.struck80 > 1.45)) {
        b.struck80 = b.t;
        m21Hurt(b, h, b.event?.k === 2 ? 7 : z.local ? 5 : b.boss ? 10 : 10.5);
      }
      b.effects.push({ ...z, kind: "impact", life: 0.27, t: 0.27 });
    }
  }
  b.zones = b.zones.filter((z) => z.t > 0);
  for (let u of alive) {
    if (!u.hp || (u === b.king && b.event)) continue;
    u.stun -= dt;
    u.fire -= dt;
    u.flash -= dt;
    if (u.stun > 0 || b.frost > 0) continue;
    let v = b.l === 0 && u.id % 3 === 1 ? w : h,
      k = u.kind,
      range = [46, b.mod === 5 ? 244 : 176, 57, 168, 211, 252, 57][k],
      d = distance(u, v);
    if (d > range && k !== 4 && k !== 5)
      m21Move(
        u,
        v,
        [67, 50, 40, 51, 0, 0, 89][k] * dt * (b.mod === 0 ? 1.32 : 1),
      );
    else if (d <= range && u.fire <= 0) {
      u.fire = k === 5 ? 2.7 : 2.15 + m21Dice(b) * 0.8;
      if (k === 3)
        for (let m of alive)
          if (m.hp > 0 && distance(m, u) < 200)
            m.hp = Math.min(m.max, m.hp + 11);
      m21Hurt(b, v, [2.55, 2.25, 4, 1.3, 3, 4.4, 5.1][k]);
      b.shots.push({ x: u.x, y: u.y, target: v, t: 0.23, color: "#ff863d" });
    }
  }
  b.units = b.units.filter((u) => u.hp > 0);
  for (let key of ["shots", "effects"])
    b[key] = b[key].filter((e) => (e.t -= dt) > 0);
  if (h.hp <= 0 || (b.l === 0 && w.hp <= 0)) {
    b.result = -1;
    return;
  }
  if (b.boss) {
    if (b.event?.done && b.units.every((u) => u === b.king)) {
      b.event = null;
      b.king.barrier = false;
      h.hp = Math.min(h.max, h.hp + 42);
      b.guard = 2;
    }
    if (b.king.hp <= 0) b.result = 1;
    return;
  }
  if (b.event) {
    if (b.event.done && !b.units.length) {
      b.event = null;
      b.h.hp = Math.min(b.h.max, b.h.hp + 19);
      if (b.wave === b.waves) b.result = 1;
      else m21Wave(b);
    }
    return;
  }
  if (
    b.l === 1 &&
    distance(h, q) < 88 &&
    !b.units.some((u) => distance(q, u) < 88)
  )
    b.flag += dt;
  let done =
    !b.units.length &&
    (b.l === 0 ? distance(w, q) < 12 : b.l === 1 ? b.flag >= 2.25 : true);
  if (done) {
    if (b.wave % 2 === 0) m21Event(b);
    else if (b.wave === b.waves) b.result = 1;
    else m21Wave(b);
  }
}

// Breakthrough tasks replace the next wave until both its objective and captain fall.
const m21Tasks = [
  ["連烽急報", "順次點亮四處烽火", "燃"],
  ["孤軍求援", "救出兩名斥候再帶返中營", "救"],
  ["四方破咒", "站進陣眼引紅雷破咒", "咒"],
  ["真假糧倉", "沿金線找出真糧倉，帶糧回車", "糧"],
  ["鐵索連環", "割斷兩端鐵索，再斬鐵衛", "斷"],
  ["烽火接力", "跟隨青旗傳令，腳步唔好停", "令"],
  ["夜奪兵符", "先殺金甲統領，再執符送回軍營", "符"],
];
function m21Event(b) {
  let k =
      (b.i +
        (b.boss ? b.phase : b.l === 5 ? b.wave : Math.floor(b.wave / 2)) +
        2 * b.l +
        3 * b.n) %
      7,
    d = (b.wave + b.i + b.n) % 2,
    spots = [
      { x: 147, y: 178 },
      { x: 814, y: 404 },
      { x: 177, y: 398 },
      { x: 849, y: 162 },
    ];
  if (d) spots.reverse();
  const home = { x: 495, y: 312 };
  let route = [
    spots,
    [spots[0], home, spots[1], home],
    [spots[0], spots[1], spots[2]],
    [spots[0], home, spots[3], home],
    [spots[0], spots[1]],
    [spots[2], spots[3], spots[0], spots[1]],
    [],
  ][k];
  let u = m21Spawn(b, 501, 191, 6, k === 2 ? 410 : k === 5 ? 580 : 850);
  u.captain = true;
  let e = (b.event = {
    k,
    route,
    pos: 0,
    leader: u,
    hold: 0,
    home,
    done: false,
    score: 0,
  });
  if (k === 5) e.beacon = { x: 481, y: 312 };
  if (k === 3) e.falseSpots = [spots[1], spots[2]];
  if (k === 4) u.barrier = true;
  if (k === 6) e.wait = true;
  for (let j = 0; j < (k === 2 ? 3 : 7); j++)
    m21Spawn(
      b,
      j % 2 ? 213 + 45 * j : 802 - 47 * j,
      164 + ((63 * j) % 282),
      (k + j) % 3,
      82,
    );
  b.message = m21Tasks[k][0] + " · " + m21Tasks[k][1];
  b.msg = 3;
  b.herb = { x: 533, y: 352 };
  if (k === 2) b.hazard = Math.min(b.hazard, 2);
}
function m21EventTarget(e) {
  return e.beacon || e.route[e.pos];
}
function m21EventTick(b, dt) {
  let e = b.event,
    u = e.leader,
    k = e.k;
  if (e.wait && u.hp <= 0) {
    e.wait = false;
    e.route = [{ x: u.x, y: u.y }, e.home];
  }
  if (e.wait || e.done) return;
  let mark = e.route[e.pos],
    dest = m21EventTarget(e),
    near = distance(b.h, dest) < (k === 5 ? 132 : 72);
  if (k === 5 && near) m21Move(e.beacon, mark, dt * 112);
  if (k === 2) {
    if (near && b.hazard > 0.9 && !b.zones.length) b.hazard = 0.55;
    if (b.zones.some((z) => z.t <= dt + 0.0001 && m21ZoneHit(z, mark)))
      e.hold = 1;
  } else if (k === 5) {
    if (distance(e.beacon, mark) < 5) e.hold = 1;
  } else
    e.hold = near
      ? Math.min(1, e.hold + dt / (k === 4 ? 2.3 : k === 6 ? 0.75 : 1.1))
      : Math.max(0, e.hold - dt * 0.3);
  if (e.hold >= 0.999) {
    b.effects.push({ ...dest, kind: "slash", life: 0.32, t: 0.32 });
    b.h.hp = Math.min(b.h.max, b.h.hp + 7);
    e.pos++;
    e.hold = 0;
    if (e.pos >= e.route.length) {
      u.barrier = false;
      e.done = true;
      e.beacon = null;
    }
  }
}
function m21Special(b) {
  if (!b.boss || b.event || b.i < 7 || b.pat % 3) return;
  if (b.i < 14) {
    let a = b.king,
      x = a.x,
      y = a.y;
    b.zones.push({ x, y, w: 0, h: 0, r: 146, t: 2.2, life: 2.2 });
  } else {
    let a = b.h,
      x = clamp(a.x + (a.x > 500 ? -177 : 177), 70, 930),
      y = clamp(a.y + (a.y > 300 ? -155 : 155), 99, 472);
    b.zones.push({ x, y, r: 0, w: 126, h: 110, t: 1.95, life: 1.95 });
  }
}

// Each city lends the company one local technique.
const m21Arts = [
  ["回春", "全隊回復，修理糧車"],
  ["焰燈", "點燃所有弓手，震暈鄰敵"],
  ["鹽鏡", "清除預警並短暫無敵"],
  ["獅吼", "震退敵兵，統領受創"],
  ["銅鐘", "八秒大幅減傷"],
  ["御風", "六秒輕身連射，解除包圍"],
  ["龍窯", "烈焰重創建築同重甲"],
  ["豐年", "每名敵人提供一次治療"],
  ["星芒", "引螢集火最強敵人"],
  ["彩箭", "全軍齊射，重置首招"],
  ["流沙", "敵人停步，主將疾行"],
  ["移星", "清空其他技能冷卻"],
  ["鯊噬", "斬殺殘兵，回復生命"],
  ["潮音", "擊退全軍，消除預警"],
  ["霜封", "凍結所有敵人六秒"],
  ["鐵壁", "立起盾陣，低血時加強治療"],
  ["墨雨", "墨箭連射，每擊吸血"],
  ["花魂", "獻祭殘兵，回復全軍"],
  ["萬劍", "傷害所有敵人並重置第三招"],
  ["金堤", "長效護甲，保護糧車"],
  ["天命", "八秒突擊，吸血並全軍增傷"],
];
function m21Technique(b) {
  const h = b.h,
    near = b.units.filter((a) => a.hp > 0).sort((a, d) => d.hp - a.hp),
    heal = (n) => {
      for (let a of [h, b.wagon]) a.hp = Math.min(a.max, a.hp + n);
    };
  function blast(u, power) {
    m21Hurt(b, u, power);
    b.shots.push({ x: h.x, y: h.y, target: u, t: 0.44, color: "#f5f4ae" });
  }
  function repel(u) {
    if (u.kind !== 5 && u.kind !== 4) {
      m21Move(u, { x: u.x + u.x - h.x, y: u.y + u.y - h.y }, 195);
      u.stun = 2.5;
    }
  }
  switch (b.i) {
    case 0:
      heal(56);
      break;
    case 1:
      for (let a of near) {
        blast(a, a.kind === 1 ? 165 : 45);
        if (distance(h, a) < 194) a.stun = 3;
      }
      break;
    case 2:
      b.zones = [];
      b.guard = 4;
      break;
    case 3:
      for (let a of near) {
        repel(a);
        blast(a, a.kind >= 5 ? 230 : 44);
      }
      break;
    case 4:
      b.wards = 8;
      break;
    case 5:
      b.speed = 6;
      near.forEach(repel);
      break;
    case 6:
      near.forEach((a) => blast(a, [2, 4].includes(a.kind) ? 278 : 84));
      break;
    case 7:
      heal(26 + Math.min(54, near.length * 10));
      break;
    case 8:
      if (near.length) blast(near[0], 395);
      break;
    case 9:
      near.forEach((a) => blast(a, 72));
      b.cd[0] = 0;
      break;
    case 10:
      b.frost = 3.5;
      b.speed = 5;
      break;
    case 11:
      b.cd[0] = b.cd[1] = b.cd[2] = 0;
      break;
    case 12:
      near.forEach((a) => {
        if (a.hp < a.max * 0.45) {
          blast(a, a.kind === 5 ? 406 : 540);
          heal(15);
        }
      });
      heal(22);
      break;
    case 13:
      near.forEach(repel);
      b.zones = [];
      b.guard = 2;
      break;
    case 14:
      b.frost = 6;
      break;
    case 15:
      b.wards = 5;
      heal(h.hp < h.max * 0.48 ? 72 : 28);
      break;
    case 16:
      b.speed = 4;
      b.lifesteal = 8;
      break;
    case 17:
      for (let a of near)
        if (a.hp < a.max * 0.65) {
          heal(16);
          blast(a, 167);
        }
      heal(33);
      break;
    case 18:
      near.forEach((a) => blast(a, 97));
      b.cd[2] = 0;
      break;
    case 19:
      b.wards = 10;
      heal(36);
      break;
    case 20:
      b.speed = b.lifesteal = b.focus = 8;
      break;
  }
  b.message = m21Arts[b.i].join(" · ");
  b.msg = 2;
  b.effects.push({ x: h.x, y: h.y, kind: "slash", life: 0.52, t: 0.52 });
  if (b === m21Battle) tone(664, 155, 0.5);
}

const m21TerrainNames80 = [
  ["浮橋退潮", "企入橋面借勢快行"],
  ["火藥燈籠", "引兵入燈影，一齊炸開"],
  ["鹽鏡分身", "打碎鏡影，真身會受傷"],
  ["落石鼓點", "聽鼓避開三重落石"],
  ["石鐘斷橋", "鐘響之前離開斷橋兩端"],
  ["紙鳶順風", "沿箭嘴順風突進"],
  ["熔爐火門", "走出火線，引兵入爐"],
  ["麥浪伏兵", "入青麥田隱身避箭"],
  ["星螢引路", "追住螢火，接力回氣"],
  ["五色丹陣", "踏中金色陣眼令敵軍暈眩"],
  ["流沙陷陣", "避開沙渦，拖慢追兵"],
  ["星盤移位", "踏入星門跳去對面"],
  ["龍骸潮牙", "退離海灣，避開咬擊"],
  ["回音潮汐", "向中心逆流行，防止沖走"],
  ["霜竹冰橋", "橫過霜帶會滑行"],
  ["紅爐鍛甲", "企喺爐旁重整護甲"],
  ["墨雨封弓", "墨池令弓手無法射箭"],
  ["曇花借魂", "引殘兵入花陣回復氣血"],
  ["雲梯劍雨", "按次序避開三列飛劍"],
  ["金堤決口", "跟住藍堤修補糧車同護陣"],
  ["日輪交替", "日圈增傷，月圈回氣"],
];
function m21Terrain80(b, dt) {
  const h = b.h,
    i = b.i;
  if (b.t >= b.terrainAt) {
    const n = ++b.terrainCount,
      sign = n % 2 ? 1 : -1,
      target = nearest(
        h,
        b.units.filter((u) => u.hp > 0 && !u.barrier),
      );
    b.terrainAt = b.t + (b.l === 5 ? 8 : i === 20 ? 9 : 13);
    const x = clamp(h.x + (h.x < 500 ? 74 : -74), 135, 865),
      y = clamp(h.y + sign * 29, 154, 425);
    const t = (b.terrain = {
      x,
      y,
      sign,
      r: 103,
      left: 7,
      title: m21TerrainNames80[i][0],
    });
    const hazard = (x, y, w, height, r, life, all = false) =>
      b.zones.push({ x, y, w, h: height, r, life, t: life, all, local: true });
    switch (i) {
      case 0:
        t.r = 150;
        break;
      case 1:
        hazard(x, y, 0, 0, 122, 2.3, true);
        break;
      case 2:
        if (target) {
          const copy = m21Spawn(b, 1000 - x, y, 1, 111);
          copy.mirror = target;
        }
        break;
      case 3:
        for (let j = -1; j <= 1; j++)
          hazard(x + j * 120, y + j * 35, 0, 0, 85, 1.35 + (j + 1) * 0.56);
        break;
      case 4:
        for (const z of [x - 105, x + 105]) hazard(z, 280, 115, 480, 0, 2.5);
        break;
      case 5:
        t.title += sign === 1 ? " →" : " ←";
        break;
      case 6:
        hazard(x, 275, 153, 475, 0, 2.5, true);
        break;
      case 8:
        t.start = y;
        break;
      case 9:
        t.r = 66;
        break;
      case 11:
        t.to = { x: 1000 - x, y: 510 - y };
        break;
      case 12:
        hazard(500, h.y, 975, 128, 0, 1.9);
        hazard(x, h.y, 0, 0, 127, 3.2);
        break;
      case 13:
        t.r = 176;
        break;
      case 14:
        t.r = 145;
        break;
      case 18:
        for (let j = 0; j < 3; j++)
          hazard(x + (j - 1) * sign * 162, 270, 104, 480, 0, 1.5 + j * 0.46);
        break;
      case 20:
        t.title = sign > 0 ? "日輪 · 強攻" : "月輪 · 回氣";
        break;
    }
  }
  const t = b.terrain;
  if (!t) return;
  if ((t.left -= dt) <= 0) {
    b.terrain = null;
    return;
  }
  if (i === 8) t.y = clamp(t.start + 95 * Math.sin(b.t * 1.5), 120, 456);
  const near = distance(h, t) < t.r;
  const heal = (u, n) => {
    u.hp = Math.min(u.max, u.hp + n * dt);
  };
  if (i === 0 && near) b.speed = Math.max(b.speed, 0.35);
  if (i === 5 && h.walk && h.flip === t.sign < 0)
    h.x = clamp(h.x + t.sign * 83 * dt, 34, 966);
  if (i === 7 && near && !t.used) {
    b.wards = Math.max(1.7, b.wards);
    t.used = true;
  }
  if (i === 8 && near) heal(h, 1.7);
  if (i === 9 && near) {
    for (const u of b.units) if (u.kind !== 5) u.stun = 2.6;
    t.left = 0;
  }
  if (i === 10) {
    if (near && h.walk) m21Move(h, t, dt * 47);
    for (const u of b.units)
      if (u.kind < 4 && distance(t, u) < t.r) u.stun = 0.14;
  }
  if (i === 11 && near) {
    h.x = t.to.x;
    h.y = t.to.y;
    t.left = 0;
    b.to = null;
  }
  if (i === 13 && !near) h.y = clamp(h.y + dt * t.sign * 54, 98, 483);
  if (i === 14 && near && h.walk)
    h.x = clamp(h.x + (h.flip ? -1 : 1) * dt * 84, 34, 966);
  if (i === 15 && near && !t.used) {
    b.wards = Math.max(b.wards, 1.8);
    t.used = true;
  }
  if (i === 16)
    for (const u of b.units)
      if (u.kind === 1 && distance(t, u) < t.r) u.fire = Math.max(u.fire, 0.5);
  if (
    i === 17 &&
    !t.used &&
    b.units.some((u) => u.hp <= u.max * 0.4 && distance(u, t) < t.r)
  ) {
    t.used = true;
    h.hp = Math.min(h.max, h.hp + 6);
  }
  if (i === 19 && near && !t.used) {
    b.wagon.hp = Math.min(b.wagon.max, b.wagon.hp + 22);
    b.guard = Math.max(b.guard, 1.35);
    t.used = true;
  }
  if (i === 20 && near) {
    if (t.sign > 0) b.focus = Math.max(0.5, b.focus);
    else heal(h, 2);
  }
}
