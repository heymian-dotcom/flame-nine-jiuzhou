"use strict";
// All distances are in field coordinates. A shape is traced once and used
// both by isPointInPath for a hit and by fill/stroke for the preview.
const kitProbe = document.createElement("canvas").getContext("2d");
function kitMove(shape, length, width, power, extra = {}) {
  return Object.freeze({
    shape,
    length,
    width,
    power,
    arc: 0,
    inner: 0,
    count: 1,
    gap: 0,
    delay: null,
    control: "",
    travel: 0,
    mobile: true,
    cd: 0,
    targets: Infinity,
    ground: false,
    ...extra,
  });
}
const jobKits = (() => {
  const cone = (range, arc, n, o) =>
    kitMove("cone", range, 0, n, { arc, ...o });
  const line = (range, width, n, o) => kitMove("line", range, width, n, o);
  const disc = (range, r, n, o) =>
    kitMove("circle", range, r, n, { ground: range > 0, ...o });
  const dash = (length, width, n, o) =>
    kitMove("dash", length, width, n, { travel: length, ...o });
  const aid = (cd = 16) => disc(0, 120, 0, { heal: 0.48, cd });
  const trio = (move, power) => [
    move,
    { ...move, power: move.power * 0.94 },
    { ...move, power },
  ];
  return [
    {
      color: "#ffc25c",
      icon: "怒",
      passive: "受傷儲怒，滿怒下一記重斬加倍。",
      basic: [cone(119, 120, 1.05), cone(127, 120, 1.05), disc(0, 165, 1.58)],
      skills: [
        kitMove("ring", 0, 169, 0.34, { cd: 5, count: 8, gap: 0.2, inner: 0 }),
        dash(320, 106, 2.5, { cd: 7, control: "push" }),
        disc(380, 145, 4.35, { cd: 14, control: "launch", mobile: false }),
        aid(),
      ],
      tips: [
        "移動中旋斬 1.6 秒",
        "向前衝 320 步推開敵人",
        "指定落點，砸地擊飛",
        "回復氣血",
      ],
    },
    {
      color: "#85edff",
      icon: "弦",
      passive: "相距 260 步或以上增傷 25%，可以邊走邊射。",
      basic: trio(line(324, 45, 0.78, { targets: 1 }), 0.98),
      skills: [
        line(540, 64, 1.28, { cd: 3.5, charge: 0.8 }),
        disc(394, 113, 1.82, { cd: 7, control: "root" }),
        disc(425, 165, 0.48, { cd: 14, count: 10, gap: 0.2 }),
        aid(),
      ],
      tips: [
        "按住最多 0.8 秒，直線貫穿",
        "喺落點張網定身",
        "指定區域箭雨 2 秒",
        "回復氣血",
      ],
    },
    {
      color: "#ff693e",
      icon: "焰",
      passive: "普攻疊灼燒，最多五層。",
      basic: trio(disc(262, 56, 0.94), 1.31),
      skills: [
        disc(322, 135, 1.98, { cd: 4 }),
        cone(321, 70, 2.26, { cd: 7, control: "freeze" }),
        disc(405, 156, 0.62, {
          delay: 0.7,
          cd: 14,
          count: 8,
          gap: 0.5,
          mobile: false,
        }),
        aid(),
      ],
      tips: [
        "引爆灼燒，每層加傷",
        "前方 70°，灼燒三層就凍結",
        "0.7 秒後降火，持續燒 4 秒",
        "回復氣血",
      ],
    },
    {
      color: "#ea82ff",
      icon: "影",
      passive: "背刺提高暴擊，擊殺吸血。",
      basic: [
        cone(119, 84, 0.88, { targets: 1 }),
        cone(120, 85, 0.9, { targets: 1 }),
        line(125, 72, 0.88, { targets: 1 }),
        cone(139, 94, 1.51, { targets: 1 }),
      ],
      skills: [
        dash(189, 79, 1.72, { cd: 5, charges: 2 }),
        dash(324, 75, 2.35, { cd: 7, control: "blink", targets: 1 }),
        cone(185, 98, 3.38, { cd: 11 }),
        aid(),
      ],
      tips: [
        "兩段充能，突進時無敵 0.2 秒",
        "閃到目標背後，擊殺重置",
        "敵人剩三成氣血時斬殺",
        "回復氣血",
      ],
    },
    {
      color: "#8fffe6",
      icon: "靈",
      passive: "靈狐追打你標記嘅敵人。",
      basic: trio(line(240, 58, 0.51, { targets: 1 }), 0.75),
      skills: [
        disc(342, 90, 1.28, { cd: 4, control: "mark" }),
        line(408, 84, 1.48, { cd: 7, control: "pull" }),
        line(493, 154, 0.91, { cd: 13, count: 3, gap: 0.35 }),
        aid(),
      ],
      tips: [
        "標記八秒，靈獸集火",
        "直線拉怪到身前",
        "三波靈獸直線衝鋒",
        "回復氣血",
      ],
    },
    {
      color: "#aaf58a",
      icon: "符",
      passive: "過量治療轉成護盾，最多半條血。",
      basic: trio(line(247, 52, 1.02, { targets: 1 }), 1.32),
      skills: [
        disc(284, 153, 0.46, { cd: 5, count: 5, gap: 0.6, heal: 0.08 }),
        cone(300, 101, 2.18, { cd: 7, control: "root" }),
        kitMove("channel", 408, 113, 0.78, {
          cd: 12,
          count: 6,
          gap: 0.3,
          mobile: false,
        }),
        aid(13),
      ],
      tips: [
        "落符治療陣，每輪回復 8% 氣血",
        "扇形定身",
        "引導落雷，推搖桿轉向",
        "回復氣血，溢出化盾",
      ],
    },
  ];
})();
function kitShape(spec, origin, dir, reach = 1) {
  const angle = Math.atan2(dir.y, dir.x);
  const path = new Path2D(),
    r = spec.width,
    L = spec.length;
  const loc = { x: origin.x, y: origin.y };
  if (spec.ground) {
    loc.x += Math.cos(angle) * L * clamp(reach, 0, 1);
    loc.y += Math.sin(angle) * L * clamp(reach, 0, 1);
  }
  const { x, y } = loc;
  if (spec.shape === "circle" || spec.shape === "ring") {
    path.arc(x, y, r, 0, 2 * Math.PI);
    if (spec.inner) {
      path.moveTo(x + spec.inner, y);
      path.arc(x, y, spec.inner, 0, 2 * Math.PI, true);
    }
  } else if (spec.shape === "cone") {
    const a = (spec.arc * Math.PI) / 360;
    path.moveTo(x, y);
    path.arc(x, y, L, angle - a, angle + a);
    path.closePath();
  } else {
    const dx = Math.cos(angle),
      dy = Math.sin(angle),
      w = r / 2;
    path.moveTo(x - w * dy, y + w * dx);
    path.lineTo(x + L * dx - w * dy, y + L * dy + w * dx);
    path.lineTo(x + L * dx + w * dy, y + L * dy - w * dx);
    path.lineTo(x + w * dy, y - w * dx);
    path.closePath();
  }
  return {
    path,
    x,
    y,
    angle,
    contains: (q) => kitProbe.isPointInPath(path, q.x, q.y),
  };
}
function kitAim(h, spec, aim, foe) {
  const drive = spec.travel && !aim ? readDrive() : null;
  const vector =
    aim && (aim.x || aim.y)
      ? aim
      : drive && (drive.dx || drive.dy)
        ? { x: drive.dx, y: drive.dy }
        : foe
          ? { x: foe.x - h.x, y: foe.y - h.y }
          : { x: h.face || 1, y: 0 };
  const d = Math.hypot(vector.x, vector.y) || 1;
  const reach =
    aim?.power ??
    (foe && spec.ground && !(aim?.x || aim?.y)
      ? Math.min(1, d / Math.max(1, spec.length))
      : 1);
  return { x: vector.x / d, y: vector.y / d, reach };
}
function kitFocus(spec, aim) {
  const h = W.hero;
  const range = spec.length || spec.width;
  return strikeFocus(
    h,
    W.mobs.filter((m) => canStrike(m, h, range)),
    aim?.x || aim?.y ? aim : null,
  );
}
function kitArea(s) {
  const def = s.spec;
  const source = def.ground || def.travel ? s.start : s.src;
  if (def.shape === "channel" && s.wave > 0) {
    const { dx, dy } = readDrive();
    if (dx || dy) s.dir = { x: dx, y: dy };
  }
  return kitShape(def, source, s.dir, s.reach);
}
function kitHeal(n) {
  const h = W.hero,
    max = W.stats.hp,
    excess = Math.max(0, h.hp + n - max);
  h.hp = Math.min(max, h.hp + n);
  if (p.r.job === 5 && excess)
    h.ward = Math.min(max * 0.5, (h.ward || 0) + excess);
}
function kitStep(dt) {
  const h = W.hero;
  W.kitEffects = W.kitEffects.filter((e) => e.end > W.time);
  if (h.refill <= W.time) {
    h.charges = Math.min(2, (h.charges || 0) + 1);
    h.refill =
      h.charges < 2 ? W.time + jobKits[3].skills[0].cd * W.stats.cd : Infinity;
    if (p.r.job === 3) W.cool[0] = 0;
  }
  for (const m of W.mobs) if (m.burn && W.time >= m.burnUntil) m.burn = 0;
}
function kitIncoming(damage) {
  const h = W.hero;
  if (h.immune > W.time) return 0;
  if (p.r.job === 0 && damage > 0)
    h.anger = Math.min(
      100,
      (h.anger || 0) + Math.max(6, Math.ceil((250 * damage) / W.stats.hp)),
    );
  if (h.ward > 0) {
    const cost = Math.min(damage, h.ward);
    h.ward -= cost;
    damage -= cost;
  }
  return damage;
}
function kitTravel(s) {
  const { src: h, job, spec, foe, dir } = s;
  let steps = spec.travel;
  if (spec.control === "blink" && foe && kitArea(s).contains(foe))
    steps = Math.min(steps, distance(h, foe) + 20);
  if (job === 3 && s.slot === 0) h.immune = W.time + 0.2;
  const from = { x: h.x, y: h.y };
  for (let d = 0; d < steps;) {
    d = Math.min(steps, d + 16);
    const q = {
      x: clamp(from.x + d * dir.x, 180, 2115),
      y: clamp(from.y + d * dir.y, 280, 1080),
    };
    if (W.lab && !labSight(W.lab, from, q)) break;
    Object.assign(h, q);
  }
  if (job === 3 && spec.control === "blink" && foe)
    h.face = foe.x > h.x ? 1 : -1;
  W.to = null;
}
function kitAttack(t, held) {
  const h = W.hero,
    job = p.r.job;
  const s = queueStrike({
    src: h,
    foe: t,
    manual: held,
    held,
    resolve: kitResolve,
  });
  const spec = jobKits[job].basic[s.step - 1];
  Object.assign(s, {
    spec,
    shape: spec.shape,
    start: { x: h.x, y: h.y },
    reach: Math.min(1, distance(h, t) / (spec.length || 1)),
    wave: 0,
  });
  if (job === 0 && s.heavy && h.anger >= 100) {
    s.mult = 2;
    h.anger = 0;
    pop(h, "怒斬", "#ff9c41");
  }
}
function kitCast(i, automatic, aim) {
  const h = W.hero,
    job = p.r.job,
    kit = jobKits[job],
    spec = kit.skills[i];
  if (!spec || W.cool[i] > 0 || W.citadel || menu || W.dead || W.clear) return;
  const a = (W.stats = worldStats());
  const foe = kitFocus(spec, aim);
  if (automatic && (i === 3 ? h.hp >= a.hp : !foe)) return;
  const dir = kitAim(h, spec, aim, foe);
  const start = { x: h.x, y: h.y };
  const action = queueStrike({
    src: h,
    slot: i,
    job,
    foe,
    aim: dir,
    dir,
    spec,
    start,
    wave: 0,
    shape: spec.shape,
    manual: !automatic,
    held: !!striking(),
    reach: dir.reach,
    resolve: kitResolve,
    mult: 1 + (spec.charge ? clamp(aim?.charge || 0, 0, 1) * 1.3 : 0),
    ...(spec.delay != null ? { contact: spec.delay } : {}),
  });
  action.pose.angle = Math.atan2(dir.y, dir.x);
  action.pose.face = Math.abs(dir.x) > 0.01 ? Math.sign(dir.x) : h.face;
  h.face = action.pose.face;
  h.swing = 0.25;
  if (foe && !automatic) W.enemy = foe;
  W.cool[i] = spec.cd * a.cd;
  if (spec.charges) {
    h.charges = Math.max(0, (h.charges ?? 2) - 1);
    if (!(h.refill > W.time && h.refill < Infinity))
      h.refill = W.time + W.cool[i];
    W.cool[i] = h.charges ? 0 : h.refill - W.time;
  }
  if (!spec.mobile)
    h.castingUntil = W.time + action.contact + spec.gap * (spec.count - 1);
  const steering =
    keys.axis?.speed ||
    keys.ArrowLeft ||
    keys.ArrowRight ||
    keys.ArrowUp ||
    keys.ArrowDown;
  const danger =
    W.hall?.warning ||
    W.hall?.phase ||
    W.out?.walk ||
    W.out?.cage ||
    W.out?.hazards?.length ||
    W.dangers ||
    W.trial?.act;
  if (spec.travel && !W.jump && (!automatic || (!danger && !steering)))
    kitTravel(action);
  if (spec.delay > 0) kitShow(action, kitArea(action), spec.delay, true);
  pop(h, hotbarNames(job)[i], "#ffdc80", 23);
  tone(280 + job * 41, 52, 0.18, 0.1, "triangle");
}
function kitControl(s, m) {
  const { spec, src: h } = s;
  if (spec.control === "mark") {
    h.marked = m;
    h.markUntil = W.time + 8;
  }
  if (m.boss || m.apex || m.structure || m.wagon) return;
  const scale = m.elite ? 0.4 : 1;
  switch (spec.control) {
    case "root":
      m.rootUntil = W.time + 2.5 * scale;
      break;
    case "freeze":
      if (m.burn >= 3) m.frozenUntil = W.time + 2 * scale;
      break;
    case "pull": {
      const d = distance(h, m) || 1,
        n = Math.max(0, d - 58) * scale;
      m.kx = ((h.x - m.x) * n) / d;
      m.ky = ((h.y - m.y) * n) / d;
      break;
    }
    case "push":
      m.kx = s.dir.x * 132 * scale;
      m.ky = s.dir.y * 132 * scale;
      break;
    case "launch":
      m.liftUntil = W.time + 0.43;
      m.stun = Math.max(m.stun || 0, 0.43);
      break;
  }
}
function kitResolve(s) {
  const { spec, src: h, job, slot, foe } = s;
  if (W.hero !== h || p.r.job !== job || !spec) return;
  const area = kitArea(s),
    a = W.stats;
  const list = W.mobs.filter(
    (m) => m.alive && area.contains(m) && canStrike(m, h, Infinity),
  );
  list.sort((u, v) =>
    u === foe ? -1 : v === foe ? 1 : distance(h, u) - distance(h, v),
  );
  const targets = list.slice(0, spec.targets);
  const rune = steelIndex(),
    leader = targets[0];
  const extras =
    slot >= 0 && leader
      ? extraTargets(leader, rune, targets).filter((m) => area.contains(m))
      : [];
  const wave = s.wave;
  if (slot < 0 && s.heavy && s.held) pop(h, "重擊", "#ffdb75", 23);
  kitShow(s, area, Math.max(0.21, spec.gap));
  if (spec.heal && area.contains(h)) {
    kitHeal(a.hp * spec.heal * skillScale(slot));
    if (slot === 3 && job === 5) W.shield = 5;
  }
  for (const m of targets) {
    if (!spec.power || !m.alive) continue;
    let power = spec.power * s.mult * (job === 3 ? 0.85 : 1);
    if (slot >= 0) power *= skillDamage(slot, m, job);
    if (slot >= 0 && m === leader && !wave)
      power *= rune === 0 ? 1.25 : rune === 1 && glassGuard(m) ? 1.15 : 1;
    if (job === 1 && distance(h, m) >= 260) power *= 1.25;
    if (job === 2 && slot === 0) power += 0.32 * (m.burn || 0);
    if (job === 3 && slot === 2 && m.hp < m.max * 0.3)
      power *=
        m.boss || m.apex ? 2.5 : Math.max(2.5, (m.hp * 2) / (power * a.atk));
    const hp = m.hp;
    deal(m, a.atk * power);
    if (W.hero !== h || W.clear || menu) return;
    if (hp === m.hp) continue;
    if (job === 2) {
      if (slot < 0) {
        m.burn = Math.min(5, (m.burn || 0) + 1);
        m.burnUntil = W.time + 7;
      }
      if (slot === 0) m.burn = 0;
    }
    if (job === 3 && slot === 1 && !m.alive) W.cool[1] = 0;
    if (m.alive && (spec.control !== "mark" || m === leader)) kitControl(s, m);
  }
  if (slot >= 0 && !wave) {
    if (s.hits.length) {
      if (rune === 1 && leader?.alive && !glassGuard(leader))
        leader.stun = Math.max(leader.stun || 0, 1.2);
      if (rune === 4) kitHeal(a.hp * 0.04);
      for (const extra of extras)
        if (extra.alive) {
          if (rune === 2) fxW("bolt", extra.x, extra.y, { c: "#d6b3ff" }, 0.3);
          deal(extra, a.atk * (rune === 2 ? 0.92 : 0.64), false);
          if (W.hero !== h || W.clear || menu) return;
        }
      if (rune === 3)
        fxW("halo", leader.x, leader.y, { r: 108, c: "#ff7623" }, 0.31);
    }
    s.area = area;
    afterSkill(slot, W);
  }
  if (wave + 1 < spec.count && W.hero === h && !W.clear && !menu)
    W.strikes.push({
      ...s,
      at: s.at + spec.gap,
      done: false,
      wave: wave + 1,
      hits: [],
      manual: false,
      kb: 0,
      pose: { ...s.pose, marks: [], hit: false },
    });
}
function kitShow(s, area, duration, warning = false) {
  const v = W.kitEffects;
  v.push({
    area,
    spec: s.spec,
    job: s.job,
    slot: s.slot,
    step: s.step,
    begin: W.time,
    end: W.time + duration,
    warning,
  });
  if (v.length > 24) v.shift();
}
function kitPaint(ctx) {
  const lite = p.r.ecoMode || reduceMotion.matches;
  for (const fx of W.kitEffects || []) {
    const { area: q, spec, job, warning, slot } = fx;
    const t = lite
      ? 0.4
      : clamp((W.time - fx.begin) / (fx.end - fx.begin), 0, 1);
    const color = jobKits[job].color;
    ctx.save();
    ctx.globalAlpha = warning ? 0.7 : (1 - t) * 0.9;
    ctx.strokeStyle = warning ? "#ffd695" : color;
    ctx.lineWidth = warning ? 3 : 2.5;
    ctx.fillStyle = color + (warning ? "30" : "28");
    ctx.fill(q.path);
    if (slot >= 0 || job === 0) ctx.stroke(q.path);
    ctx.clip(q.path);
    ctx.translate(q.x, q.y);
    ctx.rotate(q.angle);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    if (warning || lite) {
      ctx.restore();
      continue;
    }
    switch (job) {
      case 0:
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, 60 + i * 41, t * 4 + i, t * 4 + i + 2.3);
          ctx.stroke();
        }
        break;
      case 1:
        if (spec.ground) {
          for (let k = -2; k <= 2; k++)
            for (let n = -1; n <= 1; n++)
              wedge(
                ctx,
                k * 53 - 40 + 70 * t,
                n * 71 - 50 + 85 * t,
                0.88,
                49,
                6,
                "#ceffff",
              );
        } else
          for (let n = -1; n <= 1; n++)
            wedge(ctx, t * spec.length - 164, n * 14, 0, 167, 4, "#c3ffff");
        break;
      case 2:
        for (let i = 0; i < 12; i++) {
          const angle = i * 2.4;
          const x = Math.cos(angle) * (i * 10 + 6),
            y = Math.sin(angle) * (i * 10 + 6);
          wedge(
            ctx,
            x,
            y,
            -1.4 + Math.sin(i) * 0.32,
            44 + Math.sin(t * 5 + i) * 24,
            15,
            i % 2 ? "#ff5614" : "#ffd349",
          );
        }
        break;
      case 3:
        for (let j = 0; j < 3; j++)
          wedge(
            ctx,
            t * 180 - 40 + j * 30,
            j * 20 - 20,
            -0.26,
            160,
            9,
            "#f3a3ff",
          );
        break;
      case 4:
        if (slot === 2)
          for (let n = -1; n <= 1; n++)
            tile("party", 4, t * spec.length, n * 47 + 28, 73, true);
        else
          for (let n = -1; n <= 1; n++) {
            ctx.beginPath();
            ctx.moveTo(0, n * 15);
            ctx.quadraticCurveTo(80, 55 * Math.sin(6 * t + n), 400, n * 14);
            ctx.stroke();
          }
        break;
      case 5:
        if (spec.ground || slot === 3) {
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4 + t,
              x = Math.cos(a) * 88,
              y = Math.sin(a) * 88;
            ctx.fillRect(x - 12, y - 3, 24, 6);
            ctx.fillRect(x - 3, y - 12, 6, 24);
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (let i = 0; i < 16; i++)
            ctx.lineTo(
              (i + 1) * 27,
              (i % 2 ? 1 : -1) * (18 + 13 * Math.cos(i + 9 * t)),
            );
          ctx.stroke();
        }
    }
    ctx.restore();
  }
}
function previewKit(ctx) {
  if (!skillAim || !W.hero || W.dead) return;
  const { i, cancel, vector } = skillAim,
    h = W.hero,
    spec = jobKits[p.r.job].skills[i];
  const foe = kitFocus(spec, vector),
    dir = kitAim(h, spec, vector, foe),
    area = kitShape(spec, h, dir, dir.reach);
  const col = cancel ? "#ff6357" : jobKits[p.r.job].color;
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col + "3a";
  ctx.lineWidth = 3;
  ctx.fill(area.path);
  ctx.stroke(area.path);
  if (!cancel)
    for (const m of W.mobs)
      if (canStrike(m, h, Infinity) && area.contains(m)) {
        ctx.beginPath();
        ctx.ellipse(m.x, m.y, 39, 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
  if (spec.charge) {
    const fraction = clamp(
      (performance.now() - skillAim.start) / (1000 * spec.charge),
      0,
      1,
    );
    meter(h.x, h.y - 220, fraction, 116, col);
    textW("蓄力 " + Math.round(fraction * 100) + "%", h.x, h.y - 238, 20, col);
  }
  ctx.restore();
}
function kitHint() {
  const k = jobKits[p.r.job],
    h = W.hero;
  if (!h) return "";
  if (p.r.job === 0 && h.anger) return "怒氣 " + h.anger + "%";
  if (p.r.job === 3) return "影襲 " + (h.charges ?? 2) + "/2";
  if (p.r.job === 4 && h.markUntil > W.time && h.marked?.alive)
    return "靈狐 · 集火";
  if (p.r.job === 5 && h.ward > 0) return "護盾 " + num(Math.ceil(h.ward));
  return "";
}

// The two army maps keep their own health and objective rules. Their
// hero uses the same reach, windup, shape, combo length and repeated hits.
function fieldKit(job = p.r.job) {
  const kit = jobKits[job];
  return {
    job,
    range: jobs[job][3] + 8,
    names: jobs[job][2],
    color: kit.color,
  };
}
function fieldKitAttack(state, h, foe, slot, units, apply, move, manual) {
  const job = state.kit?.job ?? p.r.job,
    k = jobKits[job],
    spell = k.skills[slot];
  const s = queueStrike({
    src: h,
    state,
    job,
    slot,
    foe,
    manual,
    resolve: contact,
    wave: 0,
    ...(spell?.delay ? { contact: spell.delay } : {}),
  });
  const spec = spell || k.basic[s.step - 1];
  s.spec = spec;
  s.shape = spec.shape;
  s.start = { x: h.x, y: h.y };
  s.reach = foe ? clamp(distance(h, foe) / (spec.length || 1), 0, 1) : 1;
  if (spec.travel && move)
    move(h, h.x + s.dir.x * spec.travel, h.y + s.dir.y * spec.travel);
  function contact(q) {
    const area = kitShape(
      spec,
      spec.ground || spec.travel ? q.start : h,
      q.dir,
      q.reach,
    );
    state.kitTrace = { area, until: state.t + 0.23, color: k.color };
    const targets = units().filter(
      (u) => u.hp > 0 && !u.dead && area.contains(u),
    );
    targets.sort((u, v) =>
      u === foe ? -1 : v === foe ? 1 : distance(h, u) - distance(h, v),
    );
    for (const u of targets.slice(0, spec.targets)) {
      const mult = spec.power * (slot < 0 ? 1 : slot === 0 ? 0.46 : 0.26);
      apply(
        u,
        mult *
          (job === 1 && distance(h, u) >= 260 ? 1.25 : 1) *
          (job === 4 ? 1.75 : 1),
      );
      if (job === 2 && slot < 0) u.burn = Math.min(5, (u.burn || 0) + 1);
      if (job === 2 && slot === 0 && u.burn) {
        apply(u, 0.16 * u.burn);
        u.burn = 0;
      }
      if (job === 3 && slot === 2 && u.hp > 0 && u.hp < u.max * 0.3)
        apply(u, 1.2);
    }
    if (spec.heal && area.contains(h))
      h.hp = Math.min(h.max, h.hp + h.max * spec.heal);
    if (q.wave + 1 < spec.count)
      state.strikes.push({
        ...q,
        at: q.at + spec.gap,
        wave: q.wave + 1,
        manual: false,
        done: false,
        hits: [],
        pose: { ...q.pose, hit: false, marks: [] },
      });
  }
  return s;
}
function fieldKitDraw(ctx, state) {
  const trace = state.kitTrace;
  if (!trace || trace.until < state.t || p.r.ecoMode || reduceMotion.matches)
    return;
  ctx.save();
  ctx.strokeStyle = trace.color;
  ctx.fillStyle = trace.color + "32";
  ctx.lineWidth = 2;
  ctx.fill(trace.area.path);
  ctx.stroke(trace.area.path);
  ctx.restore();
}
