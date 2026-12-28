"use strict";
// The six late-game realms use separate monster art, field rules and targeted
// drops. All six scale with the hero, so a return trip stays worthwhile.
const highBeasts = [
  "重鉗蟹衛",
  "桃花妖狐",
  "銅甲傀儡",
  "赤羽鷹妖",
  "雷角蜥",
  "金羽天兵",
];
const highLords = [
  "負海龍龜",
  "九尾靈后",
  "天工巨像",
  "赤日神鷹",
  "雷霆力士",
  "金闕帝君",
];
const worldBoss = (z) =>
  z >= 45
    ? wilds[z - 45].boss
    : z >= 21
      ? horizons[z - 21].boss
      : z >= 15
        ? highLords[z - 15]
        : lordNames[zones[z][4]];
function highGround(dt) {
  const r = p.r,
    h = W.hero;
  if (r.zone === 16) {
    const grove = W.nodes.find(
      (a) => a.kind === "herb" && !a.timer && distance(a, h) < 124,
    );
    if (grove) h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * dt * 0.04);
  }
  if (W.elapsed < W.wait) return;
  W.wait = W.elapsed + 8;
  let attack = (x, y, shape, t = 2, radius = 126) =>
    W.warnings.push({
      x,
      y,
      shape,
      t,
      r: radius,
      source: { alive: true, atk: region80(W.lv).hp*.045 },
    });
  if (r.zone === 15) attack(h.x, h.y, 1);
  if (r.zone === 17) {
    const sentry = nearest(
      h,
      W.mobs.filter((m) => m.elite && m.alive && !m.boss && !m.apex),
    );
    if (sentry && distance(sentry, h) < 520) {
      sentry.hp = Math.min(sentry.max, sentry.hp + sentry.max * 0.23);
      fxW("halo", sentry.x, sentry.y, { r: 130, c: "#7bffcf" });
      pop(sentry, "機關修復", "#75ffd2");
    }
  }
  if (r.zone === 18) {
    for (let j = -1; j <= 1; j++)
      attack(h.x + j * 225, h.y + j * 105, 0, 2.4 + j * 0.48, 135);
  }
  if (r.zone === 19) attack(h.x, h.y, 2, 2.5);
  if (r.zone === 20) {
    let m = W.mobs.find((a) => a.boss && a.alive);
    if (m && distance(m, h) < 530) {
      attack(h.x, h.y, 2, 2.7);
      const guards = W.mobs.filter((a) => a.summon && a.alive);
      if (guards.length < 3)
        for (let i = 0; i < 2; i++)
          spawn(m.x - 100, m.y + 160 * i - 80, 5, false, false, 0.98).summon =
            true;
    }
  }
}
function highLoot(a, item) {
  if (!a.high || !a.boss) return item;
  const r = p.r,
    i = r.zone - 15;
  r.seals[i]++;
  r.pity++;
  if (Math.random() < 0.115 + i * 0.021 || r.pity >= 8) {
    r.pity = 0;
    item = drop(6);
    item.i = i;
  }
  note(zones[r.zone][0] + " · 界印 +1", "#fff3a6");
  return item;
}
function sigilPanel() {
  const r = p.r;
  let body =
    "<center>聖曜裝備 " +
    p.gear.filter((a) => a.g === 6).length +
    "/6　·　星塵 " +
    r.stardust +
    "　·　銅錢 " +
    num(p.cash) +
    "</center>";
  body +=
    "<p>每日都可以重複討伐六界首領。每次獲得對應界印，八次內至少一件聖曜裝。<br>每個部位有獨立星階。每升一階，該部位屬性加 5%，換裝同轉生都保留。</p>";
  for (let i = 0; i < 6; i++) {
    const z = i + 15,
      [name, lv] = zones[z],
      gear = p.gear[i];
    const cost = starCost(i);
    body +=
      '<div class="starLine"><div class="starText">' +
      icon(i) +
      "<div><b>" +
      slots[i] +
      "　✦ " +
      r.stars[i] +
      "</b><br><small>" +
      name +
      "　界印 ×" +
      r.seals[i] +
      "</small></div></div><div>" +
      btn(
        p.lv < lv ? "Lv." + lv : "追蹤",
        "seek('boss'," + z + ")",
        false,
        p.lv < lv,
      ) +
      btn("打造", "makeSaint(" + i + ")", false, p.lv < lv || r.seals[i] < 6) +
      "</div></div>";
    body += row(
      "星階消耗 · " +
        num(cost) +
        " 錢 · " +
        (2 + Math.floor(r.stars[i] / 5)) +
        " 星塵",
      btn(
        "升階",
        "upgradeStar(" + i + ")",
        false,
        p.lv < 220 ||
          p.cash < cost ||
          r.stardust < 2 + Math.floor(r.stars[i] / 5),
      ),
    );
    if (gear.g === 6 && gear.l < p.lv)
      body += row(
        "聖曜 Lv." + gear.l + " → " + p.lv + "　保留詞綴",
        btn("重煉 · 2 印", "renewSaint(" + i + ")", false, r.seals[i] < 2),
      );
  }
  body +=
    "<p>六枚同區界印可以選部位打造，兩枚可以重煉已穿著嘅聖曜裝至目前等級。<br>距離首領必掉聖曜裝仲有 " +
    (8 - r.pity) +
    " 次。</p>";
  modal(
    "sigils",
    "六界神鑄",
    body,
    btn("工坊", "worldPanel('work')") +
      btn("裝備", "panel('bag')") +
      btn("首領", "worldPanel('boss')", true),
  );
}
function starCost(i) {
  return Math.round(125000 * (p.r.stars[i] + 1) ** 1.55);
}
function upgradeStar(i) {
  if(lockedGear80())return;
  let r = p.r,
    cost = starCost(i),
    dust = 2 + Math.floor(r.stars[i] / 5);
  if (p.lv < 220 || p.cash < cost || r.stardust < dust) return;
  p.cash -= cost;
  r.stardust -= dust;
  r.stars[i]++;
  save();
  sigilPanel();
  toast(slots[i] + "升階成功 · ✦ " + r.stars[i]);
}
function renewSaint(i) {
  if(lockedGear80())return;
  let r = p.r,
    a = p.gear[i];
  if (r.seals[i] < 2 || a.g !== 6 || a.l >= p.lv) return;
  r.seals[i] -= 2;
  a.l = p.lv;
  save();
  sigilPanel();
  toast(slots[i] + "已重煉至 Lv." + p.lv);
}
function makeSaint(i) {
  let r = p.r;
  if (p.lv < zones[15 + i][1] || r.seals[i] < 6) return;
  r.seals[i] -= 6;
  let gear = drop(6);
  gear.i = i;
  addLoot(gear);
  save();
  sigilPanel();
  toast("獲得聖曜" + slots[i] + " · " + affixName(gear));
}
