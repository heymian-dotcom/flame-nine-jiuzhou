"use strict";
// Continuous field simulation. A unit stays in its own family across respawns.
const lanes = [192, 454, 720],
  names = [
    ["北橋", "中路", "南橋"],
    ["北坡", "原野", "南營"],
    ["北巷", "甬道", "南崖"],
  ][brief.map80 || 0],
  nation = brief.countries,
  clans = brief.houses,
  captains = brief.chiefs,
  N = 18,
  FAMILIES = 6,
  ARMY = N * FAMILIES,
  LIMIT = 360,
  L = 518,
  R = 1008,
  stepS = 1 / 24,
  red = brief.colors?.[0] || "#ff7152",
  blue = brief.colors?.[1] || "#71ccff",
  cyan = "#68ffcf",
  gold = "#ffe396",
  sides = [red, blue],
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  dist = (a, b) => Math.sqrt(d2(a, b)),
  d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2,
  laneAt = (y) => (y < 324 ? 0 : y < 589 ? 1 : 2),
  signed = (s) => (s ? 1 : -1),
  percent = (v) => Math.ceil(v * 100),
  timeLabel = (n) =>
    String(Math.floor(n / 60)).padStart(2, 0) +
    ":" +
    String(Math.floor(n % 60)).padStart(2, 0);
