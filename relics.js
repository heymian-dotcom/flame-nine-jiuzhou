"use strict";
// Set effects are attached to equipment. Completing a blueprint allows one legacy
// to stay active even after changing gear. Slot investments survive swaps.
const farPowers = [
  ["龍潮", "海潮回復 15% 氣血，並提供兩秒護盾。"],
  ["隕鐵", "震地擊中附近最多十名敵人。"],
  ["還魂", "鎮住小怪，令所有技能加快四秒。"],
  ["天瀑", "四道星火追擊最高血量嘅敵人。"],
];
const elements = ["未開", "金", "水", "木", "火", "土"],
  gemKinds = ["空槽", "鋒芒", "護心", "逐電", "血玉"];
function cycleLink(r, j) {
  const n = r.kindred[j];
  return n && (n % 5) + 1 === r.kindred[(j + 1) % 6];
}
function relicStats(gear, mods) {
  const r = p.r,
    sets = Array(grades.length - 7).fill(0);
  let mult = 1,
    links = 0;
  for (let i = 0; i < 6; i++) {
    const g = gear[i].g;
    if (g >= 7) sets[g - 7]++;
    if (cycleLink(r, i)) {
      links++;
      let k = r.kindred[i];
      if (k === 1) mods[0] += 3;
      if (k === 2) mods[2] += 3;
      if (k === 3) mods[1] += 1;
      if (k === 4) mods[3] += 4;
      if (k === 5) mult += 0.05;
    }
  }
  for (const m of r.inlays)
    if (m) mods[[0, 3, 0, 2, 1][m]] += [0, 2, 2, 2, 0.5][m];
  for (let n of sets) {
    if (n >= 2) mult += 0.06;
    if (n >= 4) mult += 0.09;
    if (n >= 6) mult += 0.13;
  }
  mult += Math.floor(r.mandate / 6) * 0.03 + links * 0.009;
  return { mult, sets, links };
}
function activeSet(c) {
  return p.r.dial === c + 1 || p.gear.filter((a) => a.g === 7 + c).length >= 4;
}
function relicPulse(dt, g = null) {
  const s = g || W;
  if (!s.stats.sets) return;
  if ((s.relicClock = (s.relicClock ?? 4) - dt) > 0) return;
  const targets = g
    ? g.units.filter((a) => a.side && a.hp > 0)
    : W.mobs.filter((a) => a.alive);
  if (!targets.length) {
    s.relicClock = 0.5;
    return;
  }
  const a = s.stats,
    h = s.hero,
    visible = targets.filter((t) => distance(t, h) < (g ? 480 : 590));
  if (!visible.length) {
    s.relicClock = 0.5;
    return;
  }
  s.relicClock = 10;
  function blast(m, d) {
    if (g) hit(m, a.atk * d);
    else deal(m, a.atk * d, false);
  }
  for (let j = 0; j < 4; j++) {
    const n = a.sets[j];
    if (n < 4 && p.r.dial !== j + 1) continue;
    const boost = n === 6 || p.r.legacies[j] > 0 ? 1.65 : 1;
    const color = horizonRegions[j][5];
    if (g) {
      fx("ring", h, { r: 235, c: color }, 0.6);
      label(h, farPowers[j][0], color, 22);
    } else {
      fxW("halo", h.x, h.y, { r: 230, c: color });
      pop(h, farPowers[j][0], color, 22);
    }
    if (j === 0) {
      h.hp = Math.min(a.hp, h.hp + 0.15 * a.hp * boost);
      if (g) g.soulGuard = 2 * boost;
      else W.shield = Math.max(W.shield, 2 * boost);
    }
    if (j === 1) for (const m of visible.slice(0, 10)) blast(m, 1.35 * boost);
    if (j === 2) {
      let cooldowns = g ? g.cd : W.cool;
      for (let k = 0; k < 4; k++)
        cooldowns[k] = Math.max(0, cooldowns[k] - 4 * boost);
      for (let m of visible)
        if (!m.boss && !m.voyager && !m.demon && !m.structure && m.kind !== 3) {
          if (g) m.stunT = 2.5;
          else m.stun = 2.5;
        }
    }
    if (j === 3) {
      visible.sort((x, y) => y.hp - x.hp);
      for (let k = 0; k < 4; k++) {
        let m = visible.find((t) => t.hp > 0);
        if (!m) break;
        if (g) fx("ring", m, { r: 92, c: color }, 0.45);
        else fxW("bolt", m.x, m.y, { c: color }, 0.43);
        blast(m, 1.16 * boost);
      }
    }
  }
  if (p.r.voidArt && a.sets[4] >= 2) voidPulse(g, visible);
  riftPulse(g, visible);
  cloakPulse(g, visible);
  outPulse(g, visible);
  labRelics(g, visible);
  smithPulse(g, visible);
  dragonPulse(g, visible);
  courtPulse(g, visible);
}
function completeSet(c) {
  return p.r.relics.slice(c * 6, c * 6 + 6).every((n) => n > 0);
}
function relicPanel(c = horizons[farIndex()].c) {
  const r = p.r,
    start = c * 6,
    reg = horizonRegions[c],
    power = farPowers[c],
    worn = p.gear.filter((a) => a.g === 7 + c).length,
    all = completeSet(c);
  let body =
    atlasTabs(
      horizonRegions.map((x) => x[0]),
      c,
      "relicPanel",
    ) +
    '<div class="atlasIntro"><span>穿戴 ' +
    worn +
    " / 6　·　收錄 " +
    r.relics.slice(start, start + 6).filter(Boolean).length +
    " / 6</span><b>靈砂 " +
    num(r.coreDust) +
    "</b></div>" +
    '<div class="relicBook">' +
    horizons
      .slice(start, start + 6)
      .map(
        (h) =>
          '<button class="' +
          (r.relics[h.i] ? "known" : "") +
          '" style="--light:' +
          reg[5] +
          '" onclick="relicDetail(' +
          h.i +
          ')">' +
          gearIcon({ g: 7 + c, i: h.j }) +
          "<b>" +
          h.relic +
          "</b><small>" +
          h.boss +
          "</small><small>" +
          (p.gear[h.j].g === 7 + c
            ? "已穿戴"
            : r.relics[h.i]
              ? "已收錄"
              : "未收錄") +
          "　殘片 " +
          num(r.fragments[h.i]) +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>" +
        power[0] +
        "</b>　" +
        (worn >= 4 ? "已啟動" : r.dial === c + 1 ? "已傳承" : "四件啟動") +
        "<br><small>" +
        power[1] +
        "</small>",
      btn(
        r.dial === c + 1 ? "卸下傳承" : "傳承套技",
        "switchLegacy(" + c + ")",
        all,
        !all,
      ),
    ) +
    "<p>同一套裝兩件攻血 +6%，四件合共 +15% 並每十秒發動套技，六件合共 +28% 並強化套技。收錄六張圖譜後，就算換裝都可以額外保留一套技能。同一招只計一次。<br>每張圖譜首次入手自動收錄，回收亦會保留。</p>" +
    row(
      "以 10 靈砂銘刻全套　·　保留強化效果",
      btn(
        r.legacies[c] ? "已銘刻" : "銘刻",
        "etchSet(" + c + ")",
        false,
        !all || r.coreDust < 10 || !!r.legacies[c],
      ),
    );
  modal(
    "relicBook",
    "四域神兵譜",
    body + row("王都名器 · 十二枚刻印", btn("名器坊", "regaliaPanel()")),
    btn("四域圖錄", "atlasPanel(" + c + ")") +
      btn("五行魂鏈", "inlayPanel()") +
      btn("武庫", "panel('bag')", true),
  );
}
function switchLegacy(c) {
  if (!completeSet(c)) return;
  const r = p.r;
  r.dial = r.dial === c + 1 ? 0 : c + 1;
  save();
  relicPanel(c);
}
function etchSet(c) {
  const r = p.r;
  if (!completeSet(c) || r.coreDust < 10 || r.legacies[c]) return;
  r.coreDust -= 10;
  r.legacies[c] = 1;
  save();
  relicPanel(c);
}
function relicDetail(i) {
  const h = horizons[i],
    r = p.r,
    required = r.relics[i] ? 2 : 5,
    cost = 25000 * (1 + h.c),
    g = { i: h.j, g: h.c + 7, l: p.lv },
    old = p.gear[h.j];
  const needMedal = !r.relics[i] && r.warCash < 2;
  let body =
    bossPortrait(h) +
    item(g, "", slots[h.j] + " · " + grades[g.g] + "套裝") +
    row(
      h.boss + "　·　" + h.name,
      btn("討伐", "atlasDetail(" + i + ")", true),
    ) +
    row(
      h.relic + "殘片　" + r.fragments[i] + " / " + required,
      "銅錢 " + num(p.cash),
    ) +
    "<p>首次鑄造需要 5 殘片、2 軍餉。已有圖譜後，2 殘片可以重鑄現有部位或者製作新裝。兩種方式每次都用 " +
    num(cost) +
    " 錢。重鑄會保留詞綴。</p>" +
    row(
      "現有軍餉 " + num(r.warCash || 0) + "　·　押鏢或國戰獲得",
      btn("前往練兵場", "camp()"),
    );
  const ok =
    p.lv >= h.lv && r.fragments[i] >= required && p.cash >= cost && !needMedal;
  modal(
    "relicDetail",
    h.relic,
    body,
    btn("神兵譜", "relicPanel(" + h.c + ")") +
      btn(
        "重鑄",
        "craftRelic(" + i + ",true)",
        false,
        !ok || old.g !== g.g || old.l >= p.lv,
      ) +
      btn("打造", "craftRelic(" + i + ")", true, !ok),
  );
}
function craftRelic(i, renew = false) {
  if(lockedGear80())return;
  const h = horizons[i],
    r = p.r,
    old = p.gear[h.j],
    known = r.relics[i] > 0,
    required = known ? 2 : 5,
    cost = 25000 * (1 + h.c);
  if (
    p.lv < h.lv ||
    r.fragments[i] < required ||
    p.cash < cost ||
    (!known && r.warCash < 2)
  )
    return;
  if (renew && (old.g !== 7 + h.c || old.l >= p.lv)) return;
  r.fragments[i] -= required;
  p.cash -= cost;
  if (!known) r.warCash -= 2;
  if (renew) old.l = p.lv;
  else addLoot({ ...drop(7 + h.c), i: h.j });
  save();
  relicDetail(i);
  toast((renew ? "重鑄" : "打造") + "成功 · " + h.relic);
}
function inlayPanel(slot = 0) {
  const r = p.r;
  const a = attrs(),
    n = r.sealsBound[slot],
    price = (n + 1) * 5000;
  let body =
    '<div class="smallLine">寶石 ' +
    num(r.gem) +
    "　赤晶 " +
    num(r.shards) +
    "　錢 " +
    num(p.cash) +
    '</div><div class="socketRow">' +
    slots
      .map(
        (name, i) =>
          '<button class="' +
          (slot === i ? "on" : "") +
          '" onclick="inlayPanel(' +
          i +
          ')">' +
          gearIcon(p.gear[i]) +
          "<b>" +
          name +
          "</b><span>" +
          elements[r.kindred[i]] +
          " " +
          (cycleLink(r, i) ? "◆" : "◇") +
          "</span></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>五行相生</b>　已連 " +
        a.links +
        " 條<br><small>金 → 水 → 木 → 火 → 土 → 金</small>",
      btn("順序排陣", "chainOrder()", false, r.gem < 6 || r.shards < 6),
    ) +
    "<p>揀部位，再定屬性。每條魂鏈加 0.9% 攻血，額外按起點加暴擊 3%、急速 3%、吸血 1%、猛攻 4% 或攻血 5%。五行循環最多接五條。</p>" +
    '<div class="smallLine">' +
    elements
      .slice(1)
      .map((name, j) =>
        btn(
          name,
          "changeElement(" + slot + "," + (j + 1) + ")",
          r.kindred[slot] === j + 1,
          r.gem < 1 || r.shards < 1 || r.kindred[slot] === j + 1,
        ),
      )
      .join("") +
    "</div><p>每個部位改動用 1 寶石同 1 赤晶。順序排陣會重設六個部位，各用 6 粒。</p>" +
    row(
      "靈魂綁定　" + n + "/10<br><small>每層部位屬性 +3%，換裝保留。</small>",
      btn(
        "綁定 · " + num(price) + " 錢",
        "bondGear(" + slot + ")",
        false,
        n >= 10 || p.cash < price || r.shards < n + 1,
      ),
    ) +
    "<center>每層另需 " +
    (n + 1) +
    " 赤晶</center><h3>雙槽鑲嵌　·　" +
    slots[slot] +
    "</h3>";
  for (let j = 0; j < 2; j++) {
    const k = slot * 2 + j;
    body +=
      "<center>第 " +
      (j + 1) +
      " 槽　·　" +
      gemKinds[r.inlays[k]] +
      '</center><div class="smallLine">' +
      ["攻 +2%", "暴 +2%", "速 +2%", "吸 +0.5%"]
        .map((name, b) =>
          btn(
            name,
            "socketStone(" + k + "," + (b + 1) + ")",
            r.inlays[k] === b + 1,
            r.gem < 3 || r.inlays[k] === b + 1,
          ),
        )
        .join("") +
      "</div>";
  }
  body +=
    "<p>每次鑲嵌用三粒寶石，新效果會取代原有效果，永久跟隨部位。戰場同野外都有效。</p>";
  modal(
    "inlay",
    "五行魂鏈",
    body,
    btn("工坊", "worldPanel('work')") +
      btn("神兵譜", "relicPanel()") +
      btn("裝備", "panel('bag')"),
  );
}
function changeElement(i, n) {
  const r = p.r;
  if (r.gem < 1 || r.shards < 1 || r.kindred[i] === n) return;
  r.gem--;
  r.shards--;
  r.kindred[i] = n;
  save();
  inlayPanel(i);
}
function chainOrder() {
  const r = p.r;
  if (r.gem < 6 || r.shards < 6) return;
  r.gem -= 6;
  r.shards -= 6;
  r.kindred = [1, 2, 3, 4, 5, 1];
  save();
  inlayPanel();
}
function bondGear(i) {
  const r = p.r,
    n = r.sealsBound[i],
    price = (n + 1) * 5000;
  if (n >= 10 || p.cash < price || r.shards < n + 1) return;
  r.sealsBound[i]++;
  p.cash -= price;
  r.shards -= n + 1;
  save();
  inlayPanel(i);
}
function socketStone(i, n) {
  let r = p.r;
  if (r.gem < 3 || r.inlays[i] === n) return;
  r.gem -= 3;
  r.inlays[i] = n;
  save();
  inlayPanel(Math.floor(i / 2));
}

