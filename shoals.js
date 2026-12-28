"use strict";
const shoalTypes = [
  [
    "爭烽台",
    "十二人一軍，三軍混戰。企喺圈內嘅人最多先可以佔點。每座每秒得一分，先到 105 分或者限時最高分勝出。",
    "Q 西烽　E 北烽　R 南烽。派五名隊員去指定位置，其他隊員照顧另外兩座。",
    ["西烽", "北烽", "南烽"],
  ],
  [
    "流沙奪寶",
    "八對八。攞兩三粒寶石返己方營中存低，倒地會跌晒。先交 21 粒或者限時交得最多嗰邊贏，殺人唔直接計分。",
    "Q 掘寶　E 攔截　R 接應。每隔一段時間會湧起新寶石，留意地上金光。",
    ["掘寶", "攔截", "接應"],
  ],
  [
    "三人論劍",
    "三對三，三局兩勝。每局限 42 秒，倒地要等下一局先可以再落場。圈會收窄，時間到比存活人數，再比氣血。",
    "Q 集火　E 分路　R 保命。可以先揀兩位拍檔，點對面人物鎖定集火對象。",
    ["集火", "分路", "保命"],
  ],
];
const shoalCamps = ["碧浪營", "赤沙營", "蒼海營"];
function shoalDefaults() {
  return {
    tideTier: 0,
    tideType: 0,
    tideCrew: [0, 5],
    tideMatch: 0,
    tideGame: Array(9).fill(0),
    tideWin: Array(9).fill(0),
    tideKill: 0,
    tidePass: 0,
    tidePoint: 0,
    tidePicked: 0,
    tideHeld: 0,
    tideWeek: 0,
    tideScore: 0,
    tideTokens: 0,
    tideFirst: 0,
    tidePrize: 0,
    tideLast: [0, 0, 0],
    tideLog: Array(60).fill(0),
    tideRank: 0,
    tideRun: 0,
    tidePeak: 0,
    tideSwap: 0,
  };
}
function readShoal(r) {
  r.tideTier = Math.min(r.tideTier, 2);
  r.tideType = Math.min(2, r.tideType);
  r.tideCrew = r.tideCrew.slice(0, 2).map((x) => Math.min(5, x));
  if (r.tideCrew[0] === r.tideCrew[1]) r.tideCrew[1] = (r.tideCrew[0] + 5) % 6;
}
function shoreRanks(w, day, s) {
  let xs = [{ name: p.name, n: s, own: true }];
  for (let j = 0; j < 11; j++) {
    let name = cupHeroes[(w + 5 * j) % cupHeroes.length],
      n = 0;
    for (let k = 0; k <= day; k++)
      n += 7 + Math.floor(seaRandom(w, j * 97 + k) * 35);
    xs.push({ name, n });
  }
  return xs.sort((a, b) => b.n - a.n);
}
function shoreWeek() {
  today();
  const r = p.r,
    w = leagueDate().monday;
  if (r.tideWeek === w) return;
  if (r.tideWeek && r.tideScore) {
    let k = shoreRanks(r.tideWeek, 6, r.tideScore).findIndex((q) => q.own) + 1,
      award = k === 1 ? 65 : k < 4 ? 47 : k < 9 ? 28 : 14;
    r.tideLast = [k, r.tideScore, award];
    r.tideTokens += award;
  }
  r.tideWeek = w;
  r.tideScore = 0;
  r.tidePrize = 0;
  save();
}
function shoreIntro() {
  return (
    '<div class="bannerField" style="--bg:' +
    artURL("shoals0") +
    '"><b>逐鹿洲 · ' +
    shoalTypes[p.r.tideType][0] +
    "</b><span>本週 " +
    p.r.tideScore +
    " 分　·　海珠 " +
    p.r.tideTokens +
    "　·　最佳連勝 " +
    p.r.tidePeak +
    "</span></div>"
  );
}
function shoalPanel(k = p.r.tideType) {
  if (!shoalTypes[k]) return;
  const r = p.r;
  shoreWeek();
  if (k !== r.tideType) {
    menu = "switch";
    r.tideType = k;
    save();
  }
  const a = shoalTypes[k],
    z = k * 3 + r.tideTier;
  let body =
    shoreIntro() +
    atlasTabs(
      shoalTypes.map((v) => v[0]),
      k,
      "shoalPanel",
    ) +
    "<p>" +
    a[1] +
    "<br>" +
    a[2] +
    "</p>" +
    atlasTabs(cupTierNames, r.tideTier, "shoalTier") +
    row(
      "本場職業 · " +
        jobs[r.job][0] +
        "<br><small>同職業基礎數值一樣，裝備、寵物同家族加成唔帶入場。難度調整對手戰術同出招頻率。</small>",
      btn("轉職", "worldPanel('jobs')"),
    ) +
    (k === 2
      ? row(
          "拍檔　" +
            r.tideCrew
              .map((j) => officers[j][0] + " · " + officers[j][1])
              .join("　"),
          btn("揀拍檔", "shoreCrew()"),
        )
      : "") +
    row(
      "已打 " +
        r.tideGame[z] +
        " 場　·　勝 " +
        r.tideWin[z] +
        " 場<br><small>每日首場再加 5 海珠，換領補給用。</small>",
      btn("排行榜", "shoreTable()"),
    ) +
    row("王都列傳　·　斷潮海王", btn("上岸", "cityDetails(10)"));
  modal(
    "shoal",
    "逐鹿洲",
    body,
    btn("海珠兌換", "shoreShop()") +
      btn("玩法", "shoreGuide()") +
      btn("上島", "startShoal()", true),
  );
}
function shoalTier(t) {
  if (t >= 0 && t <= 2) {
    p.r.tideTier = t;
    save();
    shoalPanel();
  }
}
function shoreCrew(k = 0) {
  let r = p.r;
  let s =
    "<p>可以借六位教頭落場，唔使先招募。每場挑戰揀兩位做隊友，練好配搭先去野外組隊。</p>" +
    atlasTabs(
      [
        "左翼 · " + officers[r.tideCrew[0]][0],
        "右翼 · " + officers[r.tideCrew[1]][0],
      ],
      k,
      "shoreCrew",
    ) +
    officers
      .map(([name, job], j) =>
        row(
          '<div class="goodRow">' +
            atlasSprite("guards0", j, "waresIcon") +
            "<div><b>" +
            name +
            " · " +
            job +
            "</b><br><small>" +
            cupHelp[j] +
            "</small></div></div>",
          btn(
            r.tideCrew.includes(j) ? "在陣" : "揀佢",
            "pickCrew(" + k + "," + j + ")",
            false,
            r.tideCrew.includes(j),
          ),
        ),
      )
      .join("");
  modal(
    "shoreCrew",
    "論劍拍檔",
    s,
    btn("回去", "shoalPanel(2)") + btn("論劍", "startShoal()", true),
  );
}
function pickCrew(k, j) {
  let r = p.r;
  if (r.tideCrew.includes(j) || !officers[j]) return;
  r.tideCrew[k] = j;
  save();
  shoreCrew(1 - k);
}
function shoreTable() {
  shoreWeek();
  let r = p.r,
    t = leagueDate();
  const list = shoreRanks(r.tideWeek, t.day, r.tideScore);
  let text =
    shoreIntro() +
    "<p>本機模擬榜，每星期一結算。上週參加過就自動派 14 至 65 海珠。" +
    (r.tideLast[0]
      ? "上週第 " + r.tideLast[0] + " 名，已收 " + r.tideLast[2] + " 海珠。"
      : "") +
    "</p>";
  text += row(
    "累計擊殺 " + num(r.tideKill) + "　助攻 " + num(r.tidePass),
    "奪點 " + num(r.tideHeld) + "　交寶 " + num(r.tidePoint),
  );
  text += "<h3>近十場</h3>";
  for (let i = 0; i < 60; i += 6) {
    const [n, k, rank, order, kills, value] = r.tideLog.slice(i, i + 6);
    if (!n || !shoalTypes[k]) break;
    text += row(
      n + "　" + shoalTypes[k][0] + " · " + cupTierNames[rank],
      "第 " + order + " 名 · " + kills + " 殺　隊分 " + value,
    );
  }
  text +=
    "<h3>逐鹿榜</h3>" +
    list
      .map((s, i) =>
        row(i + 1 + "　" + s.name + (s.own ? "　◆ 自己" : ""), s.n + " 分"),
      )
      .join("");
  modal(
    "shoreTable",
    "逐鹿週榜",
    text,
    btn("回去", "shoalPanel()") + btn("兌換", "shoreShop()", true),
  );
}
const pearlItems = [
  ["wayWrits", 2, 14, "鏢局保色令"],
  ["petSeal", 5, 10, "獸魂契"],
  ["runeInk", 3, 30, "玉筆金墨"],
  ["rainDrops", 3, 16, "甘霖"],
  ["fieldNotes", 10, 20, "兵書"],
  ["tigers", 6, 28, "虎符"],
  ["trailSoul", 6, 18, "育獸石"],
];
function shoreShop() {
  let r = p.r;
  modal(
    "shoreShop",
    "海珠兌換",
    shoreIntro() +
      pearlItems
        .map(([k, n, c, s], i) =>
          row(
            "<b>" +
              s +
              " ×" +
              n +
              "</b><br><small>已有 " +
              num(r[k]) +
              "</small>",
            btn(c + " 海珠", "spendPearl(" + i + ")", false, r.tideTokens < c),
          ),
        )
        .join(""),
    btn("排行榜", "shoreTable()") + btn("上島", "shoalPanel()", true),
  );
}
function spendPearl(i) {
  let r = p.r;
  if (!pearlItems[i]) return;
  let [k, n, c] = pearlItems[i];
  if (r.tideTokens < c) return;
  r.tideTokens -= c;
  r[k] += n;
  r.tideSwap++;
  save();
  shoreShop();
}
function shoreGuide(playing = false) {
  const a = shoalTypes[playing ? W.cup.mode : p.r.tideType];
  modal(
    "shoreHelp",
    a[0],
    "<h3>" +
      a[1] +
      "</h3><p>" +
      a[2] +
      "</p><p>1 " +
      cupHelp[p.r.job] +
      "<br>2 疾跑，3 替身邊隊友開盾，4 回復四成氣血。<br>點地面行、點對手追擊。方向鍵、WASD 都可以，空白鍵開關自動。撳 Q E R 可以即時改隊伍策略。</p><p>三邊基礎值跟職業。爭烽台同奪寶倒地後五秒再入場，時間到同分比擊殺，再同分就比傷害。離場唔加分亦唔扣分。</p>",
    playing
      ? btn("離開", "leaveShoal(true)") + btn("繼續", "closePanel()", true)
      : btn("返回", "shoalPanel()") + btn("出戰", "startShoal()", true),
  );
}
function leaveShoal(detail = false) {
  let a = W.cup;
  if (!a?.isle) return;
  const r = p.r,
    l = a.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) shoalPanel(a.mode);
}
function startShoal() {
  shoreWeek();
  if (game) return;
  const r = p.r,
    k = r.tideType;
  saveWorld();
  let last = W.cup?.last ||
    W.hall?.last ||
    W.citadel?.last || {
      zone: r.zone,
      x: r.x,
      y: r.y,
      afk: r.afk,
      hpRatio: r.hpRatio,
    };
  startCup();
  const a = W.cup;
  W.map = "shoals0";
  W.back = worldArt("shoals0");
  W.name = "逐鹿洲";
  const teams = k === 0 ? 3 : 2,
    count = [12, 8, 3][k];
  const maps =
    k === 0
      ? [
          [573, 681],
          [1670, 360],
          [1671, 965],
        ]
      : [
          [569, 686],
          [1735, 686],
        ];
  Object.assign(a, {
    isle: true,
    mode: k,
    tier: r.tideTier,
    score: Array(teams).fill(0),
    kills: Array(teams).fill(0),
    damage: Array(teams).fill(0),
    style: k === 0 ? 1 : 0,
    bases: maps.map(([x, y]) => ({ x, y })),
    last,
    auto: true,
    round: 1,
    clock: 0,
    personal: 0,
    assist: 0,
    hoard: 0,
    held: 0,
    roundWait: 0,
    control: [
      { x: 932, y: 664, n: "西烽" },
      { x: 1360, y: 446, n: "北烽" },
      { x: 1351, y: 899, n: "南烽" },
    ].map((p) => ({ ...p, owner: -1, claim: -1, value: 0 })),
    interval: 1,
    evolve: 8,
    steal: 5,
    randomSeed: Math.floor(Math.random() * 1e6),
    stones: [],
    pulse: 1,
    elapsed: 0,
    time: [114, 104, 42][k],
    target: [105, 21, 2][k],
    refresh: 4,
    msg: "",
    until: 0,
    closing: 0,
  });
  let sample = a.actors[1],
    units = [];
  for (let team = 0; team < teams; team++)
    for (let j = 0; j < count; j++) {
      let player = !team && !j,
        ally = !team && k === 2 && j > 0,
        anchor = a.bases[team];
      let u = player ? W.hero : { ...sample };
      const job = player
        ? r.job
        : ally
          ? r.tideCrew[j - 1]
          : (j + (team === 0 ? 2 : team * 2) + a.randomSeed) % 6;
      const hp = [1630, 1050, 1080, 1200, 1270, 1120][job],
        leader = j === 0;
      Object.assign(u, {
        team,
        member: j,
        hero: player,
        id: job,
        hp,
        max: hp,
        atk: [116, 87, 93, 125, 95, 70][job],
        speed: [148, 160, 153, 186, 160, 157][job],
        range: [100, 248, 226, 90, 177, 201][job],
        name: player
          ? p.name
          : ally
            ? officers[job][0]
            : cupHeroes[(a.randomSeed + team * 12 + j) % cupHeroes.length],
        face: team ? -1 : 1,
        x: anchor.x + ((j % 4) - 1.5) * 47,
        y: anchor.y + (Math.floor(j / 4) - 1) * 61,
        plan: team === 0 ? a.style : (team + 1) % 3,
        bag: 0,
        shotBy: -20,
        wounds: 0,
        dealt: 0,
        finished: 0,
        assist: 0,
        kos: 0,
        pins: 0,
        lockAt: 0,
        wait: 0,
        haste: 0,
        shield: 1.5,
        spell: rand(1.9, 4.3),
        cd: rand(0.4, 0.76),
        base: anchor,
        leader,
      });
      units.push(u);
    }
  a.actors = units;
  if (k === 1) spawnStones(11);
  if (k === 2) roundBegin(a);
  for (let i = 0; i < 3; i++)
    $("cupOrders").children[i].textContent =
      "QER"[i] + " " + shoalTypes[k][3][i];
  cupNote(
    shoalTypes[k][0] +
      " · " +
      (k === 0 ? "搶圈佔台" : k === 1 ? "運寶返營" : "首局開始"),
  );
  updateCup();
}
function roundBegin(a) {
  a.clock = 0;
  a.roundWait = 0;
  a.closing = 0;
  W.to = W.target = null;
  W.cool = [0, 0, 0, 0];
  W.effects = [];
  for (let f of a.actors) {
    f.x = f.base.x;
    f.y = 495 + 162 * f.member;
    f.hp = f.max;
    f.dead = 0;
    f.root = 0;
    f.slow = 0;
    f.haste = 0;
    f.shield = 1;
    f.cd = rand(0.3, 0.66);
    f.spell = rand(1.3, 2.2);
    f.shotBy = -20;
    f.rushAt = f.guardAt = 0;
  }
}
function spawnStones(n, x = 0, y = 0) {
  let a = W.cup;
  for (let j = 0; j < n; j++) {
    let xx = x ? x + rand(-55, 55) : rand(946, 1373),
      yy = y ? y + rand(-38, 38) : rand(396, 921);
    a.stones.push({
      x: clamp(xx, 504, 1775),
      y: clamp(yy, 359, 996),
      unlock: W.elapsed + (x ? 0.4 : 0),
      hot: !!x,
    });
  }
}
function shoalRecord(u, v, amt) {
  let a = W.cup;
  let h = Math.min(v.hp, amt);
  u.dealt += h;
  a.damage[u.team] += h;
  if (u === W.hero) v.shotBy = W.elapsed;
}
function shoalDown(src, target) {
  const a = W.cup;
  src.kos++;
  if (src !== W.hero && !src.team && W.elapsed - target.shotBy < 4.5)
    a.assist++;
  if (target.bag) {
    spawnStones(target.bag, target.x, target.y);
    if (target === W.hero || target.bag >= 3)
      cupNote(target.name + " 跌低 " + target.bag + " 粒寶石！");
    target.bag = 0;
  }
  if (a.mode === 2) target.dead = 90;
}
function shoalFoe(u) {
  const a = W.cup;
  if (u.hero && W.target && !W.target.dead) return W.target;
  let byHP = a.mode === 2 && (u.plan === 0 || (u.team && a.tier));
  if (a.mode === 2 && !u.team && a.style === 0 && W.target && !W.target.dead)
    return W.target;
  let best = null,
    d = 1e10;
  for (let q of a.actors) {
    if (q.team === u.team || q.dead) continue;
    let z = distance(u, q);
    if (byHP) z += (q.hp / q.max) * 205;
    if (a.mode === 1 && q.bag) z -= Math.min(176, q.bag * 58);
    if (z < d) {
      d = z;
      best = q;
    }
  }
  return best;
}
function shoalGoal(u, foe) {
  const a = W.cup,
    team = u.team,
    j = u.member,
    k = a.mode,
    order = team ? u.plan : a.style,
    hero = u.hero;
  const within = foe && distance(u, foe) < u.range;
  if (hero && W.target && !W.target.dead) return W.target;
  if (k === 0) {
    const index = j <= 4 || j === 9 ? order : (order + (j % 2 ? 1 : 2)) % 3;
    let p = a.control[index],
      spot = discPoint(((u.member % 6) * tau) / 6, 84, p);
    if (
      foe &&
      distance(u, p) < 176 &&
      distance(foe, p) < 138 &&
      distance(u, foe) > u.range
    )
      return foe;
    if (p.owner === team && p.value === 0 && j >= 8) {
      let next = a.control
        .filter((s) => s.owner !== team)
        .sort((x, y) => distance(u, x) - distance(u, y))[0];
      if (next) return next;
    }
    return spot;
  }
  if (k === 1) {
    if (
      u.bag >= 3 ||
      (u.bag >= 2 && (!foe || distance(u, foe) < 290 || j % 3 === 1)) ||
      (u.bag && (a.clock > 85 || distance(u, u.base) < 289))
    )
      return u.base;
    const bank = a.actors
      .filter((n) => !n.dead && n.team === team && n.bag >= 2)
      .sort((x, y) => y.bag - x.bag)[0];
    let side = j < 3 || j === 6;
    if (side && order === 2 && bank && bank !== u) {
      if (foe && distance(foe, bank) < 263 && distance(u, foe) > u.range)
        return foe;
      return {
        x: bank.x + (team ? -69 : 69),
        y: bank.y + 68 * (j % 2 ? 1 : -1),
      };
    }
    if (side && order === 1) {
      let rich = a.actors
        .filter((n) => !n.dead && n.team !== team && n.bag)
        .sort((x, y) => y.bag - x.bag)[0];
      if (rich) return rich;
    }
    let best = null,
      cost = 1e9;
    for (let m of a.stones) {
      let d = distance(u, m) + Math.abs(m.y - (450 + (j % 3) * 190)) * 0.31;
      if (d < cost) {
        cost = d;
        best = m;
      }
    }
    if (best && (cost < 383 || !u.bag)) return best;
    if (u.bag) return u.base;
    if (foe && distance(u, foe) < 327) return foe;
    return { x: 1152 + 132 * Math.sin(W.time + j), y: 651 + 201 * Math.cos(j) };
  }
  if (k === 2) {
    if (order === 2 && u.hp < u.max * 0.49 && foe && distance(foe, u) < 158) {
      const b = Math.atan2(u.y - foe.y, u.x - foe.x);
      return {
        x: clamp(u.x + 135 * Math.cos(b), 767, 1543),
        y: clamp(u.y + 135 * Math.sin(b), 427, 887),
      };
    }
    if (a.clock > 19 && distance(u, a.goal) > a.radius - 36) return a.goal;
    if (
      order === 1 &&
      foe &&
      distance(foe, u) > 321 &&
      Math.abs(u.x - 1152) > 247
    )
      return { x: 1152, y: 479 + 183 * j };
    return foe || a.goal;
  }
  return foe || a.goal;
}
function shorePlan(a) {
  for (let team = 1; team < a.score.length; team++) {
    let pick = Math.floor(Math.random() * 3);
    if (a.mode === 0 && a.tier) {
      let strength = a.control.map((p) => {
        let mine = 0,
          rivals = 0;
        for (let u of a.actors)
          if (!u.dead && distance(u, p) < 278) {
            if (u.team === team) mine++;
            else rivals++;
          }
        return (
          (p.owner === team ? -4 : 1) +
          mine * 0.37 -
          rivals * 0.79 +
          Math.random() * 3
        );
      });
      pick = strength.indexOf(Math.max(...strength));
    }
    if (a.mode === 1)
      pick = a.score[team] < a.score[0] ? 1 : a.tier > 0 ? 2 : 0;
    if (a.mode === 2) pick = a.tier === 2 ? 0 : pick;
    for (let u of a.actors) if (u.team === team) u.plan = pick;
  }
}
function shoalMove(dt) {
  const a = W.cup,
    h = W.hero;
  if (a.roundWait > 0) {
    a.roundWait -= dt;
    if (a.roundWait <= 0) roundBegin(a);
    return;
  }
  a.clock += dt;
  a.evolve -= dt;
  a.interval -= dt;
  a.refresh -= dt;
  if (a.evolve <= 0) {
    a.evolve = 9;
    shorePlan(a);
  }
  if (a.mode === 1 && a.refresh <= 0) {
    a.refresh = 3.4;
    spawnStones(Math.min(5, 15 - a.stones.length));
  }
  a.radius =
    a.mode === 2 ? Math.max(141, 656 - 22 * Math.max(0, a.clock - 17)) : 0;
  W.cool = W.cool.map((q) => Math.max(0, q - dt));
  for (let u of a.actors) {
    if (u.dead > 0) {
      if (a.mode !== 2) {
        u.dead = Math.max(0, u.dead - dt);
        if (!u.dead) {
          u.x = u.base.x + rand(-41, 41);
          u.y = u.base.y + rand(-57, 57);
          u.hp = u.max;
          u.shield = 2.2;
          u.root = u.slow = 0;
          u.shotBy = -20;
        }
      }
      continue;
    }
    for (let q of [
      "hit",
      "cd",
      "shield",
      "slow",
      "root",
      "haste",
      "swing",
      "spell",
    ])
      u[q] -= dt;
    u.walk = false;
    let foe = shoalFoe(u);
    if (a.mode === 2 && a.clock > 17 && distance(u, a.goal) > a.radius) {
      u.hp -= dt * u.max * 0.18;
      if (u.hp <= 0) {
        u.hp = 0;
        u.dead = 80;
        if (W.target === u) W.target = null;
        continue;
      }
    }
    if (!u.hero) {
      let npc = u.team !== 0;
      let brain = npc ? a.tier : 1;
      if (
        W.elapsed > u.rushAt &&
        brain &&
        (u.bag > 1 || distance(u, shoalGoal(u, foe)) > 366) &&
        u.member < (a.mode === 2 ? 3 : 3 + 2 * brain)
      ) {
        u.rushAt = W.elapsed + 10;
        u.haste = 1.8;
      }
      if (
        W.elapsed > u.guardAt &&
        u.hp < u.max * 0.46 &&
        brain &&
        u.member < (brain === 2 ? 6 : 1)
      ) {
        u.guardAt = W.elapsed + 15;
        u.shield = 2.18;
      }
      if (
        u.hp < u.max * 0.36 &&
        u.lockAt <= W.elapsed &&
        brain > 0 &&
        (u.leader || a.mode === 2)
      ) {
        u.hp += u.max * (brain === 2 ? 0.39 : 0.27);
        u.lockAt = W.elapsed + 17;
      }
    }
    cupWalk(u, foe, dt);
    if (a.mode === 1) {
      let j = a.stones.findIndex(
        (m) => m.unlock <= W.elapsed && distance(u, m) < 53,
      );
      if (j >= 0 && u.bag < 3) {
        let m = a.stones.splice(j, 1)[0];
        u.bag++;
        fxW("halo", m.x, m.y, { r: 55, c: "#ffe297" }, 0.24);
        if (u.hero) {
          a.picked++;
          cupNote("帶住 " + u.bag + " 粒寶石 · 返碧浪營交貨");
        }
      }
      if (u.bag && distance(u, u.base) <= 107) {
        a.score[u.team] += u.bag;
        u.finished += u.bag;
        if (u.hero) a.delivered += u.bag;
        if (u.bag === 3 || u.hero)
          cupNote(shoalCamps[u.team] + "　交回 " + u.bag + " 粒");
        u.bag = 0;
        fxW("halo", u.x, u.y, { r: 114, c: cupColor[u.team] }, 0.31);
      }
    }
    if (!foe || foe.dead) continue;
    if (u.cd <= 0 && distance(u, foe) <= u.range) {
      u.cd = u===W.hero&&striking()?.46:.855;
      u.swing = 0.17;
      u.face = foe.x > u.x ? 1 : -1;
      if (u.range > 130)
        fxW(
          "shot",
          u.x,
          u.y - 39,
          { tx: foe.x, ty: foe.y - 32, c: cupColor[u.team] },
          0.185,
        );
      else fxW("slash", u.x, u.y - 39, { f: u.face }, 0.18);
      if(u===W.hero)queueStrike({src:u,foe,manual:!W.cup.auto,resolve(){
        if(!foe.dead&&distance(u,foe)<=u.range)cupDamage(u,foe,u.atk);
      }});
      else cupDamage(u, foe, u.atk);
    }
    if (u.hero && a.auto) {
      cupCast(0);
      if (u.bag >= 2 || distance(u, shoalGoal(u, foe)) > 381) cupCast(1);
      if (u.hp <= u.max * 0.71 || u.bag > 1) cupCast(2);
      if (u.hp <= u.max * 0.57) cupCast(3);
    } else if (!u.hero && u.spell <= 0 && !foe.dead && cupPower(u, foe))
      u.spell = rand(4.8, 5.9) + (u.team ? [1.1, 0, -0.55][a.tier] : 0);
  }
  if (!a.mode) {
    for (let p of a.control) {
      let counts = [0, 0, 0];
      for (let u of a.actors)
        if (!u.dead && distance(p, u) < 155) counts[u.team]++;
      let max = Math.max(...counts),
        lead = counts.indexOf(max),
        net = max - counts.slice().sort((x, y) => y - x)[1];
      if (net && lead !== p.owner) {
        if (p.claim !== lead) {
          p.claim = lead;
          p.value = 0;
        }
        p.value += dt * (0.28 + 0.068 * Math.min(4, net));
        if (p.value >= 1) {
          p.owner = lead;
          p.value = 0;
          for (let u of a.actors)
            if (!u.dead && u.team === lead && distance(p, u) < 155) u.pins++;
          if (!lead && !h.dead && distance(p, h) < 155) a.held++;
          cupNote(shoalCamps[lead] + " 奪得" + p.n);
        }
      } else p.value = Math.max(0, p.value - 0.29 * dt);
      if (a.interval <= 0 && p.owner !== -1) a.score[p.owner]++;
    }
    if (a.interval <= 0) a.interval = 1;
  }
  if (a.mode === 2) {
    let hp = [0, 0];
    for (let u of a.actors)
      if (!u.dead) hp[u.team] += 1 + (0.24 * u.hp) / u.max;
    if (!hp[0] || !hp[1] || a.clock >= a.time) {
      let victor =
        hp[0] === hp[1] ? +(a.damage[1] > a.damage[0]) : +(hp[1] > hp[0]);
      a.score[victor]++;
      if (a.score[victor] >= 2) return finishShore();
      a.roundWait = 1.9;
      a.round++;
      cupNote(shoalCamps[victor] + " 先取一局　·　準備下局");
      return;
    }
  } else if (a.clock >= a.time || Math.max(...a.score) >= a.target)
    return finishShore();
}

