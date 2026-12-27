"use strict";
function skyHud() {
  const a = W.flight;
  if (!a) return;
  const b = a.guardian;
  setWorld(
    "airMiles",
    "<div><strong>" +
      a.road.name +
      "</strong>　" +
      (a.trial ? "試飛" : airTrials[a.tier]) +
      "　·　" +
      (b
        ? "決戰"
        : "航程 " + Math.floor(100 * clamp(a.t / a.period, 0, 1)) + "%") +
      '</div><div class="airBar"><i style="width:' +
      clamp((100 * a.life) / a.max, 0, 100) +
      '%"></i></div><small>耐久 ' +
      Math.ceil(Math.max(a.life, 0)) +
      " / " +
      a.max +
      "　·　拾星 " +
      a.harvest +
      " / " +
      skyStarGoal(a.i, a.tier) +
      "</small>",
  );
  setWorld(
    "airState",
    b
      ? "<div>" +
          a.road.boss +
          "　" +
          Math.ceil(Math.max(0, (b.hp / b.max) * 100)) +
          "%　·　" +
          Math.ceil(a.end - a.t) +
          ' 秒</div><div class="airBar bossBar"><i style="width:' +
          clamp((100 * b.hp) / b.max, 0, 100) +
          '%"></i></div>'
      : "擊落 " + a.slain + "　·　積分 " + a.score,
  );
  setWorld("flyAuto", a.auto ? "自動飛行中" : "手動飛行");
  setWorld(
    "airPower",
    "星晶 " +
      a.power +
      "　" +
      (a.boost > 0 ? "連射 " + Math.ceil(a.boost) + " 秒" : ""),
  );
  const cost = a.rider === 5 ? 3 : 5;
  for (let j = 0; j < 3; j++) {
    const el = $("flySkill" + j);
    el.disabled = a.cool[j] > 0 || (j === 2 && a.power < cost) || a.t < 0;
    setWorld(
      el.id,
      a.cool[j] > 0
        ? a.cool[j].toFixed(1)
        : ["Q 護體", "E 穿雲", "R 萬劍 ×" + cost][j],
    );
  }
}
function skySpark(x, y, r, col, n = 5) {
  c.save();
  c.translate(x, y);
  c.rotate(W.time * 1.4);
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 2 * n; i++) {
    const theta = (i * Math.PI) / n,
      dist = i % 2 ? r * 0.28 : r;
    c.lineTo(Math.cos(theta) * dist, Math.sin(theta) * dist);
  }
  c.closePath();
  c.fill();
  c.restore();
}
function airTile(key, i, x, y, w) {
  tile(key, i, x, y + w / 2, w);
}
function drawSky() {
  const a = W.flight,
    b = a.guardian;
  const width = 1440,
    height = 840,
    t = a.t;
  W.cam = { x: 0, y: 0, vw: width, vh: height };
  c.setTransform(land.width / width, 0, 0, land.height / height, 0, 0);
  c.fillStyle = "#1b2841";
  c.fillRect(0, 0, width, height);
  const img = W.back;
  if (img.naturalWidth) {
    const drift = clamp((a.t + 3) / (a.period + 7), 0, 1),
      u = img.naturalHeight / 2;
    c.drawImage(
      img,
      0,
      u * (a.i % 2) + 1,
      img.naturalWidth,
      u - 2,
      -294 * drift,
      -20,
      1736,
      873,
    );
  }
  const glaze = c.createLinearGradient(0, 0, 0, 840);
  glaze.addColorStop(0, "#0b101b80");
  glaze.addColorStop(0.32, "#0917291c");
  glaze.addColorStop(0.72, "#09172918");
  glaze.addColorStop(1, "#10091179");
  c.fillStyle = glaze;
  c.fillRect(0, 0, 1440, 840);
  // Two depth planes of particulate streaks sketch the wind above the mountains.
  for (let j = 0; j < 46; j++) {
    let speed = 150 + 53 * (j % 7),
      px = 1510 - ((t * speed + 432.7 * j + 4500) % 1596),
      py = 100 + ((j * 71.34) % 626);
    c.fillStyle = j % 3 ? "#fffbe379" : "#ebfcff9a";
    c.fillRect(px, py, (j % 3 ? 0.06 : 0.15) * speed, 1.4 + (j % 3));
  }
  for (let z of a.bars) {
    const live = z.wait <= 0;
    c.fillStyle = live ? "#ffa98899" : "#ff563c56";
    c.fillRect(0, z.y - z.span, 1440, z.span * 2);
    c.lineWidth = 3;
    c.strokeStyle = live ? "#fffbea" : "#ff937f";
    for (let j of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, z.y + j * z.span);
      c.lineTo(1440, z.y + j * z.span);
      c.stroke();
    }
    if (live) {
      for (let j = 0; j < 12; j++) {
        c.beginPath();
        c.strokeStyle = "#fffade";
        c.lineWidth = 4;
        for (let k = 0; k <= 15; k++)
          c.lineTo(
            j * 120 + k * 8,
            z.y + Math.sin(j + k * 1.41 + W.time * 12) * z.span * 0.68,
          );
        c.stroke();
      }
    } else
      textW(
        (z.kind === "ice" ? "落冰" : z.kind === "dive" ? "俯衝" : "雷網") +
          "　" +
          z.wait.toFixed(1),
        707,
        z.y + 7,
        26,
        "#ffe3ad",
      );
  }
  for (let q of a.prizes) {
    const isItem = q.id === 0 || q.id === 1 || q.id === 4,
      s = isItem ? 72 : 119;
    if (isItem) oval(q.x, q.y, 37, 37, "#ffeb9345", "#fff5ae9e", 2);
    airTile("airGoods0", q.id, q.x, q.y, s);
  }
  for (let q of a.aliens) {
    airTile("airGoods0", 5, q.x, q.y + 5 * Math.sin(6 * t + q.phase), 120);
    if (q.hit > 0) skySpark(q.x, q.y, 24, "#ffeebc");
  }
  if (b) {
    c.save();
    if (b.hit > 0) c.filter = "brightness(1.4)";
    if (b.dive > 0 && b.dive < 1.4) {
      c.translate(2 * b.x, 0);
      c.scale(-1, 1);
    }
    airTile("skyBeast0", a.i, b.x, b.y, 278);
    c.restore();
    if (b.gems)
      for (let g of b.gems)
        if (g.hp > 0) {
          c.lineWidth = 6;
          c.strokeStyle = "#c9ffffae";
          c.beginPath();
          c.moveTo(b.x, b.y);
          c.lineTo(g.x, g.y);
          c.stroke();
          oval(g.x, g.y, 41, 41, "#257b78d6", "#8ffff8", 4);
          airTile("airGoods0", 1, g.x, g.y, 64);
          meter(g.x, g.y + 47, g.hp / (84 + a.tier * 20), 77, "#6dfff4");
        }
  }
  for (let z of a.bolts) {
    c.save();
    c.translate(z.x, z.y);
    c.rotate(Math.atan2(z.vy, z.vx));
    const size = z.skill ? 115 : 57;
    c.fillStyle = z.skill ? "#ffc0508c" : "#7efaffbb";
    c.beginPath();
    c.moveTo(-size * 1.3, 0);
    c.lineTo(-8, -9);
    c.lineTo(14, 0);
    c.lineTo(-8, 9);
    c.closePath();
    c.fill();
    c.strokeStyle = z.skill ? "#fff8a1" : "#e5ffff";
    c.lineWidth = z.skill ? 6 : 3;
    c.beginPath();
    c.moveTo(12, 0);
    c.lineTo(-size, 0);
    c.stroke();
    c.restore();
  }
  for (let z of a.rain) {
    oval(z.x, z.y, z.r + 6, z.r + 6, "#50172cd4", "#fff1a4", 2);
    if (z.kind === "moon") oval(z.x, z.y, z.r, z.r, "#e5a4ff", "#fffafa", 5);
    else
      skySpark(z.x, z.y, z.r + 6, z.kind === "fire" ? "#ff6719" : "#ff6658", 7);
    oval(z.x, z.y, z.r * 0.48, z.r * 0.48, "#ffe2a3");
  }
  if (a.shield > 0 || a.dash > 0) {
    oval(a.x, a.y, 90, 85, "#90f2fe3f", "#c3fff8", 4);
    oval(a.x, a.y, 96, 91, null, "#fdf6c481", 3);
  }
  for (let j = 0; j < 3; j++) {
    c.beginPath();
    c.strokeStyle = j ? "#cdfaffb3" : "#92fffceb";
    c.lineWidth = 4;
    c.moveTo(a.x - 28, a.y + 31);
    c.quadraticCurveTo(
      a.x - 135,
      a.y + 55 + j * 9 - 20 * Math.sin(t * 4),
      a.x - (a.dash > 0 ? 364 : 170) - 17 * j,
      a.y + 35 + j * 9 - a.vy * 0.16,
    );
    c.stroke();
  }
  c.save();
  c.translate(a.x, a.y);
  c.rotate(a.tilt);
  if (a.hit > 0 && a.hit % 0.2 < 0.1) c.globalAlpha = 0.48;
  airTile("flyer0", a.rider, 0, 3 * Math.sin(W.time * 8), 151);
  c.restore();
  for (let q of a.sparks) {
    c.save();
    c.globalAlpha = clamp(q.time * 3, 0, 1);
    const u = 1 - q.time / 0.43;
    oval(q.x, q.y, u * 75 * q.large, u * 75 * q.large, null, q.color, 4);
    for (let j = 0; j < 6; j++) {
      const z = (tau * j) / 6;
      skySpark(
        q.x + q.large * 66 * u * Math.cos(z),
        q.y + q.large * 66 * u * Math.sin(z),
        q.large * 17 * (1 - u) + 5,
        q.color,
      );
    }
    c.restore();
  }
  if (t < 0) {
    textW(a.road.name + "　" + Math.ceil(-t), 725, 363, 61, "#ffed95");
    textW("拖住畫面移動　·　飛劍自動發射", 721, 465, 28, "#fff2d4");
  } else if (a.blink > 0) textW(a.warn, 720, 144, 25, "#fff9c3");
  if (t >= 0 && !b)
    textW(
      a.auto ? "自動尋路　·　拖動畫面接管" : "拖動畫面或用方向鍵控制",
      248,
      785,
      21,
      "#ffedc3",
    );
}
