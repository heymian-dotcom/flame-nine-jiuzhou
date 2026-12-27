"use strict";
// Single-player economy. Contract prices and delivery terms are fixed at
// purchase. Consignment time advances only during active play.
const goods = ["雲錦綢緞", "海鹽", "龍泉瓷"];
const buyers = ["海州布莊", "北關糧行", "御窯商會"];
const merchants = ["齊掌櫃", "霍三娘", "高老闆", "白二爺", "常行商"];
const produce = [
  ["herb", "靈草", 4, 1250],
  ["ore", "晶礦", 3, 1600],
  ["fish", "鮮魚", 2, 2300],
  ["book", "秘笈", 12, 3800],
  ["gem", "寶石", 6, 5200],
];
const startingBids = [48, 115, 210];
function quote(i) {
  const r = p.r;
  const cost = (4 + 4 * i) * (680 + Math.floor(p.lv * 13));
  const rate = 25 + i * 25 + ((r.day * 31 + i * 17 + r.deals * 11) % 6) * 5;
  return { cost, rate, returnCash: Math.floor((cost * (100 + rate)) / 100) };
}
function marketTabs(k) {
  return (
    '<div class="rank">' +
    ["跑商", "擺攤", "競投"]
      .map((label, i) => btn(label, "market(" + i + ")", i === k))
      .join("") +
    "</div>"
  );
}
function market(k = 0) {
  today();
  const r = p.r;
  if ($("realm").hidden) returnWorld();
  const head =
    "<center>" +
    num(p.cash) +
    " 銅錢　" +
    num(p.gold) +
    " 元寶　·　跑商 " +
    num(r.deals) +
    " 趟</center>";
  let body = marketTabs(k) + head + exchangeLink();
  if (k === 0) {
    if (r.freight) {
      const i = r.freight - 1;
      body +=
        "<h3>待送貨 · " +
        goods[i] +
        " → " +
        buyers[i] +
        "</h3><p>入貨 " +
        num(r.freightCost) +
        " 錢　交貨收回 " +
        num(r.freightValue) +
        " 錢<br>淨賺 " +
        num(r.freightValue - r.freightCost) +
        " 錢同 " +
        (30 + 35 * i) +
        " 元寶，另計運鏢報酬。</p>" +
        row(
          "落單後已鎖定價格",
          btn("退回本金", "refundCargo()") +
            btn("起鏢", "camp(1);convoyPanel()", true),
        );
    } else {
      goods.forEach((name, i) => {
        const q = quote(i);
        body += row(
          "<b>" +
            name +
            " → " +
            buyers[i] +
            "</b>　溢價 " +
            q.rate +
            "%<br><small>須用" +
            ["官銀鏢", "珠寶鏢", "御賜龍鏢"][i] +
            "　入貨 " +
            num(q.cost) +
            "　淨賺 " +
            num(q.returnCash - q.cost) +
            "</small>",
          btn("入貨", "buyCargo(" + i + ")", false, p.cash < q.cost),
        );
      });
    }
    body +=
      "<p>每日同每次交貨後更新出價。付清本金後押鏢送貨，勝利自動結算。失敗可以重試或者全額退貨。</p>";
  }
  if (k === 1) {
    body += "<h3>桃溪墟 · 攤位</h3>";
    for (let i = 0; i < 3; i++) {
      let b = i * 3,
        id = r.stalls[b] - 1;
      if (id < 0) {
        body += row("第 " + (i + 1) + " 攤", "空置");
        continue;
      }
      const ready = r.minutes >= r.stalls[b + 1];
      const [key, n, amount] = produce[id];
      body += row(
        n +
          " ×" +
          amount +
          " · " +
          num(r.stalls[b + 2]) +
          " 錢<br><small>" +
          (ready
            ? "買家已付款"
            : "約 " + Math.ceil(r.stalls[b + 1] - r.minutes) + " 分鐘後成交") +
          "</small>",
        btn(ready ? "收錢" : "撤回", "claimStall(" + i + ")", ready),
      );
    }
    body += "<p>揀一種物資同售價。遊玩時間先會計入，最多同時賣三批。</p>";
    produce.forEach(([key, n, amount, price], j) => {
      const off = r[key] < amount || ![0, 3, 6].some((i) => !r.stalls[i]);
      body += row(
        n + " " + num(r[key]) + "/" + amount,
        '<div class="offer">' +
          [1, 3, 7]
            .map((time, o) =>
              btn(
                time + "分 " + num(price * (o + 1)),
                "listStall(" + j + "," + o + ")",
                false,
                off,
              ),
            )
            .join("") +
          "</div>",
      );
    });
  }
  if (k === 2) {
    body +=
      "<p>同本機模擬嘅商人競投。出價成功先扣遊戲元寶。每日換三件貨，每件只可以投得一次。</p>";
    for (let i = 0; i < 3; i++) {
      const a = lot(i),
        bid = r.bids[i],
        current = bid < 0 ? 0 : startingBids[i] + bid * 20;
      body +=
        "<h3>第 " +
        (i + 1) +
        " 件　" +
        (bid === 99
          ? "已交收"
          : bid
            ? merchants[(r.day + i + bid) % merchants.length] +
              " 出價 " +
              (current - 10) +
              " 元寶"
            : "起價 " + current + " 元寶") +
        '</h3><div class="auction">' +
        item(a, "", better(a) ? "可提升 " + num(gain(a)) : "") +
        btn(
          bid === 99 ? "已投得" : "出價 " + current,
          "raiseBid(" + i + ")",
          false,
          bid === 99 || p.gold < current,
        ) +
        "</div>";
    }
  }
  modal(
    "market" + k,
    "桃溪市集",
    body,
    btn("商店", "worldPanel('shop')") +
      btn("武庫", "panel('bag')") +
      btn("離開", "closePanel()"),
  );
}
function buyCargo(i) {
  const r = p.r;
  if (r.freight) return;
  const q = quote(i);
  if (p.cash < q.cost) return;
  p.cash -= q.cost;
  r.freight = i + 1;
  r.freightCost = q.cost;
  r.freightValue = q.returnCash;
  r.convoy = i;
  save();
  market(0);
}
function refundCargo() {
  const r = p.r;
  if (!r.freight) return;
  p.cash += r.freightCost;
  r.freight = r.freightCost = r.freightValue = 0;
  r.convoy = 0;
  save();
  market(0);
}
function sellCargo() {
  const r = p.r;
  if (!r?.freight || r.convoy !== r.freight - 1) return null;
  const i = r.freight - 1;
  const deal = {
    name: goods[i],
    value: r.freightValue,
    profit: r.freightValue - r.freightCost,
    gold: 30 + 35 * i,
  };
  r.deals++;
  record("trade");
  r.freight = r.freightCost = r.freightValue = 0;
  r.convoy = 0;
  return deal;
}
function listStall(j, o) {
  const r = p.r,
    [key, , count, price] = produce[j];
  const at = [0, 3, 6].find((i) => !r.stalls[i]);
  if (r[key] < count || at == null) return;
  r[key] -= count;
  r.stalls[at] = j + 1;
  r.stalls[at + 1] = r.minutes + [1, 3, 7][o];
  r.stalls[at + 2] = price * (1 + o);
  save();
  market(1);
}
function claimStall(i) {
  const r = p.r,
    b = i * 3,
    id = r.stalls[b] - 1;
  if (id < 0 || id >= produce.length) return;
  if (r.minutes >= r.stalls[b + 1]) p.cash += r.stalls[b + 2];
  else r[produce[id][0]] += produce[id][2];
  r.stalls.fill(0, b, b + 3);
  save();
  market(1);
}
function lot(i) {
  const r = p.r;
  return {
    i: (r.day + i * 2) % 6,
    g: [3, 4, p.lv >= 220 ? 6 : 5][i],
    l: p.lv,
    mod: (r.day + i) % 4,
  };
}
function raiseBid(i) {
  let r = p.r;
  if (r.day !== dayKey()) return market(2);
  if (r.bids[i] === 99) return;
  const price = startingBids[i] + r.bids[i] * 20;
  if (p.gold < price) return;
  if (r.bids[i] >= (r.day + 3 * i + Math.floor(r.day / 7)) % 5) {
    p.gold -= price;
    r.bids[i] = 99;
    const a = lot(i);
    addLoot(a);
    toast("投得 " + grades[a.g] + slots[a.i]);
  } else {
    r.bids[i]++;
    toast("有人加價，可以再叫價或離開");
  }
  save();
  market(2);
}
