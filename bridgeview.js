"use strict";
const $ = (id) => document.getElementById(id),
  canvas = $("land"),
  c = canvas.getContext("2d"),
  assets = {},
  sprites = new Map(),
  rects = [
    [0, 0, 566, 470],
    [570, 5, 498, 468],
    [1080, 7, 456, 465],
    [0, 501, 558, 485],
    [516, 516, 514, 465],
    [1058, 509, 478, 472],
  ];
let b,
  paused = false,
  scene = "lobby",
  rate = 1,
  audioOn = false,
  fullMap = false,
  camera = null,
  seed = 48731,
  last = 0,
  accum = 0,
  rendered = -1,
  stamp = -1,
  asked = false;

audioOn = !!brief.music;
seed = brief.seed;
const ready = Promise.all(
  Object.keys(window.assets)

    .map(async (k) => {
      const i = (assets[k] = new Image());
      i.src = window.assets[k];
      document.documentElement.style.setProperty(
        "--" + k,
        "url(" + i.src + ")",
      );
      await i.decode();
    }),
);
// Wide mode scales the whole desktop. In portrait the HUD stays upright
// and only the battle plane moves. Its DOM rect also maps all taps and drags.
const vertical = matchMedia("(orientation: portrait)");
function scaleView() {
  const scale = Math.min(innerWidth / 1672, innerHeight / 941);
  $("app").style.transform = vertical.matches ? "none" :
    "translate(-50%,-50%) scale(" + scale + ")";
  const view = $("warView");
  camera = null;
  canvas.style.transform = "";
  if (vertical.matches) {
    const w = view.clientWidth, h = view.clientHeight;
    const zoom = fullMap ? Math.min(w / 1672, h / 941) :
      Math.max(w / 1672, h / 925);
    const half = 941 * zoom / 2;
    const roomy = fullMap && h / 2 - half >= Math.max(97, w * .27);
    camera = { w, h, zoom, roomy };
    view.classList.toggle("roomy", roomy);
    view.style.setProperty("--half-map", half + "px");
    followCaptain();
  }
  $("vantage").textContent = fullMap ? "跟身" : "全圖";
  $("vantage").setAttribute("aria-pressed", String(fullMap));
}
function followCaptain() {
  if (!camera) return;
  const {w, h, zoom} = camera;
  const middle = (w - 1672 * zoom) / 2;
  const x = fullMap || !b ? middle :
    clamp(w * .5 - (b.hero.x + (b.side ? -78 : 78)) * zoom, 2 * middle, 0);
  const y = (h - 941 * zoom) / 2;
  canvas.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + zoom + ")";
}
function changeView() {
  fullMap = !fullMap;
  scaleView();
  if (b) info();
}
scaleView();
addEventListener("resize", scaleView);
vertical.addEventListener("change", scaleView);
new ResizeObserver(scaleView).observe($("warView"));
function image(name, i, x, y, w, mirror = false, flash = false) {
  const key = name + " " + i + " " + w + " " + mirror;
  if (!sprites.has(key)) {
    const a = assets[name],
      cw = a.width / 3,
      ch = a.height / 2,
      box =
        name === "army"
          ? rects[i]
          : [(i % 3) * cw + 3, Math.floor(i / 3) * ch + 3, cw - 6, ch - 6];
    if (!a.naturalWidth) return;
    const part = document.createElement("canvas");
    part.width = part.height = w * 2;
    let t = part.getContext("2d");
    t.imageSmoothingQuality = "high";
    if (mirror) {
      t.translate(w * 2, 0);
      t.scale(-1, 1);
    }
    t.drawImage(a, ...box, 0, 0, w * 2, w * 2);
    part.foot=name==="engines"?0:parent.rigFoot(a,...box)*w;
    sprites.set(key, part);
  }
  if (flash) c.globalAlpha = 0.63;
  const sprite=sprites.get(key);
  c.drawImage(sprite,x-w/2,y-w+sprite.foot,w,w);
  if (flash) c.globalAlpha = 1;
}
function oval(x, y, rx, ry, fill, line, width = 2) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (line) {
    c.lineWidth = width;
    c.strokeStyle = line;
    c.stroke();
  }
}
function line(x, y, X, Y, col, w = 2) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(X, Y);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function txt(s, x, y, col = gold, size = 24, brush = false) {
  c.font =
    (brush ? "" : "bold ") +
    size +
    "px " +
    (brush ? "War" : '"Noto Serif CJK TC"') +
    ",serif";
  c.textAlign = "center";
  c.lineWidth = 4;
  c.lineJoin = "round";
  c.strokeStyle = "#180e07e6";
  c.fillStyle = col;
  c.strokeText(s, x, y);
  c.fillText(s, x, y);
}
function meter(x, y, w, ratio, color, h = 6) {
  c.fillStyle = "#1c110bdd";
  c.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
  c.fillStyle = color;
  c.fillRect(x - w / 2, y, clamp(ratio, 0, 1) * w, h);
}
function unit(u, tick) {
  if (u.dead) return;
  let x = Math.round(u.x),
    y = Math.round(u.y),
    hero = u.me,
    cap = u.captain,
    size = hero ? 85 : cap ? 64 : 46,
    bob = Math.sin(u.walk)*1.1,
    swing = Math.max(0, u.swing) * 23 * (u.flip ? -1 : 1);
  oval(x, y, hero ? 32 : cap ? 26 : 16, hero ? 10 : 6, "#160f09a6");
  if (hero) {
    oval(x, y, 46 + 3 * Math.cos(tick * 4), 18, "#20ebc644", cyan, 4);
    oval(x, y, 39, 13, null, "#fcffa2");
  } else if (cap) oval(x, y, 26, 9, "#0002", sides[u.s], 3);
  let skin = hero
    ? ["army", 0, u.flip]
    : cap
      ? [u.s ? "soldiers1" : "soldiers0", u.clan.i % 6, !u.flip]
      : u.role === 2
        ? [u.s ? "guards0" : "fortUnit0", u.s ? 4 : 4, !u.flip]
        : u.s
          ? ["army", u.role ? 5 : 4, !u.flip]
          : ["army", u.role ? 2 : 1, u.flip];
  c.save();
  if(!hero) {c.translate(x,y);parent.recoilPose(c,u,tick);c.translate(-x,-y)}
  if (
    !hero ||
    !parent.drawBridgeHero(c,u,x,y,tick,assets.celestial)
  )
    image(skin[0], skin[1], x + swing, y + bob, size, skin[2], u.flash > 0);
  c.restore();
  if (u.shield > 0 && hero) oval(x, y - 36, 46, 49, "#7affd628", "#ccffec", 3);
  if (!cap) {
    let col = sides[u.s];
    meter(x, y - size + 4, 20, u.hp / u.max, col, 3);
  }
  if (hero) {
    const nearHUD = y < 275;
    meter(
      x,
      nearHUD ? Math.max(210, y) + 23 : y - 130,
      88,
      u.hp / u.max,
      cyan,
      7,
    );
    txt(
      "◆ " + brief.hero,
      x,
      nearHUD ? Math.max(210, y) + 62 : y - 141,
      cyan,
      27,
    );
  }
}
function post(l) {
  const f = b.fort[l],
    color = sides[f.hold],
    x = f.x,
    y = f.y,
    locked = l === 1 && b.phase !== 2;
  let r = l === 1 ? 127 : 101;
  oval(
    x,
    y,
    r,
    r * 0.65,
    locked ? "#e6c98712" : color + "28",
    locked ? "#e4c4899a" : color,
    3,
  );
  c.setLineDash([7, 11]);
  oval(x, y, r - 10, (r - 10) * 0.65, null, "#fff1ad92", 2);
  c.setLineDash([]);
  if (l === 2) {
    image("engines", 1, x, y + 23, 102, true);
    return;
  }
  let h = l === 1 ? 113 : 78,
    offset = Math.sin(b.t * 4) * 4;
  line(x, y + 10, x, y - h - 3, "#372111", 7);
  line(x, y, x, y - h, "#efc47b", 3);
  c.beginPath();
  c.moveTo(x + 2, y - h);
  c.quadraticCurveTo(x + 34, y - h - 9, x + 62, y - h + offset);
  c.lineTo(x + 75, y - h + 3);
  c.lineTo(x + 58, y - h + 23);
  c.lineTo(x + 74, y - h + 51);
  c.quadraticCurveTo(x + 39, y - h + 38, x + 2, y - h + 47);
  c.closePath();
  c.fillStyle = f.hold ? "#184372" : "#991b0c";
  c.fill();
  c.strokeStyle = "#ffc665";
  c.lineWidth = 2;
  c.stroke();
  txt(nation[f.hold], x + 29, y - h + 34, "#ffe19d", 33, true);
}
function badge(x, y, title, ratio, col, w = 209) {
  c.fillStyle = "#180e08df";
  c.beginPath();
  c.roundRect(x - w / 2, y - 29, w, 47, 4);
  c.fill();
  c.strokeStyle = "#f4cb7e9e";
  c.lineWidth = 1.4;
  c.stroke();
  txt(title, x, y - 1, col, 24);
  if (ratio !== null) meter(x, y + 6, w - 15, ratio, col, 6);
}
function fortName(l) {
  const f = b.fort[l],
    x = l === 0 ? 1238 : l === 1 ? 1371 : 1293,
    y = l === 0 ? 178 : l === 1 ? 309 : 738;
  let color = sides[f.hold],
    label = l === 0 ? "驛營" : l === 1 ? "日輪旗" : "炮台";
  let push = f.m * signed(f.hold);
  if (l === 1 && b.phase < 2)
    return badge(x, y, "日輪旗 · 封鎖", null, "#e1c9a3", 185);
  let contest = f.c && f.c[1 - f.hold] > 0;
  let detail = contest
    ? " 爭奪中"
    : l === 2
      ? " " + Math.ceil(b.guns) + "s"
      : l === 0 && !f.hold
        ? " " + b.northReturns + " 次"
        : "";
  badge(
    x,
    y,
    nation[f.hold] + " · " + label + detail,
    (push + 0.74) / 1.74,
    color,
    l === 1 ? 238 : 220,
  );
}
function draw() {
  followCaptain();
  let t = b.t,
    h = b.hero;
  c.save();
  parent.contactShake(c,h,t);
  c.drawImage(assets.moat, 0, 0, 1672, 941);
  c.fillStyle = "#261c121c";
  c.fillRect(0, 0, 1672, 941);
  for (let l of [0, 1, 2]) post(l);
  if (!b.phase && !b.cart.dead) {
    oval(b.cart.x, 456, 53, 14, "#210c0a8f");
    image("engines", 0, b.cart.x, 484, 120);
  }
  if (b.phase === 1 && b.smash < 2.4)
    oval(b.guard.x, b.guard.y, 185, 151, "#c9311564", "#ffb059", 4);
  if (b.blast) {
    let p = b.blast;
    oval(p.x, p.y, 142, 106, "#b9220870", "#ffad6d", 3);
    oval(p.x, p.y, (142 * p.t) / 2.7, (106 * p.t) / 2.7, null, "#ff701f", 4);
  }
  const living = b.units.filter((u) => !u.dead).sort((a, d) => a.y - d.y);
  if (!h.dead) {
    let q = b.to || (!b.manual ? route(b, b.chosen) : null);
    if (q && dist(h, q) > 108) {
      c.setLineDash([9, 9]);
      c.lineDashOffset = -t * 29;
      line(h.x, h.y, q.x, q.y, "#b8ffdaaf", 4);
      c.setLineDash([]);
      oval(q.x, q.y, 27 + 5 * Math.sin(t * 5), 14, "#a1f8bd39", cyan, 3);
    }
  }
  for (let u of living) if (!u.me) unit(u, t);
  if (b.phase < 2) {
    oval(1173, 443, 44, 14, "#260e048e");
    image("guards0", 2, 1173, 453, 126);
  }
  for (let e of b.effects) {
    let r = e.t / e.span,
      p = e.to;
    c.globalAlpha = clamp(r * 1.5, 0, 1);
    if (e.type === "ring")
      oval(
        e.x,
        e.y,
        e.radius * (1 - r) + 1,
        e.radius * (1 - r) * 0.74 + 1,
        e.color + "22",
        e.color,
        8 * r + 1,
      );
    if (e.type === "hit") {
      let x = e.x + (p.x - e.x) * (1 - r),
        y = e.y - 23 + (p.y - e.y) * (1 - r);
      line(x, y, p.x, p.y - 16, e.color, e.radius);
    }
    if (e.type === "fall")
      for (let i = 0; i < 3; i++)
        oval(
          e.x + Math.cos(i * 2) * (1 - r) * 31,
          e.y - 45 * (1 - r),
          3,
          3,
          e.color,
        );
    if (e.type === "arc") {
      let x = e.x + (p.x - e.x) * (1 - r),
        y = e.y + (p.y - e.y) * (1 - r) - 350 * r * (1 - r);
      oval(x, y, 18, 17, "#ff5a1bb8", "#ff9f27", 3);
      oval(x, y, 8, 8, "#ffea6b");
    }
    c.globalAlpha = 1;
  }
  let labels = [];
  for (let u of living)
    if (u.captain && !u.me) {
      let y = u.y - 72;
      if (u.x > 719 && u.x < 957 && y > 271 && y < 342 && !b.phase) y = 253;
      for (
        let k = 0;
        k < 3 &&
        labels.some((v) => Math.abs(v.x - u.x) < 115 && Math.abs(v.y - y) < 28);
        k++
      )
        y -= 30;
      if (
        y < 138 ||
        labels.some((v) => Math.abs(v.x - u.x) < 109 && Math.abs(v.y - y) < 27)
      )
        continue;
      labels.push({ x: u.x, y });
      line(u.x, y + 4, u.x, u.y - 58, sides[u.s], 2);
      txt(
        (u.clan.i === 5 ? "帥 · " : "") + u.clan.name,
        u.x,
        y,
        u.s ? "#beeaff" : "#ffbc99",
        21,
      );
    }
  if (!b.phase) {
    badge(
      853,
      313,
      "正門　" + percent(b.gate.hp / b.gate.max) + "%",
      b.gate.hp / b.gate.max,
      blue,
      179,
    );
    if (!b.cart.dead)
      badge(
        clamp(b.cart.x, 113, 822),
        540,
        "衝車 " + percent(b.cart.hp / b.cart.max) + "%",
        b.cart.hp / b.cart.max,
        red,
        175,
      );
  } else if (b.phase === 1)
    badge(
      1152,
      287,
      "鎮關將 " + percent(b.guard.hp / b.guard.max) + "%",
      b.guard.hp / b.guard.max,
      blue,
      214,
    );
  for (let l of [0, 1, 2]) fortName(l);
  if (b.blast) txt("炮擊！", b.blast.x, b.blast.y + 65, "#fff3b0", 30);
  if (!h.dead) {
    unit(h, t);
    parent.fieldKitDraw(c,b);
    parent.drawStroke(c,h,t,.81);
  }
  c.restore();
  if (!h.dead && h.hp < h.max * 0.24) {
    c.strokeStyle = "#ff200c66";
    c.lineWidth = 13;
    c.strokeRect(0, 112, 1672, 685);
  }
}
function info() {
  const h = b.hero,
    s = b.side,
    t = b.t;
  const alive = [0, 0];
  const counts = camera?.roomy ? [[0, 0], [0, 0], [0, 0]] : null;
  for (const u of b.units) {
    if (u.dead) continue;
    alive[u.s]++;
    if (counts) counts[laneAt(u.y)][u.s]++;
  }
  if (counts) {
    counts.forEach(([red, blue], lane) => {
      const row = $("fronts").children[lane];
      row.firstElementChild.textContent = red;
      row.lastElementChild.textContent = blue;
      const pct = red + blue ? 100 * red / (red + blue) : 50;
      row.style.setProperty("--balance", pct + "%");
    });
  }
  $("hp").style.width = percent(h.hp / h.max) + "%";
  $("family").textContent = nation[s] + "國 · " + h.clan.name + "堂主";
  $("reinforce").textContent =
    "同族在陣 " +
    h.clan.members.filter((u) => !u.dead).length +
    " / 18　斬敵 " +
    b.takedowns;
  $("n0").textContent = nation[0] + "軍　" + alive[0] + " / 108";
  $("n1").textContent = alive[1] + " / 108　" + nation[1] + "軍";
  $("clock").textContent = timeLabel(Math.ceil(LIMIT - t));
  $("objective").textContent =
    (!b.phase
      ? s
        ? "截擊衝車，守住正門"
        : "護送衝車，擊破正門"
      : b.phase === 1
        ? s
          ? "救援鎮關將"
          : "圍攻鎮關將"
        : "入圈奪旗　旗勢 " + Math.ceil(b.charge) + "%") +
    (b.phase === 0 && b.cart.dead
      ? "　衝車 " + Math.ceil(b.cart.dead) + "s 後重整"
      : "");
  $("mainGoal").textContent = [
    s ? "截車守門" : "護車破門",
    s ? "救援主將" : "圍攻主將",
    "入圈搶旗",
  ][b.phase];
  $("march").textContent = b.manual
    ? "自由走位　·　撳路線歸隊"
    : "全堂軍令　·　" + task(b, b.chosen);
  for (const [l, el] of [...document.querySelectorAll(".route")].entries()) {
    el.classList.toggle("on", l === b.chosen);
    if (!vertical.matches) continue;
    const stronghold = b.fort[l];
    el.dataset.flag = l !== 1 || b.phase >= 2
      ? (stronghold.hold === s ? "我方" : "敵方") +
        (stronghold.c?.[1 - stronghold.hold] ? "爭奪" : "佔領")
      : (b.phase ? "守將 " + percent(b.guard.hp / b.guard.max) : "城門 " + percent(b.gate.hp / b.gate.max)) + "%";
    el.classList.toggle("friendly", stronghold.hold === s && (l !== 1 || b.phase === 2));
  }
  for (const [k, el] of [...document.querySelectorAll(".spell")].entries()) {
    el.disabled = h.dead > 0 || b.cd[k] > 0;
    el.lastElementChild.textContent =
      b.cd[k] > 0 ? Math.ceil(b.cd[k]) : "QER"[k];
  }
  $("news").innerHTML = t < b.until ? "<span>" + b.news + "</span>" : "";
  if (stamp !== b.seq) {
    $("channel").innerHTML = b.reports
      .slice(0, 3)
      .map((a) => reportLine(a, false))
      .join("");
    stamp = b.seq;
  }
  $("fall").hidden = !h.dead;
  if (h.dead) {
    $("reviveClock").textContent = "重傷 · " + Math.ceil(h.dead) + " 秒後再戰";
    $("respot").textContent =
      "回營地點　" +
      (s ? "王城東營" : b.fort[0].hold ? "城外大營" : "北橋驛營") +
      "　·　戰事繼續";
    $("rise").disabled = !b.revives;
    $("rise").textContent = "原地再起　餘 " + b.revives + " 次";
  }
  $("rally").hidden = !b.call || !!h.dead;
  if (b.call)
    $("rally").innerHTML =
      "<b>應元帥令　" +
      Math.ceil(b.call.until - t) +
      "s</b><small>傳往" +
      task(b, b.call.lane) +
      (vertical.matches ? "</small>" : " · 空格</small>");
  $("decree").textContent = vertical.matches ? "國王令" : "國王令　G";
  $("decree").hidden = !brief.king || b.ordered;
  const aid = $("aid"),
    a = b.support,
    friend = potentialAlly(b);
  aid.disabled = !!a || b.radioReady > t || !friend;
  if (a)
    aid.innerHTML =
      "<b>" +
      a.g.name +
      (a.arrived ? "已到" : "趕緊嚟") +
      "</b><small>" +
      names[a.lane] +
      "支援　" +
      Math.ceil(a.until - t) +
      "s</small>";
  else if (b.radioReady > t)
    aid.innerHTML =
      "<b>援令整備</b><small>" +
      Math.ceil(b.radioReady - t) +
      "s 後可再求援</small>";
  else if (!friend)
    aid.innerHTML = "<b>援軍已到齊</b><small>兩翼已調往中路</small>";
  else
    aid.innerHTML =
      "<b>" +
      names[b.chosen] +
      (vertical.matches ? "求援</b><small>調" : "求援　F</b><small>調") +
      names[friend.route] +
      " " +
      friend.name +
      " 過嚟</small>";
}
function reportLine(a, timed) {
  return (
    '<div class="' +
    (a.system ? "system" : a.i === 5 ? "king" : "") +
    '">' +
    (timed ? "<small>" + timeLabel(a.at) + " </small>" : "") +
    "<em>〔" +
    a.who +
    "〕</em>" +
    a.msg +
    "</div>"
  );
}

