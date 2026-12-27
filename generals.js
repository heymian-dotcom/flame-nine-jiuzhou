"use strict";
// A separate campaign sharing the arena controls, effects, and damage cap with the palace fights.
function startGeneral(i, t = 0, trial = false, patrol = false) {
  const r = p.r,
    h = cityBook[i];
  if (!h || ![0, 1, 2].includes(t) || game || p.lv < h.lv) return;
  let route = patrol && patrolChallenge(i, t);
  if (patrol && (!route || trial)) return;
  saveWorld();
  const last = W.hall?.last ||
    W.citadel?.last || {
      zone: r.zone,
      x: r.x,
      y: r.y,
      hpRatio: r.hpRatio,
      afk: r.afk,
    };
  newMap(
    "hall",
    h.name + " · " + (trial ? "試戰" : patrol ? "巡戰" : cityGrades[t]),
    h.art,
    p.lv,
    945,
    707,
  );
  let v = (W.hall = {
    general: true,
    i,
    tier: t,
    trial,
    patrol,
    route,
    stage: 4,
    path: 1,
    seed: 1 + Math.floor(Math.random() * 999881),
    mode: 8,
    last,
    omen: route ? route.omen : 3,
    buff: route ? patrolBuffs() : Array(8).fill(0),
    timer: 0,
    team: companySize() > 0 || !!r.ally,
    exit: null,
    marks: [],
    carry: 0,
    next: 8.5,
    shift: 0,
    total: 0,
    lost: 0,
    wave: 0,
    kill: 0,
    seal: 0,
    pair: [],
    saved: 0,
    nextSky: 5,
    time: route ? route.time : 233,
    cycle: 0,
    boss: null,
    warning: null,
    success: 0,
    stumble: 0,
    stop: 0,
    ready: [0, 0, 0],
    closed: false,
  });
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  r.afk = true;
  worldArt("sovereign" + h.group);
  worldArt("soldiers" + h.group);
  v.boss = hallGuard(1280, 636, "master");
  W.enemy = W.target = v.boss;
  scaleGeneral(v);
  if (route) patrolApply(v);
  keys.clear();
  $("counter").hidden = false;
  announce(h.boss);
  note((trial ? "試戰 · " : "") + h.move + "　點任務睇招式");
  updateWorldUI(true);
  save();
}
function generalLoot(v) {
  const r = p.r,
    i = v.i,
    t = v.tier,
    k = i * 3 + t,
    h = cityBook[i];
  const first = !cityBossCount(i),
    time = Math.max(1, Math.round(v.timer * 10));
  const ranks = 4 + (first ? 9 : 0) + t * 2,
    marks = 2 + t,
    ingots = 2 + t,
    coin = 165000 + t * 76000,
    ink = 1 + t;
  r.capitalRun[k]++;
  r.capitalBest[k] = Math.min(time, r.capitalBest[k] || 1e9);
  r.cityWins++;
  r.cityLast = i;
  r.fineIngot += ingots;
  r.runeInk += ink;
  r.capitalMarks[i] += marks;
  p.cash += coin;
  r.warCash += 4 + t;
  r.shards += 3 + t;
  p.kills += v.kill;
  grantLevels(ranks);
  record("boss");
  record("general");
  const won =
    first ||
    t === 2 ||
    r.capitalPity[i] >= 2 ||
    Math.random() < (t ? 0.49 : 0.25);
  r.capitalPity[i] = won ? 0 : r.capitalPity[i] + 1;
  const a = won ? townGear(i) : drop(11);
  addLoot(a);
  if (r.autoEquip) wearBest();
  let s =
    row(
      (first ? "首破　" : "") + h.name + "鑄圖 +" + marks,
      "精鋼 +" + ingots + " · 金墨 +" + ink,
    ) +
    row("銅錢 +" + num(coin) + " · 軍餉 +" + (4 + t), "升 " + ranks + " 級") +
    item(a, "", won ? "名器 · " + regaliaNames[i] : "星海副賞") +
    (won
      ? "<p>" +
        (r.capitalBadge[i % 6] === i + 1 ? "已啟用" : "名器坊可選用") +
        "「" +
        regaliaNames[i] +
        "」" +
        regaliaTalents[i] +
        "</p>"
      : "<p>再贏最多 " +
        (3 - r.capitalPity[i]) +
        " 場必得" +
        h.relic +
        "。集齊八塊鑄圖亦可以喺名器坊打造。</p>");
  if (v.patrol) s += finishPatrolStage(v);
  return s;
}
function generalGuide() {
  const v = W.hall;
  if (!v?.general) return;
  const h = cityBook[v.warning?.i ?? v.i];
  modal(
    "hallGuide",
    h.name + " · " + cityGrades[v.tier],
    cityCard(h.i) +
      "<h3>" +
      h.move +
      "</h3><p>" +
      h.hint +
      "</p>" +
      "<p>" +
      adviseGeneral(v.warning || v) +
      "</p>" +
      "<p>平時 Q 輕功、E 護盾、R 雷擊。機關出現時，留意下方招式名。可以點地面、細地圖或者用方向鍵走位。" +
      (v.tier
        ? "要親自破解機關，先點地面再按 Q 衝過去。"
        : "開啟自動可以連機關都交畀隊伍處理。") +
      "</p>" +
      (v.trial ? "<p>試戰唔扣藥，唔出裝。隨時可以再挑戰。</p>" : "") +
      (v.route ? patrolReport(v.route) : ""),
    btn("撤退", "exitHall(true)") + btn("繼續", "closePanel()", true),
  );
}
function endGeneral(win) {
  const v = W.hall;
  if (!v?.general || v.closed) return;
  v.closed = true;
  W.clear = true;
  $("counter").hidden = true;
  keys.clear();
  const i = v.i,
    h = cityBook[i],
    t = v.tier;
  let s =
    cityCard(i) +
    row(
      (v.trial ? "試戰 · " : "") +
        cityGrades[t] +
        "　" +
        v.timer.toFixed(1) +
        " 秒",
      "破招 " + v.success + " / 3",
    );
  if (win) {
    if (v.trial)
      s +=
        "<p>試戰成功。Lv." +
        num(h.lv) +
        " 起可以正式挑戰。首勝取得" +
        h.relic +
        "。</p>";
    else s += generalLoot(v);
    tone(445, 1110, 0.44);
  } else {
    let why =
      v.stumble >= 2 && t === 2
        ? "機關失誤兩次"
        : v.timer >= v.time
          ? "時間到"
          : "氣血用盡";
    s +=
      "<h3>" +
      why +
      "</h3><p>" +
      h.hint +
      "</p><p>" +
      generalAdvice[i] +
      "</p>";
  }
  save();
  const retry = "startGeneral(" + [i, t, !!v.trial, !!v.patrol].join(",") + ")";
  modal(
    win ? "generalWin" : "generalFail",
    win ? (v.trial ? "試戰成功" : "名將伏首") : "暫時撤軍",
    s,
    btn("回程", "exitHall(true)") +
      (v.patrol && win
        ? btn("下一站", "exitHall();patrolPanel()", true)
        : (win && !v.trial
            ? btn("名器坊", "exitHall();regaliaDetail(" + i + ")", true)
            : "") + btn(win ? "再戰" : "再試", retry, !win)),
    false,
  );
}
function leaveGeneral(detail = false) {
  const v = W.hall;
  if (!v?.general) return;
  const r = p.r,
    l = v.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) {
    if (v.patrol) patrolPanel();
    else generalDetail(v.i, v.tier);
  }
}
const generalAdvice = [
  "馬隊衝過之後，下一輪會換行。綠色先係安全，留喺場外都會畀騎兵撞到。",
  "行到寫住「裂」嘅盾牌後面，等腳底嘅圈變亮，按 R 破冰。",
  "留意箭頭同金色盾牌。箭雨落地嗰一刻，要企喺盾後青圈。",
  "行近頭上有救命字樣嘅木箱。最後一輪要連救三位船夫。",
  "九格裏面，有地雷嘅會閃紅光。搵到青色格就企喺入面等引爆。",
  "行錯藥田會用多一秒。採啱藥後，身邊會有藥袋圖案，行去病人身邊送藥。",
  "睇沙圈由紅轉金。撳早咗會有一小段時間唔可以再跳。",
  "先行到紫色外圈引開刀鋒，再跑去安全燈籠避刀。記住唔好太早離開紫圈。",
  "記住三條弦由左到右係 Q、E、R。演奏期間先睇，出現「輪到你」再撳。撳錯要由第一個音開始回應。",
  "行近一座發光嘅塔。紅圈出現之後即刻走出圈，等雷落地。最後一輪有兩座塔。",
  "跟住金旗行近亮起嘅火炮，按 E 射擊。最後一輪要換三門炮。",
  "睇提示揀國旗。城名同十國天下一樣，認唔到可以暫停睇對照。",
];
function adviseGeneral(v) {
  return (
    generalAdvice[v.i] +
    (v.i === 11
      ? "<br><br>" +
        states.map((s) => s.city + " ＝ " + s.name + "國").join("　")
      : "")
  );
}
function generalKeys(a) {
  if (a.i === 1) return ["Q 輕功", "E 護盾", "R 破冰"];
  if (a.i === 6) return ["Q 沙躍", "E 護盾", "R 雷擊"];
  if (a.i === 8) return ["Q 青弦", "E 金弦", "R 赤弦"];
  if (a.i === 10) return ["Q 輕功", "E 開炮", "R 雷擊"];
  return ["Q 輕功", "E 護盾", "R 雷擊"];
}
function generalUses(a, k) {
  return (
    !!a &&
    (a.i === 8 ||
      (a.i === 1 && k === 2) ||
      (a.i === 6 && k === 0) ||
      (a.i === 10 && k === 1))
  );
}
function generalPress(k) {
  const v = W.hall,
    a = v.warning,
    h = W.hero;
  if (!a || a.t < a.last + 0.14) return;
  a.last = a.t;
  if (!a.canTry || k !== a.need) {
    if (a.i === 8 && a.t > a.play && a.canTry) {
      a.hand = 0;
      pop(h, "再嚟一次", "#ffae8d");
    } else if (a.i === 6 && !a.canTry) {
      a.delay = 0.54;
      pop(h, "太早", "#ffae8d");
    } else pop(h, a.i === 8 ? "先睇琴弦" : "等提示", "#ffae8d");
    return;
  }
  a.canTry = false;
  a.hand++;
  a.need = -1;
  if (a.i === 1) {
    fxW("halo", h.x, h.y, { r: 217, c: "#75feff" }, 0.27);
    pop(h, "冰牆碎裂", "#85ffff");
    return hallBreak(true);
  }
  if (a.i === 6) {
    fxW("halo", h.x, h.y, { r: 136, c: "#ffe59d" }, 0.33);
    pop(h, "沙躍", "#ffee84");
    return hallBreak(true);
  }
  if (a.i === 8) {
    pop(h, ["青", "金", "赤"][k], ["#7df6fa", "#f9e98c", "#ffa089"][k]);
    tone(113, 61, 0.11, 0.08);
  }
  if (a.i === 10) {
    let q = generalGoal(v);
    fxW(
      "shot",
      q.x,
      q.y - 24,
      { tx: v.boss.x, ty: v.boss.y - 46, c: "#ffd079" },
      0.26,
    );
    fxW("halo", v.boss.x, v.boss.y, { r: 156, c: "#ff934a" }, 0.33);
    pop(h, "開炮", "#ffcf68");
    a.spot++;
  }
  if (a.hand >= a.beats.length) return hallBreak(true);
}

