"use strict";
function outStatus(v = W.out) {
  if (!v) return "";
  if (v.over) return "已完結";
  if (v.cage)
    return "破甲印　" + Math.max(0, v.cage.expires - v.at).toFixed(1) + " 秒";
  const how = v.task;
  const text = [
    "點烽　" + v.total + " / 3",
    "護衛　" + (v.cart ? Math.floor((v.cart.x - 428) / 14.47) : 0) + "%",
    (v.carrying ? "送返西營" : "奪寶") + "　" + v.total + " / 2",
    "破陣眼　" + v.total + " / 3",
    "守住據點　" + Math.floor(v.hold) + " / 24 秒",
    "擒旗　" + v.total + " / 4",
    v.total === 3 ? "行去東營" : "救援　" + v.total + " / 3",
    "截糧　" + v.total + " / 3　走甩 " + v.missed,
    v.boss?.alive
      ? v.q.boss + "　" + Math.ceil((v.boss.hp * 100) / v.boss.max) + "%"
      : "決戰",
  ];
  return text[how];
}
function outHud() {
  const v = W.out;
  if (!v || v.over) return;
  const list = v.hazards,
    e = list.length ? list.reduce((x, y) => (x.at <= y.at ? x : y)) : null;
  const b = v.cage
    ? "企入青圈破甲"
    : e
      ? (e.weather
          ? ["迷瘴", "飛沙", "凍結", "雷磁"][v.q.c]
          : outlands[v.move ?? v.i].move) +
        "　" +
        Math.max(0, e.at - v.at).toFixed(1) +
        " 秒"
      : v.boss
        ? (v.extra >= 0 ? "合戰 · " : "") +
          (v.trial ? "首領試戰" : ranks[v.tier] + "決戰")
        : v.cart
          ? "車身 " +
            Math.max(0, Math.ceil((v.cart.hp * 100) / v.cart.max)) +
            "%"
          : outMissions[v.task][0];
  $("counter").classList.toggle("castNow", !!v.cage || !!e);
  setWorld(
    "counter",
    "<strong>" +
      b +
      '</strong><div class="chargeTrack"><i style="width:' +
      Math.max(
        0,
        Math.floor(
          (e ? 1 - (e.at - v.at) / (e.at - e.start) : 1 - v.at / v.time) * 100,
        ),
      ) +
      '%"></i></div><div class="farStatus">' +
      outStatus(v) +
      "　·　" +
      Math.ceil(v.time - v.at) +
      ' 秒</div><div class="counterChoices">' +
      ["Q 躍身", "E 救護", "R 震雷"]
        .map(
          (n, k) =>
            '<button onclick="outKey(' +
            k +
            ')" ' +
            (v.cd[k] > 0 ? "disabled" : "") +
            ">" +
            (v.cd[k] > 0 ? Math.ceil(v.cd[k]) + " 秒" : n) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
}
function outGuide() {
  const v = W.out;
  if (!v) return;
  const extra =
    v.extra < 0
      ? ""
      : "<p>合戰 · " +
        outlands[v.extra].move +
        "　" +
        outlands[v.extra].hint +
        "</p>";
  const intro = v.boss
    ? "<b>" +
      v.q.move +
      "　</b>" +
      v.q.hint +
      "<br>首領氣血跌至大約七成同三成，會結出護甲。行入綠色破甲印留低一陣，就可以瓦解。"
    : outMissions[v.task][1];
  modal(
    "outRules",
    v.q.name,
    outFace(v.q) +
      "<p>" +
      intro +
      "</p>" +
      extra +
      "<p>Q 向目標或落腳位跳躍。E 補血同短暫護體，亦會修理輜重車。R 釋放雷電。普通同精銳可以用自動幫手走位，煉獄要自己閃招。按住方向鍵或點地面可以隨時接手。綠色區域安全，紅色要避開。</p>" +
      "<p>離場會保留完成咗嘅路段，今段下次由頭再打。</p>",
    btn("暫離", "outExit(true)") + btn("繼續", "closePanel()", true),
  );
}
function drawOutField(v) {
  const h = W.hero;
  function mark(q, r, label, on = true, a = 0) {
    const c1 = on ? "#79ffcf" : "#f1af56";
    oval(q.x, q.y, r, r * 0.89, c1 + (on ? "45" : "1b"), c1, 3);
    oval(
      q.x,
      q.y,
      r * 0.75 + Math.sin(v.at * 3) * 7,
      r * 0.65,
      null,
      c1 + "bf",
      2,
    );
    textW(label, q.x, q.y - r - 14, 23, c1);
    if (a) meter(q.x, q.y - r - 5, a, 100, c1);
  }
  if (v.task === 0)
    for (let q of v.points)
      mark(
        q,
        104,
        q.idx < v.total ? "已點" : q.idx + 1 + " 烽臺",
        q.idx === v.total,
        q.value / 4,
      );
  if (v.cart) {
    const q = v.cart;
    oval(q.x, q.y, 242, 186, "#91eaa91b", "#aaffb599", 3);
    if (cartImage.naturalWidth)
      c.drawImage(cartImage, q.x - 103, q.y - 132, 206, 133);
    meter(q.x, q.y - 144, q.hp / q.max, 120, "#75ffca");
    textW("護送輜重車", q.x, q.y - 160, 21);
  }
  if (v.task === 2) {
    for (let q of v.points.slice(v.total + v.carrying)) {
      mark(q, 104, "物資", q === v.goal);
      tile("items", 8, q.x, q.y + 26, 73);
    }
    mark({ x: 399, y: 690 }, 95, "西營", !!v.carrying);
  }
  if (v.task === 3)
    for (let q of v.points)
      if (q.guard.alive)
        mark(q, 118, q.idx === v.total ? "破陣" : "護陣", q.idx === v.total);
  if (v.task === 4) mark(v.holdPoint, 195, "守住陣地", true, v.hold / 24);
  if (v.task === 5 || v.task === 7)
    for (let m of W.mobs)
      if (m.role === "chief" || m.role === "runner") {
        oval(m.x, m.y, 67, 21, "#ff603867", "#ffcc59", 3);
        tile("emblems", 3, m.x + 31, m.y - 65, 67);
      }
  if (v.task === 6) {
    for (let q of v.points.slice(v.total)) {
      mark(
        q,
        114,
        q.value
          ? "包紮　" + Math.min(100, Math.floor((q.value * 100) / 3)) + "%"
          : "傷兵",
        q === v.goal,
        q.value / 3,
      );
      tile("army", 0, q.x, q.y + 12, 101);
    }
    for (let k = 0; k < Math.min(v.total, 3); k++)
      tile("army", 0, h.x - 97 * h.face - k * 48, h.y + 32, 75, h.face < 0);
    mark({ x: 1914, y: 702 }, 108, "東營", v.total === 3);
  }
  paintActiveDanger(v.hazards, v.at, c, 2304, 1296);
  if (v.cage) {
    let q = v.cage;
    c.save();
    c.strokeStyle = "#f7dc6e";
    c.lineWidth = 3;
    c.setLineDash([12, 8]);
    c.beginPath();
    c.moveTo(v.boss.x, v.boss.y - 82);
    c.lineTo(q.x, q.y);
    c.stroke();
    c.restore();
    mark(
      q,
      122,
      "破甲印　" + (q.expires - v.at).toFixed(1),
      true,
      q.value / 0.65,
    );
    oval(v.boss.x, v.boss.y - 88, 136, 135, "#ffb33224", "#ffd65f", 3);
  }
  const focus =
    v.cage ||
    v.goal ||
    (v.task === 3 || v.task === 7 || v.task === 5 ? outAim(v) : null);
  if (focus && distance(h, focus) > 223) {
    c.save();
    c.translate(h.x, h.y - 31);
    c.rotate(Math.atan2(focus.y - h.y, focus.x - h.x));
    c.beginPath();
    c.moveTo(157, 0);
    c.lineTo(112, -19);
    c.lineTo(129, 0);
    c.lineTo(112, 19);
    c.closePath();
    c.strokeStyle = "#291000";
    c.fillStyle = "#ffde6f";
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    c.restore();
  }
}
function outUnit(m, size) {
  const v = W.out;
  tile(
    (m.boss ? "odysseyKing" : "odysseyFoe") + v.q.c,
    m.id,
    0,
    0,
    size,
    m.face > 0,
  );
}
function outDot(dot) {
  const v = W.out;
  if (v.cart) dot(v.cart, "#8df48b", 6);
  for (let q of v.points) dot(q, "#ffd275", 4);
  const point = v.cage || v.goal;
  if (point) dot(point, "#8ffcef", 7);
}
