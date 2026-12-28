"use strict";
function enterHall(i, path) {
  const r = p.r,
    t = palaces[i];
  if (!t || !r.palaceSeed[i] || p.lv < t.lv || ![1, 2].includes(path) || game)
    return;
  saveWorld();
  r.palaceCur = i;
  const stage = r.palacePart[i],
    tier = r.palaceTier[i],
    seed = r.palaceSeed[i];
  const { mode, perk } = palaceRoute(i, stage, path);
  let last = W.hall?.last || {
    zone: r.zone,
    x: r.x,
    y: r.y,
    hpRatio: r.hpRatio,
    afk: r.afk,
  };
  newMap("hall", t.name + " · " + (stage + 1) + " 室", t.art, t.lv, 945, 707);
  const v = (W.hall = {
    i,
    stage,
    path,
    seed,
    mode,
    perk,
    tier,
    last,
    omen: palaceDaily(seed),
    buff: hallEffects(i),
    timer: 0,
    team: companySize() > 0 || !!r.ally,
    exit: null,
    marks: [],
    carry: 0,
    next: 1.5,
    shift: 0,
    total: 0,
    lost: 0,
    wave: 0,
    kill: 0,
    seal: 0,
    pair: [],
    saved: 0,
    nextSky: 5,
    focus: null,
    objective: null,
    time: mode === 8 ? 216 : 147,
    cycle: 0,
    boss: null,
    warning: null,
    success: 0,
    broken: 0,
    stumble: 0,
    guard: 0,
    stop: 0,
    ready: [0, 0, 0],
    modeHint: "",
    idle: 0,
    closed: false,
    overlay: null,
  });
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  r.afk = true;
  worldArt("zguard" + t.page);
  worldArt("zlord" + t.page);
  if (mode === 0) receiveGuards(0, 9);
  if (mode === 1) {
    W.hero.x = 496;
    v.ward = { x: 421, y: 698, hp: a.hp * 2.05, max: a.hp * 2.05 };
    receiveGuards(1, 8);
  }
  if (mode === 2) {
    v.marks = [
      [689, 434],
      [1579, 446],
      [1554, 923],
      [701, 901],
    ].map(([x, y]) => ({ x, y, value: 0 }));
    for (let q of v.marks) hallGuard(q.x + 42, q.y + 22, "torch");
  }
  if (mode === 3) {
    v.pair = [hallGuard(978, 510, "twin"), hallGuard(1400, 802, "twin")];
  }
  if (mode === 4) v.next = 0.2;
  if (mode === 5) {
    v.ward = { x: 1152, y: 657, hp: a.hp * 2.7, max: a.hp * 2.7 };
    v.next = 0.25;
  }
  if (mode === 6) {
    v.boss = hallGuard(1189, 639, "lord");
    for (let [x, y] of [
      [702, 460],
      [1561, 524],
      [1073, 951],
    ])
      hallGuard(x, y, "rock");
    receiveGuards(0, 5);
  }
  if (mode === 7) {
    v.marks = [
      [649, 604],
      [1531, 428],
      [1612, 916],
    ].map(([x, y]) => ({ x, y, value: 0 }));
    for (let q of v.marks)
      for (let j = 0; j < 3; j++)
        hallGuard(q.x + rand(-100, 100), q.y + rand(-75, 75), "loot");
  }
  if (mode === 8) {
    v.boss = hallGuard(1280, 636, "master");
    W.enemy = W.target = v.boss;
    v.next = 8.5;
  }
  keys.clear();
  $("counter").hidden = false;
  announce(mode === 8 ? t.boss : palaceRooms[mode][0]);
  note(palaceRooms[mode][1]);
  updateWorldUI(true);
  save();
}
function hallGuard(x, y, kind) {
  const v = W.hall,
    t = (v.kin ? clanGuardians : v.general ? cityBook : palaces)[v.i],
    a = v.trial?W.stats:region80(t.lv||W.lv);
  const boss = kind === "master",
    elite = ["twin", "rock", "courier", "lord"].includes(kind);
  let b = spawn(x, y, t.j, elite || boss, boss || kind === "lord");
  b.inHall = true;
  b.hallType = kind;
  b.home = { x, y };
  const f = [1, 1.49, 2.17][v.tier],
    scale = [1, 1.56, 2.27][v.tier];
  const health =
    {
      twin: 41,
      rock: 16,
      courier: 14,
      master: 149,
      lord: 49,
      torch: 7,
      loot: 7,
      archer: 4.5,
    }[kind] || 6.3;
  b.recommended=v.trial?0:region80(t.lv||W.lv,v.tier).power;
  b.hp = b.max = Math.round(a.atk * health * f);
  b.atk = a.hp * (boss ? 0.072 : elite ? 0.045 : 0.0168) * scale;
  b.name = boss
    ? t.boss
    : {
        twin: "雙璧護法",
        rock: "結界碑",
        lord: "守關大將",
        courier: "傳令使",
        archer: "弓弩手",
        torch: "掌燈使",
        loot: "金庫守衛",
      }[kind] || t.mob;
  b.timer = 0;
  b.speed = rand(116, 151) * (v.omen === 1 ? 1.2 : v.omen === 4 ? 1.12 : 1);
  if (kind === "rock") b.structure = true;
  return b;
}
function receiveGuards(group, n) {
  const v = W.hall;
  v.wave++;
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2 + v.wave * 1.371;
    const x = group === 1 ? v.ward.x : 1150,
      y = group === 1 ? v.ward.y : 670;
    let q = hallGuard(
      clamp(x + (group === 1 ? 369 : 532) * Math.cos(a), 318, 1954),
      clamp(y + 315 * Math.sin(a), 330, 1009),
      j % 5 === 4 ? "archer" : "guard",
    );
    if (group === 1 || group === 5) q.raids = true;
  }
}
function hallEnemyStep(b, dt) {
  const v = W.hall,
    h = W.hero;
  if (!v || !b.alive) return;
  if (v.kin) return kinEnemy(b, dt);
  b.hit = Math.max(0, b.hit - dt);
  b.swing -= dt;
  b.cd -= dt;
  b.stun -= dt;
  if (b.stun > 0 || b.structure) return;
  if (b === v.boss && (v.warning || v.stop > 0)) return;
  if (b.hallType === "courier") {
    walkW(b, b.finish, b.speed * 0.82, dt);
    if (distance(b, b.finish) < 24) {
      b.alive = false;
      v.lost++;
      pop(b, "走甩", "#ffd180");
    }
    return;
  }
  const tgt = b.raids && v.ward && distance(h, b) > 145 ? v.ward : h;
  const d = distance(b, tgt),
    far = b.hallType === "archer";
  if (
    (b.hallType === "torch" || b.hallType === "loot") &&
    b.hp === b.max &&
    d > 320
  )
    return;
  b.face = tgt.x > b.x ? 1 : -1;
  if (d > (far ? 294 : b.boss ? 110 : 74)) walkW(b, tgt, b.speed, dt);
  else if (b.cd <= 0) {
    b.cd = far ? 1.73 : b.boss ? 1.35 : 1.27;
    b.swing = 0.22;
    if (far)
      fxW(
        "shot",
        b.x,
        b.y - 41,
        { tx: tgt.x, ty: tgt.y - 45, c: "#ffad61" },
        0.29,
      );
    if (tgt===h){const amount=b.atk*(v.omen===2?1.1:1);if(b.boss||b.elite)warning80(b,amount);else hurt(amount)}
    else tgt.hp -= b.atk * 0.83;
  }
}
function palaceHit(m, d) {
  const v = W.hall;
  if (!v || v.closed) return 0;
  if (
    v.kin &&
    v.phase &&
    (m === v.boss || (v.phase.live && m !== v.phase.live))
  )
    return 0;
  if (m.hallType === "lord" && W.mobs.some((u) => u.structure && u.alive))
    return 0;
  if (m === v.boss && v.mode === 8) {
    if (v.warning) return 0;
    if (v.stop > 0) d = Math.ceil(d * 1.68);
    const floor =
      v.cycle < 3 ? Math.ceil(m.max * [0.71, 0.405, 0.17][v.cycle]) : 0;
    return Math.min(d, Math.ceil(0.042 * m.max), Math.max(0, m.hp - floor));
  }
  return d;
}
function palaceDown(m) {
  const v = W.hall;
  v.kill++;
  if (m.hallType === "courier") v.saved++;
  if (v.mode === 3 && !v.pair.every((u) => !u.alive)) v.shift = 12;
  if (m === v.boss && v.mode === 8) v.exit = "won";
}
function hallPoint() {
  const v = W.hall;
  if (!v) return null;
  if (v.kin) return orchardGoal(v);
  if (v.warning) return trialTarget(v);
  if (v.mode === 1 || v.mode === 5) {
    const q = v.ward;
    let b = nearest(
      q,
      W.mobs.filter((m) => m.alive),
    );
    if (b && distance(b, q) < 355 && distance(W.hero, q) < 414) return null;
    return v.mode === 1
      ? { x: q.x + 82, y: q.y + 16 }
      : distance(W.hero, q) > 208
        ? q
        : null;
  }
  if (v.mode === 2) return v.marks.find((m) => m.value < 1);
  if (v.mode === 7)
    return v.carry ? { x: 1152, y: 668 } : v.marks.find((m) => m.value !== 1);
  return null;
}
function hallAim(v) {
  const living = W.mobs.filter((m) => m.alive);
  if (v.mode === 6)
    return (
      nearest(
        W.hero,
        living.filter((m) => m.structure),
      ) || v.boss
    );
  if (v.mode === 3)
    return v.pair.filter((m) => m.alive).sort((a, b) => a.hp - b.hp)[0];
  if (v.mode === 1 || v.mode === 5) return nearest(v.ward, living);
  if (v.mode === 8 && v.warning) return null;
  return nearest(W.hero, living);
}
function hallPilot(dt) {
  if (W.hall.kin) return kinPilot(dt);
  const v = W.hall;
  if (!p.r.afk || !v || W.to || W.manual > 0.13) return;
  if (v.warning && v.tier) return;
  const q = !v.tier ? hallPoint() : null,
    h = W.hero;
  if (q) {
    if (distance(h, q) > 19) walkW(h, q, W.stats.speed, dt);
    W.manual = 0.079;
    W.target = null;
  } else if (!v.tier || !W.target?.alive) W.target = hallAim(v);
  if (v.tier === 0) {
    if (v.warning && v.warning.need >= 0 && v.warning.canTry)
      hallAction(v.warning.need);
    if (
      !v.warning &&
      v.ready[1] <= 0 &&
      (h.hp < W.stats.hp * 0.59 || (v.ward && v.ward.hp < v.ward.max * 0.69))
    )
      hallAction(1);
    else if (
      !v.warning &&
      v.ready[2] <= 0 &&
      (W.mobs.filter((m) => m.alive && distance(m, h) < 320).length >= 4 ||
        (v.mode === 8 && v.stop > 0))
    )
      hallAction(2);
  }
}
function hallAction(k) {
  if (W.hall?.kin) return kinCall(k);
  const v = W.hall,
    h = W.hero;
  if (!v || menu || v.closed || W.clear) return;
  if (v.general && generalUses(v.warning, k)) return generalPress(k);
  if (!v.general && v.warning && (v.i === 4 || v.i === 9)) {
    const a = v.warning;
    if (v.i === 4 && k !== 2) return;
    if (a.canTry && a.need === k) {
      a.hand++;
      a.canTry = false;
      a.last = a.t;
      tone(130 + k * 35, 59, 0.18, 0.13);
      pop(h, ["左鼓", "右鼓", v.i === 4 ? "鳴鐘" : "合擊"][k], "#ffe498");
      if (a.hand >= a.beats.length) hallBreak(true);
    } else if (a.t > a.last + 0.24) {
      if (v.i === 9) a.hand = 0;
      a.last = a.t;
      pop(h, "等提示", "#ffbc86");
    }
    return;
  }
  if (v.ready[k] > 0) return;
  const a = W.stats;
  if (k === 0) {
    let q =
      v.tier && v.warning && (v.general || [3, 8, 11].includes(v.i))
        ? W.to
        : hallPoint() || hallAim(v);
    if (!q) return;
    const amt = Math.min(distance(h, q), 313);
    const bearing = Math.atan2(q.y - h.y, q.x - h.x);
    h.x = clamp(h.x + amt * Math.cos(bearing), 211, 2080);
    h.y = clamp(h.y + amt * Math.sin(bearing), 284, 1063);
    W.to = null;
    W.manual = 0.5;
    fxW("halo", h.x, h.y, { r: 138, c: "#9afff3" }, 0.33);
    v.ready[k] = 2.23;
  }
  if (k === 1) {
    v.ready[k] = 10.8 - v.buff[6] * 2;
    W.shield = Math.max(W.shield, 2.65);
    h.hp = Math.min(a.hp, h.hp + a.hp * 0.15);
    if (v.ward) v.ward.hp = Math.min(v.ward.max, v.ward.hp + v.ward.max * 0.22);
    fxW("halo", h.x, h.y, { r: 159, c: "#7dfab2" });
  }
  if (k === 2) {
    v.ready[k] = 12.7;
    for (let b of W.mobs.filter((m) => m.alive && distance(m, h) < 452)) {
      deal(b, a.atk * 3.21, false);
      fxW("bolt", b.x, b.y, { c: "#77ddff" }, 0.34);
    }
  }
}
function hallTick(dt) {
  if (W.hall.kin) return kinTick(dt);
  const v = W.hall,
    h = W.hero;
  if (v.closed) return;
  const live = W.mobs.filter((m) => m.alive),
    empty = live.length === 0;
  v.timer += dt;
  v.ready = v.ready.map((n) => Math.max(0, n - dt));
  v.stop -= dt;
  v.next -= dt;
  v.nextSky -= dt;
  if (
    v.timer >= v.time ||
    h.hp <= 0 ||
    v.ward?.hp <= 0 ||
    v.lost >= 2 ||
    (v.tier === 2 && v.stumble >= 2)
  )
    return finishHall(false);
  if (v.exit === "won") return finishHall(true);
  if (v.nextSky <= 0) {
    v.nextSky = 10;
    if (v.omen === 5 && !v.warning)
      W.warnings.push({
        x: h.x,
        y: h.y,
        t: 2.2,
        shape: 0,
        r: 156,
        source: { alive: true, atk:region80(W.lv).hp*.041 },
      });
    if (v.omen === 6)
      for (let b of live.slice(0, 5)) {
        fxW("bolt", b.x, b.y, { c: "#ffdc78" }, 0.45);
        deal(b, W.stats.atk * 1.84, false);
      }
  }
  if (v.buff[4]) h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * 0.016 * dt);
  if (v.mode === 0 && empty) {
    if (v.wave >= 4) return finishHall(true);
    receiveGuards(0, 9 + v.wave * 2);
    announce("第 " + v.wave + " 波");
  }
  if (v.mode === 1) {
    const w = v.ward;
    if (distance(h, w) < 149) w.hp = Math.min(w.max, w.hp + w.max * dt * 0.025);
    if (w.x > 1820 && empty) return finishHall(true);
    if (v.wave < 3 && w.x > 580 + v.wave * 336)
      receiveGuards(1, 7 + v.wave * 2);
    if (w.x <= 1820) w.x += dt * (live.length > 2 ? 25 : 57);
    w.y = 632 + 74 * Math.sin(w.x * 0.008);
  }
  if (v.mode === 2) {
    const target = v.marks.find((m) => m.value < 1);
    if (!target) return finishHall(true);
    if (distance(target, h) < 122) {
      target.value += dt * 0.29;
      if (target.value >= 1)
        fxW("halo", target.x, target.y, { r: 108, c: "#ffff91" });
    }
    if (v.next <= 0) {
      v.next = 5.2;
      receiveGuards(0, 5);
    }
  }
  if (v.mode === 3) {
    if (empty) return finishHall(true);
    if (live.length === 1 && (v.shift -= dt) <= 0) {
      let m = v.pair.find((u) => !u.alive);
      m.alive = true;
      m.hp = m.max * 0.41;
      announce("護法復生");
    }
  }
  if (v.mode === 4) {
    if (v.next <= 0 && v.wave < 4) {
      v.next = 5.15;
      v.wave++;
      const west = v.wave % 2;
      const m = hallGuard(west ? 489 : 1824, 445 + v.wave * 84, "courier");
      m.finish = { x: west ? 1824 : 489, y: 429 + v.wave * 67 };
    }
    if (v.wave === 4 && empty) return finishHall(v.saved >= 3);
  }
  if (v.mode === 5) {
    if (v.timer >= 36) return finishHall(true);
    if (v.next <= 0) {
      v.next = 6.2;
      receiveGuards(5, 9);
    }
  }
  if (v.mode === 6 && !v.boss.alive) return finishHall(true);
  if (v.mode === 7) {
    let o = hallPoint();
    if (!o) return finishHall(true);
    if (distance(o, h) < 107) {
      if (v.carry) {
        v.carry = 0;
        v.saved++;
        pop(h, "交還寶藏", "#fadc69");
      } else {
        o.value = 1;
        v.carry = 1;
        receiveGuards(0, 6);
        pop(h, "押返中央", "#fadc69");
      }
    }
  }
  if (v.mode === 8) {
    if (v.warning) hallWarningTick(dt);
    else if (
      v.cycle < 3 &&
      (v.next <= 0 ||
        v.boss.hp <= Math.ceil(v.boss.max * [0.71, 0.405, 0.17][v.cycle]))
    )
      newWarning(v);
  }
}
