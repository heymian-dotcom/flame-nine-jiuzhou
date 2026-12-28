"use strict";
// The trading house deals in actual items. Commissioned and listed gear is
// held outside inventory until the player settles the corresponding receipt.
const agentRates = [
  ["齊掌櫃", "即售", 0, 10],
  ["霍三娘", "快銷", 120, 18],
  ["高老闆", "本地", 420, 26],
  ["白二爺", "遠銷", 900, 35],
  ["常行商", "皇商", 1800, 43],
];
function exchangeDefaults() {
  return {
    consign: Array(45).fill(0),
    consignNo: 0,
    buyLots: 0,
    marketDate: 0,
    marketLevel: 1,
    marketSold: 0,
    consignRevenue: 0,
    consignCost: 0,
    consignQty: 0,
    consignPaid: 0,
    buyList: Array(24).fill(0),
    receiptBook: Array(60).fill(0),
    metalDust: Array(6).fill(0),
    masterForge: Array(6).fill(0),
    artisanMark: Array(6).fill(0),
    smeltCount: 0,
    worksCost: 0,
    masterRank: 0,
    universalSteel: 0,
  };
}
function readExchange(r) {
  r.consign = r.consign.slice(0, 45);
  r.buyList = r.buyList.slice(0, 24);
  r.receiptBook = r.receiptBook.slice(0, 60);
  for (const [key, len] of [
    ["consign", 9],
    ["buyList", 8],
  ]) {
    let arr = r[key];
    for (let i = 0; i < arr.length; i += len) {
      if (!arr[i]) continue;
      const a = {
        g: arr[i + 1],
        i: arr[i + 2],
        l: arr[i + 3],
        mod: arr[i + 4] ? arr[i + 4] - 1 : null,
      };
      if (
        !depotValid(a) ||
        !arr[i + 5] ||
        arr[i + 7] >= 10 ||
        arr[i + 6] > r.minutes * 60 + 3800
      )
        arr.fill(0, i, i + len);
    }
  }
  r.masterForge = r.masterForge.slice(0, 6).map((a) => Math.min(24, a));
  r.artisanMark = r.artisanMark
    .slice(0, 6)
    .map((a, i) => (r.masterForge[i] >= 3 ? Math.min(3, a) : 0));
  r.metalDust = r.metalDust.slice(0, 6);
  r.marketSold &= 63;
  r.marketLevel = Math.max(1, r.marketLevel);
}
function shopTick() {
  return Math.floor(p.r.minutes * 60);
}
function quoteValue(a) {
  // Offer prices are bounded. Even the best export sale after a rise in local
  // demand earns less than an identical item would cost in the cheapest shop.
  return Math.min(
    9e13,
    Math.round(
      1250 +
        a.l *
          (145 + 5.4 * a.g ** 3) *
          (a.mod === 3 ? 1.1 : a.mod === 1 ? 1.05 : 1),
    ),
  );
}
function regionalTaste(a) {
  const r = p.r;
  let list = states.map((q) => {
    const policy = q.i === r.origin ? 5 : q.i + 1 === r.allyCountry ? 6 : 0;
    const match = (q.i * 7 + r.day + q.name.length) % 6 === a.i;
    const rate =
      policy +
      (match ? 12 : 0) +
      Math.floor((10 - nationRank(q.i)) * 0.63) +
      ((r.day * 3 + q.i * 7 + a.g * 5) % 8);
    return { country: q.i, rate, match };
  });
  return list.sort((a, b) => b.rate - a.rate)[0];
}
function moneyLong(n) {
  return Math.abs(n) >= 1e7 ? Math.round(n).toLocaleString("en-US") : num(n);
}
function salesClock(t) {
  return t <= 0
    ? "可以交收"
    : t >= 60
      ? Math.floor(t / 60) + " 分 " + (t % 60) + " 秒"
      : t + " 秒";
}
function rackInfo(kind, k) {
  const r = p.r,
    n = kind ? 8 : 9,
    d = (kind ? r.buyList : r.consign).slice(n * k, n * k + n);
  if (!d[0]) return null;
  const [id, g, i, l, m, cost, when, territory, note] = d;
  return {
    id,
    a: { g, i, l, mod: m ? m - 1 : null },
    cost,
    territory,
    note,
    k,
    time: Math.max(0, when - shopTick()),
  };
}
function rackSlots(kind) {
  return Array.from({ length: kind ? 3 : 5 }, (_, k) => rackInfo(kind, k));
}
function registerSale(kind, a, cost, territory, delay, mark = 0) {
  const r = p.r,
    base = kind ? 8 : 9,
    arr = kind ? r.buyList : r.consign,
    slot = rackSlots(kind).indexOf(null);
  if (slot < 0) return false;
  const entry = [
    ++r.consignNo,
    a.g,
    a.i,
    a.l,
    (a.mod ?? -1) + 1,
    cost,
    shopTick() + delay,
    territory,
    mark,
  ];
  arr.splice(base * slot, base, ...entry.slice(0, base));
  return true;
}
function logExchange(k, a, cost, region) {
  const r = p.r;
  r.receiptBook = [
    r.day,
    k,
    a.g,
    a.i,
    cost,
    region,
    ...r.receiptBook.slice(0, 54),
  ];
}
function demandValue(a, j, taste = regionalTaste(a)) {
  return Math.ceil(
    (quoteValue(a) * agentRates[j][3] * (100 + taste.rate)) / 10000,
  );
}
function tradeDue() {
  return rackSlots(0)
    .concat(rackSlots(1))
    .filter((q) => q && q.time === 0).length;
}
function exchangeLink() {
  const n = tradeDue();
  return row(
    "寄賣行　·　" + (n ? n + " 宗可以交收" : "銅錢買入、寄賣裝備"),
    btn("寄賣行", "tradeHouse(" + (n ? 2 : 0) + ")", n > 0),
  );
}
function marketDay() {
  today();
  const r = p.r;
  if (r.marketDate === r.day) return;
  r.marketSold = 0;
  r.marketDate = r.day;
  r.marketLevel = p.lv;
  save();
}
function showcase() {
  const r = p.r;
  const a = Array.from({ length: 120 }, (_, j) => orderGear(j)).filter(
    (q) => q.open,
  );
  const available = slots.map((_, k) =>
    a.filter((q) => q.a.i === k).sort((x, y) => y.a.g - x.a.g),
  );
  return slots.map((_, i) => {
    const f = labRand((r.marketDate + i * 73) * 173),
      group = available[i];
    const q = group[Math.floor(f(Math.min(3, group.length)))];
    const g = { i, l: p.lv, g: q?.a.g || 3, mod: Math.floor(f(4)) };
    const state = Math.floor(f(10)),
      discount = 68 + Math.floor(f(21));
    return {
      a: g,
      price: Math.ceil((quoteValue(g) * discount) / 100),
      state,
      discount,
      sold: !!(r.marketSold & (1 << i)),
    };
  });
}
function marketPreview(a, tag = "") {
  return (
    '<div class="goodRow">' +
    gearIcon(a) +
    '<div><b style="color:' +
    colors[a.g] +
    '">' +
    gearTitle(a) +
    "</b><br><small>Lv." +
    num(a.l) +
    "　" +
    (a.mod == null ? "" : affixName(a)) +
    (tag ? "<br>" + tag : "") +
    "</small></div></div>"
  );
}
let tradeQuote = null,
  marketTicket = 0;
