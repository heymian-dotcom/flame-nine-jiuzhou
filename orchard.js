"use strict";
function startKin(trial = false) {
  const r = p.r,
    i = r.kinSpecies,
    t = r.kinTier,
    z = clanGuardians[i];
  if (!z || game || (!trial && (r.guild < 1 || p.lv < 20))) return;
  kinRefresh();
  saveWorld();
  let last = W.hall?.last ||
    W.citadel?.last || {
      zone: r.zone,
      x: r.x,
      y: r.y,
      hpRatio: r.hpRatio,
      afk: r.afk,
    };
  newMap(
    "hall",
    "家族果園 · " + (trial ? "練習 · 敵人隨能力調整" : kinTierNames[t]),
    "orchard0",
    20+i*42,
    920,
    655,
  );
  const v = (W.hall = {
    kin: true,
    i,
    tier: t,
    stage: 4,
    path: 1,
    trial,
    last,
    mode: 8,
    bonus: kinStepName(),
    fed: r.kinFed,
    omen: 3,
    buff: Array(8).fill(0),
    team: true,
    timer: 0,
    exit: null,
    time: 252,
    marks: [],
    shift: 0,
    lost: 0,
    kill: 0,
    cycle: 0,
    boss: null,
    warning: null,
    success: 0,
    stumble: 0,
    stop: 0,
    ready: [0, 0, 0],
    closed: false,
    order: 0,
    next: 10,
    pulse: 5,
    select: null,
    guard: 0,
    ward: null,
    mates: [],
    phase: null,
    contribution: 0,
    treeLost: 0,
  });
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  r.afk = true;
  worldArt("clanLords0");
  worldArt("hatchling0");
  worldArt("guards0");
  v.ward = { x: 752, y: 663, hp: a.hp * 3.24, max: a.hp * 3.24 };
  v.mates = Array.from({ length: 6 }, (_, j) => ({
    ...discPoint((tau * j) / 6, 178, v.ward),
    j,
    cd: 0.21 * j,
    face: 1,
    hp: a.hp * 0.76,
    max: a.hp * 0.76,
    back: 0,
    stride: 0,
  }));
  let b = (v.boss = hallGuard(1494, 654, "master"));
  W.target = W.enemy = b;
  b.name = z.boss;
  const base=trial?a:region80(W.lv);
  b.max=b.hp=Math.ceil(base.atk*[211,311,431][t]);
  b.atk = base.hp * [0.065, 0.082, 0.103][t];
  keys.clear();
  $("counter").hidden = false;
  announce(z.boss);
  note(z.move + "　·　點任務睇戰法");
  updateWorldUI(true);
  save();
}
function kinEnemy(u, dt) {
  const v = W.hall,
    a = v.phase,
    h = W.hero,
    w = v.ward;
  u.hit = Math.max(0, u.hit - dt);
  u.swing -= dt;
  u.cd -= dt;
  u.stun -= dt;
  if (u.stun > 0 || u.structure) return;
  if (u === v.boss) {
    if (a || v.stop > 0) return;
    const d = distance(u, h);
    u.face = h.x > u.x ? 1 : -1;
    if (d > 169) walkW(u, h, 137, dt);
    else if (u.cd <= 0) {
      u.cd = 1.52;
      u.swing = 0.23;
      hurt(u.atk);
      for (let m of v.mates)
        if (!m.back && distance(m, u) < 245) m.hp -= u.atk * 0.71;
    }
    return;
  }
  if (!a) return;
  if (u.carrier) {
    walkW(u, u.goal, u.speed, dt);
    if (distance(u, u.goal) < 41) {
      u.alive = false;
      a.loss++;
      pop(u, "偷走軍糧", "#ff8665");
    }
    return;
  }
  const target = a.healer || w;
  let soldier = nearest(
    u,
    v.mates.filter((m) => !m.back),
  );
  let aim =
    distance(u, h) < 102
      ? h
      : soldier && distance(soldier, u) < 88
        ? soldier
        : target;
  if (distance(u, aim) > 82) walkW(u, aim, u.speed, dt);
  else if (u.cd <= 0) {
    u.cd = 1.24;
    u.swing = 0.18;
    if(aim===h){if(u.boss||u.elite)warning80(u,u.atk);else hurt(u.atk)}
    else if (aim !== target || v.guard <= 0) aim.hp -= u.atk;
  }
}
function kindred(i, rank = 1) {
  let v = W.hall,
    m = hallGuard(i.x, i.y, "guard"),
    a = v.trial?W.stats:region80(W.lv);
  m.name = "果園妖兵";
  m.kinMob = true;
  m.hp = m.max = Math.ceil(a.atk * rank * [2.82, 3.94, 5.1][v.tier]);
  m.atk = a.hp * [0.033, 0.046, 0.062][v.tier];
  m.speed = 119 + rank * 7;
  return m;
}
function orchardPhase(v) {
  let i = v.i,
    n = v.cycle,
    b = v.boss,
    w = v.ward;
  b.x = 1510;
  b.y = 638;
  let a = (v.phase = {
    n,
    sec: 0,
    loss: 0,
    spot: 0,
    hold: 0,
    army: [],
    alt: [],
    live: null,
    delay: 0,
    next: 0,
    limit: [18, 17, 20, 21, 15, 18][i] * [1.21, 1, 0.93][v.tier],
  });
  let ring = (j, total, r = 418) =>
    discPoint((tau * j) / total + n * 1.21, r, { x: 1230, y: 649 });
  if (i === 0)
    for (let j = 0; j < 9 + n * 3; j++)
      a.army.push(kindred(ring(j, 9 + n * 3), 1));
  if (i === 1 || i === 2) {
    for (let j = 0; j < 3 + (i === 2 ? n : 0); j++) {
      let m = kindred(
        ring(j, 3 + (i === 2 ? n : 0), 369),
        i === 2 ? 1.78 : 2.83,
      );
      m.structure = true;
      m.name = i === 2 ? "花影" : "毒根";
      a.army.push(m);
    }
    if (i === 2) a.live = pick(a.army);
  }
  if (i === 3) {
    a.healer = {
      x: 1730,
      y: n % 2 ? 861 : 410,
      hp: W.stats.hp * 1.36,
      max: W.stats.hp * 1.36,
    };
    for (let j = 0; j < 6 + n; j++) a.army.push(kindred(ring(j, 6 + n), 0.88));
  }
  if (i === 4) {
    for (let j = 0; j < 3; j++) {
      let m = kindred({ x: 776, y: 434 + j * 219 }, [2.45, 2.64, 2.92][n]);
      m.carrier = true;
      m.name = "偷糧賊";
      m.speed = 82 + 17 * v.tier + 6 * n;
      m.goal = { x: 1935, y: 409 + j * 237 };
      a.army.push(m);
    }
  }
  if (i === 5) {
    a.alt = [
      { x: 1395, y: 429 },
      { x: 1402, y: 920 },
      { x: 937, y: 686 },
    ];
    for (let j = 0; j < n; j++) a.alt.unshift(a.alt.pop());
    for (let j = 0; j < 5 + n * 2; j++)
      a.army.push(kindred(ring(j, 5 + n * 2), 1.1));
  }
  W.to = W.target = null;
  W.manual = 0;
  announce(clanGuardians[i].move);
  W.announceTime = 0.87;
  note(
    [
      "攔住穀賊",
      "斬斷毒根",
      "頭頂有花嘅先係真身",
      "護送青蘿返樹下",
      "攔截偷糧賊",
      "行到每座金圈守住",
    ][i],
    "#ffd47e",
  );
}
function kinAim(v, u = W.hero) {
  let a = v.phase;
  if (!a) return v.boss?.alive ? v.boss : null;
  if (a.live?.alive) return a.live;
  let targets = a.army.filter((m) => m.alive);
  if (v.i === 4) return targets.sort((m, n) => n.x - m.x)[0] || null;
  return nearest(v.i === 0 ? v.ward : v.i === 3 ? a.healer : u, targets);
}
function orchardGoal(v) {
  const a = v.phase;
  if (!a) return null;
  if (v.i === 5) return a.alt[a.spot];
  if (v.i === 3 && distance(W.hero, a.healer) > 139) return a.healer;
  return null;
}
function kinPilot(dt) {
  const v = W.hall,
    h = W.hero;
  if (!p.r.afk || !v || W.to || W.manual > 0.13) return;
  const a = v.phase,
    q = orchardGoal(v);
  if (v.tier === 0 && q) {
    if (distance(q, h) > 26) walkW(h, q, W.stats.speed, dt);
    W.manual = 0.075;
    W.target = null;
  } else if (!v.tier || !W.target?.alive || (v.phase && W.target === v.boss))
    W.target = kinAim(v);
  if (!v.tier) {
    if (
      v.ready[1] === 0 &&
      (h.hp < W.stats.hp * 0.62 ||
        v.ward.hp < v.ward.max * 0.82 ||
        (a?.healer && a.healer.hp < a.healer.max * 0.78))
    )
      kinCall(1);
    if (v.ready[0] === 0 && kinAim(v)) kinCall(0);
    if (v.ready[2] === 0 && a && a.sec > 0.6) kinCall(2);
  }
}
function kinCall(k) {
  let v = W.hall,
    h = W.hero;
  if (!v?.kin || v.closed || menu || v.ready[k] > 0) return;
  const a = v.phase,
    u = W.stats,
    w = v.ward,
    t = W.target?.alive && (!a || W.target !== v.boss) ? W.target : kinAim(v);
  if (k === 0) {
    if (!t) return;
    v.ready[0] = 5.6;
    v.select = t;
    v.order = 4.6;
    for (let f of v.mates)
      if (!f.back) {
        fxW(
          "shot",
          f.x,
          f.y - 36,
          { tx: t.x, ty: t.y - 27, c: "#ffbd68" },
          0.32,
        );
        deal(t, u.atk * 0.95, false);
      }
    pop(t, "合擊！", "#ffd480");
  }
  if (k === 1) {
    v.ready[1] = 12.1;
    v.guard = 4.78;
    w.hp = Math.min(w.max, w.hp + w.max * 0.179);
    h.hp = Math.min(u.hp, h.hp + u.hp * 0.184);
    if (a?.healer)
      a.healer.hp = Math.min(a.healer.max, a.healer.hp + a.healer.max * 0.35);
    for (let f of v.mates)
      if (!f.back) f.hp = Math.min(f.max, f.hp + f.max * 0.44);
    fxW("halo", w.x, w.y, { r: 244, c: "#7cffc8" }, 0.52);
    pop(w, "春回", "#a6ffbd");
  }
  if (k === 2) {
    v.ready[2] = 9.1;
    let q = orchardGoal(v) || t || w;
    for (let m of W.mobs)
      if (m.alive && (distance(m, q) < 522 || distance(m, w) < 303)) {
        if (!m.boss && !m.structure) m.stun = 2.7;
        fxW("bolt", m.x, m.y, { c: "#9be7ff" }, 0.34);
        deal(m, u.atk * 1.68, false);
      }
    pop(h, "震軍", "#bdfbff");
  }
}
function kinMate(v, f, dt) {
  const w = v.ward;
  if (f.hp <= 0 && !f.back) {
    f.back = 4.95;
    return;
  }
  if (f.back) {
    f.back = Math.max(0, f.back - dt);
    if (!f.back) {
      f.x = w.x + rand(-70, 70);
      f.y = w.y + rand(-70, 70);
      f.hp = f.max;
    }
    return;
  }
  f.cd -= dt;
  f.stride = Math.max(0, f.stride - dt);
  const tar = v.order > 0 && v.select?.alive ? v.select : kinAim(v, f);
  let ranged = f.j % 2 === 1;
  if (tar) {
    const s = distance(tar, f);
    f.face = tar.x > f.x ? 1 : -1;
    if (s > (ranged ? 273 : 97)) {
      const dest = discPoint((tau * f.j) / 6, ranged ? 180 : 62, tar);
      walkW(f, dest, 228, dt);
      f.stride = 0.13;
    } else if (f.cd <= 0) {
      f.cd = 1.07 + f.j * 0.035;
      if (ranged)
        fxW(
          "shot",
          f.x,
          f.y - 38,
          { tx: tar.x, ty: tar.y - 48, c: "#ffa768" },
          0.28,
        );
      else fxW("halo", f.x, f.y - 26, { r: 49, c: "#ffe5ac" }, 0.14);
      deal(
        tar,
        W.stats.atk * (0.345 + p.r.guild * 0.006 + (v.order > 0 ? 0.18 : 0)),
        false,
      );
    }
  } else {
    let q = discPoint((tau * f.j) / 6, 115, v.phase?.healer || w);
    if (distance(f, q) > 18) walkW(f, q, 201, dt);
  }
}
function breakKin(v, win) {
  const a = v.phase,
    b = v.boss,
    w = v.ward;
  for (let m of a.army) m.alive = false;
  v.cycle++;
  v.next = 11.6;
  v.phase = null;
  v.order = 0;
  v.select = null;
  W.target = b;
  W.to = null;
  W.manual = 0;
  if (win) {
    v.stop = 3.5;
    v.success++;
    w.hp = Math.min(w.max, w.hp + w.max * 0.072);
    W.shield = Math.max(W.shield, 2.21);
    pop(b, "破招 · 追擊", "#ffc672");
    tone(421, 812, 0.29);
  } else {
    v.stumble++;
    w.hp -= w.max * [0.15, 0.28, 0.39][v.tier];
    pop(w, "失守", "#ff846b");
    if ((v.stumble >= 2 && v.tier === 2) || w.hp <= 0) return finishKin(false);
  }
}
function kinTick(dt) {
  const v = W.hall,
    w = v.ward,
    b = v.boss,
    a = v.phase;
  if (v.closed) return;
  v.ready = v.ready.map((q) => Math.max(0, q - dt));
  v.timer += dt;
  v.pulse -= dt;
  v.next -= dt;
  v.stop -= dt;
  v.order -= dt;
  v.guard -= dt;
  if (v.timer >= v.time || W.hero.hp <= 0 || w.hp <= 0) return finishKin(false);
  if (v.exit === "won") return finishKin(true);
  for (let f of v.mates) kinMate(v, f, dt);
  if (!a) {
    if (
      v.cycle < 3 &&
      (v.next <= 0 || b.hp <= Math.ceil(b.max * [0.71, 0.405, 0.17][v.cycle]))
    )
      return orchardPhase(v);
    if (v.pulse <= 0 && v.stop <= 0) {
      v.pulse = 6.6;
      fxW("bolt", w.x, w.y, { c: "#ffb776" }, 0.44);
      if (v.guard <= 0) w.hp -= w.max * [0.018, 0.036, 0.053][v.tier];
    }
    return;
  }
  a.sec += dt;
  a.next -= dt;
  const i = v.i,
    alive = a.army.filter((m) => m.alive);
  if (i === 0 && !alive.length) return breakKin(v, true);
  if (i === 1) {
    if (!alive.length) return breakKin(v, true);
    if (v.guard <= 0)
      w.hp -= w.max * dt * alive.length * [0.003, 0.008, 0.011][v.tier];
    b.hp = Math.min(b.max, b.hp + dt * 0.0022 * b.max * alive.length);
  }
  if (i === 2) {
    if (!alive.length) return breakKin(v, true);
    if (!a.live.alive) {
      a.live = pick(alive);
      W.target = null;
    }
  }
  if (i === 3) {
    const u = a.healer;
    if (u.hp <= 0) return breakKin(v, false);
    if (distance(W.hero, u) < 278) walkW(u, w, 117, dt);
    if (distance(u, w) < 149) return breakKin(v, true);
    if (a.next <= 0 && a.sec > 5) {
      a.next = 4;
      for (let j = 0; j < 3; j++)
        a.army.push(kindred(discPoint((tau * j) / 3, 248, u), 0.83));
    }
  }
  if (i === 4) {
    if (a.loss >= 2) return breakKin(v, false);
    if (!alive.length) return breakKin(v, true);
  }
  if (i === 5) {
    const q = a.alt[a.spot];
    if (distance(q, W.hero) < 107) {
      a.hold += dt;
      if (a.hold >= 1.17) {
        fxW("halo", q.x, q.y, { r: 153, c: "#affdff" }, 0.44);
        a.hold = 0;
        a.spot++;
        if (a.spot >= 3) return breakKin(v, true);
      }
    }
  }
  if (a.sec >= a.limit) return breakKin(v, false);
}