// A single swap can lose a six-piece effect. Compare whole outfits, including
// two upgrades together even if neither one would raise power in isolation.
function bestRelics() {
  const stash = slots.map((_, i) => new Map());
  for (const a of [...p.gear, ...p.bag]) {
    const worn = p.gear[a.i];
    if (a !== worn && (worn.keep || a.keep)) continue;
    const group =
      a.g >= 7
        ? a.g
        : a.g >= 3
          ? a.mod == null
            ? 1
            : a.g >= 6
              ? 5
              : a.g >= 5
                ? 4
                : a.g >= 4
                  ? 3
                  : 2
          : 0;
    const key = group * 2 + (a.mod == null ? 0 : 1);
    if (!stash[a.i].has(key) || val(stash[a.i].get(key)) < val(a))
      stash[a.i].set(key, a);
  }
  const offset = attrs().power;
  const base = 700 + p.lv * 160;
  const rate = (g) =>
    g.mod == null ? 0 : g.g >= 6 ? 65 : g.g === 5 ? 50 : g.g === 4 ? 30 : 20;
  const bags = stash.map((st) => {
    const all = [...st.values()];
    return all.filter(
      (a) =>
        !all.some(
          (b) =>
            a !== b &&
            a.g < 7 &&
            b.g >= Math.min(3, a.g) &&
            rate(b) >= rate(a) &&
            val(b) > val(a),
        ),
    );
  });
  let best = p.gear,
    power = offset;
  // The gear-set contribution is multiplicative and independent of slot values.
  // Precompute the common factor once, then compare scalar scores at the leaves.
  const common = base + 4 * p.gear.reduce((s, a) => s + val(a), 0);
  const setCount = Array(grades.length - 7).fill(0);
  let worn = 0;
  for (const g of p.gear) {
    if (g.g >= 3) worn++;
    if (g.g >= 7) setCount[g.g - 7]++;
  }
  const boost = (n) => (n >= 6 ? 0.28 : n >= 4 ? 0.15 : n >= 2 ? 0.06 : 0);
  const generic = (n) => (n >= 6 ? 1.35 : n >= 3 ? 1.15 : 1);
  const commonAmp =
    1 +
    Math.floor(p.r.mandate / 6) * 0.03 +
    attrs().links * 0.009 +
    p.r.kindred.filter((n, i) => n === 5 && cycleLink(p.r, i)).length * 0.05;
  let score =
    common *
    (1000 + p.gear.reduce((s, a) => s + rate(a), 0)) *
    generic(worn) *
    (commonAmp + setCount.reduce((s, n) => s + boost(n), 0));
  setCount.fill(0);
  const trial = [];
  const choices = bags.map((list) =>
    list
      .map((a) => ({
        a,
        worth: 4 * val(a),
        q: rate(a),
        o: +(a.g >= 3),
        v: a.g - 7,
      }))
      .sort((x, y) => y.worth - x.worth || y.q - x.q),
  );
  // The remaining slots contribute at most their best value, quality, and a
  // six-piece, four-plus-two-piece or three-pair bonus, respectively.
  const suffix = [0, 0, 0, 0, 0, 0, 0],
    quality = suffix.slice(),
    orange = suffix.slice();
  for (let i = 5; i >= 0; i--) {
    const ch = choices[i];
    suffix[i] = suffix[i + 1] + ch[0].worth;
    quality[i] = quality[i + 1] + Math.max(...ch.map((z) => z.q));
    orange[i] = orange[i + 1] + Math.max(...ch.map((z) => z.o));
  }
  function visit(j, sum, q, n, amp, largest) {
    if (j === 6) {
      const s = sum * q * generic(n) * amp;
      if (s > score * 1.000000001) {
        score = s;
        best = trial.slice();
      }
      return;
    }
    const possible = largest + 6 - j;
    const maxBoost = possible >= 6 ? 0.28 : possible >= 4 ? 0.21 : 0.18;
    if (
      (sum + suffix[j]) *
        (q + quality[j]) *
        generic(n + orange[j]) *
        (commonAmp + maxBoost) <=
      score * 1.000000001
    )
      return;
    for (const option of choices[j]) {
      const { a, worth, q: rate, o, v } = option;
      let increase = 0;
      if (v >= 0) {
        const old = setCount[v]++;
        increase = boost(old + 1) - boost(old);
      }
      trial[j] = a;
      visit(
        j + 1,
        sum + worth,
        q + rate,
        n + o,
        amp + increase,
        v < 0 ? largest : Math.max(largest, setCount[v]),
      );
      if (v >= 0) setCount[v]--;
    }
  }
  visit(0, base, 1000, 0, commonAmp, 0);
  return best !== p.gear && attrs(best).power > power ? best : p.gear;
}
