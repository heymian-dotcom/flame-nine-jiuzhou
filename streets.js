"use strict";
// City missions use the same map and country as the general, at any hero level.
// Friendly routes help residents. Enemy routes affect the particular city visited.
const cityTasks = [
  [
    ["八百里加急", "接密函，去驛站換印，再送到城門。換印愈多，獎賞愈好。"],
    ["修築太廟", "搬兩批石材返太廟。完成後本國太廟增加一磚。"],
    ["救出傷兵", "每位傷兵都要接返醫館。行太快記得等一等佢。"],
  ],
  [
    ["刺探軍情", "潛入軍營偷密函，有三個暗樁可以換情報升色。"],
    ["太廟搬磚", "從太廟揹走玉磚，途中可以搵細作換色，返到城門先計數。"],
    ["劫糧 · 火燒糧倉", "逐個燒着三處糧倉，引開追兵，從西門撤退。"],
  ],
];
const streetHue = ["白", "綠", "藍", "紫", "橙"],
  streetTint = ["#fff6e9", "#88ffc0", "#88ddff", "#e9aaff", "#ffb745"];
const streetPolicy = ["見好就收", "盡換好貨", "自己操作"];
function cityFriendly(i) {
  const r = p.r;
  return (
    i >= 10 ||
    i === r.origin ||
    i + 1 === r.allyCountry ||
    r.vassals[i] === r.origin + 1
  );
}
function streetTask(k, f) {
  return k === 3
    ? ["古城尋寶", "搵出三幅殘圖，跟住羅盤逐步接近寶藏。可獲得裝備。"]
    : cityTasks[f ? 0 : 1][k];
}
function streetRule(k, f) {
  return k === 0 || (k === 1 && !f);
}
function cityMissionRows(i, friendly) {
  const r = p.r;
  let body =
    "<h3>" +
    (friendly ? "城中請託" : "潛入敵境") +
    "　·　不限等級</h3>" +
    '<div class="atlasTabs">' +
    streetPolicy
      .map(
        (s, k) =>
          '<button class="' +
          (k === r.cityPolicy ? "on" : "") +
          '" onclick="streetPlan(' +
          i +
          "," +
          k +
          ')">' +
          s +
          "</button>",
      )
      .join("") +
    "</div>" +
    "<p>" +
    [
      "自動避開巡邏，換到藍色或有危險就帶貨返去。",
      "自動行晒三個暗樁，換到橙色先提早交貨。",
      "自己用方向鍵或者點地行，Q 疾走、E 隱身、R 交貨或加快行動。",
    ][r.cityPolicy] +
    "</p>";
  for (let k = 0; k < 4; k++) {
    let [t, d] = streetTask(k, friendly);
    body += row(
      "<b>" +
        t +
        "　" +
        r.raidCount[i * 5 + k] +
        " 次</b><br><small>" +
        d +
        "</small>",
      btn("入城", "startStreet(" + i + "," + k + ")", !k),
    );
  }
  return (
    body +
    "<p>" +
    (r.provinceDay[i] === r.day
      ? "今日已領首趟獎勵，仍然可以重玩。"
      : "今日第一次完成呢座城嘅行動，額外得一份鑄圖同 2 軍餉。") +
    "</p>"
  );
}
function streetPlan(i, k) {
  if (k < 0 || k > 2) return;
  p.r.cityPolicy = k;
  save();
  cityDetails(i);
}
function streetStop(x, y, n, art, action = "work", seconds = 2) {
  return { x, y, n, art, action, seconds };
}
function streetRoute(b) {
  const { i, k, friendly: f } = b;
  const gate = streetStop(394, 664, f ? "交貨" : "離城", 1, "exit", 0.46);
  const hall = streetStop(1165, 376, "太廟", 2);
  const clinic = streetStop(1348, 922, "醫館", 11, "doctor", 1.45);
  const goods = (x, y) => streetStop(x, y, "搬石材", 9, "block", 2.33);
  const cart = (x, y) => streetStop(x, y, "接傷兵", 13, "rescue", 1.26);
  const fire = (x, y) => streetStop(x, y, "點火", 9, "torch", 3.25);
  const colour = (x, y, j) =>
    streetStop(x, y, (f ? "驛站" : "暗樁") + " " + j, 5, "post", 1.69);
  const clue = (x, y, j) => streetStop(x, y, "殘圖 " + j, 12, "clue", 2.32);
  let a;
  if (k === 0)
    a = [
      streetStop(1799, 415, f ? "取密函" : "竊軍令", 6, "pickup", 3.4),
      colour(805, 930, 1),
      colour(1445, 653, 2),
      colour(657, 411, 3),
      gate,
    ];
  if (k === 1 && f)
    a = [
      goods(1829, 888),
      { ...hall, action: "deliver" },
      goods(520, 931),
      { ...hall, action: "deliver" },
      gate,
    ];
  if (k === 1 && !f)
    a = [
      { ...hall, n: "搬玉磚", action: "pickup", seconds: 4.4 },
      colour(1831, 797, 1),
      colour(884, 949, 2),
      colour(639, 442, 3),
      gate,
    ];
  if (k === 2 && f)
    a = [
      cart(601, 486),
      clinic,
      cart(1798, 504),
      clinic,
      cart(747, 899),
      clinic,
      gate,
    ];
  if (k === 2 && !f)
    a = [fire(833, 387), fire(1832, 873), fire(1464, 458), gate];
  if (k === 3) {
    const x = rand(691, 1741),
      y = rand(475, 870);
    a = [
      clue(724, 382, 1),
      clue(1789, 890, 2),
      clue(1625, 431, 3),
      streetStop(x, y, "開啟古藏", 10, "dig", 3.8),
      gate,
    ];
  }
  let turn = (i + 1) % 4;
  return a.map((q, j) => {
    if (q.action === "exit") return { ...q };
    let x = turn % 2 ? 2195 - q.x : q.x,
      y = turn >= 2 ? 1296 - q.y : q.y;
    return {
      ...q,
      x: clamp(x + ((i % 3) - 1) * 60, 325, 1955),
      y: clamp(y, 343, 954),
    };
  });
}
function streetWatch(b, j) {
  let side = j % 2,
    cd = 1 + (j % 3),
    t = rand(0, 6.2),
    row = j % 3;
  let dx = side ? 169 : 503,
    dy = side ? 247 : 138;
  let ox = side ? 768 + row * 365 : 1018 + row * 174,
    oy = side ? 643 : 416 + row * 222;
  let speed = 0.212 + rand(0, 0.185);
  return {
    j,
    t,
    x: ox + dx * Math.cos(t),
    y: oy + dy * Math.sin(t),
    ox,
    oy,
    dx,
    dy,
    cd,
    speed,
    face: -1,
    angle: t,
    lock: 0,
    stun: 0,
    range: (b.friendly ? 184 : 221) + 10 * (j % 3),
  };
}
function startStreet(i, k, patrol = false) {
  const r = p.r,
    t = cityBook[i];
  if (!t || ![0, 1, 2, 3].includes(k) || game) return;
  let route = patrol && patrolStreet(i, k);
  if (patrol && !route) return;
  saveWorld();
  const last = W.citadel?.last ||
    W.hall?.last ||
    W.voyage?.last || {
      zone: r.zone,
      x: r.x,
      y: r.y,
      hpRatio: r.hpRatio,
      afk: r.afk,
    };
  const friendly = cityFriendly(i),
    [title, detail] = streetTask(k, friendly);
  newMap("city", t.name + " · " + title, t.art, 95+i*29+18*k, 386, 654);
  W.carry=0;
  const b = (W.citadel = {
    i,
    k,
    patrol,
    route,
    last,
    home: r.origin,
    friendly,
    title,
    detail,
    danger: 0,
    alert: 0,
    t: 0,
    duration: patrol ? 123 : 160,
    seen: 0,
    step: 0,
    burn: 0,
    bricks: 0,
    chain: streetRule(k, friendly),
    grade: -1,
    cargo: 0,
    hold: 0,
    fast: 0,
    invisible: 1.7,
    ready: [0, 0, 0],
    guide: 0,
    lastWord: -3,
    minion: null,
    complete: false,
    radar: 0,
    plan: r.cityPolicy,
    gold: 0,
    sparks: [],
    running: false,
  });
  b.stops = streetRoute(b);
  b.guards = Array.from(
    { length: (friendly ? 5 : 8) + (patrol ? 3 : 0) },
    (_, j) => streetWatch(b, j),
  );
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  r.afk = b.plan !== 2;
  worldArt("soldiers" + t.group);
  worldArt("prop0");
  worldArt("prop1");
  $("counter").hidden = false;
  $("realm").classList.add("onStreet");
  announce(title);
  note(detail);
  updateWorldUI(true);
  save();
}
function streetTarget(b = W.citadel) {
  return b?.stops[b.step];
}
function streetCanQuit(b) {
  return b.chain && b.grade >= 0 && streetTarget(b)?.action === "post";
}
function streetKey(k) {
  let b = W.citadel;
  if (!b || menu || b.complete || b.ready[k] > 0) return;
  let h = W.hero;
  if (k === 0) {
    b.fast = 2.45;
    b.ready[0] = 7.3;
    pop(h, "疾步", "#aee4ff");
    fxW("halo", h.x, h.y, { r: 128, c: "#b7fbff" }, 0.3);
  }
  if (k === 1) {
    b.invisible = 3.15;
    b.ready[1] = 10.4;
    b.danger = Math.max(0, b.danger - 16);
    b.alert = 0;
    for (let g of b.guards) g.lock = 0;
    fxW("halo", h.x, h.y, { r: 211, c: "#decaff" }, 0.34);
    pop(h, "煙遁", "#e6ceff");
  }
  if (k === 2) {
    if (streetCanQuit(b)) {
      b.step = b.stops.length - 1;
      b.hold = 0;
      W.to = null;
      pop(h, "見好就收", "#ffd773");
    } else if (
      streetTarget(b)?.action === "dig" &&
      distance(h, streetTarget(b)) > 107
    ) {
      b.radar = 2.2;
      b.ready[2] = 4;
      pop(h, "尋龍針", "#ffdc88");
    } else {
      b.guide = 3.5;
      b.ready[2] = 9.2;
      pop(h, "妙手", "#a1ffb4");
    }
  }
}
function streetMove(b, dt) {
  let h = W.hero,
    a = W.stats,
    r = p.r,
    q = streetTarget(b);
  h.walk = false;
  const {dx,dy,speed}=readDrive();
  const race =
    Math.min(395, a.speed) *
    (b.fast > 0 ? 1.57 : 1) *
    (b.cargo === 1 ? 0.59 : b.cargo === 2 ? 0.73 : 1);
  const pilot = r.afk && !W.to && !dx && !dy && W.manual <= 0;
  if (
    pilot &&
    b.ready[1] === 0 &&
    b.invisible <= 0 &&
    (b.danger > 21 ||
      b.guards.some((g) => g.lock > 0.1 && distance(h, g) < 147))
  )
    streetKey(1);
  if (pilot && b.ready[0] === 0 && distance(h, q) > 471 && !b.minion)
    streetKey(0);
  if (
    pilot &&
    b.ready[2] === 0 &&
    !streetCanQuit(b) &&
    distance(h, q) < 97 &&
    q.seconds > 2
  )
    streetKey(2);
  if (dx || dy) {
    W.to = null;
    W.manual = 0.66;
    walkW(h, { x: h.x + dx * 77, y: h.y + dy * 77 }, race * speed, dt);
  } else if (W.to) {
    walkW(h, W.to, race, dt);
    if (distance(h, W.to) < 5) W.to = null;
  } else if (pilot) {
    let target = q;
    if (distance(h, q) > 320 && b.invisible <= 0) {
      const near = nearest(
        h,
        b.guards.filter(
          (g) =>
            !g.lock &&
            distance(g, h) < 176 &&
            (g.x - h.x) * (q.x - h.x) + (g.y - h.y) * (q.y - h.y) > 0,
        ),
      );
      if (near) {
        const angle =
          Math.atan2(q.y - h.y, q.x - h.x) +
          ((q.y - h.y) * (near.x - h.x) - (q.x - h.x) * (near.y - h.y) < 0
            ? -1
            : 1) *
            0.66;
        target = {
          x: h.x + Math.cos(angle) * 67,
          y: h.y + Math.sin(angle) * 67,
        };
      }
    }
    if (distance(h, q) > 25) walkW(h, target, race, dt);
  }
  if (b.minion) {
    const z = b.minion;
    if (distance(h, z) > 54) walkW(z, h, 179, dt);
  }
}

