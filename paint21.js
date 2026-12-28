"use strict";
function m21Start(i, l) {
  if (!aidInTown() || p.r.aidStart || !m21CanFight(i, l) || m21Battle) return;
  stopTraining(true);
  p.r.afk = false;
  W.target = W.to = W.guide = null;
  keys.clear();
  saveWorld();
  const b = (m21Battle = m21Create(
    i,
    l,
    l < 3 ? Math.min(1, p.r.m21Road80[3 * i + l]) : 0,
  ));
  menu = "siege21";
  $("overlay").hidden = true;
  $("realm").hidden = true;
  let el = document.createElement("section");
  el.id = "m21Field";
  el.innerHTML =
    '<div class="m21Stage"><div class="m21Top"><div><b>' +
    marchCities[i][0] +
    '</b><span id="m21Summary"></span></div><button onclick="m21Pause()">暫停</button></div><div class="m21Window"><canvas width="1600" height="800" id="m21Play" aria-label="點地面移動，點敵人集火"></canvas></div><div class="m21Order" id="m21Hint"></div><div class="m21Pad">' +
    [
      "Q　" + b.kit.names[0],
      "E　護陣",
      "R　" + b.kit.names[2],
      "F　" + m21Arts[i][0],
    ]
      .map(
        (s, k) =>
          '<button id="m21Key' +
          k +
          '" onclick="m21Use(m21Battle,' +
          k +
          ')">' +
          s.slice(2) +
          "<small></small></button>",
      )
      .join("") +
    '</div><div hidden id="m21Rest"><div><h2>暫停行軍</h2><p>點地面或用 WASD 移動，接近自動出手，點敵人集火。避紅圈、走入青色藥草回血。<br>Q、R 用職業招式　E 護陣回血<br>F ' +
    m21Arts[i].join(" · ") +
    "<br>撤兵保留已過關進度，今場要重新打。</p>" +
    btn("撤兵", "m21Exit(false)") +
    btn("繼續", "m21Pause()", true) +
    "</div></div></div>";
  document.body.appendChild(el);
  clearHands();
  b.pad = mountPad(el.querySelector(".m21Stage"), b.keys);
  bindActions(el, ".m21Pad button");
  let v = $("m21Play"),
    g = v.getContext("2d");
  g.setTransform(1.6, 0, 0, 1.6, 0, 0);
  function tap(e) {
    if (b.halt || b.result) return;
    const box = v.getBoundingClientRect(),
      q = {
        x: clamp(((e.clientX - box.x) / box.width) * 1000, 34, 966),
        y: clamp(((e.clientY - box.y) / box.height) * 500, 98, 483),
      };
    if (e.type === "pointerdown") {
      v.setPointerCapture(e.pointerId);
      b.aim =
        b.units.find(
          (u) =>
            distance({ x: u.x, y: u.y - (u.kind === 5 ? 50 : 21) }, q) <
            (u.kind === 5 ? 61 : 29),
        ) || null;
    }
    b.to = q;
  }
  v.onpointerdown = tap;
  v.onpointermove = (e) => {
    if (e.buttons === 1) tap(e);
  };
  b.last = performance.now();
  function run(now) {
    if (b !== m21Battle) return;
    let delta = Math.min(0.22, (now - b.last) / 1000);
    b.last = now;
    if (!b.halt && !document.hidden && !window.fishing80) {
      if (spendStop(b, delta, now)) delta = 0;
      while (delta > 0 && !b.result && !stopRemaining(b, now)) {
        let s = Math.min(0.04, delta);
        m21Step(b, s);
        delta -= s;
        p.r.minutes += s / 60;
        p.r.dailyMinutes += s / 60;
      }
      if (b.t > b.saved + 6) {
        today();
        save();
        b.saved = b.t;
      }
      if (b.result) return m21Exit(true);
      if (!b.paint || now > b.paint + (p.r.ecoMode ? 32 : 15)) {
        m21Draw(b, g);
        b.paint = now;
      }
    }
    requestAnimationFrame(run);
  }
  requestAnimationFrame(run);
}
function m21Pause() {
  let b = m21Battle;
  if (!b) return;
  b.pad.reset();
  b.halt = !b.halt;
  b.keys.clear();
  $("m21Rest").hidden = !b.halt;
  b.last = performance.now();
}
function m21Exit(over) {
  const b = m21Battle;
  if (!b) return;
  b.pad.dispose();
  m21Battle = null;
  $("m21Field").remove();
  $("realm").hidden = false;
  keys.clear();
  menu = "";
  W.dirty = true;
  let i = b.i,
    l = b.l,
    z = marchCities[i],
    win = b.result === 1;
  if (!over) return l >= 6 ? m21Panel() : m21Town(i);
  let before = m21CanFight(i, 3),
    loot = win ? m21Prize(b) : [];
  tone(win ? 450 : 300, win ? 970 : 117, 0.54);
  const next =
    l >= 6
      ? -1
      : [0, 1, 2, 3, 4, 5].find(
          (j) =>
            m21CanFight(i, j) &&
            (j < 3
              ? p.r.m21Road80[3 * i + j] < 2
              : j === 3
                ? !p.r.m21Wins[i]
                : j === 4
                  ? !(p.r.m21Gold & (1 << i))
                  : !(p.r.m21Event80 & (1 << i))),
        );
  let head =
    l < 3
      ? m21Names[l] + " · " + (b.n + 1) + "/2"
      : l === 5
        ? m21TerrainNames80[i][0] + "奇襲"
        : m21Names[l] + " · " + z[1];
  modal(
    "m21After",
    win ? "大捷" : "重整旗鼓",
    m21Crest(i) +
      "<h3>" +
      head +
      "　·　" +
      aidTime(b.t) +
      "</h3>" +
      (win
        ? "<center>" +
          loot.join("<br>") +
          "</center>" +
          (b.boss
            ? "<p>" + z[5] + "</p>"
            : !before && m21CanFight(i, 3)
              ? "<p>城門已開！可以即刻挑戰城主，亦可繼續收復戰線。</p>"
              : "")
        : "<p>" +
          (b.wagon.hp <= 0
            ? "糧車被毀，記得緊貼糧車，用護陣幫手回復。"
            : "用玄武陣配救援軍策，提高生存力。紅圈落地前開護陣，趁安全先再衝鋒。") +
          "已完成嘅戰役會保留。</p>"),
    btn("回城", l >= 6 ? "m21Panel()" : "m21Town(" + i + ")") +
      (win && next !== 3 && l < 3 && m21CanFight(i, 3) && !p.r.m21Wins[i]
        ? btn("挑戰城主", "m21Ready(" + i + ",3)", true)
        : "") +
      (!win
        ? btn("再戰", "m21Start(" + i + "," + l + ")", true)
        : next >= 0
          ? btn(
              "下一戰 · " + m21Names[next],
              "m21Ready(" + i + "," + next + ")",
              true,
            )
          : btn(
              l >= 6 ? "輪迴征" : b.boss ? "兵印" : "城圖",
              b.boss && l < 6 ? "m21Album(" + i + ")" : "m21Panel()",
              true,
            )),
  );
}
window.addEventListener(
  "keydown",
  (e) => {
    let b = m21Battle;
    if (!b) return;
    e.stopImmediatePropagation();
    let k = e.key.toLowerCase();
    if (k === "tab" || k === "enter") return;
    e.preventDefault();
    if (k === "escape" && !e.repeat) return m21Pause();
    if (b.halt) return;
    b.keys.add(k);
    if (["q", "e", "r", "f"].includes(k) && !e.repeat)
      m21Use(b, "qerf".indexOf(k));
  },
  true,
);
window.addEventListener("keyup", (e) =>
  m21Battle?.keys.delete(e.key.toLowerCase()),
);
window.addEventListener("blur", () => {
  if (m21Battle && !m21Battle.halt) m21Pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && m21Battle && !m21Battle.halt) m21Pause();
});
function m21Draw(b, g) {
  const h = b.h,
    z = marchCities[b.i],
    w = b.wagon,
    e = b.event,
    art = worldArt("marchVale" + ((b.i / 3) | 0));
  const mist = "#fff2ce",
    aqua = "#7dffdb",
    gold = "#ffe187";
  function ellipse(x, y, rx, ry, f, s, l = 2) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    if (f) {
      g.fillStyle = f;
      g.fill();
    }
    if (s) {
      g.strokeStyle = s;
      g.lineWidth = l;
      g.stroke();
    }
  }
  function path(x, y, X, Y, c, w = 2) {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.lineWidth = w;
    g.strokeStyle = c;
    g.stroke();
  }
  function tag(s, x, y, c = mist, sz = 17) {
    g.font = "bold " + sz + 'px "Noto Serif CJK TC","PMingLiU",serif';
    g.textAlign = "center";
    g.lineJoin = "round";
    g.strokeStyle = "#1a100be0";
    g.lineWidth = 4;
    g.strokeText(s, x, y);
    g.fillStyle = c;
    g.fillText(s, x, y);
  }
  function bar(u, y, width, color) {
    g.fillStyle = "#170b08";
    g.fillRect(u.x - width / 2 - 1, y - 1, width + 2, 6);
    g.fillStyle = color;
    g.fillRect(u.x - width / 2, y, width * clamp(u.hp / u.max, 0, 1), 4);
  }
  function sprite(key, id, u, size, flip = false) {
    if (u === h) {
      g.save();
      g.translate(u.x, u.y);
      const done = rigDraw(g, u, size, b.t, flip ? -1 : 1, h.walk, {
        flash: u.flash > 0.06,
      });
      if(!done&&!inAir()&&!echoHero()){
        const face=flip?-1:1;
        if(activeLook()){drawLook(g,activeLook(),face,size);g.restore();return}
        if(activeSteed()){
          const steed=worldArt("steeds0"),id=p.r.stable+2;
          if(steed.naturalWidth){
            const w=steed.naturalWidth/3,h=steed.naturalHeight/2;
            if(flip)g.scale(-1,1);
            atlasPixel80(g,steed,id%3*w+2,h+1,w-4,h-2,-size/2,-size,size,size);
            g.restore();return;
          }
        }
      }
      g.restore();
      if (done) return;
    }
    let a = worldArt(key);
    if (!a.naturalWidth) return;
    let width = a.naturalWidth / 3,
      height = a.naturalHeight / 2;
    let r =
      key === "army"
        ? rects[id]
        : [
            width * (id % 3) + 2,
            height * ((id / 3) | 0) + 2,
            width - 4,
            height - 4,
          ];
    g.save();
    g.translate(u.x, u.y + size * rigFoot(a, ...r));
    if (u === h) fighterPose(g, h, b.t, size, h.walk);
    else recoilPose(g, u, b.t);
    if (flip) g.scale(-1, 1);
    if (u.flash > 0) g.globalAlpha = 0.67;
    g.drawImage(a, ...r, -size / 2, -size, size, size);
    g.restore();
  }
  function marker(u, label, f = 0) {
    let y = u.y;
    ellipse(u.x, y, 57 + 4 * Math.sin(4 * b.t), 27, "#e39c2347", gold, 3);
    ellipse(u.x, y, 44, 21, "#f2b63c28", "#ffeb9c");
    g.beginPath();
    g.arc(u.x, y, 33, -Math.PI / 2, Math.PI * (2 * f - 0.5));
    g.strokeStyle = aqua;
    g.lineWidth = 6;
    g.stroke();
    tag(label, u.x, y + 10, gold, 26);
    g.setLineDash([7, 6]);
    path(h.x, h.y, u.x, u.y, "#ffeaaac4", 2);
    g.setLineDash([]);
  }
  function shape(u, alpha) {
    g.save();
    g.globalAlpha = alpha;
    if (u.r) ellipse(u.x, u.y, u.r, u.r, "#b51306a6", "#ffb26c", 3);
    else {
      g.fillStyle = "#8e090a9c";
      g.fillRect(u.x - u.w / 2, u.y - u.h / 2, u.w, u.h);
      g.strokeStyle = "#ff9556";
      g.lineWidth = 3;
      g.strokeRect(u.x - u.w / 2, u.y - u.h / 2, u.w, u.h);
    }
    g.restore();
  }
  g.fillStyle = "#38291e";
  g.fillRect(0, 0, 1000, 500);
  if (art.naturalWidth)
    g.drawImage(
      art,
      2,
      ((b.i % 3) * art.naturalHeight) / 3 + 2,
      art.naturalWidth - 4,
      art.naturalHeight / 3 - 4,
      0,
      0,
      1000,
      500,
    );
  let shade = g.createLinearGradient(0, 0, 0, 500);
  shade.addColorStop(0, "#130f0c75");
  shade.addColorStop(0.45, "#170d081c");
  shade.addColorStop(1, "#10090368");
  g.fillStyle = shade;
  g.fillRect(0, 0, 1000, 500);
  if (b.terrain && b.terrain.left > 0) {
    const t = b.terrain;
    const danger = [1, 3, 4, 6, 10, 12, 13, 14, 18].includes(b.i),
      color = danger ? "#ffc08a" : "#94fedd";
    ellipse(t.x, t.y, t.r, t.r, danger ? "#91371a56" : "#14856e65", color, 3);
    if (t.to) {
      ellipse(t.to.x, t.to.y, 48, 48, "#14856e85", color);
      path(t.x, t.y, t.to.x, t.to.y, color, 2);
    }
    tag(t.title, t.x, Math.max(94, t.y - t.r - 9), color, 21);
  }
  for (let u of b.zones)
    shape(
      u,
      p.r.ecoMode || reduceMotion.matches
        ? 0.77
        : 0.66 + 0.29 * Math.cos(u.t * 13),
    );
  if (e && !e.done && !e.wait) {
    if (e.falseSpots)
      for (let pt of e.falseSpots) tag("糧", pt.x, pt.y, gold, 28);
    if (e.k === 4 && e.pos === 0)
      path(e.route[0].x, e.route[0].y, e.route[1].x, e.route[1].y, gold, 5);
    marker(
      m21EventTarget(e),
      e.route[e.pos] === e.home ? "營" : m21Tasks[e.k][2],
      e.hold,
    );
  } else if (!b.boss && !e)
    marker(b.goal, ["糧", "旗", "陣"][b.l], b.flag / 2.25);
  if (b.herb) {
    ellipse(b.herb.x, b.herb.y, 29, 19, "#066249cc", aqua);
    tag("藥", b.herb.x, b.herb.y + 7, aqua, 21);
  }
  if (b.to && distance(b.to, h) > 8) {
    ellipse(b.to.x, b.to.y, 15, 9, null, mist);
    ellipse(b.to.x, b.to.y, 6, 3, mist);
  }
  let group = [...b.allies, ...b.units, h];
  if (b.l === 0) group.push(w);
  for (let u of group.sort((x, y) => x.y - y.y)) {
    const x = u.x,
      y = u.y,
      k = u.kind,
      king = k === 5,
      big = k === 6,
      size = king ? 144 : big ? 91 : k === 4 ? 80 : k === 2 ? 68 : 58;
    ellipse(x, y, king ? 49 : 25, king ? 16 : 9, "#2617077a");
    if (u === h) {
      ellipse(x, y, 39, 15, "#1ffbcd52", aqua, 3);
      sprite("army", 0, u, 87, h.flip);
      bar(u, y - 89, 78, aqua);
      tag("主將", x, y - 95, aqua, 16);
    } else if (u === w) {
      const a = worldArt("cart");
      if (a.naturalWidth) g.drawImage(a, x - 51, y - 64, 102, 68);
      bar(w, y - 72, 69, gold);
      tag("糧車", x, y - 77, gold);
    } else if (k === undefined)
      sprite("army", 1 + (b.allies.indexOf(u) % 3), u, 58, !!u.flip);
    else {
      if (u.mirror) tag("鏡影", x, y - 52, "#b1f5ff", 19);
      if (b.aim === u) ellipse(x, y, 36, 13, "#c2431b70", "#ffba70", 3);
      if (king) sprite("marchLord" + ((b.i / 6) | 0), b.i % 6, u, size);
      else if (k === 4) {
        g.save();
        g.translate(x, y - 35);
        if (!p.r.ecoMode && !reduceMotion.matches) g.rotate(b.t);
        g.fillStyle = "#6f2815";
        g.strokeStyle = gold;
        g.lineWidth = 4;
        g.fillRect(-23, -23, 46, 46);
        g.strokeRect(-23, -23, 46, 46);
        g.restore();
        tag(b.boss ? "眼" : "樓", x, y - 28, gold, 27);
      } else if (big) sprite("marchLord3", 3 + ((b.i + b.wave) % 3), u, size);
      else if (k === 2 || k === 3)
        sprite("beast", (b.i + k) % 6, u, size, !u.flip);
      else sprite("army", k === 1 ? 5 : 4, u, size, !u.flip);
      bar(
        u,
        Math.max(6, y - size),
        king ? 122 : big ? 72 : 39,
        k === 4 ? gold : "#ff7554",
      );
      if (king || big || k === 3)
        tag(
          king ? z[1] : big ? (u.barrier ? "鎖鏈護盾" : "統領") : "醫",
          x,
          Math.max(24, y - size - 6),
          gold,
        );
      if (u.stun > 0) tag("✦", x, y - 40, gold, 24);
    }
  }
  for (let u of b.shots)
    path(u.x, u.y - 36, u.target.x, u.target.y - 34, u.color, 2);
  for (let u of b.effects) {
    let t = 1 - u.t / u.life;
    if (u.kind === "impact") shape(u, 1 - t);
    else if (u.kind === "slash") {
      ellipse(
        u.x,
        u.y,
        32 + 187 * t,
        16 + 111 * t,
        "#ffd36336",
        "#ffe9a1",
        6 * (1 - t),
      );
      ellipse(u.x, u.y, 25 + 166 * t, 18 + 98 * t, null, "#fff5d1", 2);
    } else
      for (let j = 0; j < 6; j++)
        ellipse(
          u.x + Math.cos(j) * 26 * t,
          u.y - 40 * t + Math.sin(j) * 19 * t,
          4,
          4,
          gold,
        );
  }
  if (b.frost > 0) {
    g.fillStyle = "#7bc1f636";
    g.fillRect(0, 0, 1000, 500);
  }
  if (b.wards > 0 || b.lifesteal > 0 || b.speed > 0)
    ellipse(h.x, h.y, 59, 24, "#e3bb6e46", "#ffe992", 3);
  if (b.guard > 0) ellipse(h.x, h.y - 39, 52, 53, "#65fbd931", aqua, 3);
  if (b.focus > 0) ellipse(h.x, h.y, 48, 18, null, gold, 3);
  fieldKitDraw(g, b);
  drawStroke(g, h, b.t, 0.77);
  const mid = followField(g.canvas, h.x, 1000);
  if (b.msg > 0) tag(b.message, mid, 61, gold, 24);
  let hint = e
    ? e.done
      ? "擊退剩餘伏兵"
      : e.wait
        ? "先擊倒金甲統領"
        : m21Tasks[e.k][1] + "　" + e.pos + " / " + e.route.length
    : b.boss
      ? b.units.some((u) => u.kind === 4)
        ? "城主免傷，先破金色陣眼"
        : "閃開紅色預警，追擊" + z[1]
      : b.units.length === 0 && b.l === 0
        ? "返到糧車旁，陪佢去金圈"
        : [
            "靠近糧車護送，掃清伏兵",
            "肅清旗圈，站入去奪旗",
            "攻破箭樓，掃清守軍",
          ][b.l];
  if (!b.ui || b.t >= b.ui) {
    b.ui = b.t + 0.12;
    $("m21Summary").textContent =
      "主將 " +
      Math.ceil((100 * h.hp) / h.max) +
      "%　" +
      (b.boss
        ? "城主 " + Math.ceil((b.king.hp / b.king.max) * 100) + "%"
        : m21Names[b.l] +
          " " +
          b.wave +
          "/" +
          b.waves +
          (b.l === 0 ? "　車 " + Math.ceil((100 * w.hp) / w.max) + "%" : "")) +
      "　" +
      Math.floor(b.t) +
      "s";
    $("m21Hint").textContent =
      b.terrain && !e && b.terrain.left > 4 ? m21TerrainNames80[b.i][1] : hint;
    for (let j = 0; j < 4; j++) {
      let el = $("m21Key" + j);
      el.classList.toggle("cooling80", b.cd[j] > 0);
      el.lastElementChild.textContent =
        b.cd[j] > 0
          ? Math.ceil(b.cd[j]) + " 秒"
          : ["近身群攻", "無敵回血", "全場追擊", "城技"][j];
    }
  }
}
