"use strict";
function outStart(i, tier = p.r.outTier, way = 0, trial = false) {
  const r = p.r,
    q = outlands[i];
  if (
    !q ||
    game ||
    !Number.isInteger(tier) ||
    tier < 0 ||
    tier > 2 ||
    !outOpen(i)
  )
    return;
  if (W.out && !W.out.over && W.out.i === i && menu !== "outRules") return;
  const stage = trial ? 2 : r.outCamps[i];
  if (!trial && stage > 0) tier = r.outMarks[i];
  if (!trial && stage === 0) {
    r.outMarks[i] = tier;
    r.outSides[i] = 0;
    const b =
      r.outMix && r.outAward[i]
        ? outlands.filter((h) => h.i !== i && r.outAward[h.i])
        : [];
    r.outSigil[i] = b.length
      ? 1 + b[Math.floor(seaRandom(r.outRun + 931, i) * b.length)].i
      : 0;
  }
  if (stage === 1 && outWays[way - 1]) r.outSides[i] = way;
  if (stage === 1 && !r.outSides[i]) return outDetail(i);
  const branch = trial ? 0 : r.outSides[i];
  const extra = trial ? -1 : r.outSigil[i] - 1;
  const seed = 119 * i + 37 * r.outAward[i] + tier * 632 + 101 * stage;
  const task =
    stage === 2
      ? 8
      : stage === 0
        ? (q.task + (r.outAward[i] ? r.outAward[i] % 8 : 0)) % 8
        : (q.task + [0, 3, 5, 7][branch] + r.outAward[i]) % 8;
  saveWorld();
  const last = W.out?.last || {
    zone: r.zone,
    x: r.x,
    y: r.y,
    hpRatio: r.hpRatio,
    afk: r.afk,
  };
  if (!trial) {
    r.outIndex = i;
    r.outTier = tier;
  }
  newMap(
    "outlands",
    q.name + " · " + (trial ? "試戰" : ["前哨", "深入", "決戰"][stage]),
    q.art,
    p.lv,
    stage === 2 ? 747 : 395,
    694,
  );
  const v = (W.out = {
    i,
    q,
    stage,
    tier,
    trial,
    branch,
    extra,
    last,
    task,
    seed,
    at: 0,
    next: 3,
    total: 0,
    count: 0,
    kills: 0,
    elites: 0,
    missed: 0,
    hold: 0,
    fail: 0,
    hit: 0,
    exposure: 0,
    first: 1,
    points: [],
    order: 0,
    cart: null,
    sound: 0,
    goal: null,
    carrying: 0,
    blades: [],
    over: false,
    cd: [0, 0, 0],
    hazards: [],
    strike: 1.4,
    pattern: 0,
    escape: null,
    until: 0,
    boss: null,
    phase: 0,
    assist: 3,
    terrain: 5,
    time: stage === 2 ? 196 : 140,
    enemyScale: [1, 1.27, 1.54][tier] * (1 + q.c * 0.076),
    heroBase: 0,
  });
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  v.heroBase = a.atk;
  worldArt("odysseyFoe" + q.c);
  worldArt("odysseyKing" + q.c);
  if (!trial) worldArt("odysseyGear" + q.c);
  if (extra >= 0) worldArt("odysseyKing" + outlands[extra].c);
  r.afk = r.outAuto;
  keys.clear();
  $("counter").hidden = false;
  const spots = [
    [719, 425],
    [1110, 897],
    [1680, 571],
  ];
  if (task === 0 || task === 3 || task === 6) {
    v.points = spots.map(([x, y], idx) => ({
      x: x + 65 * Math.sin(i * 2 + idx),
      y: y + 75 * Math.cos(i * 5 + idx),
      idx,
      value: 0,
    }));
    if (task === 3)
      for (let u of v.points) {
        u.guard = outEnemy(v, u.x, u.y, "gate");
        u.guard.mark = u.idx;
      }
    outWave(v, 7);
  } else if (task === 1) {
    v.cart = {
      x: 428,
      y: 700,
      hp: a.hp * 2.1,
      max: a.hp * 2.1,
      dir: 1,
      face: 1,
      walk: true,
    };
    outWave(v, 6);
  } else if (task === 2) {
    v.points = [
      { x: 1424, y: 442 },
      { x: 1798, y: 849 },
    ];
    outWave(v, 9);
  } else if (task === 4) {
    v.holdPoint = { x: 1132, y: 664 };
    outWave(v, 6);
  } else if (task === 5) {
    for (let [x, y] of [
      [871, 974],
      [1721, 427],
      [1612, 901],
      [747, 490],
    ])
      outEnemy(v, x, y, "chief");
    outWave(v, 5);
  } else if (task === 7) {
    v.next = 0.2;
    W.hero.x = 1000;
    outWave(v, 3);
  } else {
    v.boss = outEnemy(v, 1511, 660, "king");
    W.target = r.afk ? v.boss : null;
    v.next = 12;
    v.terrain = 10;
  }
  announce(task === 8 ? q.boss : outMissions[task][0]);
  updateWorldUI(true);
  save();
}
function outEnemy(v, x, y, role = "rank") {
  const high = role === "king",
    elite = role !== "rank",
    a = W.stats;
  let m = spawn(x, y, v.q.j, elite, high);
  m.frontier = 1;
  m.role = role;
  const title = {
    gate: "陣眼",
    chief: "旗官",
    runner: "糧隊",
    guard: "親衛",
    rank: "",
    king: "",
  };
  m.name = high ? v.q.boss : (title[role] ? title[role] + " · " : "") + v.q.mob;
  const scale = high
    ? (v.branch === 1 ? 0.8 : v.branch === 3 ? 1.19 : 1) *
      (v.extra >= 0 ? 1.16 : 1)
    : 1;
  let pace = high
    ? 739 + v.q.c * 82
    : role === "gate"
      ? 133
      : role === "chief"
        ? 111
        : role === "runner"
          ? 43
          : role === "guard"
            ? 25
            : 6.9;
  // Build strength matters, but a practice fight remains playable at level one.
  const reference = v.trial
    ? a.atk
    : clamp(p.lv * 7600 * (1 + v.q.c * 0.24), a.atk * 0.72, a.atk * 1.37);
  const unit = Math.round(0.64 * a.atk + 0.36 * reference);
  m.hp = m.max = Math.ceil(unit * pace * v.enemyScale * scale);
  m.atk = Math.ceil(
    a.hp * (high ? 0.066 : elite ? 0.032 : 0.018) * v.enemyScale,
  );
  m.cd = 1.1;
  m.speed =
    role === "runner" ? 115 + v.tier * 27 : high ? 127 : elite ? 142 : 159;
  m.ranged =
    role === "guard" ||
    (role === "rank" && (v.count + v.q.j) % 3 === 0) ||
    (high && [1, 3, 5].includes(v.q.j));
  v.count++;
  return m;
}
function outWave(v, n = 4) {
  const active = W.mobs.filter((m) => m.alive).length;
  if (active > 17) return;
  const at = v.cart || v.holdPoint || v.boss || W.hero;
  for (let j = 0; j < n; j++) {
    const t = (v.count % 51) * 1.971 + v.at * 0.551,
      d = (v.holdPoint ? 460 : 296) + j * 23;
    const x = clamp(at.x + Math.cos(t) * d, 230, 2030),
      y = clamp(at.y + Math.sin(t) * d * 0.71, 326, 1055);
    outEnemy(v, x, y, v.boss ? "guard" : "rank");
  }
}
function outDamage(m, d) {
  const v = W.out;
  if (!v || v.over) return 0;
  if (m.role === "gate" && m.mark !== v.total) return 0;
  if (m.boss) {
    const age = v.at;
    if (
      v.cage &&
      v.at < v.cage.expires &&
      v.at > v.cage.start &&
      !v.cage.broken
    )
      d *= v.branch === 1 ? 0.59 : 0.19;
    d = Math.min(d, Math.ceil(m.max * 0.021));
    // The boss must have time to complete one full sequence even with an old, very strong loadout.
    if (age < 7) d = Math.min(d, Math.max(0, m.hp - Math.ceil(m.max * 0.17)));
  }
  if (m.role === "chief" || m.role === "runner" || m.role === "gate")
    d = Math.min(d, Math.ceil(m.max * 0.113));
  return Math.max(0, Math.round(d));
}
function outDead(m) {
  const v = W.out;
  if (!v || v.over) return;
  if (m.boss) return;
  v.kills++;
  if (m.elite) v.elites++;
  if (m.role === "gate" || m.role === "chief" || m.role === "runner") {
    v.total++;
    pop(
      m,
      ["陣已破", "奪旗", "截獲"][["gate", "chief", "runner"].indexOf(m.role)],
      "#ffe6a9",
    );
    if (m.role === "gate") W.target = null;
  }
}
function outThink(m, dt) {
  const v = W.out;
  if (!v || !m.alive) return;
  m.hit = Math.max(0, (m.hit || 0) - dt);
  m.swing -= dt;
  m.cd -= dt;
  if ((m.stun -= dt) > 0 && !m.boss && m.role !== "gate") return;
  if (m.role === "runner") {
    walkW(m, { x: 178, y: m.home.y }, m.speed, dt);
    if (m.x < 234) {
      m.alive = false;
      v.missed++;
      pop(m, "糧隊逃脫", "#ff9979");
    }
    return;
  }
  if (m.role === "gate" && m.mark !== v.total) return;
  const h = W.hero,
    q = v.cart && distance(m, v.cart) < distance(m, h) + 60 ? v.cart : h;
  const d = distance(m, q),
    reach = m.ranged ? 257 : m.boss ? 116 : 68;
  if (!m.boss && !v.cart && !v.holdPoint && d > 540 && m.hp === m.max) return;
  if (d > reach) {
    if (m.role !== "gate" && (!v.cage || !m.boss || v.cage.broken))
      walkW(m, q, m.speed, dt);
  } else if (m.cd <= 0) {
    m.cd = m.boss ? 1.25 - v.phase * 0.12 : m.ranged ? 2.05 : 1.56;
    m.swing = 0.19;
    if (m.ranged)
      fxW("shot", m.x, m.y - 69, { tx: q.x, ty: q.y - 39, c: "#fb996d" }, 0.28);
    if (q === h) hurt(m.atk);
    else q.hp -= m.atk;
  }
}
function outPoint(v) {
  if (v.task === 0) return v.points[v.total];
  if (v.task === 1) return v.cart;
  if (v.task === 2) return v.carrying ? { x: 399, y: 690 } : v.points[v.total];
  if (v.task === 4) return v.holdPoint;
  if (v.task === 6)
    return v.total < 3 ? v.points[v.total] : { x: 1914, y: 702 };
  if (v.task === 7 && !W.mobs.some((m) => m.alive && m.role === "runner"))
    return { x: 1458, y: 664 };
  return null;
}
function outAim(v) {
  if (v.boss?.alive) return v.boss;
  if (v.task === 3) return v.points[v.total]?.guard;
  const h = W.hero,
    live = W.mobs.filter((m) => m.alive);
  if (v.task === 5)
    return nearest(
      h,
      live.filter((m) => m.role === "chief"),
    );
  if (v.task === 7)
    return (
      live.filter((m) => m.role === "runner").sort((x, y) => x.x - y.x)[0] ||
      null
    );
  return nearest(h, live);
}
function outPilot(dt) {
  const v = W.out,
    h = W.hero;
  if (!v) return;
  if (!p.r.afk || W.manual > 0 || W.jump) {
    v.walk = false;
    return;
  }
  const a = outAvoid(v, h);
  if (
    v.cd[1] <= 0 &&
    (h.hp < W.stats.hp * 0.52 ||
      v.cart?.hp < v.cart?.max * 0.64 ||
      (v.task === 6 && v.total < 3 && distance(v.points[v.total], h) < 98))
  )
    outKey(1);
  if (v.cd[2] <= 0 && W.mobs.some((m) => m.alive && distance(h, m) < 430))
    outKey(2);
  if (a) {
    v.walk = true;
    W.to = a;
    W.target = null;
    if (distance(h, a) > 298 && v.cd[0] <= 0) outKey(0);
    return;
  }
  const q = outPoint(v),
    d = q ? distance(h, q) : 0;
  const onward = q && d > (v.task === 1 ? 127 : v.task === 4 ? 151 : 64);
  v.walk = !!q;
  if (onward) {
    W.to = q;
    W.target = null;
    if (d > 586 && v.cd[0] <= 0) outKey(0);
    return;
  }
  W.to = null;
  const m = outAim(v);
  if (m?.alive && (!q || distance(h, m) < W.stats.range + 26)) W.target = m;
  else W.target = null;
}
function outKey(k) {
  const v = W.out,
    h = W.hero;
  if (!v || v.over || W.clear || menu || v.cd[k] > 0 || k < 0 || k > 2) return;
  const a = W.stats;
  if (k === 0) {
    const angle = Math.atan2(
      (W.target?.y ?? h.y) - h.y,
      (W.target?.x ?? h.x + 150 * h.face) - h.x,
    );
    const to = W.to ||
      outPoint(v) ||
      W.target || {
        x: h.x + 320 * Math.cos(angle),
        y: h.y + 320 * Math.sin(angle),
      };
    const dx = to.x - h.x,
      dy = to.y - h.y,
      d = Math.hypot(dx, dy) || 1;
    h.x = clamp(h.x + dx * Math.min(1, 395 / d), 180, 2115);
    h.y = clamp(h.y + dy * Math.min(1, 395 / d), 280, 1080);
    fxW("halo", h.x, h.y, { r: 137, c: "#76ffee" });
    W.shield = Math.max(0.35, W.shield);
    v.cd[0] = 6.42;
  } else if (k === 1) {
    h.hp = Math.min(a.hp, h.hp + a.hp * 0.29);
    W.shield = Math.max(3.2, W.shield);
    if (v.cart) v.cart.hp = Math.min(v.cart.max, v.cart.hp + v.cart.max * 0.22);
    if (v.task === 6 && v.total < 3) {
      const q = v.points[v.total];
      if (distance(q, h) < 116) q.value = Math.min(q.value + 1.5, 3);
    }
    fxW("halo", h.x, h.y, { r: 215, c: "#75fc9a" });
    v.cd[1] = 15;
  } else {
    const near = W.mobs.filter((m) => m.alive && distance(m, h) < 486);
    if (!near.length) return;
    for (let m of near) {
      if (!m.boss) m.stun = 2.6;
      deal(m, a.atk * (m.boss ? 21 : 14), false);
      fxW("bolt", m.x, m.y, { c: "#ffb75c" }, 0.5);
    }
    v.cd[2] = 9.5;
  }
}
function outStep(dt) {
  const v = W.out,
    h = W.hero;
  if (!v || v.over) return;
  v.at += dt;
  v.cd = v.cd.map((x) => Math.max(0, x - dt));
  v.sound -= dt;
  if (v.boss && !v.boss.alive) return outFinish(true);
  if (v.at > v.time || v.cart?.hp <= 0 || v.missed >= 3)
    return outFinish(false);
  v.goal = outPoint(v);
  W.mobs = W.mobs.filter((m) => m.alive);
  const q = v.goal;
  if (v.task === 0 && q && distance(q, h) < 104) {
    q.value += dt;
    if (q.value >= 4) {
      v.total++;
      fxW("halo", q.x, q.y, { r: 121, c: "#8effc2" });
    }
  }
  if (v.task === 1) {
    const c = v.cart;
    if (distance(c, h) < 242) {
      c.x += dt * (57 - v.tier * 3);
      c.y = 665 + 184 * Math.sin((c.x - 410) * 0.005);
    }
    if (c.x > 1875) return outFinish(true);
  }
  if (v.task === 2 && q && distance(q, h) < 105) {
    if (v.carrying) {
      v.total++;
      v.carrying = 0;
      pop(h, "物資入營", "#98ffd6");
    } else {
      v.carrying = 1;
      pop(h, "送返西營", "#ffe8ac");
    }
  }
  if (v.task === 4) {
    const here = distance(h, q) <= 195,
      inside = W.mobs.some((m) => distance(m, q) < 146);
    if (here) v.hold += dt * (inside ? 0.12 : 1);
    if (v.hold >= 24) return outFinish(true);
  }
  if (v.task === 6 && q && distance(h, q) < 116) {
    if (v.total === 3) return outFinish(true);
    if (!q.warned) {
      q.warned = true;
      outEnemy(
        v,
        clamp(q.x + 266, 253, 2010),
        clamp(q.y + 126, 352, 1000),
        "guard",
      );
      outEnemy(
        v,
        clamp(q.x - 244, 253, 2010),
        clamp(q.y - 192, 352, 1000),
        "guard",
      );
    }
    q.value += dt;
    if (q.value >= 3) {
      v.total++;
      pop(q, "得救", "#76ffd0");
      fxW("halo", q.x, q.y, { r: 120, c: "#9ce492" });
    }
  }
  if (
    !v.boss &&
    v.total >= [3, Infinity, 2, 3, Infinity, 4, Infinity, 3][v.task]
  )
    return outFinish(true);
  if (v.at >= v.next) {
    if (v.task === 7) {
      const y = [470, 889, 672][v.order++ % 3];
      outEnemy(v, 1974, y, "runner");
      v.next = v.at + 6.7;
    } else {
      outWave(v, v.boss ? 2 : v.task === 1 || v.task === 4 ? 4 : 3);
      v.next = v.at + (v.boss ? 16 : v.task === 4 ? 7.25 : 5.7);
    }
  }
  outWeather(v, dt);
  if (v.boss) outBattle(v, dt);
}
