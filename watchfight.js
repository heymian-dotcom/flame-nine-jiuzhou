"use strict";
function watchFlash(a, q, col, r = 42, life = 0.38) {
  a.dust.push({ x: q.x, y: q.y, col, r, t: life, life });
}
function watchEnemy(a, id, path, dir = 0, support = false) {
  const route = a.paths[path],
    q = watchPoint(route, dir),
    boss = id === 6;
  const base = boss
    ? [a.h.boss, 1350 + 99 * a.i, 48, 25, 80, 1.78]
    : watchSoldiers[id];
  const max = Math.round(
    base[1] *
      (1 + 0.042 * a.i + 0.135 * (a.stage - 1)) *
      (1 + 0.54 * a.k) *
      (support ? 0.72 : 1),
  );
  const s = {
    ...q,
    route,
    path,
    d: dir,
    id,
    boss,
    max,
    hp: max,
    damage: base[3],
    pay: support ? 3 : base[4],
    size: base[5],
    speed: base[2] * (1 + 0.043 * a.k),
    priority: 0,
    slow: 0,
    pin: 0,
    ward: 0,
    rush: 0,
    hit: 0,
    call: id === 4 ? 3 : 5.3,
    seq: 0,
    bob: Math.random() * 6,
    age: 0,
  };
  a.units.push(s);
  if (boss) {
    a.king = s;
    watchSay(a, a.h.boss + " · " + a.h.move, 3.1);
    tone(339, 113, 0.43);
  }
  return s;
}
function watchInjure(a, e, v) {
  if (e.hp <= 0 || !Number.isFinite(v)) return;
  const d = Math.max(1, Math.round(v * (e.ward > 0 ? 0.34 : 1)));
  e.hp -= d;
  e.hit = 0.11;
  if (e.hp > 0) return;
  a.coins += e.pay;
  a.won++;
  a.earned += e.pay;
  watchFlash(a, e, e.boss ? "#fff3a5" : "#ffbf7b", e.boss ? 135 : 45);
  if (a.focus === e) a.focus = null;
  if (e.boss) {
    a.king = null;
    a.down++;
    watchSay(a, "擊退 " + a.h.boss);
    tone(311, 799, 0.5);
  }
}
function watchSurge(a, b) {
  const idx = a.i === 11 ? [6, 4, 0, 7][b.seq % 4] : a.i;
  const allies = a.units.filter((u) => u.hp > 0 && distance(b, u) < 352);
  const towers = a.pads
    .filter((u) => u.type >= 0 && u.mute <= 0)
    .sort((v, w) => distance(v, b) - distance(w, b));
  b.seq++;
  b.call = 7.45 - 0.47 * a.k;
  if (idx === 0) {
    for (let v of allies) v.rush = 3.1;
  }
  if ([1, 4, 7, 8].includes(idx)) {
    const kind = idx === 1 ? 1 : idx === 4 ? 2 : idx === 7 ? 5 : 3;
    for (let j = 0; j < (idx === 7 ? 1 : 2); j++)
      watchEnemy(
        a,
        kind,
        b.path,
        Math.min(b.d + 45 * (j + 1), b.route.len - 35),
        true,
      );
  }
  if (idx === 2) b.ward = 3.8;
  if (idx === 3 || idx === 10) {
    const u = idx === 3 ? towers[0] : towers.at(-1);
    if (u) {
      u.mute = idx === 3 ? 4 : 5;
      watchFlash(a, u, "#6ad9ff", 68);
    }
  }
  if (idx === 5) b.d += 153;
  if (idx === 6)
    for (let v of allies) v.hp = Math.min(v.max, v.hp + 0.075 * v.max);
  if (idx === 9) {
    a.hp--;
    a.light = 0.5;
    watchFlash(a, watchPoint(b.route, b.route.len), "#ff7046", 95);
  }
  watchSay(
    a,
    [
      "戰群奔騰",
      "輕騎援兵",
      "鐵鉗護體",
      "燈熄",
      "鐵甲增援",
      "飛撲",
      "潮生",
      "衝城",
      "飛瓷",
      "熔岩襲城",
      "封冰",
    ][idx],
    1.3,
  );
  watchFlash(a, b, "#ff916f", 137, 0.68);
}
function watchCommand(j) {
  const a = W.watch;
  if (!a || a.closed || menu || a.cool[j] > 0 || !a.stage || a.until > 0)
    return;
  const enemies = a.units
    .filter((v) => v.hp > 0)
    .sort((u, w) => u.priority - w.priority);
  const leader = a.focus?.hp > 0 ? a.focus : enemies[0];
  if (!leader) return;
  if (j === 0) {
    const d = 1 + 0.1 * p.r.watchTactics[0];
    if (enemies.length === 1 && leader.boss) watchInjure(a, leader, 353 * d);
    else for (let e of enemies) watchInjure(a, e, (e.boss ? 245 : 150) * d);
    a.cool[0] = 26;
    a.burst = 0.74;
    watchSay(a, "火牛奔陣　·　全路點火");
    tone(572, 104, 0.31);
  }
  if (j === 1) {
    a.cool[1] = 19;
    let life = 4.1 + p.r.watchTactics[1] * 0.5;
    a.stun = { x: leader.x, y: leader.y, r: 151, t: life, clock: 0.4 };
    watchSay(a, "同袍斷後　·　封鎖前路");
    tone(311, 651, 0.29);
  }
}
function watchAutoBuild(a) {
  // Prefer bends covering more than one route. An early crossbow covers hawks.
  const need = [
    0,
    a.i === 0 || a.i === 2 ? 1 : 4,
    0,
    2,
    4,
    a.i % 2 ? 0 : 1,
    3,
    0,
    4,
    a.i === 9 ? 5 : 2,
    0,
    1,
    0,
  ];
  for (let tries = 0; tries < 22; tries++) {
    const built = a.pads.filter((u) => u.type >= 0);
    const free = a.pads.filter((u) => u.type < 0);
    let len = built.length,
      t = need[len];
    const order = built
      .filter(
        (u) => u.rank < 3 && ((u.type !== 5 && u.type !== 3) || u.rank < 2),
      )
      .sort((v, w) => (v.rank - w.rank) * 10 + w.quality - v.quality);
    const up = order[0];
    if (
      up &&
      ((len >= 4 && up.rank === 1) ||
        (len >= 7 && up.rank === 2) ||
        !free.length)
    ) {
      if (watchUpgrade(a, up)) continue;
      if (!free.length || watchCost(up) < 114) break;
    }
    if (!free.length) break;
    let site = free[0];
    if (t === 3 || t === 5) {
      const value = (q) =>
        built.filter((u) => u.type !== 3 && distance(u, q) < 226).length +
        q.quality * 0.05;
      for (let v of free) if (value(v) > value(site)) site = v;
      if (value(site) < 1.1) t = 4;
    }
    if (!watchBuild(a, site, t, false)) break;
  }
}
function watchPilot(a) {
  if (a.autoPulse > 0) return;
  a.autoPulse = 0.68 + 0.11 * a.k;
  watchAutoBuild(a);
  const prev = a.units
    .filter((e) => e.hp > 0)
    .sort((u, v) => u.priority - v.priority);
  let z = prev[0];
  if (!z) return;
  if (
    !a.cool[0] &&
    (prev.length >= 5 ||
      (a.king && prev.length > 1) ||
      z.priority < 2.1 ||
      (a.king && z.priority < 8))
  )
    watchCommand(0);
  if (
    !a.cool[1] &&
    ((z.priority < 5 && z.d > 0) || (a.king === z && z.d / z.route.len > 0.35))
  )
    watchCommand(1);
}
function watchWalk(a, e, dt) {
  if (e.hp <= 0) return;
  e.age += dt;
  e.ward -= dt;
  e.slow -= dt;
  e.rush -= dt;
  e.hit -= dt;
  e.call -= dt;
  if (e.boss && e.call <= 0) watchSurge(a, e);
  if (e.id === 4 && e.call <= 0) {
    e.call = 4.9;
    for (let m of a.units)
      if (m !== e && m.hp > 0 && distance(e, m) < 168)
        m.hp = Math.min(m.max, m.hp + 0.18 * m.max * (m.boss ? 0.12 : 1));
    watchFlash(a, e, "#99ffb7", 117);
  }
  const blocked = a.stun && distance(e, a.stun) < a.stun.r;
  const speed =
    e.speed *
    (e.rush > 0 ? 1.52 : 1) *
    (e.slow > 0 ? (e.boss || e.id === 5 ? 0.78 : 0.5) : 1) *
    (blocked ? (e.boss ? 0.49 : e.id === 3 ? 0.88 : 0.14) : 1);
  e.priority = (e.route.len - e.d) / e.speed;
  e.d += speed * dt;
  Object.assign(e, watchPoint(e.route, e.d));
  if (e.d >= e.route.len) {
    a.hp = Math.max(0, a.hp - e.damage);
    a.light = 0.34;
    watchFlash(a, e, "#f25848", 56);
    e.hp = 0;
    if (e === a.focus) a.focus = null;
  }
}
function watchTowerStep(a, u, dt) {
  if (u.type < 0) return;
  u.focus -= dt;
  u.mute -= dt;
  if (u.mute > 0 || u.type === 3) return;
  u.cool -= dt;
  if (u.cool > 0) return;
  const t = u.type,
    r = u.rank,
    range = watchReach(a, u),
    pwr = watchPower(u) * watchBoost(a, u);
  if (t === 5) {
    if (a.hp < a.start) {
      a.hp = Math.min(a.start, a.hp + r);
      u.cool = 16 - p.r.watchHeights[5] * 0.5;
      watchFlash(a, u, "#99ffb2", 135);
    }
    return;
  }
  let list = a.units
    .filter(
      (e) => e.hp > 0 && distance(e, u) < range && (t !== 1 || e.id !== 3),
    )
    .sort((v, w) => v.priority - w.priority);
  if (!list.length) return;
  const e = a.focus && list.includes(a.focus) ? a.focus : list[0],
    b = watchTowers[t];
  u.cool = b[4];
  u.focus = 0.2;
  function shot(v, d, s = u) {
    const v1 =
      d * (t === 0 && v.id === 3 ? 2 : t === 0 && v.id === 2 ? 0.4 : 1);
    const y = s === u ? s.y - 41 : s.y - 26;
    u.total += Math.round(Math.min(v.hp, v1));
    a.shots.push({
      x: s.x,
      y,
      tx: v.x,
      ty: v.y - 21,
      t: t === 1 ? 0.31 : 0.23,
      max: t === 1 ? 0.31 : 0.23,
      type: t,
      col: b[6],
    });
    watchInjure(a, v, v1);
  }
  shot(e, pwr);
  if (t === 1 || t === 2) {
    for (let v of a.units) {
      if (
        v.hp <= 0 ||
        distance(v, e) > (t === 1 ? 120 : 88) ||
        (t === 1 && v.id === 3)
      )
        continue;
      if (t === 2) v.slow = 2 + 0.35 * r;
      if (v !== e) watchInjure(a, v, pwr * (t === 1 ? 0.84 : 0.53));
    }
    watchFlash(a, e, b[6], t === 1 ? 112 : 77, t === 1 ? 0.4 : 0.52);
  }
  if (t === 4) {
    const hit = new Set([e]);
    let prev = e;
    for (let j = 0; j < 2; j++) {
      let x = list
        .filter((z) => !hit.has(z) && z.hp > 0)
        .sort((v, w) => distance(prev, v) - distance(prev, w))[0];
      if (!x) break;
      shot(x, pwr * (j ? 0.64 : 0.8), prev);
      prev = x;
      hit.add(x);
    }
  }
}
function watchCycle(a, dt) {
  a.t += dt;
  a.tick++;
  a.light -= dt;
  a.burst -= dt;
  if (a.autoPulse > 0) a.autoPulse -= dt;
  a.cool = a.cool.map((v) => Math.max(0, v - dt));
  if (a.stun) {
    let z = a.stun;
    z.t -= dt;
    z.clock -= dt;
    if (z.clock < 0) {
      z.clock = 0.74;
      for (let e of a.units)
        if (e.hp > 0 && distance(z, e) < z.r) watchInjure(a, e, 29);
    }
    if (z.t <= 0) a.stun = null;
  }
  if (a.until > 0) {
    a.until -= dt;
    if (a.until <= 0) startWave(a);
  }
  if (a.stage > 0 && a.remaining > 0) {
    a.clock -= dt;
    if (a.clock <= 0) {
      let v = a.rounds[a.stage - 1][a.turn++];
      a.remaining--;
      a.clock += Math.max(0.64, 1.17 - 0.042 * a.stage - 0.051 * a.k);
      watchEnemy(a, v.id, v.path);
    }
  }
  for (let e of a.units) watchWalk(a, e, dt);
  if (a.auto) watchPilot(a);
  for (let u of a.pads) watchTowerStep(a, u, dt);
  a.units = a.units.filter((e) => e.hp > 0);
  if (a.hp <= 0) return watchFinish(false);
  if (a.stage && a.until <= 0 && !a.remaining && !a.units.length) {
    if (a.stage >= a.cap) return watchFinish(a.down > 0);
    a.until = 4.5;
    watchSay(a, "守住第 " + a.stage + " 波　·　提前迎戰可以加軍資", 2.3);
  }
}
function watchStep(dt) {
  let a = W.watch;
  if (!a || a.closed) return;
  a.shout -= dt;
  a.shots = a.shots.filter((x) => (x.t -= dt * a.speed) > 0);
  a.dust = a.dust.filter((x) => (x.t -= dt * a.speed) > 0);
  if (!a.prep) for (let k = 0; k < a.speed && !a.closed; k++) watchCycle(a, dt);
}
