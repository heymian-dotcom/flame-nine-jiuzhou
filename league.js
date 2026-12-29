"use strict";
// A locally simulated guild season. Day arithmetic uses civil dates (including
// across year boundaries and daylight saving changes). Only completed rounds
// affect standings, so closing or abandoning a match cannot lose rewards.
const familyNames = [
  "炎武堂",
  "青雲社",
  "聽潮閣",
  "照夜樓",
  "定沙盟",
  "藏鋒山",
  "明月堂",
  "凌霜門",
  "醉江庭",
];
const cupColor = ["#91ffc3", "#ff9c86", "#96d5ff"];
const cupHeroes = [
  "問劍",
  "桑榆",
  "鳴鏑",
  "天池",
  "銀鈴",
  "井月",
  "蒼鳴",
  "一壺雪",
  "柳如煙",
  "追雲",
  "照海",
  "飛螢",
  "折戟",
  "萍生",
  "曲水",
  "白鹿",
  "鴻雁",
  "半城雨",
  "抱玉",
  "若水",
  "尋舟",
  "江左",
  "連山",
  "長風",
  "花間客",
  "驚弦",
  "海棠",
  "踏浪",
  "山鬼",
  "西陵",
  "珠璣",
  "琅琊",
  "瀟湘",
  "玉螭",
  "柏舟",
  "花千樹",
];
const cupStyles = ["奪璽", "追截", "護送"];
const cupMoves = ["震山", "連珠", "天火", "斷影", "靈閃", "聖光"];
const cupHelp = [
  "震山傷害附近所有敵人，並減慢對手移速。",
  "連珠優先射擊攜璽者，再打附近另外兩個敵人。",
  "天火燃燒目標身邊嘅敵人，擅長打密集敵陣。",
  "斷影向目標突進，敵人低過半血會受額外傷害。",
  "靈閃造成傷害兼定身，可以截住逃跑嘅敵人。",
  "聖光傷害附近敵人，為附近所有隊友補血。",
];
const cupFlag = [
  ["赤焰先鋒", "#ffc18b", 12, "攻擊 +3%"],
  ["碧水行舟", "#92ffe4", 36, "氣血 +5%"],
  ["霜天獵影", "#a0d8ff", 75, "攻擊 +5%"],
  ["雲海飛將", "#f0b4ff", 135, "氣血 +8%"],
  ["金闕武尊", "#ffdf75", 225, "攻擊同氣血 +5%"],
  ["九州無雙", "#fff1d0", 360, "攻擊同氣血 +8%"],
];
function leagueDate() {
  const now = new Date(),
    d = (now.getDay() + 6) % 7;
  return {
    monday:
      Math.floor(
        Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000,
      ) - d,
    day: d,
  };
}
function leagueStandings(monday, day, own) {
  // All rivals follow the same local calendar, with different strengths each week.
  const points = [own];
  for (let j = 1; j <= 8; j++) {
    let total = 0;
    for (let t = 0; t <= day; t++)
      total +=
        10 +
        ((monday * 13 + j * 17 + t * 11 + j * t * 3) % 15) +
        ((monday * (j + 2) + j * 9) % 20);
    points.push(total);
  }
  return points
    .map((n, i) => ({ n, i }))
    .sort((a, b) => b.n - a.n || a.i - b.i);
}
function leagueReset() {
  today();
  const r = p.r,
    { monday } = leagueDate();
  if (r.leagueMonday === monday) return;
  if (r.leagueMonday && r.leagueScore) {
    const place =
      1 +
      leagueStandings(r.leagueMonday, 6, r.leagueScore).findIndex((o) => !o.i);
    const silk = place === 1 ? 42 : place <= 3 ? 30 : place <= 6 ? 20 : 10;
    r.leagueLast = [r.leagueMonday, place, r.leagueScore, silk];
    r.silk += silk;
    r.medals += place <= 3 ? 1 : 0;
    r.contribution += silk * 2;
  }
  r.leagueMonday = monday;
  r.leagueScore = r.leagueGames = r.leaguePaid = 0;
  save();
}
function leagueOpponents() {
  const r = p.r,
    d = leagueDate().day,
    start = (r.leagueMonday + 3 * d + 3 * r.leagueGames) % 8;
  return [
    0,
    1 + start,
    1 + ((start + 1 + ((r.leagueMonday + d + r.leagueGames) % 6)) % 8),
  ];
}
function leagueMap() {
  return ["field", "ice", "ruins", "meadow", "citadel", "sand", "outpost"][
    leagueDate().day
  ];
}
const cupTierNames = ["新秀", "高手", "宗師"];
function cupTier(i) {
  if (W.type === "cup") return;
  p.r.leagueTier = i;
  save();
  familyPanel();
}
function familyPanel() {
  leagueReset();
  const r = p.r,
    { day } = leagueDate(),
    list = leagueStandings(r.leagueMonday, day, r.leagueScore),
    vs = leagueOpponents();
  let body =
    '<div class="marchScene" style="--scene:var(--' +
    leagueMap() +
    ",url(" +
    leagueMap() +
    '.webp))"><small>週' +
    "一二三四五六日"[day] +
    " · 家族奪璽　6 對 6 對 6</small><b>炎武堂　對　" +
    familyNames[vs[1]] +
    "、" +
    familyNames[vs[2]] +
    "</b><span>先帶五枚玉璽返營，或兩分鐘內取得最多玉璽。</span></div>";
  body += row(
    "本週 " +
      r.leagueScore +
      " 分　·　戰綢 " +
      r.silk +
      "　·　累計首名 " +
      r.cupWins +
      " 場",
    btn("戰旗", "cupWardrobe()"),
  );
  body +=
    "<p>三方同時爭奪場中玉璽，碰到就拎起。持璽會減速，倒地跌璽，五秒後返營。<br>同分比斬敵數。每場按名次得 12、7、4 分，每送返一枚再加一分，今日首場額外送 5 戰綢。每場有裝備。</p>";
  body +=
    '<div class="rank">' +
    cupTierNames
      .map((t, i) => btn(t, "cupTier(" + i + ")", r.leagueTier === i))
      .join("") +
    "</div><p>" +
    [
      "新秀 · 適合自動練習，鬥快搶璽。",
      "高手 · 敵人會加速截璽，族長可以開盾。首名額外 2 戰綢。",
      "宗師 · 敵軍更強，護送時開盾。首名額外 5 戰綢同聖曜裝，次名額外 1 戰綢。",
    ][r.leagueTier] +
    "</p>";
  let bonus = [50, 120, 220][r.leaguePaid];
  if (bonus)
    body += row(
      "每週戰賞 · " + r.leagueScore + " / " + bonus + " 分",
      btn(
        "領 " + [5, 10, 15][r.leaguePaid] + " 戰綢",
        "claimLeague()",
        true,
        r.leagueScore < bonus,
      ),
    );
  if (r.leagueLast[0])
    body +=
      "<p>上次結算　第 " +
      r.leagueLast[1] +
      " 名 · " +
      r.leagueLast[2] +
      " 分　已發 " +
      r.leagueLast[3] +
      " 戰綢同 " +
      r.leagueLast[3] * 2 +
      " 貢獻</p>";
  body +=
    '<h3>家族榜 · 電腦模擬</h3><div class="familyRank">' +
    list
      .map(
        ({ n, i }, j) =>
          "<div " +
          (i ? "" : 'class="mine"') +
          "><small>" +
          (j + 1) +
          "</small> " +
          familyNames[i] +
          "<b>" +
          n +
          "</b></div>",
      )
      .join("") +
    "</div><p>每逢星期一重新排位。對手每日累積分數。打過一場就會按週日最終排名獲發 10 至 42 戰綢，前三名另記獎牌。返嚟睇榜會自動收取上期獎勵。<br>為咗公平，聯賽以各職業基礎攻血為準，裝備同家族建設提供少量加成。聯賽以外嘅技能、坐騎同夥伴唔會帶入場。</p>";
  modal(
    "family",
    "家族聯賽",
    row("水面爭先 · 亦可用龍舟贏戰綢", btn("龍舟", "boatPanel()")) + body,
    btn("家族", "worldPanel('guild')") +
      btn("戰術", "cupGuide()") +
      btn("出戰奪璽", "startCup()", true),
  );
}
function claimLeague() {
  leagueReset();
  const r = p.r;
  if (r.leaguePaid >= 3 || r.leagueScore < [50, 120, 220][r.leaguePaid]) return;
  r.silk += [5, 10, 15][r.leaguePaid++];
  save();
  familyPanel();
}
function cupWardrobe() {
  const r = p.r;
  const body =
    "<center>戰綢 " +
    r.silk +
    "　已收集 " +
    r.flags.filter(Boolean).length +
    "/6　上榜獎牌 " +
    r.medals +
    "</center><p>戰旗附帶稱號，裝備後喺江湖同練兵場生效，同時只可以揀一面。下週同轉生後仍然保留。</p>" +
    cupFlag
      .map(([t, c, cost, tip], i) =>
        row(
          '<b style="color:' +
            c +
            '">⚑ ' +
            t +
            "</b><br><small>" +
            tip +
            "</small>",
          btn(
            r.flags[i]
              ? r.banner === i + 1
                ? "卸下"
                : "裝備"
              : cost + " 戰綢",
            "cupWear(" + i + ")",
            r.banner === i + 1,
            !r.flags[i] && r.silk < cost,
          ),
        ),
      )
      .join("");
  modal("flags", "家族戰旗", body, btn("返回", "familyPanel()"));
}
async function cupWear(i) {
  const r = p.r;
  if (!r.flags[i]) {
    if (
      r.silk < cupFlag[i][2] ||
      !await ask80("用 " + cupFlag[i][2] + " 戰綢換「" + cupFlag[i][0] + "」？")
    )
      return;
    r.silk -= cupFlag[i][2];
    r.flags[i] = 1;
  }
  r.banner = r.banner === i + 1 ? 0 : i + 1;
  save();
  cupWardrobe();
}
function cupGuide(playing = false) {
  if (playing && W.cup?.isle) return shoreGuide(true);
  const body =
    "<h3>" +
    jobs[p.r.job][0] +
    " · 聯賽戰技</h3><p>1　" +
    cupHelp[p.r.job] +
    "<br>2　疾步，兩秒內快速移動。<br>3　護陣，附近隊友三秒內減傷六成。<br>4　回氣，回復四成氣血。</p><h3>調動隊友</h3><p>按 Q、E、R 或點左下令牌。<br>奪璽　全隊衝向玉璽，一齊護送。<br>追截　搶先堵住敵人回營路線，集火持璽者。<br>護送　部分隊員預先返己方營前接應，其他人照常搶璽。</p><h3>操作</h3><p>點地面移動，點對手追擊。WASD 或方向鍵亦可移動。空白鍵切換自動，靠近對手會自動普攻。<br>中途退出唔扣分，今場唔計獎勵。</p>";
  modal(
    "cupHelp",
    playing ? "暫停 · 家族奪璽" : "奪璽戰術",
    body,
    playing
      ? btn("離場", "quitCup()") + btn("繼續", "closePanel()", true)
      : btn("戰況", "familyPanel()") + btn("出戰奪璽", "startCup()", true),
  );
}
async function quitCup() {
  if (await ask80("結束今場，返回家族聯賽？")) {
    travel(0);
    familyPanel();
  }
}
function startCup() {
  for (let i = 0; i < 3; i++)
    $("cupOrders").children[i].textContent = "QER"[i] + " " + cupStyles[i];
  leagueReset();
  const r = p.r,
    vs = leagueOpponents();
  saveWorld();
  newMap("cup", "家族奪璽", leagueMap(), p.lv, 625, 688);
  const arena = (W.cup = {
    tier: r.leagueTier,
    teams: vs,
    score: [0, 0, 0],
    kills: [0, 0, 0],
    bases: [coords(647, 695), coords(1475, 442), coords(1475, 923)],
    goal: coords(1152, 683),
    pause: 0,
    carrier: null,
    auto: true,
    style: 0,
    actors: [],
    picked: 0,
    delivered: 0,
    personal: 0,
  });
  r.afk = false;
  for (let j = 0; j < 3; j++) {
    for (let k = 0; k < 6; k++) {
      const position = arena.bases[j],
        hero = j === 0 && k === 0;
      const id = hero ? r.job : (k + (j ? vs[j] + r.leagueGames : r.job)) % 6;
      const member = hero ? W.hero : {};
      let levelBoost = hero
        ? 1 + Math.min(0.17, attrs().set * 0.015 + r.guild * 0.003)
        : j
          ? [1, 1.085, 1.165][r.leagueTier]
          : 1;
      let hp = Math.round(
        [1630, 1050, 1080, 1200, 1270, 1120][id] * levelBoost,
      );
      Object.assign(member, {
        x: position.x + ((k % 3) - 1) * 53,
        y: position.y + Math.floor(k / 3) * 59 - 28,
        id,
        face: j ? -1 : 1,
        team: j,
        member: k,
        name: hero
          ? p.name
          : cupHeroes[(j * 6 + k + arena.teams[1] * 3) % cupHeroes.length],
        hp,
        max: hp,
        speed:
          [148, 160, 153, 186, 160, 157][id] *
          (hero ? 1.08 : j ? [1, 1.03, 1.062][r.leagueTier] : 1),
        atk: [116, 87, 93, 125, 95, 70][id] * levelBoost,
        range: [100, 248, 226, 90, 177, 201][id],
        dead: 0,
        cd: rand(0.1, 0.6),
        rushAt: 0,
        guardAt: 0,
        shield: 0,
        root: 0,
        slow: 0,
        haste: 0,
        hit: 0,
        swing: 0,
        spell: rand(1.6, 4.2),
      });
      arena.actors.push(member);
    }
  }
  W.cool = [0, 0, 0, 0];
  W.to = W.target = null;
  $("cupSpells").innerHTML = [cupMoves[r.job], "疾步", "護陣", "回氣"]
    .map(
      (s, i) =>
        '<button class="skill" onclick="cupCast(' +
        i +
        ')">' +
        icon(12 + i) +
        '<em id="cwait' +
        i +
        '"></em><span>' +
        s +
        "</span><small>" +
        (i + 1) +
        "</small></button>",
    )
    .join("");
  cupNote("搶走玉璽，帶返綠色營地！");
  updateCup();
}
function cupNote(s) {
  W.cup.msg = s;
  W.cup.until = W.elapsed + 2.15;
  W.dirty = true;
}
function cupOrder(i) {
  if (W.clear || menu) return;
  W.cup.style = i;
  cupNote(
    "全隊 · " + (W.cup.isle ? shoalTypes[W.cup.mode][3][i] : cupStyles[i]),
  );
}
function cupAI() {
  if (W.clear || menu) return;
  W.cup.auto = !W.cup.auto;
  W.to = W.target = null;
  W.manual = 0;
  updateCup();
}
function cupTarget(to) {
  const h = W.hero;
  if (W.clear || h.dead || menu) return;
  const mark = nearest(
    to,
    W.cup.actors
      .filter((u) => u.team && !u.dead)
      .map((u) => ({ x: u.x, y: u.y - 30, u })),
  );
  W.target = mark && distance(mark, to) < 43 ? mark.u : null;
  W.to = W.target
    ? null
    : coords(clamp(to.x, 478, 1805), clamp(to.y, 360, 1022));
  W.manual = 1.2;
}
function cupKey(e, k) {
  if (k === " ") {
    e.preventDefault();
    cupAI();
  }
  if (k === "escape") {
    if (!W.clear) {
      keys.clear();
      cupGuide(true);
    }
    return;
  }
  if (k.length === 1 && "1234".includes(k)) cupCast(+k - 1);
  if (k.length === 1 && "qer".includes(k)) cupOrder("qer".indexOf(k));
  if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowleft",
      "arrowright",
      "arrowup",
      "arrowdown",
    ].includes(k)
  ) {
    keys.add(k);
    e.preventDefault();
  }
}
function cupDamage(src, target, n) {
  if (target.dead || src.dead) return;
  const a = W.cup;
  const delta = Math.round(n * (target.shield > 0 ? 0.4 : 1) * rand(0.91, 1.1));
  if (a.isle) shoalRecord(src, target, delta);
  target.hp -= delta;
  target.hit = 0.1;
  if(src===W.hero) registerContact(src,target,W.time);
  if (src === W.hero || target === W.hero)
    pop(target, "−" + delta, src === W.hero ? "#fff1a4" : "#ff9a85", 17);
  if (target.hp > 0) return;
  target.dead = 5;
  if (a.isle) shoalDown(src, target);
  a.kills[src.team]++;
  if (src === W.hero) a.personal++;
  if (a.carrier === target) {
    a.carrier = null;
    a.goal = coords(target.x, target.y);
    a.pause = 0.42;
    cupNote("玉璽落地 · 快搶返嚟！");
  }
  if (W.target === target) W.target = null;
  if (target === W.hero) {
    W.to = W.target = null;
    impact(0.07, 0.23, 570);
  }
}
function cupPower(u, foe) {
  const a = W.cup,
    id = u.id;
  const base = u.atk * (u === W.hero && !a.isle ? 1.43 : 1);
  const zap = (v, n) => {
    fxW("bolt", v.x, v.y, { c: cupColor[u.team] }, 0.25);
    cupDamage(u, v, n);
  };
  if (!foe || foe.dead || distance(u, foe) > Math.max(185, u.range + 30))
    return false;
  if (id === 0 || id === 2) {
    const o = id === 0 ? u : foe;
    fxW("halo", o.x, o.y, { r: 168, c: id === 0 ? "#ffefae" : "#ff8348" });
    for (let v of a.actors)
      if (!v.dead && v.team !== u.team && distance(o, v) < 171) {
        v.slow = id === 0 ? 1.5 : 0.5;
        cupDamage(u, v, base * 2.05);
      }
  } else if (id === 1) {
    const targets = [
      foe,
      ...a.actors.filter(
        (v) =>
          v !== foe && !v.dead && v.team !== u.team && distance(v, u) < 310,
      ),
    ].slice(0, 3);
    for (let v of targets) zap(v, base * 2.1);
  } else if (id === 3) {
    walkW(u, foe, 155, 1);
    fxW("slash", u.x, u.y - 36, { f: u.face });
    cupDamage(u, foe, base * (foe.hp < foe.max * 0.5 ? 3.5 : 2));
  } else if (id === 4) {
    foe.root = 1.1;
    zap(foe, base * 2.65);
  } else {
    fxW("halo", u.x, u.y, { r: 236, c: "#86ffc4" });
    for (let v of a.actors)
      if (!v.dead && distance(u, v) < 236) {
        if (v.team === u.team) v.hp = Math.min(v.max, v.hp + base * 2.8);
        else cupDamage(u, v, base * 1.4);
      }
  }
  return true;
}
function cupCast(i) {
  const u = W.hero,
    a = W.cup;
  if (!a || menu || W.clear || u.dead) return;
  if(!a.auto && bufferAction(W,W.cool[i],()=>cupCast(i)))return;
  if(W.cool[i]>0)return;
  if (i === 0) {
    const foe=cupFoe(u);
    if(!foe||foe.dead||distance(u,foe)>Math.max(185,u.range+30))return;
    queueStrike({src:u,foe,slot:i,manual:!a.auto,resolve:()=>cupPower(u,cupFoe(u))});
  } else if (i === 1) u.haste = 2.1;
  else if (i === 2) {
    for (let v of a.actors)
      if (!v.dead && v.team === u.team && distance(v, u) < 270) v.shield = 3;
    fxW("halo", u.x, u.y, { r: 270, c: "#80e5ff" });
  } else if (i === 3) {
    u.hp = Math.min(u.max, u.hp + u.max * 0.4);
    pop(u, "回氣", "#a7ffc1", 22);
  }
  if(i!==0)beginStroke(u,W.time,null,i);
  W.cool[i] = [4.2, 8.5, 14, 18][i];
  tone(370, 840, 0.14);
}
function cupFoe(u) {
  if (W.cup.isle) return shoalFoe(u);
  const a = W.cup,
    carry = a.carrier;
  if (u === W.hero && W.target && !W.target.dead) return W.target;
  if (carry && carry.team !== u.team && distance(carry, u) < u.range + 30)
    return carry;
  return nearest(
    u,
    a.actors.filter((v) => !v.dead && v.team !== u.team),
  );
}
function cupGoal(u, foe) {
  const a = W.cup,
    carry = a.carrier,
    style = u.team ? (u.team + p.r.leagueGames) % 3 : a.style;
  const base = a.bases[u.team],
    goal = carry || a.goal;
  if (u === carry) return base;
  if (u === W.hero && W.target) return W.target;
  if (!carry) {
    if (style === 2 && u.member > 3)
      return { x: (base.x + a.goal.x) / 2, y: (base.y + a.goal.y) / 2 };
    if (
      u.member > 1 &&
      u.range > 130 &&
      foe &&
      distance(u, a.goal) < 160 &&
      distance(foe, u) < u.range
    ) {
      return u;
    }
    return a.goal;
  }
  if (carry.team === u.team) {
    if (
      foe &&
      distance(carry, foe) < 260 &&
      distance(u, carry) < 205 &&
      u !== W.hero
    )
      return foe;
    const theta = u.member * 1.25;
    return coords(
      carry.x + Math.cos(theta) * 89,
      carry.y + Math.sin(theta) * 64,
    );
  }
  if (style === 1 && u.member % 2) {
    const exit = a.bases[carry.team];
    return coords(
      carry.x + (exit.x - carry.x) * 0.28,
      carry.y + (exit.y - carry.y) * 0.28,
    );
  }
  return goal;
}
function cupWalk(u, foe, dt) {
  const a = W.cup,
    hero = u === W.hero;
  let aim,
    stop = 7;
  if (hero) {
    const {dx:hor,dy:vert}=readDrive();
    if (hor || vert) {
      W.to = W.target = null;
      W.manual = 0.45;
      aim = coords(u.x + hor * 90, u.y + vert * 90);
    } else if (W.to) {
      aim = W.to;
      if (distance(u, aim) < 9) W.to = null;
    } else if (!a.auto || W.manual > 0) {
      if (!W.target) return;
      aim = W.target;
    }
  }
  if (!aim) aim = a.isle ? shoalGoal(u, foe) : cupGoal(u, foe);
  if (aim === foe && foe !== a.carrier) stop = u.range * 0.77;
  const speed =
    u.speed * (hero && keys.axis ? keys.axis.speed : 1) *
    (a.isle ? 1 - u.bag * 0.085 : u === a.carrier ? 0.71 : 1) *
    (u.haste > 0 ? 1.85 : 1) *
    (u.slow > 0 ? 0.55 : 1);
  if (u.root <= 0 && distance(u, aim) > stop) walkW(u, aim, speed, dt);
  // Loosen tight clusters so each team remains visible around the carrier.
  for (let v of a.actors) {
    if (v === u || v.dead) continue;
    const d = distance(u, v);
    let separation = a.isle ? 55 : 73;
    if (d > 0 && d < separation) {
      let force = ((separation - d) * dt * 5.8) / d;
      u.x += (u.x - v.x) * force;
      u.y += (u.y - v.y) * force;
    }
  }
  u.x = clamp(u.x, 478, 1805);
  u.y = clamp(u.y, 360, 1022);
}
function cupStep(dt) {
  if (W.cup.isle) return shoalMove(dt);
  const a = W.cup,
    h = W.hero;
  W.cool = W.cool.map((t) => Math.max(0, t - dt));
  a.pause -= dt;
  for (let u of a.actors) {
    if (u.dead > 0) {
      u.dead = Math.max(0, u.dead - dt);
      if (!u.dead) {
        let b = a.bases[u.team];
        u.x = b.x + rand(-66, 66);
        u.y = b.y + rand(-39, 39);
        u.hp = u.max;
        u.shield = 2;
        u.root = u.slow = 0;
      }
      continue;
    }
    for (let k of [
      "hit",
      "cd",
      "shield",
      "slow",
      "root",
      "haste",
      "swing",
      "spell",
    ])
      u[k] -= dt;
    u.walk = false;
    if (u.team && a.tier) {
      const chief = u.member === 0;
      if (
        W.elapsed > u.rushAt &&
        (a.carrier === u || (chief && !a.carrier && distance(u, a.goal) > 245))
      ) {
        u.rushAt = W.elapsed + 9;
        u.haste = chief ? 1.7 : 1.15;
      }
      if (
        (chief || (a.tier === 2 && u.member === 4)) &&
        W.elapsed > u.guardAt &&
        a.carrier?.team === u.team &&
        distance(u, a.carrier) < 242 &&
        a.carrier.shield <= 0
      ) {
        u.guardAt = W.elapsed + 15;
        for (let ally of a.actors)
          if (!ally.dead && ally.team === u.team && distance(ally, u) < 255)
            ally.shield = 2.3;
        fxW("halo", u.x, u.y, { r: 255, c: cupColor[u.team] });
      }
    }
    let foe = cupFoe(u);
    cupWalk(u, foe, dt);
    if (!a.carrier && a.pause <= 0 && distance(u, a.goal) < 48) {
      a.carrier = u;
      u.slow = 0;
      cupNote(familyNames[a.teams[u.team]] + " · " + u.name + " 攞到玉璽！");
      if (u === h) {
        W.target = W.to = null;
        a.picked++;
        tone(420, 980, 0.25);
      }
    }
    if (u === a.carrier && distance(u, a.bases[u.team]) < 85) {
      a.score[u.team]++;
      if (u === h) a.delivered++;
      fxW("halo", u.x, u.y, { r: 240, c: cupColor[u.team] });
      cupNote(familyNames[a.teams[u.team]] + " · 玉璽入營！");
      if (a.score[u.team] >= 5) return finishCup();
      a.carrier = null;
      a.pause = 1.8;
      a.goal = coords(1150 + rand(-63, 63), 690 + rand(-130, 130));
    }
    if (foe && !foe.dead && u.cd <= 0 && distance(u, foe) < u.range) {
      u.swing = 0.12;
      u.face = foe.x > u.x ? 1 : -1;
      u.cd = u === h && striking() ? .46 : .83;

      if (u.range > 130)
        fxW(
          "shot",
          u.x,
          u.y - 40,
          { tx: foe.x, ty: foe.y - 34, c: cupColor[u.team] },
          0.18,
        );
      else fxW("slash", u.x, u.y - 36, { f: u.face }, 0.21);
      if(u===h)queueStrike({src:h,foe,manual:!a.auto,resolve(){
        if(!foe.dead&&distance(h,foe)<h.range)cupDamage(h,foe,h.atk*1.35);
      }});
      else cupDamage(u,foe,u.atk);
    }
    if (u === h && a.auto) {
      cupCast(0);
      if (a.carrier === h || (!a.carrier && distance(u, a.goal) > 280))
        cupCast(1);
      if (
        (a.carrier?.team === 0 && distance(u, a.carrier) < 220) ||
        u.hp < u.max * 0.56
      )
        cupCast(2);
      if (u.hp < u.max * 0.57) cupCast(3);
    } else if (u !== h && u.spell <= 0 && cupPower(u, foe))
      u.spell = rand(5, 7);
  }
  if (W.elapsed >= 120) finishCup();
}
function finishCup() {
  if (!W.cup || W.clear) return;
  const a = W.cup,
    r = p.r;
  W.clear = true;
  keys.clear();
  leagueReset();
  const order = [0, 1, 2].sort(
    (i, j) => a.score[j] - a.score[i] || a.kills[j] - a.kills[i] || i - j,
  );
  const place = order.indexOf(0),
    points = [12, 7, 4][place] + a.score[0],
    first = !r.today.cup;
  const silk =
    [3, 2, 1][place] +
    (first ? 5 : 0) +
    (place === 0 ? [0, 2, 5][a.tier] : place === 1 && a.tier === 2 ? 1 : 0);
  const loot = drop(place === 0 ? (a.tier === 2 ? 6 : 5) : 4);
  r.silk += silk;
  r.leagueScore += points;
  r.leagueGames++;
  r.cupGames++;
  if (place === 0) r.cupWins++;
  r.contribution += points;
  p.kills += a.personal;
  record("cup");
  if (a.personal) record("battle", a.personal);
  addLoot(loot);
  if (r.autoEquip) wearBest();
  grant(12000 + 600 * p.lv, points * 5, 4, roomXP80(0, 240) * [1, 0.7, 0.5][place] / need());
  let body = order
    .map((t, j) =>
      row(
        "第 " +
          (j + 1) +
          ' 名　<b style="color:' +
          cupColor[t] +
          '">' +
          familyNames[a.teams[t]] +
          "</b>",
        "玉璽 " + a.score[t] + "　斬敵 " + a.kills[t],
      ),
    )
    .join("");
  body +=
    row(
      "親自奪璽 " + a.picked + "　送返 " + a.delivered + "　斬敵 " + a.personal,
      "歷時 " + Math.ceil(Math.min(120, W.elapsed)) + " 秒",
    ) +
    "<p>聯賽分數 +" +
    points +
    "　戰綢 +" +
    silk +
    (first ? "（含首場 +5）" : "") +
    "　家族貢獻 +" +
    points +
    '</p><div class="grid">' +
    item(loot, "", "奪璽獎勵") +
    "</div>";
  modal(
    "pass",
    cupTierNames[a.tier] + "奪璽 · 第 " + (place + 1) + " 名",
    body,
    btn("返村", "travel(0)") +
      btn("戰況", "travel(0);familyPanel()") +
      btn("再戰", "startCup()", true),
    false,
  );
}

