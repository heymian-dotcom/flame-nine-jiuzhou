"use strict";
// Level bands are fixed content parameters. A run stores its region level,
// so neither changing gear nor improving a talent can change enemy stats.
const gradeStarts80 = [
  1, 6, 20, 42, 90, 180, 220, 360, 440, 540, 650, 770, 860, 990, 1120, 1260,
  1400, 1540, 1660, 1780, 1920, 2060, 2200, 2320,
];
function grade80(lv = p.lv) {
  let j = 0;
  while (j + 1 < gradeStarts80.length && lv >= gradeStarts80[j + 1]) j++;
  return j;
}
function battlePower80(a) {
  const offense =
    a.atk * (1 + 0.85 * (a.crit ?? 0.18)) * (0.6 + 0.4 / (a.cd || 1));
  const movement = 1 + Math.min(500, a.speed || 0) * 0.00016;
  return Math.round((offense * 6 + a.hp * 0.42 + a.def * 1.8) * movement);
}
const regionBands80 = new Map();
function region80(level, tier = 0) {
  const lv = clamp(Math.round(level || 1), 1, 2400),
    key = lv * 4 + tier;
  if (regionBands80.has(key)) return regionBands80.get(key);
  const grade = grade80(lv),
    v = (15 + 4 * lv) * factors[grade],
    d = [1, 1.45, 2.1][tier] || 1;
  const growth = (grade >= 3 ? 1.35 : 1) * d;
  const band = {
    lv,
    grade,
    atk: Math.round(
      (100 + 13 * lv + 1.3 * v) *
        growth *
        (1 + Math.min(0.74, lv / 220) + Math.min(0.68, lv / 890)),
    ),
    hp: Math.round(
      (1750 + 185 * lv + 12 * v) * growth * (1 + Math.min(0.34, lv / 1300)),
    ),
    def: Math.round(lv * 2 + v * 0.5),
    speed: Math.min(430, 242 + v * 0.62),
  };
  band.power = battlePower80(band);
  regionBands80.set(key, Object.freeze(band));
  return band;
}
function fieldEnemy80(m, scale = 1, tier = 0) {
  const band = region80(m.lv, tier);
  m.recommended = band.power;
  m.hp = m.max = Math.round(
    band.atk * (m.boss ? 263 : m.elite ? 7.8 : 2.82) * scale,
  );
  m.atk = Math.round(
    band.hp * (m.boss ? 0.046 : m.elite ? 0.114 : 0.093) * Math.sqrt(scale),
  );
}
function crushing80(m) {
  return !!m?.recommended && W.stats.power >= 2 * m.recommended;
}
function warning80(m, amount, shape = 0, radius = 102, delay = 0.73) {
  if (!m.alive) return;
  const h = W.hero;
  W.warnings.push({
    source: m,
    x: h.x,
    y: h.y,
    t: clamp(delay, 0.5, 1.2),
    shape,
    r: radius,
    amount,
  });
}
function warnedHit80(q, h) {
  if (q.shape === 3) return Math.abs(h.x - q.x) < 83;
  if (q.shape) return inZone(h, q);
  return distance(h, q) < q.r;
}
function lockedGear80(notify = true) {
  const blocked = !!(
    (game && !game.ended) ||
    m21Battle ||
    (!W.clear && W.hero && !["town", "wild"].includes(W.type)) ||
    bridgeSession
  );
  if (blocked && notify) toast("作戰中裝備已鎖定，結算後可以換裝");
  return blocked;
}
function balanceDefaults80() {
  return {
    gate80: 0,
    pool80: 0,
    chain80: 0,
    refund80: [0, 0, 0, 0, 0, 0],
    excessStudents80: 0,
    seenFront80: 0,
    lootHigh80: Array(6).fill(0),
    lootShown80: Array(6).fill(0),
  };
}
// Material costs are exact sums of the original per-level prices.
// Graduating has no fee. Retain individual records, and compensate each
// excess lesson series with the original graduation kindness reward.
function settle80(q) {
  const r = q.r;
  for (const a of [...q.gear,...q.bag,...(r.depot||[])]) {
    if(a&&a.i>=0&&a.i<6)r.lootHigh80[a.i]=Math.max(a.g,r.lootHigh80[a.i]);
  }
  const sum = (n) => (n * (n + 1)) / 2,
    sq = (n) => (n * (n + 1) * (2 * n + 1)) / 6;
  r.gate80 = clamp(Math.max(r.gate80, Math.floor((q.lv - 1) / 200)), 0, 12);
  if (
    !r.pool80 &&
    r.gate80 < 12 &&
    r.heavenWins[r.gate80] &&
    q.lv === (r.gate80 + 1) * 200
  )
    r.gate80++;
  const ret = r.refund80;
  if (r.bless > 30) {
    const cost = 4 * (r.bless - 30);
    r.tokens += cost;
    ret[0] += cost;
    r.bless = 30;
  }
  for (let i = 0; i < r.jewels.length; i++)
    if (r.jewels[i] > 30) {
      const cost = sum(r.jewels[i]) - sum(30);
      r.gem += cost;
      ret[1] += cost;
      r.jewels[i] = 30;
    }
  if (r.house > 20) {
    const coins = (sq(r.house) - sq(20)) * 3500,
      total = sum(r.house) - sum(20),
      ore = total + 3 * (r.house - 20);
    q.cash += coins;
    r.ore += ore;
    r.contribution += total * 2;
    ret[2] += coins;
    ret[3] += ore;
    ret[4] += total * 2;
    r.house = 20;
  }
  const extra = Math.max(0, r.graduates.reduce((a, n) => a + n, 0) - 6);
  if (extra > r.excessStudents80) {
    const bonus = (extra - r.excessStudents80) * 12;
    r.kindness += bonus;
    ret[5] += bonus;
    r.excessStudents80 = extra;
  }
  return q;
}
function refundNotice80() {
  const ret = p.r.refund80;
  if (menu || !ret.some(Boolean) || saves80.blocked || $("realm").hidden)
    return;
  const names = ["星印", "寶石", "銅錢", "晶礦", "家族貢獻", "俠義"];
  modal(
    "refund80",
    "舊進度換算",
    "<p>祈福上限 30 次（+60%）、每件鑲嵌 30 級、別院 20 級。超額部分已按原價全數退返。</p><p>出師加成最多計六位。徒弟紀錄全數保留，額外每位再補 12 點俠義。</p>" +
      ret.map((n, i) => (n ? row(names[i], "＋" + num(n)) : "")).join(""),
    btn("知道喇", "ackRefund80()", true),
    false,
  );
}
function ackRefund80() {
  p.r.refund80.fill(0);
  save();
  closePanel();
}
function gateDue80() {
  return p.r.gate80 < 12 && p.lv >= (p.r.gate80 + 1) * 200;
}
function gateWin80(v) {
  const r = p.r;
  if (!v.heaven || v.trial || v.i !== r.gate80 || !gateDue80()) return;
  if (!v.personal) {
    note("天關要親手出招先可以突破。歷練已存起。");
    return;
  }
  r.gate80++;
  const total = r.pool80;
  r.pool80 = 0;
  experience(total, true);
  note("天關突破 · 取回歷練 " + num(total), "#ffdc79");
}
function chainReward80(g, xp) {
  const r = p.r;
  if (series?.kind === "army") r.chain80++;
  else return xp;
  g.fatigue = Math.max(0.1, 1 - Math.max(0, r.chain80 - 9) * 0.1);
  return Math.round(xp * g.fatigue);
}

