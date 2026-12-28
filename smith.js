"use strict";
// Infusions belong to a slot and survive changes of gear, including the avatar.
const smithMarks = [
  [
    "烽印",
    "破陣",
    "每十秒灼傷附近敵人。四枚減敵速，六枚加一道轟雷。",
    "#ffa770",
  ],
  [
    "龜印",
    "護陣",
    "每十秒回復自己氣血。四枚救護軍士或鏢車，六枚附兩秒護體。",
    "#8ff4ea",
  ],
  [
    "風印",
    "回風",
    "每十秒縮短技能冷卻。四枚波及全隊壓制敵人，六枚追加閃電。",
    "#c9ef8b",
  ],
];
function smithYields(g) {
  return g.g >= 22
    ? 18
    : g.g >= 18
      ? 14
      : g.g >= 14
        ? 11
        : g.g >= 11
          ? 9
          : g.g >= 7
            ? 6
            : g.g >= 5
              ? 4
              : g.g >= 3
                ? 2
                : 0;
}
function smithAmp(i) {
  return 1 + 0.019 * (p.r?.masterForge?.[i] || 0);
}
function markTally(j, r = p.r) {
  return r.artisanMark.filter((k) => k === j + 1).length;
}
function smithCost(i) {
  const r = p.r,
    k = r.masterForge[i],
    qty = 3 + 2 * k;
  const dust = Math.min(r.metalDust[i], qty);
  return {
    rank: k,
    qty,
    dust,
    extra: qty - dust,
    price: Math.min(
      1e14,
      Math.ceil((Math.max(p.lv, 40) + 18) * (1600 + 213 * k + 337 * k * k)),
    ),
  };
}
function canSmith(i) {
  const r = p.r,
    x = smithCost(i);
  return x.rank < 24 && p.cash >= x.price && x.extra <= r.universalSteel;
}
function smithLink() {
  const k = p.r.masterForge.reduce((a, b) => a + b, 0);
  return row(
    "淬鍊坊　·　六部位 " + k + " / 144　·　" + p.r.universalSteel + " 萬用鋼",
    btn(
      "淬鍊",
      "smithPanel()",
      slots.some((_, i) => canSmith(i)),
    ),
  );
}
function smithPanel(i = 0) {
  const r = p.r,
    a = p.gear[i];
  if (!a) return;
  const q = smithCost(i),
    max = q.rank === 24;
  const mark = r.artisanMark[i],
    can = canSmith(i);
  let body =
    atlasTabs(slots, i, "smithPanel") +
    row(
      marketPreview(
        a,
        "淬鍊 +" +
          q.rank +
          "　裝備基礎屬性 +" +
          (1.9 * q.rank).toFixed(1) +
          "%",
      ),
      "上限 24 級",
    ) +
    row(
      slots[i] + "鋼 " + r.metalDust[i] + "　萬用鋼 " + r.universalSteel,
      btn("熔裝", "smeltPanel(" + i + ")"),
    ) +
    row("銅錢 " + moneyLong(p.cash), btn("買鋼", "mall(10)")) +
    (max
      ? ""
      : row(
          "升一級　" +
            num(q.price) +
            " 錢<br><small>" +
            slots[i] +
            "鋼 " +
            q.dust +
            (q.extra ? "　另補 " + q.extra + " 萬用鋼" : "") +
            "</small>",
          btn("淬鍊 +1", "confirmSmith(" + i + "," + q.rank + ")", true, !can),
        )) +
    "<p>淬鍊跟部位走，換裝同轉職都保留。將行囊多出嚟嘅橙裝或以上熔成部位鋼，唔夠先會用萬用鋼。</p>" +
    "<h3>銘印 · " +
    (q.rank >= 3 ? "免費轉換" : "淬鍊到第 3 級開放") +
    "</h3>" +
    smithMarks
      .map(([name, move, txt, color], j) =>
        row(
          '<b style="color:' +
            color +
            '">' +
            name +
            " · " +
            move +
            "　" +
            markTally(j) +
            " 枚</b><br><small>" +
            txt +
            "</small>",
          btn(
            mark === j + 1 ? "已刻" : name,
            "stampGear(" + i + "," + j + ")",
            mark === j + 1,
            q.rank < 3 || mark === j + 1,
          ),
        ),
      )
      .join("") +
    "<p>同一款銘印兩枚生效，四同六枚加強。可以三款各刻兩枚，同時發動。</p>";
  modal(
    "smith" + i,
    "淬鍊坊",
    body,
    btn("武庫", "panel('bag')") +
      btn("寄賣行", "tradeHouse()") +
      btn("強化", "panel('forge')"),
  );
}
async function confirmSmith(i, level) {
  const r = p.r;
  if (
    menu !== "smith" + i ||
    !p.gear[i] ||
    r.masterForge[i] !== level ||
    !canSmith(i)
  )
    return;
  const q = smithCost(i);
  if (
    !await ask80(
      "淬鍊" +
        slots[i] +
        "至 +" +
        (level + 1) +
        "？用 " +
        moneyLong(q.price) +
        " 銅錢、" +
        q.dust +
        " 部位鋼" +
        (q.extra ? "、" + q.extra + " 萬用鋼" : "") +
        "。",
    )
  )
    return;
  p.cash -= q.price;
  r.worksCost += q.price;
  r.metalDust[i] -= q.dust;
  r.universalSteel -= q.extra;
  r.masterForge[i]++;
  r.masterRank++;
  if (level === 2) r.artisanMark[i] = (i % 3) + 1;
  save();
  tone(460, 1780, 0.29);
  smithPanel(i);
  toast(
    level === 2 ? "開放銘印，可以隨時切換" : slots[i] + "淬鍊 +" + (level + 1),
  );
}
function stampGear(i, k) {
  const r = p.r;
  if (!smithMarks[k] || !p.gear[i] || r.masterForge[i] < 3) return;
  r.artisanMark[i] = k + 1;
  save();
  smithPanel(i);
}
function smeltPanel(i, page = 0) {
  if (!p.gear[i]) return;
  const r = p.r;
  const list = p.bag
    .map((a, n) => ({ a, n }))
    .filter((x) => x.a.i === i && !x.a.keep && smithYields(x.a) > 0)
    .sort((a, b) => val(a.a) - val(b.a));
  let total = Math.max(1, Math.ceil(list.length / 7));
  page = clamp(page, 0, total - 1);
  let body =
    atlasTabs(slots, i, "smeltPanel") +
    "<p>熔煉會消耗指定裝備。只列出行囊入面未鎖定嘅橙裝或以上，唔會動到身上、倉庫、元神或者寄賣中嘅裝備。永久圖鑑照樣保留。</p>" +
    row(
      btn(
        "上頁",
        "smeltPanel(" + i + "," + (page - 1) + ")",
        false,
        page === 0,
      ),
      slots[i] +
        "鋼 " +
        r.metalDust[i] +
        "　" +
        (page + 1) +
        " / " +
        total +
        "　" +
        btn(
          "下頁",
          "smeltPanel(" + i + "," + (page + 1) + ")",
          false,
          page + 1 >= total,
        ),
    ) +
    list
      .slice(page * 7, page * 7 + 7)
      .map(({ a, n }) =>
        row(
          marketPreview(a, better(a) ? "可提升戰力　·　請小心" : ""),
          btn(
            "熔出 " + smithYields(a) + " 鋼",
            "smeltOne(" + i + "," + n + "," + page + ")",
          ),
        ),
      )
      .join("");
  if (!list.length)
    body += "<p>未有合適嘅行囊裝備。打首領同刷副本都會掉落橙裝。</p>";
  modal(
    "smelt" + i,
    "熔煉多餘裝備",
    body,
    btn("淬鍊", "smithPanel(" + i + ")", true) + btn("武庫", "panel('bag')"),
  );
}
async function smeltOne(i, n, page) {
  const r = p.r,
    a = p.bag[n];
  if (menu !== "smelt" + i || !a || a.keep || a.i !== i || !smithYields(a))
    return;
  const t = smithYields(a);
  if (
    !await ask80(
      (better(a) ? "注意，呢件可以提升戰力。\n" : "") +
        "永久熔掉 Lv." +
        num(a.l) +
        " " +
        gearTitle(a) +
        " " +
        affixName(a) +
        "，換 " +
        t +
        " 份" +
        slots[i] +
        "鋼？",
    )
  )
    return;
  p.bag.splice(n, 1);
  r.metalDust[i] += t;
  r.smeltCount++;
  save();
  smeltPanel(i, page);
  toast(slots[i] + "鋼 +" + t);
}
function smithPulse(g, visible) {
  const r = p.r,
    s = g || W,
    a = s.stats,
    h = s.hero;
  if (r.masterRank < 6) return;
  const live = visible.filter((m) => m.hp > 0);
  if (!live.length) return;
  function zap(m, strength, col) {
    if (!m || m.hp <= 0) return;
    if (g) {
      hit(m, a.atk * strength);
      fx("ring", m, { r: 45, c: col }, 0.4);
    } else {
      deal(m, a.atk * strength, false);
      fxW("bolt", m.x, m.y, { c: col }, 0.35);
    }
  }
  function stun(m) {
    if (
      !m.boss &&
      !m.structure &&
      !m.inHall &&
      !m.apex &&
      !m.voyager &&
      !m.demon &&
      m.kind !== 3
    ) {
      if (g) m.stunT = Math.max(1.4, m.stunT || 0);
      else m.stun = Math.max(1.4, m.stun || 0);
    }
  }
  for (let j = 0; j < 3; j++) {
    const n = markTally(j);
    if (n < 2) continue;
    let [, title, , col] = smithMarks[j];
    if (g) {
      fx("ring", h, { r: 179, c: col }, 0.69);
      label(h, title, col, 21);
    } else {
      fxW("halo", h.x, h.y, { r: 223, c: col }, 0.52);
      pop(h, title, col, 19);
    }
    if (!j) {
      for (let m of live.slice(0, 4 + n)) {
        zap(m, 1 + n * 0.35, col);
        if (n >= 4) stun(m);
      }
      if (n === 6)
        zap(
          live.find((m) => m.hp > 0),
          7,
          col,
        );
    } else if (j === 1) {
      h.hp = Math.min(a.hp, h.hp + a.hp * (0.04 + n * 0.024));
      if (n >= 4)
        for (let u of (g
          ? g.units.filter((m) => !m.side && m !== h)
          : [W.flag, W.passenger, W.out?.cart]
        ).slice(0, 12)) {
          if (u?.hp > 0 && u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.095);
        }
      if (n === 6) {
        if (g) g.soulGuard = 2;
        else W.shield = Math.max(W.shield, 2);
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const cd = g ? g.cd : W.cool;
        cd[k] = Math.max(0, cd[k] - n * 0.54);
      }
      if (n >= 4) for (let m of live.slice(0, 10)) stun(m);
      if (n === 6) for (let m of live.slice(0, 5)) zap(m, 3.7, col);
    }
  }
}
