"use strict";
const sealNames = ["素白", "青藍", "碧翠", "紫霞", "金龍"],
  sealPaint = ["#fff0d3", "#69cfff", "#92ed80", "#eb92ff", "#ffcb39"];
const postNames = ["竹亭", "山驛", "水門"];
const postOrders = ["穩行", "催貨", "護車"];
function caravanDefaults() {
  return {
    waySeed: 0,
    wayClear: 0,
    wayFailures: 0,
    wayBest: 0,
    wayColor: Array(5).fill(0),
    wayPlan: 0,
    wayWrits: 2,
    wayStamp: false,
    wayRush: false,
    wayLedger: Array(42).fill(0),
    strongOrders: 0,
    warInspire: 0,
  };
}
function readWay(r) {
  r.wayPlan = Math.min(r.wayPlan, 2);
  r.wayBest = Math.min(4, r.wayBest);
  if (!r.wayWrits) r.wayStamp = false;
}
function nextSeal() {
  const seed = p.r.waySeed || 81371,
    v = seaRandom(seed, 11);
  return v < 0.035 ? 3 : v < 0.18 ? 2 : v < 0.48 ? 1 : 0;
}
function wayColorName(n) {
  return '<b style="color:' + sealPaint[n] + '">' + sealNames[n] + "鏢</b>";
}
function waySeed() {
  if (!p.r.waySeed) {
    p.r.waySeed = 1 + Math.floor(Math.random() * 874321);
    save();
  }
}
function wayBrief() {
  waySeed();
  let r = p.r,
    l = r.wayStamp ? Math.max(2, nextSeal()) : nextSeal();
  return row(
    "起鏢 · " +
      wayColorName(l) +
      "　" +
      postOrders[r.wayPlan] +
      (r.wayRush ? " · 重鏢" : "") +
      "<br><small>三個驛站可揀升色加貨或者修車。" +
      (r.wayStamp ? "下趟用保色令。" : "") +
      "</small>",
    btn("鏢局", "postHouse()"),
  );
}
function postHouse() {
  const r = p.r;
  waySeed();
  let z = nextSeal(),
    used = r.wayStamp ? Math.max(2, z) : z;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("road") +
    '"><b>下一趟　·　' +
    sealNames[used] +
    "鏢</b><span>已交 " +
    num(r.wayClear) +
    " 趟　·　金龍鏢 " +
    num(r.wayColor[4]) +
    " 趟</span></div>" +
    '<h3>驛站決定</h3><div class="smallLine">' +
    postOrders
      .map((s, j) => btn(s, "waySetting(" + j + ")", r.wayPlan === j))
      .join("") +
    "</div>" +
    "<p>" +
    [
      "唔額外加貨，每站免費修理 8% 耐久。",
      "優先加貨升色，滿色或者車血唔夠四成就修車。",
      "每站修理 25% 耐久，加派三個護衛。",
    ][r.wayPlan] +
    "<br>經過驛站前用 Q 揀加貨，E 揀修車，可以覆蓋今站嘅安排。加貨多一隊劫匪，保證升一色，間中連升兩色。</p>" +
    row(
      "<b>保色令　× " +
        r.wayWrits +
        "</b><br><small>下一趟起鏢至少碧翠。每三次交貨送一枚。出發就會用掉。</small>",
      btn(
        r.wayStamp ? "取消使用" : "下趟使用",
        "waySetting(3)",
        r.wayStamp,
        !r.wayWrits,
      ),
    ) +
    row(
      "<b>千里重鏢</b><br><small>Lv.30 起。敵人實力同耐久跟裝備調整，每站有火炮手，紅圈收埋之前撳佢截擊，避免炸車。成功再加兩級經驗同 4 軍餉。</small>",
      btn(
        r.wayRush ? "已開啟" : "普通押鏢",
        "waySetting(4)",
        r.wayRush,
        p.lv < 30 && !r.wayRush,
      ),
    ) +
    "<h3>成色加賞</h3><p>成色只影響護鏢獎勵，跑商交收價獨立計算。國運期間成功再加五成基本經驗同銅錢，出兵時會記低國運狀態。</p>" +
    sealNames
      .map((n, j) =>
        row(
          wayColorName(j) + "　·　已交 " + num(r.wayColor[j]) + " 趟",
          "經驗同銅錢 +" + 20 * j + "%　軍餉 +" + j,
        ),
      )
      .join("") +
    "<h3>最近押鏢</h3>";
  for (let i = 0; i < 42; i += 7)
    if (r.wayLedger[i]) {
      let [day, color, win, heavy, coin, xp, life] = r.wayLedger.slice(
        i,
        i + 7,
      );
      body += row(
        (Math.floor(day / 100) % 100) +
          " 月 " +
          (day % 100) +
          " 日　" +
          wayColorName(color) +
          (heavy ? "　重鏢" : "") +
          "<br><small>" +
          (win ? "交貨成功" : "失守") +
          " · 耐久 " +
          life +
          "%</small>",
        "銅錢 " + num(coin) + "<br>經驗 " + num(xp),
      );
    }
  modal(
    "post",
    "萬里鏢局",
    body,
    btn("商城", "mall(5)") +
      btn("跑商", "market()") +
      btn("揀鏢車", "camp(1);convoyPanel()", true),
  );
}
function waySetting(i) {
  const r = p.r;
  if (i <= 2) r.wayPlan = i;
  if (i === 3 && r.wayWrits) r.wayStamp = !r.wayStamp;
  if (i === 4 && (p.lv >= 30 || r.wayRush)) r.wayRush = !r.wayRush;
  save();
  postHouse();
}
function preparePost(g) {
  let r = p.r;
  waySeed();
  const heavy = r.wayRush && p.lv >= 30;
  const w = (g.waybill = {
    seed: r.waySeed,
    color: r.wayStamp ? Math.max(2, nextSeal()) : nextSeal(),
    manual: -1,
    order: r.wayPlan,
    post: 0,
    risk: 0,
    heavy,
    def: 0,
  });
  if (r.wayStamp && r.wayWrits) {
    r.wayStamp = false;
    r.wayWrits--;
  }
  if (heavy) {
    const band=region80(30+target(1)*3+12*r.convoy);
    const f=band.atk*.53+band.hp*.024;
    w.regionHP=band.hp;
    w.unit = f;
    g.cart.hp = g.cart.max = Math.round(66 * f);
  }
  if (g.stateCargo) g.cart.hp = g.cart.max = Math.round(g.cart.max * 1.2);
  $("siegeOrders").hidden = false;
  $("hint").textContent = "經驛站前用 Q 加貨升色，或者 E 維修加援。";
  save();
}
function postOrder(i) {
  let g = game,
    w = g?.waybill;
  if (!w || w.post >= 3 || g.paused || g.ended) return;
  w.manual = w.manual === i ? -1 : i;
  let name = w.manual < 0 ? postOrders[w.order] : i === 0 ? "加貨" : "修車";
  toast(postNames[w.post] + " · " + name);
  postReadout(g);
}
function postReadout(g) {
  let w = g.waybill;
  if (w.post >= 3) {
    $("siegeOrders").hidden = true;
    return;
  }
  for (const [j, label] of ["Q 加貨", "E 修車"].entries()) {
    const s = (w.manual === j ? "✓ " : "") + label,
      b = $("strat" + j);
    if (b.textContent !== s) b.textContent = s;
  }
}
function passPost(g) {
  const w = g.waybill,
    c = g.cart;
  let a = w.manual,
    old = w.color;
  if (a === -1)
    a =
      w.order === 0
        ? 2
        : w.order === 2 || w.color === 4 || c.hp < c.max * 0.4
          ? 1
          : 0;
  if (a === 0 && w.color === 4) a = 1;
  let add = 0;
  if (a === 0) {
    w.color = Math.min(
      4,
      w.color + 1 + Number(seaRandom(w.seed, 13 + w.post) < 0.18),
    );
    add = 4 + w.color;
    label(
      c,
      sealNames[old] + " → " + sealNames[w.color],
      sealPaint[w.color],
      21,
    );
    w.risk++;
  } else {
    c.hp = Math.min(c.max, c.hp + c.max * (a === 1 ? 0.25 : 0.08));
    if (a === 1) {
      army(0, 3, c.x + 53);
      w.def++;
    }
    label(c, a === 1 ? "修車 · 援軍 +3" : "驛站修補", "#95ffb7", 22);
  }
  w.manual = -1;
  w.post++;
  w.burden = a === 0;
  if (a === 1 && w.heavy) w.defense = 5;
  return add;
}
function raidPost(g, extra) {
  const w = g.waybill;
  if (!w) return;
  if (extra > 0) army(1, extra, 0);
  if (!w.heavy) return;
  for (let m of g.units) {
    if (!m.side) continue;
    const f =
      w.unit *
      (1 + 0.14 * g.wave + 0.12 * p.r.convoy) *
      [0.92, 1.25, 1.67][p.rank];
    m.hp = m.max = Math.round(f * (m.raider ? 6.4 : 3.75));
    m.atk = f * (m.raider ? 0.39 : 0.09);
    if (m.raider) m.v = 142;
  }
  const n = g.wave - 1,
    x = [671, 184, 490][n];
  const b = (w.gunner = soldier(
    1,
    3,
    x,
    n % 2 ? 500 : 276,
    w.unit * (19 + 6 * n + 3 * p.r.convoy) * [0.87, 1.15, 1.55][p.rank],
    w.unit * 0.91,
    99,
  ));
  b.gunner = true;
  b.raider = true;
  b.range = 80;
  b.fuse = 6.8 - n * 0.42 - (w.burden ? 0.88 : 0);
  b.prime = b.fuse;
  b.atk *= 1 + 0.35 * n;
}
function paintPost(g) {
  const w = g.waybill,
    c = g.cart;
  if (!w) return;
  for (let [i, x] of [255, 620, 955].entries()) {
    const done = i < w.post;
    ctx.fillStyle = "#572d18";
    ctx.fillRect(x - 3, 204, 6, 65);
    ctx.fillStyle = done ? "#117866" : "#8e2110";
    ctx.beginPath();
    ctx.moveTo(x, 204);
    ctx.lineTo(x + 71, 204);
    ctx.lineTo(x + 61, 222);
    ctx.lineTo(x + 71, 241);
    ctx.lineTo(x, 241);
    ctx.closePath();
    ctx.fill();
    word(done ? "✓" : postNames[i], x + 30, 230, 20, "#fff3c5");
  }
  if (w.gunner?.hp > 0 && w.gunner.fuse > 0) {
    const b = w.gunner;
    ctx.strokeStyle = "#ee7c63";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([11, 9]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ellipse(b.x, b.y, 76, 39, "#ff3b135e", "#ffb23e", 3);
    ellipse(
      c.x,
      c.y,
      92 + (147 * b.fuse) / b.prime,
      53 + (79 * b.fuse) / b.prime,
      null,
      "#f8593e",
      5,
    );
    word("截擊 " + b.fuse.toFixed(1), b.x, b.y + 57, 23, "#ffdec0");
  }
  let shine = sealPaint[w.color];
  ellipse(c.x, c.y, 85, 29, shine + "30", shine, 2.4);
  postReadout(g);
}
function wayPay(g, win, xp, cash) {
  const r = p.r,
    w = g.waybill;
  if (win) {
    r.wayClear++;
    r.wayColor[w.color]++;
    r.wayBest = Math.max(r.wayBest, w.color);
    r.waySeed = 0;
    r.wayWrits += Number(r.wayClear % 3 === 0);
    r.warCash += w.color + (w.heavy ? 4 : 0);
    cash = Math.round(cash * (1 + w.color * 0.2));
    xp = Math.round(
      xp * (1 + w.color * 0.2) * (g.stateCargo ? 1.5 : 1) +
        (w.heavy ? 2 * need() : 0),
    );
    if (w.heavy) r.strongOrders++;
  } else r.wayFailures++;
  r.wayLedger = [
    dayKey(),
    w.color,
    Number(win),
    Number(w.heavy),
    cash,
    xp,
    Math.max(0, Math.floor((g.cart.hp / g.cart.max) * 100)),
    ...r.wayLedger.slice(0, 35),
  ];
  return [xp, cash];
}
