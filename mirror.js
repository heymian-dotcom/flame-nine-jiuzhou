"use strict";
// The six pieces on the resting avatar are physical items, not templates.
// Store only grade, level, optional affix and lock, in fixed slot order.
// In particular, neither recycling nor automatic upgrades touch these items.
const mirrorNames = ["本尊", "鏡身"];
const mirrorEcho = [
  ["橫掃千軍", "斬身邊八名敵人，幫你護體兩秒。"],
  ["流星追月", "狙擊最遠四個敵人，箭矢集中射埋同一個首領。"],
  ["丹霞火陣", "火陣中心對手受重創，外圍同時焚燒。"],
  ["斷影奪命", "搵最弱嘅敵人落手，血量低過四成會追加一刀。"],
  ["青狐噬魂", "靈狐纏住附近六人，回復受傷氣血。"],
  ["春回萬象", "回復氣血、縮短回春冷卻，國戰亦會救前線士兵。"],
];
const mirrorOrbs = [
  ["明心", "合擊傷害 +5%"],
  ["守一", "合擊間隔減少 0.6 秒"],
  ["共鳴", "提升另一身提供嘅攻擊同氣血加成"],
];
function mirrorDefaults() {
  return {
    mirrorOpen: false,
    mirrorSide: 0,
    mirrorReserve: [],
    mirrorJob: 1,
    mirrorStyle: 2,
    mirrorTalent: [0, 0, 0, 0],
    mirrorEnergy: [0, 0],
    mirrorOrbs: [0, 0, 0],
    moonInk: 0,
    echoShown: true,
    mirrorMoves: 0,
    mirrorSwaps: 0,
    mirrorAuto: true,
  };
}
function readMirror(r) {
  if (!r.mirrorOpen || !mirrorShape(r.mirrorReserve))
    Object.assign(r, mirrorDefaults(), { moonInk: r.moonInk });
  r.mirrorSide = Math.min(r.mirrorSide, 1);
  r.mirrorJob = Math.min(5, r.mirrorJob);
  r.mirrorStyle = Math.min(4, r.mirrorStyle);
  r.mirrorTalent = r.mirrorTalent.slice(0, 4);
  r.mirrorTalent[2] = Math.min(80, r.mirrorTalent[2]);
  r.mirrorTalent[3] = Math.min(80, r.mirrorTalent[3]);
  r.mirrorOrbs = r.mirrorOrbs.slice(0, 3).map((v) => Math.min(v, 10));
  r.mirrorEnergy = r.mirrorEnergy.slice(0, 2);
}
function mirrorShape(q) {
  return (
    Array.isArray(q) &&
    q.length === 24 &&
    q.every(
      (n, k) =>
        Number.isSafeInteger(n) &&
        n >= 0 &&
        [n < grades.length, n > 0, n <= 4, n <= 1][k % 4],
    )
  );
}
function mirrorLocks(r) {
  return r?.mirrorOpen && mirrorShape(r.mirrorReserve)
    ? r.mirrorReserve.filter((v, i) => i % 4 === 3 && v === 1).length
    : 0;
}
function mirrorItems(r = p.r) {
  if (!r.mirrorOpen) return [];
  const a = r.mirrorReserve;
  return slots.map((_, i) => {
    const j = i * 4,
      g = { i, g: a[j], l: a[j + 1] };
    if (a[j + 2]) g.mod = a[j + 2] - 1;
    if (a[j + 3]) g.keep = true;
    return g;
  });
}
function mirrorStore(gear) {
  p.r.mirrorReserve = gear.flatMap((a) => [
    a.g,
    a.l,
    a.mod == null ? 0 : a.mod + 1,
    Number(!!a.keep),
  ]);
}
function mirrorLevel(i, r = p.r) {
  return Math.min(100, 1 + Math.floor(Math.sqrt(r.mirrorEnergy[i] / 12)));
}
function mirrorAmplify(r) {
  if (!r?.mirrorOpen) return 1;
  let bonus = 0;
  for (let i = 0; i < 6; i++) bonus += r.mirrorReserve[i * 4];
  return (
    1 +
    (0.012 + bonus * 0.00062 + 0.00048 * mirrorLevel(1 - r.mirrorSide, r)) *
      (1 + r.mirrorOrbs[2] * 0.08)
  );
}
function mirrorCredit(k, n) {
  const r = p.r;
  if (!r.mirrorOpen || n <= 0) return;
  const gain =
    k === "kill"
      ? n
      : k === "battle"
        ? Math.floor(n / 6)
        : k === "elite"
          ? n * 2
          : k === "boss"
            ? n * 14
            : orderRates[k]
              ? n * (5 + orderRates[k] * 3)
              : 0;
  if (!gain) return;
  let q = r.mirrorSide,
    prev = mirrorLevel(q);
  r.mirrorEnergy[q] += gain;
  const now = mirrorLevel(q);
  if (now > prev) {
    const ink = 2 * (now - prev);
    r.moonInk += ink;
    note(mirrorNames[q] + "明悟　" + now + " 階　·　月華 +" + ink, "#83f0ea");
  }
}
function mirrorObligations() {
  let a = p.r.counts;
  return [
    ["升到 75 級", p.lv >= 75 || p.r.rebirth, "trainingPanel()"],
    ["討伐野外首領", a.boss, "worldPanel('boss')"],
    ["通關一個副本", a.dungeon, "worldPanel('dungeons')"],
    ["國戰、護鏢或者御劍勝利一次", a.war || a.cart || a.sky, "skyMap()"],
  ];
}
function mirrorReady() {
  return mirrorObligations().every((q) => q[1]);
}
function mirrorAllowed() {
  return (
    !game &&
    ["town", "wild"].includes(W.type) &&
    !(W.dead > 0) &&
    !W.jump &&
    !W.clear
  );
}
function mirrorWake(i) {
  const r = p.r;
  if (
    !mirrorAllowed() ||
    !Number.isInteger(i) ||
    !jobs[i] ||
    r.mirrorOpen ||
    !mirrorReady()
  )
    return;
  const ratio = clamp(W.hero.hp / worldStats().hp, 0, 1);
  r.mirrorJob = i;
  r.mirrorOpen = true;
  const rank = Math.min(5, p.lv >= 360 ? 5 : p.lv >= 180 ? 4 : 3);
  mirrorStore(slots.map((_, j) => ({ i: j, g: rank, l: p.lv })));
  r.mirrorStyle = [3, 2, 1, 4, 2, 3][i];
  r.moonInk += 3;
  mirrorRefresh(ratio);
  mirrorPanel();
  toast("照影開竅 · " + jobs[i][0]);
}
function mirrorRefresh(percent) {
  const r = p.r;
  W.stats = worldStats();
  if (Number.isFinite(percent))
    W.hero.hp = Math.max(1, Math.round(percent * W.stats.hp));
  W.dirty = true;
  $("hotbar").dataset.job = "";
  render();
  saveWorld();
}
function mirrorChange(fromPanel = false) {
  if(lockedGear80())return;
  const r = p.r;
  if (!r.mirrorOpen || !mirrorAllowed() || (!fromPanel && menu)) return;
  if (W.mirrorDelay > 0)
    return toast("切換冷卻仲有 " + Math.ceil(W.mirrorDelay) + " 秒");
  const ratio = clamp(W.hero.hp / worldStats().hp, 0, 1);
  let next = mirrorItems();
  mirrorStore(p.gear);
  p.gear = next;
  [r.job, r.mirrorJob] = [r.mirrorJob, r.job];
  [r.talentMode, r.mirrorStyle] = [r.mirrorStyle, r.talentMode];
  [r.talent, r.mirrorTalent] = [r.mirrorTalent, r.talent];
  r.mirrorSide = 1 - r.mirrorSide;
  if (points() < 0) r.talent = [0, 0, 0, 0];
  applySpread();
  r.mirrorSwaps++;
  W.mirrorDelay = 8;
  W.target = W.to = null;
  W.gather = null;
  W.mirrorFlash = null;
  mirrorRefresh(ratio);
  fxW("halo", W.hero.x, W.hero.y, { r: 206, c: "#acfdee" }, 0.65);
  tone(355, 781, 0.28);
  if (fromPanel) {
    closePanel();
    if ($("realm").hidden) returnWorld();
  }
  toast(mirrorNames[r.mirrorSide] + "出戰 · " + jobs[r.job][0]);
}
function mirrorChoice(i) {
  const r = p.r;
  if (!mirrorAllowed() || !r.mirrorOpen || !Number.isInteger(i) || !jobs[i])
    return;
  r.mirrorJob = i;
  save();
  mirrorPanel();
}
function mirrorPlan() {
  let alt = mirrorItems(),
    changes = [];
  for (let a of alt) {
    if (a.keep) continue;
    let score = val(a),
      winner = -1;
    p.bag.forEach((b, k) => {
      if (b.i !== a.i || b.keep) return;
      const v = val(b);
      if (v > score) {
        winner = k;
        score = v;
      }
    });
    if (winner >= 0) changes.push([a.i, winner]);
  }
  return changes;
}
function mirrorImprove(list) {
  if (!p.r.mirrorOpen || !mirrorAllowed()) return;
  const ratio = clamp(W.hero.hp / worldStats().hp, 0, 1),
    alt = mirrorItems();
  for (let [i, j] of list) {
    if (p.bag[j]?.i !== i) continue;
    [p.bag[j], alt[i]] = [alt[i], p.bag[j]];
  }
  mirrorStore(alt);
  mirrorRefresh(ratio);
  mirrorWardrobe();
}
function mirrorToggle(i) {
  let a = mirrorItems(),
    b = a[i];
  if (!b) return;
  if (!b.keep && lockTotal() >= 24) return toast("已鎖住 24 件，先解除一件");
  b.keep = !b.keep;
  mirrorStore(a);
  save();
  mirrorPick(i);
}
function mirrorExchange(i) {
  if(lockedGear80())return;
  let alt = mirrorItems(),
    g = alt[i];
  if (!g || !mirrorAllowed()) return;
  let pct = clamp(W.hero.hp / worldStats().hp, 0, 1);
  [p.gear[i], alt[i]] = [alt[i], p.gear[i]];
  mirrorStore(alt);
  mirrorRefresh(pct);
  mirrorWardrobe();
}
function mirrorRaise(i) {
  const r = p.r,
    n = r.mirrorOrbs[i],
    cost = n + 1;
  if (!mirrorOrbs[i] || !r.mirrorOpen || n >= 10 || r.moonInk < cost) return;
  r.mirrorOrbs[i]++;
  r.moonInk -= cost;
  save();
  mirrorPanel();
}
function mirrorArt(i) {
  return atlasSprite("mirrorHero0", i, "schoolArt");
}
function mirrorScene(head, sub) {
  return (
    '<div class="bannerField" style="--bg:' +
    artURL("mirrorLake0") +
    '"><b>' +
    head +
    "</b><span>" +
    sub +
    "</span></div>"
  );
}
function mirrorBegin(select = false) {
  let ok = mirrorReady() && mirrorAllowed();
  let body =
    mirrorScene("照影池", "元神雙修 · " + (ok ? "可以喚醒" : "完成四項修行")) +
    "<p>桃溪山後面有個湖，照到另一個自己。喚醒之後，本尊同鏡身可以各自穿裝、揀職業、配天賦，互相出招。兩身共用角色等級、行囊、鍛造部位同已學識嘅武學。角色轉生時兩邊同時重置天賦。</p>";
  if (!ok || !select) {
    body += mirrorObligations()
      .map(([s, v, go]) =>
        row((v ? "✓ " : "○ ") + s, v ? "已完成" : btn("前往", go)),
      )
      .join("");
    if (!mirrorAllowed()) body += "<p>返村或者去獵場先可以喚醒鏡身。</p>";
    modal(
      "mirror",
      "元神雙修",
      body,
      btn("職業", "worldPanel('jobs')") +
        (mirrorAllowed()
          ? btn("揀鏡身", "mirrorBegin(true)", true, !ok)
          : btn("返村", "travel(0);returnWorld();mirrorBegin()", true)),
    );
    return;
  }
  body += "<h3>先揀一個職業，之後可以免費再轉</h3>" + mirrorJobList(true);
  modal("mirrorSelect", "喚醒鏡身", body, btn("返回", "mirrorBegin()"));
}
function mirrorJobList(initial = false) {
  const r = p.r;
  return jobs
    .map(([name], i) =>
      row(
        '<div class="schoolLine">' +
          mirrorArt(i) +
          "<div><b>" +
          name +
          " · " +
          mirrorEcho[i][0] +
          "</b><br><small>" +
          mirrorEcho[i][1] +
          "</small></div></div>",
        btn(
          !initial && r.mirrorJob === i ? "已選" : initial ? "喚醒" : "轉職",
          (initial ? "mirrorWake" : "mirrorChoice") + "(" + i + ")",
          initial && r.job !== i,
          !mirrorAllowed() || (!initial && r.mirrorJob === i),
        ),
      ),
    )
    .join("");
}
function mirrorCareer() {
  modal(
    "mirrorJob",
    "休息中嘅元神",
    mirrorJobList(),
    btn("返回", "mirrorPanel()"),
  );
}
function mirrorPanel() {
  const r = p.r;
  if (!r.mirrorOpen) return mirrorBegin();
  const side = r.mirrorSide,
    twin = 1 - side,
    s = r.mirrorJob,
    can = mirrorAllowed(),
    rest = mirrorItems();
  const name = mirrorNames[side],
    active = jobs[r.job][0],
    back = jobs[s][0];
  let body =
    mirrorScene(
      name + " · " + active + " 出戰中",
      "雙修攻血 +" +
        ((mirrorAmplify(r) - 1) * 100).toFixed(1) +
        "%　·　合擊 " +
        num(r.mirrorMoves) +
        " 次",
    ) +
    [side, twin]
      .map((id, k) => {
        const g = k ? rest : p.gear,
          job = k ? s : r.job,
          style = k ? r.mirrorStyle : r.talentMode,
          l = mirrorLevel(id);
        return row(
          '<div class="schoolLine">' +
            mirrorArt(job) +
            "<div><b>" +
            mirrorNames[id] +
            " · " +
            jobs[job][0] +
            "　" +
            l +
            " 階</b><br><small>" +
            talentStyles[style][0] +
            "　·　" +
            g.filter((a) => a.g >= 3).length +
            " 件橙裝以上<br>" +
            (l < 100
              ? "距離下一階 " + num(12 * l * l - r.mirrorEnergy[id]) + " 悟性"
              : "明悟圓滿") +
            "</small></div></div>",
          k
            ? btn("轉職", "mirrorCareer()", false, !can)
            : btn("配點", "spreadPanel()"),
        );
      })
      .join("") +
    row(
      "<b>" +
        back +
        "合擊 · " +
        mirrorEcho[s][0] +
        "</b><br><small>" +
        mirrorEcho[s][1] +
        "</small>",
      btn(r.mirrorAuto ? "合擊開" : "合擊關", "toggleEcho()"),
    ) +
    "<p>行村、打野時按 X 或者撳下面切換。切換保留氣血比例、招式冷卻同自動練功，冷卻八秒。兩身各有一套實物裝備，休息中嘅裝備唔會被回收。合擊間隔 " +
    (16 - r.mirrorOrbs[1] * 0.6).toFixed(1) +
    " 秒，國戰同普通獵場、副本都有效。</p>" +
    row(
      "月華 " +
        num(r.moonInk) +
        "　·　打怪同參加活動提升出戰元神，每升一階送兩點月華",
      btn("鏡身外觀 " + (r.echoShown ? "開" : "關"), "toggleMirrorLook()"),
    ) +
    mirrorOrbs
      .map(([n, s], i) => {
        const a = r.mirrorOrbs[i];
        return row(
          n + "　" + a + " / 10<br><small>" + s + "</small>",
          btn(
            a >= 10 ? "已滿" : a + 1 + " 月華",
            "mirrorRaise(" + i + ")",
            false,
            a >= 10 || a + 1 > r.moonInk,
          ),
        );
      })
      .join("");
  if (!can) body += "<p>返村或者去獵場可以切換同調整休息中嘅元神。</p>";
  modal(
    "mirror",
    "元神雙修",
    body,
    btn("武學", "schoolPanel()") +
      btn("兩身裝備", "mirrorWardrobe()") +
      (can
        ? btn(
            W.mirrorDelay > 0
              ? "關窗等 " + Math.ceil(W.mirrorDelay) + " 秒"
              : "換" + mirrorNames[twin],
            "mirrorChange(true)",
            true,
            W.mirrorDelay > 0,
          )
        : btn("返村", "travel(0);returnWorld();mirrorPanel()", true)),
  );
}
function toggleMirrorLook() {
  p.r.echoShown = !p.r.echoShown;
  save();
  mirrorPanel();
}
function toggleEcho() {
  p.r.mirrorAuto = !p.r.mirrorAuto;
  save();
  mirrorPanel();
}
function mirrorWardrobe() {
  const r = p.r;
  if (!r.mirrorOpen) return;
  const can = mirrorAllowed(),
    gear = mirrorItems(),
    n = mirrorPlan().length;
  let body =
    "<p>撳一件裝備可以由行囊換上、轉畀出戰元神，或者鎖住佢。自動配裝只會用行囊入面未鎖嘅裝，按每件基礎數值揀，唔會郁兩身鎖好嘅裝。</p>" +
    "<h3>休息 · " +
    mirrorNames[1 - r.mirrorSide] +
    " " +
    jobs[r.mirrorJob][0] +
    '</h3><div class="grid">' +
    gear
      .map((g) => item(g, "mirrorPick(" + g.i + ")", g.keep ? "鎖定" : "更換"))
      .join("") +
    "</div>" +
    "<h3>出戰 · " +
    mirrorNames[r.mirrorSide] +
    " " +
    jobs[r.job][0] +
    '</h3><div class="grid">' +
    p.gear
      .map((g) => item(g, "inspectGear(" + (g.i - 6) + ")", "檢視"))
      .join("") +
    "</div>";
  modal(
    "mirrorGear",
    "兩身裝備",
    body,
    btn("元神", "mirrorPanel()") +
      btn("行囊", "panel('bag')") +
      btn("自動配裝 " + n, "mirrorImprove(mirrorPlan())", true, !can || !n),
  );
}
function mirrorPick(i) {
  let q = mirrorItems()[i];
  if (!q) return;
  const can = mirrorAllowed();
  let body =
    '<h3>休息中</h3><div class="grid">' +
    item(q, "", q.keep ? "鎖定" : "已穿戴") +
    '</div><h3>出戰中</h3><div class="grid">' +
    item(
      p.gear[i],
      "mirrorExchange(" + i + ")",
      can ? "兩身互換" : "返村先換",
    ) +
    '</div><h3>行囊</h3><div class="grid">' +
    p.bag
      .map((a, k) =>
        a.i !== i
          ? ""
          : item(
              a,
              "mirrorImprove([[" + i + "," + k + "]])",
              (a.keep ? "鎖 · " : "") + (can ? "換上" : "返村先換"),
            ),
      )
      .join("") +
    "</div>";
  modal(
    "mirrorPick",
    "更換" + slots[i],
    body,
    btn("返回", "mirrorWardrobe()") +
      btn(q.keep ? "解鎖" : "鎖定", "mirrorToggle(" + i + ")"),
  );
}
