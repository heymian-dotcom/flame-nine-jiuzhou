"use strict";
// The twelve palaces store their keys, chosen paths and room rewards independently.
// One run may be paused in each palace. All gains are committed on room completion.
const palaces = [
  [
    "子鼠",
    "紫竹深堂",
    45,
    "紫衣盜聖",
    "夜行鼠",
    "百寶金環",
    "錢袋走失",
    "攞返藍袋，避開紅色陷阱。",
    "竹林入面啲山賊將賑糧銀藏起，鼠王話要同你賭手快。",
  ],
  [
    "丑牛",
    "金堤水殿",
    220,
    "金角河伯",
    "金蹄水牛",
    "鎮浪金角",
    "鐵牛衝閘",
    "等牛王衝埋嚟之前行開，撞爛後面道石閘。",
    "河堤仲爭三道閘未閂，要借河伯咁大嘅力先推得郁。",
  ],
  [
    "寅虎",
    "百巧坊",
    270,
    "百巧虎尊",
    "鐵甲幼虎",
    "霸山機芯",
    "飛輪鎖",
    "避開轉動嘅鋸輪，企喺綠色控制盤上面。",
    "工匠失蹤，工坊卻日夜開動。搵出係邊個扭緊發條。",
  ],
  [
    "卯兔",
    "月珊瑚宮",
    380,
    "明珠仙姬",
    "珊瑚玉兔",
    "海心月魄",
    "蚌中月",
    "睇實最光嗰粒珠，跟住佢移動，落定先攞。",
    "月影沉落海底，三粒珍珠之中有一粒留住真正嘅月光。",
  ],
  [
    "辰龍",
    "焚鐘大殿",
    480,
    "焚鐘赤龍",
    "赤鐘蛟",
    "炎龍古印",
    "鐘樓夜火",
    "見到金圈縮到綠邊撳 R 敲鐘。",
    "古鐘每響一聲就有一座驛站着火。試吓逆住鐘聲反敲。",
  ],
  [
    "巳蛇",
    "魂燈戲院",
    600,
    "青面傀后",
    "牽線蛇",
    "噬魂蛇玉",
    "纏魂線",
    "跑出木偶包圍圈，走到斷線刀旁邊。",
    "台上唱嘅係你自己嘅故事。將命運條線剪斷，先可以改寫落幕。",
  ],
  [
    "午馬",
    "流雲碧野",
    720,
    "踏天神駒",
    "風角駒",
    "驚雲飛鬃",
    "追風蹄印",
    "沿住飛馬留低嘅蹄印按次序踩過去。",
    "雲路鬆散，萬一飛馬跑出視線，成條山路都會消失。",
  ],
  [
    "未羊",
    "碎玉鏡窟",
    840,
    "黑晶羊巫",
    "晶角山羊",
    "七彩鏡角",
    "折光",
    "行入發亮嘅水晶背後，借鏡將射線反彈。",
    "礦脈切開山洞，石壁映住三日之後嘅景象。要救人就要改變光路。",
  ],
  [
    "申猴",
    "血月桃林",
    960,
    "銀鬃猿王",
    "碎玉猿",
    "緋月猿心",
    "真假猴王",
    "三個分身現形前，記低金身喺邊個圈。",
    "桃樹流出紅色樹汁。猿王為守住最後一棵真樹，變出成林幻影。",
  ],
  [
    "酉雞",
    "九霄風雷臺",
    1080,
    "雷冠天將",
    "閃羽雞",
    "霹靂鳴冠",
    "風雷鼓",
    "跟提示撳 Q 左鼓、E 右鼓，最後按 R 合擊。",
    "雷聲傳錯軍令，兩邊兵馬都喺度等進軍鼓。幫佢哋打返休兵號。",
  ],
  [
    "戌狗",
    "長夜獵宮",
    1200,
    "雙首霜獒",
    "逐雪犬",
    "守夜冰牙",
    "白夜追獵",
    "避開獵犬足跡，跑過雪地護送獵戶返營。",
    "失蹤嘅獵戶話整晚有怪物跟住佢哋。帶佢哋返到燈光下面。",
  ],
  [
    "亥豬",
    "太初酒海",
    1320,
    "天宴豕皇",
    "金牙豕衛",
    "混沌福尊",
    "倒轉乾坤",
    "酒盞由大至細逐隻踩，紫盞會將次序倒轉。",
    "十二道行宮共用一張酒席。打翻最後一杯，睇清邊個邀你赴宴。",
  ],
].map(([sign, name, lv, boss, mob, treasure, cast, hint, story], i) => ({
  sign,
  name,
  lv,
  boss,
  mob,
  treasure,
  cast,
  hint,
  story,
  i,
  j: i % 6,
  art: "palace" + Math.floor(i / 2),
  page: Math.floor(i / 6),
}));
const palaceRooms = [
  ["清剿伏兵", "四隊守衛輪流突襲，擊退佢哋。"],
  ["護送藥車", "行近藥車會幫佢維修。擊退攔路嘅三隊伏兵，護送去東口。"],
  ["八方點燈", "企喺圈內點著四盞宮燈，敵人會干擾。"],
  ["禁軍雙璧", "兩名護法會互相復活，擊敗第一個後十二秒內要打低第二個。"],
  ["追截信差", "追截四個攞住軍令嘅信差，至少捉到三個。"],
  ["鎮守神龕", "守護中央神龕三十六秒。護盾可以同時幫神龕補血。"],
  ["破除結界", "擊碎三塊結界碑，再擊倒守關隊長。"],
  ["金庫探路", "行入綠圈運走三份寶藏，每次帶返中央金庫。"],
  ["行宮之主", "擊敗宮主，三次考驗中依照提示破招。"],
];
const hallBlessings = [
  ["劍心", "攻擊 +24%"],
  ["生生", "氣血 +25%"],
  ["行雲", "移速 +12%"],
  ["星流", "技能冷卻減 13%"],
  ["春雨", "每秒回復 1.6% 氣血"],
  ["機巧", "考驗延長 15%"],
  ["天佑", "緊急護盾快兩秒"],
  ["廣納", "破宮多 3 粒護符砂"],
];
const hallOmens = [
  ["月滿", "有同伴隨行，角色額外加 10% 攻擊。"],
  ["霧隱", "敵人移動快 20%，每室額外一份秘笈。"],
  ["日蝕", "受傷多 10%，過關多兩粒護符砂。"],
  ["春分", "每過一室額外收到兩株藥草。"],
  ["風起", "角色同宮衛移速加 12%。"],
  ["寒潮", "每十秒有寒霜落地，走出紅圈。"],
  ["星辰", "每關有星墜追擊宮衛。"],
];
const charms = [
  ["金錢鏢", "對最弱敵人連發三鏢。"],
  ["牛王甲", "獲得護盾，保護鏢車。"],
  ["猛虎下山", "對附近敵人造成傷害，擊暈普通目標。"],
  ["月宮靈泉", "回復氣血，減少治療冷卻。"],
  ["龍息", "近身範圍爆發，打傷最多十二人。"],
  ["青蛇毒", "集中打擊首領，對首領傷害加倍。"],
  ["八駿", "刷新首兩招冷卻，追加一輪快攻。"],
  ["雙鏡", "取得護盾，下一輪技能加速。"],
  ["潑猴", "對血量低過四成嘅目標打三倍，最多三人。"],
  ["雷鳴", "叫落六道天雷，目標少會集中。"],
  ["護主", "全軍治療，回復自身氣血同鏢車耐久。"],
  ["福氣", "治療同縮短三招冷卻。"],
];
const hallGrade = ["未有", "古銅", "紫玉", "鎏金", "赤霄", "天極"],
  sealTint = ["#c29b7c", "#f4cc95", "#d7a5ff", "#ffbf47", "#ff7045", "#8efaf4"];
