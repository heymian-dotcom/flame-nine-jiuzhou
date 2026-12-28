"use strict";
const talentStyles = [
  ["親自配點", 0, "每級留返點數畀自己分配。"],
  ["破軍", 0.74, "主力輸出，留四分一畀氣血。"],
  ["均衡", 0.5, "攻擊同血量差唔多，適合打怪同推副本。"],
  ["鐵壁", 0.26, "偏重氣血，打國戰同貼身纏鬥比較穩陣。"],
  ["爆發", 0.66, "初期先加暴擊同急速，後期主攻。"],
];
function comfortDefaults() {
  return {
    talentMode: 0,
    hitText: 0,
    fieldLabel: 0,
    ecoMode: false,
    shakeOff: false,
    padSize: 0,
    padGain: 0,
    padLeft80: false,
    padY80: 0,
    padX80: 0,
    lesson80: 0,
    tapOnly: false,
    touchBuzz: false,
  };
}
function readComfort(r) {
  r.padSize = Math.min(2, r.padSize);
  r.padGain = Math.min(2, r.padGain);
  r.padX80 = Math.min(2, r.padX80);
  r.padY80 = Math.min(2, r.padY80);
  r.lesson80 &= 15;
  r.hitText = Math.min(2, r.hitText);
  r.fieldLabel = Math.min(2, r.fieldLabel);
  r.talentMode = Math.min(r.talentMode, talentStyles.length - 1);
  r.talent = r.talent.slice(0, 4);
  r.talent[2] = Math.min(80, r.talent[2]);
  r.talent[3] = Math.min(80, r.talent[3]);
}
function statSpread(style, total) {
  const rate = talentStyles[style][1],
    first =
      style === 4
        ? Math.min(160, Math.floor(total * 0.66))
        : Math.min(160, Math.floor(total * 0.33)),
    body = total - first;
  const atk = Math.round(body * rate),
    crit = Math.ceil(first * 0.5);
  return [atk, body - atk, crit, first - crit];
}
function applySpread() {
  const r = p.r;
  if (!r.talentMode) return;
  r.talent = statSpread(r.talentMode, p.lv + 25 * r.rebirth);
}
function spreadPanel() {
  const r = p.r,
    total = p.lv + 25 * r.rebirth;
  let body =
    "<p>已有 " +
    num(total) +
    " 點，未用 " +
    num(points()) +
    " 點。揀一個方案會立即重配所有點數，之後每次升級都會幫你加。可以隨時轉返親自配點，保留已分配點數。</p>" +
    '<div class="spreadTable"><div><b>配點</b><b>攻擊</b><b>氣血</b><b>暴擊</b><b>急速</b><b>選擇</b></div>' +
    talentStyles
      .map(([name, rate, tip], i) => {
        const arr = i ? statSpread(i, total) : r.talent;
        return (
          '<div class="' +
          (r.talentMode === i ? "chosen" : "") +
          '"><strong>' +
          name +
          "</strong>" +
          arr.map((n) => "<span>" + num(n) + "</span>").join("") +
          btn(
            r.talentMode === i ? "使用中" : "切換",
            "spreadTo(" + i + ")",
            false,
            r.talentMode === i,
          ) +
          "<small>" +
          tip +
          "</small></div>"
        );
      })
      .join("") +
    "</div><p>暴擊、急速每項最多 80 點。攻擊同氣血超過 80 點後繼續成長，每點效果變做原來一成。手動洗點可以重新分配。</p>";
  modal(
    "spread",
    "一鍵配點",
    body,
    btn("主將", "worldPanel('character')") +
      btn("武學", "schoolPanel()") +
      btn("洗點", "spreadTo(-1)"),
  );
}
function spreadTo(i) {
  if (!Number.isInteger(i) || i < -1 || i >= talentStyles.length) return;
  const r = p.r,
    before = worldStats(),
    ratio = W.hero?.hp / before.hp;
  r.talentMode = Math.max(0, i);
  if (i < 0) r.talent.fill(0);
  applySpread();
  if (
    W.hero &&
    !W.cup &&
    !W.hall &&
    !W.voyage &&
    !W.citadel &&
    !W.pvp &&
    Number.isFinite(ratio)
  ) {
    W.stats = worldStats();
    W.hero.hp = Math.round(clamp(ratio, 0, 1) * W.stats.hp);
  }
  save();
  worldPanel("character");
  toast(i < 0 ? "天賦已重置" : "配點 · " + talentStyles[r.talentMode][0]);
}
function showCombatOptions() {
  const r = p.r;
  let s =
    row(
      "戰鬥數字",
      btn(["簡約合併", "顯示全部", "隱藏傷害"][r.hitText], "changeComfort(0)"),
    ) +
    row(
      "野外怪物名",
      btn(
        ["全部顯示", "只限附近", "精英同首領"][r.fieldLabel],
        "changeComfort(1)",
      ),
    ) +
    row(
      "慳電模式　·　降低畫面更新次數",
      btn(r.ecoMode ? "已開啟" : "已關閉", "changeComfort(2)"),
    ) +
    row("命中震動", btn(r.shakeOff ? "已關閉" : "已開啟", "changeComfort(3)")) +
    row(
      "自動換上高戰力裝備",
      btn(r.autoEquip ? "已開啟" : "已關閉", "changeComfort(4)"),
    ) +
    "<p>簡約會合併接連打中同一目標嘅傷害，用萬同億顯示大數。隱藏傷害仍然睇到首領招式同重要提示。慳電模式會限制畫面更新到每秒約三十幀，戰鬥時間照常計。</p>";
  modal(
    "combatOptions",
    "遊玩設定",
    s,
    btn("返回設定", "panel('settings')") + btn("完成", "closePanel()", true),
  );
}
function changeComfort(i) {
  const r = p.r,
    k = ["hitText", "fieldLabel", "ecoMode", "shakeOff", "autoEquip"][i];
  if (!k) return;
  r[k] = i <= 1 ? (r[k] + 1) % 3 : !r[k];
  save();
  showCombatOptions();
}
function combatAmount(n) {
  return n >= 1e12
    ? +(n / 1e12).toFixed(2) + "萬億"
    : n >= 1e8
      ? +(n / 1e8).toFixed(2) + "億"
      : n >= 1e4
        ? +(n / 1e4).toFixed(1) + "萬"
        : String(Math.round(n));
}
// Consecutive impacts on the same unit share one moving label. All actual
// damage, animation cues and hit detection still run for each impact.
function floatingHit(u, n, crit, col, size, army = false, taking = false) {
  const mode = p.r.hitText;
  if (mode === 2) return;
  const header = taking ? "−" : crit ? "暴擊 " : "";
  if (mode === 1) {
    const s = header + num(n);
    if (army) label(u, s, col, size);
    else pop(u, s, col, size);
    return;
  }
  const previous = u.floatHit,
    clock = army ? game.t : W.time;
  let prior =
    previous &&
    clock - previous.at >= 0 &&
    clock - previous.at < 0.28 &&
    previous.fx?.t > 0 &&
    previous.taking === taking;
  const total = n + (prior ? previous.total : 0),
    critical = crit || (prior && previous.critical);
  const msg = (taking ? "−" : critical ? "暴擊 " : "") + combatAmount(total);
  if (prior) {
    const e = previous.fx;
    e[army ? "str" : "s"] = msg;
    if (crit) {
      e[army ? "color" : "c"] = col;
      e.size = Math.max(size, e.size);
    }
    previous.total = total;
    previous.critical = critical;
    return;
  }
  if (army) label(u, msg, col, size);
  else pop(u, msg, col, size);
  u.floatHit = {
    at: clock,
    fx: (army ? game.fx : W.effects).at(-1),
    total,
    critical,
    taking,
  };
}

