"use strict";
// Foreground jobs use normal combat. Away jobs are separate and pay only on recall.
const aidTimes = [10, 30, 60, 120, 240],
  aidAway = [30, 60, 120, 240],
  aidStops = ["到時停", "首件龍魂或以上", "下個天關等級"],
  aidPaths = ["跟級轉圖", "留守現區"];
function stewardDefaults() {
  return {
    aidOpen: false,
    aidMinutes: 1,
    aidRoute: 0,
    aidStop: 0,
    aidRecycle: true,
    aidCompact: true,
    aidStart: 0,
    aidAwayIndex: 1,
    aidArea: 0,
    aidAt: 1,
    aidReceipt: Array(12).fill(0),
  };
}
function readSteward(r) {
  r.aidMinutes %= aidTimes.length;
  r.aidAwayIndex %= 4;
  r.aidRoute %= 2;
  r.aidStop %= 3;
  r.aidAt = clamp(r.aidAt, 1, 2400);
  if (!r.aidArea || r.aidArea >= zones.length) r.aidStart = 0;
  if (r.aidOpen || r.aidStart) r.afk = false;
  if (r.aidOpen) {
    r.aidOpen = false;
    if (r.aidReceipt[0]) r.aidReceipt[0] = 6;
  }
}
function aidActive() {
  return !!W.training?.assistant;
}
function aidInTown() {
  return (
    !game && !$("realm").hidden && ["town", "wild"].includes(W.type) && !W.clear
  );
}
function aidNeedsSpace80() {
  return p.bag.length >= (p.r.idleOverflow80 ? 90 : 89);
}
function aidSpace80() {
  // Reserve room for displaced equipment and the different affixes per slot.
  return Math.min(36, depotFree(), p.bag.filter(a => !a.keep).length);
}
function aidArrange80(patrol = false) {
  if (!aidInTown() || p.r.aidStart || W.training) return;
  if (!aidNeedsSpace80()) return idleBegin80(patrol);
  const count = aidSpace80();
  if (p.bag.length - count >= 89) return depotPanel();
  wearBest();
  const move = new Set(p.bag.filter(a => !a.keep).slice(-count));
  p.r.depot.push(...move);
  p.bag = p.bag.filter(a => !move.has(a));
  saveWorld();
  idleBegin80(patrol);
}
function aidBegin(away = false) {
  let r = p.r;
  if (!aidInTown() || r.aidStart || aidActive()) return;
  let z = r.idleSite80 && canReach(r.idleSite80) ? r.idleSite80 : r.aidRoute && r.zone ? r.zone : levelZone();
  if (!canReach(z)) return;
  stopTraining(true);
  r.afk = false;
  W.guide = W.to = W.target = null;
  if (away) {
    r.aidStart = Date.now();
    r.aidArea = z;
    r.aidAt = p.lv;
    saveWorld();
    return aidAwayPanel();
  }
  if (aidNeedsSpace80()) return aidPanel();
  closePanel();
  travel(z);
  guide("kill");
  const t = (W.training = {
    assistant: true,
    t: 0,
    lv: p.lv,
    end: p.lv,
    xp: 0,
    kills: 0,
    zones: 1,
    boss: 0,
    quarries: 0,
    gear: Array(grades.length - 3).fill(0),
    recycled: 0,
    picked: 0,
    swaps: 0,
    coins: 0,
    mark: (Math.floor(p.lv / 200) + 1) * 200,
    found: new Set(),
    until: aidTimes[r.aidMinutes] * 60,
  });
  r.aidOpen = true;
  wearBest();
  aidPrint(t, 1);
  saveWorld();
  announce("託管打寶 · 已避開首領");
}
function aidPrint(t, code) {
  p.r.aidReceipt = [
    code,
    Math.floor(t.t),
    t.lv,
    p.lv,
    t.kills,
    t.xp,
    t.zones,
    t.picked,
    t.swaps,
    t.recycled,
    t.coins,
    t.gear.reduce((a, n) => a + n, 0),
  ];
}
function aidSort(t, item, old) {
  t.picked++;
  if (old.some((a, i) => a !== p.gear[i])) t.swaps++;
  if (!p.r.aidRecycle && !p.r.aidCompact) return;
  // Object identity is intentional. A swap must never make a pre-run
  // possession, even an identical copy, eligible for automatic sale.
  t.found.add(item);
  for (const a of t.found) {
    if (p.gear.includes(a)) continue;
    const n = p.bag.indexOf(a);
    if (n < 0) {
      t.found.delete(a);
      continue;
    }
    if (a.keep || (a.i !== item.i && old[a.i] === p.gear[a.i])) continue;
    const power = gain(a);
    // A stronger piece can temporarily break a set bonus. Keep it until
    // wearBest can evaluate the complete set across multiple slots.
    const weak = p.r.aidRecycle && power < 0 && val(a) <= val(p.gear[a.i]);
    // Once progression stops at a gate the same alternate affix may drop
    // indefinitely. Keep a representative of each equally good variant.
    const duplicate = p.r.aidCompact && power <= 0 &&
      [p.gear[a.i], ...p.bag].some(b => a !== b && a.i === b.i &&
        a.g === b.g && a.l === b.l && (a.mod ?? null) === (b.mod ?? null));
    if (!weak && !duplicate) continue;
    p.bag.splice(n, 1);
    t.found.delete(a);
    aidCredit80(t, a);
  }
}
function aidCredit80(t, a) {
  const value = (a.g + 1) * 200;
  t.recycled = (t.recycled || 0) + 1;
  t.coins = (t.coins || 0) + value;
  p.cash += value;
}
function aidFinish(code = 2) {
  if (!aidActive()) return;
  let t = W.training;
  stopTraining(true);
  aidPrint(t, code);
  saveWorld();
  aidReport();
}
function aidTick(t) {
  const r = p.r;
  if (t.t >= t.until) return aidFinish(3);
  if (r.aidStop === 1 && t.gear.some(Boolean)) return aidFinish(4);
  if (r.aidStop === 2 && p.lv >= t.mark) return aidFinish(5);
  if (aidNeedsSpace80()) return aidFinish(7);
  if (!r.aidRoute && !W.dead && levelZone() > r.zone) {
    W.training = null;
    travel(levelZone());
    guide("kill");
    W.training = t;
    r.aidOpen = true;
    t.zones++;
    note("託管轉場 · " + W.name);
  }
  if(Math.floor(t.t)!==r.aidReceipt[1])aidPrint(t, 1);
}
function aidTime(s) {
  return (
    Math.floor(s / 60) +
    " 分 " +
    ((Math.floor(s) % 60) + "").padStart(2, "0") +
    " 秒"
  );
}
function aidSummary() {
  let [code, t, lv, end, kills, xp, z, loot, swaps, recycled, coins, rare] =
    p.r.aidReceipt;
  return (
    '<div class="aidSummary"><b>' +
    [
      "",
      "打寶進行中",
      "已接手",
      "夠鐘回營",
      "龍魂裝到手",
      "天關已到",
      "上次中途離開",
      "背包將滿",
      "離線派遣回營",
    ][code] +
    "　·　" +
    aidTime(t) +
    "</b><div>Lv." +
    lv +
    " → " +
    end +
    "　" +
    num(kills) +
    " 隻　" +
    z +
    " 區</div><div>經驗 +" +
    num(xp) +
    "　銅錢 +" +
    num(coins) +
    "</div><div>拾取 " +
    loot +
    "　龍魂以上 " +
    rare +
    "　換裝 " +
    swaps +
    "　回收 " +
    recycled +
    "</div></div>"
  );
}
function aidReport() {
  modal(
    "aidReport",
    "回營戰報",
    aidSummary() + "<p>戰利品已入袋。首領、天關同廿一城留返畀你親自出戰。</p>",
    btn("掛機", "aidPanel()") +
      btn("背包", "panel('bag')") +
      btn("天關", "seasonPanel()") +
      btn("廿一城", "m21Panel()", true),
  );
}
function aidDuration() {
  return Math.max(
    0,
    Math.min(
      aidAway[p.r.aidAwayIndex] * 60,
      Math.floor((Date.now() - p.r.aidStart) / 1000),
    ),
  );
}
function aidAwayPanel() {
  let r = p.r;
  if (!r.aidStart) return;
  modal(
    "aidAway",
    "離線派遣",
    '<div class="aidBand"><strong>' +
      zones[r.aidArea][0] +
      '</strong><span>你可以關閉遊戲，返嚟再收隊。</span></div><p id="aidClock"></p><p>每分鐘結算一批普通怪，每五分鐘一件裝備。提早收隊亦可領已完成嘅部分，未滿一分鐘無收益。唔會自動領主線、打王或者推進城池。</p>',
    r.aidStart > Date.now()
      ? btn("時間有誤 · 取消派遣", "cancelFutureAid()", true)
      : btn("即時收隊", "aidRecall()", true),
    false,
  );
  aidClock();
}
function aidClock() {
  if (menu !== "aidAway" || !p.r.aidStart || !$("aidClock")) return;
  let m = aidAway[p.r.aidAwayIndex],
    s = aidDuration();
  $("aidClock").textContent =
    aidTime(s) +
    " / " +
    m +
    " 分鐘　" +
    (s >= m * 60
      ? "可領取全部收益"
      : "已取得 " + Math.floor(s / 300) + " 件戰利品");
  if (s < m * 60) setTimeout(aidClock, 1000);
}
function cancelFutureAid() {
  if (p.r.aidStart <= Date.now()) return aidAwayPanel();
  p.r.aidStart = 0;
  closePanel();
  saveWorld();
  toast("已取消派遣，冇扣資源。");
}
function aidRecall() {
  const r = p.r;
  if (!r.aidStart) return;
  const t = {
      t: aidDuration(),
      found: new Set(),
      lv: r.aidAt,
      kills: 0,
      xp: 0,
      zones: 1,
      picked: 0,
      swaps: 0,
      recycled: 0,
      coins: 0,
      gear: Array(grades.length - 3).fill(0),
    },
    m = Math.floor(t.t / 60),
    lv = r.aidArea >= 13 ? r.aidAt : Math.min(r.aidAt, zones[r.aidArea][1]);
  r.aidStart = 0;
  r.afk = false;
  t.kills = m * 9;
  t.coins = t.kills * (18 + 3 * lv);
  p.cash += t.coins;
  t.xp = huntXP(t.kills * (11 + 0.68 * lv));
  if (t.xp) experience(t.xp, true);
  for (let j = 0; j < Math.floor(m / 5); j++) {
    const a = drop(j % 5 === 0 ? 3 : pick([1, 2, 2, 3])),
      gear = p.gear.slice();
    a.l = Math.min(r.aidAt, Math.ceil(lv * 1.3) + 4);
    if (p.bag.length >= 89) {
      let cash = 200 * (1 + a.g);
      t.coins += cash;
      p.cash += cash;
      t.recycled++;
      continue;
    }
    addLoot(a);
    if (a.g >= 3) t.gear[a.g - 3]++;
    wearBest();
    aidSort(t, a, gear);
  }
  aidPrint(t, 8);
  saveWorld();
  aidReport();
}
function aidSetting(key, i) {
  if (p.r.aidStart || aidActive()) return;
  if (key === "aidRecycle" || key === "aidCompact") applyAidPreset80();
  p.r[key] = i;
  save();
  aidPanel();
}
function aidPanel(){return idlePanel80()}
