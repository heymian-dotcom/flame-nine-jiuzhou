"use strict";
// All hits, including pets, spells and reflections, pass through the same phase gate.
// Only a live formal encounter can award its loot, once, on completion.
function beginVoyage(i, t = 0, trial = false, route = null, heaven = false) {
  if (heaven && (!courtOpen(i) || route || trial)) return;
  if (route && !chartOpen(route.chart)) return;
  const h = heaven ? heavenCourts[i] : horizons[i],
    r = p.r;
  if (!h || !Number.isInteger(t) || t < 0 || t > 2) return;
  if (!route && !heaven && p.lv < h.lv) return toast("需要 Lv." + h.lv);
  if (game || $("realm").hidden) return;
  const last = W.voyage?.last || {
    zone: r.zone,
    x: r.x,
    y: r.y,
    hp: r.hpRatio,
    afk: r.afk,
  };
  if (["wild", "town"].includes(W.type)) {
    saveWorld();
    Object.assign(last, { x: r.x, y: r.y, hp: r.hpRatio });
  }
  newMap(
    route ? "deep" : "voyage",
    (heaven ? "天關 · " : trial ? "試戰 · " : route ? "星海 · " : "") + h.name,
    h.art,
    h.lv,
    1152,
    835,
  );
  W.far = h;
  W.deep = route;
  const v = (W.voyage = {
    i,
    heaven,
    t,
    trial,
    last,
    stage: 0,
    passes: 0,
    strikes: 0,
    limit: 150,
    timer: 3.2, // Leave time for a complete basic combo before the first seal.
    dash: 0,
    brush: 0,
    flash: 0,
    rumble: 0,
    assisted: t === 0&&!heaven,
    mode: "",
    closed: false,
  });
  const a = (W.stats = worldStats());
  W.hero.hp = a.hp;
  const m = (v.b = spawn(1152, 578, h.j, true, true));
  worldArt("regent" + h.c);
  worldArt("sentry" + h.c);
  m.voyager = true;
  if (heaven) {
    m.far = h;
    m.name = h.boss;
    m.court = true;
    worldArt("heavenKing" + h.c);
  }
  m.drift = 0;
  const base=trial?a:region80(h.lv);
  m.hp=m.max=Math.ceil((trial?55:155)*base.atk*[1,1.84,3.05][t]*(1+(route?.health||0)));
  m.atk=base.hp*[.043,.073,.107][t];
  m.recommended=trial?0:region80(h.lv,t).power;
  m.cd = 2.1;
  r.afk = true;
  W.target = m;
  W.guide = "boss";
  if (route) setupAbyssRoom(v);
  W.enemy = m;
  W.horizonSkill = 0;
  announce(W.far.boss + " · " + W.far.move);
  note((trial ? "練習 · 敵人會跟你嘅能力調整　" : "") + W.far.hint, "#ffe8af");
  $("counter").hidden = false;
  updateWorldUI(true);
}
function voyageTip() {
  const v = W.voyage;
  return (
    (v.trial ? "試戰" : "第 " + Math.min(3, v.stage + 1) + " 段") +
    " · " +
    (W.dangers
      ? W.dangers.tip
      : Math.max(0, Math.ceil(v.limit - W.elapsed)) + " 秒")
  );
}
function voyageOptions() {
  const v = W.voyage,
    h = W.far;
  modal(
    "voyageOptions",
    h.boss,
    (v.heaven ? courtBanner(h) : bossPortrait(h)) +
      "<p>" +
      h.hint +
      "</p><p>推住方向再撳 Q 或「輕功」向前衝 300 步，亦可以點地面移動。探路有自動走位。鏖戰同絕境要自己解招，失手會令首領回 8% 血、增傷兩成，三次就敗陣。</p>" +
      (W.deep ? abyssDescription() : ""),
    btn("撤退", "leaveVoyage(true)") + btn("繼續", "closePanel()", true),
  );
}
function leaveVoyage(reopen = false) {
  const v = W.voyage;
  if (!v) return;
  const r = p.r,
    { zone, x, y, hp, afk } = v.last;
  const deep = !!W.deep;
  Object.assign(r, { zone, x, y, hpRatio: hp, afk });
  travel(zone && canReach(zone) ? zone : 0, true);
  r.afk = !!(afk && r.zone);
  saveWorld();
  if (reopen) {
    if (v.heaven) courtDetail(v.i, v.t);
    else if (deep) abyssPanel();
    else atlasDetail(v.i, v.t);
  }
}
function voyageHud() {
  const v = W.voyage,
    d = W.dangers;
  if (v.closed) return;
  const status = d
    ? d.tip
    : v.stage === 3
      ? "破防 · 全力出擊"
      : "第 " + (v.stage + 1) + " 段 · " + W.far.move;
  const left = d ? Math.max(0, d.duration - d.time) : 0;
  $("counter").classList.toggle("castNow", !!d);
  setWorld(
    "counter",
    "<strong>" +
      status +
      '</strong><div class="chargeTrack"><i style="width:' +
      (d ? (left / d.duration) * 100 : 100) +
      '%"></i></div><div class="farStatus">' +
      (d ? left.toFixed(1) + " 秒" : "化解 " + v.passes + " / 3") +
      "　" +
      (v.t > 0
        ? "失誤 " + v.strikes + "/3"
        : v.assisted && p.r.afk
          ? "協助走位"
          : "手動走位") +
      '</div><div class="counterChoices voyageMoves">' +
      '<button onclick="voyageOptions()">戰術</button><button onclick="voyageDash()" ' +
      (d && v.dash <= 0 ? "" : "disabled") +
      ">" +
      (v.dash > 0 ? "回氣 " + Math.ceil(v.dash) : "Q 輕功") +
      "</button></div>",
  );
}
function voyageHit(m, d) {
  const v = W.voyage;
  if (!v || v.closed) return 0;
  if (m !== v.b) return Math.min(m.hp, d);
  if (
    W.dangers ||
    (v.stage < 3 && m.hp <= Math.ceil(m.max * [0.74, 0.43, 0.15][v.stage]))
  )
    return 0;
  if (W.deep) d = abyssDamage(m, d);
  const gate = v.stage < 3 ? Math.ceil(m.max * [0.74, 0.43, 0.15][v.stage]) : 0;
  const amount = Math.min(
    Math.max(0, m.hp - gate),
    Math.round(d * (v.flash > 0 ? 1.45 : 1)),
  );
  if (m.hp - amount <= gate) v.timer = 0;
  return amount;
}
function voyageThink(m, dt) {
  const v = W.voyage,
    h = W.hero;
  m.hit = Math.max(0, (m.hit || 0) - dt);
  m.swing -= dt;
  m.face = m.x < h.x ? 1 : -1;
  if (m === v.b && W.dangers) {
    m.walk = false;
    return;
  }
  if ((m.cd -= dt) <= 0) {
    m.cd = (m === v.b ? 2.15 : 3.1) - 0.17 * v.stage;
    m.swing = 0.25;
    fxW(
      "shot",
      m.x,
      m.y - 93,
      {
        tx: h.x,
        ty: h.y - 40,
        c: ["#8ef2ff", "#ffa049", "#c5a2f6", "#f7e688"][m.far.c],
      },
      0.32,
    );
    warning80(m,m.atk*(1+v.stage*.18),0,100,.72);
  }
}
function voyageKill(m) {
  const v = W.voyage;
  if (!v || v.closed) return;
  if (!v.trial) {
    p.kills++;
    p.r.mastery[p.r.job]++;
    if (!v.heaven && m.far && m.far.c < 4)
      p.r.horizonBook[m.far.i + (m.boss ? 24 : 0)]++;
  }
  if (m !== v.b) {
    fxW("halo", m.x, m.y, { r: 87, c: "#ffec91" });
    return;
  }
  v.fallen = true;
}
function voyageEnd(win) {
  const v = W.voyage;
  if (!v || v.closed) return;
  v.closed = true;
  W.clear = true;
  W.dangers = null;
  $("counter").hidden = true;
  keys.clear();
  if (v.heaven) return courtEnd(v, win);
  if (W.deep) return abyssEnd(win, v);
  const { i, t, trial } = v,
    h = horizons[i],
    r = p.r;
  let body =
    bossPortrait(h) +
    row(
      (trial ? "試戰 · " : "") +
        horizonTier[t] +
        "　" +
        W.elapsed.toFixed(1) +
        " 秒",
      "化解 " + v.passes + "/3",
    );
  if (!trial && win) {
    const first = !r.farWins[i] && !r.farHard[i] && !r.farPeak[i];
    [r.farWins, r.farHard, r.farPeak][t][i]++;
    r.farBest[i] = Math.min(
      r.farBest[i] || 1e9,
      Math.max(1, Math.round(W.elapsed * 10)),
    );
    const part = 2 + t + Number(v.passes === 3),
      itemDrop = farReward(
        i,
        first || t === 2 || (t === 1 && Math.random() < 0.43),
        part,
      );
    const gold = 18 + 12 * t + (first ? 66 : 0),
      dust = 1 + t + Number(v.passes === 3);
    record("voyage");
    record("boss");
    p.gold += gold;
    r.coreDust += dust;
    r.stardust += 2 + t;
    r.book += 5 + t;
    r.shards += 3 + t;
    experience(need() * (1.06 + 0.54 * t + (first ? 1 : 0)));
    addLoot(itemDrop);
    body +=
      (first ? "<center>首勝 · 專屬裝備已入神兵譜</center>" : "") +
      item(itemDrop, "", "已放入行囊") +
      row(h.relic + "殘片 × " + part, "元寶 " + gold + " · 靈砂 " + dust);
    if (r.autoEquip) wearBest();
    impact(0.22, 0.23, 1300);
    tone(620, 1470, 0.38);
  } else
    body +=
      "<p>" +
      (trial ? "試戰唔消耗藥品，亦唔計戰績同獎勵。" : "") +
      (win
        ? "已完成三段試煉。"
        : h.hint +
          "　" +
          (v.strikes >= 3 && t > 0
            ? "失誤三次會敗退。"
            : W.elapsed >= v.limit
              ? "時間已到。"
              : "")) +
      "</p>";
  save();
  modal(
    win ? "pass" : "failed",
    win ? (trial ? "試戰完成" : "域主伏誅") : "重整旗鼓",
    body,
    btn("回前地", "leaveVoyage()") +
      btn("圖錄", "leaveVoyage(true)") +
      btn(
        trial && p.lv >= h.lv ? "正式討伐" : "再戰",
        "beginVoyage(" + i + "," + t + "," + (trial && p.lv < h.lv) + ")",
        true,
      ),
    false,
  );
}
function voyageTick(dt) {
  const v = W.voyage;
  if (W.elapsed >= v.limit || W.hero.hp <= 0 || (v.t>0&&v.strikes>=3))
    return voyageEnd(false);
  if (v.fallen && (!W.deep || !W.mobs.some((x) => x.alive)))
    return voyageEnd(true);
  v.dash = Math.max(0, v.dash - dt);
  v.flash -= dt;
  if (W.deep) abyssTick(dt);
  if (
    v.stage < 3 &&
    !W.dangers &&
    ((v.timer -= dt) <= 0 ||
      v.b.hp <= Math.ceil(v.b.max * [0.74, 0.43, 0.15][v.stage]))
  ) {
    const move = v.heaven ? 30 + v.i : W.deep ? abyssMechanic(v) : v.i;
    initDanger(move, { x: 1152, y: 676 }, v.stage, v.t, false);
  }
  if (W.dangers) advanceDanger(dt);
}
function horizonWild(dt) {
  if (W.dangers) {
    advanceDanger(dt);
    return;
  }
  if (W.elapsed < W.wait) return;
  const h = W.hero,
    b = W.mobs.find((m) => m.alive && m.boss);
  W.wait = W.elapsed + 9;
  if (b && distance(b, h) < 570) {
    initDanger(
      W.far.i,
      { x: clamp(h.x, 522, 1778), y: clamp(h.y, 514, 835) },
      b.raged ? 1 : 0,
      0,
      true,
    );
    return;
  }
  // Field powers vary by region, even away from a lord.
  const group = W.far.c,
    idx = W.far.j;
  if (group === 0) {
    const dir = idx % 2 ? 1 : -1;
    fxW("halo", h.x, h.y, { r: 154, c: "#7fecfe" });
    if (!W.training && !p.r.afk)
      h.x = clamp(h.x + dir * (40 + 9 * idx), 180, 2115);
    if (idx % 2 === 0) h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * 0.07);
  }
  if (group === 1) {
    const m = nearest(
      h,
      W.mobs.filter((m) => m.alive && m.elite && !m.boss),
    );
    if (m && distance(m, h) < 540) {
      m.raged = true;
      m.stun = 0;
      pop(m, "沙暴", "#ffcc81");
      m.cd = 0.15;
      W.warnings.push({
        x: h.x,
        y: h.y,
        shape: idx % 3,
        r: 115 + idx * 7,
        t: 2.15,
        source: m,
      });
    }
  }
  if (group === 2) {
    for (let m of W.mobs)
      if (m.alive && !m.boss && distance(m, h) < 288) {
        m.stun = 1.2;
        fxW("halo", m.x, m.y, { r: 60, c: "#c492ff" });
      }
    W.cool[idx % 4] = Math.max(0, W.cool[idx % 4] - 4);
  }
  if (group === 3) {
    for (let u = -1; u < 2; u++) {
      const pos = { x: h.x + u * 193, y: h.y + u * (idx % 2 ? 113 : -113) };
      fxW("bolt", pos.x, pos.y, { c: "#ffda8b" }, 0.42);
      for (let m of W.mobs)
        if (m.alive && !m.boss && distance(m, pos) < 147)
          deal(m, W.stats.atk * 1.25, false);
    }
  }
}

