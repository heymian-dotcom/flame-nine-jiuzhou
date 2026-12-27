"use strict";
// Each guardian attacks three times. The player may solve the entire encounter
// manually, including when auto-casting attacks is enabled at the higher tiers.
function discPoint(a, r = 322, origin = { x: 1152, y: 661 }) {
  return {
    x: origin.x + r * Math.cos(a),
    y: origin.y + 0.78 * r * Math.sin(a),
  };
}
function newWarning(v) {
  if (v.general) return generalWarning(v);
  const i = v.i,
    n = v.cycle,
    o = { x: 1152, y: 662 };
  v.boss.x = 1152;
  v.boss.y = 652;
  let duration = [5.8, 4.4, 6.3, 6.9, 6.6, 5.6, 9.3, 5.6, 6.2, 7.7, 9.3, 11][i];
  let base = Math.floor(seaRandom(v.seed, 71 + v.cycle) * 8) * Math.PI * 0.25;
  let a = (v.warning = {
    i,
    n,
    o,
    t: 0,
    f: 0,
    spot: 0,
    damage: 0,
    base,
    correct: Math.floor(seaRandom(v.seed, 84 + n) * 3),
    hold: 0,
    delay: 0,
    hand: 0,
    need: -1,
    canTry: false,
    last: -1,
    limit:
      (duration + (i === 6 || i === 11 ? n * 1.25 : 0)) *
      (1 + 0.15 * v.buff[5]) *
      [1.25, 1.03, 0.94][v.tier],
    marks: [],
    tip: palaces[i].hint,
  });
  let circle = (len, r) =>
    Array.from({ length: len }, (_, j) => discPoint(base + (tau * j) / len, r));
  if ([0, 3, 7, 8].includes(i)) a.marks = circle(3, 363);
  if (i === 1) {
    let h = W.hero;
    a.base = Math.atan2(h.y - o.y, h.x - o.x);
    a.goal = discPoint(a.base + Math.PI * 0.5, 370);
    a.marks = [discPoint(a.base, 487)];
  }
  if (i === 2) a.goal = discPoint(base, 393);
  if (i === 4) a.beats = Array(1 + n).fill(2);
  if (i === 5) a.goal = discPoint(base, 455);
  if (i === 6) {
    a.marks = Array.from({ length: n + 3 }, (_, j) => ({
      x: 672 + (j * 921) / (2 + n),
      y: 651 + 163 * Math.sin(base + 1.27 * j),
    }));
    if (n === 1) a.marks.reverse();
  }
  if (i === 9) {
    a.beats = Array.from({ length: n + 2 }, (_, j) => (j + n + v.seed) % 2);
    a.beats.push(2);
  }
  if (i === 10) {
    a.marks = [
      { x: 742, y: 678 },
      { x: 1167, y: n % 2 ? 897 : 425 },
      { x: 1528, y: 664 },
    ];
    if (n === 1) a.marks.reverse();
    a.guest = { x: a.marks[0].x - 81, y: 604 };
  }
  if (i === 11) {
    a.marks = circle(n + 3, 328);
    a.order = a.marks.map((q, j) => j);
    if (n % 2) a.order.reverse();
  }
  W.warnings.length = 0;
  W.target = null;
  W.to = null;
  v.lastAction = null;
  W.dirty = true;
  pop(v.boss, palaces[i].cast, "#ffe795", 26);
}
function pearl(a, j) {
  return discPoint(
    a.base +
      (tau * j) / 3 +
      Math.min(1, a.f / 0.59) * (Math.PI * 1.32 + a.n * 0.7),
    363,
  );
}
function trialTarget(v) {
  if (v.general) return generalGoal(v);
  const a = v.warning;
  if (!a) return null;
  switch (a.i) {
    case 0:
    case 8:
      return a.marks[a.correct];
    case 1:
    case 2:
    case 5:
      return a.goal;
    case 3:
      return pearl(a, a.correct);
    case 6:
    case 10:
      return a.marks[a.spot];
    case 7: {
      const mark = a.marks[a.correct];
      return {
        x: a.o.x + (mark.x - a.o.x) * 1.27,
        y: a.o.y + (mark.y - a.o.y) * 1.27,
      };
    }
    case 11:
      return a.marks[a.order[a.spot]];
    default:
      return null;
  }
}
function hallBreak(success) {
  const v = W.hall;
  if (!v?.warning || v.closed) return;
  const a = v.warning,
    h = W.hero,
    b = v.boss;
  v.warning = null;
  v.next = 10.7;
  v.cycle++;
  W.target = b;
  W.to = null;
  W.manual = 0;
  if (success) {
    v.success++;
    v.stop = 3.4;
    pop(b, "破綻 · 追擊！", "#f8db70", 24);
    W.shield = Math.max(W.shield, 2.3);
    h.hp = Math.min(W.stats.hp, h.hp + 0.116 * W.stats.hp);
    fxW("halo", b.x, b.y, { r: 213, c: "#8bffe9" }, 0.56);
    tone(459, 995, 0.4);
  } else {
    v.stumble++;
    h.hp -= W.stats.hp * [0.11, 0.235, 0.39][v.tier];
    if (a.i === 11) b.hp = Math.min(b.max, b.hp + 0.076 * b.max);
    pop(h, "失守 " + v.stumble + " 次", "#ff8567", 24);
    fxW("halo", h.x, h.y, { r: 196, c: "#ff5334" });
    impact(0.23, 0.28, 1310);
    if ((v.tier === 2 && v.stumble >= 2) || h.hp <= 0) return finishHall(false);
  }
}
function hallWarningTick(dt) {
  if (W.hall.general) return generalTick(dt);
  const v = W.hall,
    a = v.warning,
    h = W.hero,
    i = a.i,
    t = trialTarget(v);
  if (!a) return;
  a.t += dt;
  a.f = a.t / a.limit;
  a.damage -= dt;
  a.delay -= dt;
  const reach = t && distance(h, t) < (i === 7 ? 82 : 99);
  if (i === 0) {
    if (reach) return hallBreak(true);
    if (
      a.marks.some((u, j) => j !== a.correct && distance(h, u) < 76) &&
      a.damage <= 0
    ) {
      a.damage = 1.1;
      hurt(0.105 * W.stats.hp);
    }
  }
  if (i === 1 && a.f >= 0.79) {
    let normal = Math.abs(
      (h.x - a.o.x) * -Math.sin(a.base) + (h.y - a.o.y) * Math.cos(a.base),
    );
    return hallBreak(normal > 127);
  }
  if (i === 2) {
    let dx = h.x - 1152,
      dy = h.y - 662,
      r = Math.hypot(dx, dy / 0.78);
    if (
      r > 85 &&
      r < 296 &&
      Math.abs(
        Math.sin(Math.atan2(dy / 0.78, dx) - a.t * (2.35 + a.n * 0.15)),
      ) < 0.14 &&
      a.damage <= 0
    ) {
      a.damage = 0.9;
      hurt(0.09 * W.stats.hp);
    }
    a.hold = reach ? a.hold + dt : 0;
    if (a.hold >= 1.13) return hallBreak(true);
  }
  if (i === 3 && a.f > 0.62 && reach) return hallBreak(true);
  if (i === 4) {
    const n = a.beats.length,
      cycle = a.f * n;
    a.need = 2;
    const k = cycle - a.hand;
    a.canTry = k >= 0.4 && k <= 0.91;
    a.tip =
      "敲鐘 " +
      a.hand +
      "/" +
      n +
      " · " +
      (a.canTry ? "撳 R！" : "等金圈入綠邊");
    if (k > 1.02) return hallBreak(false);
  }
  if (i === 5 && reach) return hallBreak(true);
  if (i === 6 && reach) {
    fxW("halo", t.x, t.y, { r: 81, c: "#fff7ba" }, 0.23);
    a.spot++;
    if (a.spot >= a.marks.length) return hallBreak(true);
  }
  if (i === 7 && a.f > 0.71 && reach) return hallBreak(true);
  if (i === 8 && a.f > 0.36 && a.marks.some((u) => distance(h, u) < 77))
    return hallBreak(!!reach);
  if (i === 9) {
    a.need = a.beats[a.hand];
    a.canTry = a.t > 0.51 && a.t - a.last > 0.436;
    a.tip = a.beats
      .map((v, i) =>
        i < a.hand ? "✓" : i === a.hand ? "【" + "QER"[v] + "】" : "QER"[v],
      )
      .join("　");
  }
  if (i === 10) {
    const q = a.guest;
    if ((a.spot || reach) && distance(h, q) < 590) walkW(q, t, 243, dt);
    if (reach && distance(q, t) < 119) {
      if (++a.spot >= a.marks.length) return hallBreak(true);
    }
  }
  if (i === 11 && a.delay <= 0) {
    if (reach) {
      fxW("halo", t.x, t.y, { r: 106, c: "#ffed97" }, 0.26);
      a.delay = 0.23;
      if (++a.spot === a.marks.length) return hallBreak(true);
    } else {
      const wrong = a.marks.findIndex((q) => distance(q, h) < 56);
      if (wrong !== -1 && !a.order.slice(0, a.spot).includes(wrong)) {
        a.delay = 1.08;
        hurt(W.stats.hp * 0.086);
        pop(h, "順序錯咗", "#ffd39f");
      }
    }
  }
  if (a.f >= 1) return hallBreak(false);
}
function hallWordSpot(q, txt, tint = "#ffdf80", size = 79, active = false) {
  oval(q.x, q.y, size, size * 0.8, tint + "30", tint, active ? 5 : 3);
  if (active)
    oval(
      q.x,
      q.y,
      size + 7 + Math.sin(W.time * 6) * 6,
      size * 0.84,
      null,
      tint,
      2,
    );
  textW(txt, q.x, q.y + 12, 22, tint);
}
function hallArrow(goal) {
  if (!goal || distance(W.hero, goal) < 100) return;
  const h = W.hero,
    angle = Math.atan2(goal.y - h.y, goal.x - h.x);
  c.save();
  c.strokeStyle = "#ffe082b0";
  c.lineWidth = 3.6;
  c.setLineDash([9, 11]);
  c.beginPath();
  c.moveTo(h.x, h.y);
  c.lineTo(goal.x, goal.y);
  c.stroke();
  c.setLineDash([]);
  c.translate(h.x, h.y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(115, 0);
  c.lineTo(74, -16);
  c.lineTo(84, 0);
  c.lineTo(74, 16);
  c.closePath();
  c.fillStyle = "#ffdf57";
  c.strokeStyle = "#753409";
  c.stroke();
  c.fill();
  c.restore();
}
function hallWarnArt(v) {
  if (v.general) return paintGeneralWarning(v);
  const a = v.warning,
    i = v.i,
    h = W.hero,
    okay = "#81ffe0",
    danger = "#ff7059",
    gold = "#ffe071",
    t = trialTarget(v);
  if (i === 0) {
    a.marks.forEach((q, j) => {
      const right = j === a.correct;
      hallWordSpot(
        q,
        right ? "取回" : "陷阱",
        right ? "#86edff" : danger,
        91,
        right,
      );
      tile("emblems", 7, q.x, q.y - 5, 72);
    });
  }
  if (i === 1) {
    c.save();
    c.translate(1152, 662);
    c.rotate(a.base);
    c.fillStyle = "#f9362944";
    c.strokeStyle = danger;
    c.lineWidth = 3;
    c.fillRect(-855, -123, 1710, 246);
    c.strokeRect(-855, -123, 1710, 246);
    c.restore();
    tile("engines", 3, a.marks[0].x, a.marks[0].y + 25, 138);
    hallWordSpot(a.goal, "避開", okay);
  }
  if (i === 2) {
    c.save();
    c.translate(1152, 662);
    c.scale(1, 0.78);
    c.rotate(a.t * (2.35 + a.n * 0.15));
    c.fillStyle = "#ff522782";
    c.strokeStyle = gold;
    c.lineWidth = 3;
    c.fillRect(-285, -17, 570, 34);
    c.strokeRect(-285, -17, 570, 34);
    c.restore();
    hallWordSpot(
      t,
      "制動 " + Math.min(100, Math.floor((a.hold / 1.13) * 100)) + "%",
      okay,
      100,
      true,
    );
  }
  if (i === 3) {
    for (let j = 0; j < 3; j++) {
      const q = pearl(a, j),
        on = j === a.correct && (a.f < 0.24 || a.f > 0.88);
      oval(
        q.x,
        q.y,
        68,
        66,
        on ? "#ffffe3ef" : "#709bc1ea",
        on ? gold : "#9bddff",
        5,
      );
      oval(q.x - 18, q.y - 22, 13, 9, "#ffffffcb");
      if (on) textW("真珠", q.x, q.y - 81, 21, gold);
    }
  }
  if (i === 4) {
    const k = clamp(a.f * a.beats.length - a.hand, 0, 1);
    oval(h.x, h.y, 125, 101, "#60ee9638", okay, 16);
    oval(
      h.x,
      h.y,
      (1 - k) * 239 + 34,
      ((1 - k) * 239 + 34) * 0.81,
      null,
      gold,
      5,
    );
    textW(
      a.canTry ? "R 敲鐘" : "準備",
      h.x,
      h.y + 73,
      30,
      a.canTry ? okay : gold,
    );
  }
  if (i === 5) {
    const o = a.o;
    for (let j = 0; j < 8; j++) {
      let m = discPoint(a.base + 0.4 + (tau * j) / 8, 200 + 128 * a.f, o);
      c.lineWidth = 3;
      c.strokeStyle = "#ff484e9e";
      c.beginPath();
      c.moveTo(m.x, m.y);
      c.lineTo(o.x, o.y);
      c.stroke();
      tile("zguard0", 5, m.x, m.y + 15, 79);
    }
    hallWordSpot(t, "斷線刀", okay, 83, true);
  }
  if (i === 6)
    a.marks.forEach((q, j) =>
      hallWordSpot(
        q,
        j < a.spot ? "✓" : String(j + 1),
        j === a.spot ? okay : gold,
        61,
        j === a.spot,
      ),
    );
  if (i === 7) {
    for (const [j, q] of a.marks.entries()) {
      let active = j === a.correct;
      if (active) {
        c.strokeStyle = "#7affffab";
        c.lineWidth = 15;
        c.beginPath();
        c.moveTo(1152, 662);
        c.lineTo(q.x, q.y);
        c.stroke();
      }
      tile("emblems", 9, q.x, q.y + 32, 79);
    }
    hallWordSpot(t, "反射", okay, 67, true);
  }
  if (i === 8) {
    a.marks.forEach((q, j) => {
      let real = j === a.correct && a.f < 0.26;
      hallWordSpot(
        q,
        real ? "真身" : a.f > 0.36 ? "?" : "記低",
        real ? gold : "#e7c5ff",
        79,
        real,
      );
      tile("zlord1", 2, q.x, q.y - 14, 104);
    });
  }
  if (i === 9) {
    a.beats.forEach((k, n) => {
      const q = { x: 1152 + 135 * (n - (a.beats.length - 1) * 0.5), y: 911 };
      hallWordSpot(
        q,
        n < a.hand ? "✓" : "QER"[k],
        n === a.hand && a.canTry ? okay : gold,
        56,
        n === a.hand,
      );
    });
  }
  if (i === 10) {
    tile("people", 4, a.guest.x, a.guest.y, 82, a.guest.face > 0);
    textW("獵戶", a.guest.x, a.guest.y - 84, 18, okay);
    hallWordSpot(t, a.spot === 2 ? "火堆" : "接應", okay, 102, true);
  }
  if (i === 11) {
    a.marks.forEach((q, j) => {
      const id = a.order.indexOf(j),
        done = id < a.spot;
      hallWordSpot(
        q,
        done ? "✓" : String(a.marks.length - j),
        done ? "#a6c7b4" : a.n % 2 ? "#e9abff" : gold,
        59 + (a.marks.length - j) * 6,
      );
    });
    textW(
      a.n % 2 ? "紫盞 · 細至大" : "金盞 · 大至細",
      1152,
      808,
      24,
      a.n % 2 ? "#e8beff" : gold,
    );
  }
  if (!v.tier || ![3, 8, 11].includes(i)) hallArrow(t);
}
