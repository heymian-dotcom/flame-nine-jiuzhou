"use strict";
const riftArts = [
  [
    "百川還海",
    "替自己補血 22%，為友軍、鏢車或守衛目標補血 10%，自己護體兩秒。",
  ],
  ["九霄炎陣", "引爆周圍最多八名敵人，對氣血低過一半嘅敵人造成雙倍傷害。"],
  ["乘雲踏月", "縮短全部技能冷卻，飛劍追擊最近嘅三個敵人。"],
  ["開天闢地", "引六道雷電攻擊首領或血量最高嘅敵人，打斷附近普通敵人。"],
];
function riftPulse(g, enemies) {
  const s = g || W,
    h = s.hero,
    a = s.stats,
    r = p.r;
  if (!a.sets) return;
  for (let i = 0; i < 4; i++) {
    const n = a.sets[7 + i];
    if (n < 4 && r.riftAura !== i + 1) continue;
    const color = reachColor[i],
      strength = (n === 6 ? 1.42 : 1) * (1 + 0.12 * r.riftBless[i]);
    const foe = enemies.filter((m) => m.hp > 0);
    function strike(m, d) {
      if (!m || m.hp <= 0) return;
      if (g) {
        fx("ring", m, { r: 75, c: color }, 0.35);
        hit(m, a.atk * d * strength);
      } else {
        fxW("bolt", m.x, m.y, { c: color }, 0.41);
        deal(m, a.atk * d * strength, false);
      }
    }
    if (g) {
      fx("ring", h, { r: 228, c: color }, 0.63);
      label(h, riftArts[i][0], color, 22);
    } else {
      fxW("halo", h.x, h.y, { r: 220, c: color }, 0.67);
      pop(h, riftArts[i][0], color, 22);
    }
    if (i === 0) {
      h.hp = Math.min(a.hp, h.hp + 0.22 * a.hp * strength);
      if (g) g.soulGuard = Math.max(g.soulGuard || 0, 2 * strength);
      else W.shield = Math.max(W.shield || 0, 2 * strength);
      const allies = new Set(
        g
          ? [...g.units.filter((u) => !u.side && u !== h), g.cart]
          : [s.flag, s.hall?.ward],
      );
      for (let ally of allies)
        if (ally?.hp > 0 && ally.max)
          ally.hp = Math.min(ally.max, ally.hp + ally.max * 0.1 * strength);
    }
    if (i === 1)
      for (let m of foe.slice(0, 8)) strike(m, m.hp < m.max * 0.5 ? 4 : 2);
    if (i === 2) {
      const timers = g ? g.cd : W.cool;
      for (let k = 0; k < 4; k++)
        timers[k] = Math.max(0, (timers[k] || 0) - strength * 3.2);
      for (let m of foe
        .sort((x, y) => distance(x, h) - distance(y, h))
        .slice(0, 3))
        strike(m, 2.35);
    }
    if (i === 3) {
      const big = (m) =>
        m.boss || m.voyager || m.demon || m.kind === 3 || m.structure;
      foe.sort((x, y) => Number(!!big(y)) - Number(!!big(x)) || y.hp - x.hp);
      for (let m of foe)
        if (!big(m)) {
          if (g) m.stunT = Math.max(m.stunT || 0, 1.8);
          else m.stun = Math.max(m.stun || 0, 1.8);
        }
      for (let j = 0; j < 6; j++)
        strike(
          foe.find((x) => x.hp > 0),
          1.83,
        );
    }
  }
}
function riftCount(c) {
  return p.r.riftAlbum.slice(c * 6, c * 6 + 6).filter(Boolean).length;
}
function riftTreasury(c = Math.floor(currentWild() / 6)) {
  if (c !== riftTreasury.page) menu = "switch";
  riftTreasury.page = c;
  const r = p.r,
    known = riftCount(c),
    n = p.gear.filter((a) => a.g === 14 + c).length,
    enable = r.riftAura === c + 1,
    tier = r.riftBless[c],
    price = 18 + tier * 15;
  let s =
    atlasTabs(reaches, c, "riftTreasury") +
    '<div class="atlasIntro">穿戴 ' +
    n +
    " / 6　·　收錄 " +
    known +
    " / 6　·　山海精氣 " +
    num(r.riftEcho) +
    "</div>" +
    '<div class="relicBook">' +
    wilds
      .slice(c * 6, c * 6 + 6)
      .map(
        (h) =>
          '<button class="' +
          (r.riftAlbum[h.i] ? "known" : "") +
          '" style="--light:' +
          reachColor[c] +
          '" onclick="reachedLoot(' +
          h.i +
          ')">' +
          riftIcon(h.i) +
          "<b>" +
          h.relic +
          "</b><small>" +
          h.boss +
          "</small><small>" +
          (p.gear[h.j].g === 14 + c
            ? "身上"
            : r.riftAlbum[h.i]
              ? "已收錄"
              : "未收錄") +
          "　圖芯 " +
          num(r.riftParts[h.i]) +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>" +
        riftArts[c][0] +
        "　·　" +
        tier +
        " 階</b><br><small>" +
        riftArts[c][1] +
        "</small>",
      btn(
        enable ? "卸傳承" : known < 6 ? "集齊傳承" : "傳承",
        "inheritWild(" + c + ")",
        known === 6 && !enable,
        known < 6,
      ),
    ) +
    row(
      "每階提升套技效果 12%　·　" +
        (tier === 5 ? "已登峰" : "需要 " + price + " 精氣"),
      btn(
        tier === 5 ? "已登峰" : "升階",
        "trainWild(" + c + ")",
        false,
        known < 6 || tier >= 5 || r.riftEcho < price,
      ),
    ) +
    "<p>同套兩件攻血 +6%，四件 +15% 並每十秒發動套技，六件 +28% 並再加強套技 42%。收齊圖鑑就可以自由傳承一套招式同升階。傳承同身上同款只發動一次，可以同四域傳承一齊用。<br>精氣來自野王、迷陣、開路同歸墟嘅星落。</p>";
  modal(
    "riftTreasury",
    "山海珍器譜",
    s,
    btn("山海行", "riftPanel(" + c + ")") +
      btn("四域神兵", "relicPanel()") +
      btn("武庫", "panel('bag')", true),
  );
}
function inheritWild(c) {
  if (riftCount(c) < 6) return;
  const r = p.r;
  r.riftAura = r.riftAura === c + 1 ? 0 : c + 1;
  save();
  riftTreasury(c);
}
function trainWild(c) {
  const r = p.r,
    t = r.riftBless[c],
    price = 18 + t * 15;
  if (riftCount(c) < 6 || t >= 5 || r.riftEcho < price) return;
  r.riftEcho -= price;
  r.riftBless[c]++;
  save();
  tone(438, 1150, 0.42);
  riftTreasury(c);
}
function wildUpgradeCost(i) {
  const t = p.r.riftForge[i];
  return [
    2 + Math.floor(t / 3),
    Math.floor((t + 1) * (1650000 + 350000 * t) * (1 + wilds[i].c * 0.21)),
  ];
}
function ownedWild(i) {
  const h = wilds[i];
  return p.gear[h.j].g === h.g;
}
function reachedLoot(i) {
  const h = wilds[i],
    r = p.r,
    a = { g: h.g, l: p.lv, i: h.j },
    t = r.riftForge[i],
    parts = r.riftParts[i],
    made = r.riftAlbum[i],
    cost = wildUpgradeCost(i),
    k = p.bag.reduce(
      (v, z, j) =>
        z.g === h.g && z.i === h.j && (v === -1 || val(z) > val(p.bag[v]))
          ? j
          : v,
      -1,
    ),
    worn = ownedWild(i);
  let body =
    wildPortrait(h) +
    item(
      a,
      "",
      slots[h.j] +
        "　·　" +
        reaches[h.c] +
        "套裝　·　" +
        (made ? "累計 " + made + " 件" : "未曾入手"),
    ) +
    row(
      "挑戰" + h.boss + "勝出 " + r.riftBoss[i] + " 次",
      btn("追蹤野王", "seek('boss'," + h.z + ")", false, !wildOpen(i)),
    ) +
    row(
      h.name + "圖芯 " + num(parts) + "　·　8 粒打造",
      btn("去迷陣", "openMaze(" + i + ")"),
    ) +
    row(
      "山海精氣 " + num(r.riftEcho) + "　·　銅錢 " + num(p.cash),
      btn("去開路", "riftInfo(" + i + ")"),
    ) +
    row(
      "銘刻 " +
        t +
        " / 12　·　裝備基本屬性 +" +
        Number((t * 3.8).toFixed(1)) +
        "%<br><small>" +
        (t >= 12 ? "滿階" : cost[0] + " 精氣同 " + num(cost[1]) + " 銅錢") +
        "</small>",
      btn(
        "銘刻",
        "temperWild(" + i + ")",
        false,
        !made || t >= 12 || r.riftEcho < cost[0] || p.cash < cost[1],
      ),
    ) +
    "<p>銘刻永久保留，同名珍器都有效。野王首殺必得，之後最多四次再得一件。舊裝如果穿緊，可以用 2 粒圖芯升到目前等級，保留詞綴。</p>";
  modal(
    "wildGear",
    h.relic,
    body,
    btn("珍器譜", "riftTreasury(" + h.c + ")") +
      (worn
        ? btn(
            "追級",
            "makeWild(" + i + ",true)",
            false,
            parts < 2 || p.gear[h.j].l >= p.lv,
          )
        : k >= 0
          ? btn("比較", "inspectGear(" + k + ")")
          : "") +
      btn("打造", "makeWild(" + i + ")", true, parts < 8 || !wildOpen(i)),
  );
}
function makeWild(i, keep = false) {
  if(lockedGear80())return;
  const r = p.r,
    h = wilds[i],
    n = keep ? 2 : 8;
  if (!wildOpen(i) || r.riftParts[i] < n) return;
  if (keep) {
    if (!ownedWild(i) || p.gear[h.j].l >= p.lv) return;
    p.gear[h.j].l = p.lv;
  } else {
    const a = riftArtifact(i);
    addLoot(a);
    if (r.autoEquip) wearBest();
  }
  r.riftParts[i] -= n;
  save();
  tone(545, 1272, 0.28);
  reachedLoot(i);
  toast("已" + (keep ? "追級" : "打造") + " · " + h.relic);
}
function temperWild(i) {
  const r = p.r,
    [echo, cash] = wildUpgradeCost(i);
  if (
    !r.riftAlbum[i] ||
    r.riftForge[i] >= 12 ||
    r.riftEcho < echo ||
    p.cash < cash
  )
    return;
  r.riftForge[i]++;
  p.cash -= cash;
  r.riftEcho -= echo;
  save();
  tone(598, 1010, 0.33);
  reachedLoot(i);
}