function kinStatus(v) {
  let a = v.phase;
  if (!a) return "守園 " + v.success + "　失誤 " + v.stumble;
  const alive = a.army.filter((m) => m.alive).length;
  return [
    "穀賊剩 " + alive + " 個",
    "斬斷毒根　餘 " + alive,
    "打花影　餘 " + alive,
    "跟藥師返樹下",
    "救糧 · 走甩 " + a.loss + " 個",
    "亮星台　" + a.spot + " / 3",
  ][v.i];
}
function kinHud(v) {
  if (v.closed) return;
  let a = v.phase,
    w = v.ward;
  $("counter").classList.toggle("castNow", !!a);
  setWorld(
    "counter",
    "<strong>" +
      kinStatus(v) +
      '</strong><div class="chargeTrack"><i style="width:' +
      clamp((a ? 1 - a.sec / a.limit : 1 - v.timer / v.time) * 100, 0, 100) +
      '%"></i></div><div class="farStatus">桃樹 ' +
      Math.ceil((w.hp / w.max) * 100) +
      "%　·　" +
      (a ? (a.limit - a.sec).toFixed(1) : Math.ceil(v.time - v.timer)) +
      ' 秒</div><div class="counterChoices">' +
      ["Q 合擊", "E 春回", "R 震軍"]
        .map(
          (s, k) =>
            '<button onclick="hallAction(' +
            k +
            ')" ' +
            (v.ready[k] > 0 ? "disabled" : "") +
            ">" +
            (v.ready[k] > 0 ? Math.ceil(v.ready[k]) + " 秒" : s) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
}
function kinHelp(v) {
  let z = clanGuardians[v.i];
  modal(
    "kinHelp",
    z.boss,
    '<div class="schoolLine">' +
      kinIcon(v.i) +
      "<div><b>" +
      z.move +
      "</b><br><small>" +
      z.detail +
      "</small></div></div>" +
      "<p>同六位族人一齊保護桃樹。族人受傷倒地，五秒會返嚟。首領三次召喚期間唔受傷，要先應付機關。等時間用完，守唔住就扣桃樹氣血。</p>" +
      "<p>Q 合擊，全隊集火目標四秒。E 春回，補血同暫時保護桃樹、藥師。R 震軍，對目標附近同桃樹周圍一齊出招，震暈小怪。<br>守園開自動可以幫手走位同出號令，破邪同鎮妖請親自指揮。</p>",
    btn("撤退", "leaveKin(true)") + btn("繼續", "closePanel()", true),
  );
}
function paintKin(v) {
  let z = clanGuardians[v.i],
    w = v.ward,
    a = v.phase;
  if (v.guard > 0) oval(w.x, w.y, 180, 158, "#7fffda52", "#7effc4", 4);
  tile("prop1", 1, w.x, w.y - 4, 205);
  meter(w.x, w.y - 222, w.hp / w.max, 146, "#9bffc2");
  textW("家族桃樹", w.x, w.y - 236, 23, "#aeffb2");
  for (let f of v.mates)
    if (!f.back) {
      oval(f.x, f.y, 29, 8, "#170b0748");
      tile(
        "guards0",
        f.j,
        f.x,
        f.y + (f.stride > 0 ? Math.sin(W.time * 18 + f.j) * 3 : 1),
        76,
        f.face > 0,
      );
      meter(f.x, f.y - 87, f.hp / f.max, 49, "#95fec5");
    }
  if (a) {
    if (v.i === 1) {
      for (let m of a.army)
        if (m.alive) {
          c.beginPath();
          c.moveTo(w.x, w.y - 41);
          c.lineTo(m.x, m.y - 49);
          c.strokeStyle = "#74f4a9ab";
          c.lineWidth = 6;
          c.stroke();
        }
    }
    if (v.i === 2 && a.live?.alive) {
      tile("crops0", 3, a.live.x, a.live.y - 113, 70);
      oval(a.live.x, a.live.y, 80, 43, "#ffd86744", "#ebff88", 4);
      hallArrow(a.live);
    }
    if (a.healer) {
      let m = a.healer;
      oval(m.x, m.y, 199, 182, "#60dea526", "#60ffa7", 3);
      tile("people", 1, m.x, m.y + 3, 114, m.face > 0);
      meter(m.x, m.y - 127, m.hp / m.max, 110, "#b6ffc8");
      textW(
        distance(W.hero, m) > 277 ? "等緊你 · 青蘿" : "行緊 · 青蘿",
        m.x,
        m.y - 142,
        20,
        "#92ffa8",
      );
      hallArrow(m);
    }
    if (v.i === 4) {
      for (let m of a.army)
        if (m.alive) {
          tile("prop1", 3, m.x + 33, m.y - 31, 59);
          hallWordSpot(m.goal, "出口", "#ffa66a", 69);
        }
    }
    if (v.i === 5)
      for (let [j, m] of a.alt.entries()) {
        const active = j === a.spot;
        hallWordSpot(
          m,
          active
            ? "守住 " + Math.round((100 * a.hold) / 1.17) + "%"
            : j < a.spot
              ? "已亮"
              : "待命",
          active ? "#ffe37c" : j < a.spot ? "#99ffd1" : "#aea9e4",
          105,
          active,
        );
        if (active) hallArrow(m);
      }
  }
  if (v.stop > 0 && v.boss.alive)
    oval(v.boss.x, v.boss.y, 138, 85, "#ffea693e", "#ffdc78", 3);
}
function paintKinEnemy(m, size) {
  let v = W.hall,
    j = v.i;
  if (m === v.boss) tile("clanLords0", j, 0, 0, size * 1.52, m.face > 0);
  else if (v.i === 1) tile("crops0", 1, 0, 0, size * 1.39);
  else if (v.i === 2) tile("clanLords0", 2, 0, 0, size * 1.7);
  else tile("hatchling0", j, 0, 0, size * 1.28, m.face > 0);
}
function kinLoot(v) {
  let r = p.r,
    i = v.i,
    t = v.tier,
    s = v.bonus,
    j = i * 3 + t,
    z = clanGuardians[i];
  kinRefresh();
  const first = r.kinWeekWin < 3,
    dust = 4 + t * 3 + s * 4,
    amount = 1 + (s === 4 ? 1 : 0) + (t === 2 ? 1 : 0),
    xp = roomXP80(t),
    time = Math.max(1, Math.round(v.timer * 10)),
    silver = 2 + t + s;
  r.kinGift[i] += amount;
  r.kinVictories[j]++;
  r.kinBest[j] = Math.min(time, r.kinBest[j] || 1e9);
  r.kinFed = Math.max(0, r.kinFed - v.fed);
  r.kinWeekWin++;
  r.kinClears++;
  r.kinDust += dust;
  r.warCash += silver;
  r.contribution += 12 + t * 6 + s * 5;
  r.petFeed += 2 + t + s;
  if (first) {
    r.trailSoul += 2 + s;
    r.petSeal += 2;
  }
  p.kills += v.kill;
  experience(xp);
  record("guild");
  record("boss");
  record("clanLord");
  const loot =
    p.lv >= 860
      ? drop(11)
      : p.lv >= 360
        ? farReward(farIndex(), t !== 0, 2 + t)
        : drop(p.lv >= 220 ? 6 : p.lv >= 180 ? 5 : 4);
  addLoot(loot);
  if (r.autoEquip) wearBest();
  return (
    row(
      z.trophy + " +" + amount + "　·　獸靈砂 +" + dust,
      "御獸糧 +" + (2 + t + s),
    ) +
    row(
      "經驗 +" + num(paceXP(xp)) + "　·　軍餉 +" + silver,
      "家族貢獻 +" + (12 + t * 6 + s * 5),
    ) +
    (first
      ? row("本週第 " + r.kinWeekWin + " 勝 · 獸魂契 +2", "育獸石 +" + (2 + s))
      : "") +
    item(loot, "", "果園秘寶")
  );
}
function finishKin(win) {
  const v = W.hall,
    r = p.r;
  if (!v?.kin || v.closed) return;
  v.closed = true;
  W.clear = true;
  keys.clear();
  $("counter").hidden = true;
  let z = clanGuardians[v.i],
    s =
      '<div class="schoolLine">' +
      kinIcon(v.i) +
      "<div><b>" +
      z.boss +
      " · " +
      kinTierNames[v.tier] +
      "</b><br><small>桃樹 " +
      Math.max(0, Math.ceil((v.ward.hp / v.ward.max) * 100)) +
      "%　守住 " +
      v.success +
      " / 3　·　" +
      v.timer.toFixed(1) +
      " 秒</small></div></div>";
  if (win && !v.trial) s += kinLoot(v);
  if (v.trial) s += "<p>試戰唔扣靈氣，唔計獎勵。</p>";
  if (!win) {
    if (!v.trial) r.kinLoss++;
    s +=
      "<p>" +
      (v.ward.hp <= 0
        ? "桃樹倒下"
        : v.timer >= v.time
          ? "時間到"
          : v.stumble >= 2
            ? "失守兩次"
            : "氣血用盡") +
      "。" +
      z.detail +
      "靈氣已保留。</p>";
  }
  save();
  modal(
    win ? "kinWin" : "kinFail",
    win ? "果園大捷" : "暫時撤退",
    s,
    btn("回程", "leaveKin(true)") +
      (win && !v.trial ? btn("獸魂碑", "leaveKin();kinAlbum()", true) : "") +
      btn("再戰", "startKin(" + v.trial + ")", !win),
    false,
  );
}
function leaveKin(detail = false) {
  let v = W.hall;
  if (!v?.kin) return;
  let r = p.r,
    l = v.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) kinPanel();
}
