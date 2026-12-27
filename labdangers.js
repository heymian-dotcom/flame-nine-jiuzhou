"use strict";
// All warning areas are shared with the tactical battle renderer. The actual
// impact uses the same dimensions. Successive steps light up in attack order.
function labAttack(v) {
  const i = v.spiral && v.pattern % 2 ? spiralPair(v.spiral)[1] : v.i,
    h = W.hero,
    b = v.boss,
    a = Math.atan2(h.y - b.y, h.x - b.x);
  let j = v.pattern++,
    pace =
      [1.15, 1, 0.89][v.tier] * (v.tide === 6 ? 0.88 : 1) * (v.rage ? 0.95 : 1);
  const add = (kind, x, y, r, t = 2, w = 0, angle = 0, extra = {}) => {
    v.events.push({
      kind,
      x,
      y,
      a: r,
      width: w,
      angle,
      start: v.at,
      at: v.at + t * pace,
      ...extra,
    });
  };
  function cut(x, y, angle, time = 2, length = 2200, w = 65, more) {
    add("blade", x, y, length, time, w, angle, more);
  }
  function ring(x, y, r, t = 2) {
    add("blast", x, y, r, t);
  }
  const safe = (x, y, t, r = 162) => {
    let goals = [];
    for (let z = 16; z < 119; z++) if (!v.blocks[z]) goals.push(labCoord(z));
    const sp = goals.sort(
      (s, t) => distance(s, { x, y }) - distance(t, { x, y }),
    )[0];
    add("refuge", sp.x, sp.y, r, t);
  };
  const side = j % 2 ? -1 : 1;
  const goalX = clamp(h.x + (h.x < 1152 ? 1 : -1) * 360, 448, 1856),
    goalY = clamp(h.y + (h.y < 650 ? 1 : -1) * 260, 340, 992);
  if (i === 0) {
    ring(h.x, h.y, 184, 1.65);
    v.follow = [v.at + 1.05 * pace, v.at + 2.21 * pace];
    v.flame = pace;
  } else if (i === 1) {
    add("gap", 1152, goalY, 120, 2.24);
    add(
      "gap",
      1152,
      clamp(goalY + (goalY > 650 ? -280 : 280), 300, 995),
      107,
      3.63,
    );
  } else if (i === 2) {
    for (let k = 0; k < 3; k++)
      cut(b.x, b.y, a + (k * Math.PI) / 3, 2.42, 1572, 58, { orbit: true });
    ring(b.x, b.y, 160, 2.42);
  } else if (i === 3) {
    add("bell", b.x, b.y, 732, 2.28, 230);
    ring(b.x, b.y, 282, 3.92);
    for (let d of [-1, 1]) ring(b.x + d * 472, b.y, 159, 3.92);
  } else if (i === 4) {
    safe(goalX, h.y, 2.26, 160);
    safe(goalX, goalY, 3.52, 168);
    ring(goalX, goalY, 237, 4.71);
  } else if (i === 5) {
    const y = h.y < 660 ? 536 : 765;
    add("gap", 1152, y, 128, 2);
    add("gap", 1152, clamp(y + side * 225, 330, 966), 106, 3.14);
    add("gap", 1152, y, 112, 4.35);
  } else if (i === 6) {
    const theta = a + j * 0.65;
    for (let n = 0; n < 8; n++)
      ring(
        b.x + 336 * Math.cos(theta + (n * tau) / 8),
        b.y + 336 * Math.sin(theta + (n * tau) / 8),
        127,
        2.31,
      );
    ring(b.x, b.y, 135, 2.31);
    cut(b.x, b.y, theta + 0.35, 3.81, 2436, 103);
  } else if (i === 7) {
    [h, { x: b.x, y: b.y }, { x: goalX, y: goalY }].forEach((q, n) =>
      ring(q.x, q.y, 214, 1.84 + n * 1.1),
    );
    v.sanctuary = {
      ...labCoord([65, 69, 52, 82][j % 4]),
      end: v.at + 4.18 * pace,
    };
  } else if (i === 8) {
    for (let k of [-1, 0, 1]) {
      let t = a + k * 0.38;
      cut(b.x + 404 * Math.cos(t), b.y + 404 * Math.sin(t), t, 1.93, 947, 67);
    }
    cut(b.x - 378 * Math.cos(a), b.y - 378 * Math.sin(a), a, 3.24, 1052, 108);
  } else if (i === 9) {
    for (let x = -1; x <= 1; x++)
      for (let y = -1; y <= 1; y++)
        ring(h.x + x * 278, h.y + y * 248, 101, 2.02);
    cut(h.x, h.y, 0, 3.28, 2580, 86);
    cut(h.x, h.y, Math.PI / 2, 3.28, 1940, 86);
  } else if (i === 10) {
    let z = [52, 68, 82, 66],
      b = j % 4;
    for (let k = 0; k < 3; k++) {
      let q = labCoord(z[(b + k) % 4]);
      safe(q.x, q.y, 2.92 + k * 1.24, 134);
    }
  } else {
    cut(h.x, h.y, side * 0.33, 1.93, 2350, 119);
    cut(h.x, h.y, side * 1.24, 3.29, 1650, 124, { orbit: true });
    safe(1152 + side * 234, 644, 5.32, 156);
  }
  v.aspect = i;
  if (v.spiral) b.name = underworld[i].boss;
  pop(b, underworld[i].move, underworld[i].color, 24);
  v.strike = Math.max(...v.events.map((e) => e.at)) + (v.rage ? 1.15 : 1.97);
}
function labTickDanger(v, dt) {
  let h = W.hero;
  while (v.follow.length && v.follow[0] <= v.at) {
    v.follow.shift();
    v.events.push({
      kind: "blast",
      x: h.x,
      y: h.y,
      a: 171,
      start: v.at,
      at: v.at + 1.45 * v.flame,
    });
  }
  if (v.sanctuary && v.sanctuary.end < v.at) v.sanctuary = null;
  if (v.boss?.alive) {
    if (!v.rage && v.boss.hp < v.boss.max * 0.48) {
      v.rage = true;
      pop(v.boss, "地脈震動", "#ff9577");
      for (let t of [36, 98]) labEnemy(v, t, "guard");
    }
    if (v.strike <= v.at) labAttack(v);
  }
  for (let q of v.events) {
    if (q.resolved || q.at > v.at) continue;
    q.resolved = true;
    if (
      !strikeInside(q, h) ||
      (v.sanctuary && distance(h, v.sanctuary) < 111) ||
      v.evade > v.at
    )
      continue;
    if (v.impact > v.at - 0.16) continue;
    v.impact = v.at;
    v.hits++;
    const m = q.ember ? 0.13 : [0.39, 0.56, 0.81][v.tier];
    labWound(v, W.stats.hp * m, true);
    pop(h, q.ember ? "殘火" : "中招", "#ff9c8a", 20);
  }
  v.events = v.events.filter((q) => !q.resolved);
  for (let q of v.traps) {
    let life = v.tide === 6 ? 3.82 : 4.9,
      clock = (q.phase + v.at) % life;
    q.wait = life - clock;
    q.on = clock < 0.8 && v.at > 1 && v.calm < v.at;
    if (q.on && q.h <= v.at && v.evade <= v.at && distance(q, h) < 66) {
      q.h = v.at + 1;
      q.on = false;
      v.hits++;
      labWound(v, W.stats.hp * (0.18 + 0.09 * v.tier), true);
      if (q.kind === 1) v.slow = v.at + 1.15;
      if (q.kind === 2) labEnemy(v, q.n, "shade");
    }
  }
}
function labSafeTarget(v) {
  if (!v.events.length || v.tier === 2) return null;
  const h = W.hero,
    t = Math.min(...v.events.map((e) => e.at));
  const hazards = v.events.filter((q) => q.at < t + 0.06);
  const safe = (q) =>
    hazards.every((e) => !strikeInside(e, q, 21)) ||
    (v.sanctuary && distance(v.sanctuary, q) < 86);
  if (safe(h)) return { x: h.x, y: h.y };
  let field = labCost(v, labGrid(h)),
    pool = [...hazards];
  if (v.sanctuary) pool.push(v.sanctuary);
  if (v.boss?.alive) pool.push(v.boss);
  for (let n = 16; n < 119; n++)
    if (field[n] >= 0 && field[n] < 12) pool.push(labCoord(n));
  pool = pool.filter(
    (q) =>
      q.x > 230 &&
      q.x < 2075 &&
      q.y > 250 &&
      q.y < 1072 &&
      labFree(v, q, 19) &&
      safe(q),
  );
  let score = (q) =>
    field[labGrid(q)] * 118 +
    distance(q, h) * 0.52 +
    distance(q, v.boss || h) * 0.22;
  return pool.sort((a, b) => score(a) - score(b))[0];
}