function paintCup() {
  const a = W.cup,
    h = W.hero;
  const ar = land.width / land.height;
  const viewScale=Math.max(.92,land.clientHeight/1296,land.clientWidth/2304);
  const vw=land.clientWidth/viewScale,vh=vw/ar;
  const left=clamp(h.x-vw/2,0,2304-vw),top=clamp(h.y-vh*.52,0,1296-vh);
  W.cam = { x: left, y: top, vw, vh };
  c.setTransform(land.width / vw, 0, 0, land.height / vh, 0, 0);
  c.clearRect(0, 0, vw, vh);
  c.translate(-left, -top);
  if (W.back.naturalWidth)
    c.drawImage(
      W.back,
      Math.min(0, left),
      Math.min(0, top),
      Math.max(2304, vw),
      Math.max(1296, vh),
    );
  c.fillStyle = "#0a0c1d2b";
  c.fillRect(left, top, vw, vh);
  for (let [j, b] of a.bases.entries()) {
    const col = cupColor[j];
    oval(b.x, b.y, 108, 80, col + "41", col, 4);
    oval(b.x, b.y, 96, 70, null, col, 1.4);
    tile("emblems", 3, b.x, b.y, 97, j > 0);
    textW(
      (a.isle ? shoalCamps[j] : familyNames[a.teams[j]]) + (j ? "" : " · 我方"),
      b.x,
      b.y + 70,
      25,
      col,
    );
  }
  const seal = (x, y) => {
    c.save();
    aura80(c,"#ffd345",x,y-28,53,53);
    const bounce = 4 * Math.sin(W.time * 5);
    tile("emblems", 5, x, y + bounce, 58);
    c.restore();
  };
  if (a.isle) paintShore(a);
  else if (!a.carrier) {
    const { x, y } = a.goal;
    oval(x, y, 53 + 6 * Math.sin(W.elapsed * 4), 32, "#ffd9674f", "#ffea81", 3);
    seal(x, y);
    textW(a.pause > 0 ? Math.ceil(a.pause) : "玉璽", x, y - 67, 21);
  } else {
    let o = a.carrier,
      b = a.bases[o.team];
    c.save();
    c.setLineDash([16, 16]);
    c.lineDashOffset = -W.time * 90;
    c.beginPath();
    c.moveTo(o.x, o.y);
    c.lineTo(b.x, b.y);
    c.lineWidth = 5;
    c.strokeStyle = cupColor[o.team];
    c.stroke();
    c.restore();
  }
  if (W.to) oval(W.to.x, W.to.y, 30, 15, null, "#fff7ad", 3);
  for (let u of a.actors.slice().sort((x, y) => x.y - y.y)) {
    if (u.dead) continue;
    const hero = u === h,
      size = hero ? 144 : 87,
      s = size + 4,
      col = cupColor[u.team],
      x = u.x,
      y = u.y;
    oval(
      x,
      y,
      size * 0.43,
      size * 0.13,
      "#160b0d77",
      hero ? "#ffe682" : col,
      hero ? 4 : 2,
    );
    if (u === W.target) oval(x, y, 53, 20, null, "#ff586f", 4);
    if (u.shield > 0) oval(x, y - 36, 46, 57, "#5dfeff24", "#a2fdff", 2);
    let [sheet, id] = [
      ["army", 0],
      ["people", 3],
      ["party", 0],
      ["party", 1],
      ["party", 2],
      ["people", 1],
    ][u.id];
    c.save();
    c.translate(
      x + (u.swing > 0 ? u.face * 8 : 0),
      y - (u.walk ? Math.abs(Math.sin(W.time * 12)) * 5 : 0),
    );
    if(!hero||!rigDraw(c,u,size,W.time,u.face,u.walk,{flash:u.hit>0})){
      if(hero)fighterPose(c,u,W.time,size,u.walk);
      if (hero) paintPlume(c, size, W.time);
      tile(sheet, id, 0, 0, size, sheet === "army" ? u.face < 0 : u.face > 0,u.hit>0);
    }
    c.restore();
    meter(x, y - s, u.hp / u.max, hero ? 101 : 69, col);
    if (a.isle && u.bag) {
      tile("emblems", 8, x + 26, y - 42, 45);
      textW("×" + u.bag, x + 47, y - 52, 21, "#fff483");
    }
    if (hero || u === a.carrier || u === W.target || u.member === 0)
      textW(u.name, x, y - s - 10, hero ? 24 : 19, hero ? "#fff093" : col);
  }
  if (a.carrier) seal(a.carrier.x, a.carrier.y - (a.carrier === h ? 151 : 120));
  for (let e of W.effects) if(e.type!=="word")drawFX(e);
  drawStroke(c,W.hero,W.time);
  for (let e of W.effects) if(e.type==="word")drawFX(e);
}
function updateCup() {
  if (W.cup?.isle) return updateShore(W.cup);
  const a = W.cup,
    h = W.hero;
  W.dirty = false;
  setWorld(
    "cupBoard",
    a.teams
      .map(
        (j, i) =>
          '<span style="color:' +
          cupColor[i] +
          '">' +
          familyNames[j] +
          " <b>" +
          a.score[i] +
          "</b></span>",
      )
      .join(""),
  );
  setWorld(
    "cupTime",
    Math.max(0, Math.ceil(120 - W.elapsed)) +
      " 秒 · " +
      cupTierNames[a.tier] +
      " · 先取五璽",
  );
  setWorld(
    "cupStatus",
    h.dead
      ? "重整倒數 " + Math.ceil(h.dead)
      : W.elapsed < a.until
        ? a.msg
        : a.carrier === h
          ? "帶玉璽返左邊綠營！"
          : a.carrier
            ? a.carrier.team
              ? "追截 " + familyNames[a.teams[a.carrier.team]] + " 持璽者"
              : "護送族人返營"
            : "搶玉璽，帶返綠色營地",
  );
  setWorld(
    "cupHP",
    p.name +
      "　" +
      Math.max(0, Math.ceil(h.hp)) +
      " / " +
      h.max +
      "<br>斬敵 " +
      a.personal +
      "　送璽 " +
      a.delivered,
  );
  setWorld("cupAuto", a.auto ? "自動中" : "手動中");
  $("cupAuto").classList.toggle("chosen", a.auto);
  for (let i = 0; i < 3; i++)
    $("cupOrders").children[i].classList.toggle("chosen", i === a.style);
  for (let i = 0; i < 4; i++)
    setWorld("cwait" + i, W.cool[i] > 0 ? String(Math.ceil(W.cool[i])) : "");
}
