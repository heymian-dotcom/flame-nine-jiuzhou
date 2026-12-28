"use strict";
// All three balances live in the character save. A storeOrder is single-use and tied
// to the current character and local day. Nothing in this shop calls a service.
const wallets = ["銅錢", "元寶", "軍餉"];
const wares = [
  [
    "行旅藥囊",
    0,
    2500,
    0,
    0,
    3,
    "pots",
    10,
    "自動練功時氣血低過 23% 會食一粒。",
  ],
  ["習武手卷", 0, 8000, 0, 0, 3, "book", 3, "練技能、提升職業熟練度。"],
  ["打磨寶石", 0, 12000, 0, 0, 4, "gem", 5, "用嚟鑲嵌、合成同接通五行。"],
  ["行腳藏圖", 0, 15000, 0, 0, 2, "clue", 1, "去懸賞尋寶，搵出埋藏嘅寶箱。"],
  ["赤晶匣", 0, 34500, 0, 0, 4, "shards", 4, "用嚟洗煉裝備或者綁定靈魂。"],
  ["武庫礦箱", 0, 6000, 0, 0, 3, "ore", 6, "打造裝備同製作家族物資。"],
  [
    "悟道丹",
    1,
    45,
    0,
    1,
    0,
    "tonic",
    0,
    "有效 30 分鐘。打怪經驗加五成，副本小怪同野外都計。",
  ],
  [
    "尋寶露",
    1,
    55,
    0,
    1,
    1,
    "tonic",
    1,
    "有效 30 分鐘。普通怪同精英掉裝機率加五成，四域野王專裝機率額外加 15 個百分點。",
  ],
  [
    "護鏢金令",
    1,
    65,
    0,
    1,
    2,
    "tonic",
    2,
    "有效 30 分鐘。皇鏢成功嘅基本銅錢獎勵增加一半，起鏢時生效。",
  ],
  [
    "星塵袋",
    1,
    40,
    0,
    1,
    4,
    "stardust",
    6,
    "用嚟提升部位星階，亦可以打造天命裝。",
  ],
  ["御獸糧", 0, 45000, 0, 1, 3, "petFeed", 4, "帶去馴獸場，餵食已捕獲嘅戰寵。"],
  [
    "七曜星印",
    1,
    75,
    0,
    1,
    5,
    "tokens",
    5,
    "用嚟喺七曜試煉祈福，或者換天命裝。",
  ],
  ["軍需補給", 2, 3, 0, 2, 3, "pots", 60, "軍醫打包金瘡藥六十粒。"],
  ["精煉靈砂", 2, 6, 0, 2, 4, "coreDust", 3, "神兵譜用嚟銘刻四域傳承。"],
  ["虎符一對", 2, 4, 0, 2, 5, "tigers", 2, "會戰操練兵陣，長期提高軍隊戰力。"],
  ["攻城木料", 2, 3, 0, 2, 3, "timber", 6, "打造同改良家族戰車。"],
  ["獸魂契", 2, 2, 0, 2, 2, "petSeal", 2, "馴獸場捕捉異獸用。"],
  ["副將兵書", 2, 4, 0, 2, 5, "fieldNotes", 2, "幫會軍校訓練隊員用。"],
  [
    "夜雨劍客",
    0,
    38000,
    1,
    3,
    0,
    "garb",
    1,
    "靛藍長衫、斗笠銀劍。使用後顯示步行外觀。",
  ],
  [
    "寒梅拂雪",
    1,
    480,
    1,
    3,
    1,
    "garb",
    2,
    "紫扇、白衣、梅花。使用後顯示步行外觀。",
  ],
  [
    "赤羽神將",
    2,
    24,
    1,
    3,
    2,
    "garb",
    3,
    "赤金長戟、烈焰披風。使用後顯示步行外觀。",
  ],
  ["雪嶺白虎", 0, 260000, 1, 3, 3, "garb", 4, "金甲白虎坐騎，保留原有騎術。"],
  ["碧玉麒麟", 1, 1580, 1, 3, 4, "garb", 5, "青玉麒麟坐騎，保留原有騎術。"],
  ["踏火烏騅", 2, 66, 1, 3, 5, "garb", 6, "烈焰戰馬坐騎，保留原有騎術。"],
  [
    "每日行囊",
    0,
    0,
    1,
    4,
    3,
    "bonus",
    1,
    "每日一次。金瘡藥 10、元寶 8 同獸魂契 1。",
  ],
  ["今日精選", 0, 3600, 2, 4, 4, "gem", 5, "每日限購兩份，每份五粒寶石。"],
  [
    "行軍特供",
    1,
    15,
    2,
    4,
    0,
    "tonic",
    0,
    "每日限購兩粒。悟道丹一粒，使用後打怪經驗加五成，維持 30 分鐘。",
  ],
  [
    "兵部犒賞",
    2,
    1,
    2,
    4,
    5,
    "fieldNotes",
    2,
    "每日限購兩份，每份兩本副將兵書。",
  ],
  [
    "保色令",
    0,
    125000,
    0,
    5,
    2,
    "wayWrits",
    1,
    "鏢局揀下一趟使用，確保起鏢至少碧翠。",
  ],
  [
    "護符砂",
    0,
    380000,
    6,
    5,
    4,
    "charmDust",
    6,
    "用嚟喺護符匣提升已收服嘅生肖護符。",
  ],
  [
    "名匠精鋼",
    0,
    1750000,
    4,
    5,
    3,
    "fineIngot",
    3,
    "用嚟為十二件王都名器淬火。亦可以直接去王都挑戰守將。",
  ],
  [
    "玉筆金墨",
    1,
    380,
    4,
    5,
    0,
    "runeInk",
    2,
    "用嚟重寫王都名器銘文。打守將都可以攞到。",
  ],
  [
    "行軍大箱",
    0,
    2850000,
    3,
    5,
    5,
    "warSupplies",
    10,
    "十國戰事派兵用嘅軍糧。每次出戰自動用最多五份。",
  ],
  [
    "儲備軍械",
    0,
    6400000,
    2,
    5,
    1,
    "tigers",
    12,
    "一箱十二枚虎符，訓練士兵同開放高級軍陣。",
  ],
  [
    "良種袋",
    0,
    2850,
    0,
    6,
    1,
    "foundSeeds",
    4,
    "可播種任何已解鎖作物。護鏢亦可以取得。",
  ],
  [
    "花田肥料",
    0,
    6400,
    0,
    6,
    2,
    "compost",
    3,
    "淋水後再施肥，可以提早收成同增加產量。",
  ],
  [
    "甘霖玉露",
    1,
    38,
    5,
    6,
    0,
    "rainDrops",
    1,
    "作物即時成熟，或者令育獸院嘅獸卵孵化。",
  ],
  [
    "育獸石",
    2,
    5,
    3,
    6,
    3,
    "trailSoul",
    3,
    "育獸院培養二代異獸。家族首領同繁育亦會送。",
  ],
  [
    "山靈果",
    0,
    96800,
    3,
    6,
    4,
    "rareFruit",
    1,
    "培育高資質幼獸，或者增加家族神卵三十點靈氣。",
  ],
  [
    "御獸糧包",
    0,
    265000,
    0,
    6,
    5,
    "petFeed",
    30,
    "培養異獸或者配對用嘅飼料。金穗米亦可以換寵糧。",
  ],
  [
    "擴倉圖則",
    0,
    365000,
    0,
    7,
    0,
    "storeUnits",
    1,
    "永久擴建藏兵閣三十格。最多擴建八次，合共三百六十格。",
  ],
  [
    "雲海星砂",
    0,
    188000,
    4,
    7,
    1,
    "airDust",
    10,
    "御劍台用嚟修習輕功、強化飛劍。雲上六關都會掉。",
  ],
  [
    "照影月華",
    1,
    180,
    2,
    7,
    2,
    "moonInk",
    3,
    "元神雙修時用嚟強化合擊同雙修。元神升階都會得到。",
  ],
  ["同袍令", 2, 3, 6, 7, 3, "tokenOath", 2, "結拜之後，遇險用嚟請同袍支援。"],
  [
    "心意花束",
    0,
    42000,
    6,
    7,
    4,
    "flowers",
    2,
    "寄畀有交情嘅副將進一步增進情誼。",
  ],
  [
    "演武木樁",
    0,
    56500,
    3,
    7,
    5,
    "practicePosts",
    1,
    "交畀替身練功，練成後取回修行獎勵。",
  ],
  [
    "織星靈絲",
    0,
    92000000,
    5,
    8,
    0,
    "huntThread",
    18,
    "強化同升品異獸披風用。每次巡獵成功亦有靈絲，披風要親自打返嚟。",
  ],
  [
    "虎賁印石",
    2,
    78,
    6,
    8,
    1,
    "fieldPoints",
    6,
    "用嚟喺兵符台精煉兵符。攻陷十國戰圖城池亦可以取得。",
  ],
  [
    "山海精氣瓶",
    0,
    78000000,
    4,
    8,
    2,
    "riftEcho",
    15,
    "山海行強化珍器同傳承用。擊退山海守主會獲得精氣。",
  ],
  [
    "百鍊令匣",
    1,
    1250,
    3,
    8,
    3,
    "orderMoney",
    36,
    "訂製指定部位、指定詞條嘅裝備。仍然要完成對應嘅等級同戰績條件。",
  ],
  [
    "明月寶鑒",
    0,
    125000000,
    3,
    8,
    4,
    "moonInk",
    18,
    "元神成形之後，帶去照影池修煉合擊。亦可以透過雙修取得月華。",
  ],
  [
    "星帆圖卷",
    1,
    1880,
    3,
    8,
    5,
    "voidMark",
    12,
    "星海開拓嘅虛天砂。開船探險同擊退航線首領亦可以取得。",
  ],
  [
    "竹隱長弓",
    0,
    280000000,
    1,
    9,
    0,
    "garb",
    7,
    "翡翠長弓，青竹金袍。永久步行外觀，技能同數值不變。",
  ],
  [
    "霜河劍影",
    1,
    22000,
    1,
    9,
    1,
    "garb",
    8,
    "銀藍輕甲，雪緞飄風。永久步行外觀，保留你嘅原有招式。",
  ],
  [
    "神策上將",
    2,
    560,
    1,
    9,
    2,
    "garb",
    9,
    "丹盔金甲，手執長刀。永久步行外觀。",
  ],
  [
    "金角赤鹿",
    0,
    820000000,
    1,
    9,
    3,
    "garb",
    10,
    "赤甲騎士同金角神鹿。永久騎乘外觀，沿用原有騎術。",
  ],
  [
    "紫翼夜豹",
    1,
    55000,
    1,
    9,
    4,
    "garb",
    11,
    "夜行術士騎住紫翼玄豹。永久騎乘外觀，沿用原有騎術。",
  ],
  [
    "鳳凰于飛",
    2,
    1200,
    1,
    9,
    5,
    "garb",
    12,
    "白袍騎士乘住金焰鳳凰。永久騎乘外觀，沿用原有騎術。",
  ],
  [
    "萬用精鋼",
    0,
    7200000,
    3,
    10,
    0,
    "universalSteel",
    6,
    "淬鍊坊缺少部位鋼時自動補足。亦可以直接熔煉行囊裝備。",
  ],
  [
    "冷光燈髓",
    2,
    76,
    5,
    10,
    1,
    "labSoul",
    9,
    "十二地宮嘅燈紋材料。完成迷宮同開匣亦會得到，未收錄嘅圖譜需要自己打。",
  ],
  [
    "開疆印",
    1,
    1330,
    4,
    10,
    2,
    "outStamp",
    5,
    "開疆營地升級同強化用。每段前哨、深入、決戰都會派。",
  ],
  [
    "萬用鋼大匣",
    0,
    690000000,
    4,
    10,
    3,
    "universalSteel",
    30,
    "一匣三十份，供六個部位使用。保留銅錢支付淬鍊費。",
  ],
  [
    "長明燈盞",
    0,
    468000000,
    5,
    10,
    4,
    "labSoul",
    32,
    "十二地宮打贏宮主後可以用燈髓升級對應秘寶嘅燈紋。",
  ],
  [
    "開疆印寶盒",
    0,
    455000000,
    3,
    10,
    5,
    "outStamp",
    22,
    "開疆印用喺營地同裝備。唔會取代地區進軍條件。",
  ],
].map(([name, coin, price, limit, group, art, kind, n, info], i) => ({
  name,
  coin,
  price,
  limit,
  group,
  art,
  kind,
  n,
  info,
  i,
}));
const mallTabs = [
  "補給",
  "奇珍",
  "軍需",
  "外觀",
  "每日",
  "珍藏",
  "田莊",
  "江湖",
  "匠材",
  "錦衣",
  "淬鍊",
];
function mallDefaults() {
  return {
    dailyBuys: Array(wares.length).fill(0),
    wardrobe: Array(12).fill(0),
    outfit: 0,
    skinMount: 0,
    tonics: [0, 0, 0],
    tonicEnd: [0, 0, 0],
    debits: Array(60).fill(0),
    spent: [0, 0, 0],
    fineIngot: 0,
    runeInk: 0,
    petSeal: 3,
    petFeed: 6,
    timber: 0,
    fieldNotes: 0,
    shopTotal: 0,
  };
}
function readMall(r, old) {
  if (Array.isArray(old.dailyBuys))
    r.dailyBuys = wares.map((_, i) =>
      Number.isSafeInteger(old.dailyBuys[i]) && old.dailyBuys[i] > 0
        ? old.dailyBuys[i]
        : 0,
    );
  if (Array.isArray(old.wardrobe))
    r.wardrobe = Array.from({ length: 12 }, (_, i) =>
      Number(old.wardrobe[i] === 1),
    );
  if (![1, 2, 3, 7, 8, 9].includes(r.outfit)) r.outfit = 0;
  if (![1, 2, 3, 7, 8, 9].includes(r.skinMount)) r.skinMount = 0;
  if (!r.wardrobe[r.outfit - 1]) r.outfit = 0;
  if (!r.wardrobe[r.skinMount + 2]) r.skinMount = 0;
  if (!Object.hasOwn(old, "warCash"))
    r.warCash = Math.min(240, Math.floor((r.merit || 0) / 6));
}
function wallet(k) {
  return k === 0 ? p.cash : k === 1 ? p.gold : p.r.warCash;
}
function moneyLine() {
  return (
    '<div class="finance">' +
    wallets
      .map(
        (label, k) =>
          "<span>" +
          (k === 2
            ? atlasSprite("provisions0", 5, "icon")
            : icon(k === 0 ? 7 : 6)) +
          num(wallet(k)) +
          " <small>" +
          label +
          "</small></span>",
      )
      .join("") +
    "</div>"
  );
}
function coinTag(a, quantity = 1) {
  return nationPrice(a) ? num(nationPrice(a) * quantity) + " " + wallets[a.coin] : "免費領取";
}
function balanceName(a) {
  return a.kind === "garb"
    ? "永久"
    : a.kind === "tonic"
      ? "× 1"
      : a.kind === "bonus"
        ? "每日"
        : "× " + a.n;
}
function vendorIcon(w) {
  return atlasSprite(
    w.group === 10
      ? "forgeGoods0"
      : w.group === 9
        ? "finery1"
        : w.group === 8
          ? "nobleGoods0"
          : w.group === 7
            ? "guildgoods0"
            : w.group === 6
              ? w.i === 38
                ? "crops0"
                : "farmKit0"
              : w.kind === "garb"
                ? "finery0"
                : "provisions0",
    w.art,
    "waresIcon",
  );
}
function mallStock(a) {
  if (a.kind === "storeUnits") return Math.max(0, 8 - p.r.storeUnits);
  if (a.kind === "garb") return p.r.wardrobe[a.n - 1] ? 0 : 1;
  if (!a.limit) return 99;
  return Math.max(0, a.limit - p.r.dailyBuys[a.i]);
}
function shopBanner() {
  return '<div class="shopBanner"><div><b>萬寶樓</b><span>銅錢・元寶・軍餉</span><small>全部喺遊戲入面賺取</small></div></div>';
}
let storeOrder = null,
  lastShelf = 0,
  quoteNo = 0;
