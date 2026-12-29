"use strict";
// A single level scale for world travel, encounters, forging and imported items.
// Original level numbers are used only to convert an earlier save once.
const summitLevel = 2400;
const oldScale = [
  [1, 1],
  [210, 210],
  [300, 220],
  [500, 240],
  [800, 260],
  [1200, 280],
  [1600, 310],
  [2100, 340],
  [2300, 360],
  [7000, 580],
  [12000, 700],
  [24000, 820],
  [25300, 860],
  [40000, 1030],
  [50000, 1120],
  [100000, 1300],
  [188000, 1480],
  [314000, 1780],
  [588000, 2160],
  [1000000, 2400],
];
function scaledLevel(lv) {
  if (!Number.isFinite(lv) || lv < 1) return 1;
  for (let i = 1; i < oldScale.length; i++) {
    let [a, x] = oldScale[i - 1],
      [b, y] = oldScale[i];
    if (lv <= b) return x + Math.floor(((lv - a) * (y - x)) / (b - a));
  }
  return summitLevel;
}
function pacingDefaults() {
  return {
    campaignScale: 5,
    quickCampaign: false,
    returnUntil80: 0,
    growthNotice80: false,
    formerLevel: 0,
    meritRounds: 0,
    heavenWins: Array(12).fill(0),
    heavenStars: Array(12).fill(0),
    heavenTime: Array(12).fill(0),
    heavenLoot: Array(12).fill(0),
    heavenActive: 0,
    heavenTrack: 0,
    heavenExtra: Array(12).fill(0),
    pathMarks: Array(12).fill(0),
  };
}
function readPacing(r) {
  r.campaignScale = 5;
  for (let k of [
    "heavenWins",
    "heavenStars",
    "heavenTime",
    "heavenLoot",
    "heavenExtra",
    "pathMarks",
  ])
    r[k] = r[k].slice(0, 12);
  r.heavenStars = r.heavenStars.map((n) => n & 7);
  r.heavenLoot = r.heavenLoot.map((n) => n & 7);

  if (!r.heavenLoot[r.heavenActive - 1]) r.heavenActive = 0;
  if (!r.heavenWins[r.heavenTrack - 1] || r.heavenLoot[r.heavenTrack - 1] === 7)
    r.heavenTrack = 0;
}
function recastCharacter(input, automatic = false) {
  if (!input?.lv || (!input.r && input.lv === 1)) return input;
  if (input.r?.campaignScale === 5) {
    if (input.lv > summitLevel) {
      input.lv = summitLevel;
      input.xp = Math.min(input.xp, 279 + 95 * summitLevel);
    }
    return input;
  }
  if (automatic && input.r) {
    try {
      const oldKey = key + "-original";
      if (!localStorage.getItem(oldKey))
        localStorage.setItem(oldKey, JSON.stringify(input));
    } catch {}
  }
  const a = JSON.parse(JSON.stringify(input)),
    r = a.r || {},
    old = a.lv;
  a.lv = scaledLevel(old);
  a.xp = Math.min(
    279 + 95 * a.lv,
    Math.floor(((a.xp || 0) * (280 + 95 * a.lv)) / (280 + 95 * old)),
  );
  r.formerLevel = old;
  r.campaignScale = 5;
  for (const list of [a.gear, a.bag, r.depot])
    if (Array.isArray(list))
      for (const item of list) if (item?.l) item.l = scaledLevel(item.l);
  for (const [k, start, step] of [
    ["consign", 3, 9],
    ["buyList", 3, 8],
    ["latest", 1, 5],
    ["mirrorReserve", 1, 4],
  ]) {
    const list = r[k];
    if (!Array.isArray(list)) continue;
    for (let i = start; i < list.length; i += step)
      if (list[i]) list[i] = scaledLevel(list[i]);
  }
  for (let k of ["expLv", "marketLevel"]) if (r[k]) r[k] = scaledLevel(r[k]);
  if (r.run?.lv) r.run.lv = scaledLevel(r.run.lv);
  for (let k of ["talent", "mirrorTalent"]) {
    const t = r[k];
    if (!Array.isArray(t) || t.length !== 4) continue;
    const cap = a.lv + 25 * (r.rebirth || 0),
      total = t.reduce((s, n) => s + n, 0);
    if (total > cap) {
      let left = cap;
      r[k] = t.map((n) => {
        const v = Math.floor((n * cap) / total);
        left -= v;
        return v;
      });
      r[k][t[0] >= t[1] ? 0 : 1] += left;
    }
  }
  a.r = r;
  return a;
}
function restorePreSeason() {
  try {
    const body = localStorage.getItem(key + "-original");
    if (!body) return toast("未有舊制備份");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([body], { type: "application/json" }),
    );
    a.download = "烽火九州-改版前.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch {
    toast("瀏覽器未能讀取舊制備份");
  }
}
function priorSaveLink() {
  try {
    return localStorage.getItem(key + "-original")
      ? btn("下載原檔", "restorePreSeason()")
      : "";
  } catch {
    return "";
  }
}
function returnMinutes80() {
  return clamp(Math.ceil((p.r.returnUntil80 - Date.now()) / 60000), 0, 120);
}
function paceDouble80() {
  return p.r.quickCampaign && returnMinutes80() > 0;
}
function paceToggle() {
  if (!returnMinutes80()) return toast("隔咗一整日冇玩，返嚟先有雙倍");
  p.r.quickCampaign = !p.r.quickCampaign;
  save();
  if (menu === "training") trainingPanel();
  else if (menu === "settings") panel("settings");
  else if (menu === "season") seasonPanel(seasonPanel.page);
  else courtRoutes();
}
function paceChoice() {
  const left = returnMinutes80();
  return row(
    "<b>升級速度　" + (paceDouble80() ? "回歸 ×2" : "標準") +
      "</b><br><small>" + (left ? "回歸雙倍仲有 " + left + " 分鐘，關頁照計時" :
      "隔咗一整日冇玩，回歸兩個鐘內可以開雙倍經驗") + "</small>",
    btn(paceDouble80() ? "轉標準" : "開雙倍", "paceToggle()", false, !left),
  );
}
function paceXP(amount) {
  return Math.round(amount * (paceDouble80() ? 2 : 1));
}
function huntXP(amount) {
  return paceXP(amount * (p.lv < 200 ? 3.3 : 2.05));
}
function seasonInfo() {
  const r = p.r;
  return (
    paceChoice() +
    row(
      (r.formerLevel ? "舊制 Lv." + num(r.formerLevel) + " → " : "") +
        "現時 Lv." +
        p.lv +
        " / " +
        summitLevel,
      !game && !$("realm").hidden && ["wild", "town"].includes(W.type)
        ? btn("升級路線", "seasonPanel()")
        : "",
    ) +
    (r.formerLevel
      ? row(
          "按新進度換算人物、裝備等級同天賦。已得物品、通關戰績同貨幣保留。",
          priorSaveLink(),
        )
      : "")
  );
}
// At the cap the experience bar pays out enduring, usable crafting supplies.
function tallyXP(n) {
  const was = p.lv,
    r = p.r;
  p.xp += Math.max(0, Math.round(n));
  while (!gateDue80() && p.lv < summitLevel && p.xp >= need()) {
    p.xp -= need();
    p.lv++;
  }
  if(gateDue80()){
    r.pool80+=p.xp;p.xp=0;
    if(was<p.lv)note("先親手打贏天關 · 多出嘅經驗已存入歷練池");
  }else if (p.lv >= summitLevel && p.xp >= need()) {
    const ticks = Math.floor(p.xp / need()),
      bonus =
        Math.floor((r.meritRounds + ticks) / 10) -
        Math.floor(r.meritRounds / 10);
    r.meritRounds += ticks;
    p.xp %= need();
    r.orderMoney += 2 * ticks;
    r.orderLifetime += 2 * ticks;
    if (bonus) {
      r.universalSteel += bonus;
      r.warCash += bonus * 10;
      note("滿級歷練 · 萬用鋼 +" + bonus + "　軍餉 +" + bonus * 10, "#ffdb98");
    }
  }
  if (p.lv > was) {
    if(p.lv>=180 && !r.bPhoenix){
      r.bPhoenix=true;
      note("里程碑 · 赤焰鳳皇同獄火烏騅已送到神裝殿","#ffcc76");
      toast("赤焰鳳皇到手！去裝備 → 神裝殿試身");
    }
    applySpread();
    notifyNewMaps(was);
    if (Math.floor(p.lv / 200) > Math.floor(was / 200)) {
      let q = heavenCourts[Math.floor(p.lv / 200) - 1];
      note("新天關 · " + q.name + "　" + q.set + "套裝", "#ffdf68");
    }
  }
}
const stampKinds = [
  ["野外首領", ["boss"], "worldPanel('boss')"],
  ["副本、行宮、地宮", ["dungeon", "palace", "lab"], "worldPanel('dungeons')"],
  [
    "出兵、國戰、會戰",
    ["war", "defence", "siege", "guildwar", "province"],
    "standardHub()",
  ],
  ["押鏢、跑商", ["cart", "trade", "familyCart"], "camp(1)"],
  [
    "試煉、爬塔、遠征",
    ["tower", "march", "sanctum", "omen", "arena"],
    "marchPanel()",
  ],
  ["御劍、守關、龍舟", ["sky", "watch", "boat"], "skyMap()"],
  ["刺探、搬磚、奪旗", ["spy", "brick", "fort"], "worldPanel('border')"],
  ["日常消遣", ["exam", "farmOrder", "tame", "shoal", "fish"], "examDesk()"],
];
function stampIndex() {
  return Math.min(11, Math.floor(p.lv / 200));
}
function stamps(mask) {
  let n = 0;
  while (mask) {
    n += mask & 1;
    mask >>>= 1;
  }
  return n;
}
function seasonCredit(k) {
  const r = p.r;
  if (k === "kill" || k === "battle" || k === "elite") return;
  const cat = stampKinds.findIndex((h) => h[1].includes(k));
  if (cat >= 0 && p.lv < summitLevel) {
    const stage = stampIndex(),
      bit = 1 << cat,
      mask = r.pathMarks[stage];
    if (!(mask & bit) && stamps(mask) < 4) {
      r.pathMarks[stage] |= bit;
      const lv = stage ? 6 : 3;
      grantLevels(lv);
      note(
        "旅程賞 · " +
          stampKinds[cat][0] +
          "　+" +
          lv +
          " 級（" +
          (stamps(mask) + 1) +
          "/4）",
        "#90ffdb",
      );
    }
  }
  courtCredit(k);
}

// Small reminders for new regions between the twelve main milestones.
// Only enumerate level data on a level-up, never render menus during combat.
function notifyNewMaps(before) {
  const hit = (q) => q.lv > before && q.lv <= p.lv;
  for (let [list, kind] of [
    [underworld, "地宮"],
    [outlands, "開疆"],
    [wilds, "山海"],
    [cityBook, "王都"],
    [starCharts, "星海"],
    [horizons, "四域"],
    [palaces, "行宮"],
    [watchStages, "守關"],
  ]) {
    let q = list.findLast(hit);
    if (!q) continue;
    if (kind === "地宮" && !labOpen(q.i))
      note("地宮 · " + q.name + " 已到級，先過上一宮", "#ffdc94");
    else note("新" + kind + " · " + q.name + "　" + q.boss, "#ffe587");
    break;
  }
}
