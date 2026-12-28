"use strict";
function labStart(i, tier = 0, trial = -1, spiral = false) {
  const q = underworld[i],
    r = p.r;
  if (
    !q ||
    game ||
    !Number.isInteger(tier) ||
    tier < 0 ||
    tier > 2 ||
    !Number.isInteger(trial) ||
    trial < -1 ||
    trial > 5
  )
    return;
  if ((W.lab && !W.lab.done) || !labOpen(i)) return;
  if (trial < 0 && r.labSeed) return labContinue();
  if (trial >= 0) return labEnter(i, tier, trial, true);
  if (spiral && (r.labUnique !== 12 || spiralPair(r.spiralFloor + 1)[0] !== i))
    return;
  r.spiral = spiral;
  r.labAttempts++;
  r.labSeed = Math.floor(Math.random() * 8e8) + labChapter() + r.labAttempts;
  r.labRoom = 0;
  r.labPath.fill(0);
  r.labBless.fill(0);
  r.labIndex = i;
  r.labTier = tier;
  r.labHP = 1000;
  r.labCache = 0;
  r.labTime = 0;
  r.labDeaths = 0;
  r.labChoice = false;
  r.labTide = spiral ? 1 + (((r.spiralFloor + 1) * 5) % 6) : labTideDay(i);
  save();
  labEnter(i, tier, 0);
}
function labContinue() {
  const r = p.r;
  if (!r.labSeed) return labPanel();
  if (r.labChoice) return labFork();
  return labEnter(r.labIndex, r.labTier, r.labRoom);
}
function labEnter(i, tier, room, trial = false, demoSpiral=false) {
  if (!labOpen(i)) return;
  const q = underworld[i],
    r = p.r;
  if (!q || game || (W.lab && !W.lab.done)) return;
  if (
    !trial &&
    (!r.labSeed ||
      r.labChoice ||
      r.labRoom !== room ||
      r.labIndex !== i ||
      r.labTier !== tier)
  )
    return;
  const seed = trial ? labChapter() + i * 193 : r.labSeed;
  const route = trial || !room ? 0 : Math.max(0, r.labPath[room - 1] - 1);
  const v = labBuild(seed, i, room, route, tier, trial ? 0 : r.labTide);
  const start = labCoord(v.player),
    perks = trial ? Array(8).fill(0) : r.labBless.slice();
  saveWorld();
  const last = W.lab?.last || {
    zone: r.zone,
    x: r.x,
    y: r.y,
    hpRatio: r.hpRatio,
    afk: r.afk,
  };
  const spiral=trial&&demoSpiral?1:!trial&&r.spiral?r.spiralFloor+1:0;
  newMap(
    "lab",
    spiral
      ? (trial?"練習 · 敵人隨能力調整 · ":"")+"幻宮 " + num(spiral) + " 層 · " + q.name
      : q.name +
          " · " +
          (trial ? "練習 · 敵人隨能力調整" : room === 5 ? "宮主" : "地宮 " + (room + 1) + "/6"),
    q.art,
    q.lv,
    start.x,
    start.y,
  );
  Object.assign(v, {
    q,
    last,
    spiral,
    trial,
    perks,
    at: 0,
    total: 0,
    loot: 0,
    kills: 0,
    elites: 0,
    hits: 0,
    events: [],
    boss: null,
    pattern: 0,
    wounds: 0,
    cleanAt: 0,
    selected: null,
    goal: null,
    target: null,
    mark: null,
    carry: 0,
    escort: null,
    portal: labCoord(v.exit),
    cd: [0, 0, 0],
    nextAura: 4,
    nextFlare: 5,
    impact: -4,
    evade: 0,
    calm: 0,
    slow: 0,
    follow: [],
    reveal: 0,
    time: room === 5 ? 211 : 253,
    units: 0,
    done: false,
    strike: 2.3,
    pulse: 8,
    aiTimer: 0,
    aid: 0,
    assist: !!r.labAuto,
  });
  W.lab = v;
  for (let key of ["Wall", "Foe", "King", "Loot"]) worldArt("lab" + key + q.c);
  r.afk = v.assist;
  const a = (W.stats = worldStats()),
    h = W.hero;
  h.hp = trial ? a.hp : Math.round(a.hp * clamp(r.labHP / 1000, 0.35, 1));
  v.unitAtk = trial?a.atk/(1+.2*perks[0]):region80(q.lv).atk;
  W.shield = 2.5;
  if (v.task === 9) {
    v.boss = labEnemy(v, v.exit, "boss");
  } else {
    if (v.task === 2 || v.task === 6)
      for (let q of v.points)
        q.guard = labEnemy(v, q.n, v.task === 6 ? "seal" : "keeper", q.id);
    for (let [j, n] of v.spawns.entries())
      labEnemy(v, n, j < 1 + 2 * route ? "guard" : "rank");
  }
  $("counter").hidden = false;
  $("realm").classList.add("inLab");
  keys.clear();
  announce(v.task === 9 ? q.boss : labScenes[v.task][0]);
  updateWorldUI(true);
  save();
}
function labEnemy(v, n, role, rank = 0) {
  const at = labCoord(n),
    boss = role === "boss",
    elite = role !== "rank" && role !== "shade";
  const m = spawn(at.x, at.y, v.q.j, elite, boss);
  const amp =
    [1, 1.32, 1.57][v.tier] *
    (1 + 0.085 * v.route) *
    (1 + 0.077 * v.q.c) *
    (1 + Math.min(0.5, 0.02 * v.spiral));
  const tier = boss
    ? 963
    : role === "seal"
      ? 99
      : role === "keeper"
        ? 127
        : role === "guard"
          ? 39
          : role === "shade"
            ? 8
            : 10;
  Object.assign(m, {
    labUnit: true,
    role,
    rank,
    node: n,
    stun: 0,
    watch: false,
    awake: 0,
    name: boss
      ? v.q.boss
      : role === "keeper"
        ? "印使 · " + v.q.mob
        : role === "seal"
          ? "咒石 " + (rank + 1)
          : v.q.mob,
    ranged:
      role !== "seal" && ((v.units + v.i) % 4 === 0 || (boss && v.i % 2 === 1)),
    atk: Math.ceil((v.trial?W.stats:region80(v.q.lv)).hp * (boss ? 0.073 : elite ? 0.045 : 0.026) * amp),
    speed: (boss ? 143 : elite ? 162 : 141) * (v.tide === 4 ? 1.36 : 1),
    cd: 1 + (v.units % 7) / 13,
  });
  m.recommended=v.trial?0:region80(v.q.lv,v.tier).power;
  m.hp=m.max=Math.ceil(v.unitAtk*tier*amp);
  v.units++;
  return m;
}
function labHit(m, d) {
  const v = W.lab;
  if (!v || v.done || !labSight(v, W.hero, m)) return 0;
  if (m.role === "seal" && m.rank !== v.total) return 0;
  m.watch = true;
  if (m.boss) {
    d = Math.min(d, m.max * 0.024);
    if (v.at < 9) d = Math.min(d, Math.max(0, m.hp - Math.ceil(m.max * 0.24)));
  }
  if (m.role === "keeper" || m.role === "seal") d = Math.min(d, m.max * 0.12);
  return Math.round(d);
}
function labKill(m) {
  const v = W.lab;
  if (!v || v.done || m.boss) return;
  v.kills++;
  if (m.elite) v.elites++;
  if (m.role === "seal" || m.role === "keeper") {
    const q = v.points[m.rank];
    if (!q.done) {
      q.done = true;
      v.total++;
      pop(m, m.role === "seal" ? "破咒" : "令印 +1", "#ffdfa0");
    }
  }
  if (v.perks[6]) v.calm = v.at + 2 * v.perks[6];
  if (v.tide === 2 && m.role !== "shade")
    v.events.push({
      kind: "blast",
      x: m.x,
      y: m.y,
      a: 109,
      start: v.at,
      at: v.at + 1.75,
      ember: true,
    });
}
function labWound(v, pow, special = false) {
  if (v.evade > v.at) return;
  // Physical blows use the normal armour model. Mechanisms take an explicit
  // visible portion of health and can be mitigated with wards and the E skill.
  pow *= Math.pow(0.85, v.perks[1]);
  if (!special) return hurt(pow);
  const h = W.hero,
    d = Math.max(1, Math.round(pow * (W.shield > 0 ? 0.43 : 1)));
  if (v.tier && v.boss && W.shield <= 0) {
    v.wounds = Math.min(4, v.wounds + 1);
    v.cleanAt = v.at + (v.tier === 2 ? 10 : 8);
    pop(h, "燈傷 " + v.wounds + " 層", "#fca68d", 20);
  }
  h.hp -= d;
  h.guardFlash = W.time;
  h.hit = 0.11;
  h.lastHit = W.time;
  floatingHit(h, d, false, "#ff8c71", 21, false, true);
}
function labThink(v, m, dt) {
  if (!m.alive) return;
  const h = W.hero,
    dist = distance(h, m);
  m.walk = false;
  m.hit = (m.hit || 0) - dt;
  m.swing -= dt;
  m.cd -= dt;
  m.stun -= dt;
  if (m.stun > 0 || m.role === "seal") return;
  const field = labCost(v, labGrid(h)),
    n = field[labGrid(m)];
  if (!m.boss && !m.watch && n > 3 && m.role !== "shade") return;
  if (m.role === "keeper" && n > 4 && m.hp === m.max) return;
  if (n <= 3 || dist < 325) m.watch = true;
  const reach = m.ranged ? 282 : m.boss ? 128 : 77;
  if (dist > reach || !labSight(v, m, h)) {
    labAdvance(v, m, h, m.speed, dt);
    return;
  }
  if (m.cd > 0) return;
  m.face = h.x > m.x ? 1 : -1;
  m.swing = 0.22;
  m.cd = m.boss ? (v.rage ? 1.12 : 1.42) : m.ranged ? 2.32 : 1.75;
  if (m.ranged)
    fxW("shot", m.x, m.y - 63, { tx: h.x, ty: h.y - 44, c: v.q.color }, 0.28);
  if(m.boss||m.elite)warning80(m,m.atk);else labWound(v,m.atk);
}
function labCurrent(v) {
  if (v.task === 9) return v.boss;
  if (v.task === 3 && v.escort)
    return distance(W.hero, v.escort) > 235 ? v.escort : v.portal;
  if (v.total >= v.points.length) return v.portal;
  if (v.task === 5 && v.carry) return labCoord(v.player);
  if ([0, 2, 4, 5].includes(v.task)) {
    const a = v.points.filter((q) => !q.done).map((q) => q.guard || q);
    return labNearest(v, a);
  }
  const q = v.points[v.total];
  return q?.guard || q;
}
function labNearest(v, list) {
  let h = W.hero,
    d = labCost(v, labGrid(h));
  return list
    .filter(Boolean)
    .sort(
      (a, b) =>
        d[labGrid(a)] - d[labGrid(b)] || distance(h, a) - distance(h, b),
    )[0];
}
function labGoal(v) {
  const h = W.hero;
  if (v.boss) return v.boss;
  const main = labCurrent(v);
  if (v.task === 3 && v.escort && distance(h, v.escort) > 235) return v.escort;
  const chest = v.items.filter(
    (q) =>
      !q.done && !v.blocks[q.n] && (q.type !== 2 || h.hp < W.stats.hp * 0.61),
  );
  const extra = labNearest(v, chest);
  const t = labCost(v, labGrid(h));
  if (p.r.labTreasure) {
    if (v.secret >= 0 && v.blocks[v.secret]) {
      const aim = labAimWall(v, v.secret, true);
      if (
        aim &&
        v.cd[0] <= 0 &&
        (!extra || t[aim.n] < t[extra.n]) &&
        (main === v.portal || t[aim.n] < t[labGrid(main)])
      )
        return aim;
    }
    if (extra && (main === v.portal || t[extra.n] <= t[labGrid(main)]))
      return extra;
  }
  return main || v.portal;
}
function labPoint(v, dt) {
  const h = W.hero;
  for (let q of v.items) {
    if (q.done || v.blocks[q.n] || distance(q, h) > 61) continue;
    if (q.type === 2 && h.hp > W.stats.hp * 0.96) continue;
    q.done = true;
    if (q.type === 2) {
      h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * 0.45);
      pop(q, "回春泉", "#84ffe1");
    } else {
      v.loot += q.type ? 2 : 1;
      pop(q, q.type ? "暗格 · 匣 +2" : "匣 +1", "#ffc05f", 24);
      if (v.tide === 5)
        for (let z of labAdjacent(q.n)
          .filter((n) => !v.blocks[n])
          .slice(0, 2))
          labEnemy(v, z, "shade");
    }
    fxW("halo", q.x, q.y, { r: 105, c: "#ade281" }, 0.45);
  }
  if (v.task === 9) return;
  if (v.task === 3 && v.escort) {
    const dist = distance(h, v.escort);
    if (dist < 365 && dist > 55)
      labAdvance(v, v.escort, h, Math.min(360, W.stats.speed * 1.05), dt);
  }
  if (v.task === 5 && v.carry && distance(h, labCoord(v.player)) < 65) {
    v.points[v.carry - 1].done = true;
    v.carry = 0;
    v.total++;
    pop(h, "貢品入庫", "#fdda68");
  }
  if (v.total >= v.points.length) {
    if (
      distance(v.portal, h) < 69 &&
      (!v.escort || distance(v.portal, v.escort) < 161)
    )
      return labFinish(true);
    return;
  }
  if (v.task === 2 || v.task === 6 || v.carry) return;
  for (let q of v.points) {
    if (q.done || distance(q, h) > 61) continue;
    if (![0, 4, 5].includes(v.task) && q.id !== v.total) continue;
    if (v.task === 4) {
      if (!q.t) {
        for (let n of labAdjacent(q.n).filter((n) => !v.blocks[n]))
          labEnemy(v, n, "shade");
      }
      q.t += dt;
      if (q.t < 3) break;
    }
    if (v.task === 5) {
      v.carry = q.id + 1;
      pop(h, "送返起點", "#ffd576");
      break;
    }
    if (v.task === 3) v.escort = { ...labCoord(q.n), face: 1 };
    q.done = true;
    v.total++;
    fxW("halo", q.x, q.y, { r: 126, c: "#9effe9" });
    pop(
      q,
      [
        "金鑰",
        "點燈",
        "印信",
        "書生同行",
        "鎮住",
        "貢品",
        "破咒",
        "過橋",
        ["清泉", "火種", "開爐"][q.id],
      ][v.task],
      "#a5ffd3",
    );
    break;
  }
}
function labInput(to, map = false) {
  const h = W.hero,
    v = W.lab;
  if (!v || menu || v.done) return;
  let n = labGrid(to);
  if (!labInside(n)) return;
  const near = W.mobs
    .filter((q) => q.alive)
    .map((m) => ({
      m,
      d: distance(to, { x: m.x, y: m.y - (map ? 0 : m.boss ? 80 : 43) }),
    }))
    .sort((a, b) => a.d - b.d)[0];
  v.selected = null;
  v.mark = null;
  W.to = null;
  if (near && near.d < (near.m.boss ? 85 : 51) && !v.events.length)
    v.selected = near.m;
  else if (v.blocks[n]) {
    const spot = labAimWall(v, n);
    if (!spot) return;
    v.mark = spot;
    if (spot.n === labGrid(h)) labSmash(v, n);
  } else W.to = labFree(v, to, 18) ? to : labCoord(n);
  W.manual = 1.45;
}
function labKey(k) {
  const v = W.lab,
    h = W.hero;
  if (!v || menu || v.done || v.cd[k] > 0 || k < 0 || k > 2) return;
  if (k === 0) {
    let d = labAdjacent(labGrid(h)).filter((n) => v.blocks[n]);
    const aim = v.mark?.wall || v.goal?.wall;
    const n = d.includes(aim)
      ? aim
      : d.includes(v.secret)
        ? v.secret
        : d.find((n) => n - labGrid(h) === h.face) || d[0];
    if (n && !v.boss) return labSmash(v, n);
    const dest = W.to ||
      v.goal ||
      v.selected || { x: h.x + 299 * h.face, y: h.y };
    const target = labWaypoint(v, h, dest);
    if (target && distance(h, target) > 1) labAdvance(v, h, target, 340, 1);
    v.evade = v.at + 0.61;
    v.cd[0] = Math.max(2, 6.5 - 1.05 * v.perks[2]);
    fxW("halo", h.x, h.y, { r: 128, c: "#9bffd5" }, 0.48);
  } else if (k === 1) {
    v.reveal = Math.max(v.reveal, v.at + 9);
    v.calm = v.at + 3.3;
    W.shield = Math.max(W.shield, 3.4);
    h.hp = Math.min(W.stats.hp, h.hp + 0.18 * W.stats.hp);
    v.wounds = Math.max(0, v.wounds - 1);
    v.cd[1] = 15.2;
    fxW("halo", h.x, h.y, { r: 518, c: "#83fff3" }, 0.72);
    pop(h, "照明", "#b5ffef", 22);
  } else {
    const list = W.mobs.filter(
      (q) => q.alive && distance(q, h) < 471 && labSight(v, h, q),
    );
    if (!list.length) return;
    for (let m of list) {
      if (!m.boss) m.stun = 2.55;
      deal(m, (m.boss ? 23 : 16) * W.stats.atk, false);
      fxW("bolt", m.x, m.y, { c: "#ffc05a" }, 0.62);
    }
    v.cd[2] = 9.6;
  }
}
function labNavigate(v, dx, dy, dt) {
  const h = W.hero,
    a = W.stats,
    auto = p.r.afk,
    pace = a.speed * (v.slow > v.at ? 0.49 : 1);
  if (v.selected && !v.selected.alive) v.selected = null;
  if (dx || dy) {
    W.to = v.selected = v.mark = null;
    W.manual = 1.04;
    return labAdvance(
      v,
      h,
      { x: h.x + dx * 88, y: h.y + dy * 88 },
      pace * (keys.axis?.speed || 1),
      dt,
      true,
    );
  }
  if (v.mark && v.blocks[v.mark.wall]) {
    if (labGrid(h) === v.mark.n) labSmash(v, v.mark.wall);
    else labAdvance(v, h, v.mark, pace, dt);
    return;
  }
  if (W.to) {
    labAdvance(v, h, W.to, pace, dt);
    if (distance(h, W.to) < 6) W.to = null;
    return;
  }
  if (v.selected) {
    if (distance(h, v.selected) > a.range - 12 || !labSight(v, h, v.selected))
      labAdvance(v, h, v.selected, pace, dt);
    return;
  }
  if (!auto || W.manual > 0) return;
  if (h.hp < a.hp * 0.67 && !W.cool[3]) worldCast(3, true);
  if (!v.cd[1] && (h.hp < a.hp * 0.56 || v.at < 1)) labKey(1);
  const active = W.mobs.filter(
    (q) => q.alive && distance(h, q) < 412 && labSight(v, h, q),
  );
  if (!v.cd[2] && active.length) labKey(2);
  const escape = labSafeTarget(v);
  const t = (v.goal = escape || labGoal(v));
  if (!t) return;
  if (t.wall && labGrid(h) === t.n && labSmash(v, t.wall)) return;
  if (t === v.escort && distance(h, t) > 235 && distance(h, t) < 343) return;
  if (t.alive && distance(h, t) < a.range - 11 && labSight(v, h, t)) return;
  if (
    !v.boss &&
    !escape &&
    active.some(
      (q) =>
        q.role !== "seal" &&
        q.role !== "keeper" &&
        distance(h, q) < a.range &&
        q.watch,
    ) &&
    h.hp < a.hp * 0.46
  )
    return;
  if (v.boss && escape && !v.cd[0] && distance(t, h) > 277) return labKey(0);
  labAdvance(v, h, t, pace, dt);
}
function labStep(dt) {
  const h = W.hero,
    a = W.stats,
    v = W.lab;
  if (v.done || !h) return;
  v.at += dt;
  v.cd = v.cd.map((n) => Math.max(0, n - dt));
  h.hp = Math.min(h.hp, a.hp);
  h.walk = false;
  h.cd -= dt;
  h.swing -= dt;
  h.hit = (h.hit || 0) - dt;
  W.cool = W.cool.map((n) => Math.max(0, n - dt));
  if (v.boss && !v.boss.alive) return labFinish(true);
  if (v.at >= v.time || h.hp <= 0) return labFinish(false);
  if (v.wounds && v.at >= v.cleanAt) {
    v.wounds--;
    v.cleanAt = v.at + 4;
  }
  if (W.time - h.lastHit > 4.2) h.hp = Math.min(a.hp, h.hp + a.hp * dt * 0.034);
  if (v.at >= v.pulse) {
    v.pulse += 8;
    if (v.tide === 1)
      for (let m of W.mobs)
        if (m.alive)
          m.hp = Math.min(m.max, m.hp + m.max * (m.boss ? 0.016 : 0.08));
    if (v.perks[4]) h.hp = Math.min(a.hp, h.hp + a.hp * 0.12 * v.perks[4]);
  }
  if (v.at >= v.nextFlare && v.perks[5]) {
    v.nextFlare += 5;
    fxW("halo", h.x, h.y, { r: 341, c: "#f47c35" }, 0.51);
    for (const m of W.mobs)
      if (m.alive && distance(m, h) < 341)
        deal(m, a.atk * v.perks[5] * 11, false);
  }
  bufferedCast();
  const {dx,dy}=readDrive();
  schoolTick(W, dt);
  if(!(h.castingUntil>W.time)) labNavigate(v, dx, dy, dt);
  const list = W.mobs.filter(
    (m) =>
      m.alive &&
      distance(m, h) <= Math.max(a.range + 74, 337) &&
      labSight(v, h, m) &&
      (m.role !== "seal" || v.total === m.rank),
  );
  const t =
    [v.selected, v.goal, v.boss].find(
      (m) => m?.alive && list.includes(m) && distance(m, h) <= a.range + 4,
    ) || nearest(h, list);
  W.enemy = W.target = t || null;
  if (t) approachTarget(t, dt);
  if(h.cd<=0) freeSwing(h,W.time,keys);
  if (h.hp <= 0) return labFinish(false);
  labPoint(v, dt);
  if (v.done) return;
  for (const m of W.mobs) if(!(W.time<m.staggerUntil||W.time<m.frozenUntil)) labThink(v, m, dt);
  stepWarnings80(h,dt);
  labTickDanger(v, dt);
  if (h.hp <= 0) return labFinish(false);
  relicPulse(dt);
  charmPulse(W, dt);
  regaliaTick(W, dt);
  if (!v.trial) {
    formationStep(W, dt);
    echoTick(W, dt);
    oathCheck(W, dt);
  }
  if (v.wounds)
    h.hp = Math.min(
      h.hp,
      a.hp * (1 - v.wounds * (v.tier === 2 ? 0.155 : 0.102)),
    );
  if (v.boss && !v.boss.alive) return labFinish(true);
  if (h.hp <= 0) return labFinish(false);
}
