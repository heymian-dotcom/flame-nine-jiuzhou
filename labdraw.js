"use strict";
function labStatus(v = W.lab) {
  if (!v) return "";
  if (v.done) return "完場";
  if (v.boss)
    return (
      (v.wounds ? "燈傷 ×" + v.wounds + "　" : v.boss.name + "　") +
      Math.ceil((100 * v.boss.hp) / v.boss.max) +
      "%"
    );
  if (v.escort)
    return distance(W.hero, v.escort) > 235 ? "等書生跟上" : "帶書生去出口";
  if (v.total === v.points.length) return "出口已開　·　去青門";
  if (v.carry) return "送件返起點";
  return (
    labScenes[v.task][0] +
    "　" +
    v.total +
    " / " +
    v.points.length +
    "　匣 " +
    v.loot
  );
}
function labHud() {
  const v = W.lab;
  if (!v || v.done) return;
  const e = v.events.length
    ? v.events.reduce((a, b) => (a.at <= b.at ? a : b))
    : null;
  const title = e
    ? (e.ember ? "殘火" : underworld[v.aspect ?? v.i].move) +
      "　" +
      Math.max(0, e.at - v.at).toFixed(1) +
      " 秒"
    : "第 " +
      (v.room + 1) +
      " 室　·　" +
      (v.trial ? "試行" : labTides[v.tide][0]) +
      "　" +
      Math.ceil(v.time - v.at) +
      " 秒";
  const cd = e
    ? Math.floor((100 * (v.at - e.start)) / (e.at - e.start))
    : Math.ceil(100 * (1 - v.at / v.time));
  $("counter").classList.toggle("castNow", !!e);
  setWorld(
    "counter",
    '<button class="labHelp" onclick="labHelp()"><b>' +
      title +
      "</b><span>？</span></button>" +
      '<div class="chargeTrack"><i style="width:' +
      clamp(cd, 0, 100) +
      '%"></i></div><div class="farStatus">' +
      labStatus(v) +
      "</div>" +
      '<div class="counterChoices">' +
      [v.boss ? "Q 躍身" : "Q 破壁", "E 照明", "R 震雷"]
        .map(
          (s, j) =>
            '<button onclick="labKey(' +
            j +
            ')" ' +
            (v.cd[j] ? "disabled" : "") +
            ">" +
            (v.cd[j] ? Math.ceil(v.cd[j]) + " 秒" : s) +
            "</button>",
        )
        .join("") +
      "</div>",
  );
}
function labHelp() {
  const v = W.lab;
  if (!v || v.done) return;
  const other = v.spiral ? underworld[spiralPair(v.spiral)[1]] : null;
  const desc = v.boss
    ? "<b>" +
      v.q.move +
      "　</b>" +
      v.q.hint +
      (other ? "<br><b>" + other.move + "　</b>" + other.hint : "")
    : "<b>" + labScenes[v.task][0] + "　</b>" + labScenes[v.task][1];
  modal(
    "labHelp",
    v.q.name,
    labBanner(v.i) +
      "<p>" +
      desc +
      "</p>" +
      labBoonList(v.perks) +
      "<p>撳地面自動搵路，或者 WASD / 方向鍵移動。普通同精銳可以幫手閃招。煉獄要自己走位。<br><b>Q</b>　破牆。撳指定內牆會走近再打穿。附近冇牆或者決戰時向前躍身。<br><b>E</b>　照出暗格九秒，回復氣血、護身，暫時停機關。<br><b>R</b>　震暈附近敵人。牆後面嘅敵人唔會受到傷害。<br>精銳同煉獄宮主會限制吸血。冇護盾中招會疊燈傷，暫時降低可回復氣血上限。閃足八至十秒開始消退，E 即時去一層。</p>" +
      row(labTides[v.tide][0] + "　·　" + labTides[v.tide][1], labStatus(v)) +
      "<p>金色虛線帶路去目標。寶匣可以順路行近拾取，暗格需要打穿牆壁。已完成嘅房間會保留，今間房下次由頭開始。</p>",
    btn("暫離", "labExit(" + v.i + ")") +
      btn(p.r.labTreasure ? "只追目標" : "搜寶匣", "labFlip()") +
      btn("繼續", "closePanel()", true),
  );
}
function labFlip() {
  p.r.labTreasure = !p.r.labTreasure;
  save();
  labHelp();
}
function labDrawWall(v, z) {
  const q = labCoord(z),
    inner = labInside(z);
  c.save();
  c.translate(q.x, q.y);
  const wide = inner ? 150 : 154;
  c.fillStyle = "#140c17a6";
  c.beginPath();
  c.roundRect(-70, -64, 141, 135, 16);
  c.fill();
  tile("labWall" + v.q.c, v.q.j, 0, 68, wide, z % 2 === 0);
  if (!inner) {
    c.fillStyle = "#1613225b";
    c.beginPath();
    c.roundRect(-72, -74, 144, 139, 9);
    c.fill();
  }
  if (v.blocks[z] === 2) {
    const reveal = v.reveal > v.at;
    if (reveal) {
      c.strokeStyle = "#ffdc74";
      c.lineWidth = 4;
      c.setLineDash([16, 6]);
      c.strokeRect(-61, -66, 122, 118);
      c.setLineDash([]);
      textW("暗格", 0, -18, 23, "#ffea75");
    }
    c.beginPath();
    c.moveTo(6, -28);
    c.lineTo(-18, -9);
    c.lineTo(6, 0);
    c.lineTo(-7, 22);
    c.lineTo(8, 35);
    c.strokeStyle = reveal ? "#fff1b7" : "#19131bae";
    c.lineWidth = 4;
    c.stroke();
  }
  c.restore();
}
function labDraw(v) {
  const h = W.hero;
  const light = v.reveal > v.at;
  c.save();
  c.fillStyle = "#11132029";
  c.fillRect(0, 0, 2304, 1296);
  for (let k = 0; k < 135; k++) if (v.blocks[k]) labDrawWall(v, k);
  if (!v.boss) {
    const main =
      v.mark ||
      v.selected ||
      W.to ||
      (p.r.afk ? v.goal : null) ||
      labCurrent(v);
    if (main) {
      const path = labPath(v, h, main);
      if (path.length > 1) {
        c.save();
        c.beginPath();
        c.moveTo(h.x, h.y);
        for (const z of path.slice(1)) {
          const pt = labCoord(z);
          c.lineTo(pt.x, pt.y);
        }
        c.strokeStyle = "#66350c8a";
        c.lineWidth = 9;
        c.stroke();
        c.strokeStyle = "#ffe9a9";
        c.lineWidth = 4;
        c.setLineDash([11, 13]);
        c.lineDashOffset = -v.at * 47;
        c.stroke();
        c.restore();
      }
    }
    for (const t of v.traps) {
      let active = t.on,
        dim = v.calm > v.at,
        warn = !dim && (active || t.wait < 1.4);
      const col = dim ? "#77eec5" : warn ? "#ff7159" : "#deae67";
      oval(
        t.x,
        t.y,
        65,
        54,
        active ? "#ff43199a" : warn ? "#fc4d3738" : "#09071344",
        col,
        3,
      );
      c.save();
      c.translate(t.x, t.y);
      c.rotate(v.at * (warn ? 4 : 1));
      c.strokeStyle = col;
      c.lineWidth = 4;
      for (let j = 0; j < 8; j++) {
        c.rotate(Math.PI / 4);
        c.beginPath();
        c.moveTo(31, -5);
        c.lineTo(48, 0);
        c.lineTo(31, 5);
        c.stroke();
      }
      c.restore();
      if (warn) {
        textW(
          active ? ["火", "霜", "伏"][t.kind] : t.wait.toFixed(1),
          t.x,
          t.y - 10,
          22,
          "#ffebe0",
        );
      }
    }
    for (let q of v.items)
      if (!q.done && !v.blocks[q.n]) {
        oval(
          q.x,
          q.y,
          53,
          22,
          "#4b240761",
          q.type === 2 ? "#74ffea" : "#ffca58",
          3,
        );
        tile(
          q.type === 2 ? "items" : "emblems",
          q.type === 2 ? 13 : 8,
          q.x,
          q.y + 13 + Math.sin(v.at * 2) * 4,
          75,
        );
        textW(
          ["寶匣", "暗匣", "回春泉"][q.type],
          q.x,
          q.y - 68,
          19,
          q.type === 2 ? "#acffe0" : "#ffde8f",
        );
      }
    for (let q of v.points)
      if (!q.done && q.id !== v.carry - 1) {
        const active = [0, 2, 4, 5].includes(v.task) || q.id === v.total;
        const col = active ? "#9dffe3" : "#c3ae94";
        const n = [
          "鑰",
          "燈",
          "印",
          "書生",
          "鎮",
          "貢品",
          "咒石",
          "星",
          "泉火爐"[q.id],
        ][v.task];
        oval(q.x, q.y, 58, 43, active ? "#84ffe651" : "#180b2864", col, 3);
        if (q.guard) continue;
        if (v.task === 3) tile("people", 1, q.x, q.y + 10, 91);
        else {
          tile(
            "emblems",
            [6, 11, 0, 0, 12, 8, 0, 14, 13][v.task],
            q.x,
            q.y + 14,
            71,
          );
          textW(n + " " + (q.id + 1), q.x, q.y - 60, 22, col);
        }
        if (q.t) meter(q.x, q.y + 29, q.t / 3, 90, "#99ffce");
      }
    if (v.escort) {
      const t = v.escort;
      tile("people", 1, t.x, t.y, 95, t.face < 0);
      textW("書生", t.x, t.y - 93, 20, "#b5f4ff");
    }
    const gate = v.portal,
      start = labCoord(v.player),
      open = v.points.length === v.total;
    oval(start.x, start.y, 55, 41, "#ffe17f44", "#ffdc8f", 3);
    textW("起點", start.x, start.y + 25, 21);
    oval(
      gate.x,
      gate.y,
      62,
      46,
      open ? "#69ffcd84" : "#9f39255b",
      open ? "#9fffe4" : "#ec9c75",
      3,
    );
    tile("emblems", 12, gate.x, gate.y + 15, 99);
    textW(
      open ? "出口" : "封門",
      gate.x,
      gate.y - 81,
      22,
      open ? "#aaffd8" : "#ffb49e",
    );
  }
  if (v.tide === 3 && !light && !v.boss) {
    const shadow = c.createRadialGradient(h.x, h.y, 179, h.x, h.y, 574);
    shadow.addColorStop(0, "#120b2300");
    shadow.addColorStop(1, "#120b23b0");
    c.fillStyle = shadow;
    c.fillRect(0, 0, 2304, 1296);
  }
  if (v.sanctuary) {
    const a = v.sanctuary;
    oval(a.x, a.y, 111, 111, "#a4f7ff55", "#aafcfd", 3);
    textW("護身", a.x, a.y - 12, 22, "#e8ffff");
  }
  paintActiveDanger(v.events, v.at, c, 2304, 1296);
  c.restore();
}
function labRadar(dot) {
  const v = W.lab,
    m = mini;
  if (!v) return;
  for (let n = 0; n < 135; n++)
    if (v.blocks[n]) {
      const q = labCoord(n);
      m.fillStyle =
        v.blocks[n] === 2 && v.reveal > v.at ? "#ffe26a" : "#261a1de0";
      m.fillRect(q.x / 12.8 - 5.5, q.y / 7.2 - 8.3, 11, 16.6);
    }
  if (!v.boss) dot(v.portal, "#7cffde", 6);
  for (let q of v.points) if (!q.done) dot(q, "#ffe364", 4);
  for (let q of v.items)
    if (!q.done && !v.blocks[q.n])
      dot(q, q.type === 2 ? "#7ff1dd" : "#ff7841", 3);
}
