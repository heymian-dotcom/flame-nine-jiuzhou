"use strict";
const W = { hero: null, log: [], time: 0, paint: 0, last: 0, dirty: true },
  worldSize = [2304, 1296],
  mid = { x: 1152, y: 648 };
const coords = (x, y) => ({ x, y });
function note(s, c = "#ffdda1") {
  W.log.push({ s, c });
  if (W.log.length > 4) W.log.shift();
  W.dirty = true;
}
function announce(s) {
  W.announce = s;
  W.announceTime = 2.2;
  W.dirty = true;
}
function saveWorld() {
  if (W.hero && ["town", "wild"].includes(W.type)) {
    p.r.x = Math.round(W.hero.x);
    p.r.y = Math.round(W.hero.y);
    p.r.hpRatio = clamp(W.hero.hp / worldStats().hp, 0.02, 1);
  }
  save();
}
function newMap(type, name, map, lv, x = 1152, y = 715) {
  clearHands();
  $("realm").classList.toggle("inMission", !["town", "wild"].includes(type));
  $("realm").classList.toggle("encounter", ["voyage", "deep"].includes(type));
  W.rift = type === "wild" && p.r.zone >= 45 ? wilds[p.r.zone - 45] : null;
  W.riftStats = null;
  W.riftClock = 0;
  W.riftSeq = 0;
  W.riftNext = 1.35;
  W.riftEvent = 9;
  W.fieldDanger = null;
  W.fieldGift = null;
  W.far =
    type === "wild" && p.r.zone >= 21 && !W.rift
      ? horizons[p.r.zone - 21]
      : null;
  W.voyage = W.deep = W.dangers = null;
  W.oathComrades = [];
  W.oathTime = 0;
  W.mirrorWait = 2.35;
  W.mirrorFlash = null;
  W.watch = null;
  $("realm").classList.remove("watching");
  W.flight = W.jump = W.lastLeap = null;
  W.stepLeft = 0;
  $("realm").classList.remove("inSky");
  W.boat = null;
  $("realm").classList.remove("racing");
  $("realm").classList.remove("onStreet");
  W.citadel = null;
  W.cubSpecies = -1;
  W.cubTurns = 0;
  W.regaliaClock = 2.5;
  W.regaliaRev = 0;
  W.lab = null;
  $("realm").classList.remove("inLab");
  W.out = null;
  W.hall = null;
  W.charmTimer = 3;
  W.charmSeq = 0;
  W.pvp = null;
  W.passers = [];
  W.herd = null;
  W.beastClock = 2;
  $("realm").classList.remove("taming");
  W.relicClock = 4;
  W.cup = null;
  $("realm").classList.toggle("cup", type === "cup");
  W.trial = null;
  $("counter").hidden = true;
  if (series && type !== "dungeon") terminateSeries();
  stopTraining();
  keys.clear();
  closePanel();
  Object.assign(W, {
    type,
    lootUntil: 0,
    schoolAuras: [],
    cohortT: 3,
    name,
    map,
    lv,
    ritual: undefined,
    ritualNext: 3,
    chillFree: 0,
    rekindled: false,
    standards: [],
    wagon: null,
    seat: -1,
    runner: null,
    standard: null,
    soulCD: 3,
    alarm: 0,
    hero: { x, y, face: 1, cd: 0, swing: 0, lastHit: -10, hp: worldStats().hp },
    nodes: [],
    mobs: [],
    strikes: [], recovery:null, bufferedAction:null, hitStops:[], corpses:[], bossFall:null, fallRewards:[],
    effects: [],
    warnings: [],
    companions: [],
    cool: [0, 0, 0, 0],
    to: null,
    target: null,
    guide: null,
    manual: 0,
    shield: 0,
    gather: null,
    announceTime: 0,
    elapsed: 0,
    dead: 0,
    clear: false,
    dirty: true,
    enemy: null,
    flag: null,
    tally: 0,
    wait: 0,
    spawned: 0,
    buff: 0,
  });
  W.hero.hp = worldStats().hp;
  W.back = worldArt(map);
  setupVisitors();
  if (W.rift) {
    worldArt("riftLord" + W.rift.c);
    worldArt("riftFoe" + W.rift.c);
  } else if (W.far) {
    worldArt("regent" + W.far.c);
    worldArt("sentry" + W.far.c);
  } else if (type === "wild" && p.r.zone >= 15) {
    worldArt("monarchs");
    worldArt("bestiary");
  }
  W.cam = null;
  mixScore();
}
function node(kind, x, y, label, idx = 0, fn = null) {
  let a = { kind, x, y, label, idx, fn, timer: 0 };
  W.nodes.push(a);
  return a;
}
function spawn(x, y, id, elite = false, boss = false, scale = 1) {
  let lv = W.lv,
    levelFactor =
      (1 + 0.083 * lv + 0.00085 * Math.min(lv, 240) * lv) *
      (W.type === "wild" && p.r.zone >= 14 ? 1.47 + (p.r.zone - 14) * 0.27 : 1),
    hard = W.type === "dungeon" ? [1, 1.7, 2.8][p.r.run.hard] : 1;
  let hp = Math.round(
    (boss ? 7100 : elite ? 1280 : 360) * levelFactor * scale * hard,
  );
  let high = W.type === "wild" && p.r.zone >= 15 && !W.far && !W.rift;
  let m = {
    high,
    x,
    y,
    id,
    elite,
    boss,
    hp,
    max: hp,
    lv,
    atk: Math.round(
      (boss ? 105 : elite ? 53 : 25) *
        (1 + 0.077 * lv + 0.00065 * Math.min(lv, 230) * lv) *
        scale *
        Math.sqrt(hard),
    ),
    home: coords(x, y),
    cd: rand(0.4, 1.5),
    next: rand(1.6, 3.1),
    alive: true,
    swing: 0,
    face: -1,
    walk: false,
    stun: 0,
    drift: rand(0, 6.3),
    name: high
      ? (boss ? highLords : highBeasts)[id]
      : boss
        ? lordNames[id]
        : beastNames[id],
  };
  if (W.rift) riftSpawn(m);
  else if (W.far) {
    m.far = horizons[(W.far.c % 4) * 6 + id];
    m.name = boss ? m.far.boss : m.far.mob;
  }
  W.mobs.push(m);
  return m;
}
function travel(z, resume = false) {
  const r = p.r,
    [title, lv, map, ids, lord] = zones[z];
  if (!canReach(z)) return toast("需要 Lv." + lv + " 先可以前往");
  let x = resume ? r.x : 1152,
    y = resume ? r.y : 651;
  r.zone = z;
  r.afk = false;
  newMap(z ? "wild" : "town", title, map, z >= 13 ? p.lv : lv, x, y);
  if (resume) W.hero.hp = Math.max(1, Math.round(worldStats().hp * r.hpRatio));
  if (!z) {
    node("npc", 874, 494, "村長 · 陶伯", 0);
    node("npc", 1440, 477, "藥師 · 青蘿", 1);
    node("npc", 1665, 640, "鐵匠 · 石開", 2);
    node("npc", 812, 817, "獵手 · 紅袖", 3);
    node("npc", 1422, 807, "軍侯 · 岳騰", 4);
    node("npc", 769, 651, "商賈 · 錢掌櫃", 5);
    node("portal", 1150, 435, "翠竹林", 0, () => {
      travel(1);
      guide("kill");
    });
    node("portal", 1700, 812, "副本入口", 1, () => worldPanel("dungeons"));
    node("house", 1120, 910, "桃溪別院", 0, estatePanel);
    node("fish", 1528, 980, "垂釣", 0);
    node("fish", 1720, 975, "垂釣", 0);
  } else {
    for (let i = 0; i < 42; i++) {
      let x = 250 + (i % 7) * 294 + rand(-85, 85),
        y = 324 + Math.floor(i / 7) * 136 + rand(-52, 52);
      if (distance({ x, y }, mid) < 135) x += 210;
      spawn(x, y, pick(ids), i % 9 === 2);
    }
    W.bossClock = Math.max(0, (r.bossTime[z] - Date.now()) / 1000);
    if (!W.bossClock) spawn(1890, 392, lord, true, true, 1.1);
    for (let i = 0; i < 12; i++)
      node(
        i % 2 ? "herb" : "ore",
        rand(260, 2050),
        rand(330, 1030),
        i % 2 ? "靈草" : "晶礦",
      );
    node("portal", 240, 660, "桃溪村", 0, () => travel(0));
    node(
      "portal",
      2045,
      945,
      z === zones.length - 1 ? "桃溪村" : zones[z + 1][0],
      0,
      () => travel(z === zones.length - 1 ? 0 : z + 1),
    );
  }
  if (!resume) announce(title);
  if (z >= 15) note(zones[z][5]);
  saveWorld();
}
function restartWorld() {
  let r = p.r;
  W.log = [];
  today();
  weekReset();
  let auto = r.afk;
  travel(canReach(r.zone) ? r.zone : 0, true);
  r.afk = auto && r.zone !== 0;
  note(country() + "　" + p.name + "，歡迎返嚟。", "#ffdf80");
  if (r.restWild || r.restBank)
    note("休整 · 野外雙倍 " + r.restWild + " 隻，補領經驗去每日。", "#ffe292");
  else note("點主線自動趕路，或點地面自由行。", "#ffeacc");
}
const roomNames = [
  "掃蕩前哨",
  "護住鎮魂燈",
  "破解三印",
  "精英突襲",
  "決戰首領",
];
function dungeon(id, hard = p.r.hard, resume = false, inSeries = false) {
  if (series && !inSeries) terminateSeries();
  let r = p.r;
  if (!resume) {
    if (p.lv < dungeonLevel[id]) return toast("未到開放等級");
    if (r.run && !confirm("開新副本會取代目前房間進度，繼續？")) return;
    r.run = {
      id,
      hard,
      room: 0,
      lv: Math.max(dungeonLevel[id], Math.floor(p.lv * 0.82)),
      bonus: 0,
    };
  }
  const run = r.run,
    j = run.room;
  id = run.id;
  newMap(
    "dungeon",
    dungeonNames[id] + " · " + (j + 1) + "/5",
    dungeonMaps[id],
    run.lv,
  );
  W.ritual = id;
  W.room = [0, 1, 2, 3, 4][j];
  if (id % 2 && j > 0 && j < 4) W.room = 4 - j;
  r.afk = true;
  save();
  W.buff = run.bonus;
  let n = [20, 7, 12, 9, 5][W.room];
  for (let i = 0; i < n; i++) packEnemy(i, n, W.room === 3 || i % 7 === 5);
  if (W.room === 1) {
    W.flag = {
      x: 1152,
      y: 620,
      hp: worldStats().hp * 2,
      max: worldStats().hp * 2,
    };
    W.spawned = 1;
  }
  if (W.room === 2)
    for (let i = 0; i < 3; i++)
      node(
        "seal",
        [656, 1520, 1590][i],
        [515, 398, 900][i],
        "解封 " + (i + 1),
        i,
      );
  if (W.room === 4)
    spawn(
      1550,
      584,
      id,
      true,
      true,
      2.45 + 0.06 * (run.hard === 0 ? Math.min(15, r.depth[id]) : r.depth[id]),
    );
  if (id === 3)
    for (let j = 0; j < 4; j++)
      node("herb", rand(640, 1670), rand(390, 900), "解毒草");
  announce(roomNames[W.room] + " · " + rites[id]);
}
function packEnemy(i, n, elite = false) {
  const a = (i / n) * Math.PI * 2 + W.elapsed;
  return spawn(
    1150 + rand(400, 710) * Math.cos(a),
    650 + rand(240, 365) * Math.sin(a),
    (i + (p.r.run?.id || 0)) % 6,
    elite,
  );
}
function nextRoom(boon) {
  if (W.type !== "dungeon" || !W.clear || !p.r.run) return;
  let r = p.r;
  r.run.room++;
  r.run.bonus = boon;
  dungeon(0, 0, true, !!series);
}
function enterEvent(type) {
  let r = p.r,
    lv = p.lv;
  const names = {
    spy: "刺探軍情",
    brick: "太廟奪磚",
    tower: "通天塔 · " + (r.tower + 1) + " 層",
    arena: "比武擂台",
    guild: "家族討伐",
  };
  const border = ["spy", "brick"].includes(type);
  newMap(
    type,
    names[type],
    border
      ? "outpost"
      : type === "guild"
        ? "marsh"
        : type === "tower"
          ? pick(dungeonMaps)
          : "field",
    type === "tower" ? Math.max(1, Math.floor((r.tower + 1) * 1.55)) : lv,
    border ? 345 : 1000,
    670,
  );
  r.afk = !border;
  announce(W.name);
  if (border) {
    W.foreign = r.enemies;
    W.alarm = 0;
    W.carry = 0;
    for (let i = 0; i < 12; i++) {
      let a = spawn(
        610 + (i % 4) * 365,
        324 + Math.floor(i / 4) * 326,
        5,
        i % 4 === 3,
      );
      a.guard = true;
      a.name = foe() + "守衛";
    }
    if (type === "spy") {
      node("spy", 1900, 362, "密函", 0);
      node("spy", 1880, 947, "兵符", 1);
    } else node("brick", 1925, 650, "太廟金磚", 0);
    node("escape", 305, 670, "接應點", 0);
  } else if (type === "arena") {
    let a = spawn(1450, 655, r.arena % 6, true, true, 1 + r.arena * 0.028);
    a.rival = true;
    a.name = pick(["冷月", "嶽飛鴻", "霜華", "北辰", "蘭若", "孤舟"]);
    W.opponent = a;
  } else if (type === "guild") {
    for (let i = 0; i < 16; i++) packEnemy(i, 16, i % 5 === 0);
    spawn(1650, 455, (r.today.guild || 0) % 6, true, true, 3 + r.guild * 0.12);
  } else {
    for (let i = 0; i < 10 + (r.tower % 5) * 2; i++)
      packEnemy(i, 18, i % 4 === 1);
    if ((r.tower + 1) % 3 === 0)
      spawn(1510, 620, r.tower % 6, true, true, 1.4 + r.tower * 0.014);
  }
}
function huntChest() {
  stopTraining(true);
  W.to = W.gather = W.guide = null;
  if (!p.r.clue) return toast("完成一個懸賞即可獲得藏寶圖");
  if (W.type !== "wild") travel(levelZone());
  let a =
    W.nodes.find((a) => a.kind === "treasure" && !a.timer) ||
    node("treasure", rand(305, 1990), rand(330, 980), "藏寶地");
  W.target = a;
  p.r.afk = false;
  closePanel();
}
function clearRoom() {
  const r = p.r;
  W.clear = true;
  let reward = null,
    desc = "",
    actions = "";
  const back = btn("返村", "travel(0)");
  if (W.type === "dungeon" && r.run.room < 4) {
    experience(need() * 0.09);
    p.cash += 1600;
    r.gem++;
    save();
    if (series?.kind === "dungeon") {
      wearBest();
      return nextRoom(series.bonus);
    }
    modal(
      "pass",
      "第 " + (r.run.room + 1) + " 室 · 破關",
      "<center>" +
        roomNames[W.room] +
        "完成 · 獲得 1 寶石及 1,600 銅錢<p>為下一間房揀一項增益，進入後會記錄進度。</p></center>",
      btn("猛攻 +35%", "nextRoom(1)", true) +
        btn("減傷 40%", "nextRoom(2)") +
        btn("吸血 8%", "nextRoom(3)") +
        btn("暫離", "leaveRoom()"),
      false,
    );
    return;
  }
  if (W.type === "dungeon") {
    let { id, hard } = r.run;
    r.depth[id]++;
    r.souls[id % 3] += hard + 1;
    record("dungeon");
    r.run = null;
    reward = drop(hard === 2 || r.depth[id] % 3 === 0 ? 4 : 3);
    reward.i = id;
    r.shards += 2 + hard;
    r.book += 5;
    r.gem += 2;
    desc =
      "專屬掉落 · " +
      slots[id] +
      "　赤晶 +" +
      (2 + hard) +
      "　秘笈 +5　" +
      soulCards[id % 3][0] +
      "魂玉 +" +
      (hard + 1);
    actions = btn("再刷一次", "dungeon(" + id + "," + hard + ")", true);
  } else {
    let k = W.type;
    record(k);
    if (k === "tower") {
      r.tower++;
      r.gem += 2;
      reward = drop(r.tower % 5 ? 3 : 4);
      desc = "已登上 " + r.tower + " 層 · 寶石 +2";
      actions =
        btn("強攻 ↑", "climb(0)", true) +
        btn("氣血 ↑", "climb(1)") +
        btn("急速 ↑", "climb(2)");
    }
    if (["assassin", "survey", "escort"].includes(k)) {
      const wasClient = errand()?.task === k,
        wasMail = paperTask()?.kind === k;
      desc = wasClient
        ? "任務完成 · 返村交差"
        : wasMail
          ? "家書任務完成"
          : "同行任務完成";
      actions = wasClient
        ? btn("找委託人", "followErrand()", true)
        : wasMail
          ? btn("烽火家書", "travel(0);paperPanel()", true)
          : btn("回別院", "travel(0);estatePanel()", true);
    }
    if (k === "omen") {
      let first = r.omenDay !== r.day;
      r.omenDay = r.day;
      r.omenWins++;
      if (first) r.tokens += 3;
      reward = drop(4);
      desc = first ? "今日首勝 · 星印 +3" : "幻境挑戰完成";
      actions = btn("七曜獎勵", "travel(0);openOmen()", true);
    }
    if (k === "raid" || k === "fort") {
      finishFront();
      reward = drop(4);
      desc =
        (W.seat < 0 ? "實戰告捷" : "攻佔 " + province[W.seat][0]) +
        " · 赤晶 +3";
      actions = btn("戰況圖", "travel(0);frontierPanel()", true);
    }
    if (k === "arena") {
      r.arena++;
      r.book += 4;
      desc = "勝場 " + r.arena + " · 秘笈 +4";
      actions = btn("下一位", "enterEvent('arena')", true);
    }
    if (k === "guild") {
      r.contribution += 35;
      reward = drop(4);
      desc = "家族貢獻 +35";
      actions = btn("再討伐", "enterEvent('guild')", true);
    }
    if (k === "spy" || k === "brick") {
      r.contribution += 12;
      r.clue++;
      desc =
        "家族貢獻 +12 · 藏寶圖 +1 · 軍餉 +" +
        (edict(1) ? 2 : 1) +
        (k === "brick" ? " · 搬返 " + W.bricks + " 磚" : " · 軍糧 +2");
      actions = btn("再出發", "enterEvent('" + k + "')", true);
    }
  }
  grant(8000, 32, 2, 0.45);
  if (reward) {
    addLoot(reward);
    save();
  }
  if (series?.kind === "dungeon" && W.type === "dungeon")
    return seriesComplete(true);
  modal(
    "pass",
    W.name + " · 得勝",
    "<center>" +
      desc +
      "<p>8,000 銅錢 · 32 元寶 · 額外秘笈 +2</p></center>" +
      (reward
        ? '<div class="grid">' +
          item(reward, "", better(reward) ? "可提升戰力" : "已放入行囊") +
          "</div>"
        : ""),
    back + btn("換裝", "equipWorld()") + actions,
    false,
  );
}
function leaveRoom() {
  if (p.r.run && W.clear) p.r.run.room++;
  travel(0);
}
function climb(i) {
  if (!W.clear) return;
  p.r.boons[i]++;
  save();
  enterEvent("tower");
}
function interact(a) {
  if (a.kind === "npc") {
    W.target = null;
    meet(a.idx);
    return;
  }
  if (a.kind === "exit") {
    W.target = null;
    return toast("護住行商一齊到渡口");
  }
  if (a.fn) {
    W.target = null;
    a.fn();
    return;
  }
  if (a.kind === "escape") {
    if (W.carry >= (W.type === "spy" ? 2 : 1)) clearRoom();
    else toast("先取得敵方物品");
    W.target = null;
    return;
  }
  W.gather = {
    node: a,
    t: 0,
    max: a.kind === "fish" ? 2.6 : a.kind === "brick" ? 2 : 1.15,
  };
  W.target = null;
}
function completeNode(a) {
  let r = p.r,
    k = a.kind;
  a.timer = ["herb", "ore", "fish"].includes(k)
    ? k === "fish"
      ? 3
      : 18
    : Infinity;
  if (k === "herb" && W.ritual === 3) {
    W.chillFree = 13;
    W.hero.hp = W.stats.hp;
    note("解毒成功 · 免疫 13 秒");
  }
  if (k === "fish" || k === "ore" || k === "herb") {
    r[k]++;
    r.contribution++;
    record(k);
    experience(need() * 0.012);
    note(a.label + " +1 · 家族貢獻 +1", "#97ffb6");
  }
  if (k === "treasure") {
    r.clue--;
    r.shards += 3;
    r.gem += 4;
    record(k);
    let item = drop(Math.random() < 0.28 ? 4 : 3);
    addLoot(item);
    announce("寶藏 · " + grades[item.g] + slots[item.i]);
    note("寶石 +4 · 赤晶 +3");
  }
  if (k === "spy" || k === "brick") {
    W.carry++;
    if (k === "brick") {
      W.alarm = 12;
      for (let i = 0; i < 5; i++)
        spawn(1400, 320 + i * 160, 5, true).guard = true;
    }
    announce(
      W.carry >= (W.type === "spy" ? 2 : 1) ? "返回左方接應點" : "仲有一份情報",
    );
  }
  if (k === "survey") W.tally++;
  if (k === "seal") {
    W.tally++;
    for (let i = 0; i < 4; i++) packEnemy(i, 4, true);
    announce("封印解除 " + W.tally + " / 3");
  }
  if (W.guide === k) {
    const story = currentStory();
    if (
      (!W.nightGather && story.kind === k && r.progress === story.goal) ||
      --W.harvest <= 0
    )
      W.guide = null;
    else
      W.target = nearest(
        W.hero,
        W.nodes.filter((x) => x.kind === k && !x.timer),
      );
  }
  saveWorld();
}
function fxW(type, x, y, data = {}, life = 0.55) {
  W.effects.push({ type, x, y, ...data, life, t: life });
}
function pop(a, s, c = "#fff3ac", size = 19) {
  fxW(
    "word",
    a.x + rand(-20, 20),
    a.y - (a.boss ? 146 : 82),
    {
      s,
      c,
      size,
      portrait: !!a.boss || a === W.hero || !!a.apex,
      crown: !!a.boss || !!a.apex,
      side:
        a === W.hero ? (W.enemy?.x < a.x ? 1 : -1) : a.x >= W.hero.x ? 1 : -1,
    },
    0.78,
  );
}
function lootMob(a) {
  let r = p.r,
    wild = W.type === "wild";
  rememberFall(a);
  a.alive = false;
  if (a.labUnit) return labKill(a);
  if (a.frontier) return outDead(a);
  if (a.apex) return huntLoot(a);
  if (a.inHall) return palaceDown(a);
  if (a.challenger) return;
  a.respawn = a.boss ? 65 : a.elite ? 24 : 11;
  if (W.type === "march") marchKill(a);
  if (W.voyage || W.deep) return voyageKill(a);
  p.kills++;
  r.mastery[r.job]++;
  W.tallyKills = (W.tallyKills || 0) + 1;
  const index = a.id + (a.boss ? 6 : 0) + (a.high ? 12 : 0);
  if (a.rift) riftKills(a);
  else if (a.far) r.horizonBook[a.far.i + (a.boss ? 24 : 0)]++;
  else if (!a.guard && !a.rival && !a.demon && !a.sealGuard) r.codex[index]++;
  if (wild) {
    huntCredit(a);
    record("kill");
    if (a.elite && !a.boss) record("elite");
    if (r.zone >= 13 && a.elite && (a.boss || Math.random() < 0.16))
      r.stardust += a.boss ? 3 : 1;
    if (a.boss) {
      record("boss");
      r.bossTime[r.zone] = Date.now() + 65000;
      let spirit = (r.zone - 1) % 3;
      r.souls[spirit]++;
      note(soulCards[spirit][0] + "魂玉 +1", "#acf7ff");
      r.shards++;
      r.clue++;
      r.contribution += 8;
    }
  }
  let xp = Math.round(
    (11 + 0.68 * a.lv) *
      (1 + oathBattleBonus(0) + 0.015 * companySize() + (r.ally ? 0.01 : 0)) *
      (tonicOn(0) ? 1.5 : 1) *
      (mealOn(0) ? 1.25 : 1) *
      (wild && r.warInspire > r.minutes * 60 ? 1.2 : 1) *
      (r.origin === 7 && wild ? 1.08 : 1) *
      (nationRank() >= 8 ? 1.12 : 1) *
      (a.boss ? 15 : a.elite ? 4 : 1) *
      (1 + r.rebirth * 0.1) *
      (W.type === "march" ? 1 + 0.16 * r.expTactic[8] : 1),
  );
  if (wild) xp = restField(Math.round(xp * (1 + lanternGrade(2) * 0.02)));
  xp = huntXP(xp);
  experience(xp, true);
  if (W.training) {
    W.training.kills++;
    if (a.boss) W.training.boss++;
    W.training.xp += xp;
  }
  const pay = Math.round((18 + 3 * a.lv) * (a.boss ? 32 : a.elite ? 6 : 1));
  p.cash += pay;
  if (aidActive()) W.training.coins += pay;
  if (a.elite) r.book++;
  if (r.job === 3)
    W.hero.hp = Math.min(worldStats().hp, W.hero.hp + worldStats().hp * 0.05);
  if (
    a.boss ||
    Math.random() < (a.elite ? 0.5 : 0.075) * (tonicOn(1) ? 1.5 : 1)
  ) {
    let g = a.boss
        ? Math.random() < 0.23
          ? 4
          : 3
        : a.elite
          ? pick([2, 3, 3])
          : pick([1, 1, 2, 2, 3]),
      item = drop(g);
    if (
      wild &&
      a.boss &&
      r.zone >= 13 &&
      Math.random() < (r.zone >= 14 ? 0.43 : 0.19)
    ) {
      g = 5;
      item = drop(g);
    }
    if (a.high && a.boss) {
      item = highLoot(a, item);
      g = item.g;
    }
    if (a.rift && a.boss) {
      item = riftDrop(a.rift.i);
      g = item.g;
    }
    if (a.far && a.boss) {
      item = farReward(a.far.i);
      g = item.g;
    }
    item.l = Math.min(p.lv, a.lv + Math.ceil(a.lv * 0.3) + 4);
    const before = aidActive() ? p.gear.slice() : null;
    addLoot(item);
    afterFall(() => {
      note("拾取　" + gearTitle(item) + "　Lv." + item.l, colors[g]);
      if (a.boss || g >= 5) {
        W.lootUntil = W.time + 3;
        setWorld(
          "rareLoot",
          gearIcon(item) +
            '<div style="color:' +
            colors[g] +
            '">' +
            gearTitle(item) +
            "<small>Lv." +
            item.l +
            " · " +
            affixName(item) +
            "</small></div>",
        );
      }
      fxW("loot", a.x, a.y, { g, slot: item.i }, 1.25);
      if (g >= 3) tone(870, 1670, 0.3, 0.045);
    });
    if (W.training && g >= 3) W.training.gear[g - 3]++;
    if (r.autoEquip || W.training) wearBest();
    if (before && aidActive()) aidSort(W.training, item, before);
  }
  if (a.boss) announce(a.name + " 已伏誅");
  ritualDeath(a);
  if (p.r.hitText === 1 || a.elite || (p.lv < 100 && p.r.hitText !== 2))
    fxW(
      "word",
      a.x,
      a.y - 27,
      { s: "經驗 +" + combatAmount(xp), c: "#b3ff81", size: 16 },
      0.72,
    );
}
function deal(m, power, hero = true) {
  if (!m?.alive || (m.boss && aidActive())) return;
  // Keep pressure on a boss with a held attack. Only player blows
  // and skills earn the bonus, before shields, limits and immunity.
  if (hero && (resolvingStrike?.held ?? striking()) && m.boss && (W.hall || W.voyage || W.out || W.lab || W.trial))
    power *= 1.35;
  let a = W.stats,
    crit = hero && Math.random() < a.crit,
    d = Math.round(
      power *
        (W.standard?.alive && m !== W.standard ? 0.29 : 1) *
        rand(0.9, 1.12) *
        (crit ? 1.85 : 1) *
        (W.buff === 1 ? 1.35 : 1),
    );
  if (m.labUnit) {
    d = labHit(m, d);
    if (d <= 0) return;
  }
  if (m.frontier) {
    d = outDamage(m, d);
    if (d <= 0) return;
  }
  if (m.apex) d = Math.min(d, Math.ceil(m.max * 0.026));
  if (m.rift && m.boss) d = Math.min(d, Math.ceil(m.max * 0.032));
  if (m.inHall) {
    d = palaceHit(m, d);
    if (d <= 0) return;
  }
  if (m.challenger) d = duelHit(m, d);
  if (W.deep && m !== W.voyage.b) d = abyssDamage(m, d);
  if (m.voyager) {
    d = voyageHit(m, d);
    if (d <= 0) return;
  }
  if (m.demon) {
    d = hitLimit(m, d);
    if (d <= 0) return;
  }
  if (hero)
    W.hero.hp = Math.min(
      a.hp,
      W.hero.hp +
        Math.min(
          d,
          m.hp,
          W.lab?.tier && W.lab.boss
            ? a.hp * (W.lab.tier === 2 ? 0.045 : 0.096)
            : Infinity,
        ) *
          (a.mods[1] / 100 +
            (W.buff === 3 ? 0.08 : 0) +
            (p.r.job === 5 ? 0.035 : 0)),
    );
  m.hp -= d;
  if (hero && d>0) registerContact(W.hero,m,W.time,crit,m.hp<=0,aidActive());
  m.hit = 0.11;
  m.flashUntil = W.time + .075;
  m.flashFrame = performance.now();
  floatingHit(m, d, crit, crit ? "#ffb03b" : "#fff9dc", crit ? 23 : 17);
  if (m.hp <= 0) lootMob(m);
}
function hurt(amount) {
  if (W.jump) return;
  let a = W.stats,
    h = W.hero;
  let damage = Math.ceil(
    amount *
      (W.deep && !W.voyage.trial
        ? Math.max(0.3, 1 - p.r.abyssBuild[5] * 0.18)
        : 1) *
      (0.48 + 50 / (97 + a.def)) *
      (p.r.origin === 4 ? 0.95 : 1) *
      (p.r.job === 0 ? 0.8 : 1) *
      (W.type === "march" ? Math.max(0.4, 1 - p.r.expTactic[1] * 0.08) : 1) *
      (W.buff === 2 ? 0.6 : 1) *
      (W.shield > 0 ? 0.28 : 1),
  );
  h.hp -= damage;
  h.lastHit = W.time;
  h.hit = 0.12;
  h.guardFlash=W.time;
  floatingHit(h, damage, false, "#ff8566", 16, false, true);
}
function walkW(u, to, v, dt) {
  let d = distance(u, to);
  if (d < 1) return;
  let k = Math.min(1, (dt * v) / d);
  const swing = u === W.hero && blows.get(u);
  if (swing && W.time - swing.at < .17) u.face = swing.face;
  else if (Math.abs(to.x-u.x) > 1) u.face = to.x > u.x ? 1 : -1;
  u.x += (to.x - u.x) * k;
  u.y += (to.y - u.y) * k;
  u.walk = true;
  u.x = clamp(u.x, 180, 2115);
  u.y = clamp(u.y, 280, 1080);
}
function worldCast(i, automatic = false, aim = null) {
  if (W.citadel) return;
  if (menu || W.dead || W.cool[i] > 0 || W.clear) return;
  let a = (W.stats = worldStats()),
    h = W.hero,
    j = p.r.job;
  if (i === 3) {
    if (h.hp >= a.hp && (automatic || W.type!=="town")) {
      if(!automatic) toast("氣血已滿");
      return;
    }
    beginStroke(h,W.time,null,3);
    if (W.type==="town") {
      fxW("halo", h.x, h.y, {r:130,c:"#58e680"});
      return;
    }
    h.hp = Math.min(a.hp, h.hp + a.hp * 0.48 * skillScale(i));
    if (j === 5) W.shield = 5;
    pop(h, "回春", "#9fffaa");
    fxW("halo", h.x, h.y, { r: 130, c: "#58e680" });
    tone(320, 930, 0.45);
  } else {
    let range = [a.range + 86, 420, 390][i],
      targets = W.mobs.filter(m=>canStrike(m,h,range));
    const focus = strikeFocus(h,targets,aim);
    if (!focus && (automatic || W.type!=="town")) {
      if (!automatic) toast("射程內未有敵人");
      return;
    }
    const rune=steelIndex(), oldX=h.x, oldY=h.y;
    const move=queueStrike({src:h,slot:i,aim,foe:focus,manual:!automatic,
      held:striking(),resolve(){
        resolveSkill();
        if(focus && W.hero===h && !W.clear && !menu)afterSkill(i,W);
      }});
    const stroke=move.pose;
    h.face=stroke.face;
    h.swing=.25;
    if(!automatic && focus) W.enemy=focus;
    if (
      focus && !W.jump &&
      i === 1 &&
      (j === 0 || j === 3) &&
      !W.out &&
      !W.lab &&
      !(W.voyage && W.dangers) &&
      !(W.hall && (W.hall.warning || hallPoint()))
    ) {
      const {dx,dy} = readDrive();
      const dir = aim || (dx || dy ? {x:dx,y:dy} : null);
      if (dir) {
        const len = Math.hypot(dir.x,dir.y) || 1;
        h.x = clamp(h.x + 320 * dir.x / len,180,2115);
        h.y = clamp(h.y + 320 * dir.y / len,280,1080);
        if (dir.x) h.face = Math.sign(dir.x);
      } else {
        h.x = clamp(focus.x - 24,180,2115);
        h.y = clamp(focus.y + 20,280,1080);
      }
    }
    function resolveSkill() {
      const targets=W.mobs.filter(m=>canStrike(m,h,range));
      const focus=strikeFocus(h,targets,aim);
      if (!focus) return;
      const nearby=extraTargets(focus,rune,targets);
      const ordered=[focus,...targets.filter(m=>m!==focus)];
      for (const m of ordered) {
        if (i === 1 && j !== 0 && j !== 3) m.stun = m.boss || m.apex ? 0.45 : 2.7;
        const mult=m===focus ? (rune===0 ? 1.25 : rune===1 && glassGuard(m) ? 1.15 : 1) : 1;
        deal(m, a.atk * skillDamage(i,m,j) * [1.95,2.55,4.25][i] *
          (j===4 && i===2 ? 1.4:1) * mult);
        if(W.hero!==h || W.clear || menu) return;
      }
      // Extra damage goes through the same shields, caps, boss protections
      // and loot path as any other attack. Immune targets never trigger it.
      if(stroke.hit) {
        if(rune===1 && focus.alive && !glassGuard(focus))
          focus.stun=Math.max(focus.stun || 0,1.2);
        if(rune===4) {
          h.hp=Math.min(a.hp,h.hp+a.hp*.04);
          pop(h,"靈泉 +4%","#88ffca");
        }
        for(const extra of nearby) {
          if(!extra.alive) continue;
          if(rune===2) fxW("bolt",extra.x,extra.y,{c:"#d6b3ff"},.3);
          deal(extra,a.atk * (rune===2 ? .92:.64),false);
          if(W.hero!==h || W.clear || menu) return;
        }
        if(rune===3) fxW("halo",focus.x,focus.y,{r:155,c:"#ff7623"},.37);
      }
    }
    if (i===2 || (oldX!==h.x || oldY!==h.y))
      fxW("halo",h.x,h.y,{r:range,c:stroke.base},.31);
    pop(h, hotbarNames(j)[i], "#ffdc80", 23);
    tone(310, 52, 0.22, 0.12, "triangle");
    if (!focus) return;
  }
  if(i===3)afterSkill(i,W);
  W.cool[i] = [3.5, 7, 14, 16][i] * a.cd;
}
function approachTarget(t, dt) {
  const h = W.hero,
    a = W.stats,
    d = distance(h, t),
    r = p.r;
  if (t.kind) {
    if (d < 81) interact(t);
    else walkW(h, t, a.speed, dt);
    return;
  }
  if (
    d > a.range - 10 &&
    W.manual <= 0 &&
    !W.to &&
    !(W.dangers && W.voyage) &&
    !W.hall?.warning &&
    !W.out?.walk &&
    !(striking() && (W.out?.cage || W.out?.hazards.length || W.trial?.act || W.hall?.phase)) &&
    !W.lab
  )
    walkW(h, t, a.speed * (W.type === "brick" && W.carry ? 0.62 : 1), dt);
  if (d <= a.range + 10 && h.cd <= 0) {
    const active=!!striking(), job=r.job;
    queueStrike({src:h,foe:t,manual:active,held:active,resolve:s=>{
      const target=canStrike(t,h,a.range+10) ? t :
        nearest(h,W.mobs.filter(m=>canStrike(m,h,a.range+10)));
      if(!target)return;
      if (active && s.heavy) pop(h,"重擊","#ffdb75",23);
      if (job===0 || job===2) {
        for (const m of W.mobs) {
          if (m!==target && canStrike(m,job===0?h:target,100))
            deal(m,a.atk*.68);
          if(W.hero!==h||W.clear||menu)return;
        }
      }
      // Four shadow cuts have the same average combo bonus as three
      // normal cuts, preserving the pre-migration sustained damage.
      deal(target,a.atk*(s.heavy&&active?(job===3?1.64:1.48):1));
    }});
    h.swing = 0.24;
    h.cd = (r.job===1 ? .39 : .51) * (active ? .62 : 1);
    h.face = t.x > h.x ? 1 : -1;
    if (!keys.striking) keys.strikeUntil=0;
  }
  if (r.afk && t.alive && !skillAim && !queuedCast) {
    if (d < a.range + 64 && W.cool[0] === 0) worldCast(0, true);
    else if (d < 298 && !W.cool[1]) worldCast(1, true);
    else if (
      d < 290 &&
      !W.cool[2] &&
      (t.elite ||
        W.mobs.filter((m) => m.alive && distance(m, h) < 380).length >= 3)
    )
      worldCast(2, true);
  }
}
function thinkMob(m, dt) {
  if(m.alive && W.time<m.staggerUntil){m.walk=false;return}
  if (m.boss && aidActive()) return;
  let r = p.r,
    h = W.hero;
  m.walk = false;
  if (m.frontier) {
    outThink(m, dt);
    return;
  }
  if (m.inHall) {
    hallEnemyStep(m, dt);
    return;
  }
  if (m.challenger) {
    if (m.alive) duelRival(m, dt);
    return;
  }
  if (m.voyager) {
    if (m.alive) voyageThink(m, dt);
    return;
  }
  if (m.demon) {
    if (m.alive) demonThink(m, dt);
    return;
  }
  if (m.runner) {
    if (!m.alive) return;
    if ((m.stun -= dt) > 0) return;
    m.hit = Math.max(0, (m.hit || 0) - dt);
    walkW(m, { x: 2085, y: 670 }, 135, dt);
    if (m.x > 2050) {
      m.alive = false;
      note("寶賊逃走，繼續清敵");
    }
    return;
  }
  if (m.wagon) {
    if (m.alive) {
      m.walk = true;
      m.x += dt * 39;
      m.y = 650 + Math.sin(m.x * 0.006) * 86;
    }
    return;
  }
  if (!m.alive) {
    if (W.type === "wild" && (m.respawn -= dt) <= 0) {
      if (W.lv >= 180) {
        let b = spawn(
          m.home.x,
          m.home.y,
          m.id,
          m.elite,
          m.boss,
          m.boss ? 1.1 : 1,
        );
        W.mobs.pop();
        Object.assign(m, b);
      }
      m.x = m.home.x;
      m.y = m.home.y;
      m.hp = m.max;
      m.alive = true;
      m.stun = 0;
      m.raged = false;
      m.next = 3;
      if (m.boss) {
        note("首領重生 · " + m.name, "#ffac48");
        r.bossTime[r.zone] = 0;
      }
    }
    return;
  }
  m.hit = Math.max(0, (m.hit || 0) - dt);
  m.swing -= dt;
  m.cd -= dt;
  if ((m.stun -= dt) > 0) return;
  if (W.type === "march" && marchFormation(m, h, dt)) return;
  let target = W.flag && distance(m, h) > 145 ? W.flag : h;
  let d = distance(m, target),
    ranged =
      (m.boss && [1, 3, 5].includes(m.id)) ||
      (m.rival && m.id !== 0 && m.id !== 3);
  let range = ranged ? 218 : m.boss ? 92 : 57;
  let leash = W.type === "wild" ? (m.boss ? 350 : m.elite ? 245 : 192) : 2800;
  let active = d < leash || m.hp < m.max;
  if (m.guard) {
    if (d < 135 && !W.carry && W.alarm <= 0) {
      W.alarm = 6;
      announce("被發現 · 守軍增援");
    }
    active = (W.alarm > 0 && d < 520) || m.hp < m.max || d < 120;
  }
  if (!active) {
    let z = m.drift + W.time * 0.42;
    walkW(
      m,
      {
        x: m.home.x + Math.sin(z) * (m.guard ? 100 : 50),
        y: m.home.y + Math.cos(z) * 52,
      },
      22,
      dt,
    );
    return;
  }
  if (m.boss) {
    if (!m.raged && m.hp < m.max * 0.5) {
      m.raged = true;
      pop(m, "狂暴", "#ff7358", 24);
      if (!m.rival) {
        for (let i = 0; i < 3; i++)
          spawn(
            m.x + rand(-65, 65),
            m.y + rand(-55, 55),
            (i + m.id) % 6,
            false,
            false,
            0.9,
          ).summon = true;
      }
    }
    if (!m.rift && (m.next -= dt) <= 0) {
      let shape = m.id % 3;
      W.warnings.push({
        x: h.x,
        y: h.y,
        shape,
        r: m.raged ? 160 : 130,
        t: 1.6,
        source: m,
      });
      if (m.id === 3 || m.id === 5)
        W.warnings.push({
          x: h.x + rand(-200, 200),
          y: h.y + rand(-160, 160),
          shape: 0,
          r: 135,
          t: 2.3,
          source: m,
        });
      m.next = m.raged ? 3.7 : 5.2;
    }
  }
  if (m.post && distance(h, m.post) > 250) {
    walkW(m, m.post, 100, dt);
    return;
  }
  if (d > range)
    walkW(
      m,
      target,
      (W.ritual === 0 ? 2 : 1) *
        (m.guard ? 124 : m.boss ? 97 : m.elite ? 109 : 89),
      dt,
    );
  else if (m.cd <= 0) {
    m.swing = 0.24;
    m.cd = m.raged ? 0.86 : m.boss ? 1.18 : 1.45;
    if (ranged)
      fxW("shot", m.x, m.y - 68, { tx: h.x, ty: h.y - 38, c: "#ff6f6f" }, 0.24);
    if (target === h) hurt(m.atk);
    else target.hp -= m.atk;
  }
}
function petStep(dt, enemy) {
  let r = p.r,
    group = [];
  if (W.ritual === 6) group.push(5);
  if (r.pet) group.push(r.pet === 1 ? 4 : 5);
  if (r.job === 4) group.push(4);
  if (W.type === "sanctum")
    group.push(...[6, 7, 8].filter((i) => i - 6 !== W.trial.bind));
  else if (r.ally && W.type !== "guild") group.push(r.ally + 5);
  if (W.type === "guild") group.push(6, 7, 8);
  if (r.cadet) group.push(8 + r.cadet);
  if (r.withBeast) group.push(20 + r.withBeast);
  for (const t of r.retainers) if (t) group.push(t + 14);
  if (W.oathTime > 0)
    for (const j of W.oathComrades)
      if (!group.includes(15 + j)) group.push(15 + j);
  W.companions.length = group.length;
  group.forEach((id, i) => {
    let h = W.hero,
      a = (W.companions[i] ??= {
        x: h.x - 80,
        y: h.y,
        face: 1,
        cd: 0,
        swing: 0,
      });
    if (a.id !== id) a.aid = 2;
    a.id = id;
    allyMove(a, dt, enemy);
    let aim = enemy;
    if (id >= 15 && id < 21) {
      a.officer = id - 15;
      aim = companyTarget(W, a, enemy, W.mobs);
      companySpell(W, a, aim, dt);
    } else delete a.officer;
    a.walk = false;
    a.cd -= dt;
    a.swing -= dt;
    let slot = {
      x: h.x + (i % 2 ? 1 : -1) * (78 + i * 22),
      y: h.y + 38 * (i - 1),
    };
    if (id >= 21) slot = { x: h.x - h.face * 80, y: h.y - 77 };
    if (a.officer !== undefined)
      slot = r.retainers.includes(a.officer + 1)
        ? companySlot(W, r.retainers.indexOf(a.officer + 1))
        : backupPos(W, a.officer);
    if (distance(a, slot) > 45)
      walkW(a, slot, Math.max(420, W.stats.speed * 1.1), dt);
    if (
      aim?.alive &&
      distance(aim, a) < (a.officer !== undefined ? 511 : 415) &&
      a.cd < 0
    ) {
      a.cd = 1.16;
      a.swing = 0.23;
      a.face = a.x < aim.x ? 1 : -1;
      fxW(
        "shot",
        a.x,
        a.y - 35,
        { tx: aim.x, ty: aim.y - 35, c: id === 4 ? "#ffd36a" : "#a6ffed" },
        0.28,
      );
      let factor =
        id >= 21
          ? 0.23 * (1 + 0.05 * r.beastLevel[id - 21])
          : id >= 15
            ? 0.18 * officerAmp(id - 15)
            : id >= 9
              ? 0.25 + r.lesson * 0.08
              : id > 5
                ? 0.33 + r.guild * 0.022
                : 0.2 + Math.min(0.85, r.petLevel * 0.04);
      deal(aim, W.stats.atk * factor, false);
    }
  });
}
function roomStep(dt) {
  let r = p.r,
    none = !W.mobs.some((m) => m.alive);
  if (W.out) return outStep(dt);
  if (W.hall) return hallTick(dt);
  if (W.pvp) {
    if (!W.pvp.b.alive || W.elapsed >= 90) return challengeEnd(!W.pvp.b.alive);
    return;
  }
  if (W.voyage) return voyageTick(dt);
  if (W.type === "sanctum") return trialTick(dt);
  if (W.type === "march") return marchTick(dt);
  if (["assassin", "survey", "escort"].includes(W.type)) return doErrand(dt);
  if (["fort", "raid"].includes(W.type)) return frontierStep(dt);
  if (W.type === "wild") {
    if (W.mobs.some((m) => m.summon && !m.alive))
      W.mobs = W.mobs.filter((m) => !m.summon || m.alive);
    if (r.zone >= 13 && W.lv !== p.lv) {
      W.lv = p.lv;
      for (let m of W.mobs) m.lv = p.lv;
    }
    if (W.rift) riftWild(dt);
    else if (W.far) horizonWild(dt);
    else if (r.zone >= 15) highGround(dt);
    if (r.zone === 14 && W.elapsed > W.wait) {
      W.wait = W.elapsed + 7.2;
      W.warnings.push({
        x: W.hero.x,
        y: W.hero.y,
        t: 2.5,
        r: 140,
        shape: 0,
        source: { alive: true, atk: W.stats.hp * 0.045 },
      });
    }
    if (
      !W.mobs.some((a) => a.boss) &&
      ((W.bossClock -= dt) <= 0 || r.bossTime[r.zone] <= Date.now())
    ) {
      spawn(1890, 392, zones[r.zone][4], true, true, 1.1);
      r.bossTime[r.zone] = 0;
    }
    return;
  }
  if (["town", "spy", "brick"].includes(W.type)) return;
  if (W.type === "dungeon") {
    if (W.room === 1 && W.spawned < 4) {
      if (W.elapsed >= W.spawned * 9) {
        W.spawned++;
        for (let i = 0; i < 7; i++) packEnemy(i, 7, i === 1);
        note("第 " + W.spawned + " 波來襲");
      }
      return;
    }
    if (W.room === 2 && W.tally < 3) {
      if (r.afk && !W.target && none && !W.gather && !W.to)
        W.target = nearest(
          W.hero,
          W.nodes.filter((a) => !a.timer),
        );
      return;
    }
  }
  if (none && W.type === "omen" && W.round < 4) return omenWave();
  if (none) clearRoom();
}
function worldStep(dt) {
  if (W.clear && !menu && bossFalling()) {
    advanceFalls(dt);
    W.effects=W.effects.filter(e=>(e.t-=dt)>0);
    return;
  }
  if (W.clear || menu || $("realm").hidden) return;
  const r = p.r,
    h = W.hero,
    a = (W.stats = worldStats());
  W.elapsed += dt;
  W.time += dt;
  resolveStrikes(dt);
  if(menu||W.clear||W.hero!==h)return;
  W.announceTime -= dt;
  W.shield -= dt;
  W.manual -= dt;
  W.mirrorDelay = Math.max(0, (W.mirrorDelay || 0) - dt);
  W.alarm -= dt;
  r.minutes += dt / 60;
  r.dailyMinutes += dt / 60;
  if (r.minutes >= 4 * (r.stateClock + 1)) stepPolitics();
  W.effects = W.effects.filter((e) => (e.t -= dt) > 0);
  if (W.watch) return watchStep(dt);
  if (W.flight) return skyStep(dt);
  W.stepLeft = Math.max(0, W.stepLeft - dt);
  if (W.boat) return boatStep(dt);
  if (W.herd) return herdStep(dt);
  if (W.citadel) return streetStep(dt);
  if (W.lab) return labStep(dt);
  walkVisitors(dt);
  if (W.type === "cup") return cupStep(dt);
  for (let a of W.nodes) a.timer = Math.max(0, a.timer - dt);
  h.swing -= dt;
  h.cd -= dt;
  h.hit = (h.hit || 0) - dt;
  h.walk = false;
  W.cool = W.cool.map((t) => Math.max(0, t - dt));
  if (W.dead > 0) {
    trainingTick(dt);
    if ((W.dead -= dt) <= 0) {
      W.dead = 0;
      h.hp = a.hp;
      h.x = 1150;
      h.y = 680;
      W.shield = 6;
      W.target = W.to = null;
      announce("重整旗鼓");
    }
    return;
  }
  schoolTick(W, dt);
  h.hp = Math.min(h.hp, a.hp);
  if (W.time - h.lastHit > 4) h.hp = Math.min(a.hp, h.hp + a.hp * dt * 0.055);
  bufferedCast();
  if (menu || W.clear || W.hero !== h) return;
  const {dx,dy,speed} = readDrive();
  if (W.out && !dx && !dy) outPilot(dt);
  if (W.hall && !dx && !dy) hallPilot(dt);
  if (W.voyage && !dx && !dy) voyageSteer(dt);
  if (airLeap(dt)) {
  } else if (dx || dy) {
    cancelRecovery();
    W.guide = null;
    W.to = null;
    if (!striking() || W.target?.kind) W.target = null;
    W.gather = null;
    W.manual = 1.1;
    walkW(
      h,
      { x: h.x + dx * 70, y: h.y + dy * 70 },
      a.speed * speed * (W.type === "brick" && W.carry ? 0.62 : 1),
      dt,
    );
  } else if (W.to) {
    walkW(h, W.to, a.speed * (W.type === "brick" && W.carry ? 0.62 : 1), dt);
    if (distance(h, W.to) < 5) W.to = null;
  }
  const live = W.mobs.filter((x) => x.alive && !(x.boss && aidActive()));
  if (aidActive() && W.target?.boss) W.target = null;
  if (W.target && ((!W.target.kind && !W.target.alive) || W.target.timer))
    W.target = null;
  if (W.gather) {
    let g = W.gather;
    if ((g.t += dt) >= g.max) {
      W.gather = null;
      completeNode(g.node);
    }
  } else {
    if (!W.target && !W.to && ["herb", "ore", "fish"].includes(W.guide))
      W.target = nearest(
        h,
        W.nodes.filter((a) => !a.timer && a.kind === W.guide),
      );
    if (!W.target && r.afk && !W.to && W.manual <= 0) {
      let priority = live.filter((m) =>
        W.guide === "boss"
          ? m.boss
          : W.guide === "elite"
            ? m.elite && !m.boss
            : false,
      );
      W.target = W.training?.prey?.alive
        ? W.training.prey
        : W.wagon?.alive
          ? W.wagon
          : nearest(h, priority.length ? priority : live);
      if (W.type === "fort") {
        let q = nearest(
          h,
          W.standards.filter((a) => a.t < 1),
        );
        if (q) {
          let foe = nearest(
            q,
            live.filter((m) => distance(m, q) < 130),
          );
          if (!foe) {
            W.target = null;
            walkW(h, q, a.speed, dt);
          } else W.target = foe;
        }
      }
    }
    if (W.type === "escort" && r.afk && !W.to && !W.target && W.manual <= 0)
      walkW(h, { x: W.passenger.x + 95, y: 675 }, a.speed, dt);
    let t = W.target;
    if (striking() && !W.jump && !aidActive()) {
      const close = live.filter(m => distance(m,h) <= a.range+10);
      // Never steer against the left thumb or a boss avoidance manoeuvre.
      const seek = !dx && !dy && !W.to && !W.hall?.warning && !W.hall?.phase &&
        !W.out?.walk && !W.out?.cage && !W.out?.hazards.length && !W.dangers &&
        !W.trial?.act;
      t = close.includes(t) ? t : nearest(h,close) ||
        (live.includes(t) ? t : seek ? nearest(h,live) : null);
      if (t && seek && !close.length) W.manual=0;
      if (t) W.target=t;
    }
    if (t) {
      approachTarget(t, dt);
      if (menu || W.hero !== h) return;
    } else {
      let e = nearest(h, live);
      if (
        e &&
        distance(h, e) < a.range &&
        W.type !== "spy" &&
        W.type !== "brick"
      )
        approachTarget(e, dt);
    }
  }
  if (striking() && !W.jump && h.cd<=0 && !W.gather) {
    const last=blows.get(h);
    freeSwing(h,W.time,keys);
    if(last!==blows.get(h)) tone(215,66,.08,.018,"triangle");
  }
  if (r.afk && h.hp < a.hp * 0.56 && !W.cool[3]) worldCast(3, true);
  if (
    !W.pvp &&
    !W.out?.trial &&
    !W.voyage?.trial &&
    !W.hall?.trial &&
    r.afk &&
    h.hp < a.hp * 0.23 &&
    !aidActive() &&
    r.pots > 0
  ) {
    h.hp += a.hp * 0.5;
    r.pots--;
    pop(h, "金瘡藥", "#93ff8c");
  }
  let nearestMob = nearest(h, live);
  W.enemy = W.target?.alive
    ? W.target
    : nearestMob && distance(nearestMob, h) < 230
      ? nearestMob
      : null;
  if (!W.pvp || W.pvp.practice) {
    petStep(dt, W.enemy);
    formationStep(W, dt);
    beastSpell(W, dt);
  }
  spiritPulse(dt);
  echoTick(W, dt);
  relicPulse(dt);
  charmPulse(W, dt);
  regaliaTick(W, dt);
  rituals(dt);
  for (let m of W.mobs) thinkMob(m, dt);
  W.warnings = W.warnings.filter((q) => {
    if (!q.source.alive) return false;
    if ((q.t -= dt) > 0) return true;
    if (q.shape ? inZone(h, q) : distance(h, q) < q.r) hurt(q.source.atk * 4.3);
    fxW("halo", q.x, q.y, { r: q.r, c: "#ff3f1b" });
    impact(0.26, 0.4, 840);
    return false;
  });
  oathCheck(W, dt);
  if (h.hp <= 0 || (W.flag && W.flag.hp <= 0)) {
    if (series?.kind === "dungeon" && W.type === "dungeon") {
      W.clear = true;
      return seriesComplete(false);
    }
    if (W.out) return outFinish(false);
    if (W.hall) return finishHall(false);
    if (W.pvp) return challengeEnd(false);
    if (W.voyage) return voyageEnd(false);
    if (W.type === "sanctum") return finishSanctum(false);
    if (W.type === "march") return failMarch();
    W.gather = null;
    if (["assassin", "survey", "escort"].includes(W.type)) {
      W.clear = true;
      modal(
        "failed",
        "任務失敗",
        "<p>委託仍然有效。</p>",
        btn("返村", "travel(0)") + btn("再戰", "startErrand(W.type)", true),
        false,
      );
      return;
    }
    if (W.type === "omen") {
      W.clear = true;
      modal(
        "failed",
        "試煉失敗",
        "<p>換裝再挑戰，已取得物品保留。</p>",
        btn("返村", "travel(0)") + btn("再戰", "startOmen()", true),
        false,
      );
      return;
    }
    if (["fort", "raid"].includes(W.type)) return failFront("兵敗沙場");
    if (W.type === "wild") {
      W.dead = 4;
      note("四秒後喺本區復活，已獲獎勵保留");
      return;
    }
    W.clear = true;
    modal(
      "failed",
      "重整旗鼓",
      "<center>已取得嘅經驗同戰利品會保留。<p>記得避開紅圈，亦可以強化裝備再嚟。</p></center>",
      btn("返村", "travel(0)") +
        btn(
          "再戰",
          W.type === "dungeon"
            ? "dungeon(0,0,true)"
            : "enterEvent('" + W.type + "')",
          true,
        ),
      false,
    );
    save();
    return;
  }
  roomStep(dt);
  trainingTick(dt);
}