// Reward the level of the opponent. An elite is worth four regular
// encounters, while the long boss duel yields a larger share of the hunt.
function fieldReward80(m, base) {
  const rank = m.boss ? 1.8 : 1;
  const band =
    m.lv < 180
      ? 2.18
      : m.lv < 540
        ? 1.65
        : m.lv < 1090
          ? 1.08
          : m.lv < 1680
            ? 0.82
            : 0.73;
  return paceXP(
    Math.round(base * rank * band * (W.type === "guild" ? 0.5 : 1)),
  );
}
// Low level repeatable tasks pay for their route rather than granting
// a fraction of the player's level, including when overgeared.
function clearRatio80() {
  const rate =
    {
      spy: 0.19,
      brick: 0.155,
      guild: 0.036,
      tower: 1.18,
      arena: 3.6,
      dungeon: 0.45,
      omen: 0.12,
      raid: 0.12,
      fort: 0.12,
    }[W.type] ?? 0.1;
  const lv = clamp(W.lv, 1, p.lv);
  const base = 280 + 95 * lv;
  const value = ["spy", "brick"].includes(W.type)
    ? Math.min(8600, need() * rate)
    : rate * base;
  return value / need();
}
function stepWarnings80(h, dt) {
  W.warnings = W.warnings.filter((q) => {
    if (!q.source.alive) return false;
    if ((q.t -= dt) > 0) return true;
    if (warnedHit80(q, h)) hurt(q.amount ?? q.source.atk * 4.3);
    fxW("halo", q.x, q.y, { r: q.r, c: "#ff3f1b" });
    impact(0.26, 0.4, 840);
    return false;
  });
}