const trines = [
  ["水局", 0, 4, 8],
  ["金局", 1, 5, 9],
  ["火局", 2, 6, 10],
  ["木局", 3, 7, 11],
];
function palaceDefaults() {
  return {
    palaceSeed: Array(12).fill(0),
    palacePaths: Array(48).fill(0),
    palacePart: Array(12).fill(0),
    palaceTime: Array(12).fill(0),
    palaceTier: Array(12).fill(0),
    palaceRun: Array(36).fill(0),
    palaceGrade: Array(12).fill(0),
    palaceBest: Array(36).fill(0),
    palaceStreak: Array(12).fill(0),
    charmWorn: [0, 0, 0],
    charmPlus: Array(12).fill(0),
    charmDust: 0,
    charmBook: Array(12).fill(0),
    palaceWitness: Array(12).fill(0),
    palaceLoop: 0,
    palaceCur: 0,
    palaceGold: 0,
  };
}
function readPalaces(r) {
  const sizes = {
    palaceGrade: 5,
    palaceTier: 2,
    palacePart: 4,
    palacePaths: 2,
    palaceStreak: 3,
    charmPlus: 12,
  };
  for (let k in sizes)
    r[k] = r[k]
      .slice(0, k === "palacePaths" ? 48 : 12)
      .map((n) => Math.min(n, sizes[k]));
  r.palaceCur = Math.min(r.palaceCur, 11);
  const saw = new Set();
  r.charmWorn = r.charmWorn.slice(0, 3).map((t) => {
    if (!t || !r.palaceGrade[t - 1] || saw.has(t)) return 0;
    saw.add(t);
    return t;
  });
  for (let i = 0; i < 12; i++) {
    if (!r.palaceSeed[i]) {
      r.palacePart[i] = 0;
      r.palaceTime[i] = 0;
      r.palacePaths.fill(0, i * 4, i * 4 + 4);
    }
    for (let j = 0; j < r.palacePart[i]; j++)
      if (!r.palacePaths[i * 4 + j]) r.palacePaths[i * 4 + j] = 1;
  }
}
function zodiacRank(i) {
  return p.r.palaceRun.slice(i * 3, i * 3 + 3).reduce((n, q) => n + q, 0);
}
function trineId() {
  const w = p.r.charmWorn;
  if (!w[0] || !w[1] || !w[2]) return -1;
  return trines.findIndex((row) =>
    row.slice(1).every((j) => w.includes(j + 1)),
  );
}
function charmAmp() {
  let r = p.r,
    b = 0;
  for (let t of r.charmWorn)
    if (t) b += 0.012 * r.palaceGrade[t - 1] + 0.005 * r.charmPlus[t - 1];
  return 1 + b + (trineId() >= 0 ? 0.12 : 0);
}
function hallSprite(i, k = "zlord", cls = "farSprite") {
  return atlasSprite(k + Math.floor(i / 6), i % 6, cls);
}
function hallScene(i, k = "zlord") {
  const t = palaces[i];
  return (
    '<div class="farBattle" style="' +
    atlasScene(t) +
    '"><div class="farBackdrop"></div>' +
    hallSprite(i, k) +
    '<div class="farTitle"><small>' +
    t.sign +
    " · Lv." +
    num(t.lv) +
    "</small><b>" +
    t.boss +
    "</b><span>" +
    t.cast +
    "</span></div></div>"
  );
}
function latestPalace() {
  return Math.max(
    0,
    palaces.findLastIndex((a) => p.lv >= a.lv),
  );
}
function activePalace() {
  const r = p.r;
  return r.palaceSeed[r.palaceCur]
    ? r.palaceCur
    : r.palaceSeed.findIndex((n, j) => n && p.lv >= palaces[j].lv);
}
function palaceLink() {
  const r = p.r,
    a = activePalace(),
    i = a >= 0 ? a : latestPalace(),
    h = palaces[i];
  return row(
    "<b>十二行宮 · " +
      h.name +
      "</b><br><small>" +
      (a >= 0
        ? "第 " + (r.palacePart[i] + 1) + " 室 · 可續關"
        : p.lv >= h.lv
          ? h.boss + "　·　" + h.treasure
          : "Lv.45 起 · 分岔地宮、生肖護符") +
      "</small>",
    btn(a >= 0 ? "續關" : "行宮", "palacePanel()", true),
  );
}
function palacePanel(
  tab = Math.floor((activePalace() >= 0 ? activePalace() : latestPalace()) / 6),
) {
  const r = p.r;
  if (tab !== palacePanel.tab) menu = "tab";
  palacePanel.tab = tab;
  let body =
    atlasTabs(["子至巳", "午至亥"], tab, "palacePanel") +
    "<p>每座行宮有五室。前四室每次揀一條路，通關後保留沿路祝福，最後一室搵宮主。十二座可以分開留低進度。</p>" +
    '<div class="atlasCards">' +
    palaces
      .slice(tab * 6, tab * 6 + 6)
      .map((t) => {
        const i = t.i,
          n = zodiacRank(i),
          z = r.palaceSeed[i],
          ok = p.lv >= t.lv;
        return (
          '<button class="farCard ' +
          (z || (ok && latestPalace() === i) ? "preferred" : "") +
          '" style="' +
          atlasScene(t) +
          '" onclick="palaceDetail(' +
          i +
          ')"><div class="farBackdrop"></div>' +
          hallSprite(i) +
          '<div class="farStamp">' +
          (ok
            ? z
              ? "第 " + (1 + r.palacePart[i]) + " 室"
              : n
                ? "勝 " + n + " 次"
                : "可挑戰"
            : "未解鎖") +
          "</div>" +
          '<div class="farTitle"><small>Lv.' +
          num(t.lv) +
          "</small><b>" +
          t.name +
          "</b><span>" +
          t.boss +
          "</span></div>" +
          '<div class="farDrop">' +
          hallSprite(i, "charm", "icon") +
          t.treasure +
          " ›</div></button>"
        );
      })
      .join("") +
    "</div>" +
    row("集齊三合生肖會有額外攻血。", btn("護符", "charmsPanel()"));
  modal(
    "palaces",
    "十二行宮",
    body,
    btn("其他副本", "worldPanel('dungeons')") +
      btn("四域", "atlasPanel()") +
      btn("護符匣", "charmsPanel()", true),
  );
}
function palaceDaily(seed) {
  return seed % hallOmens.length;
}
function palaceDeck(seed, key) {
  const a = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let n = a.length - 1; n > 0; n--) {
    let j = Math.floor(seaRandom(seed, key + n) * (n + 1));
    [a[n], a[j]] = [a[j], a[n]];
  }
  return a;
}
function palaceRoute(i, step, path) {
  const s = p.r.palaceSeed[i],
    j = step * 2 + path - 1;
  return {
    mode: step === 4 ? 8 : palaceDeck(s, 15)[j],
    perk: step === 4 ? null : palaceDeck(s, 203)[j],
  };
}
function hallEffects(i) {
  const r = p.r,
    v = Array(8).fill(0);
  for (let n = 0; n < r.palacePart[i]; n++) {
    const a = palaceRoute(i, n, r.palacePaths[i * 4 + n]);
    v[a.perk]++;
  }
  return v;
}
function hallBook(i) {
  const r = p.r,
    mode = palaceDaily(r.palaceSeed[i]),
    q = r.palacePart[i];
  let story = '<div class="hallTrack">';
  for (let j = 0; j < 5; j++) {
    const done = j < q,
      s = done ? palaceRoute(i, j, r.palacePaths[i * 4 + j]) : null;
    story +=
      '<span class="' +
      (done ? "done" : j === q ? "now" : "") +
      '">' +
      (j === 4
        ? "宮主"
        : done
          ? hallBlessings[s.perk][0]
          : "第 " + (j + 1) + " 室") +
      "</span>";
  }
  story +=
    "</div><p>本輪 · " +
    hallOmens[mode][0] +
    "　" +
    hallOmens[mode][1] +
    "</p>";
  if (q) {
    story +=
      '<div class="smallLine">' +
      hallEffects(i)
        .map((active, j) =>
          active
            ? '<span class="perktag">' + hallBlessings[j][0] + "</span>"
            : "",
        )
        .join("") +
      "</div>";
  }
  return story;
}
function palaceDetail(i, t = p.r.palaceTier[i]) {
  const r = p.r,
    h = palaces[i],
    q = r.palacePart[i],
    held = r.palaceSeed[i],
    ok = p.lv >= h.lv;
  if (!h) return;
  if (held) t = r.palaceTier[i];
  let body =
    hallScene(i) +
    (held ? hallBook(i) : "<p>" + h.story + "</p>") +
    (held
      ? ""
      : '<div class="smallLine">' +
        ranks
          .map((s, j) => btn(s, "palaceDetail(" + i + "," + j + ")", t === j))
          .join("") +
        "</div>") +
    row(
      "<b>" +
        h.sign +
        " · " +
        h.treasure +
        "</b><br><small>" +
        (zodiacRank(i)
          ? "已通關 " +
            zodiacRank(i) +
            " 次，護符 " +
            hallGrade[r.palaceGrade[i]]
          : "首勝必得鎏金或以上護符") +
        "<br>" +
        (r.palaceBest[3 * i + t]
          ? "最快 " + (r.palaceBest[3 * i + t] / 10).toFixed(1) + " 秒"
          : "") +
        "</small>",
      btn("護符", "charmDetail(" + i + ")"),
    ) +
    "<p>" +
    (held ? ranks[t] + "難度 · " : "") +
    [
      "自動會幫你解謎、破招。",
      "攻擊可自動，機關要自己應付。",
      "破招失敗兩次會撤退。保底赤霄以上。",
    ][t] +
    "</p>";
  let footer = btn("行宮", "palacePanel(" + h.page + ")");
  if (!held)
    footer += btn(
      ok ? "開啟行宮" : "Lv." + num(h.lv),
      "openPalace(" + i + "," + t + ")",
      true,
      !ok,
    );
  else {
    if (q < 4)
      body += [1, 2]
        .map((n) => {
          const z = palaceRoute(i, q, n);
          return row(
            "<b>" +
              palaceRooms[z.mode][0] +
              "</b>　·　" +
              hallBlessings[z.perk][0] +
              "<br><small>" +
              hallBlessings[z.perk][1] +
              "<br>" +
              palaceRooms[z.mode][1] +
              "</small>",
            btn(
              n === 1 ? "左路" : "右路",
              "enterHall(" + i + "," + n + ")",
              n === 1,
              !ok,
            ),
          );
        })
        .join("");
    else {
      body += "<h3>" + h.cast + "</h3><p>" + h.hint + "</p>";
      footer += btn("戰宮主", "enterHall(" + i + ",1)", true, !ok);
    }
    footer += btn("重開", "resetPalace(" + i + ")");
  }
  modal(
    "hallDetail",
    h.name + " · " + (held ? "第 " + (q + 1) + " 室" : h.sign),
    body,
    footer,
  );
}
function openPalace(i, t) {
  const r = p.r,
    h = palaces[i];
  if (!h || r.palaceSeed[i] || p.lv < h.lv || t > 2 || t < 0) return;
  r.palaceCur = i;
  r.palaceSeed[i] = 1 + Math.floor(Math.random() * 221577);
  r.palaceTier[i] = t;
  r.palaceTime[i] = 0;
  r.palacePaths.fill(0, i * 4, i * 4 + 4);
  r.palacePart[i] = 0;
  save();
  palaceDetail(i);
}
async function resetPalace(i) {
  if (
    !await ask80(
      "要清除呢一座行宮今次嘅進度，重新揀難度同路線？已領取嘅戰利品會保留。",
    )
  )
    return;
  closePalace(i);
  save();
  palaceDetail(i);
}
function closePalace(i) {
  const r = p.r;
  r.palaceSeed[i] = 0;
  r.palaceTime[i] = 0;
  r.palacePart[i] = 0;
  r.palacePaths.fill(0, i * 4, i * 4 + 4);
}
