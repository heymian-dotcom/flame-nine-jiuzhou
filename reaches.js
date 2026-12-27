"use strict";
// Foothills use the character's level. Better gear shortens a fight, with a floor
// for highly trained builds so the lord has time to cast its signature move.
function riftSpawn(m) {
  const region = W.rift;
  const h = (m.rift = wilds[region.c * 6 + m.id]);
  m.name = m.boss ? h.boss : h.mob;
  const a = W.riftStats || (W.riftStats = worldStats());
  if (m.boss) {
    const target = region.lv / 25000;
    const attackRef = Math.min(
      a.atk * 1.37,
      m.lv * 9700 * Math.pow(target, 0.18),
    );
    m.hp = m.max = Math.ceil(
      Math.max(
        a.atk * (152 + region.c * 25),
        attackRef * (174 + region.j * 8 + region.c * 31),
      ),
    );
    m.atk = Math.round(a.hp * (0.049 + 0.004 * region.c));
  } else {
    const u = m.elite ? 3.65 : 0.77;
    const area = 1 + region.j * 0.063 + region.c * 0.085;
    m.hp = m.max = Math.ceil(
      u * clamp(m.lv * 5600 * area, a.atk * 0.62, a.atk * 1.69),
    );
    m.atk = Math.ceil(a.hp * (m.elite ? 0.022 : 0.008));
  }
}
function riftKills(m) {
  const r = p.r,
    i = W.rift.i;
  if (m.boss) {
    r.riftBoss[i]++;
    r.riftParts[i] += 2;
    r.riftEcho += 1 + W.rift.c;
    W.fieldDanger = null;
    W.riftNext = W.elapsed + 1;
    note("圖芯 +2　·　山海精氣 +" + (1 + W.rift.c), reachColor[W.rift.c]);
  } else if (m.elite && Math.random() < 0.15) {
    r.riftParts[i]++;
    note(W.rift.name + "圖芯 +1", reachColor[W.rift.c]);
  }
}
function riftDrop(i) {
  const r = p.r;
  if (
    r.riftBoss[i] <= 1 ||
    r.riftPity[i] >= 3 ||
    Math.random() < (tonicOn(1) ? 0.49 : 0.32)
  ) {
    r.riftPity[i] = 0;
    return riftArtifact(i);
  }
  r.riftPity[i]++;
  return drop(11);
}
function fieldPattern(b) {
  const h = W.hero,
    { x, y } = h,
    { i, c } = W.rift,
    a = Math.atan2(y - b.y, x - b.x),
    s = W.riftSeq++ % 2 ? 1 : -1;
  const d = {
    list: [],
    source: b,
    t: 0,
    i,
    origin: { x, y },
    delay: 100,
    until: 0,
    phase: 0,
    arrows: [],
  };
  function add(t, shape, X, Y, R, opts = {}) {
    const q = {
      shape,
      t,
      x: X,
      y: Y,
      r: R,
      end: t + 0.28,
      notice: 1.42,
      strength: 0.31,
      angle: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      hits: 0,
      grow: 0,
      ...opts,
    };
    d.list.push(q);
    d.until = Math.max(d.until, q.end);
    return q;
  }
  function ball(t, X, Y, R, opts) {
    return add(t, 0, X, Y, R, opts);
  }
  function bar(t, X, Y, A, R, L, opts = {}) {
    return add(t, 1, X, Y, R, { angle: A, len: L, ...opts });
  }
  function line(t, X, Y, U, V, R, opts = {}) {
    return bar(
      t,
      (X + U) / 2,
      (Y + V) / 2,
      Math.atan2(V - Y, U - X),
      R,
      Math.hypot(V - Y, U - X) / 2,
      opts,
    );
  }
  function ring(t, X, Y, R, band, grow, life, opts = {}) {
    return add(t, 2, X, Y, R, { band, grow, end: t + life, ...opts });
  }
  function pool(t, X, Y, R, opts = {}) {
    return ball(t, clamp(X, 215, 2090), clamp(Y, 305, 1050), R, {
      kind: "cure",
      end: t + 2.6,
      strength: 0.2,
      ...opts,
    });
  }
  switch (i) {
    case 0:
      add(1.65, 3, b.x, b.y, 580, { angle: a, arc: 0.72, strength: 0.47 });
      for (let j = -2; j <= 2; j++) {
        let z = a + j * 0.32;
        ball(1.9, b.x + Math.cos(z) * 38, b.y + Math.sin(z) * 38, 32, {
          vx: 450 * Math.cos(z),
          vy: 450 * Math.sin(z),
          end: 3.1,
          strength: 0.14,
          notice: 0.48,
        });
      }
      break;
    case 1:
      for (let k = 0; k < 3; k++) {
        const theta = a + (tau * k) / 3;
        ball(1.05, x + Math.cos(theta) * 385, y + Math.sin(theta) * 385, 73, {
          vx: -Math.cos(theta) * 212,
          vy: -Math.sin(theta) * 212,
          end: 4.1,
        });
      }
      break;
    case 2:
      for (let k = 0; k < 2; k++)
        bar(1.28, x, y, (k * Math.PI) / 2, 48, 475, {
          spin: s * 0.81,
          end: 4.38,
          strength: 0.29,
        });
      break;
    case 3:
      ball(1.2, x, y, 288, { kind: "net", strength: 0, end: 3.37 });
      ball(3.25, x, y, 174, { strength: 0.59 });
      break;
    case 4:
      for (let k of [-1, 1])
        bar(k < 0 ? 1 : 2.02, x - 310 * k, y + 62 * k, Math.PI / 2, 59, 294, {
          end: k < 0 ? 3.2 : 4.22,
          vx: 285 * k,
        });
      break;
    case 5:
      for (let k = -1; k <= 1; k++)
        ball(1.35 + k * 0.23, x + k * 158, y + k * 70 * s, 102);
      pool(0.85, x - s * 157, y + s * 94, 95);
      break;
    case 6:
      for (let k = 0; k < 4; k++) {
        const z = a + (k * Math.PI) / 2;
        ball(
          1.35 + k * 0.58,
          x + Math.cos(z) * 129,
          y + Math.sin(z) * 129,
          159,
          { strength: 0.27 },
        );
      }
      break;
    case 7:
      for (let k of [-1, 1]) {
        line(1.5, b.x, b.y, x + k * 280, y - 137, 58);
        line(2.28, x + k * 280, y - 137, x - k * 150, y + 110, 53);
        ball(2.65, x + k * 280, y - 137, 94);
      }
      break;
    case 8:
      for (let k = 0; k < 3; k++)
        ring(1.12 + k * 0.79, b.x, b.y, 41, 55, 190, 2.22, {
          strength: 0.255,
          notice: 0.94,
        });
      break;
    case 9: {
      const nx = clamp(2 * x - b.x + 47, 208, 2092),
        ny = clamp(2 * y - b.y + 35, 307, 1051);
      d.fly = { x: nx, y: ny, t: 1.27 };
      ball(1.4, b.x, b.y, 194, { strength: 0.41 });
      ball(2.49, nx, ny, 153);
      break;
    }
    case 10:
      for (let k of [-1, 1])
        ball(1.36, x + 109 * k, y, 74, {
          grow: 38,
          end: 4.1,
          kind: "venom",
          strength: 0.124,
        });
      pool(0.93, x, y + 192 * (y > 700 ? -1 : 1), 114);
      break;
    case 11:
      for (let k of [-1, 1])
        ball(0.95, x + 242 * k, y + 35 * s * k, 143, {
          vx: -k * 159,
          end: 4.11,
          strength: 0.36,
        });
      break;
    case 12:
      bar(1.44, x + 184 * s, y, Math.PI / 2, 231, 389);
      bar(2.77, x - 184 * s, y, Math.PI / 2, 231, 389);
      break;
    case 13:
      for (let k = 0; k < 4; k++) {
        const z = (k * Math.PI) / 2 + Math.PI / 4;
        bar(
          1.24,
          x + 299 * Math.cos(z),
          y + 299 * Math.sin(z),
          z + Math.PI / 2,
          28,
          292,
          {
            vx: -152 * Math.cos(z),
            vy: -152 * Math.sin(z),
            end: 3.97,
            strength: 0.235,
          },
        );
      }
      break;
    case 14: {
      const nx = clamp(x + 132 * Math.cos(a), 192, 2100),
        ny = clamp(y + 132 * Math.sin(a), 284, 1077);
      line(1.74, b.x - Math.cos(a) * 84, b.y - Math.sin(a) * 84, nx, ny, 101, {
        strength: 0.54,
      });
      d.fly = { x: nx, y: ny, t: 1.72 };
      ring(2.42, nx, ny, 75, 35, 172, 1.28);
      break;
    }
    case 15:
      ball(1.46, x, y, 136);
      ball(2.54, 2 * b.x - x, 2 * b.y - y, 154);
      line(3.17, 2 * b.x - x, 2 * b.y - y, x, y, 66);
      break;
    case 16:
      for (let k of [-1, 1]) {
        const dir = k * s,
          t = k < 0 ? 1.16 : 2.91;
        bar(t, x, y + 109 * k, 0, 133, 590, {
          vx: 0,
          kind: "push",
          dir,
          end: t + 0.96,
          strength: 0.125,
        });
        ball(t + 0.84, x + 222 * dir, y + 57 * k, 128, { strength: 0.4 });
      }
      break;
    case 17:
      for (let k = 0; k < 6; k++) {
        const z = a + (k * tau) / 6;
        ball(
          1.11 + k * 0.28,
          x + Math.cos(z) * 177,
          y + Math.sin(z) * 177,
          104,
          { strength: 0.2 },
        );
      }
      ball(3.2, x, y, 136, { strength: 0.53 });
      break;
    case 18:
      for (let k of [-1, 1]) {
        const t = k === 1 ? 2.74 : 1.36;
        const x2 = clamp(x + 248 * k, 260, 2040);
        bar(t, x + 82 * k, y + 51 * k * s, 0, 83, 217, {
          kind: "hook",
          to: { x: x2, y },
          strength: 0.21,
        });
        ball(t + 0.61, x2, y, 163, { strength: 0.37 });
      }
      break;
    case 19:
      ring(1.61, x, y, 346, 49, -105, 2.92, { kind: "leech", strength: 0.19 });
      ball(3.91, x, y, 88, { kind: "leech", strength: 0.29 });
      break;
    case 20:
      for (let k = 0; k < 5; k++) {
        const z = a + (k * tau) / 5;
        ball(1.41, x + Math.cos(z) * 165, y + Math.sin(z) * 165, 106);
        ball(
          2.83,
          x + Math.cos(z + tau / 10) * 165,
          y + Math.sin(z + tau / 10) * 165,
          106,
          { notice: 1.08 },
        );
      }
      ball(2.83, x, y, 97);
      break;
    case 21:
      d.resetAt = 2.55;
      ring(0.94, x, y, 286, 54, -122, 1.62);
      ball(3.54, x, y, 143, { strength: 0.49 });
      break;
    case 22:
      for (let k = 0; k < 8; k++)
        ball(1.32 + k * 0.42, x, y, 95, {
          chase: k * 0.42,
          notice: 1.21,
          strength: 0.225,
        });
      break;
    case 23: {
      const away = x > 1430 ? -1 : 1;
      ring(1.12, x, y, 32, 46, 158, 2.1);
      ring(1.12, x, y, 362, 46, -141, 2.1);
      d.gold = pool(1.73, x + away * 236, y + (y > 706 ? -53 : 53), 112, {
        kind: "safe",
        end: 4.98,
      });
      ball(4.08, b.x, b.y, 917, {
        kind: "final",
        strength: 0.82,
        notice: 1.36,
      });
      break;
    }
  }
  W.fieldDanger = d;
  announce(W.rift.move);
  note(W.rift.hint, reachColor[c]);
  return d;
}
function fieldShape(q, now) {
  const t = Math.max(0, now - q.t);
  return {
    x: q.x + t * q.vx,
    y: q.y + t * q.vy,
    r: Math.max(3, q.r + q.grow * t),
    a: q.angle + t * q.spin,
  };
}
function fieldTest(q, h, t) {
  const { x, y, r, a } = fieldShape(q, t),
    dx = h.x - x,
    dy = h.y - y,
    D = Math.hypot(dx, dy);
  if (q.shape === 1)
    return (
      Math.abs(Math.cos(a) * dx + Math.sin(a) * dy) <= q.len &&
      Math.abs(-Math.sin(a) * dx + Math.cos(a) * dy) <= r
    );
  if (q.shape === 2) return Math.abs(D - r) <= q.band;
  if (q.shape === 3)
    return D <= r && dx * Math.cos(a) + dy * Math.sin(a) >= D * Math.cos(q.arc);
  return D <= r;
}
function fieldWalk(h, x, y) {
  h.x = clamp(x, 184, 2110);
  h.y = clamp(y, 281, 1077);
}
function fieldStep(d, dt) {
  const h = W.hero,
    b = d.source,
    r = W.stats,
    t = (d.t += dt);
  if (!b.alive || t > d.until) {
    W.fieldDanger = null;
    W.riftNext = W.elapsed + (b.raged ? 0.83 : 1.56);
    return;
  }
  if (d.fly && t >= d.fly.t) {
    fxW("halo", b.x, b.y, { r: 137, c: "#f497c4" });
    fieldWalk(b, d.fly.x, d.fly.y);
    d.fly = null;
  }
  if (d.resetAt && t >= d.resetAt) {
    fieldWalk(h, d.origin.x, d.origin.y);
    d.resetAt = 0;
    pop(h, "時光倒流", "#ffd580", 21);
  }
  const safe = d.gold && fieldTest(d.gold, h, t) && t >= d.gold.t;
  for (let q of d.list) {
    if (q.chase != null && t - dt <= q.chase) {
      q.x = h.x;
      q.y = h.y;
    }
    if (t < q.t || t > q.end || !fieldTest(q, h, t)) continue;
    if (q.kind === "safe" || q.kind === "cure") {
      if (!q.hits++) {
        h.hp = Math.min(r.hp, h.hp + q.strength * r.hp);
        pop(h, "回氣", "#8dffdc", 20);
      }
      continue;
    }
    if (safe) continue;
    if (q.kind === "net") {
      walkW(h, q, 171, dt);
      continue;
    }
    if (q.kind === "push") fieldWalk(h, h.x + dt * q.dir * 261, h.y);
    if (q.hits && (!q.again || t < q.again)) continue;
    q.hits++;
    if (["leech", "venom"].includes(q.kind)) q.again = t + 0.62;
    if (q.kind === "hook") fieldWalk(h, q.to.x, q.to.y);
    if (q.kind === "leech") b.hp = Math.min(b.max, b.hp + b.max * 0.031);
    hurt(r.hp * q.strength * (b.raged ? 1.14 : 1));
    fxW("bolt", h.x, h.y, { c: "#ff805f" }, 0.28);
  }
}
function riftWild(dt) {
  const h = W.hero,
    b = W.mobs.find((m) => m.boss && m.alive);
  W.riftClock += dt;
  if (W.fieldDanger) fieldStep(W.fieldDanger, dt);
  else if (b && distance(b, h) < 558 && W.elapsed >= W.riftNext)
    fieldPattern(b);
  const now = W.elapsed,
    g = W.fieldGift;
  if (!g && now >= W.riftEvent) {
    const z = W.time * 0.71;
    W.fieldGift = {
      x: clamp(h.x + 143 * Math.cos(z), 220, 2070),
      y: clamp(h.y + 143 * Math.sin(z), 307, 1040),
      until: now + 8,
    };
    W.riftEvent = now + 17;
  } else if (g) {
    if (distance(g, h) <= 81) {
      let group = W.rift.c;
      pop(h, ["溪泉", "真火", "天風", "星落"][group], reachColor[group], 20);
      if (group === 0) {
        h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * 0.34);
        W.shield = Math.max(W.shield, 2.75);
      }
      if (group === 1)
        for (let m of W.mobs.filter((m) => m.alive && distance(m, h) < 345))
          deal(m, W.stats.atk * 2.8, false);
      if (group === 2) W.cool.fill(0);
      if (group === 3) {
        p.r.riftEcho++;
        W.shield = Math.max(W.shield, 2.5);
      }
      fxW("halo", h.x, h.y, { r: 280, c: reachColor[group] }, 0.58);
      W.fieldGift = null;
    } else if (now >= g.until) W.fieldGift = null;
  }
}
function drawRift() {
  const d = W.fieldDanger,
    g = W.fieldGift;
  if (g) {
    const color = reachColor[W.rift.c];
    oval(g.x, g.y, 80, 61, color + "25", color, 3);
    oval(g.x, g.y, 46 + Math.sin(W.time * 3) * 15, 32, null, color + "a5", 2);
    textW(
      ["溪泉 · 護體", "真火 · 焚敵", "天風 · 回招", "星落 · 精氣"][W.rift.c],
      g.x,
      g.y - 34,
      18,
      color,
    );
  }
  if (!d) return;
  for (const pass of [0, 1])
    for (const q of d.list) {
      const t = d.t;
      if (q.t - t > q.notice || t > q.end) continue;
      const good = q.kind === "safe" || q.kind === "cure";
      if (pass !== +good) continue;
      const on = t >= q.t,
        bright = good
          ? q.kind === "safe"
            ? "#ffeb7b"
            : "#7cf8ff"
          : on
            ? "#ffb471"
            : "#ff5547";
      const v = fieldShape(q, t),
        r = v.r;
      c.save();
      c.translate(v.x, v.y);
      c.rotate(v.a);
      c.strokeStyle = bright;
      c.lineWidth = on ? 5 : 3;
      c.fillStyle = good ? bright + "61" : on ? "#ff603b87" : "#e93c374f";
      if (!on) c.setLineDash([12, 5]);
      c.beginPath();
      if (q.shape === 1) c.rect(-q.len, -r, 2 * q.len, 2 * r);
      else if (q.shape === 2) {
        c.arc(0, 0, r + q.band, 0, tau);
        c.moveTo(Math.max(0, r - q.band), 0);
        c.arc(0, 0, Math.max(0, r - q.band), 0, tau, true);
      } else if (q.shape === 3) {
        c.moveTo(0, 0);
        c.arc(0, 0, r, -q.arc, q.arc);
        c.closePath();
      } else c.arc(0, 0, r, 0, tau);
      c.fill("evenodd");
      c.stroke();
      if (q.shape === 3) {
        for (let j = -2; j <= 2; j++) {
          let a = j * 0.32;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(r * Math.cos(a), r * Math.sin(a));
          c.stroke();
        }
      }
      c.restore();
      if (!on && (q.vx || q.vy)) {
        c.save();
        c.lineWidth = 2;
        c.setLineDash([13, 11]);
        c.strokeStyle = bright;
        c.beginPath();
        c.moveTo(v.x, v.y);
        c.lineTo(v.x + q.vx * (q.end - q.t), v.y + q.vy * (q.end - q.t));
        c.stroke();
        c.restore();
      }
      if (q.kind === "push")
        textW(q.dir > 0 ? "→　→　→" : "←　←　←", v.x, v.y + 5, 28, "#ffd186");
      if (good)
        textW(
          q.kind === "safe" ? "金泉 · 避劫" : "藥泉 · 回氣",
          v.x,
          v.y - 13,
          20,
          bright,
        );
    }
  if (d.resetAt)
    textW(
      "回溯 " + (d.resetAt - d.t).toFixed(1),
      d.origin.x,
      d.origin.y + 23,
      21,
      "#ffc778",
    );
}