function dice(b) {
  b.seed = (Math.imul(1664525, b.seed) + 1013904223) >>> 0;
  return b.seed / 4294967296;
}
function field(side, seed = 48731) {
  const b = {
    seed,
    t: 0,
    frame: 0,
    side,
    map80: brief.map80 || 0,
    tier80: brief.tier80 || 3,
    bins: new Int16Array(3300),
    links: new Int16Array(216),
    units: [],
    groups: [],
    effects: [],
    reports: [],
    orders: [],
    seq: 0,
    phase: 0,
    finish: null,
    waiting: 0,
    gate: { x: 920, y: 453, hp: 8500, max: 8500 },
    guard: { x: 1173, y: 443, hp: 6700, max: 6700 },
    fort: [
      { x: 1058, y: 195, m: 0.22, hold: 1 },
      { x: 1375, y: 439, m: 1, hold: 1 },
      { x: 1105, y: 718, m: 0.23, hold: 1 },
    ],
    cart: { x: 136, y: 454, hp: 1800, max: 1800, cd: 0, dead: 0 },
    charge: 100,
    cd: [0, 0, 0],
    deaths: [0, 0],
    score: 0,
    takedowns: 0,
    heals: 0,
    flips: 0,
    rescues: 0,
    revives: 2,
    playerFalls: 0,
    guns: 18,
    smash: 6,
    nextCommand: 7,
    call: null,
    chosen: 1,
    keys: new Set(),
    nextReport: 13,
    holdFor: [0, 0, 0],
    history: [],
    northReturns: 0,
    campReturns: 0,
    lastThanks: -60,
    lastHandoff: -60,
    relief: Array(FAMILIES).fill(0),
    holdingNorth: false,
    support: null,
    radioReady: 0,
  };
  for (let s = 0; s < 2; s++)
    for (let i = 0; i < FAMILIES; i++) {
      let clan = {
        s,
        i,
        name: clans[s][i],
        captain: captains[s][i],
        route: [1, 0, 2, 1, 1, 1][i],
        members: [],
        morale: 1,
        retreat: 0,
        regroup: 0,
        drill: "",
        boost: 0,
        next: 0,
        lost: 0,
        kills: 0,
      };
      b.groups.push(clan);
      for (let j = 0; j < N; j++) {
        let me = s === side && i === 0 && j === 0,
          captain = j === 0,
          role = j % 9 === 4 ? 2 : j % 3 === 2 ? 1 : 0;
        let hp = me ? 675 : captain ? 290 : role === 0 ? 158 : 116;
        let u = {
          s,
          clan,
          slot: j,
          form: role ? "弓兵後列" : j % 6 === 1 ? "騎兵包抄" : "盾牆推進",
          id: b.units.length,
          captain,
          me,
          role,
          max: hp,
          hp,
          dead: 0,
          cd: dice(b),
          heal: dice(b) * 4,
          v: me ? 146 : captain ? 83 : 59 + dice(b) * 18,
          range: me ? 131 : role ? 147 : 45,
          swing: 0,
          flash: 0,
          hit: -20,
          walk: 0,
          flip: s === 1,
          ox: ((j % 6) - 2.5) * 29 + (dice(b) - 0.5) * 11,
          oy: (Math.floor(j / 6) - 1) * 36 + (dice(b) - 0.5) * 11,
          aim: null,
          tx: 0,
          ty: 0,
        };
        let lane = clan.route;
        let shift = lane === 1 ? [0, 0, 0, 105, -105, 0][i] : 0;
        u.x = (s ? 1240 : 335) + u.ox + (i === 5 ? (s ? 206 : -205) : 0);
        u.y = lanes[lane] + u.oy + shift;
        if (me) b.hero = u;
        clan.members.push(u);
        b.units.push(u);
      }
    }
  say(
    b,
    5,
    side
      ? "王城有警！" + clans[1][2] + "守南，" + clans[1][1] + "守北！"
      : clans[0][3] +
          "護車，" +
          clans[0][1] +
          "奪北營，" +
          clans[0][2] +
          "搶南炮！",
  );
  say(
    b,
    side ? 1 : 3,
    side ? "兄弟到齊，北營交畀我哋。" : "車已經上路，過橋嘅跟住我！",
  );
  // Opposing formations roll a visible, seeded stamina modifier once per match.
  b.pressure = (0.77 + dice(b) * 0.46) * (1 + (b.tier80 - 3) * 0.075);
  if (b.map80 === 1) {
    b.fort[0].x = 875;
    b.fort[2].x = 914;
  }
  if (b.map80 === 2) {
    b.fort[0].x = 1080;
    b.fort[2].x = 1030;
  }
  outfitField(b);
  return b;
}
function say(b, i, msg, system = false) {
  let line = {
    at: b.t,
    id: b.seq++,
    i,
    who: system
      ? "戰報"
      : i === 5
        ? "元帥 · " + captains[b.side][5]
        : clans[b.side][i],
    msg,
    system,
  };
  b.reports.unshift(line);
  if (b.reports.length > 80) b.reports.pop();
}
function news(b, text) {
  say(b, 5, text, true);
  b.news = text;
  b.until = b.t + 3.25;
}
function effect(b, type, a, target, span, color, radius) {
  if (b.effects.length < 180)
    b.effects.push({
      type,
      x: a.x,
      y: a.y,
      to: target ? { x: target.x, y: target.y } : null,
      span,
      t: span,
      color,
      radius,
    });
}
function circle(b, a, r, c) {
  effect(b, "ring", a, null, 0.55, c, r);
}
function route(b, l) {
  return l !== 1
    ? b.fort[l]
    : b.phase === 0
      ? b.gate
      : b.phase === 1
        ? b.guard
        : b.fort[1];
}
function task(b, l) {
  return l === 0
    ? names[0] + "驛營"
    : l === 2
      ? names[2] + (b.map80 === 2 ? "滾石台" : "炮台")
      : ["正門", "鎮關將", "日輪旗"][b.phase];
}
function point(b, u, l) {
  const routePoint = route(b, l);
  let x = routePoint.x,
    y = routePoint.y;
  if (l === 1 && b.phase === 0) x = u.s ? 862 : 865;
  else if (l !== 1) x += u.s ? 27 : -27;
  else if (b.phase === 1) x += u.s ? -14 : -46;
  else x += u.s ? 35 : -35;
  if (!u.me) {
    const flank = u.form === "騎兵包抄";
    const spread =
      u.clan.drill === "合圍" ? 1.4 : u.clan.drill === "結陣" ? 0.52 : 1;
    if (flank) y += (u.slot < 9 ? -1 : 1) * 67 * spread;
    x -= signed(u.s) * (flank ? 44 : u.role ? -71 : 14) * spread;
  }
  return {
    x: x + u.ox * (l === 1 && !b.phase ? 0.34 : 0.82),
    y: y + u.oy * (l === 1 && !b.phase ? 0.8 : 1.15),
  };
}
function place(u, x, y) {
  u.x = clamp(x, 75, 1565);
  u.y = clamp(y, 144, 780);
  if (brief.map80 !== 1 && u.x > L && u.x < R) {
    let l = laneAt(u.y),
      half = brief.map80 === 2 ? (l === 1 ? 19 : 13) : l === 1 ? 33 : 19;
    u.y = clamp(u.y, lanes[l] - half, lanes[l] + half);
  }
}
function ground(x, y) {
  let p = {};
  place(p, x, y);
  return p;
}
function march(b, u, q, dt) {
  let x = q.x,
    y = q.y,
    bank = u.x <= L ? -1 : u.x >= R ? 1 : 0,
    to = x <= L ? -1 : x >= R ? 1 : 0;
  if (b.map80 === 1) {
    /* unbroken grassland */
  } else if (!bank) {
    let l = laneAt(u.y);
    // A wing detachment must leave the blocked centre bridge on the outer bank.
    if (
      !b.phase &&
      !u.s &&
      l === 1 &&
      u.x <= 885 &&
      (laneAt(y) !== 1 || to > 0)
    ) {
      x = L - 4;
      y = lanes[1] + u.oy * 0.34;
    } else if (!to && laneAt(y) !== l) {
      x = u.x < (L + R) / 2 ? L - 2 : R + 2;
      y = lanes[l];
    } else if (to) {
      x = to < 0 ? L - 1 : R + 1;
      y = lanes[l] + u.oy * 0.34;
    }
  } else if (bank !== to) {
    let l = laneAt(y);
    if (!b.phase && u.s === 0 && bank < 0 && to > 0 && l === 1)
      l = u.clan.route === 2 ? 2 : 0;
    let bridgeY = lanes[l] + u.oy * (l === 1 ? 0.62 : 0.37);
    let half = l === 1 ? 30 : 17;
    if (Math.abs(u.y - lanes[l]) > half) {
      x = bank < 0 ? L - 2 : R + 2;
      y = bridgeY;
    } else if (to) {
      x = to < 0 ? L - 4 : R + 4;
      y = bridgeY;
    }
  }
  const dx = x - u.x,
    dy = y - u.y,
    len = Math.sqrt(dx * dx + dy * dy);
  if (len < 3) return;
  const scale = Math.min(
    1,
    (u.v *
      dt *
      (u.form === "騎兵包抄" && !u.me ? (b.map80 === 1 ? 1.7 : 1.26) : 1)) /
      len,
  );
  u.flip = dx < 0;
  u.walk += dt * 14;
  if (u.me) u.marching = true;
  let prev = u.x;
  place(u, u.x + dx * scale, u.y + dy * scale);
  if (
    !b.phase &&
    !u.s &&
    prev <= 885 &&
    u.x > 885 &&
    u.x < R &&
    laneAt(u.y) === 1
  )
    u.x = 885;
}
function spawn(b, u, here = false) {
  let swift = !u.s && b.fort[0].hold === 0;
  let q = swift
    ? { x: 1056, y: 190 }
    : u.s
      ? { x: 1510, y: 454 }
      : { x: 137, y: 453 };
  if (!here) place(u, q.x + u.ox * 0.54, q.y + u.oy);
  u.hp = u.max * (here ? 0.62 : 1);
  u.dead = 0;
  u.aim = null;
  u.cd = 0.45;
  u.shield = here ? 2 : 1.5;
  u.hit = b.t - 7;
  if (!here && !u.s) {
    if (swift) {
      b.northReturns++;
      if ([12, 48, 120, 250, 500].includes(b.northReturns)) {
        if (b.side === 0)
          say(
            b,
            1,
            "北營已接返 " +
              b.northReturns +
              " 人次！" +
              (b.holdingNorth
                ? "多謝" + clans[0][0] + "幫手！"
                : "兄弟快去支援中軍！"),
          );
        else
          say(
            b,
            1,
            nation[0] +
              "軍已喺北營復活 " +
              b.northReturns +
              " 人次，快啲截斷佢哋！",
          );
      }
    } else b.campReturns++;
  }
  if (u.me) {
    b.to = null;
    if (!here) b.manual = 0;
    circle(b, u, 97, cyan);
  }
}
function revive(b) {
  let u = b.hero;
  if (b.finish !== null || !u.dead || b.revives < 1) return;
  b.revives--;
  spawn(b, u, true);
  say(b, 0, "我原地起身！同袍，跟我一齊頂住。");
}
function strike(b, u, a, dmg) {
  if (a.hp <= 0 || a.shield > 0) return;
  if (u?.me) {
    dmg *= b.equipment * 0.17;
  } else if (u) {
    dmg *= u.clan.morale * (u.s === b.side ? 1 : b.pressure);
    if (u.form === "騎兵包抄" && a.role && Math.abs(u.y - a.y) > 20)
      dmg *= 1.21;
    if (a.form === "盾牆推進" && !a.me && a.clan.retreat <= b.t) dmg *= 0.9;
  }
  a.hp = Math.max(0, a.hp - dmg);
  if (u?.me) b.contact?.(u, a, b.t, false, !a.hp);
  a.flash = 0.13;
  if (a.me) a.guardFlash = b.t;
  a.hit = b.t;
  if (!a.clan) {
    if (u?.me) b.score += dmg * 0.33;
    return;
  }
  if (!a.hp) {
    a.dead = a.me ? 10 : (b.side === 1 && !a.s ? 6.5 : 8) + dice(b) * 5;
    a.aim = null;
    b.deaths[a.s]++;
    a.clan.lost++;
    if (u?.clan) u.clan.kills++;
    if (u?.me) {
      b.takedowns++;
      b.score += 10;
    }
    if (a.me) {
      b.pad?.reset();
      b.playerFalls++;
      b.to = null;
      b.keys.clear();
      say(b, 0, "堂主倒地！其餘人繼續守住" + task(b, b.chosen) + "。");
    }
    effect(b, "fall", a, null, 0.44, sides[a.s], 16);
  }
}
function heal(b, u, n) {
  let was = u.hp;
  if (u.dead) return;
  u.hp = Math.min(u.max, u.hp + n);
  return u.hp - was;
}
function moveOrder(b, l) {
  if (b.finish !== null) return;
  const old = b.chosen;
  if (old !== l) inspire80(b, b.hero.clan, l === 1 ? "結陣" : "合圍", 12, 1.16);
  b.chosen = l;
  b.hero.clan.route = l;
  b.to = null;
  b.manual = 0;
  b.hero.aim = null;
  const target = task(b, l);
  say(b, 0, "全堂轉去" + target + "，先到嘅頂一頂！");
  if (
    old !== l &&
    old !== 1 &&
    b.t - b.lastHandoff > 18 &&
    b.fort[old].hold === b.side
  ) {
    const post = b.fort[old],
      cover = b.groups[6 * b.side + (old === 0 ? 1 : 2)];
    const n = cover.members.filter(
      (u) => !u.dead && dist(u, post) < 140,
    ).length;
    if (
      cover.route === old &&
      n >= 3 &&
      b.hero.clan.members.some((u) => !u.dead && dist(u, post) < 140)
    ) {
      say(
        b,
        cover.i,
        "我哋有 " + n + " 人守" + names[old] + "，你哋放心去" + names[l] + "！",
      );
      b.lastHandoff = b.t;
    }
  }
  circle(b, route(b, l), 106, gold);
}
function manualTarget(b, q) {
  if (b.hero.dead || b.finish !== null) return;
  b.to = q;
  b.manual = 1;
  b.hero.aim = null;
}
function bridgeKit(b, k, foe, power) {
  const h = b.hero;
  const enemies = () => {
    const list = b.units.filter((u) => !u.dead && u.s !== h.s);
    if (!h.s && b.phase < 2) list.push(route(b, 1));
    if (h.s && !b.phase) list.push(b.cart);
    return list;
  };
  const target = foe || enemies().sort((a, c) => d2(h, a) - d2(h, c))[0];
  b.classAttack(
    b,
    h,
    target,
    k,
    enemies,
    (u, n) => {
      const strength = u.clan ? power : power * (h.s ? 2.1 : 1.7);
      strike(b, h, u, n * strength);
    },
    (u, x, y) => {
      if (
        b.map80 !== 1 &&
        ((u.x <= L && x > L) || (u.x >= R && x < R)) &&
        Math.abs(y - lanes[laneAt(y)]) > 28
      )
        return;
      if (!b.phase && !u.s && u.x <= 885 && laneAt(y) === 1)
        x = Math.min(x, 885);
      place(u, x, y);
    },
    !b.auto,
  );
}
function tactic(b, k) {
  const h = b.hero;
  if (b.finish !== null || h.dead) return;
  if (!b.auto && b.buffer?.(b, b.cd[k], () => tactic(b, k))) return;
  if (b.cd[k] > 0) return;
  if (k === 1) b.stroke?.(h, b.t, null, 3);
  if (k === 0) {
    b.cd[0] = 7.5;
    if (b.classAttack) return bridgeKit(b, 0, h.aim, 60);
    function cleave() {
      circle(b, h, 170, gold);
      for (let u of b.units)
        if (u.s !== h.s && !u.dead && d2(u, h) < 170 ** 2) strike(b, h, u, 88);
      if (!h.s && b.phase < 2 && dist(h, route(b, 1)) < 180)
        strike(b, h, route(b, 1), 164);
      if (h.s && !b.phase && dist(h, b.cart) < 175) strike(b, h, b.cart, 209);
    }
    if (b.enqueue)
      b.enqueue({
        state: b,
        src: h,
        foe: h.aim,
        slot: 0,
        manual: !b.auto,
        resolve: cleave,
      });
    else cleave();
  } else if (k === 1) {
    b.cd[1] = 15;
    circle(b, h, 213, cyan);
    const rescued = Array(FAMILIES).fill(0);
    for (let u of b.units)
      if (u.s === h.s && !u.dead && d2(h, u) < 213 ** 2) {
        let critical = u.hp < u.max * 0.42,
          a = heal(b, u, u.me ? 148 : 21);
        if (!u.me && a) {
          b.heals++;
          b.score += a * 0.034;
          if (u.clan !== h.clan) {
            b.relief[u.clan.i]++;
            if (critical) rescued[u.clan.i]++;
          }
        }
        u.shield = Math.max(0.46, u.shield || 0);
      }
    const n = Math.max(...rescued);
    if (n && b.t - b.lastThanks >= 39) {
      const i = rescued.indexOf(n);
      say(b, i, "多謝" + h.clan.name + "！你救返我哋 " + n + " 個重傷兄弟。");
      b.lastThanks = b.t;
    }
  } else if (k === 2) {
    let n = 0;
    for (let u of h.clan.members)
      if (!u.me && !u.dead && dist(u, h) > 95) {
        let x = h.x + u.ox * 0.67,
          y = h.y + u.oy;
        if (!h.s && !b.phase && h.x <= 885 && laneAt(y) === 1)
          x = Math.min(x, 879);
        place(u, x, y);
        u.shield = 0.82;
        u.aim = null;
        n++;
      }
    inspire80(b, h.clan, "結陣", 10, 1.12);
    b.cd[2] = 36;
    if (b.classAttack) bridgeKit(b, 2, h.aim, 49);
    circle(b, h, 146, cyan);
    for (let u of h.clan.members)
      if (!u.dead) {
        u.inspire = 9;
        u.shield = 0.82;
      }
    say(b, 0, (n ? n + " 人應召到你身邊" : "原地結陣") + "，全堂九秒強攻！");
  }
}
function answer(b) {
  if (!b.call || b.call.until <= b.t || b.hero.dead || b.finish !== null)
    return;
  const l = b.call.lane;
  for (const g of b.groups)
    if (g.s === b.side && g.route === l) inspire80(b, g, "合圍", 14, 1.17);
  moveOrder(b, l);
  let h = b.hero,
    ally = b.groups[6 * b.side + 5].members
      .filter((x) => !x.dead)
      .sort((x, y) => d2(x, route(b, l)) - d2(y, route(b, l)))[0];
  let goal = route(b, l),
    rally = ally && dist(ally, goal) < 290 ? ally : goal;
  let x = rally.x + (b.side ? 90 : -102),
    y = rally.y;
  if (!b.side && l !== 1 && b.fort[l].hold === 1) x = 784;
  if (!b.side && l === 1 && !b.phase) x = 715;
  place(h, x, y);
  h.shield = 3;
  h.aim = null;
  b.call = null;
  b.rescues++;
  circle(b, h, 158, gold);
  say(b, 5, clans[b.side][0] + "接令！援軍到場，壓住佢哋。");
}
// Ask a real allied family to leave its post. No new soldiers are created.
function potentialAlly(b) {
  const idx = b.side * FAMILIES,
    direction = b.chosen;
  if (direction !== 1) return b.groups[idx + 4];
  const options = [b.groups[idx + 1], b.groups[idx + 2]].filter(
    (g) => g.route !== 1,
  );
  const readiness = (g) =>
    (b.fort[g.route].hold === b.side ? 20 : 0) +
    g.members.filter((u) => !u.dead).length;
  return options.sort((a, d) => readiness(d) - readiness(a))[0];
}
function requestAid(b) {
  if (b.finish !== null || b.support || b.radioReady > b.t) return;
  const g = potentialAlly(b);
  if (!g) return;
  const lane = b.chosen,
    from = g.route;
  b.support = { g, from, lane, until: b.t + 32, arrived: false };
  b.radioReady = b.t + 55;
  g.route = lane;
  inspire80(b, g, "結陣", 22, 1.2);
  inspire80(b, b.hero.clan, "合圍", 16, 1.16);
  for (let u of g.members) u.aim = null;
  say(b, 0, names[lane] + "要人！" + g.name + "可唔可以幫手？");
  say(b, g.i, g.captain + "收到！由" + names[from] + "調人過嚟，頂住先！");
  circle(b, route(b, lane), 140, cyan);
}
function supportTick(b) {
  const a = b.support;
  if (!a) return;
  const { g, from, lane } = a;
  if (b.t >= a.until) {
    g.route = b.phase === 2 && b.charge < 62 ? 1 : from;
    say(
      b,
      g.i,
      g.route !== lane
        ? "交返畀你哋，我哋返" + names[g.route] + "！"
        : "旗勢告急，我哋留低一齊打！",
    );
    b.support = null;
    return;
  }
  g.route = lane;
  inspire80(b, g, "結陣", 22, 1.2);
  inspire80(b, b.hero.clan, "合圍", 16, 1.16);
  if (!a.arrived && b.frame % 6 === 0) {
    const n = g.members.filter(
      (u) => !u.dead && dist(u, route(b, lane)) < 145,
    ).length;
    if (n >= 3) {
      a.arrived = true;
      say(
        b,
        g.i,
        g.captain + "帶咗 " + n + " 人到" + names[lane] + "，我哋接防！",
      );
      circle(b, route(b, lane), 100, cyan);
    }
  }
}
function headcounts(b, l, range = 108) {
  let c = [0, 0],
    mass = [0, 0],
    q = route(b, l);
  for (let u of b.units)
    if (!u.dead && d2(u, q) < range * range) {
      c[u.s]++;
      mass[u.s] += u.me ? 3 : u.captain ? 2 : 1;
    }
  return { c, mass };
}
function decide(b, s) {
  if (b.phase === 2 && (b.charge < 68 || dice(b) < 0.6)) return 1;
  let n = b.fort[0],
    p = b.fort[2];
  if (n.hold !== s && (b.t < 36 || dice(b) < 0.64)) return 0;
  if (p.hold !== s && dice(b) < 0.66) return 2;
  return 1;
}
function signal(b) {
  let lane = 1;
  for (let s = 0; s < 2; s++) {
    const l = decide(b, s),
      at = s * 6;
    b.groups[at + 5].route = l;
    if (b.side === s) lane = l;
    else b.groups[at].route = b.phase === 2 || dice(b) < 0.6 ? 1 : decide(b, s);
    for (let j of [1, 2]) {
      const group = b.groups[at + j],
        q = b.fort[j === 1 ? 0 : 2];
      group.route =
        b.phase === 2 && q.hold === s && b.charge < 62 ? 1 : j === 1 ? 0 : 2;
    }
  }
  b.nextCommand = b.t + 33 + Math.floor(dice(b) * 9);
  b.call = { lane, until: b.t + 15, at: b.t };
  let msg =
    lane === 0
      ? b.side
        ? "快奪返北營，截佢補兵！"
        : "北營一落手，復活就喺城內！"
      : lane === 2
        ? "拎低南炮！中橋等緊你哋開路。"
        : b.phase === 0
          ? b.side
            ? "全軍集火敵車，唔好畀佢埋門。"
            : "中橋推車！幫手清弓手。"
          : b.phase === 1
            ? b.side
              ? "回防鎮關將，唔好散開！"
              : "主將現身，中軍跟我圍上去！"
            : "旗圈見！企入去，唔好追殘兵。";
  say(b, 5, msg);
}
function report(b) {
  let l = 0,
    pressure = -1;
  for (let j of [0, 2, 1]) {
    let c = headcounts(b, j, 154).c,
      p = c[1 - b.side] - c[b.side];
    if (p > pressure && c[1 - b.side]) ((l = j), (pressure = p));
  }
  if (pressure < 0) l = 1;
  const counts = headcounts(b, l, 158).c;
  let i = l === 2 ? 2 : l === 0 ? 1 : 3,
    cap = captains[b.side][i];
  let status =
    counts[1 - b.side] > counts[b.side]
      ? "急援！"
      : counts[1 - b.side] === 0
        ? "暫時安全。"
        : "我哋頂得住。";
  say(
    b,
    i,
    cap +
      "報，" +
      task(b, l) +
      "我 " +
      counts[b.side] +
      " 對敵 " +
      counts[1 - b.side] +
      "，" +
      status,
  );
  b.nextReport = b.t + 13 + dice(b) * 8;
}

