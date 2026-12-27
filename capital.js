"use strict";
// Travellers can explore a capital long before they are ready to take on its old guardian.
// Different countries support scouting, aid and raids. Late-game challenges are neutral.
const cityBook = [
  [
    "南火城",
    840,
    "炎蹄將軍",
    "赤騎兵",
    "赤煉斬馬刀",
    "三騎踏火",
    "三隊騎兵橫過大街。睇馬隊頭頂嘅數字，企喺冇衝鋒嗰行。",
    "夜半火光照到半邊城，傳聞第一代城主帶住火騎返嚟。",
  ],
  [
    "朔雪關",
    870,
    "雪鴞大將",
    "霜狼甲衛",
    "鎮北白甲",
    "冰雪反攻",
    "將軍舉盾。搵出有裂紋嘅盾牌，繞到佢後面打碎冰牆。",
    "古城牆後面封住最後一支守軍。破牆先可以送佢哋返屋企。",
  ],
  [
    "雲谷驛",
    900,
    "翡翠弓后",
    "雲谷弩手",
    "青鸞冠",
    "穿林箭",
    "弓后從三個方向射箭。行到大盾背後，等箭雨射完。",
    "箭雨封路七年，等緊一封回信嘅老驛卒始終唔肯離開。",
  ],
  [
    "濱江府",
    930,
    "怒海龍將",
    "水師槍兵",
    "逐潮海靴",
    "漩渦錨",
    "河水急升，三個木箱順流而下。走近箱子救出船夫。",
    "海眼吞咗一隊糧船。攞住船錨嗰個人話，仲有得救。",
  ],
  [
    "太岳州",
    960,
    "鎮嶽金鐘",
    "玄石錘兵",
    "不動金鈴",
    "九宮藏雷",
    "九宮得一格冇地雷。睇清楚空位，爆炸前企穩。",
    "城裏鐘聲響到第九下，廣場就會陷落。點樣先可以叫佢停？",
  ],
  [
    "蓮安府",
    990,
    "蓮華藥聖",
    "杏林醫女",
    "千葉蓮戒",
    "紅綠藥引",
    "紅花解寒，綠葉解熱。睇症狀揀藥引，送到病人身邊。",
    "藥聖試咗千種解藥，最後將解方藏喺城外兩株蓮花裏面。",
  ],
  [
    "大漠城",
    1020,
    "金沙蠍王",
    "踏沙斥候",
    "蠍尾彎刃",
    "沙下伏擊",
    "沙面裂開時按 Q 躍起，避開由地底衝出嚟嘅刀鋒。",
    "沙丘每晚都會向城門移一步。地下通道直達蠍王帳前。",
  ],
  [
    "靈台郡",
    1050,
    "夜面刺客",
    "青影刀客",
    "偃月玄衣",
    "借影還刃",
    "紫刃會記住你嘅方向。先引去外圈，再躲到燈籠後面。",
    "船燈逐盞熄滅，水入面有個同你一樣嘅影，正向你拔刀。",
  ],
  [
    "長歌城",
    1080,
    "琴心大帥",
    "金羽鼓衛",
    "金烏戰盔",
    "鳳鳴弦",
    "樂師演奏完，跟住琴弦閃過嘅次序，撳 Q、E、R 回應。",
    "城牆高掛三把琴，一把喚風，一把喚雨，最後一把喚魂。",
  ],
  [
    "潛龍門",
    1110,
    "風暴雙杖",
    "雲雷術士",
    "天雷雙履",
    "引雷上塔",
    "行近避雷塔，引雷落塔身。地上出現紅圈之後要離開。",
    "雙杖互引天雷，王都城牆就嚟頂唔住。三座塔係最後希望。",
  ],
  [
    "逐鹿洲",
    1140,
    "斷潮海王",
    "黑帆水匪",
    "瀚海皇印",
    "水砲戰船",
    "海王向灘頭發炮，挨近火炮按 E 提早反擊，擊沉對面戰船。",
    "俠客同海盜約好喺退潮時決鬥。船長揚聲贏嗰個可以帶走海印。",
  ],
  [
    "天外王都",
    1170,
    "白羽聖皇",
    "白銀天衛",
    "萬象天戒",
    "十國歸心",
    "天上飛落國旗，睇城名行去對應嘅國旗。最後一輪會連續問三次。",
    "十座王都原來都係呢座天城嘅倒影。聖皇想重收十國，抹去各城嘅記憶。",
  ],
].map(([name, lv, boss, mob, relic, move, hint, story], i) => ({
  name,
  lv,
  boss,
  mob,
  relic,
  move,
  hint,
  story,
  i,
  j: i % 6,
  group: Math.floor(i / 6),
  art: "city" + Math.floor(i / 2),
}));
const regaliaNames = [
  "燎原",
  "鎮關",
  "飛矢",
  "怒潮",
  "震地",
  "蓮生",
  "斷甲",
  "借影",
  "清音",
  "雷行",
  "潮印",
  "天眷",
];
const cityGrades = ["踏城", "名將", "無雙"];
const cityBooks = ["六州兵錄", "天外帝錄"];
const courtTints = ["#ffb85c", "#e1c4ff"];
function cityDefaults() {
  return {
    capitalRun: Array(36).fill(0),
    capitalBest: Array(36).fill(0),
    capitalPity: Array(12).fill(0),
    capitalSlots: Array(12).fill(0),
    capitalForge: Array(12).fill(0),
    capitalMarks: Array(12).fill(0),
    capitalRune: Array(12).fill(0),
    capitalPending: Array(12).fill(0),
    cityLast: 0,
    cityLoop: 0,
    cityWins: 0,
    capitalFavours: Array(12).fill(0),
    capitalStart: 0,
    capitalPath: 0,
    capitalRoute: Array(12).fill(0),
    raidCount: Array(60).fill(0),
    provinceDay: Array(12).fill(0),
    cityLog: Array(42).fill(0),
    capitalBadge: Array(6).fill(0),
    cityPolicy: 0,
    cityWin: 0,
    siteTriumph: 0,
    cityDaily: 0,
    citySweep: 0,
    cityBoons: Array(9).fill(0),
    patrolTier: 0,
    patrolPeak: 0,
    patrolPrize: 0,
    patrolSilver: 0,
    patrolGear: 0,
    patrolSpent: 0,
  };
}
function readCities(r) {
  r.cityLast = Math.min(11, r.cityLast);
  r.capitalPath = Math.min(11, r.capitalPath);
  r.patrolTier = Math.min(2, r.patrolTier);
  r.patrolPeak = Math.min(11, r.patrolPeak);
  r.cityBoons = r.cityBoons.slice(0, 9).map((x) => Math.min(1, x));
  r.capitalRoute = r.capitalRoute.slice(0, 12).map((x) => Math.min(3, x));
  r.cityPolicy = Math.min(2, r.cityPolicy);
  for (let [k, v] of Object.entries({
    capitalPity: 2,
    capitalForge: 15,
    capitalRune: 20,
    capitalPending: 20,
  }))
    r[k] = r[k].slice(0, 12).map((n) => Math.min(n, v));
  r.capitalBadge = r.capitalBadge
    .slice(0, 6)
    .map((s, j) =>
      s > 0 && s <= 12 && (s - 1) % 6 === j && r.capitalSlots[s - 1] ? s : 0,
    );
}
function citySprite(i, k = "sovereign", cls = "farSprite") {
  return atlasSprite(k + Math.floor(i / 6), i % 6, cls);
}
function cityBossCount(i) {
  const a = p.r.capitalRun;
  return a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2];
}
function activeCity() {
  return Math.max(
    0,
    cityBook.findLastIndex((q) => q.lv <= p.lv),
  );
}
function citySeal(i) {
  return i === 11 ? "王都" : i === 10 ? "中立" : country(i);
}
function cityStatus(i) {
  const r = p.r;
  return i === 10
    ? "俠客島"
    : i === 11
      ? "天外天"
      : i === r.origin
        ? "本國"
        : i === r.allyCountry - 1
          ? "盟國"
          : i === r.enemies
            ? "敵國"
            : r.vassals[i] === r.origin + 1
              ? "屬國"
              : "別國";
}
function cityCard(i, m = 0) {
  const t = cityBook[i],
    r = p.r;
  return (
    '<div class="farBattle" style="' +
    atlasScene(t) +
    '"><div class="farBackdrop"></div>' +
    citySprite(i, m === 1 ? "soldiers" : "sovereign") +
    '<div class="farTitle"><small>' +
    citySeal(i) +
    "　·　" +
    (m === 1 ? cityStatus(i) : "Lv." + num(t.lv)) +
    "</small><b>" +
    (m === 1 ? t.name : t.boss) +
    "</b><span>" +
    (m === 1 ? t.mob : t.move) +
    "</span></div></div>"
  );
}
function cityLink() {
  let i = activeCity(),
    t = cityBook[i];
  return row(
    "<b>訪十國　·　王都列傳</b><br><small>" +
      (p.lv >= t.lv
        ? t.name + "　·　" + t.boss + "　" + t.relic
        : "各城有潛入、尋寶同救援。Lv.840 開始挑戰守將。") +
      "</small>",
    btn("王都", "capitalPanel()", true),
  );
}
function capitalPanel(
  group = Math.floor((p.lv >= 840 ? activeCity() : p.r.enemies) / 6),
) {
  if (capitalPanel.group !== group) menu = "switch";
  capitalPanel.group = group;
  const r = p.r;
  let body =
    atlasTabs(cityBooks, group, "capitalPanel") +
    "<p>點城池揀行動。王都列傳嘅守將係古代英靈，挑戰佢哋唔會破壞盟約。到級可以自由試戰。</p>" +
    '<div class="atlasCards">' +
    cityBook
      .slice(group * 6, group * 6 + 6)
      .map((t) => {
        const i = t.i,
          ok = p.lv >= t.lv;
        return (
          '<button class="farCard ' +
          ((i === activeCity() && ok) || (i === r.enemies && !ok)
            ? "preferred"
            : "") +
          '" style="' +
          atlasScene(t) +
          '" onclick="cityDetails(' +
          i +
          ')"><div class="farBackdrop"></div>' +
          citySprite(i) +
          '<span class="farStamp">' +
          cityStatus(i) +
          (r.capitalSlots[i] ? " · 已得" : "") +
          "</span>" +
          '<div class="farTitle"><small>' +
          citySeal(i) +
          "　·　Lv." +
          num(t.lv) +
          "</small><b>" +
          t.name +
          "</b><span>" +
          t.boss +
          "</span></div>" +
          '<div class="farDrop">' +
          citySprite(i, "relicCity", "icon") +
          t.relic +
          " ›</div></button>"
        );
      })
      .join("") +
    "</div>" +
    row(
      "完成列傳 " +
        r.cityWins +
        " 次　·　名器 " +
        r.capitalSlots.filter(Boolean).length +
        " / 12",
      btn("名器坊", "regaliaPanel(" + group + ")"),
    );
  modal(
    "capitalPanel",
    "王都列傳",
    body,
    btn("十國天下", "nationPanel()") +
      btn("山河圖", "roadmap()") +
      btn("天下巡戰", "patrolPanel()", true),
  );
}
function cityDetails(i) {
  const r = p.r,
    t = cityBook[i];
  if (!t) return;
  const friendly = cityFriendly(i);
  let body = cityCard(i, 1) + "<p>" + t.story + "</p>";
  if (i < 10)
    body += row(
      "<b>" +
        cityStatus(i) +
        "　·　" +
        states[i].army +
        "</b><br><small>國力 " +
        r.nationPower[i] +
        "　太廟 " +
        r.temple[i] +
        " 磚　·　已完成 " +
        r.capitalFavours[i] +
        " 次行動</small>",
      btn("國情", "nationInfo(" + i + ")"),
    );
  if (i === 10)
    body += row(
      "逐鹿洲 · 三軍搶台、奪寶、三人論劍",
      btn("組隊", "shoalPanel()", true),
    );
  body +=
    cityMissionRows(i, friendly) +
    row(
      "<b>" +
        t.boss +
        "　·　" +
        t.relic +
        "</b><br><small>Lv." +
        num(t.lv) +
        "　·　" +
        t.move +
        "　·　已破 " +
        cityBossCount(i) +
        " 次</small>",
      btn("守將", "generalDetail(" + i + ")", true),
    );
  modal(
    "cityDetails",
    t.name,
    body,
    btn("王都", "capitalPanel(" + t.group + ")") +
      btn("名器", "regaliaDetail(" + i + ")") +
      btn(
        "試戰守將",
        "startGeneral(" + i + ",0,true)",
        false,
        p.lv < cityBook[i].lv,
      ),
  );
}
function generalDetail(i, t = 0) {
  const r = p.r,
    h = cityBook[i],
    ok = p.lv >= h.lv;
  let c = r.capitalRun.slice(i * 3, i * 3 + 3),
    speed = r.capitalBest[i * 3 + t];
  let body =
    cityCard(i) +
    "<h3>" +
    h.move +
    "</h3><p>" +
    h.hint +
    "</p>" +
    '<div class="atlasTabs">' +
    cityGrades
      .map(
        (s, k) =>
          '<button class="' +
          (k === t ? "on" : "") +
          '" onclick="generalDetail(' +
          i +
          "," +
          k +
          ')">' +
          s +
          " " +
          c[k] +
          " 勝</button>",
      )
      .join("") +
    "</div>" +
    "<p>" +
    [
      "頭兩段自動協助破招，尾段亦可以交畀隊伍。",
      "要自己應付三次機關，擊傷守將。",
      "機關出錯兩次即撤退。勝出必得名器。",
    ][t] +
    "</p>" +
    row(
      '<div class="goodRow">' +
        citySprite(i, "relicCity", "waresIcon") +
        "<div>" +
        h.relic +
        "<br><small>" +
        (r.capitalSlots[i]
          ? "已入手 " + r.capitalSlots[i] + " 件"
          : "首勝必得") +
        "　·　最多再打 " +
        (3 - r.capitalPity[i]) +
        " 勝出一件</small></div></div>",
      btn("詳情", "regaliaDetail(" + i + ")"),
    ) +
    "<p>" +
    (ok ? "" : "Lv." + num(h.lv) + " 開放正式戰。") +
    "試戰唔扣藥，亦冇戰利品。" +
    (speed ? "最快 " + (speed / 10).toFixed(1) + " 秒" : "") +
    "</p>";
  modal(
    "generalDetails",
    h.name,
    body,
    btn("返回", "cityDetails(" + i + ")") +
      btn("試戰", "startGeneral(" + i + "," + t + ",true)", false, !ok) +
      btn("正式挑戰", "startGeneral(" + i + "," + t + ")", true, !ok),
  );
}
