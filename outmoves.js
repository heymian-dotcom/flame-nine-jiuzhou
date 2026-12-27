"use strict";
// Warning shapes and collisions share world-space coordinates. Rotating strokes
// converge on the dotted impact line. Green circles are inside-out damage zones.
function outPattern(v, i) {
  const b = v.boss,
    h = W.hero,
    { x, y } = h,
    dx = b.x,
    dy = b.y,
    angle = Math.atan2(y - dy, x - dx);
  const j = v.pattern++,
    s = j % 2 ? 1 : -1;
  const lag = 1.12 - 0.09 * v.tier - 0.038 * v.phase;
  const add = (
    kind,
    x,
    y,
    a,
    after,
    width = 0,
    angle = 0,
    orbit = false,
    force = 1,
  ) => {
    v.hazards.push({
      kind,
      x,
      y,
      a,
      width,
      angle,
      orbit,
      start: v.at,
      at: v.at + after * lag,
      force,
    });
  };
  const ray = (x, y, angle, after, width = 67, orbit = false, len = 2600) =>
    add("blade", x, y, len, after, width, angle, orbit);
  const bomb = (x, y, a, t) => add("blast", x, y, a, t);
  const pool = (x, y, a, t) =>
    add("refuge", clamp(x, 301, 1977), clamp(y, 393, 965), a, t);
  const lane = (y, t, a = 117) => add("gap", 1152, clamp(y, 399, 973), a, t);
  const ring = (x, y, a, t, r = 1040) => add("bell", x, y, r, t, a);
  const cross = (x, y, r, t, w = 52, spin = false) => {
    ray(x, y, r, t, w, spin);
    ray(x, y, r + tau / 4, t, w, spin);
  };
  const a = angle;
  if (i === 0) {
    ring(dx, dy, 152, 2);
    bomb(dx, dy, 226, 3.32);
  } else if (i === 1) {
    ray(x, y, 0.55, 1.81, 73);
    ray(x, y, -0.55, 2, 74);
    ray(x, y, tau / 4, 3.23, 125);
  } else if (i === 2) {
    for (let k = -1; k < 2; k++)
      ray(x + 151 * k * s, y, tau / 4, 1.61 + 0.58 * (k + 1), 93);
    bomb(x + 111 * s, y, 213, 3.85);
  } else if (i === 3) {
    for (let k = 0; k < 3; k++) bomb(x + k * 157 * s, y, 156, 1.42 + 0.65 * k);
    pool(x - 183 * s, y - 129, 172, 4.12);
  } else if (i === 4) {
    cross(x, y, 0.74, 1.71, 52);
    ray(x, y - 139 * s, 0, 2.99, 114);
    ray(x, y + 136 * s, 0, 3.7, 117);
  } else if (i === 5) {
    pool(1152, 673, 202, 2.32);
    bomb(1152, 673, 275, 3.71);
    for (let n = 0; n < 4; n++)
      ray(1152, 673, 0.12 + j * 0.73 + (n * tau) / 8, 5.18, 47, true);
  } else if (i === 6) {
    bomb(x, y, 172, 1.6);
    bomb(2304 - x, 1296 - y, 181, 2.19);
    ray(x, y, 0.77 * s, 3.03, 91);
    ray(x, y, -0.77 * s, 4, 77);
  } else if (i === 7) {
    for (let row of [-1, 1])
      for (let k = -2; k <= 2; k++)
        bomb(x + k * 222, y + row * 113, 149, 2 + row * s * 0.49);
  } else if (i === 8) {
    const z = clamp(y + s * 146, 420, 918);
    lane(z, 1.8);
    cross(x, z, 0.72, 3.09, 74);
  } else if (i === 9) {
    for (let k = 0; k < 6; k++) {
      let u = (tau * k) / 6 + j * 0.37;
      bomb(x + 206 * Math.cos(u), y + 206 * Math.sin(u), 147, 1.74);
    }
    bomb(x, y, 203, 2.97);
  } else if (i === 10) {
    const z = clamp(x, 514, 1800);
    for (let w of [-1, 1]) ray(z + 346 * w, y, tau / 4, 1.77, 244);
    ring(z, y, 93, 2.96, 284);
    bomb(z, y, 138, 4.03);
  } else if (i === 11) {
    const z = y > 670 ? 470 : 889;
    lane(z, 1.94);
    lane(1310 - z, 3.62);
    bomb(x + s * 44, 1310 - z, 123, 4.84);
  } else if (i === 12) {
    ray(x, y - 0.35 * s, 0.33 * s, 1.76, 127);
    for (let n of [-1, 1]) ray(x, y + n * 264, 0.33 * s, 3.19, 134);
    ray(x, y, tau / 4, 4.21, 83);
  } else if (i === 13) {
    for (let k = 0; k < 3; k++)
      pool(
        x + (x < 1152 ? 1 : -1) * (157 + 217 * k),
        y + (k % 2 ? 122 : -113),
        152,
        1.78 + 1.37 * k,
      );
  } else if (i === 14) {
    bomb(x, y, 231, 1.82);
    ring(x, y, 137, 3.34);
    bomb(x, y, 256, 4.93);
  } else if (i === 15) {
    for (let k = 0; k < 3; k++)
      ray(x, y, (k * tau) / 6 + j * 0.89, 2.48, 59, true);
    for (let n of [-1, 0, 1]) bomb(x + n * 181, y, 136, 3.86);
  } else if (i === 16) {
    for (let s of [-1, 1])
      ray(x + Math.sin(a) * s * 142, y - Math.cos(a) * s * 142, a, 1.93, 91);
    for (let k = 0; k < 4; k++)
      bomb(
        x - 170 * k * Math.cos(a),
        y - 170 * k * Math.sin(a),
        169,
        2.86 + 0.36 * k,
      );
  } else if (i === 17) {
    const m = y > 645 ? -1 : 1;
    pool(x + 148 * s, y + 142 * m, 166, 1.9);
    cross(x + 148 * s, y + 142 * m, 0.68, 3.25);
    pool(x - 222 * s, y - 112 * m, 163, 4.78);
  } else if (i === 18) {
    cross(x, y, j * 0.58, 2.18, 56, true);
    cross(x, y, 0.78 + j * 0.58, 3.42, 63, true);
    ring(x, y, 128, 4.39, 311);
  } else if (i === 19) {
    for (let n of [-1, 1]) ray(x + n * 359, y, tau / 4, 1.79, 205);
    for (let n of [-1, 1]) ray(x + n * 273, y, tau / 4, 2.82, 193);
    ray(x, y, tau / 4, 4.09, 102);
  } else if (i === 20) {
    ring(dx, dy, 171, 2.11);
    bomb(dx, dy, 214, 3.38);
    for (let n = 0; n < 4; n++)
      ray(dx, dy, (n * tau) / 8 + j * 0.47, 5.16, 46, true);
  } else if (i === 21) {
    bomb(x - 209, y, 224, 1.72);
    bomb(x + 209, y, 224, 2.41);
    bomb(x, y, 248, 3.24);
    ray(x, y, 0.57 * s, 4.26, 112);
  } else if (i === 22) {
    const X = clamp(x, 523, 1744),
      Y = clamp(y, 518, 796);
    for (let k of [0, 1, 2])
      pool(
        X + (k === 1 ? -168 : 172) * s,
        Y + (k === 1 ? -150 : 150),
        147,
        1.87 + k * 1.48,
      );
  } else {
    ring(1152, 650, 172, 2.33, 1720);
    bomb(1152, 650, 236, 3.74);
    for (let k = 0; k < 4; k++)
      ray(1152, 650, (k * tau) / 8 + j * 0.36, 5.28, 52, true);
    pool(1152, 650, 151, 6.75);
  }
  v.move = i;
  pop(b, outlands[i].move, "#ffe289", 26);
  v.strike =
    Math.max(...v.hazards.map((e) => e.at)) +
    Math.max(1, 2.42 - 0.37 * v.tier - 0.17 * v.phase);
}
function outWeather(v, dt) {
  const h = W.hero,
    k = v.q.c;
  v.hazards = v.hazards.filter((e) => {
    if (v.at < e.at) return true;
    const inside = strikeInside(e, h);
    if (inside) {
      hurt(W.stats.hp * e.force * [0.33, 0.61, 0.86][v.tier]);
      if (e.weather) v.exposure++;
      else v.hit++;
      fxW("halo", h.x, h.y, { r: 116, c: "#ff6359" }, 0.45);
      if (e.weather && k === 0) {
        W.cool = W.cool.map((t) => t + 1.25);
        pop(h, "迷瘴", "#db9bfd");
      } else if (e.weather && k === 1) {
        h.x = clamp(h.x - 137, 180, 2115);
        pop(h, "飛沙", "#ffc886");
      } else if (e.weather && k === 2) {
        W.manual = Math.max(0.6, W.manual);
        pop(h, "凍結", "#b6e7ff");
      } else if (e.weather && k === 3) {
        W.shield = 0;
        pop(h, "雷磁", "#ff997b");
      }
    } else if (!e.weather && !strikeInside(e, h, 17)) {
      v.fail++;
      h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * 0.026);
    }
    return false;
  });
  if (v.at < v.terrain) return;
  // First skirmishes teach the regional weather before it appears in hard duels.
  if (v.boss && (!v.tier || v.hazards.length || v.cage)) return;
  const add = (kind, x, y, a, width = 0, angle = 0) => {
    v.hazards.push({
      kind,
      x,
      y,
      a,
      width,
      angle,
      start: v.at,
      at: v.at + 1.72,
      force: 0.58,
      weather: true,
    });
  };
  if (k === 0) add("blast", h.x, h.y, 150);
  if (k === 1) add("blade", h.x, h.y, 2410, 99, -0.46);
  if (k === 2) add("bell", h.x, h.y, 377, 87);
  if (k === 3) {
    add("blade", h.x, h.y, 2350, 58);
    add("blade", h.x, h.y, 1310, 58, tau / 4);
  }
  v.terrain = v.at + (v.boss ? 11 : 8.4);
}
function outBattle(v, dt) {
  const b = v.boss,
    h = W.hero;
  if (v.cage) {
    const q = v.cage;
    if (distance(h, q) < 122) {
      q.value += dt;
      if (q.value >= 0.65) {
        q.broken = true;
        v.cage = null;
        v.strike = Math.max(v.strike, v.at + 1.1);
        fxW("halo", q.x, q.y, { r: 182, c: "#a5ff89" }, 0.42);
        pop(b, "破甲", "#ffea7e", 24);
        deal(b, Math.ceil(b.max * 0.025), false);
        W.shield = Math.max(W.shield, 2.4);
      }
    } else if (v.at > q.expires) {
      v.cage = null;
      v.hit++;
      hurt(W.stats.hp * (v.branch === 1 ? 0.22 : 0.37));
      pop(b, "甲爆", "#ff947e", 24);
    }
  }
  if (
    !v.cage &&
    !v.hazards.length &&
    v.phase < 2 &&
    b.hp / b.max < 0.72 - v.phase * 0.35
  ) {
    v.phase++;
    const angle = v.phase === 1 ? -0.672 : 2.37;
    v.cage = {
      x: clamp(b.x + 380 * Math.cos(angle), 371, 1926),
      y: clamp(b.y + 364 * Math.sin(angle), 387, 975),
      start: v.at,
      value: 0,
      expires: v.at + 6.75,
    };
    v.strike = v.at + 1.7;
  }
  if (!v.cage && v.at >= v.strike && !v.hazards.length)
    outPattern(v, v.extra >= 0 && v.pattern % 2 ? v.extra : v.i);
  if (v.branch === 2 && v.at >= v.assist) {
    v.assist = v.at + 7;
    for (let m of W.mobs)
      if (m.alive) {
        fxW("shot", 365, 286, { tx: m.x, ty: m.y - 77, c: "#fff2b9" }, 0.41);
        deal(m, W.stats.atk * (m === b ? 22 : 12), false);
      }
  }
}
function outAvoid(v, h) {
  if (v.tier === 2) return null;
  if (v.cage && distance(h, v.cage) > 46) return v.cage;
  if (v.cage) return { x: h.x, y: h.y };
  const list = v.hazards;
  if (!list.length) return null;
  const t = Math.min(...list.map((e) => e.at));
  if (t - v.at > (v.tier === 1 ? 1.22 : 1.65)) return null;
  const active = list.filter((e) => e.at - t < 0.29);
  const safe = (x) => active.every((e) => !strikeInside(e, x, 13));
  if (safe(h)) return { x: h.x, y: h.y };
  const dest = v.boss || outPoint(v) || h;
  let best = null,
    dist = Infinity;
  const check = (x) => {
    if (!safe(x)) return;
    const score = distance(x, h) + distance(x, dest) * 0.22;
    if (score < dist) {
      dist = score;
      best = x;
    }
  };
  for (let e of active) {
    if (e.kind === "gap") check({ x: h.x, y: e.y });
    if (e.kind === "refuge" || e.kind === "bell") check(e);
  }
  for (let d of [92, 163, 228, 310, 412, 537, 750])
    for (let n = 0; n < 20; n++) {
      check({
        x: clamp(h.x + Math.cos((n * tau) / 20) * d, 182, 2114),
        y: clamp(h.y + Math.sin((n * tau) / 20) * d, 283, 1078),
      });
    }
  return best;
}
