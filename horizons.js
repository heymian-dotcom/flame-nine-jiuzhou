"use strict";
// Stable indices are shared by the world, boss encounters, journals and the forge.
const horizonRegions = [
  [
    "瀚海",
    "潮汐",
    "海藍",
    "龍綃",
    "海圖上多咗一座冇影嘅港口。沿住海上嘅燈，一路追到龍宮。",
    "#66f2ec",
  ],
  [
    "玄荒",
    "烈陽",
    "赤砂",
    "星鐵",
    "龍宮嘅斷錨刻住草原王印，跟住鹽商入沙海，搵返鑄錨嘅爐。",
    "#ffbb69",
  ],
  [
    "幽冥",
    "忘川",
    "魂火",
    "魂墨",
    "爐火照出六個失蹤鏢師嘅名。擺渡人話，唯有改生死冊先救得返佢哋。",
    "#d5a5ff",
  ],
  [
    "星穹",
    "天樞",
    "星光",
    "星髓",
    "六人帶返嚟半幅星圖。沿住斷橋，去天外搵返九州消失嘅半邊月。",
    "#fff1a2",
  ],
];
// location, unlock level, lord, local beast, unique relic, mechanic, field hint, expedition dispatch
const horizons = [
  [
    "燈潮埠",
    360,
    "斷纜海梟",
    "赤帆刀客",
    "斬浪長鋒",
    "連環火藥",
    "離開火藥桶，避開橫掃碼頭嘅錨鏈。",
    "夜巡嘅鏢車俾船主扣起，入夜前幫佢開路。",
  ],
  [
    "螺神礁",
    380,
    "虹螺大將",
    "珊瑚螯兵",
    "螺心戰衣",
    "翻殼",
    "硬殼擋刀。踩亮綠色螺印，令大將翻身。",
    "礁外海水一夜退盡，潛落淺灘打撈螺號。",
  ],
  [
    "沉舟灣",
    400,
    "吞艦蜃獸",
    "沉船水鬼",
    "浮槎冠",
    "沉船弩炮",
    "行入金色弩座向蜃獸開炮，避開沉船落點。",
    "尋回旗艦嘅弩弦，令海防軍再次出航。",
  ],
  [
    "霧鯨腹",
    420,
    "九歌霧鯨",
    "藍焰鰩",
    "逐霧履",
    "鯨息",
    "留喺氣泡入面換氣。氣泡會隨鯨聲向前漂。",
    "鯨聲傳出軍報，追入霧裏面救返被困嘅探子。",
  ],
  [
    "珠城水道",
    440,
    "明珠蚌后",
    "玉蚌侍女",
    "潮生佩",
    "真假明珠",
    "觸碰發白光嘅真珠，避開另外兩粒紅珠。",
    "蚌后用假珠調包國寶，帶證物返營對質。",
  ],
  [
    "黑潮龍宮",
    460,
    "逆鱗墨龍",
    "玄鱗海蛇",
    "定海龍戒",
    "龍眼風暴",
    "黃金風眼先安全，跟住佢繞龍身移動。",
    "風暴遮住通北原嘅水路，擊破龍宮最後一道閘。",
  ],
  [
    "雁回草原",
    480,
    "白鬃汗王",
    "逐風騎手",
    "飛隼彎刀",
    "騎陣踏營",
    "等騎軍鎖定衝鋒線，再橫移出紅線。",
    "草原諸部用騎陣試你。贏一場，佢哋就肯借馬。",
  ],
  [
    "黃沙佛窟",
    500,
    "六臂鎮沙像",
    "金剛石衛",
    "鎏金鎧",
    "六臂合掌",
    "石掌會由兩側合攏，企入中間留低嘅罅隙。",
    "石像起行後封死咗古道，鏢隊等你清路。",
  ],
  [
    "風蝕鹽湖",
    520,
    "赤霞晶鶴",
    "粉晶蠍",
    "霞晶盔",
    "鏡面倒影",
    "紅色倒影會喺對面爆開，行去另外一邊。",
    "湖水倒影畫出銅礦入口，先擊破晶鶴嘅幻影。",
  ],
  [
    "無燈銅礦",
    540,
    "青銅穿山機",
    "燈籠掘工",
    "鑿地靴",
    "失控礦車",
    "幾架礦車先後駛過。企喺路軌之間等車過。",
    "工匠困咗喺深井，重開礦車將佢哋送回地面。",
  ],
  [
    "萬獸骨塚",
    560,
    "荒骨巨象",
    "白骨鬣狗",
    "象牙符",
    "白骨震波",
    "震波愈擴愈遠。入返內圈，或者走出最外圈。",
    "追查獸群死因，收集巨象嘅碎骨向祖靈交代。",
  ],
  [
    "天隕熔爐",
    580,
    "天隕鑄主",
    "炭火精",
    "熔星扳指",
    "淬火",
    "熔火由腳下噴出，衝入藍色水槽降溫。",
    "由爐底取返第一塊星鐵，睇清楚上面嘅人名。",
  ],
  [
    "彼岸渡",
    600,
    "無面渡公",
    "紙船幽卒",
    "離魂渡刃",
    "彼岸引渡",
    "跟金箭走去對岸，渡船會由左至右再折返。",
    "用鏢師嘅舊銅錢買船票，過河搵人。",
  ],
  [
    "百燈鬼市",
    620,
    "千面燈婆",
    "青燈傘鬼",
    "百燈玄衣",
    "魂燈引路",
    "按一、二、三嘅次序點燈。每點一盞都會回血。",
    "暗市要用燈火換消息。點齊三盞，先有人肯開口。",
  ],
  [
    "無字書陵",
    640,
    "墨海書妖",
    "飛卷墨靈",
    "藏書巾",
    "墨池封筆",
    "墨痕會記住你行過嘅路，唔好企喺舊墨點。",
    "書內冇字，紙背就有一串倒轉寫嘅時辰。",
  ],
  [
    "時漏庭",
    660,
    "流砂蠍君",
    "銅鈴時鳥",
    "逆時飛履",
    "回溯",
    "沙漏倒轉時你會返到金印。離開原位引走落雷。",
    "借沙漏逆轉一刻，將最後一名鏢師拉返出火場。",
  ],
  [
    "縛魂雪獄",
    680,
    "鎖魂獄主",
    "霜鎖夜叉",
    "斷鎖玉",
    "寒鎖",
    "踏入火盆範圍解除冰鎖，再避開連環冰刺。",
    "獄門只會喺開戰嗰陣鬆開。趁機破鎖放人。",
  ],
  [
    "輪迴殿",
    700,
    "朱筆冥判",
    "赤面執簿使",
    "還陽戒",
    "生死簿",
    "天平輪流判生死。靠近綠字，遠離紅字。",
    "親自上殿作證，幫六個無辜嘅人銷案。",
  ],
  [
    "斷星棧",
    720,
    "碎星岩君",
    "隕石守衛",
    "落星巨劍",
    "隕石雨",
    "落石分三輪。搵塊冇發紅光嘅地面落腳。",
    "橋對面一個人都冇，只係間中聽見天外傳嚟求救聲。",
  ],
  [
    "琉璃花海",
    740,
    "琉光蝶母",
    "花鏡妖精",
    "蝶翼羽衣",
    "花粉授印",
    "先採金色花粉，再送去紫花。唔好畀紅花掂到。",
    "種出第一朵月光花，花瓣指向失落嘅鏡湖。",
  ],
  [
    "落月鏡湖",
    760,
    "銀弓月將",
    "霜月玉兔",
    "望舒冠",
    "半月弦",
    "新月企內圈，滿月企外圈。跟畫面上嘅提示換位。",
    "月將以為你係偷月賊，攞返佢手上半支斷箭。",
  ],
  [
    "羲和神木",
    780,
    "金烏烈皇",
    "日輪火狸",
    "逐日履",
    "日蝕",
    "金烏遮天嗰刻，企入樹影先避得到日焰。",
    "跟住斷箭上嘅羽毛追上神木，救返幫你擋箭嘅月將。",
  ],
  [
    "浮光棋局",
    800,
    "執棋天師",
    "玄石棋卒",
    "天元佩",
    "黑白劫",
    "先睇要行黑定白，再企去對應顏色嘅格。",
    "棋盤就係九州版圖，一着差池，成個國家會消失。",
  ],
  [
    "虛天星門",
    820,
    "三目星尊",
    "星環巡使",
    "開天星戒",
    "三星共鳴",
    "先連起兩顆星，再入星門。第二輪開始要避開追星。",
    "用四域信物擋住星門，為後來嘅人留低一條遠航路。",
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
  z: i + 21,
  c: Math.floor(i / 6),
  j: i % 6,
  art: "land" + Math.floor(i / 2),
}));
const farMaps = horizons.map((h) => [
  h.name,
  h.lv,
  h.art,
  [h.j, (h.j + 1) % 6, (h.j + 5) % 6],
  h.j,
  h.hint,
]);
const horizonQuests = [
  ["cart", 1],
  ["fish", 4],
  ["war", 1],
  ["spy", 1],
  ["brick", 1],
  ["dungeon", 1],
  ["arena", 2],
  ["cart", 2],
  ["guild", 1],
  ["ore", 12],
  ["tower", 3],
  ["siege", 1],
  ["trade", 1],
  ["treasure", 1],
  ["sanctum", 1],
  ["march", 1],
  ["war", 2],
  ["cup", 1],
  ["elite", 15],
  ["herb", 10],
  ["fort", 1],
  ["raid", 1],
  ["duel", 2],
  ["voyage", 3],
];
const horizonTier = ["探路", "鏖戰", "絕境"];
function horizonDefaults() {
  return {
    horizonBook: Array(48).fill(0),
    relics: Array(24).fill(0),
    fragments: Array(24).fill(0),
    farPity: Array(24).fill(0),
    farWins: Array(24).fill(0),
    farHard: Array(24).fill(0),
    farPeak: Array(24).fill(0),
    farBest: Array(24).fill(0),
    mandate: 0,
    mandateBase: 0,
    mandateActive: false,
    dial: 0,
    coreDust: 0,
    legacies: Array(4).fill(0),
    kindred: Array(6).fill(0),
    inlays: Array(12).fill(0),
    sealsBound: Array(6).fill(0),
    abyssSeed: 0,
    abyssRound: 0,
    abyssGate: 0,
    abyssRoute: 0,
    abyssLoot: 0,
    abyssWins: 0,
    abyssPick: false,
    abyssBuild: Array(12).fill(0),
    abyssLast: Array(6).fill(0),
    abyssHistory: Array(6).fill(0),
    voidMark: 0,
    voidArt: 0,
    voidParts: Array(6).fill(0),
    voidArtXP: Array(6).fill(0),
  };
}
function normalizeHorizon(r, old, nat) {
  r.obtained = grades.map((g, i) =>
    nat(old.obtained?.[i]) ? Math.floor(old.obtained[i]) : 0,
  );
  r.mandate = Math.min(24, r.mandate);
  r.dial = Math.min(4, r.dial);
  r.sealsBound = r.sealsBound.slice(0, 6).map((x) => Math.min(x, 10));
  r.kindred = r.kindred.slice(0, 6).map((x) => Math.min(x, 5));
  r.inlays = r.inlays.slice(0, 12).map((x) => Math.min(x, 4));
  r.abyssGate = Math.min(5, r.abyssGate);
  r.abyssRoute = Math.min(3, r.abyssRoute);
  r.voidArt = Math.min(6, r.voidArt);
  r.abyssBuild = r.abyssBuild.slice(0, 12).map((x) => Math.min(6, x));
}
function farIndex() {
  return clamp(levelZone() - 21, 0, 23);
}
function farSet(g) {
  return g >= 7 && g <= 10;
}
function gearTitle(a) {
  return a.g >= 22
    ? underworld[labID(a)].relic
    : a.g >= 18
      ? outlands[outID(a)].relic
      : a.g >= 14
        ? wilds[riftItemId(a)].relic
        : a.g >= 12
          ? cityBook[cityGradeIndex(a)].relic
          : a.g === 11
            ? starCharts[a.i].relic
            : farSet(a.g)
              ? horizons[(a.g - 7) * 6 + a.i].relic
              : grades[a.g] + slots[a.i];
}
function gearIcon(a) {
  if(a.g>=3&&a.g<=6)return atlasSprite("heroicgear",a.i,"icon g"+(p.r?.bRegalia||1));
  return a.g >= 22
    ? labArt(labID(a))
    : a.g >= 18
      ? outIcon(outID(a))
      : a.g >= 14
        ? riftIcon(riftItemId(a))
        : a.g >= 12
          ? citySprite(cityGradeIndex(a), "relicCity", "icon")
          : a.g >= 7
            ? atlasSprite("relic" + (a.g - 7), a.i, "icon")
            : icon(a.i);
}
function atlasSprite(key, id, cls = "farSprite") {
  return (
    '<i class="' +
    cls +
    '" style="background-image:' +
    artURL(key) +
    ";background-size:300% 200%;background-position:" +
    (id % 3) * 50 +
    "% " +
    Math.floor(id / 3) * 100 +
    '%"></i>'
  );
}
function artURL(k) {
  return window.offlineArt ? "var(--" + k + ")" : "url(" + asset(k) + ")";
}
function farRoad(i) {
  return horizonRegions[Math.floor(i / 6)];
}
function farName(z) {
  return worldBoss(z);
}
function horizonSource(z) {
  return z >= 45
    ? wilds[z - 45].relic
    : z >= 21
      ? horizons[z - 21].relic
      : "聖曜" + slots[z - 15];
}
function fieldTexture(context, w, h) {
  const img = W.back;
  if (!img?.naturalWidth) return;
  if (
    !/^(land|palace|city|orchard|riftMap|odysseyMap|labFloor|heavenLand)\d+$/.test(
      W.map,
    )
  ) {
    context.drawImage(img, 0, 0, w, h);
    return;
  }
  const height = img.naturalHeight / 2;
  context.drawImage(
    img,
    0,
    ((W.lab?.i ??
      W.out?.i ??
      W.rift?.i ??
      W.citadel?.i ??
      W.hall?.i ??
      W.far?.i ??
      0) %
      2) *
      height +
      1,
    img.naturalWidth,
    height - 2,
    0,
    0,
    w,
    h,
  );
}