function choose(b, u) {
  const q = point(b, u, u.clan.route),
    pickRadius = u.me ? u.range + 9 : u.range + 63;
  let best = pickRadius ** 2,
    aim = null,
    patient = null,
    needs = 0;
  for (let v of b.units) {
    if (v.dead) continue;
    if (v.s === u.s) {
      if (
        u.role === 2 &&
        u.heal <= 0 &&
        v.hp < v.max &&
        d2(v, u) < 169 ** 2 &&
        1 - v.hp / v.max > needs
      ) {
        patient = v;
        needs = 1 - v.hp / v.max;
      }
      continue;
    }
    let val = d2(u, v);
    if (val > pickRadius ** 2) continue;
    if (v.me && v.hp > 1) val *= 1.26;
    if (!u.me && val > u.range ** 2 && d2(v, q) > d2(u, q) + 11500) continue;
    if (val < best) {
      best = val;
      aim = v;
    }
  }
  if (patient) {
    u.heal = 2.8;
    heal(b, patient, 38);
    effect(b, "hit", u, patient, 0.28, cyan, 2);
  }
  u.aim = aim;
}
function action(b, u, dt) {
  if (u.dead) {
    u.dead = Math.max(0, u.dead - dt);
    if (!u.dead) spawn(b, u);
    return;
  }
  u.cd -= dt;
  u.heal -= dt;
  u.shield = (u.shield || 0) - dt;
  u.inspire = (u.inspire || 0) - dt;
  u.flash -= dt;
  u.swing -= dt;
  let me = u.me,
    l = u.clan.route;
  if (u.hit < b.t - 5) heal(b, u, dt * u.max * 0.045);
  if (!me && u.clan.retreat > b.t) {
    u.aim = null;
    march(b, u, { x: u.s ? 1470 : 210, y: lanes[l] }, dt);
    return;
  }
  if ((b.frame + u.id) % 7 === 0) choose(b, u);
  let t = u.aim,
    obj = point(b, u, l),
    focus = null;
  if (t && (t.dead || dist(t, u) > u.range + 84)) u.aim = t = null;
  if (
    !u.s &&
    b.phase < 2 &&
    dist(u, route(b, 1)) <= u.range + 43 &&
    (l === 1 || me) &&
    (!t || dice(b) < 0.44)
  )
    focus = route(b, 1);
  if (
    u.s &&
    b.phase === 0 &&
    b.cart.hp > 0 &&
    dist(u, b.cart) <= u.range + 28 &&
    (l === 1 || me)
  )
    focus = b.cart;
  let enemy = focus || t,
    moving = false;
  if (me) {
    let k = b.keys,
      dx =
        +(k.has("d") || k.has("arrowright")) -
        +(k.has("a") || k.has("arrowleft")),
      dy =
        +(k.has("s") || k.has("arrowdown")) - +(k.has("w") || k.has("arrowup"));
    if (k.axis) ({ dx, dy } = k.axis);
    if (dx || dy) {
      b.to = null;
      b.manual = 1;
      let len = Math.hypot(dx, dy) / (k.axis?.speed || 1);
      let x = u.x + (dx * u.v * dt) / len,
        y = u.y + (dy * u.v * dt) / len;
      if (
        b.map80 !== 1 &&
        ((u.x <= L && x > L) || (u.x >= R && x < R)) &&
        Math.abs(y - lanes[laneAt(y)]) > 28
      )
        x = u.x;
      if (!b.phase && !u.s && u.x <= 885 && x > 885 && laneAt(y) === 1) x = 885;
      if (Math.abs(dx) > 0.06) u.flip = dx < 0;
      u.walk += 14 * dt;
      place(u, x, y);
      moving = true;
    } else if (b.to) {
      march(b, u, b.to, dt);
      if (dist(u, b.to) < 5) b.to = null;
      moving = true;
    }
  }
  if (enemy && dist(u, enemy) <= u.range + (focus ? 43 : 0)) {
    if (u.cd <= 0) {
      u.cd = me ? (b.pad?.active() ? 0.32 : 0.52) : u.role === 0 ? 0.93 : 1.22;
      u.swing = 0.23;
      u.flip = u.x > enemy.x;
      let hit =
        (me ? 41 : u.captain ? 19 : u.role === 1 ? 13 : 11) *
        (u.inspire > 0 ? 1.45 : 1) *
        (0.88 + 0.24 * dice(b));
      if (b.side === 1 && !u.s) hit *= b.phase ? 1.1 : 1.09;
      if (focus)
        hit *= u.s
          ? 0.62
          : me
            ? 0.78
            : b.side === 1
              ? b.phase
                ? 1.02
                : 0.54
              : 0.37;
      if (me && b.classAttack) bridgeKit(b, -1, enemy, hit);
      else if (me && b.enqueue)
        b.enqueue({
          state: b,
          src: u,
          foe: enemy,
          manual: !b.auto,
          resolve() {
            if (!enemy.dead && dist(u, enemy) <= u.range + (focus ? 43 : 0))
              strike(b, u, enemy, hit);
          },
        });
      else strike(b, u, enemy, hit);
      if (me || focus || u.role || dice(b) < 0.21)
        effect(
          b,
          "hit",
          u,
          enemy,
          me ? 0.2 : 0.15,
          me ? gold : sides[u.s],
          me ? 4 : 1.6,
        );
    }
  }
  if (me && u.cd <= 0) b.pad?.swing(u, b.t);
  if (moving || (me && b.manual)) return;
  if (me) {
    march(b, u, obj, dt);
    return;
  }
  if (focus && dist(u, focus) < u.range + 35) return;
  if (t && dist(t, u) < u.range) {
    if (dist(u, obj) > 167 && u.cd > 0.31) march(b, u, obj, dt * 0.48);
    return;
  }
  if (t && dist(u, obj) < 182) march(b, u, t, dt);
  else march(b, u, obj, dt);
}
function separate(b) {
  const { bins, links } = b;
  bins.fill(-1);
  for (let u of b.units) {
    if (u.dead) continue;
    let id = ((u.x / 26) | 0) + ((u.y / 26) | 0) * 100;
    for (let n of [-101, -100, -99, -1, 0, 1, 99, 100, 101]) {
      for (let index = bins[id + n]; index >= 0; index = links[index]) {
        const v = b.units[index];
        let x = u.x - v.x,
          y = u.y - v.y,
          z = x * x + y * y;
        if (z >= 635) continue;
        let d = Math.sqrt(z) || 0.1,
          amt = ((25 - d) * 0.29) / d;
        if (z === 0) x = 0.1;
        if (!u.me) place(u, u.x + x * amt, u.y + y * amt);
        if (!v.me) place(v, v.x - x * amt, v.y - y * amt);
      }
    }
    links[u.id] = bins[id];
    bins[id] = u.id;
  }
  if (!b.phase)
    for (let u of b.units)
      if (!u.s && u.x > 885 && u.x < R && laneAt(u.y) === 1) u.x = 885;
}
function capture(b, l, dt) {
  const f = b.fort[l],
    counts = headcounts(b, l, l === 1 ? 124 : 103);
  f.c = counts.c;
  if (l === 1 && b.phase < 2) return;
  let lead = counts.mass[1] - counts.mass[0];
  if (l === 1 && b.side === 1 && b.fort[0].hold === 0)
    lead -= Math.min(6, counts.mass[0] * 0.21);
  if (lead) {
    f.m = clamp(
      f.m +
        Math.sign(lead) *
          Math.min(1, Math.abs(lead) / 7) *
          dt *
          (l === 1 ? 0.073 : 0.092),
      -1,
      1,
    );
  }
  if (f.m * signed(f.hold) < -0.74) {
    f.hold = 1 - f.hold;
    let us = f.hold === b.side;
    if (us && dist(b.hero, f) < 123 && !b.hero.dead) {
      b.flips++;
      b.score += 260;
    }
    if (l === 0)
      b.holdingNorth =
        !f.hold && b.groups[0].members.some((u) => !u.dead && dist(u, f) < 103);
    b.history.push([Math.round(b.t), l, f.hold]);
    circle(b, f, 130, sides[f.hold]);
    news(
      b,
      nation[f.hold] +
        "國奪得" +
        task(b, l) +
        " · " +
        (l === 0
          ? f.hold
            ? nation[0] + "軍退回城外復活"
            : nation[0] + "軍可在城內復活"
          : l === 2
            ? "炮口轉向敵陣"
            : f.hold
              ? "旗勢回升"
              : "旗勢下降"),
    );
    if (!us && b.nextCommand > b.t + 5) b.nextCommand = b.t + 4;
  }
  if (l === 1) {
    b.charge = clamp(b.charge + dt * (f.hold ? 0.82 : -3.35), 0, 100);
    if (b.charge === 0) b.finish = 0;
  }
  if (!b.hero.dead && dist(b.hero, f) < 113) {
    b.score += dt * (counts.c[1 - b.side] ? 2.45 : 0.46);
    b.holdFor[l] += dt;
  }
}
function artillery(b, dt) {
  if (b.blast) {
    if ((b.blast.t -= dt) <= 0) {
      let v = b.blast;
      circle(b, v, 142, "#ffbc74");
      for (let u of b.units)
        if (!u.dead && u.s !== v.s && d2(u, v) < 142 ** 2)
          strike(b, null, u, u.me ? 189 : 111);
      if (b.phase < 2 && !v.s && dist(route(b, 1), v) < 175)
        strike(b, null, route(b, 1), b.side === 1 ? 548 : 350);
      if (!b.phase && v.s && dist(b.cart, v) < 175)
        strike(b, null, b.cart, 460);
      b.blast = null;
    }
  }
  if ((b.guns -= dt) <= 0) {
    let s = b.fort[2].hold,
      q = route(b, 1);
    if (s) q = !b.phase && b.cart.hp > 0 ? b.cart : { x: q.x - 127, y: q.y };
    b.blast = { s, x: q.x, y: q.y, t: 2.7 };
    b.guns = b.map80 === 1 ? 21 : b.map80 === 2 ? 13 : 16;
    if (b.map80 === 2) b.blast.t = 1.8;
    effect(b, "arc", b.fort[2], q, 2.7, sides[s], 4);
  }
}
function assault(b, dt) {
  let c = b.cart;
  if (!b.phase) {
    if (c.hp <= 0 && !c.dead) {
      c.dead = 19;
      news(b, "衝車被毀 · " + nation[0] + "軍後隊正在整備");
    }
    if (b.side === 1 && c.dead) c.dead = Math.max(0.001, c.dead - dt * 0.6);
    if (c.dead) {
      c.dead = Math.max(0, c.dead - dt);
      if (!c.dead) {
        c.x = 127;
        c.hp = c.max;
      }
    } else {
      let close = [0, 0];
      for (let u of b.units)
        if (!u.dead && d2(u, c) < 117 * 117) close[u.s] += u.me ? 3 : 1;
      c.x = Math.min(848, c.x + dt * clamp(13 + close[0] - close[1], 5, 34));
      if (b.side === 1) heal(b, c, dt * 12);
      if (c.x >= 835 && (c.cd -= dt) <= 0) {
        c.cd = 2.7;
        strike(
          b,
          null,
          b.gate,
          (b.side === 1 ? 564 : 326) * (b.ram ? 1.45 : 1),
        );
        circle(b, b.gate, 77, gold);
      }
      if (!b.hero.dead && !b.side && dist(b.hero, c) < 130) {
        heal(b, c, dt * 22);
        b.score += dt * 2;
      }
    }
    if (!b.gate.hp) {
      b.phase = 1;
      b.gateAt = b.t;
      b.nextCommand = b.t + 1;
      news(b, "正門告破 · 王城軍湧向鎮關將！");
      circle(b, b.gate, 176, gold);
    }
  } else if (b.phase === 1) {
    if ((b.smash -= dt) <= 0) {
      b.smash = 11;
      for (let u of b.units)
        if (!u.dead && !u.s && dist(u, b.guard) < 188)
          strike(b, null, u, u.me ? 223 : 112);
      circle(b, b.guard, 180, red);
    }
    if (!b.guard.hp) {
      b.phase = 2;
      b.guardAt = b.t;
      b.nextCommand = b.t + 1;
      news(b, "鎮關將倒下 · 兩國開搶日輪旗！");
      for (let g of b.groups)
        if (g !== b.hero.clan && g.i !== 1 && g.i !== 2) g.route = 1;
    }
  } else if (b.t >= LIMIT) b.finish = b.fort[1].hold;
}
function advance(b, dt) {
  if (b.finish !== null) return;
  b.frame++;
  b.t += dt;
  if (b.t >= LIMIT) {
    b.finish = b.phase === 2 ? b.fort[1].hold : 1;
    return;
  }
  for (let k = 0; k < 3; k++) b.cd[k] = Math.max(0, b.cd[k] - dt);
  b.resolve?.(dt, b);
  commandHelp(b);
  intervention(b);
  if (b.nextCommand <= b.t) signal(b);
  supportTick(b);
  if (b.nextReport <= b.t) report(b);
  if (b.call && b.call.until <= b.t) b.call = null;
  b.hero.marching = false;
  if (b.frame % 12 === 1) formations80(b);
  for (let u of b.units) {
    u.px = u.x;
    u.py = u.y;
    action(b, u, dt);
  }
  if (b.frame % 2 === 0) separate(b);
  for (let l of [0, 2, 1]) capture(b, l, dt);
  artillery(b, dt);
  assault(b, dt);
  b.effects = b.effects.filter((e) => (e.t -= dt) > 0);
}

