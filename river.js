"use strict";
// Real-time racing uses independent local teams and a shared water surface.
// Input windows follow simulation time, so a muted device is equally playable.
const regattas = [
  ["桃溪初渡", 660, 1.5, "在平靜水面學習划槳，收集鼓氣。"],
  ["潮頭爭先", 1000, 1.3, "橫浪由前方衝過嚟，對準藍色波紋按護舟。"],
  ["十國錦標", 1460, 1.1, "十國精英。每段風向變化，留低鼓氣防備連環水箭。"],
];
const boatColours = [
  "#ff9b7a",
  "#83e7ff",
  "#e7a2ff",
  "#91ffc0",
  "#ffdc68",
  "#dce6ff",
];
const paddleKeys = ["←", "↑", "→", "↓"];
function riverDefaults() {
  return {
    boatTrack: 0,
    boatEntries: [0, 0, 0],
    boatBest: [0, 0, 0],
    boatWins: [0, 0, 0],
    boatPlace: [0, 0, 0],
    boatCraft: [0, 0, 0],
    boatDate: 0,
    boatCombo: 0,
  };
}
function readRiver(r) {
  r.boatTrack = Math.min(2, r.boatTrack);
  r.boatCraft = r.boatCraft.slice(0, 3).map((t) => Math.min(10, t));
}
function canRegatta(j) {
  return (
    !j ||
    (p.r.boatPlace[j - 1] > 0 && p.r.boatPlace[j - 1] <= (j === 1 ? 4 : 3))
  );
}
function boatPanel(j = p.r.boatTrack) {
  today();
  const r = p.r,
    open = canRegatta(j);
  r.boatTrack = j;
  let content =
    '<div class="bannerField riverBanner" style="--bg:' +
    artURL("river0") +
    '"><b>炎武堂 · 龍舟會</b><span>今日首場賞 ' +
    (r.boatDate === r.day ? "已領" : "戰綢 5　·　 30 元寶") +
    "</span></div>" +
    atlasTabs(
      regattas.map((q) => q[0]),
      j,
      "boatPanel",
    ) +
    '<div class="raceScene"><i></i></div>' +
    row(
      "<b>" +
        regattas[j][0] +
        " · " +
        num(regattas[j][1]) +
        " 米</b><br><small>" +
        regattas[j][3] +
        "</small>",
      open
        ? btn("自動出賽", "startBoat(" + j + ",true)")
        : btn("上場", "boatPanel(" + (j - 1) + ")"),
    ) +
    (open
      ? ""
      : "<p>先喺" +
        regattas[j - 1][0] +
        "攞到頭" +
        (j === 1 ? "四" : "三") +
        "名，就可以報名。</p>") +
    row(
      "最佳 " +
        (r.boatPlace[j] ? "第 " + r.boatPlace[j] + " 名" : "未參賽") +
        "　冠軍 " +
        r.boatWins[j] +
        " 次",
      r.boatBest[j] ? (r.boatBest[j] / 100).toFixed(2) + " 秒" : "—",
    ) +
    "<p>睇住船長指令，金色游標入綠色嗰陣按畫面或者方向鍵。每次成功儲鼓氣，連中有加速。<br>Q 鼓舞加速、E 護舟解水箭擋浪、R 旋渦拖慢前列對手。空白鍵切換自動，Esc 暫停。<br>全程有人幫手划。入場唔需要家族等級，完成就有經驗同銅錢，首三名有戰綢同軍餉。</p>";
  modal(
    "regatta",
    "龍舟競渡",
    content,
    btn("家族", "worldPanel('guild')") +
      btn("船塢", "dockyard()") +
      btn("親自領航", "startBoat(" + j + ",false)", true, !open),
  );
}
function dockyard() {
  const r = p.r;
  let body =
    companyBanner() +
    "<p>木料 " +
    num(r.timber) +
    "　·　戰綢 " +
    num(r.silk) +
    "　·　家族貢獻 " +
    num(r.contribution) +
    "</p>" +
    [
      ["船槳", "每階提高船速 1%。"],
      ["戰鼓", "每階鼓舞多 0.2 秒。"],
      ["龍首", "每階護舟多 0.15 秒。"],
    ]
      .map(([k, d], i) => {
        const l = r.boatCraft[i],
          n = l + 1;
        return row(
          "<b>" +
            k +
            " " +
            l +
            " 階</b>　" +
            d +
            "<br><small>" +
            (l >= 10
              ? "已滿階"
              : "木料 " + n * 2 + "、戰綢 " + Math.ceil(n * 0.6)) +
            "</small>",
          btn("改良", "boatUpgrade(" + i + ")", false, l >= 10),
        );
      })
      .join("") +
    "<h3>家族戰績</h3>" +
    regattas
      .map(([n], i) =>
        row(
          n + " · 參賽 " + r.boatEntries[i] + " 次",
          "冠軍 " + r.boatWins[i] + " 次",
        ),
      )
      .join("") +
    row("最長連中 " + r.boatCombo + " 槳", btn("家族聯賽", "familyPanel()"));
  modal(
    "boatCraft",
    "家族船塢",
    body,
    btn("返回", "boatPanel()") +
      btn("換戰旗", "cupWardrobe()") +
      btn("木料", "workshopPanel()"),
  );
}
function boatUpgrade(i) {
  const r = p.r,
    n = r.boatCraft[i] + 1;
  if (n > 10) return;
  if (r.timber < 2 * n || r.silk < Math.ceil(n * 0.6))
    return toast("木料或戰綢不足");
  r.timber -= 2 * n;
  r.silk -= Math.ceil(n * 0.6);
  r.boatCraft[i]++;
  save();
  dockyard();
}
function startBoat(j, auto = false) {
  const r = p.r,
    t = regattas[j];
  if (!t || !canRegatta(j)) return;
  saveWorld();
  newMap("boat", t[0], "river0", p.lv);
  const seed = r.day * 71 + r.boatEntries[j] * 23 + j * 317;
  const a = (W.boat = {
    j,
    auto,
    seed,
    limit: t[1],
    interval: t[2],
    t: -2.75,
    phase: 0,
    power: 2,
    streak: 0,
    best: 0,
    hits: 0,
    perfect: 0,
    pressed: -1,
    stroke: 0,
    flash: 0,
    alert: "",
    water: 0,
    boats: [],
    effect: [],
    cd: [0, 0, 0],
    foam: [],
    events: [],
    wave: j ? 12.4 : 1e6,
    hostile: 0,
    rank: 1,
    wind: 0,
    rival: 0,
    camera: 0,
  });
  r.boatTrack = j;
  for (let i = 0; i < 6; i++) {
    const v = {
      i,
      d: 0,
      speed: 0,
      boost: 0,
      splash: 0,
      block: 0,
      slow: 0,
      bump: 0,
      refresh: 2 + i * 2.7,
      acceleration: 0,
      ideal: i
        ? [15.49, 19.72, 21.94][j] + rand(-0.79, 0.8)
        : 12.6 * (1 + r.boatCraft[0] * 0.01),
      name: i
        ? j === 2
          ? country((r.origin + i + (seed % 4)) % 10)
          : familyNames[1 + ((seed + 5 * i) % 8)]
        : "炎武堂",
      wake: 0.1,
      finish: 0,
      attackAt: 6.3 + 1.42 * i,
    };
    a.boats.push(v);
  }
  worldArt("oars0");
  $("realm").classList.add("racing");
  keys.clear();
  updateBoat();
}
function paddleOrder(n) {
  const a = W.boat;
  return Math.floor(seaRandom(a.seed, n + 58) * 4);
}
function raceMsg(t, c = "#ffe484", secs = 1.04) {
  W.boat.alert = t;
  W.boat.tint = c;
  W.boat.flash = secs;
}
function paddle(i, computer = false) {
  const a = W.boat;
  if (!a || menu || W.clear || a.t < 0 || a.pressed === a.stroke) return;
  const v = a.boats[0],
    q = Math.abs(a.phase - 0.69);
  if (!computer && a.auto) a.auto = false;
  a.pressed = a.stroke;
  if (i !== paddleOrder(a.stroke) || q > 0.24) {
    a.streak = 0;
    raceMsg(
      i !== paddleOrder(a.stroke) ? "錯方向" : a.phase < 0.69 ? "太快" : "太慢",
      "#ff9975",
      0.72,
    );
    return;
  }
  let clean = q < 0.094;
  a.hits++;
  a.streak++;
  a.best = Math.max(a.streak, a.best);
  if (clean) a.perfect++;
  a.power = Math.min(9, a.power + (clean ? 2 : 1));
  v.bump = Math.min(
    computer ? 8.45 : 9.8,
    v.bump +
      (clean ? 5.5 + (computer ? 0 : 0.73) : 3.8) +
      Math.min(0.65, 0.08 * a.streak),
  );
  v.splash = 0.38;
  raceMsg(
    (clean ? "完美 " : "齊心 ") + a.streak + " 連槳",
    clean ? "#ffe785" : "#8bffd6",
    0.67,
  );
  impact(0.085, 0.14, 330);
  tone(105, 52, 0.23, 0.08, "sine");
}
function raceOrder(i) {
  const a = W.boat;
  if (!a || menu || W.clear) return;
  if (i === 3) {
    a.auto = !a.auto;
    updateBoat();
    return;
  }
  if (a.cd[i] > 0 || a.t < 0) return;
  const v = a.boats[0],
    cost = [3, 2, 4][i];
  if (a.power < cost) return raceMsg("要 " + cost + " 點鼓氣", "#ffe4c9");
  let rival = a.boats
    .slice(1)
    .filter((m) => !m.finish)
    .sort((b, c) => c.d - b.d)[0];
  if (i === 2 && !rival) return;
  a.power -= cost;
  a.cd[i] = [7.9, 4.1, 9.2][i];
  if (!i) {
    v.boost = 3.1 + 0.2 * p.r.boatCraft[1];
    raceMsg("擂鼓衝刺！", "#fffaa3");
  }
  if (i === 1) {
    v.block = 2.9 + 0.15 * p.r.boatCraft[2];
    v.slow = 0;
    raceMsg("護舟 · 破浪", "#8affed");
  }
  if (i === 2) {
    if (rival.block <= 0) rival.slow = 3.15;
    a.effect.push({ i: rival.i, life: 2.24 });
    raceMsg("旋渦 · " + rival.name);
  }
}
function boatKey(e, k) {
  if (k === "escape") {
    pauseRace();
    return;
  }
  if (k === " ") {
    e.preventDefault();
    raceOrder(3);
    return;
  }
  const i = [
    "arrowleft",
    "arrowup",
    "arrowright",
    "arrowdown",
    "a",
    "w",
    "d",
    "s",
  ].indexOf(k);
  if (i >= 0) {
    e.preventDefault();
    paddle(i % 4);
    return;
  }
  if (k.length === 1 && "qer".includes(k)) raceOrder("qer".indexOf(k));
}
function pauseRace() {
  if (!W.boat || W.clear) return;
  modal(
    "boatPause",
    "龍舟暫停",
    "<p>指令由左至右，每輪睇最大粒方向掣。游標進入綠色先撳，正中間有雙倍鼓氣。<br>Q 鼓舞、E 護舟、R 旋渦。水箭同橫浪可以用護舟解。撳空白鍵開關自動。</p>",
    btn("離場", "travel(0);boatPanel()") + btn("繼續", "closePanel()", true),
    false,
  );
}
function racePositions(a) {
  return a.boats
    .slice()
    .sort((b, c) =>
      b.finish && c.finish
        ? b.finish - c.finish
        : b.finish
          ? -1
          : c.finish
            ? 1
            : c.d - b.d,
    );
}
function boatStep(dt) {
  const a = W.boat,
    h = a.boats[0];
  a.t += dt;
  if (a.t < 0) return;
  a.flash -= dt;
  a.hostile -= dt;
  a.foam = a.foam.filter((p) => (p.life -= dt) > 0);
  a.effect = a.effect.filter((e) => (e.life -= dt) > 0);
  a.cd = a.cd.map((q) => Math.max(0, q - dt));
  let n = Math.floor(a.t / a.interval);
  if (n !== a.stroke) {
    if (a.pressed !== a.stroke) a.streak = 0;
    a.stroke = n;
    tone(131, 47, 0.23, 0.053);
  }
  a.phase = (a.t / a.interval) % 1;
  const sailing = a.t % 15.4;
  a.wind = a.j === 2 ? (sailing < 5.9 ? 1 : sailing > 11 ? -1 : 0) : 0;
  if (a.auto) {
    let good = seaRandom(a.seed, a.stroke + 28) > 0.15 + 0.14 * a.j;
    if (a.pressed !== a.stroke && a.phase >= (good ? 0.64 : 0.84))
      paddle(paddleOrder(a.stroke), true);
    if (
      ((a.hostile > 0 && a.hostile < 0.8) || a.wave < 0.85 || h.slow > 0) &&
      a.power >= 2 &&
      !a.cd[1] &&
      h.block <= 0
    )
      raceOrder(1);
    else if (a.power >= 3 && !a.cd[0]) raceOrder(0);
    else if (a.power >= 5 && a.rank > 1 && !a.cd[2]) raceOrder(2);
  }
  if (a.hostile <= 0 && a.rival) {
    if (h.block <= 0) {
      h.slow = 1.43;
      raceMsg("中咗水箭 · E 解困", "#ffac91");
    } else raceMsg("擋住水箭！", "#addeff");
    a.rival = 0;
  }
  a.wave -= dt;
  if (a.wave <= 0) {
    for (const b of a.boats) if (b.block <= 0) b.slow = 2.08;
    a.wave = a.j === 1 ? 13.3 : 9.7;
    raceMsg(h.block > 0 ? "破浪！" : "橫浪 · E 解困", "#b5faff");
  }
  for (const b of a.boats) {
    if (b.finish) continue;
    b.boost -= dt;
    b.splash -= dt;
    b.slow -= dt;
    b.block -= dt;
    b.refresh -= dt;
    b.wake -= dt;
    b.bump = Math.max(0, b.bump - dt * 4);
    if (b.i && b.refresh < 0) {
      const act = Math.random();
      if (
        act < (a.j ? 0.48 : 0.24) &&
        !a.rival &&
        a.t > 5 &&
        a.rank <= 3 &&
        a.t - (a.lastShot || 0) > 8 - 0.6 * a.j
      ) {
        a.hostile = 1.83;
        a.rival = b.i;
        a.lastShot = a.t;
      } else if (act > 0.74 || a.wave < 2) b.block = 2.57;
      else b.boost = 1.9;
      b.refresh = rand(6, 12);
    }
    const speed =
      b.ideal *
        (1 + 0.042 * Math.sin(a.t * 1.82 + b.i) + a.wind * 0.087) *
        (b.boost > 0 ? 1.58 : 1) *
        (b.slow > 0 ? 0.43 : 1) +
      b.bump;
    b.speed += (speed - b.speed) * Math.min(1, dt * 4.4);
    b.d += dt * b.speed;
    if (b.d >= a.limit) {
      b.finish = a.t - (b.d - a.limit) / Math.max(1, b.speed);
      b.d = a.limit;
    }
    if (b.wake <= 0) {
      b.wake = b.boost > 0 ? 0.03 : 0.073;
      a.foam.push({
        i: b.i,
        d: b.d,
        dy: rand(-7, 16),
        seed: rand(0.1, 3),
        life: 0.62,
      });
    }
  }
  a.rank = racePositions(a).findIndex((v) => !v.i) + 1;
  if (h.finish) return finishBoat();
}
function finishBoat() {
  const a = W.boat,
    r = p.r,
    h = a?.boats[0];
  if (!a || W.clear || !h.finish) return;
  W.clear = true;
  keys.clear();
  today();
  let j = a.j,
    n = a.rank;
  const xp = Math.round(need() * (0.47 + 0.38 * j + 0.154 * (6 - n))),
    coins = 13000 + 7800 * j + (6 - n) * 2800;
  const first = r.boatDate !== r.day,
    silk = (first ? 5 : 0) + (n <= 3 ? (4 - n) * (1 + j) : 0),
    war = n <= 3 ? 4 - n + j : 0;
  r.boatDate = r.day;
  r.boatEntries[j]++;
  if (n === 1) r.boatWins[j]++;
  r.boatPlace[j] = Math.min(n, r.boatPlace[j] || 7);
  r.boatCombo = Math.max(a.best, r.boatCombo);
  const t = Math.round(h.finish * 100),
    pb = !r.boatBest[j] || t < r.boatBest[j];
  if (pb) r.boatBest[j] = t;
  experience(xp);
  p.cash += coins;
  r.silk += silk;
  r.warCash += war;
  if (first) p.gold += 30;
  r.contribution += 8 + 3 * j + (6 - n);
  r.timber += 3;
  record("boat");
  save();
  let results = racePositions(a)
    .map((v, i) =>
      row(
        "第 " + (i + 1) + " 名　" + v.name,
        v.finish
          ? v.finish.toFixed(2) + " 秒"
          : "仲有 " + Math.round(a.limit - v.d) + " 米",
      ),
    )
    .join("");
  // The positions behind you are the distances at your own finish.
  modal(
    "boatResult",
    "龍舟 · 第 " + n + " 名",
    "<center><b>" +
      regattas[j][0] +
      "　·　" +
      h.finish.toFixed(2) +
      " 秒" +
      (pb ? "　新紀錄！" : "") +
      "</b><p>最長 " +
      a.best +
      " 連槳 · 完美 " +
      a.perfect +
      " 次</p></center>" +
      row(
        "經驗 +" + num(paceXP(xp)) + "　銅錢 +" + num(coins),
        "戰綢 +" + silk + " · 軍餉 +" + war,
      ) +
      row(
        "木料 +3 · 家族貢獻 +" + (8 + 3 * j + (6 - n)),
        first ? "首場元寶 +30" : "",
      ) +
      "<h3>你過線嗰刻</h3>" +
      results,
    btn("返村", "travel(0)") +
      btn("賽程", "travel(0);boatPanel()") +
      (j < 2 && canRegatta(j + 1)
        ? btn("下場", "startBoat(" + (j + 1) + "," + a.auto + ")", true)
        : btn("再戰", "startBoat(" + j + "," + a.auto + ")", true)),
    false,
  );
}
function raceBoatPos(i) {
  const a = W.boat,
    b = a.boats[i],
    h = a.boats[0],
    lane = [2, 1, 0, 3, 4, 5][i];
  const centre = 214 + (1042 * h.d) / a.limit;
  let x = clamp(centre + (b.d - h.d) * (1050 / a.limit + 1.92), 161, 1260);
  if (b.finish) x = 1260;
  return { x, y: 185 + lane * 100 + 4 * Math.sin(W.time * 5 + i) };
}
function paintBoat() {
  const a = W.boat,
    h = a.boats[0],
    im = worldArt("oars0"),
    width = 1440,
    height = 900;
  c.setTransform(land.width / width, 0, 0, land.height / height, 0, 0);
  c.clearRect(0, 0, width, height);
  W.cam = { x: 0, y: 0, vw: width, vh: height };
  if (W.back.naturalWidth) c.drawImage(W.back, 0, 0, width, height);
  else {
    c.fillStyle = "#136557";
    c.fillRect(0, 0, width, height);
  }
  let p = 0;
  for (let y = 141; y < 746; y += 100) {
    c.strokeStyle = "#daffed45";
    c.lineWidth = 1.9;
    c.setLineDash([17, 26]);
    c.lineDashOffset = (h.d * 8) % 43;
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(width, y);
    c.stroke();
    c.setLineDash([]);
    if (p < 6) {
      const i = [2, 1, 0, 3, 4, 5][p];
      c.fillStyle = i ? "#142725ab" : "#891f0ac9";
      c.beginPath();
      c.arc(34, y + 52, 19, 0, tau);
      c.fill();
      textW("" + (p + 1), 34, y + 60, 22, boatColours[i]);
    }
    p++;
  }
  for (let k = 0; k < 74; k++) {
    const x = (k * 196.3 + 1500 - ((h.d * (5 + (k % 4))) % 1500)) % 1500,
      y = 145 + ((k * 67.6) % 586);
    c.globalAlpha = 0.18 + 0.1 * Math.sin(W.time * 1.8 + k);
    c.fillStyle = "#befff4";
    c.fillRect(x, y, 11 + (k % 29), 1 + (k % 2));
  }
  c.globalAlpha = 1;
  let line = 1366;
  for (let y = 144; y < 744; y += 20) {
    c.fillStyle = y % 40 === 24 ? "#f7ce67" : "#742609";
    c.fillRect(line, y, 12, 20);
  }
  textW("終點", line + 26, 166, 22);
  if (a.wave <= 2.67) {
    let wx = raceBoatPos(0).x + a.wave * 420;
    c.lineWidth = 9;
    c.strokeStyle = "#bdf6ff94";
    c.beginPath();
    for (let y = 118; y < 763; y += 7)
      c.lineTo(wx + 19 * Math.sin(y * 0.039 + a.t * 4), y);
    c.stroke();
  }
  for (const m of a.foam) {
    const pos = raceBoatPos(m.i),
      d = 0.62 - m.life;
    c.globalAlpha = m.life;
    oval(
      pos.x - 75 - (a.boats[m.i].d - m.d) * 9,
      pos.y + 14 + m.dy + d * d * 18 * Math.sin(m.seed * 3),
      6 + d * 22,
      1.8 + d * 2,
      "#cdfff7",
    );
  }
  c.globalAlpha = 1;
  for (let b of a.boats) {
    let { x, y } = raceBoatPos(b.i),
      i = b.i,
      k = boatColours[i],
      w = i ? 214 : 235,
      hh = w / 3;
    if (b.slow > 0) oval(x, y + 14, 106, 25, "#6a2cca58", "#e9b7ff", 3);
    if (b.boost > 0) {
      const glow = c.createLinearGradient(x - w + 5, y, x, y);
      glow.addColorStop(0, "#ffcc4300");
      glow.addColorStop(1, "#ffdc65eb");
      oval(x - 99, y + 12, 129, 15, glow);
    }
    if (b.block > 0) oval(x, y - 8, w * 0.59, 45, "#7dfafe30", "#8cdffc", 4);
    oval(x, y + 19, w * 0.41, 12, "#042b2b6b");
    if (im.naturalWidth) {
      const iw = im.naturalWidth / 2,
        ih = im.naturalHeight / 3;
      c.save();
      c.translate(x, y - 8 + (b.splash > 0 ? -3 : 0));
      c.rotate(0.014 * Math.sin(a.t * 6.26 + i * 0.61));
      c.drawImage(
        im,
        (i % 2) * iw + 3,
        Math.floor(i / 2) * ih + 3,
        iw - 6,
        ih - 7,
        -w / 2,
        -hh / 2,
        w,
        hh,
      );
      c.restore();
    }
    for (let k = 0; k < 5; k++) {
      let angle = a.t * 6.23 + i * 0.3;
      let ox = x - 66 + 21 * k,
        oy = y + 9;
      c.strokeStyle = "#ffd087";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(ox, oy);
      c.lineTo(ox - 11 + 10 * Math.cos(angle), oy + 22 + 4 * Math.sin(angle));
      c.stroke();
      if (Math.sin(angle) > 0.2)
        oval(ox - 12, oy + 24, 9, 2, null, "#d9fbff95", 2);
    }
    const delta = Math.round(b.d - h.d);
    const alt = b.finish
      ? "到埗"
      : b.block > 0
        ? "守"
        : b.boost > 0
          ? "衝"
          : b.slow > 0
            ? "受阻"
            : !i
              ? "我方"
              : (delta > 0 ? "+" : "") + delta + "米";
    textW(b.name + " · " + alt, x, y - 33, i ? 20 : 23, i ? k : "#fff3a2");
  }
  if (a.rival) {
    const f = raceBoatPos(a.rival),
      q = raceBoatPos(0),
      t = 1 - clamp(a.hostile / 1.83, 0, 1),
      x = f.x + (q.x - f.x) * t,
      y = f.y + (q.y - f.y) * t - Math.sin(t * Math.PI) * 109;
    oval(x, y, 16, 9, "#52aaf9", "#fffbbc", 3);
  }
  for (let e of a.effect) {
    const { x, y } = raceBoatPos(e.i);
    c.save();
    c.translate(x, y);
    c.scale(1, 0.32);
    for (let j = 0; j < 5; j++) {
      c.lineWidth = 4;
      c.strokeStyle = "#d095ff";
      c.beginPath();
      c.arc(0, 0, 58 + j * 17, e.life * 5 + j, e.life * 5 + j + 2.24);
      c.stroke();
    }
    c.restore();
  }
  if (a.t < 0) {
    textW("開船倒數　" + Math.ceil(-a.t), 720, 345, 58, "#fff7b9");
    textW("睇住游標，入綠色先撳", 720, 514, 32);
  } else if (a.flash > 0) textW(a.alert, 720, 755, 32, a.tint);
  const pos = (a.t < 0 ? 0 : a.phase) * 311;
  c.fillStyle = "#1f100bc9";
  c.fillRect(565, 805, 311, 17);
  c.fillStyle = "#56dba0";
  c.fillRect(705, 805, 149, 17);
  c.fillStyle = "#fff3a3";
  c.fillRect(750, 805, 59, 17);
  c.lineWidth = 1.8;
  c.strokeStyle = "#d6af70";
  c.strokeRect(565, 805, 311, 17);
  c.fillStyle = "#fff";
  c.fillRect(562 + pos, 798, 6, 31);
}
function updateBoat() {
  const a = W.boat;
  if (!a) return;
  const h = a.boats[0],
    wind = a.wind > 0 ? "順風" : a.wind < 0 ? "逆風" : "平水";
  const warning =
    a.hostile > 0
      ? "水箭 " + a.hostile.toFixed(1) + " 秒 · E 護舟"
      : a.wave < 2.7
        ? "橫浪 " + a.wave.toFixed(1) + " 秒 · E 護舟"
        : "鼓氣 " + a.power + " / 9　·　" + wind;
  setWorld(
    "regattaRank",
    "<b>第 " +
      a.rank +
      " 名</b>　" +
      Math.floor(h.d) +
      " / " +
      a.limit +
      " 米　·　" +
      Math.max(0, a.t).toFixed(1) +
      " 秒",
  );
  setWorld(
    "regattaStatus",
    (a.hostile > 0 || a.wave < 2.7 ? "<b>" : "") +
      warning +
      (a.hostile > 0 || a.wave < 2.7 ? "</b>" : ""),
  );
  setWorld(
    "nextPaddles",
    "推桿 "+paddleKeys[a.dir80??1]+"　拍子 <b>" +
      (a.pressed === a.stroke ? "✓" : paddleKeys[paddleOrder(a.stroke)]) +
      "</b><span> › " +
      paddleKeys[paddleOrder(a.stroke + 1)] +
      "　" +
      paddleKeys[paddleOrder(a.stroke + 2)] +
      "</span>",
  );
  setWorld("rowAuto", a.auto ? "自動中" : "手動");
  for (let i = 0; i < 4; i++)
    $("paddle" + i).classList.toggle(
      "highlight",
      a.pressed !== a.stroke && paddleOrder(a.stroke) === i,
    );
  ["Q 鼓舞", "E 護舟", "R 旋渦"].forEach((t, i) => {
    const cost = [3, 2, 4][i],
      cd = a.cd[i],
      b = $("riverAct" + i);
    b.disabled = cd > 0 || a.power < cost;
    setWorld(
      b.id,
      cd > 0 ? Math.ceil(cd) + " 秒" : t + "<small>" + cost + "</small>",
    );
  });
}
