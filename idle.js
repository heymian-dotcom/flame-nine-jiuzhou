"use strict";
// Online sampling counts only actual, non-boss kills. Save integer totals
// for the most recent hunting ground. A new area uses its estimate until
// the first minute of fighting has supplied a personal rate.
function idleDefaults80() {
  return {
    quiet80: false,
    armyRooms80: Array(9).fill(0),
    idleOverflow80: false,
    idlePreset80: false,
    idleRate80: [0, 0, 0, 0, 0, 0, 0],
    idleNotice80: Array(11).fill(0),
    idleSite80: 0,
    firstRooms80: Array(6).fill(0),
    idleBoss80: Array(69).fill(0),
  };
}
function previousHunts80(r, old, level) {
  if (Array.isArray(old.idleBoss80)) return;
  // 7.2 had two disabled switches even before the first session. Keep
  // configured runs and every explicit 8.0 setting as they were.
  if (!r.aidReceipt[0] && !r.aidRecycle && !r.aidCompact)
    r.idlePreset80 = true;
  // Beyond the early regions use the actual book of boss kills. Early
  // regions only had a shared counter, bounded by the character's level.
  for (let z = 1; z < zones.length; z++) {
    const known = z >= 45 ? r.riftBoss[z - 45] :
      z >= 21 ? r.horizonBook[24 + z - 21] :
      level >= zones[z][1] && r.counts.boss >= z;
    if (known || (z >= 13 && r.huntVisits[z - 13])) r.idleBoss80[z] = 1;
  }
}
function idleSample80(dt, enemy = null, xp = 0, coins = 0) {
  const r = p.r;
  if (!r.afk || W.type !== "wild" || enemy?.boss || enemy?.summon || !r.zone)
    return;
  if (r.idleRate80[0] !== r.zone) r.idleRate80 = [r.zone, 0, 0, 0, 0, 0, 0];
  const a = r.idleRate80;
  if (enemy) {
    a[enemy.elite ? 3 : 2]++;
    // Never extend a time-limited comeback bonus into the following night.
    a[4] += paceDouble80() ? Math.round(xp / 2) : xp;
    a[5] += coins;
  } else {
    if (W.target?.boss) return;
    a[1] += Math.round(dt * 1000);
    if (a[1] > 600000)
      for (let i = 1; i < a.length; i++) a[i] = Math.round(a[i] / 2);
  }
}
function offlineRate80(z) {
  const a = p.r.idleRate80,
    lv = fieldLevel80(z);
  if (a[0] === z && a[1] >= 60000) {
    const scale = 60000 / a[1];
    return [a[2], a[3], a[4], a[5], a[6]].map((n) => n * scale);
  }
  const ratio = worldStats().power / region80(lv).power,
    base = clamp(52 * ratio, 5, 105);
  const normal = base * 0.88,
    elite = base * 0.12;
  const xp = combatRate80(lv) * Math.min(60, normal + 4 * elite);
  return [
    normal,
    elite,
    xp,
    (normal + 6 * elite) * (18 + 3 * lv),
    normal * 0.075 + elite * 0.5,
  ];
}
function idleArea80() {
  const r = p.r;
  return (
    (r.idleSite80 && canReach(r.idleSite80) ? r.idleSite80 : 0) ||
    (r.zone && canReach(r.zone) ? r.zone : levelZone())
  );
}
function offlineEarn80(stamp) {
  const r = p.r;
  if (!stamp || r.aidStart || !saves80.allowed()) return;
  const seconds = clamp(Math.floor((Date.now() - stamp) / 1000), 0, 43200);
  if (seconds < 60) return;
  const z = idleArea80(),
    lv = fieldLevel80(z),
    before = p.lv;
  // Settle once, under the writer lock, before the next save advances
  // savedAt. Never manufacture a first clear, quest, boss or war credit.
  const [regular, elite, xp, coins, drops] = offlineRate80(z).map((n, i) =>
    Math.floor((n * seconds * (i === 2 ? 0.15 : 0.6)) / 60),
  );
  if (!regular && !elite) return;
  const t = { found: new Set(), picked: 0, recycled: 0, swaps: 0, coins };
  p.cash += coins;
  const high = grade80(Math.min(p.lv, lv));
  let kept = 0;
  // Never let addLoot evict a pre-existing item. Overflow is accounted
  // for in the receipt, including the exact number of converted items.
  for (let i = 0; i < drops; i++) {
    const grade = Math.max(0, high - (i % 2));
    if (p.bag.length >= 89) {
      const n = drops - i,
        cheap = high > 0 ? Math.floor((n + (i % 2)) / 2) : 0;
      const value = 200 * ((high + 1) * n - cheap);
      t.coins += value;
      p.cash += value;
      t.recycled += n;
      break;
    }
    const item = drop(grade),
      old = p.gear.slice();
    item.l = Math.min(p.lv, lv + Math.ceil(lv * 0.3) + 4);
    addLoot(item);
    kept++;
    if (r.autoEquip) wearBest();
    aidSort(t, item, old);
  }
  const a = r.idleNotice80;
  if (!a[0]) {
    a[1] = before;
    a[2] = z;
  }
  a[0] += seconds;
  a[3] += regular;
  a[4] += elite;
  a[5] += xp;
  a[6] += t.coins;
  a[7] += drops;
  a[8] += t.recycled;
  a[9] += t.swaps;
  a[10] += drops - kept;
  experience(xp, true);
}
function showOffline80() {
  const a = p.r.idleNotice80;
  if (!a[0] || menu || saves80.blocked || $("realm").hidden || window.fishing80)
    return;
  modal(
    "offlineReport",
    "離線收益",
    '<div class="idleBanner"><b>' +
      zones[a[2]][0] +
      "</b><span>" +
      aidTime(a[0]) +
      "　·　經驗 15%　物資 60%</span></div>" +
      row("角色等級", "Lv." + a[1] + " → " + p.lv) +
      row("普通怪 · 精銳", num(a[3]) + " · " + num(a[4])) +
      row("經驗", "＋" + num(a[5])) +
      row("銅錢連回收", "＋" + num(a[6])) +
      row("新裝 · 換裝 · 回收", num(a[7]) + " · " + a[9] + " · " + num(a[8])) +
      (a[10]
        ? "<p>背包預留一格。" +
          num(a[10]) +
          " 件放唔落嘅新裝已按每件（階數＋1）× 200 換成銅錢，原有物品保留。</p>"
        : "") +
      (p.r.pool80 ? row("歷練池", num(p.r.pool80)) : "") +
      "<p>每次離線最多計 12 小時。獎勵已結算，首領同首次通關留返畀你。</p>",
    btn("查看裝備", "offlineAck80(true)") +
      btn("繼續冒險", "offlineAck80()", true),
    false,
  );
}
function offlineAck80(bag = false) {
  p.r.idleNotice80.fill(0);
  save();
  closePanel();
  if (bag) panel("bag");
}