// Every telegraph has a physical target or a timed input. The first difficulty's
// pilot follows the same targets and enters the same commands as a player.
function generalWarning(v) {
  const n = v.cycle,
    i = v.route ? v.route.moves[n] : v.i,
    h = cityBook[i];
  let random = (key, len) =>
    Math.floor(seaRandom(v.seed, 101 + n * 23 + key) * len);
  const origin = { x: 1152, y: 660 },
    base = (random(2, 8) * Math.PI) / 4;
  const durations = [
    4,
    5,
    4.8,
    5 + n * 2.3,
    4.9,
    7.7,
    3.3,
    7.2,
    6.7 + n,
    7 + (n === 2 ? 4 : 0),
    5.9 + n * 2.4,
    5.6 + n * 2.9,
  ];
  let a = (v.warning = {
    i,
    n,
    o: origin,
    t: 0,
    f: 0,
    spot: 0,
    delay: 0,
    hold: 0,
    hand: 0,
    last: -1,
    need: -1,
    canTry: false,
    limit: durations[i] * [1.26, 1.04, 0.94][v.tier] * (1 + 0.15 * v.buff[5]),
    marks: [],
    tip: h.move,
    base,
    correct: random(3, 3),
  });
  const circle = (length, r) =>
    Array.from({ length }, (_, j) => discPoint(base + (j * tau) / length, r));
  const mid = origin;
  v.boss.x = mid.x;
  v.boss.y = mid.y - 59;
  if (i === 0) {
    a.marks = [431, 655, 882].map((y) => ({ x: 1036, y }));
    a.tip = "走去第 " + (a.correct + 1) + " 行，避開火騎";
  }
  if (i === 1) {
    a.marks = circle(3, 345);
    a.beats = [2];
    a.tip = "行到裂紋盾後面，按 R 破冰";
  }
  if (i === 2) {
    a.goal = discPoint(base, 313);
    a.source = discPoint(base + Math.PI, 450);
    a.shield = discPoint(base, 229);
    a.tip = "走到金盾後方青圈，等箭雨射完";
  }
  if (i === 3) {
    a.order = Array.from({ length: n + 1 }, (_, j) => (a.correct + j) % 3);
    a.tip = "行近木箱救船夫";
  }
  if (i === 4) {
    a.correct = random(5, 9);
    a.marks = Array.from({ length: 9 }, (_, j) => ({
      x: 879 + (j % 3) * 262,
      y: 458 + Math.floor(j / 3) * 204,
    }));
    a.tip = "企穩喺冇雷嗰格，等引爆";
  }
  if (i === 5) {
    a.correct = random(6, 2);
    a.marks = [
      { x: 806, y: 523 },
      { x: 1508, y: 543 },
      { x: 1152, y: 924 },
    ];
    a.sick = ["寒症", "熱症"][a.correct];
    a.tip = a.sick + "　·　紅花解寒，綠葉解熱";
  }
  if (i === 6) {
    a.beats = [0];
    a.tip = "沙圈變金色，撳 Q 跳起";
  }
  if (i === 7) {
    a.marks = [discPoint(base, 426), discPoint(base + Math.PI * 0.66, 282)];
    a.tip = "將紫刃引到外圈";
  }
  if (i === 8) {
    a.beats = Array.from({ length: 2 + n }, (_, j) => random(8 + j, 3));
    a.length = [0.88, 0.74, 0.61][v.tier];
    a.play = a.length * a.beats.length + 0.56;
    a.tip = "記低次序　·　睇完先撳";
    a.marks = [-1, 0, 1].map((k) => ({
      x: W.hero.x + k * 146,
      y: W.hero.y - 149,
    }));
  }
  if (i === 9) {
    a.marks = circle(3, 324);
    a.order = [a.correct, (a.correct + 1) % 3].slice(0, n === 2 ? 2 : 1);
    a.tip = "行近青色嘅塔引雷";
  }
  if (i === 10) {
    a.order = Array.from({ length: n + 1 }, (_, j) => (a.correct + j) % 3);
    a.beats = a.order.map(() => 1);
    a.marks = circle(3, 321);
    a.tip = "行去金旗下面，撳 E 開炮";
  }
  if (i === 11) {
    let k = random(7, 10);
    a.flags = [k, (k + 3) % 10, (k + 6) % 10];
    a.marks = circle(3, 340);
    a.order = Array.from(
      { length: n + 1 },
      (_, j) => (a.correct + (random(9, 2) ? 2 : 1) * j) % 3,
    );
    a.tip = states[a.flags[a.order[0]]].city + " 屬於邊一國？";
  }
  W.target = null;
  W.to = null;
  W.manual = 0;
  $("counter").hidden = false;
  announce(h.move);
  W.announceTime = i === 8 ? 0.36 : 0.66;
  note(h.boss + "　" + h.move, "#ffce72");
}
function floatingCrate(a, j) {
  return {
    x: 786 + 369 * j + Math.sin(a.t * 0.93 + j) * 74,
    y: 407 + 481 * a.f + Math.cos(a.t * 2 + j) * 31,
  };
}
function generalGoal(v) {
  let a = v.warning;
  if (!a) return null;
  switch (a.i) {
    case 0:
    case 1:
    case 4:
      return a.marks[a.correct];
    case 2:
      return a.goal;
    case 3:
      return floatingCrate(a, a.order[a.spot]);
    case 5:
      return a.marks[a.spot ? 2 : a.correct];
    case 7:
      return a.marks[a.spot];
    case 9:
      return a.spot % 2 ? a.safe : a.marks[a.order[a.spot / 2]];
    case 10:
    case 11:
      return a.marks[a.order[a.spot]];
    default:
      return null;
  }
}
function generalTick(dt) {
  const v = W.hall,
    a = v.warning,
    h = W.hero,
    i = a.i;
  a.t += dt;
  a.f = a.t / a.limit;
  a.delay -= dt;
  const q = generalGoal(v),
    d = q ? distance(h, q) : 1e6,
    timed = a.t >= a.limit;
  if (i === 0 && timed)
    return hallBreak(Math.abs(h.y - q.y) < 96 && Math.abs(h.x - 1152) < 842);
  if (i === 1) {
    a.canTry = d < 104;
    a.need = 2;
  }
  if (i === 2 && timed) return hallBreak(d < 114);
  if (i === 3) {
    a.tip = "行近求救嘅木箱　·　已救 " + a.spot + " / " + a.order.length;
    if (d < 92) {
      a.spot++;
      pop(q, "得救！", "#98ffcc");
      if (a.spot === a.order.length) return hallBreak(true);
    }
  }
  if (i === 4 && timed)
    return hallBreak(Math.abs(q.x - h.x) < 126 && Math.abs(q.y - h.y) < 102);
  if (i === 5) {
    if (d < 92) {
      if (a.spot) return hallBreak(true);
      a.spot++;
      pop(h, a.correct ? "綠葉" : "紅花", "#ffe080");
      a.tip = "已揀啱藥　·　送畀病人";
    } else if (
      !a.spot &&
      a.delay <= 0 &&
      distance(h, a.marks[1 - a.correct]) < 92
    ) {
      a.delay = 1.42;
      a.t += 1;
      pop(h, "錯藥 −1 秒", "#ff7758");
    }
  }
  if (i === 6) {
    a.canTry = a.f >= [0.58, 0.68, 0.755][v.tier] && a.delay <= 0;
    a.need = 0;
    a.tip = a.canTry ? "地裂！即刻按 Q" : "等沙圈變金色，再按 Q";
  }
  if (i === 7) {
    if (a.spot && d < 93) return hallBreak(true);
    if (!a.spot) {
      a.hold = d < 114 ? a.hold + dt : 0;
      if (a.hold >= 0.47) {
        a.spot++;
        a.tip = "紫刃鎖定！即刻走到燈籠後面";
        fxW("bolt", q.x, q.y, { c: "#d87eff" }, 0.52);
      }
    }
  }
  if (i === 8) {
    let beat = a.t < 0.4 ? -1 : Math.floor((a.t - 0.4) / a.length);
    a.note = a.beats[beat] ?? -1;
    if (a.t < a.play) {
      if (a.note >= 0)
        a.tip =
          "第 " +
          (beat + 1) +
          " 下　·　" +
          ["Q 青弦", "E 金弦", "R 赤弦"][a.note];
      else a.tip = "記低次序，睇完先撳";
    } else {
      a.canTry = a.t > a.last + 0.19;
      a.need = a.beats[a.hand];
      a.tip = "輪到你　·　回應 " + a.hand + " / " + a.beats.length;
    }
  }
  if (i === 9) {
    let tower = a.marks[a.order[Math.floor(a.spot / 2)]];
    if (!(a.spot % 2)) {
      if (d < 101) {
        a.safe = {
          x: 1152 + (tower.x - 1152) * 0.011,
          y: 662 + (tower.y - 662) * 0.011,
        };
        a.spot++;
        a.delay = [2.22, 1.84, 1.48][v.tier];
        a.tip = "引到雷！即刻離開紅圈";
      }
    } else if (a.delay <= 0) {
      fxW("bolt", tower.x, tower.y, { c: "#aeeaff" }, 0.44);
      if (distance(tower, h) < 195) return hallBreak(false);
      a.spot++;
      if (a.spot === a.order.length * 2) return hallBreak(true);
      a.tip = "引雷去第二座塔";
      pop(h, "避開！", "#9dffff");
    }
  }
  if (i === 10) {
    a.canTry = d < 105;
    a.need = 1;
    a.tip = "去金旗按 E 開炮　·　命中 " + a.hand + " / " + a.beats.length;
  }
  if (i === 11) {
    let z = a.order[a.spot],
      f = a.flags[z];
    a.tip =
      states[f].city +
      " 屬於邊國？" +
      (!v.tier
        ? "　" + country(f)
        : "　" + (a.spot + 1) + "/" + a.order.length);
    if (d < 97 && a.delay <= 0) {
      a.spot++;
      pop(q, "歸心", "#fdeb74");
      a.delay = 0.58;
      if (a.spot === a.order.length) return hallBreak(true);
    } else if (
      a.delay <= 0 &&
      a.marks.some((m, j) => j !== z && distance(h, m) < 81)
    ) {
      a.delay = 1.37;
      a.t += 0.76;
      pop(h, "認錯旗 −0.8 秒", "#ff886c");
    }
  }
  if (timed) return hallBreak(false);
}