async function begin(side) {
  await ready;
  if (!parent.enlist7(window, true)) return;
  scene = "field";
  b = field(side, seed++);
  b.stroke = parent.beginStroke;
  b.kit=parent.fieldKit();
  b.hero.range=b.kit.range;
  b.classAttack=parent.fieldKitAttack;
  const spells=document.querySelectorAll(".actions .spell b");
  spells[0].textContent=b.kit.names[0];
  spells[2].textContent=b.kit.names[2];
  spells[2].parentElement.title=b.kit.names[2]+" · 同時拉族集結";
  b.enqueue = parent.queueStrike;
  b.resolve = parent.resolveStrikes;
  b.buffer = parent.bufferAction;
  b.contact = (u,v,t,crit,killed)=>parent.registerContact(u,v,t,crit,killed,!audioOn);
  b.pad = parent.mountPad($("hud"),b.keys,()=>{ if(b.auto) drive() });
  parent.bindActions($("hud"),".spell,.route,#aid,#rally,#decree");
  window.addEventListener("blur",b.pad.reset);
  vertical.addEventListener("change",b.pad.reset);
  paused = false;
  stamp = -1;
  rate = 1;
  accum = 0;
  rendered = -1;
  $("speed").textContent = "一倍";
  $("sound").textContent = audioOn ? "靜音" : "開聲";
  $("face").style.backgroundPosition =
    (brief.portrait % 3) * 50 + "% " + (brief.portrait >= 3 ? 100 : 0) + "%";
  for (let k of ["end", "break"]) $(k).hidden = true;
  $("hud").hidden = false;
  if (audioOn) parent.fieldSound7(false);
  b.news = side ? brief.city + "點烽 · 三路迎敵" : "全軍攻城 · 先取北橋驛營";
  b.until = 4.2;
  info();
  draw();
  last = performance.now();
}
function speed() {
  rate = 3 - rate;
  $("speed").textContent = rate === 1 ? "一倍" : "兩倍";
}
function sound() {
  audioOn = !audioOn;
  parent.fieldSound7(!audioOn, true);
  $("sound").textContent = audioOn ? "靜音" : "開聲";
}
function takeCall() {
  if (b && !paused) {
    answer(b);
    info();
  }
}
function seekHelp() {
  if (b && !paused) {
    requestAid(b);
    info();
  }
}
function use(k) {
  if (b && !paused) {
    tactic(b, k);
    info();
  }
}
function order(l) {
  if (b && !paused) {
    if (b.auto) drive();
    moveOrder(b, l);
    info();
  }
}
function pause(halt) {
  if (scene !== "field") return;
  b.pad.reset();
  b.keys.clear();
  paused = halt;
  $("break").hidden = !halt;
  last = performance.now();
  if (!halt) {
    if (audioOn) parent.fieldSound7(false);
    return;
  }
  parent.fieldSound7(true);
  asked = false;
  $("leave").textContent = "撤離戰場";
  $("who").textContent =
    nation[b.side] +
    "國 · " +
    b.hero.clan.name +
    "　" +
    timeLabel(b.t) +
    " 已過";
  $("brief").textContent =
    "正門攻破後可圍攻鎮關將。將倒，兩國爭旗。攻方佔旗令旗勢下跌，跌到零即贏。守方搶返就回升。夠鐘時持旗一方勝。";
  $("campStats").textContent =
    nation[0] +
    "軍復活　北橋 " +
    b.northReturns +
    " 人次　城外 " +
    b.campReturns +
    " 人次";
  $("diary").innerHTML = b.reports.map((a) => reportLine(a, true)).join("");
  $("diary").scrollTop = 0;
}
function askExit() {
  if (!asked) {
    asked = true;
    $("leave").textContent = "確定棄戰？";
    return;
  }
  parent.exitBridge();
}
function conclude() {
  b.pad.dispose();
  scene = "end";
  $("end").hidden = false;
  $("hud").hidden = true;
  parent.fieldSound7(true);
  let result = b.finish === b.side;
  $("verdict").textContent = result ? "大捷" : "惜敗";
  document.querySelector("#end .kicker").textContent =
    brief.city + "　·　" + nation[b.finish] + "國獲勝";
  $("reason").textContent =
    b.charge <= 0
      ? "日輪旗勢盡失，" + nation[0] + "軍攻陷王城。"
      : b.phase === 2
        ? "鳴金之時，日輪旗仍在" + nation[b.finish] + "軍手中。"
        : !b.phase
          ? "戰鼓停下，" + brief.city + "正門屹立不倒。"
          : "時間已盡，鎮關將仍在陣前。";
  $("results").innerHTML = [
    ["堂內斬敵", b.hero.clan.kills],
    ["親手斬敵", b.takedowns],
    ["救援人次", b.heals],
    ["參與易手", b.flips],
    ["響應軍令", b.rescues],
    ["軍功", Math.round(b.score)],
  ]
    .map(([name, n]) => "<div><b>" + n + "</b>" + name + "</div>")
    .join("");
  const events = [
    b.gateAt ? timeLabel(b.gateAt) + " 破門" : "正門未破",
    b.guardAt ? timeLabel(b.guardAt) + " 斬將" : "鎮關將在陣",
    timeLabel(b.t) + " 鳴金",
  ];
  const changes = b.history.filter((k) => k[1] === 1).length;
  const n = Math.max(...b.relief);
  const salute = n
    ? clans[b.side][b.relief.indexOf(n)] + "同袍獲你救治 " + n + " 人次。"
    : b.playerFalls
      ? "你倒地 " + b.playerFalls + " 次，同袍繼續作戰。"
      : "你全程留喺陣上。";
  $("chronicle").innerHTML =
    "<strong>" +
    events.join("　·　") +
    "</strong><br>兩翼易手 " +
    (b.history.length - changes) +
    " 次，日輪旗易手 " +
    changes +
    " 次。<br>" +
    nation[0] +
    "軍喺北營復活 " +
    b.northReturns +
    " 人次。" +
    salute;
  $("payout").textContent = parent.settle7(window, b);
}
function tick(now) {
  if (scene === "field" && !paused && !parent.fishing80) {
    const delta=Math.max(0, Math.min(0.25, (now - last) / 1000)) * rate;
    if(!parent.spendStop(b,delta)) accum += delta;
    while (accum >= stepS && b.finish === null && !parent.stopRemaining(b)) {
      advance(b, stepS);
      accum -= stepS;
    }
    if (rendered !== b.frame) {
      draw();
      if (rendered < 0 || b.frame - rendered >= 3) {
        info();
        rendered = b.frame;
      }
    }
    if (b.finish !== null) conclude();
  }
  last = now;
  requestAnimationFrame(tick);
}
function tap(e) {
  if (!b || paused || scene !== "field") return;
  let box = canvas.getBoundingClientRect(),
    nx = (e.clientX - box.left) / box.width,
    ny = (e.clientY - box.top) / box.height;
  let q = ground(clamp(nx,0,1) * 1672, clamp(ny,0,1) * 941);
  if (b.auto) drive();
  manualTarget(b, q);
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  tap(e);
};
canvas.onpointermove = (e) => {
  if (e.buttons === 1) tap(e);
};
window.addEventListener("keydown", (e) => {
  if (scene !== "field" || !b) return;
  let k = e.key.toLowerCase();
  if (k === "escape" && !e.repeat) {
    pause(!paused);
    return;
  }
  if (paused) return;
  if (
    [
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "a",
      "d",
      "w",
      "s",
    ].includes(k)
  ) {
    if (b.auto) drive();
    b.keys.add(k);
    e.preventDefault();
    return;
  }
  if (k === " ") e.preventDefault();
  if (e.repeat) return;
  if (["q", "e", "r"].includes(k)) use("qer".indexOf(k));
  if (["1", "2", "3"].includes(k)) order(+k - 1);
  if (k === " ") takeCall();
  if (k === "f") seekHelp();
  if (k === "g") kingCall();
});
window.addEventListener("keyup", (e) => b?.keys.delete(e.key.toLowerCase()));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && scene === "field") pause(true);
});
window.addEventListener("blur", () => {
  if (scene !== "field") return;
  b.pad.reset();
  b.keys.clear();
  // Focusing the parent's text-only dialog must not open the tactical
  // pause sheet as well. A real switch to a different window still pauses.
  if (!parent.fishing80 && !parent.document.hasFocus()) pause(true);
});
requestAnimationFrame(tick);

function drive() {
  if (!b || paused || b.finish !== null) return;
  if(!b.auto) b.pad.reset();
  b.auto = !b.auto;
  b.nextDrive = 0;
  b.keys.clear();
  $("driver").textContent = b.auto ? "接手" : "代戰";
  $("driver").classList.toggle("lit", b.auto);
  if (b.auto) moveOrder(b, b.chosen);
  say(b, 0, b.auto ? "副將代戰，自動轉路同出招。" : "堂主接手，自行調兵。");
}
function kingCall() {
  if (!b || !brief.king || b.ordered || paused || b.finish !== null) return;
  b.ordered = true;
  mobilize(b, b.side);
  info();
}
begin(brief.side).catch(() => {
  parent.exitBridge();
  parent.toast("戰場載入失敗，請重新開戰。");
});