// Place combat captions in the visible arena after the sprites and effects.
// Damage flies away from the fight. A separate lane preserves the telegraph.
const fieldTypeset = { blocks: [], moving: [], font: 0, draw: false };
function beginCaptions(scale) {
  const t = fieldTypeset;
  t.draw = true;
  t.blocks.length = 0;
  t.moving.length = 0;
  t.font = Math.min(27, Math.ceil(10 / scale));
}
function guardCaption(x, top, width, height) {
  const t = fieldTypeset;
  if (t.draw)
    t.blocks.push({
      l: x - width / 2 - 4,
      r: x + width / 2 + 4,
      t: top - 4,
      b: top + height + 4,
    });
}
function captionSlot(x, y, w, h, side, optional = false) {
  const t = fieldTypeset,
    { x: x0, y: y0, vw, vh } = W.cam;
  const min = x0 + w / 2 + 12,
    max = x0 + vw - w / 2 - 12;
  const a = x0 + vw * 0.5,
    top = y0 + Math.max(13, vh * 0.1) + h,
    bottom = y0 + vh * 0.86;
  const nearMiddle = x > a - vw * 0.25 && x < a + vw * 0.25;
  // The top centre is occupied by the boss bar and the skills are at the bottom.
  const start = clamp(
    y,
    nearMiddle && W.out?.boss ? y0 + vh * 0.25 + h : top,
    bottom,
  );
  for (const [dx, dy] of [
    [0, 0],
    [0, -1],
    [side, 0],
    [side, -1],
    [0, 1],
    [side, 1],
    [-side, -1],
    [0, -2],
    [side, -2],
    [-side, 0],
  ]) {
    const cx = clamp(x + dx * (w * 0.72 + 26), min, max),
      cy = start + dy * (h + 8);
    if (cy < top || cy > bottom) continue;
    const l = cx - w / 2,
      r = cx + w / 2;
    if (!t.blocks.some((q) => r > q.l && l < q.r && cy > q.t && cy - h < q.b)) {
      guardCaption(cx, cy - h, w, h);
      return [cx, cy];
    }
  }
  return optional ? null : [clamp(x, min, max), start];
}
function renderCaptions() {
  const t = fieldTypeset;
  t.moving.sort((a, b) => b.rank - a.rank || b.e.t - a.e.t);
  for (const { e, v, rank } of t.moving) {
    const size = Math.max(t.font, e.size);
    const side = e.side || (e.x > W.hero.x ? 1 : -1);
    const x =
      e.x + side * (e.portrait ? (e.crown ? 146 : 104) + v * 37 : v * 24);
    const y = e.y - (e.portrait ? 13 : 24) - v * (e.portrait ? 65 : 51);
    const txt = String(e.s);
    const w =
      size *
      Array.from(txt).reduce(
        (sum, k) => sum + (k.codePointAt(0) > 255 ? 1 : 0.58),
        0,
      );
    const slot = captionSlot(
      x,
      y,
      w,
      size,
      side,
      rank < 2 && p.r.hitText !== 1,
    );
    if (!slot) continue;
    c.save();
    c.globalAlpha = clamp(2.6 * (1 - v), 0, 1);
    textW(txt, slot[0], slot[1], size, e.c);
    c.restore();
  }
  t.draw = false;
}