// Royal rallies move living reinforcements to the front. Casualties still need to respawn.
function mobilize(b, s) {
  let sent = 0;
  const q = route(b, 1);
  const x = s ? q.x + (b.phase ? 75 : 108) : q.x - (b.phase ? 99 : 159);
  for (let i of [3, 4, 5]) {
    let c = b.groups[6 * s + i];
    if (b.support?.g === c && b.support.lane !== 1) continue;
    c.route = 1;
    inspire80(b, c, "結陣", 18, 1.2);
    for (let u of c.members) {
      if (u.dead) continue;
      place(u, x + u.ox * 0.67, q.y + u.oy * 1.65 + (i - 4) * 36);
      u.shield = 3.6;
      u.inspire = 15;
      u.aim = null;
      heal(b, u, u.max * 0.68);
      sent++;
    }
  }
  let who = nation[s] + "王";
  circle(b, { x, y: q.y }, 168, gold);
  news(b, who + "發出集結令 · " + sent + " 人馳援" + task(b, 1));
  if (b.side === s) {
    b.call = { lane: 1, at: b.t, until: b.t + 15 };
    say(b, 5, "大軍就位，接令過嚟同我一齊頂！");
  } else say(b, 5, "敵國拉令！中軍危急，返嚟救場！");
  b.nextCommand = b.t + 21;
}
function intervention(b) {
  if (!b.rallies) b.rallies = [0, 0];
  if (
    b.rallies[0] < (b.side === 1 ? 4 : 3) &&
    b.t >= [78, 164, 249, 302][b.rallies[0]]
  ) {
    mobilize(b, 0);
    b.rallies[0]++;
  } else if (b.phase === 2 && !b.rallies[1] && b.charge < 74) {
    mobilize(b, 1);
    b.rallies[1]++;
  }
}