function exchangeInspect(id, offer = -1) {
  marketDay();
  if (
    (offer >= 0 && (offer > 5 || !Number.isInteger(offer))) ||
    (offer < 0 && (!Number.isInteger(id) || id < 0 || id >= 120))
  )
    return;
  const r = p.r,
    q = offer >= 0 ? showcase()[offer] : null,
    z = offer < 0 ? orderGear(id) : null;
  if (q?.sold || (z && !z.open)) return tradeHouse();
  const a = q ? q.a : { ...z.a },
    market = q ? q.state : regionalTaste(a).country;
  const cost = q ? q.price : Math.ceil(quoteValue(a) * 1.16),
    rush = q ? cost : Math.ceil(cost * 1.38);
  const minute = q ? 0 : 10;
  tradeQuote = {
    a,
    cost,
    rush,
    offer,
    id,
    market,
    minute,
    p,
    day: r.day,
    ref: ++marketTicket,
  };
  let compare = p.gear.slice();
  compare[a.i] = a;
  const delta = attrs(compare).power - attrs().power;
  const body =
    '<div class="compare">' +
    item(p.gear[a.i], "", "穿戴中") +
    item(a, "", q ? "現貨" : "訂製") +
    "</div>" +
    row(
      gearTitle(a) + "　" + affixName(a),
      "戰力 " + (delta < 0 ? "" : "+") + num(delta),
    ) +
    row("銅錢結餘", moneyLong(p.cash)) +
    row(
      states[market].city +
        "　·　" +
        (q ? "現貨" : "交貨要 " + minute + " 分鐘"),
      moneyLong(cost),
    ) +
    (q ? "" : row("加急　·　立即交貨", moneyLong(rush))) +
    "<p>只用遊戲內銅錢。確認時一次過付款，訂貨只計遊玩時間，之後喺「交收」領取。交貨係上面嗰件裝備，唔會自動穿戴。行囊滿咗會存入藏兵閣，兩邊都冇位就要先騰出空位。</p>";
  modal(
    "tradeQuote",
    q ? "驗貨" : "訂造 · " + gearTitle(a),
    body,
    btn("返回", q ? "tradeHouse()" : "orderView(" + id + ")") +
      (!q
        ? btn(
            "加急",
            "confirmTrade(" + marketTicket + ",true)",
            false,
            p.cash < rush || !tradeSpace(),
          )
        : "") +
      btn(
        q ? "即買" : "落訂",
        "confirmTrade(" + marketTicket + ")",
        true,
        p.cash < cost || (q ? !tradeSpace() : !rackSlots(1).includes(null)),
      ),
  );
}
function tradeSpace() {
  return p.bag.length < 90 || depotFree() > 0;
}
function tradeReceive(a) {
  const r = p.r;
  if (!tradeSpace()) return "";
  if (p.bag.length < 90) {
    p.bag.unshift(a);
    return "行囊";
  }
  r.depot.unshift(a);
  return "藏兵閣";
}
function confirmTrade(ref, now = false) {
  const s = tradeQuote;
  if (menu !== "tradeQuote" || s?.ref !== ref || s.p !== p) return;
  tradeQuote = null;
  marketDay();
  const r = p.r,
    live = s.offer >= 0,
    instant = live || now,
    total = now ? s.rush : s.cost;
  const quote = live ? showcase()[s.offer] : null;
  if (
    s.day !== r.day ||
    p.cash < total ||
    (instant && !tradeSpace()) ||
    (!instant && !rackSlots(1).includes(null)) ||
    (live && (quote.sold || quote.price !== total || quote.a.g !== s.a.g)) ||
    (!live && !orderGear(s.id).open)
  ) {
    tradeHouse();
    toast("貨單有變，請重新驗貨。");
    return;
  }
  let dest = "";
  if (instant) {
    dest = tradeReceive(s.a);
    if (!dest) return;
    if (live) r.marketSold |= 1 << s.offer;
    seenLoot(s.a, 480);
    r.consignPaid++;
  } else if (!registerSale(1, s.a, total, s.market, s.minute * 60)) return;
  p.cash -= total;
  r.consignCost += total;
  r.buyLots++;
  logExchange(instant ? 1 : 2, s.a, total, s.market);
  save();
  tone(687, 1580, 0.23);
  modal(
    "tradeReceipt",
    instant ? "已交貨" : "已落訂",
    marketPreview(s.a) +
      row("已付銅錢", moneyLong(total)) +
      row(
        instant ? "收貨位置" : "交收時間",
        instant ? dest : "再玩 " + s.minute + " 分鐘",
      ) +
      row("餘下銅錢", moneyLong(p.cash)),
    btn("武庫", "panel('bag')") +
      btn(
        instant ? "返回寄賣行" : "睇訂單",
        "tradeHouse(" + (instant ? 0 : 2) + ")",
        true,
      ),
  );
}
function offerPiece(n) {
  const a = p.bag[n];
  if (!a || a.keep) return;
  const taste = regionalTaste(a),
    r = p.r,
    full = !rackSlots(0).includes(null);
  const ref = ++marketTicket;
  tradeQuote = { a, n, taste, ref, p };
  let body =
    marketPreview(
      a,
      states[taste.country].city + "　需求加價 " + taste.rate + "%",
    ) +
    "<p>結算價已包括需求加價。掛牌會即時由行囊移走，未成交可以原件取回。遊玩時間足夠後，可以喺交收頁領取銅錢。商人全部由本機模擬。</p>" +
    agentRates
      .map(([name, mode, sec], j) =>
        row(
          name + " · " + (sec ? salesClock(sec) : "即時"),
          btn(
            mode + " " + num(demandValue(a, j, taste)),
            "commitPiece(" + ref + "," + j + ")",
            false,
            !!j && full,
          ),
        ),
      )
      .join("");
  modal(
    "dispatchItem",
    "寄賣 · " + gearTitle(a),
    body,
    btn("裝備詳情", "inspectGear(" + n + ")") + btn("睇交收", "tradeHouse(2)"),
  );
}
async function commitPiece(ref, j) {
  const q = tradeQuote,
    r = p.r;
  if (
    !q ||
    q.p !== p ||
    q.ref !== ref ||
    menu !== "dispatchItem" ||
    p.bag[q.n] !== q.a ||
    q.a.keep ||
    !agentRates[j]
  )
    return;
  const { a, taste, n } = q,
    cost = demandValue(a, j, taste),
    sec = agentRates[j][2];
  if (
    !await ask80(
      (sec ? "交畀" + agentRates[j][0] + "寄賣" : "即時賣出") +
        " Lv." +
        num(a.l) +
        " " +
        gearTitle(a) +
        "，收 " +
        moneyLong(cost) +
        " 銅錢？",
    )
  )
    return;
  if (sec && !registerSale(0, a, cost, taste.country, sec, j)) return;
  p.bag.splice(n, 1);
  tradeQuote = null;
  if (!sec) {
    p.cash += cost;
    r.consignRevenue += cost;
    r.consignQty++;
    logExchange(0, a, cost, taste.country);
  }
  save();
  tradeHouse(sec ? 2 : 1);
  toast(sec ? "寄賣中" : "收到 " + num(cost) + " 銅錢");
}
function settlePiece(kind, k, id, cancel = false) {
  if (
    ![0, 1].includes(kind) ||
    !Number.isInteger(k) ||
    k < 0 ||
    k >= (kind ? 3 : 5)
  )
    return;
  const t = rackInfo(kind, k),
    r = p.r;
  if (!t || t.id !== id || (cancel && (!t.time || kind)) || (!cancel && t.time))
    return;
  if (cancel || kind) {
    const loc = tradeReceive(t.a);
    if (!loc) return toast("行囊同倉庫都滿咗");
    if (kind) {
      seenLoot(t.a, 480);
      r.consignPaid++;
    }
    toast((cancel ? "取回" : "收到") + gearTitle(t.a) + "　·　" + loc);
  } else {
    p.cash += t.cost;
    r.consignRevenue += t.cost;
    r.consignQty++;
    logExchange(0, t.a, t.cost, t.territory);
    toast("交收完成 · " + num(t.cost) + " 銅錢");
  }
  const len = kind ? 8 : 9;
  (kind ? r.buyList : r.consign).fill(0, k * len, k * len + len);
  save();
  tradeHouse(2);
}
function tradeHouse(tab = 0, page = 0) {
  marketDay();
  const r = p.r;
  if ($("realm").hidden) returnWorld();
  let body =
    atlasTabs(
      ["現貨", "寄賣", "交收" + (tradeDue() ? " · " + tradeDue() : ""), "單據"],
      tab,
      "tradeHouse",
    ) + row("我有 " + num(p.cash) + " 銅錢", "行囊 " + p.bag.length + " / 90");
  if (tab === 0) {
    body +=
      row(
        "指定裝備、揀埋詞綴<br><small>喺百鍊坊揀已開放嘅圖譜，再撳「銅錢訂造」。</small>",
        btn("揀圖譜", "orderPanel()", true),
      ) +
      "<p>每個部位每日一件，從已開放嘅裝備揀出。未開放圖譜嘅部位會出售龍魂裝。現貨直接買入，價錢同等級跟隨你。</p>" +
      showcase()
        .map(({ a, price, sold, state, discount }, i) =>
          row(
            marketPreview(
              a,
              states[state].city + "　今日 " + discount + "% 原價",
            ),
            btn(
              sold ? "已售" : "驗貨 " + num(price),
              "exchangeInspect(-1," + i + ")",
              !sold && p.cash >= price,
              sold,
            ),
          ),
        )
        .join("");
  } else if (tab === 1) {
    let choices = p.bag
      .map((a, i) => ({ a, i }))
      .filter((x) => !x.a.keep)
      .sort((a, b) => quoteValue(b.a) - quoteValue(a.a));
    const pages = Math.max(1, Math.ceil(choices.length / 8));
    page = clamp(page, 0, pages - 1);
    body +=
      "<p>只顯示行囊入面冇上鎖嘅裝備。各國需要嘅部位每日都唔同。盟國關係同國力會影響成交價。已掛牌嘅價格唔會變。</p>" +
      row(
        btn("上一頁", "tradeHouse(1," + (page - 1) + ")", false, !page),
        "第 " +
          (page + 1) +
          " / " +
          pages +
          " 頁　" +
          btn(
            "下一頁",
            "tradeHouse(1," + (page + 1) + ")",
            false,
            page + 1 >= pages,
          ),
      ) +
      choices
        .slice(8 * page, 8 * page + 8)
        .map(({ a, i }) =>
          row(
            marketPreview(a),
            btn("最高 " + num(demandValue(a, 4)), "offerPiece(" + i + ")"),
          ),
        )
        .join("");
    if (!choices.length)
      body += "<p>而家冇可以寄賣嘅裝備。可以先去打首領或者副本。</p>";
  } else if (tab === 2) {
    body +=
      "<p>按實際遊玩時間交貨。暫停、關閉同選單時間唔計入，換日會保留單據。未成交可以撤回寄賣，已落訂嘅裝備等到貨先領。</p>";
    for (let kind of [1, 0]) {
      let list = rackSlots(kind).filter(Boolean);
      body +=
        "<h3>" +
        (kind ? "訂貨" : "寄賣") +
        "　" +
        list.length +
        " / " +
        (kind ? 3 : 5) +
        "</h3>";
      if (!list.length) body += "<center>暫時冇單</center>";
      for (let t of list)
        body += row(
          marketPreview(
            t.a,
            states[t.territory].city +
              " · " +
              num(t.cost) +
              " 錢　" +
              salesClock(t.time),
          ),
          btn(
            t.time ? (kind ? "待交貨" : "撤回") : kind ? "收貨" : "收錢",
            "settlePiece(" +
              kind +
              "," +
              t.k +
              "," +
              t.id +
              "," +
              !!t.time +
              ")",
            !t.time,
            !!(kind && t.time),
          ),
        );
    }
  } else {
    body +=
      row(
        "賣出 " + r.consignQty + " 件",
        "收入 " + moneyLong(r.consignRevenue),
      ) +
      row("買入 " + r.buyLots + " 件", "支出 " + moneyLong(r.consignCost)) +
      "<h3>最近十宗已收款或已付款交易</h3>";
    for (let n = 0; n < 60; n += 6) {
      const [day, kind, g, i, cost, region] = r.receiptBook.slice(n, n + 6);
      if (day && grades[g] && slots[i] && states[region])
        body += row(
          day + "　·　" + states[region].city + "<br>" + gearTitle({ i, g }),
          ["賣出 +", "買入 −", "訂造 −"][kind] + num(cost),
        );
    }
    if (!r.receiptBook[0]) body += "<center>未有交易紀錄</center>";
  }
  modal(
    "tradeHouse" + tab + "p" + page,
    "十國寄賣行",
    body,
    btn("市集", "market()") +
      btn("武庫", "panel('bag')") +
      btn("淬鍊", "smithPanel()", true),
  );
}