function mall(tab = 0) {
  if (!mallTabs[tab]) return;
  if (menu !== "mall" || lastShelf !== tab) menu = "switch";
  storeOrder = null;
  lastShelf = tab;
  today();
  let body =
    shopBanner() +
    (fortune7().discount?"<div class=stdHint>"+country()+"國民優惠 · 已減 "+fortune7().discount+"%，結帳照標價。</div>":"")+
    ((tab===3||tab===9)?gearLine7():"")+
    moneyLine() +
    atlasTabs(mallTabs, tab, "mall") +
    '<div class="shelf">' +
    wares
      .filter((a) => a.group === tab)
      .map((a) => {
        const owned = a.kind === "garb" && !mallStock(a),
          left = mallStock(a);
        return (
          '<button class="sale ' +
          (owned ? "owned" : "") +
          '" onclick="' +
          (owned ? "wearLook(" + a.n + ")" : "orderItem(" + a.i + ")") +
          '" ' +
          (!owned && !left ? "disabled" : "") +
          ">" +
          vendorIcon(a) +
          "<div><b>" +
          a.name +
          "</b><small>" +
          balanceName(a) +
          (a.limit && a.kind !== "garb" ? " · 餘 " + left : "") +
          "</small></div><span>" +
          (owned
            ? wearing(a.n)
              ? "穿戴中"
              : "穿戴"
            : !left
              ? a.kind === "storeUnits"
                ? "已擴滿"
                : "今日已售完"
              : coinTag(a)) +
          "</span></button>"
        );
      })
      .join("") +
    "</div>" +
    "<p>" +
    [
      "藥品同材料會直接存入角色。",
      "藥丹會放入百寶袋，想用先開。",
      "軍餉由押鏢、國戰、會戰同敵境行動賺取，消費唔影響軍階。",
      "購買一次，永久保留。外觀唔改職業同裝備數值。",
      "本地午夜更新，每日行囊可以免費領一次。",
      "精鋼、金墨喺後期淬煉名器用。未有名器都可以留低先。",
      "田莊可以種植、繁育、養家族王。做活動同收成亦有農資。",
      "擴倉即時生效。星砂、月華亦可以喺御劍同元神雙修獲得。",
      "巡獵、十國戰圖、山海、百鍊同星海嘅額外材料。裝備本身要經任務或戰鬥解鎖。",
      "錦衣同坐騎買入一次就永久保留，可以喺百寶袋隨時轉換。",
      "所有物資都可以喺遊戲內搵到。買入只用銅錢、元寶或者軍餉。",
    ][tab] +
    "</p>";
  modal(
    "mall",
    "九州商城",
    body +
      (tab === 10
        ? smithLink() +
          row(
            "開疆同地宮",
            btn("開疆圖譜", "outGallery()") +
              btn("地宮秘寶", "labCollection()"),
          )
        : "") +
      exchangeLink() +
      (tab === 8
        ? row(
            "圖譜同強化",
            btn("異獸披風", "huntAlbum()") +
              btn("兵符台", "fieldHall()") +
              btn("山海珍器", "riftTreasury()"),
          )
        : "") +
      (tab === 7
        ? lockerLink() +
          row(
            "御劍台與照影池",
            btn("御劍台", "swordHall()") + btn("元神雙修", "mirrorPanel()"),
          ) +
          row(
            "同袍同替身",
            btn("結拜", "oathPanel()") +
              btn("信箱", "courier()") +
              btn("替身", "drillDesk()"),
          )
        : "") +
      orderSummary(),
    btn("貨幣來源", "fundsPanel()") +
      btn("帳簿", "ledgerPanel()") +
      btn("百寶袋", "satchel()", true),
  );
}
function orderItem(id, qty = 1) {
  today();
  const a = wares[id];
  if (!a || !Number.isInteger(qty) || qty < 1 || !mallStock(a)) return;
  const n = Math.min(qty, mallStock(a)),
    cost = nationPrice(a) * n,
    m = wallet(a.coin),
    can = m >= cost;
  storeOrder = { id, n, cost, num: ++quoteNo, player: p, day: p.r.day };
  let body =
    moneyLine() +
    '<div class="receipt">' +
    vendorIcon(a) +
    "<div><b>" +
    a.name +
    "　" +
    balanceName(a) +
    "</b><p>" +
    a.info +
    "</p></div></div>" +
    row("單價", coinTag(a));
  if (mallStock(a) > 1)
    body +=
      '<div class="units">' +
      btn("−", "orderItem(" + id + "," + (n - 1) + ")", false, n <= 1) +
      "<strong>" +
      n +
      " 份</strong>" +
      btn(
        "＋",
        "orderItem(" + id + "," + (n + 1) + ")",
        false,
        n >= mallStock(a),
      ) +
      btn(
        "＋10",
        "orderItem(" + id + "," + (n + 10) + ")",
        false,
        n >= mallStock(a),
      ) +
      btn(
        "最多",
        "orderItem(" +
          id +
          "," +
          Math.max(1, Math.min(mallStock(a), Math.floor(m / nationPrice(a)))) +
          ")",
      ) +
      "</div>";
  body +=
    row("合計　" + n + " 份", "<b>" + coinTag(a, n) + "</b>") +
    row(
      can ? "交易後結餘" : "尚欠",
      num(Math.abs(m - cost)) + " " + wallets[a.coin],
    ) +
    "<p>" +
    (a.kind === "tonic"
      ? "購入後到百寶袋使用。"
      : a.kind === "garb"
        ? "買入即刻穿戴，可以喺百寶袋換返原裝。"
        : "付款後即時入袋，帳簿可以查返紀錄。") +
    "</p>";
  modal(
    "order",
    "核對貨單",
    body,
    btn("返回", "mall(" + a.group + ")") +
      btn("貨幣來源", "fundsPanel()") +
      btn(
        cost ? "確認購買" : "領取",
        "confirmOrder(" + storeOrder.num + ")",
        true,
        !can,
      ),
  );
}
function confirmOrder(numRef) {
  const q = storeOrder;
  if (!q || menu !== "order" || q.num !== numRef || q.player !== p) return;
  storeOrder = null;
  today();
  const a = wares[q.id],
    n = q.n,
    r = p.r;
  if (
    q.day !== r.day ||
    n < 1 ||
    n > mallStock(a) ||
    wallet(a.coin) < q.cost ||
    q.cost !== nationPrice(a) * n
  ) {
    mall(a.group);
    toast("貨單已更新，請重新揀選");
    return;
  }
  if (a.coin === 0) p.cash -= q.cost;
  else if (a.coin === 1) p.gold -= q.cost;
  else r.warCash -= q.cost;
  r.spent[a.coin] += q.cost;
  r.dailyBuys[a.i] += n;
  r.shopTotal++;
  r.debits = [
    r.day,
    a.i,
    n,
    a.coin,
    q.cost,
    wallet(a.coin),
    ...r.debits.slice(0, 54),
  ];
  if (a.kind === "bonus") {
    r.pots += 10;
    p.gold += 8;
    r.petSeal++;
  } else if (a.kind === "tonic") r.tonics[a.n] += n;
  else if (a.kind === "garb") {
    r.wardrobe[a.n - 1] = 1;
    setLook(a.n);
  } else {
    r[a.kind] += a.n * n;
    if (a.kind === "orderMoney") {
      r.orderLifetime += a.n * n;
      r.orderKinds[2] += a.n * n;
    }
  }
  save();
  tone(680, 1470, 0.23);
  W.dirty = true;
  modal(
    "purchase",
    q.cost ? "銀貨兩訖" : "領取成功",
    moneyLine() +
      '<div class="receipt">' +
      vendorIcon(a) +
      "<div><b>" +
      a.name +
      " × " +
      n +
      " 份</b><p>" +
      a.info +
      "</p></div></div>" +
      row(
        "已付　" + coinTag(a, n),
        "餘 " + num(wallet(a.coin)) + " " + wallets[a.coin],
      ) +
      "<p>" +
      (a.kind === "tonic"
        ? "物品已放入百寶袋，使用後開始計時。"
        : a.kind === "garb"
          ? "你已換上新外觀。"
          : "物品已存入角色。") +
      "</p>",
    btn("繼續購物", "mall(" + a.group + ")") +
      btn("百寶袋", "satchel()", true) +
      btn("回江湖", "closePanel()"),
  );
}
function isRidingGarb(n) {
  return n > 0 && (n - 1) % 6 >= 3;
}
function wearing(n) {
  const r = p.r;
  if(r.bRegalia)return false;
  return isRidingGarb(n)
    ? r.mounted && r.skinMount === n - 3
    : !r.mounted && r.outfit === n;
}
function activeLook() {
  const r = p.r;
  return r.bRegalia?0:r.mounted ? (r.skinMount ? r.skinMount + 3 : 0) : r.outfit;
}
function setLook(n) {
  const r = p.r;
  if(!n||r.wardrobe[n-1])r.bRegalia=0;
  if (r.mirrorOpen && r.mirrorSide) r.echoShown = false;
  if (r.airEnabled) r.airEnabled = false;
  if (n === 0) {
    r.skinMount = r.outfit = 0;
    r.mounted = !!r.horse;
    return;
  }
  if (!r.wardrobe[n - 1]) return;
  if (!isRidingGarb(n)) {
    r.outfit = n;
    r.mounted = false;
  } else {
    equipRide80("garb",n);
  }
  worldArt(n > 6 ? "finery1" : "finery0");
}
function wearLook(n) {
  if (n && !p.r.wardrobe[n - 1]) return;
  setLook(n);
  save();
  satchel();
  toast(
    n
      ? "已換上 " + wares.find((a) => a.kind === "garb" && a.n === n).name
      : "已換返原有外觀",
  );
}
function drawLook(context, n, face, w) {
  const pic = worldArt(n > 6 ? "finery1" : "finery0");
  if (!pic.naturalWidth) return;
  let k = (n - 1) % 6,
    size = pic.naturalWidth / 3,
    hs = pic.naturalHeight / 2;
  context.save();
  if (face > 0) context.scale(-1, 1);
  context.drawImage(
    pic,
    (k % 3) * size + 2,
    Math.floor(k / 3) * hs + 2,
    size - 4,
    hs - 4,
    -w / 2,
    -w,
    w,
    w,
  );
  context.restore();
}
function tonicSeconds(k) {
  return Math.max(0, p.r.tonicEnd[k] - Math.floor(p.r.minutes * 60));
}
function tonicOn(k) {
  return tonicSeconds(k) > 0;
}
function useTonic(k) {
  const r = p.r;
  if (!r.tonics[k]) return;
  r.tonics[k]--;
  r.tonicEnd[k] = Math.max(r.tonicEnd[k], Math.floor(r.minutes * 60)) + 1800;
  save();
  satchel();
  toast(wares[6 + k].name + " · 加時 30 分鐘");
}
function bonusHud() {
  const t = [0, 1, 2]
    .filter(tonicOn)
    .map(
      (i) => wares[6 + i].name + " " + Math.ceil(tonicSeconds(i) / 60) + "分",
    );
  if (p.r.warInspire > 60 * p.r.minutes)
    t.push(
      "得勝 " + Math.ceil((p.r.warInspire - 60 * p.r.minutes) / 60) + "分",
    );
  const food = p.r.mealEnd.filter((a, i) => mealOn(i)).length;
  if (food) t.push("開席 ×" + food);
  return t.join(" · ");
}
function satchel() {
  const r = p.r;
  let body =
    (r.warInspire > 60 * r.minutes
      ? row(
          "得勝令 · 野外經驗 +20%",
          "餘 " + Math.ceil((r.warInspire - 60 * r.minutes) / 60) + " 分鐘",
        )
      : "") +
    "<p>增益藥丹每份 30 分鐘，使用多份會延長。打開選單、關閉遊戲或瀏覽器分頁隱藏期間唔計時。</p>" +
    wares
      .slice(6, 9)
      .map((a, k) =>
        row(
          '<div class="goodRow">' +
            vendorIcon(a) +
            "<div>" +
            a.name +
            " × " +
            num(r.tonics[k]) +
            "<br><small>" +
            (tonicOn(k)
              ? "剩餘 " + Math.ceil(tonicSeconds(k) / 60) + " 分鐘"
              : "未啟用") +
            "</small></div></div>",
          btn("使用", "useTonic(" + k + ")", true, !r.tonics[k]),
        ),
      )
      .join("") +
    "<h3>衣櫥同坐騎</h3>"+row(steedLine80(),btn("本騎","worldPanel(\'team\')"))+'<div class="shelf">' +
    wares
      .filter((a) => a.kind === "garb" && r.wardrobe[a.n - 1])
      .map(
        (a) =>
          '<button class="sale" onclick="wearLook(' +
          a.n +
          ')">' +
          vendorIcon(a) +
          "<div><b>" +
          a.name +
          "</b><small>" +
          (wearing(a.n) ? "穿戴中" : "點擊穿戴") +
          "</small></div></button>",
      )
      .join("") +
    "</div>" +
    row(
      "已收集 " + r.wardrobe.filter(Boolean).length + " / 12 件外觀",
      btn("換返原裝", "wearLook(0)"),
    ) +
    '<h3>隨身物資</h3><div class="stashGrid">' +
    [
      ["金瘡藥", r.pots],
      ["秘笈", r.book],
      ["寶石", r.gem],
      ["赤晶", r.shards],
      ["晶礦", r.ore],
      ["草藥", r.herb],
      ["藏寶圖", r.clue],
      ["星塵", r.stardust],
      ["靈砂", r.coreDust],
      ["虎符", r.tigers],
      ["獸魂契", r.petSeal],
      ["御獸糧", r.petFeed],
      ["木料", r.timber],
      ["副將兵書", r.fieldNotes],
      ["星印", r.tokens],
      ["護符砂", r.charmDust],
      ["保色令", r.wayWrits],
      ["軍糧", r.warSupplies],
      ["名匠精鋼", r.fineIngot],
      ["玉筆金墨", r.runeInk],
      ["星砂", r.airDust],
      ["月華", r.moonInk],
      ["同袍令", r.tokenOath],
      ["心意花束", r.flowers],
      ["演武木樁", r.practicePosts],
      ["百鍊令", r.orderMoney],
      ["靈絲", r.huntThread],
      ["印石", r.fieldPoints],
      ["山海精氣", r.riftEcho],
      ["虛天砂", r.voidMark],
    ]
      .map(([n, v]) => "<span>" + n + " <b>" + num(v) + "</b></span>")
      .join("") +
    "</div>";
  modal(
    "satchel",
    "百寶袋",
    body,
    btn("商城", "mall(" + lastShelf + ")") +
      btn("裝備", "panel('bag')") +
      btn("工坊", "worldPanel('work')"),
  );
}
function ledgerPanel() {
  const r = p.r;
  let body =
    moneyLine() +
    row("成交 " + num(r.shopTotal) + " 單", "最近十筆紀錄") +
    "<p>累計消費　" +
    r.spent.map((x, i) => num(x) + " " + wallets[i]).join("　") +
    "</p>";
  for (let i = 0; i < 60; i += 6) {
    const [day, id, n, k, cost, left] = r.debits.slice(i, i + 6),
      a = wares[id];
    if (!a || !day || !n || !wallets[k]) continue;
    body += row(
      "<b>" +
        a.name +
        " × " +
        n +
        " 份</b><br><small>" +
        Math.floor(day / 10000) +
        " / " +
        (Math.floor(day / 100) % 100) +
        " / " +
        (day % 100) +
        "</small>",
      "<div>" +
        (cost ? "−" + num(cost) + " " + wallets[k] : "免費領取") +
        "<br><small>結餘 " +
        num(left) +
        "</small></div>",
    );
  }
  if (!r.shopTotal) body += "<p>未有購買紀錄。</p>";
  modal(
    "ledger",
    "萬寶帳簿",
    body,
    btn("回商城", "mall(" + lastShelf + ")") + btn("百寶袋", "satchel()"),
  );
}
function fundsPanel() {
  const body =
    moneyLine() +
    row(
      "銅錢<br><small>完成押鏢、擺檔、打怪同回收舊裝。</small>",
      btn("押鏢", "camp(1)"),
    ) +
    row(
      "元寶<br><small>領每日行囊、完成任務、打王同過副本。</small>",
      btn("每日", "worldPanel('day')"),
    ) +
    row(
      "軍餉<br><small>國戰 +4　皇鏢 +2　王城會戰另加 8<br>刺探、搬磚各 +1，奪城同守衛王都 +5。</small>",
      btn("國戰", "standardHub()"),
    ) +
    "<p>商城只收遊戲入面賺返嚟嘅貨幣。軍功照樣累積，買嘢只扣軍餉。舊存檔按原有軍功補發首筆軍餉，最多 240。</p>";
  modal(
    "funds",
    "貨幣來源",
    body,
    btn("商城", "mall(" + lastShelf + ")") +
      btn("敵境", "worldPanel('border')") +
      btn("市集", "market()"),
  );
}
const payTable = {
  war: 4,
  cart: 2,
  siege: 8,
  spy: 1,
  brick: 1,
  guildwar: 5,
  defence: 5,
  familyCart: 3,
};
function salaryFor(k, n) {
  const pay = payTable[k];
  if (pay) {
    p.r.warCash += pay * n;
    note("軍餉 +" + pay * n, "#ffe197");
  }
}