function outfitField(b) {
  const k = brief.kit,
    scale = (o, pct) => {
      o.hp = o.max = Math.round(o.max * (1 + pct / 100));
    };
  b.equipment = 1 + k.percent / 100;
  b.allyAt = brief.ally ? 52 : Infinity;
  b.calls80 =
    (brief.orders80 || 0) &
    ((brief.king ? 1 : 0) | (brief.ally ? 2 : 0) | (brief.counter ? 4 : 0));
  for (const g of b.groups)
    if (g.s === b.side) {
      if (b.calls80 & 1) inspire80(b, g, "結陣", 24, 1.09);
      if (b.calls80 & 4 && g.i === 0) inspire80(b, g, "合圍", 40, 1.25);
      if (b.calls80 & 2) b.allyAt = 24;
    }
  b.auto = false;
  for (const u of b.units)
    if (u.s === b.side) {
      scale(
        u,
        u.me
          ? k.percent + k.troops
          : k.troops + Math.floor(brief.mate[u.clan.i] / 10),
      );
      if (u.me) u.v *= 1 + k.speed / 100;
    }
  if (k.engine) {
    b.ram = !b.side;
    scale(b.side ? b.gate : b.cart, b.side ? 25 : 45);
  }
  if (brief.old) {
    const i = Math.max(1, brief.help.indexOf(Math.max(...brief.help)));
    say(
      b,
      i,
      captains[b.side][i] +
        "喺度！" +
        (brief.help[i]
          ? "上次救我哋嘅恩情記住咗。"
          : "連埋今場一齊打咗 " + (brief.old + 1) + " 仗。"),
    );
  }
  if (brief.counter) say(b, 5, "今日反攻，為上次來犯嘅事討個公道！");
  if (brief.ally) say(b, 4, brief.ally + "醫隊應約，途中會幫我哋療傷。");
}
function commandHelp(b) {
  if (b.t >= b.allyAt) {
    b.allyAt += 85;
    let n = 0;
    for (const u of b.units)
      if (u.s === b.side && !u.dead && u.hp < u.max * 0.75) {
        heal(b, u, u.max * 0.32);
        n++;
        effect(b, "ring", u, null, 0.6, cyan, 38);
      }
    if (n) news(b, brief.ally + "醫隊馳援 · " + n + " 名袍澤回復氣血");
  }
  if (!b.auto || b.frame % 12) return;
  b.delegated = true;
  if (b.hero.dead) {
    if (b.phase === 2) revive(b);
    return;
  }
  if (b.t >= b.nextDrive) {
    let l =
      b.phase === 2
        ? 1
        : b.fort[0].hold !== b.side && b.t < 85
          ? 0
          : b.fort[2].hold !== b.side && b.t < 130
            ? 2
            : 1;
    if (l !== b.chosen || b.manual) moveOrder(b, l);
    if (l !== 1) requestAid(b);
    if (b.call && b.call.lane === l && dist(b.hero, route(b, l)) > 300)
      answer(b);
    b.nextDrive = b.t + 12;
  }
  if (b.t > 7 && b.frame % 96 === 0) {
    if (
      b.units.some((u) => !u.dead && u.s !== b.side && dist(u, b.hero) < 166) ||
      dist(b.hero, route(b, 1)) < 167
    )
      tactic(b, 0);
    if (
      b.hero.hp < b.hero.max * 0.8 ||
      b.units.some(
        (u) =>
          !u.dead &&
          u.s === b.side &&
          u.hp < u.max * 0.52 &&
          dist(b.hero, u) < 212,
      )
    )
      tactic(b, 1);
    if (dist(b.hero, route(b, b.chosen)) < 185) tactic(b, 2);
  }
}

function inspire80(b, g, drill, time, power) {
  g.drill = drill;
  g.boost = Math.max(g.boost, b.t + time);
  g.morale = Math.max(g.morale, power);
}
function formations80(b) {
  for (const g of b.groups) {
    if (g.retreat > b.t) continue;
    if (g.retreat) {
      g.retreat = 0;
      inspire80(b, g, "結陣", 7, 1.1);
    }
    if (g.boost <= b.t) {
      g.morale = 1;
      g.drill = "";
    }
    let losses = 0;
    for (const u of g.members) if (u.dead) losses++;
    if (losses > N / 2 && b.t >= g.next) {
      g.drill = "撤退重整";
      g.retreat = b.t + 6;
      g.next = b.t + 24;
      g.morale = 0.8;
      g.regroup++;
      if (g.s === b.side && g.regroup === 1)
        say(b, g.i, g.name + "折損過半，退六秒再結陣！");
    }
  }
}
