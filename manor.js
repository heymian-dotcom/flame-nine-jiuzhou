"use strict";
// Crops and eggs mature in real time. Active play or an expedition may also advance them.
// The faster clock wins so normal play never counts each second twice.
const plantBook = [
  ["金穗米", 4, 240, 0, "收成可以換寵糧，亦係開家族宴嘅主料。"],
  ["赤心參", 9, 620, 0, "拎去藥鋪換草藥，或者煮參湯加快練功。"],
  ["千年桃", 15, 1100, 3, "送畀鄰居換獸魂契，繁育異獸亦會用到。"],
  ["紫雲蓮", 28, 2250, 6, "釀成蓮酒，用喺家族王同國戰前。"],
  ["金龍瓜", 45, 4800, 12, "為家族神卵增加靈氣，亦可換戰車木料。"],
  ["星露果", 90, 9500, 20, "煮成星露宴，換靈砂，或者培育高品異獸。"],
];
const plotNames = [
  "西北畦",
  "北畦",
  "東北畦",
  "西畦",
  "中畦",
  "東畦",
  "西南畦",
  "南畦",
  "東南畦",
];
const skyDiary = [
  ["和風", "所有作物多一成時間進度。"],
  ["微雨", "所有新種作物自動淋水。"],
  ["盛夏", "金穗米、金龍瓜額外收成一份。"],
  ["花朝", "千年桃、紫雲蓮額外收成一份。"],
  ["星夜", "赤心參、星露果額外收成一份。"],
];
const gardenBarter = [
  ["petFeed", "御獸糧", 3],
  ["herb", "草藥", 8],
  ["petSeal", "獸魂契", 1],
  ["charmDust", "護符砂", 3],
  ["timber", "車木", 4],
  ["coreDust", "靈砂", 3],
];
const feastMenu = [
  [
    "桃溪參湯",
    [
      [0, 2],
      [1, 1],
    ],
    "打怪經驗多 25%，持續 20 分鐘。",
    1200,
  ],
  [
    "紫蓮清露",
    [
      [2, 2],
      [3, 1],
    ],
    "人物氣血多 18%，持續 25 分鐘。",
    1500,
  ],
  [
    "黃金炊飯",
    [
      [0, 3],
      [4, 1],
    ],
    "人物攻擊多 15%，持續 25 分鐘。",
    1500,
  ],
  [
    "星河家宴",
    [
      [2, 1],
      [3, 1],
      [5, 2],
    ],
    "軍餉 +8、家族貢獻 +30、額外升 3 級。",
    0,
  ],
];
function gardenDefaults() {
  return {
    beds: Array(9).fill(0),
    sown: Array(9).fill(0),
    seasonStart: Array(9).fill(0),
    cropLength: Array(9).fill(0),
    cropCare: Array(9).fill(0),
    larder: Array(6).fill(0),
    foundSeeds: 5,
    rainDrops: 2,
    fieldGuard: 1,
    compost: 2,
    yardBuild: [0, 0, 0],
    gardenCare: 0,
    gardenScore: 0,
    plotOrder: 0,
    plotOrderDay: 0,
    harvests: 0,
    rareFruit: 0,
    waterDay: 0,
    plotWater: 5,
    openedBeds: 3,
    farmKind: 0,
    gardenWeek: 0,
    gardenPrize: 0,
    gardenMonth: 0,
    feasts: 0,
    mealEnd: [0, 0, 0],
    rested: 0,
    restStamp: 0,
    kennelEgg: 0,
    kennelPartner: 0,
    kennelBoost: 0,
    kennelStart: 0,
    kennelPlay: 0,
    kennelTime: 0,
    hatchCount: 0,
    kennelGrade: Array(6).fill(0),
    kennelTrait: Array(6).fill(0),
    kennelAlt: Array(6).fill(0),
    kennelLv: Array(6).fill(0),
    candidate: 0,
    trailSoul: 0,
    animalBond: 0,
    clanMeals: 0,
  };
}
function readGarden(r) {
  const capped = {
    beds: [9, 6],
    cropCare: [9, 31],
    yardBuild: [3, 5],
    kennelGrade: [6, 5],
    kennelTrait: [6, 6],
    kennelAlt: [6, 30],
    kennelLv: [6, 12],
  };
  for (let [k, [n, last]] of Object.entries(capped))
    r[k] = r[k].slice(0, n).map((v) => Math.min(last, v));
  r.openedBeds = clamp(r.openedBeds, 3, 9);
  r.farmKind = Math.min(5, r.farmKind);
  r.kennelEgg = Math.min(6, r.kennelEgg);
  r.kennelPartner = Math.min(6, r.kennelPartner);
  r.candidate = Math.min(30, r.candidate);
  r.kennelBoost = Math.min(2, r.kennelBoost);
  r.gardenPrize = Math.min(3, r.gardenPrize);
  r.plotWater = Math.min(45, r.plotWater);
  r.animalBond = Math.min(6, r.animalBond);
  for (let j = 0; j < 9; j++) {
    if (j >= r.openedBeds || !r.cropLength[j]) r.beds[j] = 0;
  }
}
function gardenNow() {
  return Math.floor(Date.now() / 1000);
}
function growthTime() {
  const r = p.r;
  return Math.floor(r.minutes * 60) + r.gardenCare;
}
function farmBoost(k, n) {
  const r = p.r,
    extra = {
      elite: 5,
      boss: 40,
      dungeon: 66,
      voyage: 52,
      war: 100,
      cart: 69,
      spy: 38,
      capital: 27,
      boat: 44,
      fort: 35,
      brick: 41,
      raid: 45,
      herb: 17,
      ore: 12,
      fish: 12,
      clanLord: 144,
    }[k];
  if (extra) r.gardenCare += extra * n;
  if (k === "herb" || k === "fish") r.plotWater = Math.min(45, r.plotWater + n);
  if (k === "cart" || k === "dungeon" || k === "general") r.foundSeeds += n;
  if (k === "war" || k === "familyCart") r.compost += n;
}
function sunWeather() {
  return Math.floor(seaRandom(p.r.day, 177) * skyDiary.length);
}
function gardenDate() {
  today();
  const r = p.r,
    z = leagueDate().monday;
  if (r.plotOrderDay !== r.day) {
    r.plotOrderDay = r.day;
    r.plotOrder = 0;
  }
  if (r.waterDay !== r.day) {
    r.waterDay = r.day;
    r.plotWater = Math.min(45, r.plotWater + 4 + r.yardBuild[1] * 2);
    r.foundSeeds += 2;
  }
  if (r.gardenWeek !== z) {
    r.gardenWeek = z;
    r.gardenScore = 0;
    r.gardenPrize = 0;
  }
}
function plantReady(i) {
  const r = p.r;
  if (!r.beds[i]) return null;
  const j = r.beds[i] - 1;
  let size = Math.max(1, r.cropLength[i]),
    age = Math.max(0, gardenNow() - r.sown[i], growthTime() - r.seasonStart[i]);
  const flags = r.cropCare[i];
  if (flags & 1) age += size * 0.27;
  if (flags & 2) age += size * 0.38;
  if (flags & 4) age += size;
  const ready = age >= size;
  const ratio = clamp(age / size, 0, 1);
  let yieldN =
    2 +
    Math.floor(r.yardBuild[0] / 2) +
    (flags & 1 ? 1 : 0) +
    (flags & 2 ? 1 : 0) +
    (flags & 8 ? 1 : 0) +
    (flags & 16 ? 1 : 0);
  return {
    i,
    j,
    flags,
    ratio,
    ready,
    remaining: Math.max(0, Math.ceil(size - age)),
    yieldN,
  };
}
function clocks(s) {
  if (s < 60) return Math.ceil(s) + " 秒";
  const n = Math.ceil(s / 60);
  return n >= 60 ? Math.floor(n / 60) + " 時 " + (n % 60) + " 分" : n + " 分";
}
function canPlant(j) {
  return !!plantBook[j] && p.r.harvests >= plantBook[j][3];
}
function gardenReady() {
  const r = p.r;
  if (!r.beds) return false;
  return (
    r.beds.some((n, i) => n && plantReady(i)?.ready) ||
    (!!r.kennelEgg && (!eggSeconds() || !!r.candidate))
  );
}
function plantArt(i, c = "waresIcon") {
  return atlasSprite("crops0", i, c);
}
function kitchenArt(i, c = "waresIcon") {
  return atlasSprite("farmKit0", i, c);
}
function farmLink() {
  const r = p.r,
    n = r.beds.filter((v, i) => v && plantReady(i).ready).length;
  return row(
    "<b>桃溪田莊</b>　" +
      (n ? n + " 畦可收成" : r.openedBeds + " 畦田") +
      "<br><small>種植、伙房、異獸繁育、家族神卵</small>",
    btn("入田莊", "manorPanel()", gardenReady()),
  );
}
function expandField() {
  const r = p.r,
    t = r.openedBeds - 2;
  if (t > 6) return;
  let coins = 5000 * t * t;
  if (p.cash < coins || r.ore < 2 * t || r.harvests < t * 2) return;
  p.cash -= coins;
  r.ore -= 2 * t;
  r.openedBeds++;
  save();
  manorPanel();
}
function sowOne(i, j) {
  const r = p.r,
    plant = plantBook[j];
  if (r.beds[i] || i < 0 || i >= r.openedBeds || !canPlant(j)) return false;
  if (!r.foundSeeds && p.cash < plant[2]) return false;
  if (r.foundSeeds) r.foundSeeds--;
  else p.cash -= plant[2];
  const weather = sunWeather();
  const bonus =
    (weather === 2 && (j === 0 || j === 4)) ||
    (weather === 3 && (j === 2 || j === 3)) ||
    (weather === 4 && (j === 1 || j === 5));
  r.beds[i] = j + 1;
  r.sown[i] = gardenNow();
  r.seasonStart[i] = growthTime();
  r.cropLength[i] = Math.ceil(
    (plant[1] * 60 * (1 - 0.06 * r.yardBuild[1])) / (weather === 0 ? 1.1 : 1),
  );
  r.cropCare[i] =
    (weather === 1 ? 1 : 0) +
    (bonus ? 8 : 0) +
    (Math.random() < 0.045 * r.yardBuild[2] ? 16 : 0);
  return true;
}
function seedPlot(i, j) {
  if (!sowOne(i, j)) return toast("呢格有作物或者銅錢唔夠");
  p.r.farmKind = j;
  tone(180, 503, 0.21);
  save();
  manorPanel();
}
function sowEmpty() {
  let r = p.r,
    count = 0;
  for (let i = 0; i < r.openedBeds; i++) if (sowOne(i, r.farmKind)) count++;
  save();
  manorPanel();
  toast(
    count
      ? "種咗 " + count + " 畦" + plantBook[r.farmKind][0]
      : "冇吉地或者銅錢唔夠",
  );
}
function careField(i, n) {
  const r = p.r,
    a = plantReady(i);
  if (!a || a.ready || a.flags & (1 << n)) return;
  const resource = ["plotWater", "compost", "rainDrops"][n];
  if (!resource || r[resource] < 1) return;
  r[resource]--;
  r.cropCare[i] |= 1 << n;
  tone(642, 983, 0.14);
  save();
  plotDetail(i);
}
function irrigate() {
  let r = p.r,
    total = 0;
  for (let j = 0; j < r.openedBeds && r.plotWater > 0; j++) {
    const a = plantReady(j);
    if (a && !a.ready && !(a.flags & 1)) {
      r.plotWater--;
      r.cropCare[j] |= 1;
      total++;
    }
  }
  save();
  manorPanel();
  toast(total ? "淋咗 " + total + " 畦田" : "採藥、釣魚都會補充泉水");
}
function reapCrops(i = -1) {
  gardenDate();
  let r = p.r,
    sum = 0,
    fields = 0,
    earned = Array(6).fill(0),
    rare = 0,
    coins = 0;
  for (let j = 0; j < r.openedBeds; j++) {
    if (i >= 0 && i !== j) continue;
    const a = plantReady(j);
    if (!a?.ready) continue;
    fields++;
    sum += a.yieldN;
    earned[a.j] += a.yieldN;
    r.larder[a.j] += a.yieldN;
    const special = Math.random() < 0.11 + r.yardBuild[2] * 0.045;
    if (special) {
      r.rareFruit++;
      rare++;
    }
    r.gardenScore += a.yieldN * (a.j + 1) + (special ? 4 : 0);
    r.beds[j] = 0;
    r.cropCare[j] = 0;
    r.sown[j] = 0;
    r.seasonStart[j] = 0;
    r.cropLength[j] = 0;
    r.harvests++;
    coins += 450 + 170 * a.j;
  }
  if (!fields) return toast("未有作物成熟");
  p.cash += coins;
  record("farm", fields);
  experience(need() * 0.11 * fields);
  save();
  tone(327, 894, 0.23);
  manorPanel();
  toast(
    earned
      .map((n, j) => (n ? plantBook[j][0] + " ×" + n : ""))
      .filter(Boolean)
      .join(" · ") + (rare ? "　靈果 +" + rare : ""),
  );
}
function manorPanel() {
  gardenDate();
  const r = p.r,
    w = skyDiary[sunWeather()];
  let count = r.beds.filter((n, j) => n && plantReady(j).ready).length;
  let body =
    '<div class="fieldHeadline"><strong>' +
    w[0] +
    "　·　" +
    w[1] +
    "</strong><span>本週收成 " +
    r.gardenScore +
    " 分</span></div>" +
    '<div class="farmyard" style="--view:' +
    artURL("farmyard0") +
    '"><div class="plots">' +
    r.beds
      .slice(0, 9)
      .map((n, j) => {
        if (j >= r.openedBeds)
          return '<button class="wildplot" onclick="gardenWorks()">開墾</button>';
        let a = plantReady(j);
        return (
          '<button class="' +
          (a?.ready ? "ripe" : a ? "growing" : "bare") +
          '" onclick="plotDetail(' +
          j +
          ')" aria-label="' +
          plotNames[j] +
          '">' +
          (a
            ? plantArt(a.j, "gardenPlant") +
              "<span>" +
              plantBook[a.j][0] +
              "　" +
              (a.ready ? "收成" : clocks(a.remaining)) +
              '</span><i class="farmMeter" style="width:' +
              a.ratio * 100 +
              '%"></i>'
            : "<b>＋</b>播種") +
          "</button>"
        );
      })
      .join("") +
    "</div></div>" +
    '<div class="fieldHeadline"><span>種袋 ' +
    r.foundSeeds +
    "　·　泉水 " +
    r.plotWater +
    "　·　肥料 " +
    r.compost +
    "　·　甘霖 " +
    r.rainDrops +
    "</span><span>靈果 " +
    r.rareFruit +
    "</span></div>" +
    '<div class="quickRoutes">' +
    btn("種滿" + plantBook[r.farmKind][0], "sowEmpty()", !count) +
    btn("全部淋水", "irrigate()") +
    btn("收成 " + count + " 畦", "reapCrops()", !!count, !count) +
    "</div>" +
    "<p>點田揀作物，亦可以用甘霖即收。用晒種袋會按每畦價錢扣銅錢。打怪做活動都會加快生長，離開遊戲仍然會長大，成熟後唔會枯。</p>" +
    row(
      "穀倉　·　存貨 " + num(r.larder.reduce((a, b) => a + b, 0)) + " 份",
      btn("交貨", "granary()"),
    ) +
    row("<b>家族神卵</b>　·　" + kinSummary(), btn("查看", "kinPanel()")) +
    row(
      "異獸繁育　·　" + nestSummary(),
      btn("育獸院", "nestPanel()", !!r.kennelEgg && !eggSeconds()),
    );
  modal(
    "manor",
    "桃溪田莊",
    body,
    btn("別院", "estatePanel()") +
      btn("開墾建設", "gardenWorks()") +
      btn("篝火伙房", "kitchenPanel()", true),
  );
}
function plantPicker(i) {
  let r = p.r;
  let list =
    "<p>有 " +
    r.foundSeeds +
    " 個種袋。每袋任揀一種，種袋用晒先扣銅錢。押鏢、打完副本同王都守將都會送種袋。</p>";
  for (let [j, [s, min, cost, lv, hint]] of plantBook.entries()) {
    const ok = canPlant(j);
    list += row(
      '<div class="goodRow">' +
        plantArt(j) +
        "<div><b>" +
        s +
        "　" +
        min +
        " 分鐘</b><br><small>" +
        hint +
        "<br>" +
        (ok
          ? "每畦 " + num(cost) + " 銅錢"
          : "已收 " + r.harvests + "／" + lv + " 畦解鎖") +
        "</small></div></div>",
      btn(
        r.foundSeeds ? "用種袋" : "播種",
        "seedPlot(" + i + "," + j + ")",
        ok,
        !(ok && (r.foundSeeds || p.cash >= cost)),
      ),
    );
  }
  modal(
    "seed",
    "揀作物 · " + plotNames[i],
    list,
    btn("田莊", "manorPanel()") +
      btn("穀倉", "granary()") +
      btn("商城", "mall(6)"),
  );
}
function plotDetail(i) {
  const r = p.r,
    a = plantReady(i);
  if (!a) return i >= r.openedBeds ? gardenWorks() : plantPicker(i);
  let body =
    '<div class="schoolLine">' +
    plantArt(a.j, "schoolArt") +
    "<div><b>" +
    plotNames[i] +
    "　·　" +
    (a.ready ? "已成熟" : clocks(a.remaining)) +
    "</b><br><small>預計收成 " +
    a.yieldN +
    ' 份</small><div class="weekBar"><i style="width:' +
    Math.floor(a.ratio * 100) +
    '%"></i></div></div></div>' +
    "<p>" +
    plantBook[a.j][4] +
    "<br>淋水、施肥各限一次。時間按原先生長期計，效果可以疊加。</p>";
  for (let [j, [k, name, desc]] of [
    ["plotWater", "泉水", "加快 27% 進度，收成多一份"],
    ["compost", "肥料", "加快 38% 進度，收成多一份"],
    ["rainDrops", "甘霖", "立即成熟"],
  ].entries()) {
    const used = !!(a.flags & (1 << j));
    body += row(
      "<b>" + name + " ×" + r[k] + "</b><br><small>" + desc + "</small>",
      btn(
        used ? "已用" : name,
        "careField(" + i + "," + j + ")",
        false,
        used || !r[k] || a.ready,
      ),
    );
  }
  modal(
    "farmDetail",
    plantBook[a.j][0],
    body,
    btn("田莊", "manorPanel()") +
      btn("商城", "mall(6)") +
      btn("收成", "reapCrops(" + i + ")", true, !a.ready),
  );
}
function worksCost(i) {
  const r = p.r,
    n = r.yardBuild[i] + 1;
  return [n, 3600 * n * n, 3 * n, n + 2];
}
function upgradeGarden(i) {
  let r = p.r,
    [n, c, m, s] = worksCost(i);
  if (n > 5 || p.cash < c || r.ore < m || r.larder[0] < s) return;
  p.cash -= c;
  r.ore -= m;
  r.larder[0] -= s;
  r.yardBuild[i] = n;
  save();
  gardenWorks();
}
function gardenWorks() {
  const r = p.r,
    t = r.openedBeds - 2;
  let body =
    "<p>已收成 " +
    num(r.harvests) +
    " 畦　·　晶礦 " +
    num(r.ore) +
    "　·　金穗米 " +
    r.larder[0] +
    "　·　銅錢 " +
    num(p.cash) +
    "</p>" +
    row(
      "<b>種植地　" +
        r.openedBeds +
        " / 9 畦</b><br><small>" +
        (t <= 6
          ? "累計收成 " +
            2 * t +
            " 畦，花 " +
            num(5000 * t * t) +
            " 銅錢、" +
            2 * t +
            " 礦開一畦"
          : "所有田地已經開墾") +
        "</small>",
      btn(
        "開墾",
        "expandField()",
        true,
        t > 6 || p.cash < 5000 * t * t || r.ore < 2 * t || r.harvests < t * 2,
      ),
    );
  for (let [i, [name, info]] of [
    ["水磨穀倉", "每兩級多一份收成"],
    ["泉井", "每級縮短 6% 生長期，每日多兩桶泉水"],
    ["稻草人", "每級各加 4.5% 機會多收一份同發現靈果"],
  ].entries()) {
    let [n, c, m, s] = worksCost(i);
    body += row(
      '<div class="goodRow">' +
        kitchenArt(i === 2 ? 2 : i === 1 ? 0 : 1) +
        "<div><b>" +
        name +
        "　" +
        (n - 1) +
        " / 5</b><br><small>" +
        info +
        "<br>" +
        (n > 5 ? "已滿級" : num(c) + " 銅錢 · " + m + " 礦 · " + s + " 米") +
        "</small></div></div>",
      btn(
        "修建",
        "upgradeGarden(" + i + ")",
        false,
        n > 5 || p.cash < c || r.ore < m || r.larder[0] < s,
      ),
    );
  }
  body += row(
    "市集買水　·　1,500 銅錢換五桶",
    btn("打水", "buyWater()", false, p.cash < 1500 || r.plotWater > 40),
  );
  modal(
    "gardenWorks",
    "開墾同建設",
    body,
    btn("採礦", "seek('ore')") +
      btn("穀倉", "granary()") +
      btn("田莊", "manorPanel()", true),
  );
}
function buyWater() {
  const r = p.r;
  if (p.cash < 1500 || r.plotWater > 40) return;
  p.cash -= 1500;
  r.plotWater += 5;
  save();
  gardenWorks();
}
function pantryText(goods) {
  return goods
    .map(([i, n]) => plantBook[i][0] + " " + p.r.larder[i] + "/" + n)
    .join("　");
}
function enoughFood(req) {
  return req.every(([j, n]) => p.r.larder[j] >= n);
}
function useFood(req) {
  if (!enoughFood(req)) return false;
  for (let [j, n] of req) p.r.larder[j] -= n;
  return true;
}
function farmOrders() {
  let r = p.r;
  return [0, 1, 2].map((k) => {
    let j = (Math.floor(seaRandom(r.day, k + 719) * 6) + k) % 6;
    return {
      j: k === 0 ? 0 : k === 1 ? j % 3 : j,
      n: [3, 5, 7][k],
      silver: [15000, 48000, 122000][k],
      bonus: [2, 4, 7][k],
      owner: ["陶伯", "錢掌櫃", "青蘿"][k],
    };
  });
}
function sellHarvest(k) {
  gardenDate();
  let r = p.r,
    t = farmOrders()[k];
  if (!t || r.plotOrder & (1 << k) || !useFood([[t.j, t.n]])) return;
  r.plotOrder |= 1 << k;
  p.cash += t.silver;
  r.warCash += t.bonus;
  r.gardenScore += 10 + k * 4;
  r.contribution += 3 + k;
  r.compost++;
  record("farmOrder");
  save();
  granary();
  toast("交貨成功　肥料 +1，家族貢獻 +" + (3 + k));
}
function exchangeFruit(i, n) {
  let a = gardenBarter[i],
    r = p.r;
  if (!a || !Number.isInteger(n) || n < 1 || r.larder[i] < n) return;
  r.larder[i] -= n;
  r[a[0]] += n * a[2];
  save();
  granary();
  toast(a[1] + " +" + n * a[2]);
}
function farmWeekly(k) {
  gardenDate();
  let r = p.r;
  if (k !== r.gardenPrize || k >= 3 || r.gardenScore < [20, 90, 250][k]) return;
  r.gardenPrize++;
  r.rareFruit += k + 1;
  r.rainDrops += k + 1;
  p.gold += 40 * (k + 1);
  save();
  granary();
}
function needsRice() {
  const r = p.r,
    t = r.sagaTrail[r.sagaIndex] && nightTask();
  return !!t && t[0] === "farmOrder" && r.sagaCredit < t[1];
}
function supplyRice() {
  if (!needsRice() || !useFood([[0, 5]])) return;
  nightCredit("farmOrder", 1);
  save();
  W.dirty = true;
  if (needsRice()) granary();
  else nightPanel();
}
function granary() {
  gardenDate();
  const r = p.r;
  let body =
    "<h3>今日街坊訂單</h3>" +
    farmOrders()
      .map((q, k) => {
        let done = !!(r.plotOrder & (1 << k));
        return row(
          "<b>" +
            q.owner +
            " · " +
            pantryText([[q.j, q.n]]) +
            "</b><br><small>銅錢 " +
            num(q.silver) +
            "　軍餉 " +
            q.bonus +
            "</small>",
          btn(
            done ? "已交" : "交貨",
            "sellHarvest(" + k + ")",
            !done,
            done || r.larder[q.j] < q.n,
          ),
        );
      })
      .join("");
  if (needsRice())
    body =
      row(
        "<b>長歌 · 鏢隊補給</b><br><small>" +
          pantryText([[0, 5]]) +
          "　·　交米計一次任務，唔扣街坊訂單。</small>",
        btn("交米", "supplyRice()", true, r.larder[0] < 5),
      ) + body;
  let k = r.gardenPrize,
    min = [20, 90, 250][k];
  body += row(
    "<b>本週收成　" +
      r.gardenScore +
      (min ? " / " + min : "") +
      " 分</b><br><small>" +
      (min
        ? "靈果、甘霖各 " + (1 + k) + " 份，元寶 " + 40 * (k + 1)
        : "三份獎勵已領齊") +
      "　·　星期一更新</small>",
    btn(
      min ? "領獎" : "已領",
      "farmWeekly(" + k + ")",
      !!min && r.gardenScore >= min,
      !min || r.gardenScore < min,
    ),
  );
  body +=
    "<h3>收成交割　·　一份換一次</h3>" +
    gardenBarter
      .map((a, i) =>
        row(
          '<div class="goodRow">' +
            plantArt(i) +
            "<div><b>" +
            plantBook[i][0] +
            " ×" +
            r.larder[i] +
            "</b><br><small>" +
            a[1] +
            " ×" +
            a[2] +
            "</small></div></div>",
          '<div class="smallLine">' +
            btn("換 1", "exchangeFruit(" + i + ",1)", false, r.larder[i] < 1) +
            btn("換 5", "exchangeFruit(" + i + ",5)", false, r.larder[i] < 5) +
            "</div>",
        ),
      )
      .join("");
  modal(
    "granary",
    "穀倉",
    body,
    btn("田莊", "manorPanel()") +
      btn("育獸院", "nestPanel()") +
      btn("篝火伙房", "kitchenPanel()", true),
  );
}
function mealOn(i) {
  return p.r.mealEnd[i] > p.r.minutes * 60;
}
function cookDish(i) {
  let r = p.r,
    m = feastMenu[i];
  if (!m || !useFood(m[1])) return;
  if (m[3])
    r.mealEnd[i] = Math.max(Math.floor(r.minutes * 60), r.mealEnd[i]) + m[3];
  else {
    r.warCash += 8;
    r.contribution += 30;
    grantLevels(3);
  }
  r.feasts++;
  r.clanMeals++;
  r.gardenCare += 45;
  record("feast");
  save();
  kitchenPanel();
  toast(m[0] + "　開席！");
}
function kitchenPanel() {
  const r = p.r;
  let body =
    '<div class="schoolLine">' +
    kitchenArt(5, "schoolArt") +
    "<div><b>已開席 " +
    num(r.feasts) +
    " 次</b><br><small>可以同時食幾款，同一款延長時間。戰鬥、走路時計時。<br>每餐額外推進作物同孵化 45 秒。</small></div></div>";
  body += feastMenu
    .map(([s, req, msg, sec], i) =>
      row(
        '<div class="goodRow">' +
          kitchenArt(i === 3 ? 5 : 4) +
          "<div><b>" +
          s +
          (sec && mealOn(i)
            ? " · 餘 " + clocks(r.mealEnd[i] - r.minutes * 60)
            : "") +
          "</b><br><small>" +
          msg +
          "<br>" +
          pantryText(req) +
          "</small></div></div>",
        btn("開席", "cookDish(" + i + ")", true, !enoughFood(req)),
      ),
    )
    .join("");
  modal(
    "kitchen",
    "篝火伙房",
    body,
    btn("神卵", "kinPanel()") +
      btn("穀倉", "granary()") +
      btn("田莊", "manorPanel()", true),
  );
}