function spotIntruder(g, h) {
  let d = distance(g, h);
  return (
    d < 64 ||
    (d < g.range && Math.cos(Math.atan2(h.y - g.y, h.x - g.x) - g.angle) > 0.64)
  );
}
function streetPatrol(b, dt) {
  let h = W.hero,
    seen = 0,
    closest = 9999;
  for (let g of b.guards) {
    let active = g.lock > 0;
    g.t += dt * g.speed;
    g.lock = Math.max(0, g.lock - dt);
    let dest = active
      ? h
      : { x: g.ox + g.dx * Math.cos(g.t), y: g.oy + g.dy * Math.sin(g.t) };
    if (distance(g, dest) > 5) g.angle = Math.atan2(dest.y - g.y, dest.x - g.x);
    if (!active || distance(g, h) > 56)
      walkW(g, dest, active ? 164 + b.burn * 8 : 107, dt);
    if (b.invisible <= 0 && spotIntruder(g, h)) {
      if (!active) {
        g.lock = 2.7;
        if (b.t > b.lastWord + 3.1) {
          pop(g, b.friendly ? "留低財物！" : "站住！", "#ffc76b", 20);
          b.lastWord = b.t;
          b.seen++;
        }
      }
    }
    if (g.lock > 0) {
      seen++;
      closest = Math.min(closest, distance(g, h));
    }
  }
  b.alert = seen;
  if (seen && closest < 266)
    b.danger +=
      dt *
      (closest < 88 ? 10.1 : 5.12) *
      (1 + Math.min(seen - 1, 3) * 0.25) *
      (b.friendly ? 0.7 : 1) *
      (b.patrol ? 1.39 : 1);
  else if (b.invisible > 0 || closest >= 314)
    b.danger -= dt * (b.invisible > 0 ? 7.8 : 3.5);
  b.danger = clamp(b.danger, 0, 100);
}
function completeStop(b, q) {
  const h = W.hero;
  let msg = q.n + " · 完成";
  if (q.action === "exit") return endStreet(true);
  if (q.action === "pickup" || q.action === "post") {
    if(!b.friendly)W.carry=b.k===1?1:Math.min(2,W.carry+1);
    if (q.action === "post") b.ready[1] = Math.max(0, b.ready[1] - 1.45);
    if (b.grade < 0) {
      b.grade = Math.random() < 0.58 ? 0 : 1;
      if (b.k === 1) b.cargo = 1;
    } else b.grade = Math.min(4, b.grade + (Math.random() < 0.29 ? 2 : 1));
    msg = streetHue[b.grade] + "色" + (b.k === 1 ? "玉磚" : "密函");
  }
  if (q.action === "block") b.cargo = 1;
  if (q.action === "deliver") {
    b.cargo = 0;
    b.bricks++;
  }
  if (q.action === "rescue") {
    b.minion = { x: q.x, y: q.y, face: 1 };
    b.cargo = 2;
  }
  if (q.action === "doctor") {
    b.minion = null;
    b.cargo = 0;
    b.bricks++;
    msg = "救到第 " + b.bricks + " 人";
  }
  if (q.action === "torch") {
    b.burn++;
    b.sparks.push(q);
    msg = "糧倉着火 +1";
    let next = streetWatch(b, b.guards.length);
    next.x = q.x + 177;
    next.y = q.y - 126;
    b.guards.push(next);
  }
  if (q.action === "dig") b.gold = 1;
  pop(h, msg, b.chain ? streetTint[b.grade] : "#f4e38f", 21);
  tone(433, 704, 0.16, 0.07);
  b.step++;
  b.hold = 0;
  W.to = null;
  if (streetCanQuit(b)) b.ready[2] = 0;
  if (
    streetCanQuit(b) &&
    (b.grade === 4 ||
      (p.r.afk &&
        ((b.plan === 0 && (b.grade >= 2 || b.danger > 62)) ||
          (b.plan === 1 && b.danger >= 83))))
  )
    b.step = b.stops.length - 1;
  note(msg + "　›　" + streetTarget(b).n);
}
function streetStep(dt) {
  let b = W.citadel,
    h = W.hero;
  if (!b || b.complete) return;
  if (b.home !== p.r.origin || b.friendly !== cityFriendly(b.i))
    return endStreet(false, true);
  b.t += dt;
  b.fast -= dt;
  b.invisible -= dt;
  b.guide -= dt;
  b.radar -= dt;
  b.ready = b.ready.map((n) => Math.max(0, n - dt));
  streetMove(b, dt);
  streetPatrol(b, dt);
  const q = streetTarget(b);
  if (b.t >= b.duration || b.danger >= 100) return endStreet(false);
  let blocked =
    q.action === "doctor" && b.minion && distance(q, b.minion) > 164;
  if (distance(h, q) < 101 && !blocked) {
    b.hold += dt * (b.guide > 0 ? 2.37 : 1);
    if (b.hold >= q.seconds) return completeStop(b, q);
  } else b.hold = Math.max(0, b.hold - 0.5 * dt);
}
function streetReward(b) {
  const r = p.r,
    i = b.i,
    k = b.k,
    f = b.friendly;
  const first = r.provinceDay[i] !== r.day;
  const grade = Math.max(0, b.grade);
  const cash =
      (f ? 6600 : 8700) + grade * 5400 + Math.round(67 * Math.min(600, p.lv)),
    gold = 8 + grade * 4,
    salary = 1 + (grade === 4 ? 2 : 0) + (first ? 2 : 0),
    // Cap the repeatable run by actual route time. Turning in early and
    // relaunching cannot manufacture hours of progress in minutes.
    xp = Math.round(Math.min(
      need() * (0.85 + 0.36 * grade + (f ? 0 : 0.5) + (first ? 0.6 : 0)),
      Math.min(32,b.t) * (755 + 40 * grade) + (first ? 2400 : 0),
    ));
  r.capitalFavours[i]++;
  r.raidCount[i * 5 + k]++;
  r.cityWin++;
  r.provinceDay[i] = r.day;
  if (first) r.capitalMarks[i]++;
  r.warCash += salary;
  p.cash += cash;
  p.gold += gold;
  experience(xp);
  record("capital");
  let info = [];
  if (k === 3) {
    const g =
      p.lv >= 860
        ? drop(11)
        : p.lv >= 360
          ? farReward(farIndex(), true, 2)
          : drop(p.lv >= 220 ? 6 : p.lv >= 180 ? 5 : 4);
    addLoot(g);
    if (r.autoEquip) wearBest();
    record("treasure");
    r.gem += 3;
    info.push(item(g, "", "古藏 · 另得三粒寶石"));
  } else if (f) {
    r.nationalRep[r.origin] += 5;
    r.warSupplies += k === 2 ? 4 : 2;
    if (i < 10) r.treaties[i] = Math.min(100, r.treaties[i] + 3);
    if (k === 1) r.temple[r.origin]++;
    if (k === 2) r.herb += 8;
    info.push(
      row(
        "本國聲望 +5 · 軍需 +" + (k === 2 ? 4 : 2),
        k === 1 ? "本國太廟 +1 磚" : k === 2 ? "草藥 +8" : "順利送達",
      ),
    );
  } else {
    record(["spy", "brick", "raid"][k]);
    if(k<2){
      r.contribution+=12;r.clue++;r.book+=2;
      info.push(row("家族貢獻 +12 · 藏寶圖 +1","秘笈 +2"));
    }
    if (k === 2) {
      r.shards+=3;r.merit+=10;addLoot(drop(4));
      info.push(row("劫糧 · 赤晶 +3 · 軍功 +10","戰利品一件"));
      r.exchequer[i] = Math.max(0, r.exchequer[i] - 6);
      r.warSupplies += 2;
    }
    r.treaties[i] = Math.max(0, r.treaties[i] - 3);
    info.push(
      row(
        k === 0
          ? "軍需 +2"
          : k === 1
            ? "太廟攞到 " + W.bricks + " 磚"
            : "軍需 +6 · 對方國庫 −6",
        country(i) + "邦交 −3",
      ),
    );
    if (k < 2 && edict(1)) info.push(row("國探令", "額外一級同軍餉 +1"));
  }
  if (first)
    info.push(row(cityBook[i].name + " · 今日首趟", "鑄圖 +1　·　計埋軍餉 +2"));
  let body =
    row(
      "經驗 +" + num(paceXP(xp)) + "　·　銅錢 +" + num(cash),
      "元寶 +" + gold + "　軍餉 +" + salary,
    ) + info.join("");
  if (b.patrol) body += finishPatrolStage(b);
  return body;
}
function endStreet(win, conflict = false) {
  let b = W.citadel;
  if (!b || b.complete) return;
  b.complete = true;
  W.clear = true;
  keys.clear();
  $("counter").hidden = true;
  const i = b.i;
  let body =
    cityCard(i, 1) +
    row(
      b.title + (b.grade >= 0 ? " · " + streetHue[b.grade] + "色" : ""),
      b.t.toFixed(1) + " 秒 · 警戒 " + Math.floor(b.danger) + "%",
    );
  if (win) {
    body += streetReward(b);
    tone(443, 1080, 0.45);
  } else
    body +=
      "<p>" +
      (conflict
        ? "國籍或盟約已改變，請重新揀任務。"
        : b.danger >= 100
          ? "畀追兵捉到。用 E 煙遁甩開佢哋，警戒滿之前可以提早交貨。"
          : "時間到。用 Q 疾步去下一站，或者撳自動幫手。") +
      "</p>";
  save();
  modal(
    win ? "streetWin" : "streetFail",
    win ? "行動成功" : "返營休整",
    body,
    btn("回程", "leaveStreet(true)") +
      (b.patrol && win
        ? btn("下一站", "leaveStreet();patrolPanel()", true)
        : btn(
            win ? "再走一趟" : "再試",
            "startStreet(" + [i, b.k, !!b.patrol].join(",") + ")",
            true,
            conflict,
          )),
    false,
  );
}
function leaveStreet(detail = false) {
  const b = W.citadel;
  if (!b) return;
  const r = p.r,
    l = b.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) {
    if (b.patrol) patrolPanel();
    else cityDetails(b.i);
  }
}
function streetHelp() {
  const b = W.citadel;
  if (!b) return;
  keys.clear();
  modal(
    "streetHelp",
    b.title,
    cityCard(b.i, 1) +
      "<p>" +
      b.detail +
      "</p>" +
      "<p>行入金圈，等進度滿。紅扇形係巡邏範圍。畀人望到會有追兵，警戒到 100% 就失敗。行遠啲或者隱身可以降返。</p>" +
      "<p>Q 疾步加速，E 煙遁甩開追兵。R 妙手加快工作，藏寶圖會換成探寶針。攞住有顏色嘅密函或者玉磚，可以撳 R 提早帶貨返城門。白、綠、藍、紫、橙依次加獎。</p>" +
      "<p>用方向鍵、點地面或者點細地圖行。空格開關自動。自動都會受巡邏影響。</p>",
    btn("撤退", "leaveStreet(true)") + btn("繼續", "closePanel()", true),
  );
}
function streetInstruction() {
  let b = W.citadel,
    q = streetTarget(b);
  if (!q) return b.title;
  let msg = q.n;
  if (
    q.action === "doctor" &&
    b.minion &&
    distance(b.minion, q) > 164 &&
    distance(W.hero, q) < 102
  )
    msg = "等傷兵過嚟";
  else if (q.action === "dig")
    msg = "尋寶　距離 " + Math.round(distance(W.hero, q));
  return msg + "　" + (b.step + 1) + " / " + b.stops.length;
}
function streetHud() {
  let b = W.citadel;
  if (!b || b.complete) return;
  let q = streetTarget(b),
    n =
      b.grade >= 0
        ? '<b style="color:' +
          streetTint[b.grade] +
          '">' +
          streetHue[b.grade] +
          "色</b>　"
        : "";
  let s =
    n +
    Math.max(0, Math.ceil(b.duration - b.t)) +
    " 秒　·　" +
    (b.invisible > 0
      ? "隱身 " + b.invisible.toFixed(1)
      : b.alert
        ? "追兵 " + b.alert
        : "安全");
  let keysNow = [
    "Q 疾步",
    "E 煙遁",
    streetCanQuit(b)
      ? "R 交貨"
      : q.action === "dig" && distance(W.hero, q) > 107
        ? "R 探寶"
        : "R 妙手",
  ];
  $("counter").classList.toggle("castNow", b.danger > 60);
  setWorld(
    "counter",
    "<strong>" +
      streetInstruction() +
      '</strong><div class="chargeTrack"><i style="width:' +
      Math.floor((100 * b.hold) / q.seconds) +
      '%"></i></div><div class="farStatus">' +
      s +
      '</div><div class="counterChoices">' +
      keysNow
        .map(
          (x, j) =>
            '<button onclick="streetKey(' +
            j +
            ')" ' +
            (b.ready[j] > 0 ? "disabled" : "") +
            ">" +
            (b.ready[j] > 0 ? Math.ceil(b.ready[j]) + " 秒" : x) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
  let pct = Math.floor(b.danger);
  setWorld(
    "objective",
    "<b>" +
      (b.friendly ? "匪徒追蹤" : "守軍警戒") +
      "　" +
      pct +
      '%</b><div class="blood"><i style="width:' +
      pct +
      '%"></i></div>',
  );
}

function sceneryObject(id, x, y, size, rev = false) {
  oval(x, y - 2, size * 0.39, size * 0.092, "#32170b55");
  tile("prop" + Math.floor(id / 6), id % 6, x, y + 3, size, rev);
}
const capitalSets = [
  [1, 0, 3],
  [3, 2, 1],
  [7, 2, 5],
  [8, 5, 6],
  [2, 4, 3],
  [7, 5, 11],
  [3, 8, 9],
  [5, 7, 8],
  [4, 5, 2],
  [1, 2, 5],
  [3, 1, 0],
  [2, 5, 7],
];
function palaceScenery() {
  const t = W.citadel || W.hall;
  if (!t || t.kin) return;
  const i = t.i,
    [a, b, m] = capitalSets[t.general || W.citadel ? i : (i + 5) % 12];
  for (let d of [-1, 1]) {
    const side = d > 0;
    sceneryObject(
      a,
      1152 + d * 541,
      301,
      a === 3 ? 232 : a === 7 ? 191 : 176,
      side,
    );
    sceneryObject(b, 1152 + d * 374, 321, b === 0 ? 113 : 146, !side);
    sceneryObject(m, 1152 + d * 898, 655, m === 3 ? 268 : 172, side);
    sceneryObject(b, 1152 + d * 804, 1045, b === 0 ? 144 : 149, !side);
  }
  if (W.hall) {
    c.save();
    c.globalAlpha = 0.48;
    oval(1152, 660, 510, 335, null, "#7843218c", 3);
    oval(1152, 660, 505, 331, null, "#f5d89e85", 3);
    c.setLineDash([1, 32]);
    c.lineCap = "round";
    oval(1152, 660, 489, 319, null, "#85542899", 7);
    c.restore();
    let z = cityBook[i];
    for (let d of [-1, 1])
      for (let j = 0; j < 4; j++) {
        let x = 1152 + d * (716 + 52 * (j % 2)),
          y = 426 + 151 * j;
        oval(x, y, 28, 8, "#2010054f");
        tile(
          t.general ? "soldiers" + z.group : "zguard" + palaces[i].page,
          z.j,
          x,
          y + Math.sin(W.time * 2 + j) * 2,
          88,
          d === -1,
        );
      }
  }
}
function courtParticles() {
  const v = W.citadel || W.hall;
  if (!v) return;
  const index = v.i;
  const col = [
    "#ffcf66",
    "#f0fcff",
    "#b7e095",
    "#c7f6ff",
    "#ffe477",
    "#ffa9ce",
    "#ffe498",
    "#e0a1ff",
    "#fff19d",
    "#a1d9f6",
    "#e6e2c9",
    "#fae3a7",
  ][index];
  const down = [1, 2, 3, 5, 10].includes(index),
    wind = [1, 3, 6, 9, 10].includes(index) ? 74 : 33;
  c.save();
  for (let j = 0; j < 65; j++) {
    const z = (W.time + 13.43 * j) % 241.2;
    const x = (764 * j + 28 * Math.sin(z * 0.77) + wind * z) % 2304,
      y = (1147 * j + z * 48) % 1296;
    c.globalAlpha = 0.32 + 0.29 * Math.sin(z * 1.8 + j);
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(
      x,
      down ? y : 1296 - y,
      j % 3 === 0 ? 2.7 : 4,
      index === 9 ? 1 : 2.6,
      Math.sin(j + z),
      0,
      tau,
    );
    c.fill();
  }
  c.restore();
}
function streetDots(dot) {
  const b = W.citadel,
    q = streetTarget(b);
  for (let g of b.guards) dot(g, g.lock ? "#ff391b" : "#ffad9b", 3);
  if (q && (q.action !== "dig" || b.radar > 0)) dot(q, "#ffdd59", 8);
}
function paintStreet() {
  const b = W.citadel,
    h = W.hero,
    q = streetTarget(b),
    z = cityBook[b.i];
  if (!q) return;
  for (let g of b.guards) {
    c.save();
    c.translate(g.x, g.y);
    c.rotate(g.angle);
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, g.range, -0.87, 0.87);
    c.closePath();
    c.fillStyle =
      b.invisible > 0 ? "#ed675510" : g.lock ? "#f8393070" : "#ff601940";
    c.strokeStyle = g.lock ? "#ff3e26" : "#c54531a6";
    c.lineWidth = 2.4;
    c.fill();
    c.stroke();
    c.restore();
  }
  let shown = new Set();
  for (let j = b.step; j < b.stops.length; j++) {
    let m = b.stops[j],
      key = m.x + "_" + m.y;
    if (shown.has(key)) continue;
    shown.add(key);
    if (
      m.action === "dig" &&
      (m !== q || (distance(m, h) > 176 && b.radar <= 0))
    )
      continue;
    const active = q === m;
    c.save();
    if (!active) c.globalAlpha = 0.71;
    if (active) oval(m.x, m.y, 107, 85, "#ffea5244", "#ffe981", 4);
    if (m.art < 12)
      sceneryObject(
        m.art,
        m.x,
        m.y - 7,
        m.art === 9 ? 111 : m.art === 2 ? 137 : m.art === 5 ? 124 : 132,
      );
    else {
      if (m.art === 12) tile("emblems", 5, m.x, m.y - 7, 81);
      else tile("soldiers" + z.group, z.j, m.x, m.y - 12, 84);
    }
    c.restore();
    if (active || m.action === "exit") {
      textW(m.n, m.x, m.y + 28, 24, active ? "#fff3b2" : "#f6f1df");
      if (active) {
        oval(
          m.x,
          m.y,
          115 + 7 * Math.sin(W.time * 6),
          94,
          null,
          "#fff6a6",
          2.5,
        );
        if (b.hold > 0)
          meter(m.x, m.y + 53, b.hold / m.seconds, 129, "#ffe682");
      }
    }
  }
  for (let m of b.sparks)
    sceneryObject(0, m.x, m.y, 120 + 8 * Math.sin(W.time * 7));
  for (let g of b.guards.slice().sort((a, b) => a.y - b.y)) {
    oval(g.x, g.y, 35, 11, "#32180d61");
    tile(
      b.friendly ? "bandits0" : "soldiers" + z.group,
      b.friendly ? (b.i + g.j) % 6 : z.j,
      g.x,
      g.y + 2 * Math.sin(W.time * 13 + g.j),
      g.lock ? 107 : 92,
      g.face > 0,
    );
    if (g.lock > 0) textW("！", g.x, g.y - 107, 39, "#ff7d63");
  }
  if (b.minion) {
    let z1 = b.minion;
    tile("soldiers" + z.group, z.j, z1.x, z1.y, 89, z1.face > 0);
    textW("傷兵", z1.x, z1.y - 90, 19, "#a8ffbc");
  }
  if (b.invisible > 0) oval(h.x, h.y - 36, 64, 79, "#a893ff37", "#e9dbff", 3);
  if (b.cargo === 1) tile("emblems", 7, h.x + 53, h.y - 59, 53);
  if (q.action === "dig" && b.radar <= 0) {
    const angle = Math.atan2(q.y - h.y, q.x - h.x);
    hallArrow({
      x: h.x + 245 * Math.cos(angle),
      y: h.y + 245 * Math.sin(angle),
    });
  } else hallArrow(q);
}
