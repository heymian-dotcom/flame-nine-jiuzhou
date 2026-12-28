"use strict";
// Merit earned on older routes can be spent on a chosen item instead of
// forcing the player to farm a specific boss after discovering its blueprint.
const orderRates = {
  war: 7,
  defence: 10,
  siege: 9,
  guildwar: 10,
  cart: 5,
  familyCart: 5,
  duel: 6,
  spy: 4,
  brick: 4,
  raid: 3,
  fort: 4,
  dungeon: 5,
  tower: 2,
  guild: 4,
  arena: 3,
  omen: 5,
  assassin: 3,
  escort: 4,
  survey: 3,
  march: 5,
  sanctum: 6,
  watch: 12,
  sky: 6,
  cup: 7,
  trade: 4,
  rivalWin: 4,
  boat: 5,
  clanLord: 9,
  exam: 1,
  shoal: 4,
  shoalWin: 4,
  capital: 3,
  farmOrder: 3,
};
const orderGroups = [
  [
    "國戰",
    "watch",
    "war",
    "defence",
    "siege",
    "guildwar",
    "cart",
    "familyCart",
    "duel",
    "spy",
    "brick",
    "raid",
    "fort",
  ],
  [
    "副本",
    "dungeon",
    "tower",
    "guild",
    "arena",
    "omen",
    "assassin",
    "escort",
    "survey",
    "march",
    "sanctum",
  ],
  [
    "江湖",
    "sky",
    "cup",
    "trade",
    "rivalWin",
    "boat",
    "clanLord",
    "exam",
    "shoal",
    "shoalWin",
    "capital",
    "farmOrder",
  ],
];
function orderDefaults() {
  return {
    orderMoney: 0,
    orderLifetime: 0,
    orderTarget: 0,
    orderAffix: 0,
    orderClaim: 0,
    orderKinds: Array(3).fill(0),
    orderStage: 0,
    orderLock: false,
  };
}
function readOrders(r) {
  r.orderTarget = Math.min(120, r.orderTarget);
  r.orderAffix = Math.min(3, r.orderAffix);
  r.orderLifetime = Math.max(r.orderMoney, r.orderLifetime);
}
function orderCredit(k, n) {
  if (!orderRates[k] || !n) return;
  const r = p.r,
    amount = orderRates[k] * (n + Number(!r.today[k])),
    g = orderGroups.findIndex((a) => a.includes(k));
  r.orderMoney += amount;
  r.orderLifetime += amount;
  r.orderKinds[g] += amount;
  if (r.orderTarget) {
    const q = orderGear(r.orderTarget - 1);
    if (r.orderMoney >= q.cost && r.orderMoney - amount < q.cost)
      note("百鍊令已足夠換 " + gearTitle(q.a) + " · 去武庫", "#ffdf81");
  }
}
function orderGear(id) {
  const r = p.r,
    g = 4 + Math.floor(id / 6),
    i = id % 6,
    a = { g, i, l: p.lv, mod: r.orderAffix };
  let min = 10,
    ok = true,
    detail = "打怪或者跟主線升級",
    go = "trainingPanel()",
    cost = [
      12, 24, 36, 46, 58, 68, 80, 92, 112, 126, 115, 135, 150, 170, 190, 220,
      245, 280, 338, 410,
    ][g - 4];
  if (g === 5) {
    min = 180;
    detail = "到凌霄仙境開始收集";
    go = "worldPanel('work')";
  }
  if (g === 6) {
    min = zones[15 + i][1];
    detail = "六界 · " + zones[15 + i][0];
    go = "sigilPanel()";
  }
  if (farSet(g)) {
    const h = horizons[(g - 7) * 6 + i];
    min = h.lv;
    detail = h.name + "　" + h.boss;
    go = "atlasDetail(" + h.i + ")";
  }
  if (g === 11) {
    const h = starCharts[i];
    min = h.lv;
    ok = !!r.seaClear[i];
    detail = "通關星海 · " + h.name;
    go = "seaRoad(" + i + ")";
  }
  if (g === 12 || g === 13) {
    const h = cityBook[(g - 12) * 6 + i];
    min = h.lv;
    ok = !!cityBossCount(h.i);
    detail = "首勝 · " + h.boss;
    go = "generalDetail(" + h.i + ")";
  }
  if (g >= 22) {
    const h = underworld[(g - 22) * 6 + i];
    min = r.labWins[h.i] ? 1 : h.lv;
    ok = !!r.labWins[h.i];
    detail = "擊敗 · " + h.boss;
    go = "labDetail(" + h.i + ")";
  } else if (g >= 18) {
    const h = outlands[(g - 18) * 6 + i];
    min = outOpen(h.i) ? 1 : h.lv;
    ok = !!r.outAward[h.i];
    detail = "決戰 · " + h.boss;
    go = "outDetail(" + h.i + ")";
  } else if (g >= 14) {
    const h = wilds[(g - 14) * 6 + i];
    min = h.lv;
    ok = wildOpen(h.i) && !!r.riftBoss[h.i];
    detail = "擊敗 · " + h.boss;
    go = "riftInfo(" + h.i + ")";
  }
  return { id, a, min, detail, go, cost, open: p.lv >= min && ok };
}
function bestOrder() {
  const r = p.r;
  if (r.orderTarget) return orderGear(r.orderTarget - 1);
  let best = orderGear(0),
    v = -Infinity;
  for (let i = 0; i < 120; i++) {
    const q = orderGear(i);
    if (!q.open) continue;
    const delta = val(q.a) - val(p.gear[q.a.i]);
    if (delta > v) {
      v = delta;
      best = q;
    }
  }
  return best;
}
function orderSummary() {
  const r = p.r,
    q = bestOrder();
  return row(
    '<div class="goodRow">' +
      gearIcon(q.a) +
      "<div><b>" +
      (r.orderTarget ? "追寶" : "推薦") +
      "　" +
      gearTitle(q.a) +
      "</b><br><small>百鍊令 " +
      num(r.orderMoney) +
      " / " +
      q.cost +
      "　·　" +
      (q.open ? "自選詞綴" : p.lv < q.min ? "Lv." + num(q.min) : q.detail) +
      "</small></div></div>",
    btn("百鍊坊", "orderPanel()", r.orderMoney >= q.cost && q.open),
  );
}
function orderPanel(g = bestOrder().a.g) {
  if (!grades[g] || g < 4) return;
  const r = p.r,
    q = bestOrder(),
    done = r.orderMoney >= q.cost && q.open;
  if (orderPanel.grade !== g) menu = "switch";
  orderPanel.grade = g;
  let body =
    orderSummaryShort(q) +
    '<div class="orderGrades">' +
    grades
      .slice(4)
      .map(
        (title, k) =>
          '<button onclick="orderPanel(' +
          (4 + k) +
          ')" class="' +
          (k === g - 4 ? "on" : "") +
          '">' +
          title +
          "</button>",
      )
      .join("") +
    "</div>" +
    '<div class="relicBook">' +
    slots
      .map((slot, i) => {
        const z = orderGear((g - 4) * 6 + i);
        return (
          '<button class="' +
          (q.id === z.id ? "known" : "") +
          '" style="--light:' +
          colors[g] +
          '" onclick="orderView(' +
          z.id +
          ')">' +
          gearIcon(z.a) +
          "<b>" +
          gearTitle(z.a) +
          "</b><small>" +
          slot +
          "　·　" +
          z.cost +
          " 令</small><small>" +
          (z.open
            ? q.id === z.id
              ? "追蹤中"
              : "可打造"
            : p.lv < z.min
              ? "Lv." + num(z.min)
              : "未開放") +
          "</small></button>"
        );
      })
      .join("") +
    "</div>" +
    "<p>做副本、打國戰、跑商同活動都會儲百鍊令。每日各項第一次雙倍，之後繼續有令。揀裝備可以預覽、追蹤同自選詞綴。轉目標唔扣進度。</p>";
  modal(
    "orderPanel",
    "百鍊坊",
    body,
    btn("武庫", "panel('bag')") +
      btn("賺百鍊令", "orderRoutes()") +
      btn(done ? "打造目標" : "追寶目標", "orderView(" + q.id + ")", true),
  );
}
function orderSummaryShort(q) {
  const r = p.r;
  return row(
    '<div class="goodRow">' +
      gearIcon(q.a) +
      "<div><b>" +
      gearTitle(q.a) +
      "</b><br><small>百鍊令 " +
      num(r.orderMoney) +
      " / " +
      q.cost +
      "　·　已打造 " +
      r.orderClaim +
      " 件</small></div></div>",
    btn("跟進", "orderView(" + q.id + ")", true),
  );
}
function orderView(id) {
  if (!Number.isInteger(id) || id < 0 || id >= 120) return;
  const r = p.r,
    q = orderGear(id),
    g = q.a,
    a = attrs(),
    trial = p.gear.slice();
  trial[g.i] = g;
  let delta = attrs(trial).power - a.power;
  let body =
    '<div class="compare">' +
    item(p.gear[g.i], "", "穿戴中") +
    item(g, "", "打造後") +
    "</div>" +
    row(
      "戰力 " + (delta >= 0 ? "+" : "") + num(delta),
      "百鍊令 " + num(r.orderMoney) + " / " + q.cost,
    ) +
    row(
      (q.open ? "已開放" : "條件　Lv." + num(q.min)) +
        "<br><small>" +
        q.detail +
        "</small>",
      btn("去睇", q.go),
    ) +
    '<div class="orderMods">' +
    affix
      .map(
        (name, i) =>
          '<button onclick="orderChange(' +
          id +
          "," +
          i +
          ')" class="' +
          (i === r.orderAffix ? "on" : "") +
          '">' +
          name +
          "<small>+" +
          Number(effectValue({ ...g, mod: i }).toFixed(1)) +
          "%</small></button>",
      )
      .join("") +
    "</div>" +
    "<p>撳「打造」只收百鍊令，亦可以改去寄賣行用銅錢訂造。裝備等級跟目前角色，會計入圖鑑。選擇鎖定可以保留喺行囊，之後自己穿戴。自動換裝會跳過鎖定嘅裝備。</p>" +
    row(
      "已鎖 " + lockTotal() + " / 24 件",
      btn(
        r.orderLock ? "打造後鎖定 ✓" : "打造後不鎖定",
        "orderLockToggle(" + id + ")",
      ),
    );
  body += row(
    "按以上詞綴交畀商人訂造",
    btn("銅錢訂造", "exchangeInspect(" + id + ")", false, !q.open),
  );
  modal(
    "orderView",
    gearTitle(g),
    body,
    btn("返回", "orderPanel(" + g.g + ")") +
      btn(
        r.orderTarget === id + 1 ? "取消追蹤" : "追蹤",
        "orderFollow(" + id + ")",
      ) +
      btn(
        "打造",
        "orderForge(" + id + ")",
        true,
        !q.open || q.cost > r.orderMoney || (r.orderLock && lockTotal() >= 24),
      ),
  );
}
function orderLockToggle(id) {
  p.r.orderLock = !p.r.orderLock;
  save();
  orderView(id);
}
function orderChange(id, i) {
  if (!affix[i]) return;
  p.r.orderAffix = i;
  save();
  orderView(id);
}
function orderFollow(id) {
  const r = p.r;
  r.orderTarget = r.orderTarget === id + 1 ? 0 : id + 1;
  save();
  orderView(id);
  toast(
    r.orderTarget ? "已追蹤 · " + gearTitle(orderGear(id).a) : "已取消追蹤",
  );
}
async function orderForge(id) {
  if (menu !== "orderView" || !Number.isInteger(id) || id < 0 || id >= 120)
    return;
  const r = p.r,
    q = orderGear(id);
  if (!q.open || r.orderMoney < q.cost || (r.orderLock && lockTotal() >= 24))
    return;
  if (
    !await ask80(
      "使用 " +
        q.cost +
        " 枚百鍊令，打造「" +
        gearTitle(q.a) +
        "」" +
        affixName(q.a) +
        "？",
    )
  )
    return;
  if (r.orderLock) q.a.keep = true;
  r.orderMoney -= q.cost;
  r.orderClaim++;
  addLoot(q.a, 389);
  if (r.autoEquip) wearBest();
  save();
  tone(467, 1362, 0.37);
  const j = p.gear.includes(q.a) ? q.a.i - 6 : p.bag.indexOf(q.a);
  modal(
    "orderDone",
    "打造完成",
    item(q.a, "", j < 0 ? "穿戴中" : "已收入武庫") +
      row("消耗百鍊令 " + q.cost, "餘下 " + num(r.orderMoney)),
    btn("百鍊坊", "orderPanel(" + q.a.g + ")") +
      btn("查看裝備", "inspectGear(" + j + ")", true),
  );
}
function orderRoutes(k = 0) {
  const r = p.r;
  let body =
    atlasTabs(
      orderGroups.map((x) => x[0]),
      k,
      "orderRoutes",
    ) +
    row(
      "已有 " + num(r.orderMoney) + " 枚",
      "累計 " + num(r.orderLifetime) + " 枚",
    ) +
    "<p>以下係單次所得。每項每日首次完成雙倍，同時達成多項可以疊加。</p>" +
    orderGroups[k]
      .slice(1)
      .map((key) =>
        row(
          objectives[key] +
            "　·　" +
            orderRates[key] +
            " 枚" +
            (r.today[key] ? "" : "　<span style='color:#ffe180'>×2</span>"),
          btn("出發", pathAction(key)),
        ),
      )
      .join("");
  modal("orderRoutes", "賺百鍊令", body, btn("百鍊坊", "orderPanel()", true));
}