// Add the campaign's next mission to the existing story journal. Replay
// stays available, including all pre-8.0 routes and saved checkpoints.
const seasonStory80 = [
  [
    20,
    "三橋國戰",
    "鏢隊失蹤嗰晚，東橋先熄咗燈。帶本國家族過橋，先搶中路，再集結推王旗。",
    "三橋出陣",
    () => enterBridge(0),
    "三橋軍帳",
    () => standardHub(),
  ],
  [
    90,
    "梨花守關",
    "村民用糧車堵住梨園兩個彎位。先喺彎位擺弓手，仲要有人留喺田莊種下一季軍糧。",
    "守關練習",
    () => watchStart(false, true),
    "去田莊",
    () => manorPanel(),
  ],
  [
    240,
    "元神雙修",
    "另一個你喺渡頭留低戰帖。先同佢切磋，再揀第二職業。路過別院記住兌現當日嘅婚約。",
    "切磋異職",
    () => challenge((p.r.job + 1) % 6, true),
    "元神雙修",
    () => mirrorPanel(),
    "相識成親",
    () => partnerPanel(),
  ],
  [
    415,
    "十二行宮",
    "黑印分成十二道。紫竹深堂第一室有兩條路，先觀察守將招式，打破石陣再攻入去。",
    "行宮首戰",
    () => {
      if (!p.r.palaceSeed[0]) openPalace(0, 0);
      closePanel();
      enterHall(0, 1);
    },
    "行宮路線",
    () => palacePanel(),
  ],
  [
    505,
    "龍舟逐浪",
    "水路封鎖，糧船只剩最後一條航線。跟住鼓點落槳，過急彎之前留一次衝刺。",
    "落水試槳",
    () => startBoat(0, false),
    "龍舟碼頭",
    () => boatPanel(),
  ],
  [
    720,
    "御劍追風",
    "帶信嘅青鳥跌落山谷。去牧場收服坐騎，再御劍穿過風口，避開迎面飛石。",
    "御劍出發",
    () => skyStart(false),
    "馴獸",
    () => pasturePanel(),
    "御劍路線",
    () => skyMap(),
  ],
  [
    810,
    "家族奪璽",
    "三家共用一條回城路。派隊友守住歸途，你去搶璽，見到持璽人就先截住佢。",
    "三家奪璽",
    () => startCup(),
    "家族聯賽",
    () => familyPanel(),
  ],
  [
    980,
    "十國戰圖",
    "前線報捷，但軍糧過唔到邊關。演練攻城同救援，再喺十國戰圖決定下一步。",
    "戰圖演練",
    () => challengeArmy(0, 0),
    "開戰圖",
    () => warAtlas(),
  ],
  [
    1210,
    "王都行動",
    "敵軍將密函藏喺試卷入面。避開巡邏，將密函交到接應人手上，再入科場查印。",
    "潛入王都",
    () => startStreet(0, 0),
    "王都行動",
    () => capitalPanel(),
    "科舉",
    () => examDesk(),
  ],
  [
    1300,
    "名將列傳",
    "守城名將認得密函上面嘅印。留意佢舉刀嘅方向，閃開第一下再還擊。",
    "名將練習",
    () => startGeneral(0, 0, true),
    "名將列傳",
    () => capitalPanel(),
  ],
  [
    1510,
    "萬里開疆",
    "南方屯軍仲守住斷崖。留一招位移避開藤蔓，救出先鋒再接管第一座營。",
    "開疆練習",
    () => outStart(0, 0, 0, true),
    "開疆營地",
    () => outCampPage(),
  ],
  [
    1910,
    "十二地宮",
    "密道通去沉金沙井。先搵印使，拆咗石陣再追宮主，守住出口留一條退路。",
    "地宮練習",
    () => labStart(0, 0, 0),
    "地宮圖錄",
    () => labPanel(),
  ],
  [
    2270,
    "無盡幻宮",
    "同一面牆已經見過三次。試一層變陣，記住傳送門位置。收齊十二宮首勝就可以正式挑戰。",
    "試行變陣",
    () => labEnter(0, 0, 5, true, true),
    "無盡幻宮",
    () => spiralPage(),
  ],
  [
    2400,
    "輪迴征",
    "二十一城再起狼煙。先試一場變陣，揀今輪三座城嘅進軍次序，挑戰自己嘅用時。",
    "輪迴演練",
    () => m21Story80(),
    "廿一城",
    () => m21Panel(),
  ],
];
function storyReady80(i) {
  const r = p.r;
  return (
    !!seasonStory80[i] &&
    p.lv >= seasonStory80[i][0] &&
    (i < 2
      ? !!(r.counts.boss || r.counts.dungeon || r.bridgeVictories)
      : r.gate80 >= Math.floor(seasonStory80[i][0] / 200))
  );
}
function nextStory80() {
  return seasonStory80.findIndex(
    (e, i) => !(p.r.seenFront80 & (1 << i)) && storyReady80(i),
  );
}
function storyList80() {
  let i = nextStory80();
  return (
    "<h3>烽火九州 · 出陣篇</h3><p>打贏野外首領、副本或者三橋先收到軍書。其後每 200 級親手破天關，收到新任務就去試戰。</p>" +
    seasonStory80
      .map(([lv, name], j) => {
        const req = Math.floor(lv / 200);
        return row(
          j +
            1 +
            "　" +
            name +
            "<br><small>Lv." +
            lv +
            " · " +
            (req ? "打贏第 " + req + " 天關" : "先贏一仗") +
            "</small>",
          btn(
            p.r.seenFront80 & (1 << j)
              ? "重溫"
              : storyReady80(j)
                ? "接令"
                : "未開",
            "storyBrief80(" + j + ")",
            i === j,
            !storyReady80(j),
          ),
        );
      })
      .join("")
  );
}
function storyBrief80(i) {
  if (!storyReady80(i)) return;
  const [lv, title, intro, action, , side, , more] = seasonStory80[i];
  modal(
    "story",
    title,
    "<h3>主線出陣 · Lv." +
      lv +
      "</h3><p>" +
      intro +
      "</p><p>演練會帶你入原有玩法，戰績同獎勵照該玩法計算。主線可以隨時重溫。</p>",
    btn(action, "openStory80(" + i + ",0)", true) +
      btn(side, "openStory80(" + i + ",1)") +
      (more ? btn(more, "openStory80(" + i + ",2)") : "") +
      btn("主線", "worldPanel('story')"),
  );
}
function openStory80(i, side = 0) {
  if (!storyReady80(i) || !["wild", "town"].includes(W.type) || game || W.dead)
    return;
  const launch = seasonStory80[i][4 + side * 2];
  if (!launch) return;
  if (!side) {
    p.r.seenFront80 |= 1 << i;
    save();
  }
  closePanel();
  launch();
}
function poolLine80() {
  const r = p.r;
  return (
    "<p>親手突破 " +
    r.gate80 +
    " / 12　·　歷練池 " +
    num(r.pool80) +
    " 經驗</p>" +
    (gateDue80()
      ? row(
          "打贏 " +
            heavenCourts[r.gate80].name +
            "，親手出招命中就可以取回全部歷練。",
          btn(
            "立即挑戰",
            "beginVoyage(" + r.gate80 + ",0,false,null,true)",
            true,
          ),
        )
      : "")
  );
}
function storyHud80() {
  if (gateDue80())
    return (
      '<button onclick="seasonPanel()"><b>◆ 天關突破 · Lv.' +
      p.lv +
      "</b><span>歷練池 " +
      num(p.r.pool80) +
      "　›</span></button>"
    );
  const i = nextStory80();
  if (i !== -1)
    return (
      '<button onclick="storyBrief80(' +
      i +
      ')"><b>◆ 主線 · ' +
      seasonStory80[i][1] +
      "</b><span>收到軍書 · 試戰　›</span></button>"
    );
  return "";
}
