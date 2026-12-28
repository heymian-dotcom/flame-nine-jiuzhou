"use strict";
// Wuxia duels are against named local rivals. Normal zones stay safe unless
// the player explicitly challenges a visiting character.
const duelists = [
  ["聞舟", 0, 0, 1, 1],
  ["白玉川", 1, 1, 2, 0],
  ["嵐山客", 2, 2, 2, 1],
  ["柳七娘", 3, 3, 3, 0],
  ["葉聽風", 4, 4, 1, 0],
  ["雪無塵", 5, 5, 3, 1],
  ["鐵面龍", 0, 6, 3, 0],
  ["秋弦", 1, 7, 2, 1],
  ["玉京子", 2, 8, 1, 0],
  ["長夜刀", 3, 9, 1, 1],
  ["雲中花", 4, 0, 2, 0],
  ["寒山僧", 5, 1, 3, 1],
].map(([name, job, nation, clan, outlaw], i) => ({
  name,
  job,
  nation,
  clan,
  outlaw,
  i,
}));
const duelSkills = [
  ["獅吼", "藍", "起盾蓄力，最後一秒撳 E 格擋。"],
  ["箭陣", "金", "弓弦發光時用 Q 移位，避開落箭。"],
  ["雷池", "金", "地上有鎖定雷圈，行出圈或用 Q。"],
  ["孤影", "藍", "背刺會追住你，計準時間撳 E。"],
  ["喚魂", "紫", "撳 R 打斷召喚，否則對方會有護盾。"],
  ["回天", "紫", "撳 R 破招，阻止對方回血。"],
];
const duelRules = [
  ["和平", "安全練功，可以上擂台切磋。"],
  ["善惡", "緝拿通緝犯同紅名江湖客。"],
  ["國家", "只對敵國出手，本國、盟國受保護。"],
  ["幫會", "只可挑戰其他幫會嘅成員。"],
  ["復仇", "追擊曾經擊敗你嘅宿敵。"],
  ["自由", "可向任何對手出手。打白名要承擔罪惡值。"],
];
function feudDefaults() {
  return {
    pkRule: 0,
    duelRank: 0,
    duelTrophy: 0,
    duelRecord: Array(12).fill(0),
    foeWins: Array(12).fill(0),
    nemesis: Array(12).fill(0),
    outlawCost: 0,
    kindness: 0,
    criminalAt: 0,
    justiceBoard: 0,
    streetDuel: true,
    duelWager: 0,
    duelChain: 0,
    pkRewards: 0,
    medalTier: 0,
    repentCount: 0,
  };
}
function readFeuds(r) {
  r.pkRule = Math.min(5, r.pkRule);
  r.duelRank = Math.min(2, r.duelRank);
  r.outlawCost = Math.min(3600, r.outlawCost);
  r.medalTier = Math.min(12, r.medalTier);
  r.criminalAt = Math.min(r.criminalAt, Math.floor(r.minutes * 60));
}
function criminalTime() {
  const r = p.r;
  return Math.max(0, Math.ceil(r.outlawCost - (r.minutes * 60 - r.criminalAt)));
}
function criminalMark() {
  let n = criminalTime();
  return n >= 360
    ? "惡名"
    : n > 0
      ? "紅名"
      : p.r.kindness >= 60
        ? "俠名"
        : "白名";
}
function criminalColour() {
  return criminalTime()
    ? "#ff685a"
    : p.r.kindness >= 60
      ? "#71fded"
      : "#fff2a5";
}
function addCrime(delta) {
  const r = p.r;
  r.outlawCost = clamp(criminalTime() + delta, 0, 3600);
  r.criminalAt = Math.floor(r.minutes * 60);
}
function duelBounty() {
  const r = p.r,
    pool = duelists.filter((v) => v.outlaw);
  return Array.from(
    { length: 3 },
    (_, j) => pool[(r.day + r.justiceBoard + j) % pool.length].i,
  );
}
function canAttack(i) {
  const r = p.r,
    t = duelists[i];
  if (!t || p.lv < 20) return false;
  return [
    false,
    !!t.outlaw,
    r.origin !== t.nation && r.allyCountry !== t.nation + 1,
    r.clan && t.clan !== r.clan,
    !!r.nemesis[i],
    true,
  ][r.pkRule];
}
function illegalAttack(i) {
  const r = p.r,
    t = duelists[i];
  return (
    !t.outlaw &&
    !r.nemesis[i] &&
    !(
      r.pkRule === 2 &&
      t.nation !== r.origin &&
      r.allyCountry !== t.nation + 1
    ) &&
    !(r.pkRule === 3 && r.clan && r.clan !== t.clan)
  );
}
function duelIntro() {
  const r = p.r;
  return (
    '<div class="bannerField" style="--bg:' +
    artURL("duel0") +
    '"><b style="color:' +
    criminalColour() +
    '">' +
    p.name +
    " · " +
    criminalMark() +
    "</b><span>段位 " +
    r.medalTier +
    "　·　武勳 " +
    num(r.duelTrophy) +
    "　·　俠義 " +
    num(r.kindness) +
    "</span></div>"
  );
}
function duelLine(t, mode = 0) {
  const r = p.r,
    i = t.i;
  return (
    '<div class="friendLine">' +
    atlasSprite("bandits0", t.job, "schoolArt") +
    '<div><b style="color:' +
    (t.outlaw ? "#ff9576" : "#fff2d1") +
    '">' +
    t.name +
    " · " +
    jobs[t.job][0] +
    "</b><br><small>" +
    country(t.nation) +
    "　" +
    alliances[t.clan - 1][0] +
    "</small><br><small>" +
    r.duelRecord[i] +
    " 勝 " +
    r.foeWins[i] +
    " 敗　" +
    (r.nemesis[i]
      ? "宿敵"
      : duelBounty().includes(i)
        ? "通緝中"
        : t.outlaw
          ? "紅名"
          : "白名") +
    "</small></div>" +
    "<div>" +
    (mode === 3
      ? ""
      : btn(
          mode === 1 ? "追捕" : mode === 2 ? "復仇" : "查看",
          "rivalPanel(" + i + ")",
          mode > 0,
        )) +
    "</div></div>"
  );
}
function duelPanel(tab = 0) {
  const r = p.r;
  if (tab !== duelPanel.tab && menu === "duelPanel") menu = "tab";
  duelPanel.tab = tab;
  let body =
    duelIntro() +
    atlasTabs(["江湖", "通緝榜", "仇人", "攻擊模式"], tab, "duelPanel");
  if (!tab) {
    body +=
      row(
        "<b>" +
          duelRules[r.pkRule][0] +
          "模式</b>　·　" +
          duelRules[r.pkRule][1],
        btn("切換", "duelPanel(3)"),
      ) +
      "<p>對手由電腦操控。切磋唔會紅名。二十級後可以到野外搵江湖客，或者喺呢度指定尋仇。</p>" +
      duelists.map((t) => duelLine(t)).join("");
  } else if (tab === 1) {
    body +=
      "<p>選善惡模式追捕江湖客，額外獲 4 軍餉、5 俠義同 35,000 銅錢，每緝拿一人會更新通緝名單。</p>" +
      row(
        "當前 · " + duelRules[r.pkRule][0],
        btn(
          "切換善惡",
          "p.r.pkRule=1;save();duelPanel(1)",
          r.pkRule !== 1,
          r.pkRule === 1,
        ),
      ) +
      duelBounty()
        .map((i) => duelLine(duelists[i], 1))
        .join("");
  } else if (tab === 2) {
    body +=
      "<p>正式交鋒輸咗會記住對手，打贏佢可以加快消除惡名。唔想再打可以和解。</p>" +
      row(
        "當前 · " + duelRules[r.pkRule][0],
        btn(
          "切換復仇",
          "p.r.pkRule=4;save();duelPanel(2)",
          r.pkRule !== 4,
          r.pkRule === 4,
        ),
      ) +
      (duelists
        .filter((t) => r.nemesis[t.i])
        .map((t) => duelLine(t, 2))
        .join("") || "<center>目前未有宿敵。</center>");
  } else {
    body +=
      "<p>野外只有點選江湖客，再落戰帖，先會開戰。普通練功、掛機、村莊同副本都安全。國戰一律唔計罪惡。</p>" +
      duelRules
        .map(([t, n], i) =>
          row(
            "<b>" + t + "</b><br><small>" + n + "</small>",
            btn(
              r.pkRule === i ? "使用中" : "切換",
              "p.r.pkRule=" + i + ";save();duelPanel()",
              i === r.pkRule,
              i === r.pkRule,
            ),
          ),
        )
        .join("") +
      row(
        "喺獵場顯示江湖客",
        btn(r.streetDuel ? "已顯示" : "已隱藏", "toggleVisitors()"),
      );
  }
  modal(
    "duelPanel",
    "江湖恩怨",
    body,
    btn("洗罪", "lawPanel()") +
      btn("比武擂台", "enterEvent('arena')") +
      btn("段位勳章", "duelMedal()", true),
  );
}
function rivalPanel(i) {
  const t = duelists[i],
    r = p.r,
    s = duelSkills[t.job],
    wanted = duelBounty().includes(i);
  let body =
    duelLine(t, 3) +
    row(s[0] + " · " + s[1] + "色警示", "<small>" + s[2] + "</small>") +
    '<div class="smallLine">' +
    ["初試", "宗師", "絕頂"]
      .map((n, j) =>
        btn(
          n,
          "p.r.duelRank=" + j + ";save();rivalPanel(" + i + ")",
          r.duelRank === j,
        ),
      )
      .join("") +
    "</div>" +
    "<p>切磋可以帶副將，贏咗有經驗同少量武勳。正式交鋒係單挑，唔用金瘡藥，同伴唔會幫手，會記錄勝負。<br>" +
    (wanted ? "通緝目標 · 正式打贏佢有額外賞金。" : "") +
    "</p>" +
    row(
      duelRules[r.pkRule][0] +
        "模式　·　" +
        (p.lv < 20
          ? "Lv.20 開放"
          : canAttack(i)
            ? illegalAttack(i)
              ? "擊敗白名加 240 秒罪惡"
              : "可以交鋒"
            : "受保護"),
      btn("切換", "duelPanel(3)"),
    );
  if (r.nemesis[i])
    body += row(
      "和解後唔再當宿敵，保留戰績。",
      btn("和解", "p.r.nemesis[" + i + "]=0;save();duelPanel(2)"),
    );
  modal(
    "rival",
    t.name + " · 戰帖",
    body,
    btn("江湖", "duelPanel()") +
      btn("切磋", "challenge(" + i + ",true)") +
      btn("交鋒", "challenge(" + i + ",false)", true, !canAttack(i)),
  );
}
function lawPanel() {
  const r = p.r,
    wait = criminalTime();
  modal(
    "law",
    "俠義與罪惡",
    duelIntro() +
      "<p>自由模式擊敗白名江湖客，罪惡時間增加四分鐘。紅名狀態下正式交鋒落敗要繳付最多 8,000 銅錢，唔會跌裝。罪惡時間按實際遊玩時間減少。</p>" +
      row(
        "罪惡時間 " + Math.ceil(wait / 60) + " 分鐘　·　俠義 " + r.kindness,
        btn("洗罪", "pardon()", true, r.kindness < 5 || !wait),
      ) +
      "<p>五點俠義抵消一分鐘。追捕通緝犯、護送家族鏢隊同徒弟出師都可以賺俠義。</p>",
    btn("江湖", "duelPanel()") +
      btn("通緝榜", "duelPanel(1)") +
      btn("收徒", "mentorPanel()"),
  );
}
function pardon() {
  const r = p.r;
  if (r.kindness < 5 || !criminalTime()) return;
  r.kindness -= 5;
  addCrime(-60);
  r.repentCount++;
  save();
  lawPanel();
}
function duelMedal() {
  const r = p.r,
    l = r.medalTier,
    n = 30 * (l + 1);
  modal(
    "medals",
    "段位勳章",
    duelIntro() +
      "<p>勳章每階令你造成嘅傷害提高 0.6%，喺野外、戰場、副本都生效。每階額外令正式交鋒傷害加 1%。</p>" +
      row(
        "第 " +
          l +
          " 階　·　目前 +" +
          (l * 0.6).toFixed(1) +
          "%<br><small>下階武勳 " +
          n +
          "</small>",
        btn(
          l === 12 ? "已圓滿" : "升階",
          "promoteMedal()",
          true,
          l >= 12 || r.duelTrophy < n,
        ),
      ) +
      row(
        "今日正式交鋒連勝 " + r.duelChain,
        "追捕成功 " + (r.counts.bountyPK || 0),
      ),
    btn("江湖", "duelPanel()") + btn("通緝榜", "duelPanel(1)", true),
  );
}
function promoteMedal() {
  const r = p.r,
    v = 30 * (r.medalTier + 1);
  if (r.medalTier >= 12 || r.duelTrophy < v) return;
  r.duelTrophy -= v;
  r.medalTier++;
  save();
  duelMedal();
}
function toggleVisitors() {
  p.r.streetDuel = !p.r.streetDuel;
  save();
  setupVisitors();
  duelPanel(3);
}
function setupVisitors() {
  W.passers = [];
  if (!p.r.streetDuel || W.type !== "wild" || p.lv < 20) return;
  for (let k = 0; k < 2; k++) {
    let i = (p.r.zone * 5 + p.r.day + k * 3 + Math.floor(p.r.minutes / 6)) % 12;
    W.passers.push({
      i,
      x: k ? 1700 : 645,
      y: k ? 768 : 570,
      face: 1,
      x0: k ? 1690 : 637,
      y0: k ? 778 : 579,
    });
  }
}
function walkVisitors(dt) {
  if (!W.passers?.length || W.training) return;
  for (const t of W.passers)
    walkW(
      t,
      {
        x: t.x0 + 151 * Math.cos(0.3 * W.time + t.i),
        y: t.y0 + 107 * Math.sin(0.27 * W.time + t.i),
      },
      65,
      dt,
    );
}
function showVisitors() {
  if (!W.passers?.length || W.training) return;
  for (const t of W.passers) {
    const d = duelists[t.i],
      x = t.x,
      y = t.y;
    oval(x, y, 38, 11, "#180e0755");
    tile("bandits0", d.job, x, y, 87, t.face > 0);
    textW("江湖 · " + d.name, x, y - 93, 17, d.outlaw ? "#ff7957" : "#98f2ff");
  }
}
function meetVisitor(to) {
  if (!W.passers?.length || W.training) return false;
  const v = W.passers.find((t) => distance(to, { x: t.x, y: t.y - 42 }) < 48);
  if (v) {
    rivalPanel(v.i);
    return true;
  }
  return false;
}
async function challenge(i, practice) {
  const r = p.r,
    t = duelists[i];
  if (!t || (!practice && !canAttack(i))) return;
  if (
    !practice &&
    illegalAttack(i) &&
    !await ask80("呢位係白名。打贏會紅名四分鐘，仲要落戰帖？")
  )
    return;
  if (W.type === "town" || W.type === "wild") saveWorld();
  const last = W.pvp?.last || {
    zone: r.zone,
    x: r.x,
    y: r.y,
    hpRatio: r.hpRatio,
    afk: r.afk,
  };
  const tier = r.duelRank;
  newMap(
    "rival",
    (practice ? "練習 · 敵人隨能力調整" : "交鋒") + " · " + t.name,
    "duel0",
    20+i*20,
    970,
    701,
  );
  W.stats=worldStats();
  const a=practice?W.stats:region80(W.lv);
  const b = spawn(1384, 668, t.job, true, true);
  b.name = t.name + " · " + jobs[t.job][0];
  b.challenger = true;
  b.rival = true;
  b.max = b.hp = Math.round(
    a.atk * [59, 96, 133][tier] * (practice ? 0.85 : 1),
  );
  b.atk = a.hp * [0.058, 0.083, 0.101][tier] * (practice ? 0.77 : 1);
  b.cd = 1.12;
  const v = (W.pvp = {
    i,
    tier,
    b,
    practice,
    last,
    skill: t.job,
    cast: null,
    next: 3,
    cd: [0, 0, 0],
    guard: 0,
    ward: 0,
    counter: 0,
    failed: 0,
    chain: 0,
    stop: 0,
    block: 0,
    jump: 0,
    turn: 0,
    ready: 0,
    fury: 0,
    closed: false,
  });
  W.enemy = W.target = b;
  r.afk = true;
  W.hero.hp = a.hp;
  W.hero.lastHit = W.time;
  worldArt("bandits0");
  $("counter").hidden = false;
  announce((practice ? "好友切磋" : "江湖交鋒") + " · " + t.name);
  updateWorldUI(true);
}
function duelHit(m, d) {
  const v = W.pvp;
  if (!v || v.closed) return 0;
  if (!v.practice) d *= 1 + p.r.medalTier * 0.01;
  if (v.ward > 0) d *= 0.26;
  if (v.stop > 0) d *= 1.45;
  return Math.min(Math.round(d), Math.ceil(m.max * 0.061));
}
function duelMode() {
  const v = W.pvp;
  if (!v) return "";
  return (
    (v.practice ? "切磋" : "單挑") +
    " · " +
    Math.max(0, Math.ceil(90 - W.elapsed)) +
    " 秒"
  );
}
function duelOptions() {
  const v = W.pvp;
  if (!v) return;
  modal(
    "duelTactic",
    "點樣接招",
    "<p>見金圈用 Q 閃身、見藍光最後一秒用 E 格擋、見紫光按 R 封招。成功接招可以令對手短暫破防。初試難度嘅自動模式會幫你接招，其他難度要自己出手。<br>每場上限九十秒。正式交鋒無戰友同藥丸支援。</p>",
    btn("收手", "leaveDuel()") + btn("繼續", "closePanel()", true),
  );
}
function duelHud() {
  const v = W.pvp;
  if (!v || v.closed) return;
  const move = v.cast,
    a = move ? duelSkills[move.id] : null,
    tip = move
      ? a[0] + " · " + a[2]
      : "成功化解 " +
        v.counter +
        " 次 · " +
        Math.max(0, Math.ceil(90 - W.elapsed)) +
        " 秒";
  $("counter").classList.toggle("castNow", !!move);
  setWorld(
    "counter",
    "<strong>" +
      tip +
      '</strong><div class="chargeTrack"><i style="width:' +
      (move ? (move.t / move.total) * 100 : 100) +
      '%"></i></div><div class="counterChoices">' +
      ["Q 閃身", "E 格擋", "R 封招"]
        .map(
          (n, j) =>
            '<button onclick="duelAction(' +
            j +
            ')" class="' +
            (move?.kind === j ? "answer" : "") +
            '" ' +
            (v.cd[j] > 0 ? "disabled" : "") +
            ">" +
            (v.cd[j] > 0 ? Math.ceil(v.cd[j]) + " 秒" : n) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
}
function duelAction(j) {
  const v = W.pvp;
  if (!v || v.closed || menu || v.cd[j] > 0) return;
  let a = v.cast,
    h = W.hero,
    b = v.b;
  v.cd[j] = [3.1, 3.2, 3.4][j];
  if (j === 0) {
    const dest = a || b;
    let ang =
      Math.atan2(h.y - dest.y, h.x - dest.x) +
      (distance(h, dest) < 18 ? Math.PI * 0.76 : 0);
    const opt = [ang, ang + Math.PI / 2, ang - Math.PI / 2, ang + Math.PI].map(
      (x) => ({
        x: clamp(h.x + 215 * Math.cos(x), 528, 1790),
        y: clamp(h.y + 215 * Math.sin(x), 369, 963),
      }),
    );
    let q = opt.find((x) => distance(x, dest) > 185) || opt[0];
    fxW("halo", h.x, h.y, { r: 142, c: "#ffda94" });
    h.x = q.x;
    h.y = q.y;
    W.manual = 0.86;
    W.to = null;
    v.jump = 0.89;
  }
  if (j === 1) {
    v.guard = 1.07;
    fxW("halo", h.x, h.y, { r: 129, c: "#95dcff" });
    pop(h, "護身", "#91f1ff");
  }
  if (j === 2 && a?.kind === 2) {
    fxW("shot", h.x, h.y - 51, { tx: b.x, ty: b.y - 52, c: "#d5a7ff" }, 0.26);
    duelBreak(v);
  }
}
function duelBreak(v) {
  v.counter++;
  v.stop = 1.83;
  v.ward = 0;
  v.cast = null;
  v.next = 3.27;
  pop(v.b, "破防", "#ffcc72", 25);
  tone(725, 1260, 0.23);
}
function duelRival(b, dt) {
  const v = W.pvp,
    h = W.hero,
    j = b.id;
  if (!b.alive || !v || v.closed) return;
  b.hit = Math.max(0, b.hit - dt);
  b.swing -= dt;
  b.cd -= dt;
  b.face = h.x > b.x ? 1 : -1;
  h.lastHit = W.time;
  v.ward -= dt;
  v.stop -= dt;
  v.guard -= dt;
  v.jump -= dt;
  v.cd = v.cd.map((t) => Math.max(0, t - dt));
  if (v.stop > 0) return;
  if (v.cast) {
    const a = v.cast;
    a.t -= dt;
    if (v.tier === 0 && p.r.afk && a.t < 0.57 && a.t > 0 && v.cd[a.kind] === 0)
      duelAction(a.kind);
    if (a.t > 0 || !v.cast) return;
    if (
      (a.kind === 0 && (distance(a, h) > 158 || v.jump > 0)) ||
      (a.kind === 1 && v.guard > 0)
    )
      return duelBreak(v);
    if (a.id === 5) {
      b.hp = Math.min(b.max, b.hp + 0.16 * b.max);
      pop(b, "回天", "#97ffbf");
    }
    if (a.id === 4) {
      v.ward = 3.3;
      pop(b, "靈盾", "#e2b3ff");
    }
    if (a.id === 3) {
      b.x = clamp(h.x - 64 * h.face, 280, 2025);
      b.y = h.y + 11;
    }
    if (a.id !== 5) hurt(b.atk * (a.id === 4 ? 1.77 : 4.42));
    fxW("halo", a.x, a.y, { r: 177, c: "#ff7233" });
    v.failed++;
    v.next = 3.35;
    v.cast = null;
    return;
  }
  if ((v.next -= dt) <= 0) {
    const id = v.turn % 2 === 0 ? j : (j + 1 + v.turn) % 6;
    v.turn++;
    const kind = [1, 0, 0, 1, 2, 2][id],
      total = [2.38, 1.89, 1.58][v.tier];
    v.cast = { kind, id, t: total, total, x: h.x, y: h.y };
    pop(b, duelSkills[id][0], ["#ffe065", "#65d6ff", "#f591ff"][kind], 26);
    return;
  }
  const d = distance(b, h),
    range = [99, 316, 245, 92, 222, 227][j];
  if (d > range) walkW(b, h, 195 + v.tier * 25, dt);
  else if (b.cd < 0) {
    b.swing = 0.23;
    b.cd = 1.05 - 0.094 * v.tier;
    if (range > 150)
      fxW("shot", b.x, b.y - 47, { tx: h.x, ty: h.y - 49, c: "#ff928e" }, 0.23);
    else fxW("halo", h.x, h.y, { r: 89, c: "#ff8744" }, 0.25);
    hurt(
      b.atk *
        (v.guard > 0 ? 0.14 : 1) *
        (1 + Math.max(0, W.elapsed - 40) * 0.018),
    );
  } else if ((j === 1 || j === 3) && d < range * 0.5) {
    const dst = {
      x: clamp(b.x + Math.sign(b.x - h.x) * 82, 580, 1698),
      y: clamp(b.y + Math.cos(W.time * 2) * 53, 410, 931),
    };
    walkW(b, dst, 108, dt);
  }
}
function drawDuel() {
  const v = W.pvp;
  if (!v) return;
  const h = W.hero,
    b = v.b,
    a = v.cast;
  if (v.stop > 0) oval(b.x, b.y, 95, 59, "#ffe96535", "#ffeb6b", 3);
  if (v.guard > 0) oval(h.x, h.y - 55, 76, 81, "#4ed8f740", "#78efff", 4);
  if (v.ward > 0) oval(b.x, b.y - 66, 99, 91, "#b451fd33", "#b789ff", 4);
  if (!a) return;
  const col = ["#ffdf70", "#6cd6ff", "#e083ff"][a.kind],
    o = a.kind === 0 ? a : a.kind === 1 ? h : b;
  oval(o.x, o.y, 158, 142, col + "3b", col, 4);
  oval(o.x, o.y, (158 * a.t) / a.total, (142 * a.t) / a.total, null, col, 5);
  textW(
    ["Q 閃身", "E 格擋", "R 封招"][a.kind] + "　" + a.t.toFixed(1),
    o.x,
    o.y + 84,
    25,
    col,
  );
}
function challengeEnd(win) {
  const v = W.pvp;
  if (!v || v.closed) return;
  const r = p.r,
    i = v.i,
    t = duelists[i],
    wanted = duelBounty().includes(i) && !v.practice;
  v.closed = true;
  W.clear = true;
  $("counter").hidden = true;
  keys.clear();
  let info =
    duelLine(t, 3) +
    row(
      "接招 " + v.counter + " 次 · 失誤 " + v.failed + " 次",
      W.elapsed.toFixed(1) + " 秒",
    );
  if (win) {
    const points = (v.practice ? 2 : 7 + v.tier * 6) + (wanted ? 3 : 0);
    r.duelTrophy += points;
    const coins =
      (v.practice ? 1500 : 9500 + v.tier * 3500) + (wanted ? 35000 : 0);
    p.cash += coins;
    const exp = Math.floor(need() * (v.practice ? 0.16 : 0.61 + 0.3 * v.tier));
    experience(exp);
    info += row(
      "武勳 +" + points + "　經驗 +" + num(paceXP(exp)),
      "銅錢 +" + num(coins),
    );
    if (!v.practice) {
      if (illegalAttack(i)) {
        addCrime(240);
        info += "<p>擊敗白名江湖客。罪惡時間增加四分鐘。</p>";
      } else if (wanted) {
        r.kindness += 5;
        r.justiceBoard++;
        r.warCash += 4;
        record("bountyPK");
        info += row("通緝賞金已計入收入", "軍餉 +4　·　俠義 +5");
      }
      if (r.nemesis[i]) {
        addCrime(-120);
        info += "<p>宿敵已伏，扣除最多兩分鐘罪惡時間。</p>";
      }
      r.nemesis[i] = 0;
      r.duelRecord[i]++;
      r.duelChain++;
      r.pkRewards++;
      record("rivalWin");
      if (r.duelChain % 3 === 0) {
        let a =
          p.lv >= 360
            ? farReward(farIndex(), v.tier === 2, 2)
            : drop(p.lv >= 180 ? 5 : 4);
        addLoot(a);
        info += item(a, "", "三連勝獎勵");
        if (r.autoEquip) wearBest();
      }
    }
  } else if (!v.practice) {
    r.nemesis[i]++;
    r.foeWins[i]++;
    r.duelChain = 0;
    info += "<p>" + t.name + " 已加入仇人名單。</p>";
    if (criminalTime() > 0) {
      const penalty = Math.min(8000, p.cash);
      p.cash -= penalty;
      info += row("紅名罰金", num(penalty) + " 銅錢");
    }
  }
  save();
  modal(
    win ? "wonRival" : "lostRival",
    win ? "旗開得勝" : W.elapsed >= 90 ? "時限已到" : "敗走江湖",
    info,
    btn("回前地", "leaveDuel()") +
      btn("江湖", "leaveDuel(true)") +
      btn(
        "再戰",
        "challenge(" + i + "," + v.practice + ")",
        true,
        !v.practice && !canAttack(i),
      ),
    false,
  );
}
function leaveDuel(open = false) {
  const v = W.pvp;
  if (!v) return;
  let l = v.last;
  Object.assign(p.r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  p.r.afk = !!(l.afk && p.r.zone);
  saveWorld();
  if (open) duelPanel();
}