// Draw the logic volumes themselves. The auxiliary gold arrow always points at the next interaction.
function drawVoyage() {
  const d = W.dangers,
    h = W.hero,
    f = dangerProgress(d),
    p = liveSpot(d);
  const rect = (x, y, w, h, fill, stroke) => {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
    c.strokeStyle = stroke;
    c.lineWidth = 3;
    c.strokeRect(x, y, w, h);
  };
  c.save();
  const a = d.o;
  if (d.i === 5 || d.i === 3 || d.i === 21) {
    c.fillStyle =
      d.i === 21 ? "#dc6d153b" : d.i === 5 ? "#181c5863" : "#153b5e50";
    c.fillRect(0, 0, 2304, 1296);
  }
  for (const q of d.hazards) {
    if (f > q.end || (q.shape === "trace" && !q.marked)) continue;
    const hot = f >= q.start,
      fill = hot ? "#ff382a96" : "#ff382b40",
      stroke = hot ? "#ffe19c" : "#ff6441";
    c.save();
    c.translate(q.x, q.y);
    if (q.shape === "lane" || q.shape === "cart" || q.shape === "slash") {
      if (q.shape === "slash") c.rotate(Math.atan2(q.dy, q.dx));
      rect(-1450, -q.r, 2900, q.r * 2, fill, stroke);
      c.setLineDash([33, 18]);
      c.beginPath();
      c.moveTo(-1300, 0);
      c.lineTo(1300, 0);
      c.stroke();
      c.setLineDash([]);
      if (q.shape === "cart") {
        const dx = cartPos(q, f);
        if (cartImage.naturalWidth)
          c.drawImage(cartImage, dx - 99, -102, 198, 126);
      }
      if (q.shape === "slash")
        for (let j = 0; j < 3; j++)
          tile("sentry1", 0, (f * 1.95 - 0.98) * 680 - j * 104, 27, 90);
    } else if (q.shape === "palm") {
      rect(-1360, -980, 1360 - q.r, 1960, fill, stroke);
      rect(q.r, -980, 1360 - q.r, 1960, fill, stroke);
    } else if (q.shape === "wave") {
      const wave = q.r * clamp((f - q.start) / (q.end - q.start), 0, 1);
      if (hot) {
        oval(0, 0, wave, wave, null, fill, q.thickness * 1.9);
        oval(0, 0, wave + q.thickness, wave + q.thickness, null, stroke, 4);
      } else {
        c.setLineDash([16, 12]);
        oval(0, 0, q.r, q.r, null, stroke, 3);
      }
    } else if (q.shape === "outside") {
      c.beginPath();
      c.rect(-1350, -800, 2700, 1600);
      c.arc(0, 0, q.r, 0, tau);
      c.fillStyle = fill;
      c.fill("evenodd");
      oval(0, 0, q.r, q.r, null, skyBlue, 4);
    } else if (q.shape === "piece") {
      oval(0, 0, 70, 61, q.white ? "#faf3dfcd" : "#16161aed", stroke, 4);
    } else {
      oval(0, 0, q.r, q.r, d.i === 14 ? "#220d24bb" : fill, stroke, 3);
      if (!hot)
        oval(0, 0, (q.r * f) / q.start, (q.r * f) / q.start, "#ff462b3d");
      if (d.i === 0) tile("emblems", 2, 0, 9, 62);
      if (d.i === 18)
        tile("sentry3", 0, 0, 15 - 136 * (1 - clamp(f / q.start, 0, 1)), 64);
    }
    c.restore();
    if (!["palm", "wave", "cart", "trace"].includes(q.shape))
      textW(q.label, q.x, q.y + 9, 21, "#ffe2c6");
  }
  if (d.rule === "order" && d.spots.length > 1) {
    c.beginPath();
    c.lineWidth = 3;
    c.setLineDash([10, 9]);
    c.strokeStyle = "#ffe784ad";
    for (let q of d.spots) c.lineTo(q.x, q.y);
    c.stroke();
    c.setLineDash([]);
  }
  for (let j = 0; j < d.spots.length; j++) {
    const q = d.spots[j],
      done = d.rule === "order" && j < d.done,
      current = q === p;
    if (done) c.globalAlpha = 0.45;
    const fill =
      q.shape === "piece"
        ? q.white
          ? "#fff3e0df"
          : "#17181afa"
        : q.color + "38";
    oval(
      q.x,
      q.y,
      q.r,
      q.shape === "piece" ? 61 : q.r,
      fill,
      q.color,
      current ? 5 : 3,
    );
    oval(q.x, q.y, q.r * 0.76, q.r * 0.76, null, q.color + "96", 2);
    if (current) {
      c.beginPath();
      c.arc(q.x, q.y, q.r + 9, -Math.PI * 0.5, tau * f - Math.PI * 0.5);
      c.lineWidth = 5;
      c.strokeStyle = pathGold;
      c.stroke();
    }
    if (d.i === 16) fxStill(q.x, q.y);
    if (d.i === 13) tile("sentry2", 1, q.x, q.y + 4, 69);
    if (d.i === 4) oval(q.x, q.y - 16, 22, 22, "#fffbedde", "#fff", 3);
    textW(done ? "✓" : q.label, q.x, q.y + 22, 23, done ? "#c8ff9d" : q.color);
    c.globalAlpha = 1;
  }
  if (p && distance(h, p) > 74) {
    c.translate(h.x, h.y);
    c.rotate(Math.atan2(p.y - h.y, p.x - h.x));
    const len = Math.min(distance(h, p) - 30, 143);
    c.beginPath();
    c.moveTo(36, 0);
    c.lineTo(len, 0);
    c.strokeStyle = "#ffed8e";
    c.setLineDash([6, 8]);
    c.lineWidth = 4;
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.moveTo(len + 17, 0);
    c.lineTo(len - 11, 13);
    c.lineTo(len - 11, -13);
    c.closePath();
    c.fillStyle = pathGold;
    c.fill();
    c.strokeStyle = "#622512";
    c.lineWidth = 1;
    c.stroke();
  }
  c.restore();
}
function fxStill(x, y) {
  for (let i = -1; i <= 1; i++)
    oval(
      x + 21 * i,
      y - 38 + 5 * Math.sin(W.time * 7 + i),
      17,
      24 + 7 * Math.sin(W.time * 11 + i),
      "#fb992e99",
      "#fff168",
      2,
    );
}

