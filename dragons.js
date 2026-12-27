"use strict";
const sealDragons = [
  ["碧潭青龍", "春潮", "回復自己同附近友軍氣血。", "消滅敵人", 120, "#86ffcf"],
  ["銜火赤龍", "燎原", "焚燒最多十二名敵人。", "戰勝野外首領", 6, "#ff9e78"],
  [
    "聽雨寒龍",
    "霜封",
    "凝住普通敵人，並對佢哋同首領造成傷害。",
    "成功押鏢",
    4,
    "#96d8ff",
  ],
  [
    "雙儀游龍",
    "玄甲",
    "護住自己，並震擊最近嘅敵人。",
    "參與國戰",
    6,
    "#ffe4b6",
  ],
  [
    "望月紫龍",
    "迴光",
    "縮短四招冷卻，回復少量氣血。",
    "通過開疆地區",
    4,
    "#f6b4ff",
  ],
  [
    "吞雲金龍",
    "天罰",
    "以四道金雷追擊氣血最多嘅敵人。",
    "打通十二地宮",
    12,
    "#ffe082",
  ],
];
function dragonDefaults() {
  return {
    dragonLevel: Array(6).fill(0),
    dragonSlot: 0,
    dragonSpent: 0,
    spiral: false,
    spiralFloor: 0,
    spiralBest: [0, 0, 0],
    spiralDust: 0,
  };
}
function readDragons(r) {
  r.dragonLevel = r.dragonLevel.slice(0, 6).map((n) => Math.min(n, 30));
  if (!r.dragonLevel[r.dragonSlot - 1]) r.dragonSlot = 0;
  if (!r.labSeed || r.labUnique < 12) r.spiral = false;
  r.spiralBest = r.spiralBest.slice(0, 3);
}
function sealCount(i) {
  const r = p.r,
    c = r.counts;
  return [c.kill, c.boss, c.cart, c.war, r.outTotal, r.labUnique][i] || 0;
}
function dragonBalance() {
  const r = p.r,
    c = r.counts;
  return Math.max(
    0,
    Math.floor(sealCount(0) / 80) +
      sealCount(1) * 2 +
      sealCount(2) * 8 +
      sealCount(3) * 12 +
      (c.dungeon || 0) * 5 +
      r.labRun * 30 +
      r.spiralDust -
      r.dragonSpent,
  );
}
function dragonRaise(i, equip = false) {
  const r = p.r,
    q = sealDragons[i],
    n = r.dragonLevel[i];
  if (!q) return;
  if (!equip) {
    const cost = n * 7;
    if (n >= 30 || dragonBalance() < cost || (!n && sealCount(i) < q[4]))
      return;
    r.dragonLevel[i]++;
    r.dragonSpent += cost;
    if (n === 0) r.dragonSlot = i + 1;
    tone(466, 1068, 0.37);
  } else if (n) r.dragonSlot = r.dragonSlot === i + 1 ? 0 : i + 1;
  save();
  dragonHall(i);
}
function dragonHall(i = Math.max(0, p.r.dragonSlot - 1)) {
  const r = p.r,
    q = sealDragons[i],
    n = r.dragonLevel[i];
  if (!q) return;
  const live = r.dragonSlot === i + 1,
    ready = sealCount(i) >= q[4],
    cost = n * 7;
  let body =
    '<div class="dukePicture" style="--tile:' +
    artURL("dragonAltar0") +
    ';--side:center;background-size:cover">' +
    atlasSprite("trueDragon0", i, "dukeHero") +
    "<div><small>真龍印　·　" +
    (live ? "隨行" : n ? "已覺醒" : "沉睡中") +
    "</small><b>" +
    q[0] +
    "</b><span>" +
    q[1] +
    "　" +
    n +
    " / 30</span></div></div>" +
    '<div class="relicBook">' +
    sealDragons
      .map(
        (d, k) =>
          '<button style="--light:' +
          d[5] +
          '" class="' +
          (k === i ? "known" : "") +
          '" onclick="dragonHall(' +
          k +
          ')">' +
          atlasSprite("trueDragon0", k, "icon") +
          "<b>" +
          d[0] +
          "</b><small>" +
          (r.dragonLevel[k]
            ? (r.dragonSlot === k + 1 ? "出戰　" : "") +
              "Lv." +
              r.dragonLevel[k]
            : sealCount(k) >= d[4]
              ? "可覺醒"
              : "未覺醒") +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row("<b>" + q[1] + "</b>　" + q[2], "龍息 " + num(dragonBalance())) +
    row(
      !n
        ? q[3] + "　" + num(sealCount(i)) + " / " + q[4]
        : "招式強度 +" + 4 * (n - 1) + "%",
      btn(
        n === 30 ? "已滿" : n ? "修煉 " + cost : "覺醒出戰",
        "dragonRaise(" + i + ")",
        true,
        n === 30 || (!ready && !n) || dragonBalance() < cost,
      ),
    ) +
    "<p>揀一條真龍跟你出戰。野外、副本、地宮同國戰近敵時，每十秒出招一次。每升一級強度加 4%。龍息按累計戰績計，殺敵八十個 +1、首領 +2、副本 +5、押鏢 +8、國戰 +12、地宮 +30。覺醒免費。</p>";
  modal(
    "dragons",
    "真龍殿",
    body,
    btn("十二地宮", "labPanel()") +
      btn("無盡幻宮", "spiralPage()") +
      btn(live ? "收回" : "出戰", "dragonRaise(" + i + ",true)", true, !n),
  );
}
function dragonPulse(g, visible) {
  const r = p.r,
    i = r.dragonSlot - 1;
  if (i < 0) return;
  const s = g || W,
    h = s.hero,
    a = s.stats;
  if (h.hp <= 0) return;
  const foes = visible
    .filter((m) => m.hp > 0 && (g || !W.lab || labSight(W.lab, h, m)))
    .sort((u, v) => distance(u, h) - distance(v, h));
  if (!foes.length) return;
  let power = 1 + 0.04 * (r.dragonLevel[i] - 1),
    [, move, , , , col] = sealDragons[i];
  worldArt("trueDragon0");
  if (g) {
    fx("ring", h, { r: 205, c: col }, 0.66);
    label(h, move, col, 22);
    g.sealFlash = { id: i, x: h.x, y: h.y, t: g.t };
  } else {
    fxW("dragon", h.x, h.y, { id: i }, 1.07);
    fxW("halo", h.x, h.y, { r: 205, c: col }, 0.72);
    pop(h, move, col, 23);
  }
  const strike = (m, d) => {
    if (!m || m.hp <= 0) return;
    if (g) {
      fx("bolt", m, { origin: h }, 0.29);
      hit(m, d * a.atk * power);
    } else {
      fxW("bolt", m.x, m.y, { c: col }, 0.37);
      deal(m, d * a.atk * power, false);
    }
  };
  if (i === 0 || i === 4)
    h.hp = Math.min(a.hp, h.hp + a.hp * power * (i === 0 ? 0.145 : 0.046));
  if (i === 0)
    for (let u of (g
      ? g.units.filter((m) => !m.side && m !== h && distance(h, m) < 440)
      : [W.flag, W.passenger, W.out?.cart]
    ).slice(0, 15)) {
      if (u?.hp > 0 && u.max)
        u.hp = Math.min(u.max, u.hp + 0.093 * power * u.max);
    }
  if (i === 1) for (let m of foes.slice(0, 12)) strike(m, 2.6);
  if (i === 2)
    for (let m of foes.slice(0, 8)) {
      if (!m.boss && !m.voyager && !m.demon && !m.structure && m.kind !== 3) {
        let key = g ? "stunT" : "stun";
        m[key] = Math.max(m[key] || 0, 1.78 * power);
      }
      strike(m, 1.47);
    }
  if (i === 3) {
    if (g) g.soulGuard = Math.max(g.soulGuard || 0, 1.36 * power);
    else W.shield = Math.max(W.shield, 1.36 * power);
    strike(foes[0], 3.5);
  }
  if (i === 4) {
    let cd = g ? g.cd : W.cool;
    for (let k = 0; k < 4; k++) cd[k] = Math.max(0, cd[k] - 2.3 * power);
  }
  if (i === 5)
    for (let k = 0; k < 4; k++)
      strike(foes.sort((u, v) => v.hp - u.hp)[0], 2.08);
}
function drawArmyDragon(g, context) {
  const s = g.sealFlash;
  if (!s) return;
  const t = g.t - s.t;
  if (t >= 1.05) {
    g.sealFlash = null;
    return;
  }
  const img = worldArt("trueDragon0");
  if (!img.naturalWidth) return;
  const w = img.naturalWidth / 3,
    h = img.naturalHeight / 2;
  context.save();
  context.globalAlpha = Math.max(0, Math.sin(t * 2.98) * 0.94);
  context.drawImage(
    img,
    (s.id % 3) * w,
    Math.floor(s.id / 3) * h,
    w,
    h,
    s.x - 69,
    s.y - 138 - 55 * t,
    138,
    138,
  );
  context.restore();
}
function spiralPair(floor) {
  const i = (floor * 5 + 6) % 12;
  return [i, (i + 1 + ((floor * 3 + Math.floor(floor / 12) * 7) % 11)) % 12];
}
function spiralPage(tier = 0) {
  const r = p.r,
    n = r.spiralFloor + 1,
    [i, j] = spiralPair(n),
    a = underworld[i],
    b = underworld[j],
    ok = r.labUnique === 12;
  let body =
    labBanner(i) +
    row(
      "無盡幻宮　·　第 " + num(n) + " 層",
      "已過 " + r.labUnique + " / 12 宮",
    ) +
    atlasTabs(ranks, tier, "spiralPage") +
    row("主陣　" + a.boss + " · " + a.move, a.relic) +
    row("借招　" + b.boss + " · " + b.move, b.relic) +
    "<p>宮主會交替用兩招。" +
    a.hint +
    "<br>" +
    b.hint +
    "</p>" +
    row(
      "今層地勢　" + labTides[1 + ((n * 5) % 6)][0],
      labTides[1 + ((n * 5) % 6)][1],
    ) +
    "<p>每過一層重排五間迷宮，變更宮主、借招同地勢。每十二層主陣循環一次，配搭會換。敵人攻血每層加 2%，最多加 50%。額外掉一件借招宮主裝，龍息再加 " +
    (60 + 40 * tier) +
    " 點。</p>" +
    row(
      "今個難度最高通關　" + r.spiralBest[tier] + " 層",
      "合共獲得龍息 " + num(r.spiralDust),
    ) +
    (r.labSeed ? labLink() : ok ? "" : "<p>逐座打通十二地宮後可以入場。</p>");
  modal(
    "spiral",
    "無盡幻宮",
    body,
    btn("十二地宮", "labPanel()") +
      btn("真龍殿", "dragonHall()") +
      btn(
        r.labSeed ? "續戰" : "入幻宮",
        r.labSeed
          ? "labContinue()"
          : "labStart(" + i + "," + tier + ",-1,true)",
        true,
        !ok,
      ),
  );
}