function paintGeneralWarning(v) {
  const a = v.warning,
    i = a.i,
    h = W.hero,
    q = generalGoal(v),
    t = a.t,
    s = a.f;
  const red = "#ff795f",
    green = "#79ffde",
    gold = "#ffde76",
    blue = "#8ee7ff",
    violet = "#da91ff";
  if (i === 0)
    for (let j = 0; j < 3; j++) {
      let y = a.marks[j].y,
        safe = j === a.correct;
      c.fillStyle = safe ? "#52e0c050" : "#e5403566";
      c.fillRect(310, y - 96, 1684, 192);
      c.strokeStyle = safe ? green : red;
      c.lineWidth = 3;
      c.strokeRect(310, y - 96, 1684, 192);
      for (let k = 0; k < 3; k++) {
        const x = 1801 + 89 * k - (safe ? 6 : 929) * s;
        tile(
          "soldiers0",
          0,
          x,
          y + 31 + 25 * (k % 2) + 4 * Math.sin(t * 15),
          126,
        );
      }
      for (let x of [677, 1152, 1618])
        textW(
          "第" + (j + 1) + "行 · " + (safe ? "停軍" : "衝鋒"),
          x,
          y - 28,
          25,
          safe ? green : gold,
        );
    }
  if (i === 1)
    a.marks.forEach((m, j) => {
      let crack = m === q;
      tile("soldiers0", 1, m.x, m.y - 52, 124, j === 0);
      hallWordSpot(m, crack ? "裂 · R" : "盾", crack ? green : blue, 96, crack);
      if (crack) {
        c.save();
        c.strokeStyle = "#feffff";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(m.x, m.y - 172);
        c.lineTo(m.x - 18, m.y - 126);
        c.lineTo(m.x + 6, m.y - 133);
        c.lineTo(m.x - 20, m.y - 78);
        c.stroke();
        c.restore();
      }
    });
  if (i === 2) {
    let start = a.source,
      end = a.shield;
    tile("soldiers0", 2, start.x, start.y + 5, 135, start.x < end.x);
    c.save();
    c.translate(start.x, start.y - 41);
    c.rotate(Math.atan2(end.y - start.y, end.x - start.x));
    c.strokeStyle = "#ffc36f";
    c.lineWidth = 3;
    let len = distance(start, end);
    for (let j = -2; j <= 2; j++) {
      let x = (t * 441 + (j + 2) * 219) % len,
        y = j * 33;
      c.beginPath();
      c.moveTo(x - 70, y);
      c.lineTo(x, y);
      c.lineTo(x - 14, y - 7);
      c.moveTo(x, y);
      c.lineTo(x - 14, y + 7);
      c.stroke();
    }
    c.restore();
    hallWordSpot(q, "盾後", green, 111, true);
    oval(end.x, end.y - 61, 49, 68, "#725024", gold, 7);
    textW("盾", end.x, end.y - 50, 40, gold);
  }
  if (i === 3)
    for (let j = 0; j < 3; j++) {
      if (a.order.slice(0, a.spot).includes(j)) continue;
      const m = floatingCrate(a, j),
        active = j === a.order[a.spot];
      tile("emblems", 7, m.x, m.y - 16, 93);
      hallWordSpot(
        m,
        active ? "救命！" : "木箱",
        active ? gold : blue,
        80,
        active,
      );
    }
  if (i === 4)
    a.marks.forEach((m, j) => {
      let safe = j === a.correct;
      c.fillStyle = safe ? "#4becb466" : "#fa492f66";
      c.strokeStyle = safe ? green : red;
      c.lineWidth = safe ? 6 : 3;
      c.fillRect(m.x - 127, m.y - 98, 254, 196);
      c.strokeRect(m.x - 127, m.y - 98, 254, 196);
      if (!safe)
        oval(m.x, m.y, 48 + 11 * Math.sin(t * 14 + j), 47, "#461212d0", red, 4);
      textW(safe ? "安全" : "雷", m.x, m.y + 10, 28, safe ? green : gold);
    });
  if (i === 5) {
    if (!a.spot) {
      hallWordSpot(a.marks[0], "紅花", red, 88, true);
      hallWordSpot(a.marks[1], "綠葉", green, 88, true);
      for (let j = 0; j < 2; j++) {
        const m = a.marks[j],
          d = j ? green : red;
        for (let n = 0; n < 6; n++) {
          let b = discPoint((n * tau) / 6, 22, m);
          oval(b.x, b.y - 78, 17, 15, d);
        }
        oval(m.x, m.y - 78, 13, 13, gold);
      }
    } else tile("emblems", 6, h.x + 44, h.y - 108, 48);
    let patient = a.marks[2];
    tile("people", 3, patient.x, patient.y - 23, 99);
    hallWordSpot(patient, a.sick, blue, 95, !!a.spot);
  }
  if (i === 6) {
    let r = 221 * (1 - s) + 86,
      col = a.canTry ? gold : red;
    oval(h.x, h.y, r, r * 0.75, col + "33", col, 6);
    for (let j = 0; j < 12; j++) {
      let b = discPoint((j * tau) / 12, r + 17, h),
        m = discPoint((j * tau) / 12 + 0.06, 330, h),
        o = discPoint((j * tau) / 12 - 0.05, 247, h);
      c.strokeStyle = col;
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(m.x, m.y);
      c.lineTo(o.x, o.y);
      c.lineTo(b.x, b.y);
      c.stroke();
    }
    textW(a.canTry ? "跳！ Q" : "等地裂", h.x, h.y - 155, 35, col);
  }
  if (i === 7) {
    const m = a.marks[0],
      l = a.marks[1];
    c.strokeStyle = violet;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(1152, 639);
    c.lineTo((a.spot ? m : h).x, (a.spot ? m : h).y);
    c.stroke();
    hallWordSpot(m, a.spot ? "刀鋒" : "引刃", a.spot ? red : violet, 105, true);
    if (a.spot) {
      tile("emblems", 1, l.x, l.y - 27, 79);
      hallWordSpot(l, "藏身", green, 92, true);
    }
  }
  if (i === 8)
    a.marks.forEach((m, j) => {
      const active = a.note === j,
        colour = [blue, gold, red][j];
      oval(
        m.x,
        m.y,
        64,
        62,
        active ? colour : "#170a08cc",
        colour,
        active ? 9 : 2,
      );
      textW("QER"[j], m.x, m.y + 8, 35, active ? "#fffff7" : colour);
      if (active) oval(m.x, m.y, 82, 78, null, colour, 4);
    });
  if (i === 9)
    a.marks.forEach((m, j) => {
      const active = a.order[Math.floor(a.spot / 2)] === j,
        strike = active && a.spot % 2;
      if (strike) {
        oval(m.x, m.y, 195, 195, "#ff683858", red, 4);
        oval(m.x, m.y, 84 * a.delay + 3, 84 * a.delay + 3, null, gold, 5);
      }
      tile("emblems", 3, m.x, m.y - 14, 100);
      hallWordSpot(
        m,
        strike ? "走！" : active ? "引雷" : "塔",
        strike ? red : active ? green : blue,
        94,
        active,
      );
    });
  if (i === 10)
    a.marks.forEach((m, j) => {
      const on = m === q;
      if (on) tile("emblems", 2, m.x, m.y - 105, 77);
      tile("engines", 3, m.x, m.y - 32, 115);
      hallWordSpot(m, on ? "E 開炮" : "裝填中", on ? gold : blue, 94, on);
    });
  if (i === 11)
    a.marks.forEach((m, j) => {
      let flag = a.flags[j],
        s = states[flag],
        col = s.color;
      c.fillStyle = "#462518";
      c.fillRect(m.x - 46, m.y - 165, 6, 151);
      c.fillStyle = col;
      c.fillRect(m.x - 40, m.y - 164, 89, 76);
      textW(s.name, m.x + 5, m.y - 114, 38, "#fff3c8");
      hallWordSpot(m, country(flag), col, 95, true);
    });
  if (!v.tier || ![1, 4, 5, 11].includes(i) || (i === 5 && a.spot))
    hallArrow(q);
}