// A chapter is visible before it is playable. Inspection and practice never require a level skip.
function atlasTabs(labels, chosen, fn) {
  return (
    '<div class="atlasTabs">' +
    labels
      .map(
        (n, i) =>
          '<button class="' +
          (i === chosen ? "on" : "") +
          '" onclick="' +
          fn +
          "(" +
          i +
          ')">' +
          n +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
function atlasScene(h) {
  return (
    "--land:" +
    artURL(h.art) +
    ";--side:" +
    (h.i % 2 ? "100%" : "0%") +
    ";--light:" +
    (horizonRegions[h.c]?.[5] || "#ffe4fd")
  );
}
function atlasLink() {
  const h = horizons[farIndex()];
  return row(
    "<b>四域風雲</b>　Lv.360 至 820<br><small>" +
      (p.lv < h.lv
        ? "到級可以試戰同討伐"
        : h.name + " · " + h.boss + "　掉落 " + h.relic) +
      "</small>",
    btn("四域圖錄", "atlasPanel()", true),
  );
}
function atlasPanel(c = Math.floor(farIndex() / 6)) {
  if (c !== atlasPanel.last) menu = "switch";
  atlasPanel.last = c;
  const r = p.r,
    region = horizonRegions[c],
    rec = farIndex(),
    open = levelZone() >= 21;
  let body =
    atlasTabs(
      horizonRegions.map((a) => a[0]),
      c,
      "atlasPanel",
    ) +
    '<div class="atlasIntro"><span>' +
    region[4] +
    '</span><strong style="color:' +
    region[5] +
    '">圖譜　' +
    r.relics.slice(6 * c, 6 * c + 6).filter(Boolean).length +
    " / 6</strong></div>" +
    '<div class="atlasCards">' +
    horizons
      .slice(c * 6, c * 6 + 6)
      .map((h) => {
        const ok = p.lv >= h.lv;
        let i = h.i;
        return (
          '<button class="farCard ' +
          (rec === i && ok ? "preferred" : "") +
          '" style="' +
          atlasScene(h) +
          '" onclick="atlasDetail(' +
          i +
          ')">' +
          '<div class="farBackdrop"></div>' +
          atlasSprite("regent" + c, h.j) +
          '<div class="farStamp">' +
          (r.farPeak[i]
            ? "絕境破"
            : r.farHard[i]
              ? "鏖戰破"
              : r.farWins[i]
                ? "已破"
                : !ok
                  ? "未到級"
                  : rec === i
                    ? "目前推薦"
                    : "可討伐") +
          "</div>" +
          '<div class="farTitle"><small>Lv.' +
          num(h.lv) +
          "</small><b>" +
          h.name +
          "</b><span>" +
          h.boss +
          "</span></div>" +
          '<div class="farDrop">' +
          gearIcon({ g: c + 7, i: h.j }) +
          h.relic +
          "<span>›</span></div></button>"
        );
      })
      .join("") +
    "</div>" +
    row(
      "四域軍書 · " +
        (r.mandate < 24 ? horizons[r.mandate].name : "全篇完成") +
        "　" +
        r.mandate +
        "/24",
      btn("軍書", "mandatePanel()"),
    ) +
    roadRibbon() +
    cityLink() +
    (open
      ? ""
      : "<p>到達對應等級後，會開放野外獵場、試戰、正式討伐同掉落。</p>");
  modal(
    "atlasPanel",
    "四域風雲",
    body,
    btn("神兵譜", "relicPanel(" + c + ")") +
      btn("星海開拓", "abyssPanel()") +
      btn(open ? "推薦地點" : "首領圖鑑", "atlasDetail(" + rec + ")", true),
  );
}
function bossPortrait(h) {
  return (
    '<div class="farBattle" style="' +
    atlasScene(h) +
    '"><div class="farBackdrop"></div>' +
    atlasSprite("regent" + h.c, h.j) +
    '<div class="farTitle"><small>' +
    (horizonRegions[h.c]?.[0] || "星海") +
    "　·　Lv." +
    num(h.lv) +
    "</small><b>" +
    h.boss +
    "</b><span>" +
    h.move +
    "</span></div></div>"
  );
}
function atlasDetail(i, t = 0) {
  const h = horizons[i],
    r = p.r,
    ok = p.lv >= h.lv;
  if (!h || t < 0 || t > 2) return;
  if (atlasDetail.last !== i) menu = "switch";
  atlasDetail.last = i;
  const left = i
      ? '<button onclick="atlasDetail(' + (i - 1) + ')">‹ 上一站</button>'
      : "<span></span>",
    right =
      i < 23
        ? '<button onclick="atlasDetail(' + (i + 1) + ')">下一站 ›</button>'
        : '<button onclick="abyssPanel()">星海 ›</button>';
  let body =
    bossPortrait(h) +
    '<div class="stepThrough">' +
    left +
    "<b>" +
    h.move +
    "</b>" +
    right +
    "</div><p>" +
    h.hint +
    "</p>" +
    '<div class="farTrophy">' +
    atlasSprite("sentry" + h.c, h.j) +
    "<div><b>" +
    h.mob +
    "</b><br><small>擊殺 " +
    num(r.horizonBook[i]) +
    "　·　首領 " +
    num(r.horizonBook[i + 24]) +
    "</small></div>" +
    gearIcon({ g: h.c + 7, i: h.j }) +
    '<div><b style="color:' +
    farRoad(i)[5] +
    '">' +
    h.relic +
    "</b><br><small>" +
    slots[h.j] +
    "　·　" +
    (r.relics[i] ? "已收錄" : "未收錄") +
    "</small></div></div>" +
    (ok
      ? row(
          "野外獵場　·　" +
            (r.bossTime[h.z] > Date.now()
              ? "重生 " +
                Math.ceil((r.bossTime[h.z] - Date.now()) / 1000) +
                " 秒"
              : "首領在場") +
            "<br><small>最多再擊殺 " +
            (4 - r.farPity[i]) +
            " 次必出專裝</small>",
          "<div>" +
            btn("傳送", "travel(" + h.z + ")") +
            btn("追蹤", "seek(\'boss\'," + h.z + ")") +
            "</div>",
        )
      : "<p>野外同正式討伐要到 Lv." + h.lv + "。試戰唔會用藥，亦冇掉落。</p>") +
    '<h3>域主討伐　·　三階段</h3><div class="atlasTabs">' +
    horizonTier
      .map(
        (n, j) =>
          '<button class="' +
          (t === j ? "on" : "") +
          '" onclick="atlasDetail(' +
          i +
          "," +
          j +
          ')">' +
          n +
          "　" +
          [r.farWins, r.farHard, r.farPeak][j][i] +
          " 勝</button>",
      )
      .join("") +
    "</div><p>" +
    [
      "自動協助走位，適合熟習機制。",
      "自己走位，首領出招加快，失手三次就敗陣。專裝掉落率提高。",
      "需要親手解招，失誤三次會敗退。勝出必得專裝。",
    ][t] +
    "　首勝必出" +
    h.relic +
    "。" +
    (r.farBest[i] ? " 最快 " + (r.farBest[i] / 10).toFixed(1) + " 秒。" : "") +
    "</p>";
  modal(
    "atlasDetail",
    h.name,
    body,
    btn("四域圖錄", "atlasPanel(" + h.c + ")") +
      btn("試戰", "beginVoyage(" + i + "," + t + ",true)", false, !ok) +
      btn("正式討伐", "beginVoyage(" + i + "," + t + ")", true, !ok),
  );
}
function farReward(i, force = false, count = 1) {
  const r = p.r,
    h = horizons[i];
  r.fragments[i] += count;
  r.farPity[i]++;
  if (
    force ||
    r.farPity[i] >= 4 ||
    Math.random() < 0.22 + (W.type === "wild" && tonicOn(1) ? 0.15 : 0)
  ) {
    r.farPity[i] = 0;
    return { ...drop(h.c + 7), i: h.j };
  }
  return { ...drop(6), i: h.j };
}
function mandatePanel() {
  const r = p.r,
    i = r.mandate;
  if (i >= 24)
    return modal(
      "mandate",
      "四域歸一",
      "<p>失去嘅半邊月已經升返上天。當日失蹤嘅六名鏢師輪流駐守星門，替每一隊出海嘅人點燈。</p>" +
        row("四卷軍書完成", "全隊攻血 +12%"),
      btn("星海開拓", "abyssPanel()", true) + btn("神兵譜", "relicPanel()"),
    );
  const h = horizons[i],
    [k, n] = horizonQuests[i],
    value = Math.min(
      n,
      r.mandateActive ? (r.counts[k] || 0) - r.mandateBase : 0,
    ),
    ok = p.lv >= h.lv;
  const bossOK = r.farWins[i] + r.farHard[i] + r.farPeak[i] > 0;
  let body =
    bossPortrait(h) +
    "<h3>第 " +
    (i + 1) +
    " 封 · " +
    h.name +
    "</h3><p>" +
    h.story +
    "</p>" +
    row(
      "一　" + objectives[k] + "　" + value + "/" + n,
      btn("前往", "followMandate()", false, !r.mandateActive || value >= n),
    ) +
    row(
      "二　討伐 " + h.boss + (bossOK ? "　✓" : ""),
      btn("討伐", "atlasDetail(" + i + ")"),
    ) +
    "<p>交令可得 " +
    h.relic +
    " 對應材料 3 份、元寶 100 同 3 級經驗。每六封軍書令攻血額外提升 3%。<br>討伐紀錄會追溯。其他要求由接令後計起。</p>";
  modal(
    "mandate",
    "四域軍書　" + (i + 1) + " / 24",
    body,
    btn("圖錄", "atlasPanel(" + h.c + ")") +
      btn("練功", "trainingPanel()") +
      btn(
        !ok ? "Lv." + h.lv : r.mandateActive ? "交令" : "接令",
        "mandateAction()",
        true,
        !ok || (r.mandateActive && (!bossOK || value < n)),
      ),
  );
}
function mandateAction() {
  const r = p.r,
    i = r.mandate,
    h = horizons[i];
  if (!h || p.lv < h.lv) return;
  let [k, n] = horizonQuests[i];
  if (!r.mandateActive) {
    r.mandateBase = r.counts[k] || 0;
    r.mandateActive = true;
  } else {
    if (!(
      (r.counts[k] || 0) - r.mandateBase >= n &&
      r.farWins[i] + r.farHard[i] + r.farPeak[i] > 0
    ))
      return;
    r.fragments[i] += 3;
    p.gold += 100;
    grantLevels(3);
    r.mandate++;
    r.mandateActive = false;
    r.mandateBase = 0;
    toast("軍書交令成功 · 材料 +3　元寶 +100");
  }
  save();
  mandatePanel();
}
function followMandate() {
  const i = p.r.mandate,
    k = horizonQuests[i]?.[0];
  const go = {
    siege: siegePanel,
    trade: market,
    sanctum: sanctumPanel,
    march: marchPanel,
    cup: familyPanel,
    voyage: atlasPanel,
  };
  if (go[k]) return go[k]();
  seek(k, i + 21);
}