function playedArmy80(id) {
  return p.r.armyRooms80[id * 3 + p.rank] || 0;
}
function clearedRoom80(id, hard = p.r.hard) {
  return !!(p.r.firstRooms80[id] & (1 << hard));
}
function approveRoom80() {
  if (W.type !== "dungeon" || !p.r.run) return;
  W.coached80 = true;
  closePanel();
  p.r.afk = true;
}
function firstBoss80(m, hero) {
  const r = p.r;
  if (!m.boss || !m.alive) return false;
  if (hero && resolvingStrike?.manual) W.personal80 = true;
  if (
    W.type === "wild" &&
    W.training &&
    !m.apex &&
    !r.idleBoss80[r.zone] &&
    !W.personal80
  ) {
    if (W.training.patrol && W.target === m && !W.asked80 && !menu) {
      W.asked80 = true;
      r.afk = false;
      modal(
        "patrolCoach",
        "第一次出戰",
        "<p>親手打中呢位首領，之後先可以自動巡獵。按住普攻就會追近。</p>",
        btn("我接手", "closePanel()", true),
        false,
      );
    }
    return true;
  }
  if (
    W.type !== "dungeon" ||
    !r.run ||
    clearedRoom80(r.run.id, r.run.hard) ||
    W.coached80 ||
    W.personal80
  )
    return false;
  if (striking() || skillAim || W.strikes?.some((s) => s.manual)) return true;
  if (!menu && !W.asked80) {
    W.asked80 = true;
    modal(
      "coach80",
      "首戰要你出手",
      "<p>親手打中首領，打贏之後就可以連刷。請陪練可以過關，唔會開放掃蕩。</p>",
      btn("請陪練", "approveRoom80()") +
        btn("自己打", "p.r.afk=false;closePanel()", true),
      false,
    );
  }
  return true;
}
function idleRecord80(m) {
  const r = p.r;
  if (m.boss && W.personal80 && W.type === "wild" && !m.apex) {
    r.idleBoss80[r.zone] = 1;
    if (W.training?.patrol) r.afk = true;
  }
  if (m.boss && W.personal80 && W.type === "dungeon" && r.run)
    r.firstRooms80[r.run.id] |= 1 << r.run.hard;
}
function overflow80(item) {
  const t = W.training;
  if (!t || !p.r.idleOverflow80 || p.bag.length < 89) return false;
  const previous = p.gear[item.i];
  const upgrade = better(item);
  t.picked = (t.picked || 0) + 1;
  if (!upgrade && !item.keep) {
    aidCredit80(t, item);
    return true;
  }
  // Never let addLoot choose an old item to evict. Preserve locked slots,
  // and store the displaced original before paying out any subsequent swaps.
  seenLoot(item);
  const equip = upgrade && !previous.keep && !item.keep;
  const spare = equip ? previous : item;
  if (equip) {
    p.gear[item.i] = item;
    t.swaps = (t.swaps || 0) + 1;
    p.r.lootHigh80[item.i] = Math.max(p.r.lootHigh80[item.i], item.g);
    if (item.g >= 3) t.gear[item.g - 3]++;
  }
  if (!spare.keep && t.found?.delete(spare)) aidCredit80(t, spare);
  else if (depotFree()) p.r.depot.push(spare);
  else p.bag.unshift(spare);
  if (equip) t.found?.add(item);
  return true;
}
function idleStatus80() {
  if (!p.r.afk) return "掛機";
  if (W.manual > 0)
    return keys.axis ? "◉ 接手" : "↻ " + W.manual.toFixed(1) + " 秒";
  return W.training ? "▶ 掛機中" : "▶ 自動中";
}
function idlePlace80(z) {
  if (z && (!zones[z] || !canReach(z))) return;
  p.r.idleSite80 = z;
  p.r.aidRoute = z ? 1 : 0;
  save();
  aidPanel();
}
function applyAidPreset80() {
  const r = p.r;
  if (!r.idlePreset80) return;
  r.aidRecycle = r.aidCompact = true;
  r.idlePreset80 = false;
}
function idleBegin80(patrol = false) {
  if (!aidInTown() || p.r.aidStart || W.training) return;
  applyAidPreset80();
  if (patrol) {
    if (p.lv < zones[13][1]) return toast("要先到 Lv." + zones[13][1]);
    p.r.huntMode = 1;
    closePanel();
    startTraining();
    if (W.training) W.training.until = aidTimes[p.r.aidMinutes] * 60;
  } else aidBegin();
}
function stopIdle80() {
  if (aidActive()) return aidFinish();
  if (W.training) stopTraining(true);
  else p.r.afk = false;
  saveWorld();
  closePanel();
}
function idleQuick80() {
  if (!["town", "wild"].includes(W.type)) return autoHunt();
  if (W.type === "town") return idleBegin80();
  closePanel();
  p.r.afk = true;
  W.manual = 0;
  guide("kill");
  saveWorld();
}
function idlePlaces80() {
  const z = idleArea80();
  modal(
    "idlePlaces",
    "揀掛機獵場",
    row("自動跟級轉圖", btn("跟級", "idlePlace80(0)", !p.r.idleSite80)) +
      zones
        .slice(1)
        .map(([name, lv], i) =>
          row(
            name + " · Lv." + lv,
            btn(
              canReach(i + 1) ? "留守" : "未開",
              "idlePlace80(" + (i + 1) + ")",
              z === i + 1,
              !canReach(i + 1),
            ),
          ),
        )
        .join(""),
    btn("返回掛機", "aidPanel()"),
  );
}
function idlePanel80(page = 0) {
  if (p.r.aidStart) return aidAwayPanel();
  if (!aidInTown()) return toast("完成今場之後可以返掛機面板");
  const r = p.r,
    z = idleArea80(),
    area =
      zones[
        r.idleSite80 && canReach(r.idleSite80) ? r.idleSite80 : levelZone()
      ];
  const tabs =
    '<div class="idleTabs">' +
    ["打寶", "連刷", "離線"]
      .map((s, i) => btn(s, "idlePanel80(" + i + ")", i === page))
      .join("") +
    "</div>";
  const running = !!W.training;
  const recycle = r.idlePreset80 || r.aidRecycle, compact = r.idlePreset80 || r.aidCompact;
  let body = tabs,
    actions = btn("返回", "closePanel()");
  let start = btn(page === 1 ? "開始" : "開始掛機", "idleBegin80(" + (page === 1) + ")", true, page === 1 && p.lv < zones[13][1]);
  if (!running && page !== 2 && aidNeedsSpace80() && (!page || p.lv >= zones[13][1])) {
    const count = aidSpace80(), enough = p.bag.length - count < 89;
    body += '<p class="idleBanner">' + (enough
      ? "背包就滿，整理會將 " + count + " 件未鎖舊裝移去藏兵閣，唔會賣走。"
      : "請先整理背包或者藏兵閣，預留兩格空位。") + "</p>";
    start = btn(enough ? "整理舊裝再開始" : "打開藏兵閣", "aidArrange80(" + (page === 1) + ")", true);
  }
  if (running) {
    body += aidActive() ? aidSummary() : reportTraining(W.training);
    body += "<p>開住面板會暫停。關閉就繼續，第三招留返畀你撳。</p>";
    actions += btn("我接手", "stopIdle80()", true);
  } else if (!page) {
    body +=
      '<div class="idleBanner"><b>' +
      area[0] +
      "</b><span>" +
      (r.idleSite80 ? "固定獵場" : "升級自動轉圖") +
      "　·　唔打首領</span></div>" +
      row("掛機地點", btn("揀獵場", "idlePlaces80()")) +
      '<h3>時長</h3><div class="idleTimes">' +
      aidTimes
        .map((v, i) =>
          btn(
            v >= 60 ? v / 60 + " 時" : v + " 分",
            "aidSetting('aidMinutes'," + i + ")",
            r.aidMinutes === i,
          ),
        )
        .join("") +
      "</div>" +
      "<h3>回收規則</h3>" +
      row(
        "同部位較弱新裝（所有階）",
        btn(
          recycle ? "換錢" : "保留",
          "aidSetting('aidRecycle'," + !recycle + ")",
          recycle,
        ),
      ) +
      row(
        "同階同級同詞綴嘅重複新裝",
        btn(
          compact ? "換錢" : "保留",
          "aidSetting('aidCompact'," + !compact + ")",
          compact,
        ),
      ) +
      row(
        "剩低一格背包",
        btn(
          r.idleOverflow80 ? "先換強裝，餘下換錢" : "收隊",
          "aidSetting('idleOverflow80'," + !r.idleOverflow80 + ")",
          r.idleOverflow80,
        ),
      ) +
      row(
        "提早收隊",
        btn(
          aidStops[r.aidStop],
          "aidSetting('aidStop'," + ((r.aidStop + 1) % 3) + ")",
        ),
      ) +
      "<p>自動換強裝，舊裝同鎖定裝唔會回收。每件回收價（階數＋1）× 200 銅錢。放手 1.1 秒自動行，第三招你話事。</p>";
    actions =
      btn("戰報", "aidReport()", false, !r.aidReceipt[0]) +
      btn(
        r.afk ? "關自動" : "原地練功",
        r.afk ? "stopIdle80()" : "idleQuick80()",
      ) +
      start;
  } else if (page === 1) {
    body +=
      row(
        "巡獵 · " + huntModeTitle(),
        btn("路線", "huntDesk()") + start,
      ) +
      row("練兵場重溫", btn("連戰", "seriesPanel('army',0)")) +
      row("副本掃蕩", btn("連刷", "seriesPanel('dungeon',0)")) +
      "<p>巡獵沿用打寶回收設定。只可以連刷親手打贏過嘅難度。首次通關可以請陪練，天關、城主同國戰留返畀你上場。</p>" +
      paceChoice();
  } else {
    const rate = offlineRate80(z);
    body +=
      '<div class="idleBanner"><b>離線自動打寶</b><span>最多 12 小時　·　經驗 15%　物資 60%</span></div>' +
      row(
        zones[z][0] + " · 每分鐘約",
        Math.floor((rate[0] + rate[1]) * 0.6) + " 隻",
      ) +
      "<p>關頁前會存低進度。返嚟自動結算普通怪同精銳，滿袋嘅新掉落每件按（階數＋1）× 200 換銅錢。先用地區估算，打滿一分鐘就用實戰效率。</p>" +
      row(drillTitle(), btn("替身修行", "drillDesk()")) +
      row("休整經驗", btn("查看", "restPanel()"));
  }
  modal("aidPanel", "掛機", body, actions);
}

function idleButton80() {
  if (aidInTown()) return aidPanel();
  return autoHunt();
}
function fishButton80() {
  const b = $("fish80"),
    show = !!(
      bridgeSession ||
      m21Battle ||
      game ||
      (W.type !== "wild" && W.type !== "town")
    );
  if (b.hidden === show) b.hidden = !show;
}
let previousQuiet80 = false;
function fish80() {
  const modal = $("plain80");
  if (!window.fishing80) {
    window.fishing80 = true;
    previousQuiet80 = quietSession;
    quietSession = true;
    clearHands();
    keys.clear();
    game?.keys?.clear?.();
    m21Battle?.keys?.clear();
    mixScore();
    audioCtx?.suspend?.().catch(() => {});
    modal.showModal();
  } else {
    modal.close();
    window.fishing80 = false;
    quietSession = previousQuiet80;
    if (!quietSession) audioCtx?.resume?.().catch(() => {});
    paintQuiet();
    mixScore();
    W.last = performance.now();
  }
}
$("plain80").addEventListener("cancel", (e) => {
  e.preventDefault();
  fish80();
});
window.addEventListener(
  "keydown",
  (e) => {
    if (window.fishing80) {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") fish80();
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  },
  true,
);
