"use strict";
function charmsPanel() {
  const r = p.r,
    t = trineId();
  const body =
    '<div class="wearAmulets">' +
    r.charmWorn
      .map((n, j) =>
        n
          ? '<button style="--tint:' +
            sealTint[r.palaceGrade[n - 1]] +
            '" onclick="charmDetail(' +
            (n - 1) +
            ')">' +
            hallSprite(n - 1, "charm", "amulet") +
            "<b>" +
            palaces[n - 1].sign +
            "　+" +
            r.charmPlus[n - 1] +
            "</b></button>"
          : "<span><b>第 " + (j + 1) + " 孔</b><small>未裝備</small></span>",
      )
      .join("") +
    "</div>" +
    row(
      "攻血 +" +
        ((charmAmp() - 1) * 100).toFixed(1) +
        "%　·　" +
        (t < 0 ? "未成三合" : trines[t][0] + " · 三合成陣"),
      "護符砂 " + num(r.charmDust),
    ) +
    "<p>每三秒輪流發動一枚護符。三合包括" +
    trines
      .map((r) =>
        r
          .slice(1)
          .map((i) => palaces[i].sign[1])
          .join(""),
      )
      .join("、") +
    "，配成一組額外加 12% 攻血。</p>" +
    '<div class="trinkets">' +
    palaces
      .map((h, i) => {
        const q = r.palaceGrade[i],
          on = r.charmWorn.includes(i + 1);
        return (
          '<button class="' +
          (q ? "active" : "empty") +
          (on ? " on" : "") +
          '" style="--tint:' +
          sealTint[q] +
          '" onclick="charmDetail(' +
          i +
          ')">' +
          hallSprite(i, "charm", "amulet") +
          "<b>" +
          h.treasure +
          "</b><small>" +
          (q ? (on ? "已佩 · " : "") + hallGrade[q] : "Lv." + num(h.lv)) +
          "</small></button>"
        );
      })
      .join("") +
    "</div>";
  modal(
    "amulets",
    "生肖護符匣",
    body,
    btn("行宮", "palacePanel()") +
      btn("神兵譜", "relicPanel()") +
      btn("武庫", "panel('bag')"),
  );
}
function charmDetail(i) {
  const r = p.r,
    h = palaces[i],
    q = r.palaceGrade[i],
    l = r.charmPlus[i];
  if (!h) return;
  let body =
    '<div class="schoolLine">' +
    hallSprite(i, "charm", "schoolArt") +
    '<div><b style="color:' +
    sealTint[q] +
    '">' +
    h.sign +
    " · " +
    h.treasure +
    (q ? "　+" + l : "") +
    "</b><br><small>" +
    hallGrade[q] +
    "　·　" +
    charms[i][0] +
    "</small></div></div>" +
    "<p>" +
    charms[i][1] +
    "<br>每個品質 +1.2% 攻血，強化一階 +0.5% 攻血，兩者都會加強護符技能。換上新品質保留強化等級。</p>" +
    row(
      h.name +
        " · " +
        h.boss +
        "<br><small>累計入手 " +
        r.charmBook[i] +
        " 次　·　最多再 " +
        (4 - r.palaceStreak[i]) +
        " 次出赤霄以上</small>",
      btn("前往", "palaceDetail(" + i + ")"),
    );
  if (q) {
    body +=
      row(
        "護符砂 " + num(r.charmDust) + "　·　銅錢 " + num(p.cash),
        "攻血 +" + (q * 1.2 + l * 0.5).toFixed(1) + "%",
      ) +
      row(
        "<b>強化</b>　" +
          (l === 12
            ? "圓滿"
            : " " + (l + 1) * 3 + " 砂　" + num((l + 1) * 1e4) + " 銅錢"),
        btn("強化", "growCharm(" + i + ",false)", false, l >= 12),
      ) +
      row(
        "<b>升品</b>　" +
          (q === 5
            ? "天極"
            : "升到" +
              hallGrade[q + 1] +
              " · " +
              q * 12 +
              " 砂，" +
              q * 4 +
              " 靈砂"),
        btn("升品", "growCharm(" + i + ",true)", false, q === 5),
      );
  }
  let on = r.charmWorn.indexOf(i + 1);
  if (q && on < 0 && !r.charmWorn.includes(0))
    body +=
      '<h3>替換一枚護符</h3><div class="smallLine">' +
      r.charmWorn
        .map((n, j) =>
          btn(palaces[n - 1].sign, "equipCharm(" + i + "," + j + ")"),
        )
        .join("") +
      "</div>";
  modal(
    "amulet",
    h.treasure,
    body,
    btn("返回", "charmsPanel()") +
      (q && (on >= 0 || r.charmWorn.includes(0))
        ? btn(on >= 0 ? "卸下" : "佩戴", "equipCharm(" + i + ")", true)
        : ""),
  );
}
function growCharm(i, raise) {
  const r = p.r,
    q = r.palaceGrade[i],
    l = r.charmPlus[i],
    n = raise ? q * 12 : (l + 1) * 3;
  if (!q || (raise ? q >= 5 : l >= 12)) return;
  if (r.charmDust < n || (raise ? r.coreDust < 4 * q : p.cash < (l + 1) * 1e4))
    return toast("護符砂、靈砂或銅錢不足");
  r.charmDust -= n;
  if (raise) {
    r.coreDust -= 4 * q;
    r.palaceGrade[i]++;
  } else {
    p.cash -= (l + 1) * 1e4;
    r.charmPlus[i]++;
  }
  save();
  charmDetail(i);
}
function equipCharm(i, replace = -1) {
  const r = p.r;
  if (!r.palaceGrade[i]) return;
  let n = r.charmWorn.indexOf(i + 1),
    target = replace >= 0 ? replace : r.charmWorn.indexOf(0);
  if (n >= 0) r.charmWorn[n] = 0;
  else if (target >= 0 && target < 3) r.charmWorn[target] = i + 1;
  else return;
  save();
  charmsPanel();
}
function charmPulse(g, dt) {
  const r = p.r,
    a = r.charmWorn;
  if (!(a[0] || a[1] || a[2])) return;
  if ((g.charmTimer = (g.charmTimer ?? 3) - dt) > 0) return;
  const war = g === game,
    h = g.hero,
    foes = (
      war
        ? g.units.filter((m) => m.hp > 0 && m.side)
        : g.mobs.filter((m) => m.alive)
    ).filter((m) => distance(h, m) < 542);
  if (!foes.length) {
    g.charmTimer = 0.52;
    return;
  }
  const sequence = a.filter((t) => t);
  const next = g.charmSeq || 0,
    i = sequence[next % sequence.length] - 1;
  g.charmSeq = (next + 1) % sequence.length;
  g.charmTimer = 3;
  const f = 1 + r.charmPlus[i] * 0.045 + r.palaceGrade[i] * 0.071,
    mx = g.stats.hp,
    cd = war ? g.cd : g.cool;
  function burst(m, scale) {
    const damage = g.stats.atk * f * scale;
    if (war) {
      hit(m, damage);
      fx("bolt", m, { origin: h }, 0.31);
    } else {
      deal(m, damage, false);
      fxW("bolt", m.x, m.y, { c: sealTint[r.palaceGrade[i]] }, 0.27);
    }
  }
  function guard(n) {
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, n * f);
    else g.shield = Math.max(g.shield, n * f);
  }
  function reduce(list, s) {
    for (let j of list) cd[j] = Math.max(0, cd[j] - s * f);
  }
  function heal(n) {
    h.hp = Math.min(mx, h.hp + mx * n * f);
  }
  function wagon(n) {
    const w = war ? g.cart : g.flag;
    if (w?.hp > 0) w.hp = Math.min(w.max, w.hp + n * f * w.max);
  }
  const enemy = (m) => m.boss || m.kind === 3;
  foes.sort((x, y) => distance(x, h) - distance(y, h));
  switch (i) {
    case 0:
      foes.sort((x, y) => x.hp - y.hp);
      for (let j = 0; j < 3; j++) burst(foes[0], 0.6);
      break;
    case 1:
      guard(1.68);
      wagon(0.115);
      break;
    case 2:
      for (let m of foes.slice(0, 5)) {
        if (!enemy(m) && !m.structure) {
          if (war) m.stunT = 1.35;
          else m.stun = 1.35;
        }
        burst(m, 0.98);
      }
      break;
    case 3:
      heal(0.15);
      reduce([3], 2.8);
      break;
    case 4:
      for (let m of foes.slice(0, 12)) burst(m, 0.91);
      break;
    case 5: {
      const b = foes.find(enemy);
      burst(b || foes[0], b ? 3.56 : 1.78);
      break;
    }
    case 6:
      cd[0] = cd[1] = 0;
      burst(foes[0], 1.33);
      break;
    case 7:
      guard(1.41);
      reduce([0, 1, 2, 3], 1.75);
      break;
    case 8:
      for (let m of foes
        .sort((a, b) => a.hp / a.max - b.hp / b.max)
        .slice(0, 3))
        burst(m, m.hp < m.max * 0.4 ? 2.28 : 0.76);
      break;
    case 9:
      for (let j = 0; j < 6; j++) burst(foes[j % foes.length], 0.56);
      break;
    case 10:
      heal(0.14);
      wagon(0.135);
      if (war)
        for (const m of g.units)
          if (!m.side && m !== g.cart && m !== h && m.hp > 0)
            m.hp = Math.min(m.max, m.hp + 0.152 * m.max * f);
      break;
    case 11:
      heal(0.12);
      reduce([0, 1, 2], 2);
      break;
  }
  if (war) {
    label(h, charms[i][0], "#ffda97", 17);
    fx("ring", h, { r: 146, c: "#f6bc72" }, 0.43);
  } else {
    pop(h, charms[i][0], "#ffe498", 18);
    fxW("halo", h.x, h.y, { r: 139, c: "#ffe894" }, 0.55);
  }
}
