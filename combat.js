"use strict";
// The simulation owns health, collision and cooldowns. Visual poses use the
// corresponding battlefield clock so pausing freezes the whole stroke.
const blows = new WeakMap(),
  bruises = new WeakMap(),
  afterglows = new WeakMap();
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const steelArts = [
  ["破鋒", "#ffb13d", "#fff3a2", "主目標傷害增加 25%"],
  ["凝霜", "#46baff", "#bcfaff", "凍住普通敵人 1.2 秒，對首領增傷 15%"],
  ["雷引", "#b773ff", "#ebd2ff", "引雷跳到附近最多兩個額外目標"],
  ["燎原", "#ff501a", "#ffdd76", "主目標身邊 155 步內嘅敵人一齊受炎爆"],
  ["靈泉", "#30ecac", "#d6ffbb", "命中回復自身 4% 氣血"],
];
// Equipment grade sets the rune. A rare weapon's prefix also changes its
// contact sparks. Regalia adds an independent silhouette on the cast.
function steelIndex(gear = p.gear[0]) {
  return (
    [0, 1, 2, 3, 4, 0, 2, 1, 0, 2, 4, 3, 0, 4, 1, 3, 2, 1, 4, 3, 1, 2, 0, 4][
      gear.g
    ] ?? 0
  );
}
function artLabel(gear = p.gear[0]) {
  const a = steelArts[steelIndex(gear)];
  return (
    '<b style="color:' +
    a[2] +
    '">' +
    a[0] +
    "　·　" +
    grades[gear.g] +
    "戰刃</b><br><small>江湖攻擊技能命中時，" +
    a[3] +
    "。</small>"
  );
}
function glassGuard(m) {
  return (
    m.boss ||
    m.elite ||
    m.apex ||
    m.challenger ||
    m.demon ||
    m.role === "seal" ||
    m.frontier ||
    m.wagon ||
    m.inHall ||
    m.voyager ||
    m.runner
  );
}
function canStrike(m, h, range) {
  return (
    m.alive &&
    !(m.boss && aidActive()) &&
    distance(m, h) <= range &&
    (!W.lab ||
      (labSight(W.lab, h, m) && (m.role !== "seal" || W.lab.total === m.rank)))
  );
}
function strikeFocus(h, targets, dir) {
  if (!dir) return targets.includes(W.target) ? W.target : nearest(h, targets);
  let value = -Infinity,
    pick = null;
  for (const m of targets) {
    const d = Math.max(1, distance(h, m));
    const score = ((m.x - h.x) * dir.x + (m.y - h.y) * dir.y) / d - d * 0.00043;
    if (score > value) {
      pick = m;
      value = score;
    }
  }
  return pick;
}
function extraTargets(focus, type, targets) {
  if (type !== 2 && type !== 3) return [];
  return W.mobs
    .filter(
      (m) =>
        m !== focus &&
        (type !== 2 || !targets.includes(m)) &&
        !m.challenger &&
        canStrike(m, W.hero, 560) &&
        distance(focus, m) < (type === 2 ? 252 : 155),
    )
    .sort((a, b) => distance(focus, a) - distance(focus, b))
    .slice(0, type === 2 ? 2 : 8);
}
function drawAim(c) {
  if (!skillAim || !W.hero || W.dead) return;
  const { cancel, i, vector } = skillAim,
    h = W.hero;
  const radius = [W.stats.range + 86, 420, 390][i];
  const t = strikeFocus(
    h,
    W.mobs.filter((m) => canStrike(m, h, radius)),
    vector,
  );
  const angle = vector
    ? Math.atan2(vector.y, vector.x)
    : t
      ? Math.atan2(t.y - h.y, t.x - h.x)
      : h.face < 0
        ? Math.PI
        : 0;
  const tint = cancel ? "#ff5654" : "#77edff";
  c.save();
  c.translate(h.x, h.y);
  c.strokeStyle = tint;
  c.fillStyle = tint + "1a";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, radius, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  if (t && !cancel) {
    c.beginPath();
    c.ellipse(t.x - h.x, t.y - h.y, 52, 25, 0, 0, Math.PI * 2);
    c.strokeStyle = "#fff3a1";
    c.lineWidth = 6;
    c.stroke();
  }
  if (cancel) textW("鬆開取消", 0, -192, 29, "#ffaf97");
  c.rotate(angle);
  c.fillStyle = tint + "5e";
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, radius, -0.27, 0.27);
  c.closePath();
  c.fill();
  c.fillStyle = tint;
  c.beginPath();
  c.moveTo(radius, 0);
  c.lineTo(radius - 42, 17);
  c.lineTo(radius - 34, 0);
  c.lineTo(radius - 42, -17);
  c.fill();
  c.restore();
}
function beginStroke(h, now, foe, slot = -1, dir = null, skin = p.r.bRegalia, queued = false) {
  const old = blows.get(h);
  if (!queued && slot < 0 && old && old.slot >= 0 && now - old.at < 0.17) return 1;
  if (old && old.slot >= 0 && now - old.at < old.life) afterglows.set(h, old);
  const job = p.r.job,
    ranged = job !== 0 && job !== 3;
  const step =
    slot >= 0 ? 0 : old && now - old.at < 0.88 ? (old.step % (job===3?4:3)) + 1 : 1;
  const dx = foe ? foe.x - h.x : (dir?.x ?? h.face ?? (h.flip ? -1 : 1));
  const dy = foe ? foe.y - h.y : (dir?.y ?? 0);
  const face =
    Math.abs(dx) > 0.01 ? Math.sign(dx) : h.face || (h.flip ? -1 : 1);
  const angle = Math.atan2(dy, dx);
  const tint = steelArts[steelIndex()],
    glow = glorySets[skin] || glorySets[0];
  const power = slot === 2 ? 1.55 : slot >= 0 ? 1.23 : step === 3 ? 1.14 : 0.92;
  const reach =
    slot < 0 ? (ranged ? 235 : 97) : [ranged ? 260 : 160, 236, 285, 125][slot];
  const length = foe ? Math.hypot(dx, dy) : reach;
  const x = foe?.x ?? h.x + Math.cos(angle) * length,
    y = foe?.y ?? h.y + Math.sin(angle) * length;
  const move = {
    at: now,
    step,
    job,
    ranged,
    slot,
    angle,
    face,
    power,
    skin,
    reach,
    length,
    x,
    y,
    startX: h.x,
    startY: h.y,
    base: tint[1],
    edge: tint[2],
    glow: glow[2],
    rim: glow[3],
    life: slot >= 0 ? 0.52 : step === 3 ? 0.37 : 0.295,
    marks: [],
    hit: false,
    seal: steelIndex(),
    prefix: p.gear[0].mod || 0,
  };
  blows.set(h, move);
  return step;
}
// Missing still plays the swing, without delaying a hit when the foe
// enters range. A press during recovery is buffered by the input pad.
function freeSwing(h, t, k) {
  if (!striking(k)) return;
  const last = blows.get(h);
  if (last && t - last.at < Math.min(0.33, last.life)) return;
  beginStroke(h, t, null, -1, k.axis ? { x: k.axis.dx, y: k.axis.dy } : null);
  h.swing = 0.21;
  k.strikeUntil = 0;
}
function registerContact(
  h,
  m,
  now,
  crit = false,
  killed = false,
  quiet = false,
) {
  const strike=resolvingStrike?.src===h ? resolvingStrike : null;
  const a = strike?.pose || blows.get(h);
  if (!a || now<a.at || (!strike && now-a.at>.052) || !m) return;
  strikeImpact(strike,m,crit,killed,now);
  if (a.marks.length >= (p.r.ecoMode ? 3 : 10)) return;
  const angle = Math.atan2(m.y - h.y, m.x - h.x);
  bruises.set(m, {
    at: now,
    angle,
    force: (crit ? 1.4 : 1) * a.power * (glassGuard(m) ? 0.48 : 1),
  });
  a.marks.push({ at:now, frame:performance.now(), width:m.boss?146:60, x: m.x, y: m.y - (m.boss ? 73 : 34), angle, crit, killed });
  if (a.hit) return;
  a.hit = true;
  if (!quiet && !quietSession && p.sound) {
    const heavy = a.step === 3 || a.slot >= 0;
    tone(
      heavy ? 112 : 176,
      38,
      heavy ? 0.155 : 0.085,
      heavy ? 0.071 : 0.043,
      "triangle",
    );
    impact(
      heavy ? 0.115 : 0.064,
      heavy ? 0.125 : 0.071,
      [3100, 4400, 1760, 960, 2400][a.seal],
    );
  }
  if (
    p.r.touchBuzz &&
    !quiet &&
    navigator.vibrate &&
    (crit || a.step === 3 || a.slot === 2) &&
    !document.hidden
  )
    navigator.vibrate(a.step === 3 ? 22 : 13);
}
function recoilPose(c, u, t) {
  const mark = bruises.get(u);
  if (!mark || reduceMotion.matches || p.r.ecoMode) return;
  if (u.boss || u.apex) {
    if(t>=mark.at && t-mark.at<.09 && !p.r.shakeOff)
      c.translate(5*Math.sin((t-mark.at)*164),0);
    return;
  }
  const v = (t - mark.at) / 0.21;
  if (v < 0 || v > 1) return;
  const len = 23 * mark.force * Math.sin(Math.PI * Math.sqrt(v)) * (1 - v);
  c.translate(
    len * Math.cos(mark.angle),
    len * Math.sin(mark.angle) - len * 0.29,
  );
  c.rotate(Math.cos(mark.angle) * len * 0.009);
}
function contactShake(c, h, t) {
  const a = blows.get(h);
  if (!a || !a.hit || p.r.shakeOff || reduceMotion.matches || p.r.ecoMode)
    return;
  const d = t - (a.impactAt ?? a.at);
  if (d < 0 || d > 0.135) return;
  // A single directional impulse with damped return, independent of input.
  const force =
    (a.slot >= 0 ? 8 : a.step === 3 ? 5 : 2.7) *
    Math.sin(d * 85) *
    Math.exp(-d * 21);
  c.translate(Math.cos(a.angle) * force, Math.sin(a.angle + 0.5) * force);
}
function posePhase(a, t) {
  const elapsed = t - a.at;
  if (a.contact) {
    if (elapsed + 1e-8 < a.contact) {
      const f=elapsed/a.contact;
      return f<.34 ? -.16*Math.sin(f/.34*1.57) : -.16+1.16*((f-.34)/.66)**2;
    }
    if(elapsed <= a.contact + a.active) return 1;
    return Math.max(0,(a.life-elapsed)/Math.max(.001,a.life-a.contact-a.active))**2;
  }
  const v = Math.min(1, Math.max(0, elapsed / a.life));
  // Gather, accelerate, hold the contact pose, then recover.
  if (v < 0.12) return -0.16 * Math.sin((v / 0.12) * 1.57);
  if (v < 0.31) return -0.16 + 1.16 * Math.sin(((v - 0.12) / 0.19) * 1.57);
  if (v < 0.42) return 1;
  return Math.pow((1 - v) / 0.58, 2);
}
function fighterPose(c, h, t, size, walking = false) {
  const a = visibleStroke(h,t);
  if (reduceMotion.matches || p.r.ecoMode) return;
  if (a && t - a.at < a.life && t >= a.at) {
    const v = posePhase(a, t),
      f = a.face,
      lean = a.ranged ? -0.065 : 0.165;
    const reach = Math.min(32, size * 0.21) * a.power * (a.ranged ? 0.24 : 1);
    c.translate(
      v * reach * Math.cos(a.angle),
      v * reach * Math.sin(a.angle) -
        Math.abs(v) * size * (a.step === 3 ? 0.1 : 0.042),
    );
    c.rotate(f * lean * v * (a.step === 2 ? -0.67 : 1));
  } else if (walking) {
    c.translate(
      Math.sin(13 * t) * size * 0.014,
      -Math.abs(Math.sin(13 * t)) * size * 0.039,
    );
    c.rotate(
      (h.face || (h.flip ? -1 : 1)) * (0.052 + 0.024 * Math.cos(13 * t)),
    );
  }
}
function floorWake(c, h, t) {
  if (!h.walk || p.r.ecoMode || !p.r.bGleam || reduceMotion.matches) return;
  const col = colors[p.gear[3].g];
  c.save();
  c.translate(h.x, h.y);
  for (let j = 0; j < 4; j++) {
    const k = (t * 2.6 + j * 0.25) % 1;
    const v = readDrive(),
      dx = v.dx || (v.dy ? 0 : h.face),
      dy = v.dy;
    c.globalAlpha = (1 - k) * 0.56;
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(
      -dx * k * 86 + (j % 2 ? 12 : -12),
      -dy * k * 86 + 3 - 14 * k,
      7 - 4 * k,
      3,
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  c.restore();
}
// Procedural weapon paths and hit geometry. The moving blade, projectile,
// cast and victim reactions share one contact position in world coordinates.
function trailLine(c, pts, color, w) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let j = 2; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
  c.lineWidth = w;
  c.strokeStyle = color;
  c.stroke();
}
function wedge(c, x, y, angle, length, width, col) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length * 0.31, -width);
  c.lineTo(length, 0);
  c.lineTo(length * 0.28, width);
  c.closePath();
  c.fill();
  c.restore();
}
function arcCut(c, r, theta, angle, col, edge) {
  c.save();
  c.rotate(theta);
  const start = -angle;
  c.beginPath();
  c.arc(0, 0, r, start, 0);
  c.bezierCurveTo(
    r * 0.57,
    -r * 0.16,
    r * Math.cos(start) * 0.75,
    r * Math.sin(start) * 0.75,
    r * Math.cos(start),
    r * Math.sin(start),
  );
  const g = c.createRadialGradient(0, 0, r * 0.51, 0, 0, r);
  g.addColorStop(0, col + "00");
  g.addColorStop(0.84, col + "bd");
  g.addColorStop(1, edge);
  c.fillStyle = g;
  c.fill();
  c.beginPath();
  c.arc(0, 0, r, start, 0);
  c.strokeStyle = "#fffde5";
  c.lineWidth = 3.5;
  c.stroke();
  c.restore();
}
function castMantle(c, a, v) {
  const k = Math.min(1, v * 3.6),
    col = a.glow,
    edge = a.rim;
  c.save();
  c.globalAlpha *= Math.sin(Math.PI * Math.sqrt(v)) * 0.91;
  if (a.skin === 1) {
    // Curved, staggered pinions open in two fans.
    for (let side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let n = 0; n < 6; n++) {
        const x = (138 + n * 9) * k,
          y = (-160 + n * 33) * k + Math.sin(v * 6 + n * 0.5) * 18;
        const g = c.createLinearGradient(0, 0, x, y);
        g.addColorStop(0, col + "00");
        g.addColorStop(0.56, col);
        g.addColorStop(1, edge);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(5, 12);
        c.quadraticCurveTo(x * 0.46, y * 0.76 - 40, x, y);
        c.quadraticCurveTo(x * 0.84, y + 30, 5, 12);
        c.fill();
        c.strokeStyle = edge;
        c.lineWidth = 1.25;
        c.stroke();
      }
      c.restore();
    }
  } else if (a.skin === 2) {
    for (let i = 0; i < 10; i++) {
      const x = Math.cos(i * 0.628 + v * 0.32) * 149 * k,
        y = Math.sin(i * 0.628 + v * 0.32) * 64 * k + 25;
      const angle = -Math.PI / 2 + x * 0.006;
      const size = (i % 2 ? 103 : 69) * k;
      wedge(c, x, y, angle, size, 16, col);
      wedge(c, x - 3, y, angle, size, 7, edge);
    }
  } else if (a.skin === 3) {
    for (let j = 0; j < 5; j++) {
      const theta = j * 1.257 + v * 3;
      c.save();
      c.rotate(theta);
      const pts = [
        14,
        0,
        56 * k,
        14,
        64 * k,
        -12,
        125 * k,
        7,
        116 * k,
        -17,
        191 * k,
        0,
      ];
      trailLine(c, pts, col, 11);
      trailLine(c, pts, edge, 3);
      c.restore();
    }
  }
  c.restore();
}
function weaponMotion(c, a, v, t) {
  const col = a.base,
    edge = a.edge,
    burst = a.slot === 2,
    skill = a.slot >= 0;
  const k = a.contact ? Math.min(1,(t-a.at)/a.contact) : Math.min(1, v / 0.36),
    reach = burst ? 195 : skill ? 154 : 112;
  c.save();
  c.rotate(a.angle);
  if (a.step === 2) c.scale(1, -1);
  const theta = -1.75 + k * 2.01 + Math.max(0,v-(a.contact/a.life||.36))*1.2;
  if (!a.ranged) {
    const size = a.job === 3 ? 75 : 104;
    const arm = posePhase(a, t);
    // Hilt pivots on the elbow, then sweeps through the target.
    if (a.slot === 1) {
      const len = Math.max(96, Math.hypot(a.startX - a.x, a.startY - a.y));
      for (let j = -1; j <= 1; j++)
        wedge(c, -len, 15 * j, j * 0.067, len + 98, 8, col);
    }
    c.scale(1, 0.73);
    if (v > 0.095) {
      arcCut(c, reach, theta, 2.4 * k, col, edge);
      if (a.step === 3 || skill || a.job === 3)
        arcCut(c, reach * 0.86, theta - 0.28, 1.8 * k, edge, "#ffffff");
      if (a.slot === 0 || a.job === 3)
        arcCut(c, reach * 0.84, theta + Math.PI, 2.6 * k, col, edge);
    }
    c.rotate(theta - 0.26);
    const grip = 14 + 21 * arm;
    trailLine(c, [0, 8, grip - 8, 15, grip, 0], "#69391c", 8);
    trailLine(c, [grip - 15, 0, grip + 10, 0], "#ffcf7c", 5);
    trailLine(c, [grip + 5, -10, grip + 5, 10], "#ffda83", 4);
    wedge(c, grip + 7, 0, 0, size, 11, col);
    wedge(c, grip + 7, 0, 0, size, 5, "#ffffe5");
  } else {
    const d = Math.min(a.length, 414),
      flight = a.contact ? k : Math.min(1, v / 0.39);
    if (a.job === 1) {
      c.beginPath();
      c.arc(0, 0, 52, -1.23, 1.23);
      c.lineWidth = 5;
      c.strokeStyle = edge;
      c.stroke();
      trailLine(c, [17, -49, flight * 32 - 17, 0, 17, 49], "#fffad4", 2);
      for (let i = skill ? -2 : 0; i <= (skill ? 2 : 0); i++) {
        c.save();
        c.rotate(i * 0.133);
        const x = flight * d;
        wedge(c, x - 72, 0, 0, 88, 5, edge);
        wedge(c, x, 0, 0, 28, 7, "#ffffff");
        c.restore();
      }
    } else if (a.job === 2) {
      for (let j = 0; j < (skill ? 5 : 1); j++) {
        const t = j * 1.257,
          x = d * flight + Math.sin(t) * 39,
          y = Math.sin(t + 0.6) * 55 * (1 - flight * 0.5);
        wedge(c, x, y, Math.PI, 97, 17, col);
        const g = c.createRadialGradient(x, y, 0, x, y, 30);
        g.addColorStop(0, "#ffffff");
        g.addColorStop(0.4, edge);
        g.addColorStop(1, col + "00");
        c.fillStyle = g;
        c.fillRect(x - 31, y - 31, 62, 62);
      }
    } else if (a.job === 4) {
      for (let n = -1; n <= 1; n++) {
        c.save();
        c.translate(d * flight, Math.sin(v * 9 + n) * 22 + n * 16);
        arcCut(c, 46, 0.7, 1.54, col, edge);
        c.restore();
      }
    } else {
      for (let j = 0; j < (skill ? 5 : 2); j++) {
        const x = d * flight + Math.sin(j * 1.257) * 48,
          y = Math.cos(j * 1.257) * 40;
        c.save();
        c.translate(x, y);
        c.rotate(-a.angle + v - 0.5);
        c.fillStyle = "#ffedab";
        c.fillRect(-9, -20, 18, 40);
        trailLine(c, [-6, -13, 4, -13, -4, -4, 6, 0, -1, 12], "#c33117", 3);
        c.restore();
      }
    }
  }
  c.restore();
}
function landingArt(c, a, mark, v, now) {
  const age=now-mark.at;
  if(age<0||age>.24||p.r.ecoMode||reduceMotion.matches)return;
  v=age/.24;
  const { base, edge } = a,
    scale = Math.min(mark.width*1.4/102,a.power * (mark.crit ? 1.27 : 1)),
    k = Math.sqrt(v);
  c.save();
  c.translate(mark.x, mark.y);
  c.scale(scale, scale);
  c.save();
  c.globalAlpha*=Math.max(0,1-Math.max(age/.075,(performance.now()-mark.frame)/75));
  const flash = c.createRadialGradient(0, 0, 0, 0, 0, 51);
  flash.addColorStop(0, "#fffffa");
  flash.addColorStop(0.25, edge);
  flash.addColorStop(1, base + "00");
  c.fillStyle = flash;
  c.fillRect(-51, -51, 102, 102);
  c.restore();
  const n = p.r.ecoMode ? 4 : 8 + (a.prefix % 4);
  for (let j = 0; j < n; j++) {
    const angle = mark.angle + j * 2.399 + a.step * 0.6;
    const dist = k * (23 + ((j * 31) % 59));
    const x = Math.cos(angle) * dist,
      y = Math.sin(angle) * dist + v * v * 39 - v * 16;
    wedge(
      c,
      x,
      y,
      angle,
      5 + (1 - v) * (j % 3 ? 25 : 53),
      j % 3 ? 2.7 : 4.5,
      j % 2 ? edge : "#fffef8",
    );
  }
  if (mark.crit)
    for (let j = 0; j < 4; j++)
      wedge(c, 0, 0, 0.35 + j * 1.57, 107 * k, 6, colors[p.gear[5].g]);
  if (a.slot >= 0 || a.step === 3 || mark.crit) {
    if (a.seal === 1) {
      for (let j = -2; j < 3; j++)
        wedge(
          c,
          j * 12,
          36,
          -1.57 + j * 0.22,
          (j ? 75 : 116) * k,
          10,
          j % 2 ? base : edge,
        );
    } else if (a.seal === 2) {
      const x = Math.cos(Math.floor(v * 10)) * 13,
        pts = [0, 5, -13 + x, -48, 12, -86, -10 - x, -145, 35, -195];
      trailLine(c, pts, base, 10);
      trailLine(c, pts, "#f5faff", 3);
    } else if (a.seal === 3) {
      for (let j = -3; j <= 3; j++)
        wedge(
          c,
          j * 11,
          33,
          -1.6 + j * 0.11,
          (118 - Math.abs(j) * 12) * k,
          14,
          j % 2 ? base : edge,
        );
    } else if (a.seal === 4) {
      for (let j = 0; j < 8; j++)
        wedge(c, 0, 0, k + j * 0.785, 65 * k, 10, j % 2 ? base : edge);
    } else {
      wedge(c, -61, 42, -0.62, 149, 7, edge);
      wedge(c, -54, -52, 0.74, 149, 5, "#ffffff");
    }
  }
  c.restore();
}
// Draw the different schools around the point of impact. Weapon colour
// travels with each projectile and stays fixed if the player changes gear.
function skillSignature(c, a, v) {
  if (a.slot !== 1 && a.slot !== 2) return;
  const { base, edge, job } = a,
    angle = Math.PI * 2,
    k = Math.min(1, v * 3.2);
  c.save();
  c.translate(a.x, a.y - 22);
  c.lineJoin = "round";
  c.lineCap = "round";
  if (a.slot === 1) {
    if (a.ranged) {
      const frost = job === 1 || job === 2;
      c.save();
      c.scale(1, 0.61);
      c.rotate(v * 0.64);
      const ice = frost ? "#b1efff" : edge;
      for (let n = 0; n < 6; n++) {
        c.rotate(angle / 6);
        const d = 105 * k;
        trailLine(c, [d * 0.5, d * 0.866, d, 0, 0, 0], ice, 3);
        if (job === 1) trailLine(c, [d * 0.3, d * 0.52, d * 0.6, 0], base, 4);
        if (job === 2) wedge(c, d * 0.4, 0, 0, d * 0.72, 12, ice);
        if (!frost) wedge(c, d, 0, 1.9, 66, 9, base);
      }
      c.restore();
      if (!frost)
        for (let i = -1; i < 2; i++)
          wedge(c, i * 38, 16, -1.57, 156 * k, 9, edge);
    } else if (job === 3) {
      wedge(c, -129, 89, -0.62, 315 * k, 10, "#f35465");
      wedge(c, -129, -89, 0.62, 315 * k, 8, edge);
    }
  } else if (job === 0) {
    c.save();
    c.scale(1, 0.57);
    for (let j = 0; j < 3; j++)
      arcCut(c, 172 * k, v * 6 + j * 2.095, 1.9, base, "#fff272");
    c.restore();
    for (let i = 0; i < 10; i++) {
      const x = Math.cos(i * 2.4) * 104 * k,
        y = Math.sin(i * 2.4) * 52 * k;
      wedge(
        c,
        x,
        y,
        -1.57 + x * 0.004,
        (65 + 31 * Math.sin(i * 2)) * k,
        13,
        i % 2 ? edge : "#ff7925",
      );
    }
  } else if (job === 1 || job === 2) {
    const arrows = job === 1;
    for (let j = 0; j < (arrows ? 13 : 6); j++) {
      const f = Math.min(
        1,
        Math.max(0, (v - j * (arrows ? 0.026 : 0.064)) / 0.49),
      );
      if (f === 0) continue;
      const x = Math.sin(j * 2.4) * 116 - (1 - f) * 118,
        y = Math.cos(j * 2.4) * 54 - (1 - f) * 250;
      if (arrows) {
        trailLine(c, [x - 30, y - 66, x, y], edge, 3);
        wedge(c, x - 6, y - 12, 1.14, 22, 5, base);
      } else {
        wedge(c, x, y, -2.02, 161, 27, "#fa5214");
        wedge(c, x, y, -2.02, 117, 14, edge);
        c.fillStyle = "#fffbd3";
        c.beginPath();
        c.arc(x, y, 14, 0, angle);
        c.fill();
      }
    }
  } else if (job === 3) {
    for (let n = 0; n < 5; n++)
      arcCut(c, (153 - 15 * n) * k, n * 2.513 - v * 7, 2, "#d31d47", edge);
  } else if (job === 4) {
    for (let n = 0; n < 3; n++) {
      c.save();
      c.rotate(n * 2.095 + v * 0.3);
      c.translate(-127 * (1 - k), -63);
      for (let j = 0; j < 3; j++)
        arcCut(c, 137 - 15 * j, 1.72 * k, 1.5, base, edge);
      c.restore();
    }
  } else {
    for (let n = -1; n <= 1; n++) {
      const x = n * 75,
        y = -250 * (1 - k);
      const arc = [
        x + 24,
        -282,
        x - 11,
        -151,
        x + 27,
        -168,
        x - 29,
        -74,
        x + 15,
        -91,
        x,
        y,
      ];
      trailLine(c, arc, base, 14);
      trailLine(c, arc, "#fffae4", 4);
    }
  }
  c.restore();
}
function guardFlare(c, h, t, size) {
  const v = (t - h.guardFlash) / 0.28;
  if (!(v >= 0 && v < 1) || p.r.ecoMode || !p.r.bGleam || reduceMotion.matches)
    return;
  c.save();
  c.translate(h.x, h.y - 55 * size);
  c.scale(size, size);
  c.globalAlpha = (1 - v) * 0.85;
  const s = 70 + v * 22;
  for (const i of [0, Math.PI]) {
    c.beginPath();
    c.arc(0, 0, s, i - 0.96, i + 0.96);
    c.strokeStyle = colors[p.gear[1].g];
    c.lineWidth = 6;
    c.stroke();
    wedge(c, Math.cos(i) * (s - 12), 0, i, 24, 10, colors[p.gear[2].g]);
  }
  c.restore();
}
function drawStroke(c, h, t, size = 1) {
  guardFlare(c, h, t, size);
  const last = afterglows.get(h);
  if (last) {
    const v = (t - last.at) / last.life;
    if (v >= 1 || v < 0) afterglows.delete(h);
    else if (!p.r.ecoMode && p.r.bGleam && !reduceMotion.matches) {
      c.save();
      c.globalAlpha = (1 - v) * 0.72;
      skillSignature(c, last, v);
      for (const mark of last.marks.slice(0, 3)) landingArt(c, last, mark, v, t);
      c.restore();
    }
  }
  const a = visibleStroke(h,t);
  if (!a || t < a.at) return;
  const v = (t - a.at) / a.life;
  if (v >= 1) return;
  const lite = p.r.ecoMode || reduceMotion.matches || !p.r.bGleam;
  const opacity = Math.min(1, (1 - v) * 1.9);
  c.save();
  c.globalAlpha = opacity;
  c.translate(h.x, h.y - 42 * size);
  c.scale(size, size);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (!lite) {
    c.shadowColor = a.base;
    c.shadowBlur = 7;
    if (a.slot >= 0 || a.step === 3) castMantle(c, a, v);
  }
  if (a.slot === 3) {
    for (let j = 0; j < 8; j++)
      wedge(
        c,
        Math.cos(j * 0.785) * 76,
        42,
        -1.57,
        125 * v,
        7,
        j % 2 ? "#7dffc3" : colors[p.gear[4].g],
      );
  } else weaponMotion(c, a, v, t);
  c.restore();
  if (a.slot === 3 || v < 0.11) return;
  c.save();
  c.globalAlpha = opacity * (lite ? 0.64 : 1);
  if (!lite) skillSignature(c, a, v);
  for (const mark of a.marks.slice(0, lite ? 2 : 8))
    landingArt(c, a, mark, v, t);
  c.restore();
}