function finishShore() {
  const a = W.cup,
    r = p.r;
  if (!a?.isle || a.complete) return;
  a.complete = true;
  W.clear = true;
  keys.clear();
  const k = a.mode,
    mode = shoalTypes[k],
    index = k * 3 + a.tier;
  let spots = a.score
    .map((n, j) => j)
    .sort(
      (x, y) =>
        a.score[y] - a.score[x] ||
        a.kills[y] - a.kills[x] ||
        a.damage[y] - a.damage[x],
    );
  let rank = 1 + spots.indexOf(0),
    first = r.tideFirst !== r.day,
    win = rank === 1;
  const medal = a.personal + a.assist + 2 * a.delivered + a.held;
  const stones = (win ? 10 : rank === 2 ? 6 : 4) + 2 * a.tier + (first ? 5 : 0),
    points = (win ? 19 : rank === 2 ? 11 : 6) + a.tier * 4 + Math.min(medal, 9);
  r.tideFirst = r.day;
  r.tideMatch++;
  r.tideGame[index]++;
  r.tideScore += points;
  r.tideTokens += stones;
  r.tideKill += a.personal;
  r.tidePass += a.assist;
  r.tidePoint += a.delivered;
  r.tideHeld += a.held;
  r.tidePicked += a.picked;
  if (win) {
    r.tideWin[index]++;
    r.tideRun++;
    r.tidePeak = Math.max(r.tidePeak, r.tideRun);
  } else r.tideRun = 0;
  r.tideLog = [
    r.tideMatch,
    k,
    a.tier,
    rank,
    a.personal,
    a.score[0],
    ...r.tideLog.slice(0, 54),
  ];
  const common = win ? 4 : 2,
    amount = Math.floor(need() * ((win ? 2.5 : 1.25) + a.tier * 0.45));
  experience(amount);
  r.warCash += common;
  r.fieldNotes += 1 + a.tier;
  p.gold += 10 + 5 * a.tier;
  record("shoal");
  if (win) record("shoalWin");
  let body =
    shoreIntro() +
    row(
      "海珠 +" + stones + (first ? "　含首場 5 粒" : ""),
      "週榜 +" + points + " 分　·　軍餉 +" + common,
    ) +
    row(
      "經驗 +" + num(paceXP(amount)) + "　·　元寶 +" + (10 + 5 * a.tier),
      "兵書 +" + (1 + a.tier),
    ) +
    row(
      "個人　" + a.personal + " 殺　" + a.assist + " 助攻",
      k === 0
        ? "奪點 " + a.held
        : k === 1
          ? "交寶 " + a.delivered
          : "累計傷害 " + num(W.hero.dealt),
    ) +
    "<h3>" +
    mode[0] +
    " · " +
    Math.floor(W.elapsed) +
    " 秒</h3>" +
    spots
      .map((j, n) =>
        row(
          "<b>第 " +
            (n + 1) +
            " 名　" +
            shoalCamps[j] +
            "</b>　" +
            a.score[j] +
            [" 分", " 粒", " 勝"][k],
          "擊殺 " + a.kills[j] + "　傷害 " + num(a.damage[j]),
        ),
      )
      .join("");
  let best = a.actors
    .slice()
    .sort(
      (u, v) =>
        v.dealt +
        v.finished * 680 +
        v.pins * 1250 -
        u.dealt -
        u.finished * 680 -
        u.pins * 1250,
    );
  body +=
    "<h3>本場功臣</h3>" +
    best
      .slice(0, 5)
      .map((u) =>
        row(
          shoalCamps[u.team] + " · " + u.name,
          "擊殺 " +
            u.kos +
            (k === 1
              ? " · 交寶 " + u.finished
              : k === 0
                ? " · 奪點 " + u.pins
                : "") +
            "　傷害 " +
            num(u.dealt),
        ),
      )
      .join("");
  save();
  tone(410, win ? 1066 : 270, 0.41);
  modal(
    "shoreEnd",
    win ? "逐鹿第一" : "逐鹿第 " + rank + " 名",
    body,
    btn("回程", "leaveShoal(true)") +
      btn("換寶", "leaveShoal();shoreShop()") +
      btn("再戰", "startShoal()", true),
    false,
  );
}
function paintShore(a) {
  if (a.mode === 0)
    for (let [j, p] of a.control.entries()) {
      const col = cupColor[p.owner] || "#ffe4ab";
      oval(p.x, p.y, 155, 155, col + "42", col, 4);
      oval(p.x, p.y, 142, 142, null, col, 1);
      tile("prop0", j === 0 ? 4 : 1, p.x, p.y - 4, 110, j === 2);
      if (p.value) meter(p.x, p.y - 119, p.value, 155, cupColor[p.claim]);
      textW(
        p.n + (p.owner >= 0 ? " · " + shoalCamps[p.owner] : ""),
        p.x,
        p.y + 122,
        23,
        col,
      );
      if (a.style === j) textW("◆", p.x, p.y - 138, 27, "#fff270");
    }
  if (a.mode === 1) {
    for (let m of a.stones) {
      oval(m.x, m.y, 24, 11, m.hot ? "#ffb554a0" : "#ffed876c", "#ffeeb3");
      tile("emblems", 8, m.x, m.y + 2 - Math.sin(W.time * 3 + m.x) * 4, 48);
    }
    let hero = W.hero;
    if (hero.bag) hallArrow(hero.base);
  }
  if (a.mode === 2 && a.clock > 17) {
    const q = a.goal;
    c.save();
    c.beginPath();
    c.rect(-250, -110, 3300, 1900);
    c.arc(q.x, q.y, a.radius, 0, tau);
    c.fillStyle = "#d847424e";
    c.fill("evenodd");
    oval(q.x, q.y, a.radius, a.radius, null, "#ffe651", 4);
    c.restore();
  }
}
function updateShore(a) {
  let h = W.hero,
    k = a.mode,
    v = shoalTypes[k],
    time = Math.max(0, Math.ceil(a.time - a.clock));
  W.dirty = false;
  setWorld(
    "cupBoard",
    a.score
      .map(
        (n, j) =>
          '<span style="color:' +
          cupColor[j] +
          '">' +
          shoalCamps[j] +
          " <b>" +
          n +
          "</b></span>",
      )
      .join(""),
  );
  setWorld(
    "cupTime",
    time +
      " 秒　·　" +
      (k === 2
        ? "第 " + a.round + " 局"
        : k === 0
          ? "先到 105 分"
          : "先交 21 粒"),
  );
  setWorld(
    "cupHP",
    p.name +
      "　" +
      Math.max(0, Math.ceil(h.hp)) +
      " / " +
      h.max +
      "<br>擊殺 " +
      a.personal +
      "　助攻 " +
      a.assist,
  );
  let status =
    k === 0
      ? "跟令 · " + v[3][a.style] + "　入圈企穩"
      : k === 1
        ? h.bag
          ? "帶住 " + h.bag + " 粒寶石　·　送返左營"
          : "執寶石返左邊綠營"
        : a.clock > 17
          ? "毒圈收窄，向中間走"
          : "先擊倒對面三個人";
  setWorld(
    "cupStatus",
    W.elapsed < a.until
      ? a.msg
      : h.dead
        ? k === 2
          ? "等候下一局"
          : "重整倒數 " + Math.ceil(h.dead)
        : status,
  );
  setWorld("cupAuto", a.auto ? "自動中" : "手動中");
  $("cupAuto").classList.toggle("chosen", a.auto);
  for (let i = 0; i < 3; i++)
    $("cupOrders").children[i].classList.toggle("chosen", a.style === i);
  for (let i = 0; i < 4; i++)
    setWorld("cwait" + i, W.cool[i] > 0 ? "" + Math.ceil(W.cool[i]) : "");
}
