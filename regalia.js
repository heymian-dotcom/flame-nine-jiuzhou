"use strict";
const regaliaTalents = [
  "揮刀橫斬六個敵人，重擊最前一人。",
  "保護自身同護送目標。",
  "飛矢追蹤威脅最近嘅八人。",
  "潮水回復自己同友軍部分氣血。",
  "打暈十個敵人兩秒，對首領追加傷害。",
  "治療同解除回春冷卻。",
  "處決血量低過三成嘅普通敵人，對首領重擊。",
  "化身殘影，開盾同加速第二招。",
  "以清音刷新第一招同第三招。",
  "引雷連擊首領四次。",
  "全軍回氣，額外修復鏢車。",
  "天勢開啟，三招加速並擊中周圍八人。",
];
const etchNames = ["炎刃", "山心", "青雷", "望月"],
  etchTypes = ["猛攻", "吸血", "急速", "暴擊"];
function cityGradeIndex(a) {
  return (a.g - 12) * 6 + a.i;
}
function townGear(i) {
  return { ...drop(12 + Math.floor(i / 6)), i: i % 6 };
}
function townPart(i) {
  return { g: 12 + Math.floor(i / 6), i: i % 6 };
}
function cityTemper(a) {
  if (a.g < 12) return 1;
  if (a.g >= 22) return labRate(labID(a));
  if (a.g >= 18) return outGearFactor(a);
  if (a.g >= 14) return 1 + 0.038 * (p.r.riftForge[riftItemId(a)] || 0);
  return 1 + 0.036 * (p.r.capitalForge[cityGradeIndex(a)] || 0);
}
function inscription(q) {
  const i = (q - 1) % 4,
    t = Math.ceil(q / 4);
  return { i, t, k: [3, 1, 2, 0][i], v: t * [2, 0.4, 1.5, 2][i] };
}
function inscriptionTitle(q) {
  if (!q) return "未刻字";
  const { i, t, v } = inscription(q);
  return (
    etchNames[i] +
    " " +
    ["", "一", "二", "三", "四", "五"][t] +
    "品 · " +
    etchTypes[i] +
    " +" +
    Number(v.toFixed(1)) +
    "%"
  );
}
function inscriptionStats(mods) {
  let r = p.r;
  for (let u of r.capitalBadge) {
    if (!u || !r.capitalRune[u - 1]) continue;
    const { k, v } = inscription(r.capitalRune[u - 1]);
    mods[k] += v;
  }
}
function crownInlay(i) {
  let r = p.r,
    j = i % 6;
  if (!r.capitalSlots[i]) return;
  r.capitalBadge[j] = r.capitalBadge[j] === i + 1 ? 0 : i + 1;
  save();
  regaliaDetail(i);
}
function temperCost(i) {
  let n = 1 + p.r.capitalForge[i];
  return [2 + Math.floor(n / 3), 1550000 * n + 320000 * n * n];
}
function forgeRoyal(i) {
  const r = p.r,
    [s, c] = temperCost(i);
  if (
    !r.capitalSlots[i] ||
    r.capitalForge[i] >= 15 ||
    r.fineIngot < s ||
    p.cash < c
  )
    return;
  r.fineIngot -= s;
  p.cash -= c;
  r.capitalForge[i]++;
  tone(427, 1130, 0.26);
  save();
  regaliaDetail(i);
}
function makeRoyal(i) {
  const r = p.r,
    t = cityBook[i];
  if (p.lv < t.lv || r.capitalMarks[i] < 8) return;
  r.capitalMarks[i] -= 8;
  const a = townGear(i);
  addLoot(a);
  if (r.autoEquip) wearBest();
  save();
  regaliaDetail(i);
  toast(t.relic + " · 已收入武庫");
}
function recastRoyal(i) {
  const r = p.r;
  if (!r.capitalSlots[i] || !r.runeInk || r.capitalPending[i]) return;
  const lv = Math.floor(Math.pow(Math.random(), 1.52) * 5);
  r.runeInk--;
  r.capitalPending[i] = lv * 4 + 1 + Math.floor(Math.random() * 4);
  save();
  regaliaDetail(i);
}
function acceptInk(i, keep) {
  let r = p.r,
    n = r.capitalPending[i];
  if (!n || !r.capitalSlots[i]) return;
  if (keep) r.capitalRune[i] = n;
  r.capitalPending[i] = 0;
  save();
  regaliaDetail(i);
}
function regaliaPanel(g = cityBook[activeCity()].group) {
  const r = p.r;
  let body =
    atlasTabs(cityBooks, g, "regaliaPanel") +
    '<div class="atlasIntro"><span>名匠精鋼　' +
    num(r.fineIngot) +
    "</span><span>玉筆金墨　" +
    num(r.runeInk) +
    "</span></div>" +
    '<div class="relicBook">' +
    cityBook
      .slice(g * 6, g * 6 + 6)
      .map((t) => {
        const i = t.i,
          n = r.capitalSlots[i],
          active = r.capitalBadge[t.j] === i + 1;
        return (
          '<button class="' +
          (n ? "known" : "") +
          '" style="--light:' +
          courtTints[g] +
          '" onclick="regaliaDetail(' +
          i +
          ')">' +
          citySprite(i, "relicCity", "icon") +
          "<b>" +
          t.relic +
          "</b><small>" +
          t.boss +
          "</small><small>" +
          (n
            ? (active ? "◆ 共鳴中" : "已收錄") + "　+" + r.capitalForge[i]
            : "未收錄") +
          "</small></button>"
        );
      })
      .join("") +
    "</div>" +
    row(
      "<b>名器共鳴</b><br><small>每個部位揀一款刻印，四秒輪流出一招。<br>換武器、回收、轉職後，刻印照樣生效。</small>",
      r.capitalBadge.filter(Boolean).length + " / 6",
    ) +
    "<p>名器可以穿上身，亦可以另外揀刻印共鳴。同套穿兩件加 6% 攻血，四件合計 15%，六件合計 28%。守將獎勵、巡戰同商城都可以攞精鋼同金墨。</p>";
  body +=
    "<h3>已裝刻印</h3>" +
    r.capitalBadge
      .map((t, j) =>
        t
          ? row(
              "<b>" +
                slots[j] +
                " · " +
                regaliaNames[t - 1] +
                "</b><br><small>" +
                inscriptionTitle(r.capitalRune[t - 1]) +
                "</small>",
              btn("詳情", "regaliaDetail(" + (t - 1) + ")"),
            )
          : "",
      )
      .join("");
  modal(
    "regalia",
    "王都名器坊",
    body,
    btn("王都", "capitalPanel(" + g + ")") +
      btn("珍藏", "mall(5)") +
      btn("武庫", "panel('bag')", true),
  );
}
function regaliaDetail(i) {
  const h = cityBook[i],
    r = p.r,
    j = h.j,
    known = r.capitalSlots[i],
    on = r.capitalBadge[j] === i + 1;
  const [s, c] = temperCost(i),
    n = r.capitalForge[i],
    pend = r.capitalPending[i];
  let body =
    cityCard(i) +
    row(
      '<div class="goodRow">' +
        citySprite(i, "relicCity", "waresIcon") +
        "<div><b>" +
        h.relic +
        "　+" +
        n +
        "</b><br><small>" +
        grades[12 + h.group] +
        " · " +
        slots[j] +
        "　收錄 " +
        known +
        " 件</small></div></div>",
      btn("戰守將", "generalDetail(" + i + ")"),
    ) +
    row(
      "鑄圖　" +
        num(r.capitalMarks[i]) +
        " / 8<br><small>八塊鑄圖打造一件同等級名器。</small>",
      btn(
        "打造",
        "makeRoyal(" + i + ")",
        false,
        p.lv < h.lv || r.capitalMarks[i] < 8,
      ),
    ) +
    "<h3>刻印 · " +
    regaliaNames[i] +
    "</h3>" +
    row(
      "<small>" +
        regaliaTalents[i] +
        "<br>" +
        (on
          ? "共鳴中"
          : r.capitalBadge[j]
            ? "換走同部位嘅" + regaliaNames[r.capitalBadge[j] - 1]
            : "收錄後可以共鳴") +
        "</small>",
      btn(on ? "卸下" : "共鳴", "crownInlay(" + i + ")", !on, !known),
    ) +
    row(
      "<b>淬火　+" +
        n +
        " / 15</b><br><small>每階同款裝備基礎值加 3.6%，刻印威力加 5%。<br>" +
        (n < 15
          ? "精鋼 " + num(r.fineIngot) + "/" + s + "　銅錢需 " + num(c)
          : "已經淬滿") +
        "</small>",
      btn(
        "淬火",
        "forgeRoyal(" + i + ")",
        false,
        !known || n >= 15 || s > r.fineIngot || p.cash < c,
      ),
    ) +
    row(
      "<b>銘文 · " +
        inscriptionTitle(r.capitalRune[i]) +
        "</b><br><small>共鳴時生效。重寫消耗一份金墨，可以保留原有銘文。五品最高。<br>現有金墨 " +
        r.runeInk +
        "</small>",
      btn(
        "重寫",
        "recastRoyal(" + i + ")",
        false,
        !known || !!pend || r.runeInk < 1,
      ),
    );
  if (pend)
    body += row(
      "<b>新字　" + inscriptionTitle(pend) + "</b>",
      '<div class="smallLine">' +
        btn("保留舊字", "acceptInk(" + i + ",false)") +
        btn("換新字", "acceptInk(" + i + ",true)", true) +
        "</div>",
    );
  modal(
    "regaliaDetail",
    h.relic,
    body,
    btn("名器坊", "regaliaPanel(" + h.group + ")") +
      btn("商城", "mall(5)") +
      btn("守將", "generalDetail(" + i + ")", true),
  );
}
function regaliaTick(g, dt) {
  const r = p.r;
  if (!r.capitalBadge.some(Boolean)) return;
  if ((g.regaliaClock = (g.regaliaClock ?? 2.5) - dt) > 0) return;
  const war = g === game,
    h = g.hero,
    a = g.stats;
  const enemies = (
    war
      ? g.units.filter((m) => m.side && m.hp > 0)
      : g.mobs.filter((m) => m.alive)
  )
    .filter((t) => distance(h, t) < 457)
    .sort((x, y) => distance(h, x) - distance(h, y));
  if (!enemies.length) {
    g.regaliaClock = 0.38;
    return;
  }
  const line = r.capitalBadge.filter(Boolean);
  const i = line[(g.regaliaRev || 0) % line.length] - 1;
  g.regaliaRev = (g.regaliaRev || 0) + 1;
  g.regaliaClock = 4;
  const boost = 1 + r.capitalForge[i] * 0.05,
    col = courtTints[Math.floor(i / 6)];
  const cds = war ? g.cd : g.cool;
  if (war) {
    fx("ring", h, { r: 186, c: col }, 0.42);
    label(h, regaliaNames[i], col, 24);
  } else {
    fxW("halo", h.x, h.y, { r: 174, c: col });
    pop(h, regaliaNames[i], col, 21);
  }
  function strike(m, v) {
    if (war) hit(m, v * a.atk * boost);
    else deal(m, v * a.atk * boost, false);
  }
  function shield(sec) {
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, sec * boost);
    else W.shield = Math.max(W.shield, sec * boost);
  }
  if (i === 0 || i === 2 || i === 4 || i === 11) {
    for (const [j, m] of enemies.slice(0, [6, 0, 8, 0, 10][i] || 8).entries()) {
      const boss = m.boss || m.kind === 3;
      if (i === 4 && !boss && !m.structure) {
        if (war) m.stunT = 2;
        else m.stun = 2;
      }
      strike(m, (i === 0 && !j) || (i === 4 && boss) ? 3.25 : 1.21);
    }
  }
  if (i === 1 || i === 3 || i === 5 || i === 10) {
    const q = g.cart || g.flag || g.hall?.ward;
    if (i === 1) shield(2.6);
    if (i !== 1) h.hp = Math.min(a.hp, h.hp + a.hp * 0.155 * boost);
    if (q) q.hp = Math.min(q.max, q.hp + q.max * 0.12 * boost);
    if (i === 5) cds[3] = 0;
    if (war && (i === 3 || i === 10))
      for (let m of g.units)
        if (!m.side && m !== h && m !== q)
          m.hp = Math.min(m.max, m.hp + m.max * 0.25 * boost);
  }
  if (i === 6) {
    for (let m of enemies.slice(0, 5)) {
      const boss = m.boss || m.kind === 3;
      if (!boss && !m.structure && m.hp < m.max * 0.3)
        strike(m, (m.hp / a.atk) * 2);
      else strike(m, boss ? 3.5 : 0.9);
    }
  }
  if (i === 7) {
    shield(1.65);
    cds[1] = Math.max(0, cds[1] - 5 * boost);
  }
  if (i === 8) {
    cds[0] = cds[2] = 0;
  }
  if (i === 9) {
    const b = enemies.find((m) => m.boss || m.kind === 3) || enemies[0];
    for (let j = 0; j < 4; j++) {
      if (war) fx("bolt", b, { origin: h }, 0.22);
      else fxW("bolt", b.x, b.y, { c: col }, 0.28);
      strike(b, 1.26);
    }
  }
  if (i === 11)
    for (let j = 0; j < 3; j++) cds[j] = Math.max(0, cds[j] - 3 * boost);
}