// A pattern is made of telegraphed hazards, safe ground and ordered interactions.
// Telegraphs, touch tests, the hint arrow and the easy-mode guide share the same geometry.
const skyBlue = "#71fff1",
  emberRed = "#ff563b",
  pathGold = "#ffe27d";
function initDanger(i, o, s, t, wild) {
  const h = W.hero,
    mirror = s % 2 ? -1 : 1,
    x = o.x,
    y = o.y,
    sign = (i + s) % 2 ? 1 : -1;
  const pt = (dx, dy) => ({ x: x + mirror * dx, y: y + dy }),
    here = { x: h.x, y: h.y };
  const d = (W.dangers = {
    i,
    o,
    here,
    s,
    t,
    wild,
    mirror,
    time: 0,
    spots: [],
    hazards: [],
    done: 0,
    fault: 0,
    hold: 0,
    required: 0,
    rule: "evade",
    tip: chartName(i).move,
    duration: [5.4, 4.6, 3.95][t],
    guide: null,
  });
  const danger = (p, r, start, end, label, shape = "circle", extra = {}) =>
    d.hazards.push({ ...p, r, start, end, label, shape, ...extra });
  const spot = (p, r, label, color = skyBlue) =>
    d.spots.push({ ...p, r, label, color });
  const order = (tip) => {
    d.rule = "order";
    d.tip = tip;
    d.required = d.spots.length;
  };
  const hold = (tip, n = 0.38) => {
    d.rule = "hold";
    d.tip = tip;
    d.required = n;
  };
  const safe = (a, txt) => {
    d.guide = a;
    d.tip = txt;
  };
  const first = pt(218 * sign, 148),
    second = pt(-225 * sign, -94);
  switch (i) {
    case 0:
      for (let n = -1; n <= 1; n++)
        danger(
          { x: here.x + n * 210, y: here.y + n * 72 },
          116,
          0.32 + 0.095 * (n + 1),
          0.8,
          "火藥",
        );
      danger({ x, y: y - 90 }, 69, 0.68, 0.96, "錨鏈", "lane");
      safe(pt(-352, 207), "離開紅圈同錨鏈");
      break;
    case 1:
      spot(pt(254, 148), 77, "翻殼", skyBlue);
      if (s > 0) spot(pt(-179, 100), 76, "破甲", pathGold);
      danger(pt(0, 0), 85, 0.52, 1, "硬殼");
      order("踩螺印翻轉硬殼");
      break;
    case 2:
      spot(pt(302, 128), 81, "開炮", pathGold);
      for (let n = 0; n <= s; n++)
        danger(pt(-240 + n * 165, 40), 96, 0.46 + n * 0.13, 0.94, "落木");
      order("靠近弩座開炮");
      break;
    case 3:
      spot(pt(-205, 125), 123, "換氣");
      hold("跟氣泡移動換氣", 0.4);
      break;
    case 4:
      for (let j = 0; j < 3; j++) {
        const p = pt((j - 1) * 240, j === 1 ? 216 : 119);
        if (j === (s + 2) % 3) spot(p, 83, "真珠", "#fff8e6");
        else danger(p, 91, 0.18, 1, "假珠");
      }
      order("揀白色明珠");
      break;
    case 5:
      spot(pt(-189, 94), 125, "風眼", pathGold);
      hold("跟住黃金風眼", 0.39);
      break;
    case 6: {
      let angle = Math.atan2(here.y - y, here.x - x);
      const dx = Math.cos(angle),
        dy = Math.sin(angle);
      danger(o, 86, 0.42, 0.89, "騎陣", "slash", { dx, dy });
      if (s > 0)
        danger(
          { x: x + dy * 216, y: y - dx * 216 },
          73,
          0.54,
          0.95,
          "騎陣",
          "slash",
          { dx, dy },
        );
      safe({ x: x - dy * 220, y: y + dx * 220 }, "避開騎軍衝鋒線");
      break;
    }
    case 7: {
      const gap = pt(s === 2 ? 0 : 138, 74);
      danger(gap, 120, 0.57, 1, "石掌", "palm");
      spot(gap, 86, "罅隙");
      hold("企入兩掌之間", 0.32);
      break;
    }
    case 8:
      danger(here, 135, 0.3, 0.79, "本體");
      danger({ x: 2 * x - here.x, y: 2 * y - here.y }, 142, 0.51, 0.95, "倒影");
      if (s > 0) danger(pt(0, 0), 105, 0.68, 0.94, "折光");
      safe(pt(sign * 330, 185), "離開本體同倒影");
      break;
    case 9:
      for (let j = -1; j <= 1; j++)
        danger(
          pt(0, j * 219 - 12),
          54,
          0.26 + (j + 1) * 0.17,
          0.64 + (j + 1) * 0.17,
          "礦車",
          "cart",
          { dir: j === 0 ? -mirror : mirror },
        );
      safe(pt(sign * 130, s === 1 ? -121 : 98), "行去兩條路軌之間");
      break;
    case 10:
      danger(o, 405, 0.2, 0.87, "震波", "wave", { thickness: 76 });
      if (s > 0) danger(o, 405, 0.53, 1, "餘震", "wave", { thickness: 61 });
      safe(pt(0, 0), "避過震波，貼近象腳");
      break;
    case 11:
      spot(pt(-278, 154), 91, "淬火", "#70e4ff");
      danger(here, 125, 0.29, 0.58, "熔火");
      danger(pt(210, -68), 139, 0.54, 0.99, "熔岩");
      order("入水槽降温");
      break;
    case 12:
      spot(pt(-290, 70), 101, "上船", pathGold);
      spot(pt(287, 70), 110, "上岸", skyBlue);
      d.duration += 0.7;
      order("先上船，再過對岸");
      break;
    case 13:
      spot(pt(-214, 145), 84, "一");
      spot(pt(14, 205), 86, "二");
      spot(pt(250, 45), 87, "三");
      order("按次序點亮三盞燈");
      break;
    case 14:
      for (let j = 0; j < 6; j++)
        d.hazards.push({
          ...here,
          r: 92,
          start: 0.3 + j * 0.11,
          end: 1,
          label: "墨",
          shape: "trace",
          capture: 0.03 + j * 0.11,
          marked: false,
        });
      d.tip = "一路行，避開墨池";
      break;
    case 15:
      spot(here, 85, "回溯點", pathGold);
      d.spots[0].fixed = true;
      d.rule = "rewind";
      d.tip = "行開引走落雷";
      danger(here, 159, 0.75, 0.97, "雷", "trace", {
        capture: 0.46,
        marked: false,
      });
      d.guide = pt(-310, 192);
      break;
    case 16:
      spot(pt(258, 152), 87, "解鎖", "#ffbc69");
      d.ice = true;
      danger(here, 108, 0.5, 0.92, "冰刺");
      danger(pt(-200, 68), 95, 0.65, 1, "冰刺");
      order("到火盆解冰鎖");
      break;
    case 17:
      spot(pt(-242, 105), 115, "生", "#8dff98");
      danger(pt(242, 105), 144, 0.35, 1, "死");
      hold("企喺「生」字上面", 0.34);
      break;
    case 18:
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) {
          if (j === sign && k === 1) continue;
          const z = ((j + 4) * 2 + k + 4 + s) % 3;
          danger(
            pt(j * 199, k * 151),
            108,
            0.29 + z * 0.22,
            0.55 + z * 0.22,
            "隕石",
          );
        }
      safe(pt(sign * 254, 191), "搵空位避隕石");
      break;
    case 19:
      spot(pt(-245, 95), 80, "採粉", pathGold);
      spot(pt(220, -74), 91, "送粉", "#e09aff");
      danger(pt(36, 194), 94, 0.18, 1, "毒花");
      order("採金粉，送去紫花");
      break;
    case 20:
      if (s === 1) {
        danger(o, 256, 0.53, 1, "滿月");
        safe(pt(-335, 168), "滿月 · 走出紅圈");
      } else {
        danger(o, 158, 0.44, 1, "新月", "outside");
        spot(pt(0, 85), 84, "新月");
        hold("新月 · 留喺內圈", 0.31);
      }
      break;
    case 21:
      spot(pt(-252, 90), 112, "樹影", "#a3c9ff");
      d.rule = "eclipse";
      d.tip = "日蝕 · 躲進樹影";
      break;
    case 22: {
      const white = s % 2 === 1;
      for (let n = -1; n <= 1; n++)
        for (let k = -1; k <= 1; k++) {
          let p = pt(n * 178, k * 144 + 20),
            a = (n + k) % 2 === 0;
          const z = {
            ...p,
            r: 76,
            label: a ? "白" : "黑",
            white: a,
            shape: "piece",
          };
          if (a === white) d.spots.push({ ...z, color: skyBlue });
          else d.hazards.push({ ...z, start: 0.52, end: 1 });
        }
      hold(white ? "白棋 · 企喺白子" : "黑棋 · 企喺黑子", 0.31);
      break;
    }
    case 23:
      d.duration += 0.8;
      spot(pt(-237, 121), 76, "一星", pathGold);
      spot(pt(0, -120), 76, "二星", pathGold);
      spot(pt(243, 121), 87, "星門");
      if (s > 0)
        danger(pt(-210, 110), 90, 0.6, 0.94, "追星", "trace", {
          capture: 0.23,
          marked: false,
        });
      order("一星、二星、入門");
      break;
  }
  if (i >= 30) courtPattern(d, pt, danger, spot, order, hold, safe);
  else if (i >= 24) islandPattern(d, pt, danger, spot, order, hold, safe);
  if (wild) d.duration = 4.6;
  if (W.deep) d.duration *= W.deep.haste || 1;
  if (W.voyage) {
    W.to = null;
    W.voyage.dash = 0;
  }
  note(chartName(i).move + " · " + d.tip, "#ffe8a4");
  if (!wild) tone(470, 840, 0.28, 0.062);
}
function dangerProgress(d) {
  return clamp(d.time / d.duration, 0, 1);
}
function liveSpot(d) {
  if (d.rule === "order") return d.spots[d.done];
  if (d.i >= 24 && d.i < 30) return islandGoal(d);
  if (d.i === 22) return nearest(W.hero, d.spots);
  if (d.i === 14) {
    const a = dangerProgress(d) * 5.2 - 0.5;
    return { x: d.o.x + Math.cos(a) * 294, y: d.o.y + Math.sin(a) * 191 };
  }
  if (d.rule === "rewind" && d.rewound) return d.here;
  return d.guide || d.spots[0];
}
function towardSpot(d) {
  const p = liveSpot(d);
  if (!p) return;
  return { x: clamp(p.x, 185, 2110), y: clamp(p.y, 286, 1074) };
}
function voyageDash() {
  const v = W.voyage,
    d = W.dangers;
  if (!v || !d || v.dash > 0 || menu || W.clear) return;
  const h=W.hero,{dx,dy}=readDrive(),len=Math.hypot(dx,dy);
  if(!len)return toast("推住方向掣再衝");
  fxW("halo",h.x,h.y,{r:98,c:"#edfcff"});
  h.x=clamp(h.x+300*dx/len,180,2115);
  h.y=clamp(h.y+300*dy/len,280,1080);
  W.to = null;
  W.manual = 0.19;
  W.shield = Math.max(0.75, W.shield);
  v.dash = 1.75;
  fxW("halo", h.x, h.y, { r: 109, c: skyBlue });
  tone(380, 1280, 0.18);
}
function voyageSteer(dt) {
  const d = W.dangers,
    v = W.voyage;
  if (!d || !v.assisted || !p.r.afk || W.manual > 0) return;
  const goal = towardSpot(d);
  if (!goal) return;
  W.to = distance(W.hero, goal) > 5 ? goal : null;
}
function dangerHit(q, h, f) {
  if (f < q.start || f > q.end) return false;
  const x = h.x - q.x,
    y = h.y - q.y;
  switch (q.shape) {
    case "palm":
      return Math.abs(x) > q.r;
    case "lane":
      return Math.abs(y) < q.r;
    case "cart":
      return Math.abs(y) < q.r && Math.abs(x - cartPos(q, f)) < 113;
    case "slash":
      return Math.abs(x * q.dy - y * q.dx) < q.r;
    case "wave":
      return (
        Math.abs(distance(q, h) - (q.r * (f - q.start)) / (q.end - q.start)) <
          q.thickness && distance(q, h) > 78
      );
    case "outside":
      return distance(q, h) > q.r;
    default:
      return distance(q, h) < q.r;
  }
}
function cartPos(q, f) {
  return q.dir * (clamp((f - q.start) / (q.end - q.start), 0, 1) * 1320 - 660);
}
function advanceDanger(dt) {
  const d = W.dangers,
    h = W.hero,
    old = dangerProgress(d);
  d.time += dt;
  const f = dangerProgress(d),
    p = d.spots[0];
  if (d.i >= 30) courtMotion(d, f);
  else if (d.i >= 24) islandTime(d, f, dt);
  if (d.i === 3) {
    p.x = d.o.x + d.mirror * (-193 + 425 * f);
    p.y = d.o.y + 98 + Math.sin(f * 6.28) * 63;
  }
  if (d.i === 5) {
    const a = f * 3.83 - 0.66;
    p.x = d.o.x + Math.cos(a) * d.mirror * 210;
    p.y = d.o.y + Math.sin(a) * 161;
  }
  if (d.i === 21) {
    p.x = d.o.x + d.mirror * (-283 + 360 * f);
    p.y = d.o.y + 120 * Math.cos(1.43 * f);
  }
  for (const q of d.hazards) {
    if (q.shape === "trace" && f >= q.capture && !q.marked) {
      q.marked = true;
      q.x = h.x;
      q.y = h.y;
    }
    if (q.start > old && q.start <= f && q.shape === "circle")
      fxW("bolt", q.x, q.y, { c: emberRed }, 0.26);
    if (dangerHit(q, h, f)) d.fault += dt;
  }
  if (d.rule === "rewind" && !d.rewound && f >= 0.64) {
    d.rewound = true;
    W.to = null;
    h.x = d.here.x;
    h.y = d.here.y;
    d.tip = "時光倒轉";
    pop(h, "回溯", pathGold, 23);
  }
  if (
    d.rule === "order" &&
    d.done < d.spots.length &&
    distance(h, d.spots[d.done]) < d.spots[d.done].r
  ) {
    const a = d.spots[d.done++];
    d.ice = false;
    if (d.i === 2 || d.i === 1) {
      const target =
        W.voyage?.b ||
        nearest(
          h,
          W.mobs.filter((m) => m.alive && m.boss),
        );
      if (target) {
        fxW(
          "shot",
          a.x,
          a.y,
          { tx: target.x, ty: target.y - 52, c: pathGold },
          0.25,
        );
        target.stun = 1.8;
        pop(target, d.i === 2 ? "弩炮命中" : "翻殼", pathGold);
      }
    }
    if (d.i === 13) h.hp = Math.min(h.hp + W.stats.hp * 0.06, W.stats.hp);
    fxW("halo", a.x, a.y, { r: 114, c: a.color });
    pop(h, a.label + " ✓", a.color, 21);
    tone(530 + d.done * 90, 900 + d.done * 130, 0.16);
    if (d.done === d.spots.length) d.tip = "已化解 · 準備反擊";
  }
  if (d.rule === "hold" && d.spots.some((z) => distance(h, z) < z.r))
    d.hold += dt / d.duration;
  if (d.rule === "eclipse" && f > 0.68 && distance(h, p) > p.r) d.fault += dt;
  if (f >= 1 || (d.rule === "order" && d.done === d.spots.length && f > 0.52)) {
    const success =
      d.fault < 0.21 &&
      (d.rule !== "order" || d.done >= d.required) &&
      (d.rule !== "hold" || d.hold >= d.required);
    W.dangers = null;
    const v = W.voyage;
    if (!success) {
      const penalty = W.stats.hp * (d.wild ? 0.062 : [0.16, 0.35, 0.52][v.t]);
      h.hp -= Math.ceil(penalty * (W.shield > 0 ? 0.55 : 1));
      pop(
        h,
        "失手　−" + num(Math.ceil(penalty * (W.shield > 0 ? 0.55 : 1))),
        "#ff9277",
        22,
      );
      h.lastHit = W.time;
      impact(0.25, 0.31, 750);
    } else {
      W.shield = Math.max(2.25, W.shield);
      pop(h, "破招", skyBlue, 25);
      fxW("halo", h.x, h.y, { r: 142, c: skyBlue });
      tone(890, 1490, 0.3);
    }
    if (v) {
      W.to = null;
      v.stage++;
      v.timer = 10.4;
      W.target = v.b.alive ? v.b : null;
      if (success) {
        v.passes++;
        v.flash = 3;
        W.cool[0] = 0;
      } else {
        v.strikes++;
        if(v.t>0){
          v.b.hp=Math.min(v.b.max,v.b.hp+Math.round(v.b.max*.08));
          v.baseAttack??=v.b.atk;
          v.b.atk=v.baseAttack*(1+.2*v.strikes);
          pop(v.b,"回復 8% · 增傷 "+v.strikes+"/3","#ffd4ad");
          if(v.strikes>=3)return voyageEnd(false);
        }
        v.b.cd=.6;
      }
      if (v.stage === 3) announce("封印已破 · 全力出擊");
    }
  }
}
