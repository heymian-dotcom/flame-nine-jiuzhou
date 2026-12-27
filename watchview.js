"use strict";
// The path and all effect radii are painted from the simulation coordinates.
// Hover is optional. All actions are also possible with taps.
function watchHud() {
  const a = W.watch;
  if (!a) return;
  let sel = a.pads[a.pad],
    s = sel?.type >= 0 ? watchTowers[sel.type] : null;
  setWorld(
    "fortNews",
    "<b>" +
      a.h.name +
      " · " +
      (a.trial ? "試守" : watchLevels[a.k]) +
      "</b>　城防 " +
      Math.max(0, a.hp) +
      " / " +
      a.start +
      ' <div class="airBar"><i style="width:' +
      Math.max(0, (a.hp * 100) / a.start) +
      '%"></i></div>',
  );
  setWorld(
    "fortWaves",
    "<b>軍資 " +
      a.coins +
      "</b>　" +
      (a.prep
        ? "佈陣中"
        : "第 " + Math.max(1, a.stage) + " / " + a.cap + " 波") +
      (a.king
        ? "　敵將 " +
          Math.ceil(Math.max(0, (100 * a.king.hp) / a.king.max)) +
          "%"
        : "　擊退 " + a.won),
  );
  setWorld("fortAuto", a.auto ? "軍師佈防" : "自己守");
  setWorld("fortSpeed", "× " + a.speed);
  const q = $("fortRush");
  q.disabled = !!(a.stage && a.until <= 0);
  setWorld(
    "fortRush",
    a.prep ? "迎戰" : a.until > 0 ? "迎戰 " + Math.ceil(a.until) : "交戰中",
  );
  for (let j = 0; j < 2; j++) {
    const b = $("fortAct" + j);
    b.disabled = a.cool[j] > 0 || !a.units.length || !a.stage;
    setWorld(
      b.id,
      (j ? "E 援軍" : "Q 火牛") +
        (a.cool[j] > 0 ? " " + Math.ceil(a.cool[j]) : ""),
    );
  }
  let foot = "";
  if (s) {
    const cost = watchCost(sel);
    foot =
      '<div class="fortInfo"><strong>' +
      s[0] +
      " · " +
      sel.rank +
      " 階</strong><small>" +
      (sel.type === 5 || sel.type === 3
        ? s[5]
        : "範圍 " +
          Math.round(watchReach(a, sel)) +
          "　單擊 " +
          Math.round(watchPower(sel) * watchBoost(a, sel)) +
          "　累計 " +
          num(sel.total)) +
      "</small></div>" +
      btn(
        sel.rank === 3 ? "最高階" : "升級 " + cost,
        "watchUpgrade()",
        true,
        sel.rank === 3 || a.coins < cost,
      ) +
      btn("拆除 +" + watchRefund(a, sel), "watchSell()") +
      btn("返回", "W.watch.pad=-1");
  } else
    foot = watchTowers
      .map(
        ([n, cost], i) =>
          '<button class="' +
          (a.chosen === i && !a.auto ? "on" : "") +
          (a.coins < cost ? " low" : "") +
          '" onclick="watchSelect(' +
          i +
          ')">' +
          atlasSprite("fortTower0", i, "fortIcon") +
          "<span>" +
          n +
          "<small>" +
          cost +
          " 軍資</small></span></button>",
      )
      .join("");
  setWorld("fortBuild", foot);
  setWorld(
    "fortPrompt",
    a.shout > 0
      ? a.hint
      : a.prep
        ? "揀守塔，再撳空位「＋」建塔。排好陣就迎戰。"
        : a.auto
          ? "軍師佈防中　·　揀塔手動接管，點敵人集火"
          : a.focus
            ? "集火中 · 點空地取消"
            : "點敵軍集火 · 點已有嘅塔升級",
  );
}
function paintTrail(path, shade, w, dashed = false) {
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = w;
  c.strokeStyle = shade;
  if (dashed) c.setLineDash([5, 16]);
  c.beginPath();
  path.line.forEach((point) => c.lineTo(point.x, point.y));
  c.stroke();
  if (dashed) c.setLineDash([]);
}
function watchRoads(a) {
  c.save();
  const glaze = c.createLinearGradient(0, 0, 0, 850);
  glaze.addColorStop(0, "#0d111bb2");
  glaze.addColorStop(0.23, "#161a2934");
  glaze.addColorStop(0.66, "#270e0d29");
  glaze.addColorStop(1, "#1e0e0bdd");
  c.fillStyle = glaze;
  c.fillRect(0, 0, 1500, 850);
  for (let path of a.paths) paintTrail(path, "#3d251ac7", 69);
  for (let path of a.paths) paintTrail(path, "#dfb56daf", 62);
  for (let path of a.paths) paintTrail(path, "#836342", 56);
  for (let path of a.paths) paintTrail(path, "#d1aa75", 50);
  for (let path of a.paths) {
    paintTrail(path, "#946b4b75", 3, true);
    for (let j = 0; j < path.samples.length; j++) {
      let p = path.samples[j];
      oval(
        p.x + Math.sin(j * 4.14) * 15,
        p.y + Math.cos(j * 3.62) * 19,
        2.1 + (j % 3),
        2,
        "#b28963ae",
      );
    }
    let speed = a.prep ? 36 : 45;
    for (let d = 51 + ((W.time * speed) % 241); d < path.len - 70; d += 241) {
      const q = watchPoint(path, d),
        v = watchPoint(path, d + 4);
      c.save();
      c.translate(q.x, q.y);
      c.rotate(Math.atan2(v.y - q.y, v.x - q.x));
      c.strokeStyle = "#68402a88";
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(-7, -8);
      c.lineTo(5, 0);
      c.lineTo(-7, 8);
      c.stroke();
      c.restore();
    }
  }
  let starts = new Set();
  for (let path of a.paths) {
    const q = path.line[0];
    if (starts.has(q.y)) continue;
    starts.add(q.y);
    c.fillStyle = "#230d18ad";
    c.beginPath();
    c.moveTo(q.x - 56, q.y - 24);
    c.lineTo(q.x + 6, q.y - 24);
    c.lineTo(q.x + 29, q.y);
    c.lineTo(q.x + 6, q.y + 26);
    c.lineTo(q.x - 56, q.y + 26);
    c.closePath();
    c.fill();
    textW("敵", q.x - 17, q.y + 9, 28, "#ffab77");
  }
  const end = a.paths[0].line.at(-1);
  c.save();
  c.translate(end.x, end.y);
  c.fillStyle = "#42382e";
  c.fillRect(-43, -39, 87, 72);
  c.lineWidth = 4;
  c.strokeStyle = "#f5ca74";
  c.strokeRect(-42, -42, 86, 76);
  c.fillStyle = "#6c2316";
  c.fillRect(-28, -30, 56, 66);
  c.fillStyle = "#e1b65e";
  for (let i = -1; i <= 1; i += 2)
    for (let j = 0; j < 3; j++) c.fillRect(i * 17 - 2, j * 19 - 19, 4, 5);
  c.fillRect(-1, -30, 3, 66);
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    c.moveTo(-66 + j * 9, -36 - j * 17);
    c.quadraticCurveTo(-34, -33 - j * 26, 0, -70 - j * 16);
    c.quadraticCurveTo(34, -33 - j * 26, 66 - j * 9, -36 - j * 17);
    c.lineTo(43, -26 - j * 17);
    c.lineTo(-43, -26 - j * 17);
    c.closePath();
    c.fillStyle = "#1e525e";
    c.strokeStyle = "#d3c06c";
    c.fill();
    c.lineWidth = 3;
    c.stroke();
  }
  meter(0, 40, a.hp / a.start, 87, "#6fe7b1");
  c.restore();
  c.restore();
}
function drawWatch() {
  const a = W.watch,
    width = 1500,
    height = 850,
    t = a.t;
  c.setTransform(land.width / width, 0, 0, land.height / height, 0, 0);
  W.cam = { x: 0, y: 0, vw: width, vh: height };
  c.fillStyle = "#36403c";
  c.fillRect(0, 0, width, height);
  if (W.back?.naturalWidth) {
    let h = W.back.naturalHeight / 2,
      y = a.i % 2;
    c.drawImage(
      W.back,
      0,
      y * h + 3,
      W.back.naturalWidth,
      h - 6,
      0,
      0,
      width,
      height,
    );
  }
  watchRoads(a);
  const selected = a.pads[a.pad];
  if (selected)
    oval(
      selected.x,
      selected.y,
      watchReach(a, selected),
      watchReach(a, selected),
      "#ffe07826",
      "#ffe999",
      2,
    );
  if (a.stun) {
    let v = a.stun;
    oval(v.x, v.y, v.r, v.r, "#83dbd532", "#bcffef", 4);
    for (let j = 0; j < 4; j++) {
      let z = j * Math.PI * 0.5 + Math.sin(t * 2) * 0.12,
        x = v.x + 65 * Math.cos(z);
      tile("guards0", 0, x, v.y + 46 * Math.sin(z), 67, x > v.x);
    }
  }
  for (let u of a.pads) {
    let built = u.type >= 0;
    if (!built) {
      oval(u.x, u.y + 6, 39, 28, "#1612129f");
      oval(u.x, u.y, 38, 28, "#33271fbd", "#ffdc91", 2.6);
      oval(u.x, u.y, 31, 23, "#36241292", "#dda75c", 1);
      textW(
        "＋",
        u.x,
        u.y + 12,
        35,
        !a.auto && a.coins >= watchTowers[a.chosen][1] ? "#fff6ac" : "#c8b197",
      );
      continue;
    }
    const color = watchTowers[u.type][6];
    oval(
      u.x,
      u.y + 7,
      47,
      18,
      "#21130c92",
      a.pad >= 0 && selected === u ? "#ffe190" : null,
      4,
    );
    tile(
      "fortTower0",
      u.type,
      u.x,
      u.y + 15 - (u.focus > 0 ? 3 : 0),
      87 + u.rank * 6,
    );
    if (u.mute > 0) {
      oval(u.x, u.y - 25, 40, 40, "#245296a9", "#a1fbff", 3);
      textW("封 " + Math.ceil(u.mute), u.x, u.y - 16, 23, "#daffff");
    }
    for (let j = 0; j < u.rank; j++) {
      const x = u.x + (j - (u.rank - 1) / 2) * 19;
      c.save();
      c.translate(x, u.y + 13);
      c.rotate(Math.PI / 4);
      c.fillStyle = color;
      c.fillRect(-6, -6, 12, 12);
      c.lineWidth = 2;
      c.strokeStyle = "#39250f";
      c.strokeRect(-6, -6, 12, 12);
      c.restore();
    }
  }
  for (let e of a.units.slice().sort((p, q) => p.y - q.y)) {
    let w = e.size * 77,
      lift = e.id === 3 ? 18 : 0,
      x = e.x,
      y = e.y + 11 - lift - Math.abs(Math.sin(e.age * 9 + e.bob)) * 4;
    oval(x, e.y + 5, w * 0.31, w * 0.111, "#270f0c74");
    if (e === a.focus || e.slow > 0)
      oval(
        x,
        e.y + 6,
        w * 0.47,
        w * 0.205,
        null,
        e === a.focus ? "#fee252" : "#6ffafe",
        3,
      );
    if (e.ward > 0)
      oval(x, y - w * 0.45, w * 0.58, w * 0.59, "#f3a65258", "#ffd287", 4);
    c.save();
    if (e.hit > 0) c.filter = "brightness(1.52)";
    tile(
      e.boss ? "fortLord" + Math.floor(a.i / 6) : "fortUnit0",
      e.boss ? a.i % 6 : e.id,
      x,
      y,
      w,
      e.face < 0,
    );
    c.restore();
    if (e.hp < e.max || e.boss)
      meter(
        x,
        y - w - 1,
        e.hp / e.max,
        w * 0.81,
        e.boss ? "#ff7a43" : "#f8584c",
      );
    if (e.boss) textW(a.h.boss, x, y - w - 7, 20, "#ffe589");
    if (e === a.focus) textW("▼", x, y - w - (e.boss ? 35 : 7), 24, "#ffed92");
  }
  for (let e of a.shots) {
    const f = clamp(1 - e.t / e.max, 0, 1);
    if (e.type === 1) {
      let x = e.x + (e.tx - e.x) * f,
        y = e.y + (e.ty - e.y) * f - 235 * f * (1 - f);
      oval(x, y, 11, 11, "#381613", "#ff9b59", 3);
      oval(x - 3, y - 4, 6, 4, "#ffda8f");
    } else {
      c.beginPath();
      c.moveTo(e.x, e.y);
      if (e.type === 4) {
        for (let k = 1; k < 8; k++) {
          let v = k / 8;
          c.lineTo(
            e.x + v * (e.tx - e.x) + 16 * Math.sin(k * 11 + Math.floor(t * 20)),
            e.y + v * (e.ty - e.y) + 12 * Math.cos(k * 9 + Math.floor(t * 20)),
          );
        }
      }
      c.lineTo(e.tx, e.ty);
      c.strokeStyle = e.type === 4 ? "#dc8d26a4" : "#1d4863a1";
      c.lineWidth = e.type === 4 ? 7 : 4;
      c.stroke();
      c.lineWidth = e.type === 4 ? 3 : 2;
      c.strokeStyle = e.col;
      c.stroke();
    }
  }
  for (let v of a.dust) {
    c.save();
    c.globalAlpha = clamp(v.t / v.life, 0, 1);
    const n = v.r * (1 - v.t / v.life);
    oval(v.x, v.y - 18, n, n * 0.7, null, v.col, 4);
    for (let j = 0; j < 6; j++)
      skySpark(
        v.x + Math.cos(j * 1.047) * n,
        v.y - 18 + Math.sin(j * 1.047) * n * 0.7,
        11,
        v.col,
      );
    c.restore();
  }
  if (a.burst > 0) {
    for (let j = 0; j < 12; j++) {
      let x = (1 - a.burst / 0.74) * 1850 - 234 + j * 18,
        y = 159 + j * 42;
      c.beginPath();
      c.lineWidth = 13;
      c.strokeStyle = "#ff894c8c";
      c.moveTo(x - 103, y);
      c.lineTo(x, y + 15);
      c.stroke();
      skySpark(x, y + 15, 21, "#ffe390");
    }
  }
  if (a.light > 0) {
    c.strokeStyle = "#fa352cb5";
    c.lineWidth = 21 * a.light * 3;
    c.strokeRect(0, 0, width, height);
  }
}
