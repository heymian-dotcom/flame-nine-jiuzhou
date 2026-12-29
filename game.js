"use strict";
const $ = (id) => document.getElementById(id),
  num = (n) =>
    Math.abs(n) >= 1e12
      ? (n / 1e12).toFixed(2) + "萬億"
      : n <= -1e7
        ? "−" + num(-n)
        : n >= 1e8
          ? (n / 1e8).toFixed(2) + "億"
          : n >= 1e7
            ? (n / 1e4).toFixed(1) + "萬"
            : Math.round(n).toLocaleString("en-US"),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  clamp = (v, x, y) => Math.max(x, Math.min(y, v)),
  key = veteranMode ? "flame9-v1-veteran" : "flame9-v1",
  modes = ["練兵場", "皇城運鏢", "魔將討伐"],
  perks = ["攻城奪關 · 大量經驗", "守護鏢車 · 海量銅錢", "斬殺魔將 · 必掉橙裝"],
  cities = [
    "虎牢關",
    "落雁坡",
    "斷雲城",
    "蒼龍渡",
    "風陵關",
    "天狼寨",
    "雁門關",
    "赤壁營",
    "九州皇城",
  ],
  bosses = ["鐵面鬼將", "玄冰戰王", "覆海魔君", "雷獄天尊", "九幽霸主"],
  slots = ["戰刃", "戰甲", "頭盔", "戰靴", "玉佩", "指環"],
  grades = [
    "青銅",
    "玄鐵",
    "紫霄",
    "龍魂",
    "神武",
    "天命",
    "聖曜",
    "瀚海",
    "玄荒",
    "幽冥",
    "星穹",
    "虛天",
    "六州",
    "天外",
    "百川",
    "離火",
    "霄漢",
    "歸墟",
    "碧翎",
    "赤瞳",
    "曜冰",
    "天機",
    "玄鑰",
    "神繪",
  ],
  colors = [
    "#a6df9c",
    "#7bbfff",
    "#da93ff",
    "#ff9b36",
    "#ff6050",
    "#64ffe4",
    "#ff95e8",
    "#51edff",
    "#ffa569",
    "#cc91ff",
    "#fff4a3",
    "#fdf6ff",
    "#ffb466",
    "#e0c2ff",
    "#65ffe2",
    "#ff9279",
    "#9bd7ff",
    "#f5c3ff",
    "#8cf7bf",
    "#ffd78a",
    "#a2dfff",
    "#ffaf72",
    "#82fff6",
    "#ff9e97",
  ],
  factors = [
    1, 1.5, 2.2, 3.6, 5.5, 8.4, 12.8, 16.8, 22.0, 29.0, 38.0, 50.0, 66, 87, 88,
    89, 116, 154, 195, 249, 318, 397, 518, 662,
  ],
  stats = ["攻擊", "氣血", "防禦", "移速", "氣血", "攻擊"];
const ranks = ["普通", "精銳", "煉獄"],
  mult = [1, 1.65, 2.8],
  bonus = [1, 1.6, 2.5];
const fresh = (withRealm=true) => ({
  r: withRealm ? readRealm() : undefined,
  name: "凌雲",
  lv: 1,
  xp: 0,
  cash: 12800,
  gold: 188,
  kills: 0,
  wins: [0, 0, 0],
  quest: 0,
  gear: slots.map((_, i) => ({ i, g: 0, l: 1 })),
  bag: [],
  forge: [0, 0, 0, 0, 0, 0],
  auto: true,
  sound: true,
  speed: 1,
  claims: [],
  rank: 0,
  stage: 1,
});
// The initial realm is assembled later by journey.js after its tables exist.
let p = fresh(false),
  mode = 0,
  menu = "",
  timer,
  audioCtx,
  game = null;
if (veteranMode) Object.assign(p, veteranSeed());
// Store the expedition checkpoint and the actual field settings together.
function saveData() {
  const l =
    W.lab?.last ||
    W.out?.last ||
    W.watch?.last ||
    W.flight?.last ||
    W.hall?.last ||
    W.citadel?.last ||
    W.cup?.last ||
    W.voyage?.last ||
    W.pvp?.last;
  if (!l) return p;
  const r = {
    ...p.r,
    zone: l.zone,
    x: l.x,
    y: l.y,
    afk: l.afk,
    hpRatio: l.hpRatio ?? l.hp ?? p.r.hpRatio,
  };
  return { ...p, r };
}
function save() {
  return saves80.write();
}
function icon(i) {
  return (
    '<i class="icon" style="background-position:' +
    ((i % 4) * 100) / 3 +
    "% " +
    (Math.floor(i / 4) * 100) / 3 +
    '%"></i>'
  );
}
// Restored from the active character when the save has been validated.
let quietSession=false;
function tone(f = 410, end = 220, t = 0.1, v = 0.04, type = "sine") {
  if (quietSession || !p.sound) return;
  try {
    audioCtx ??= new AudioContext();
    let c = audioCtx,
      o = c.createOscillator(),
      a = c.createGain(),
      s = c.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    o.frequency.exponentialRampToValueAtTime(end, s + t);
    a.gain.setValueAtTime(v, s);
    a.gain.exponentialRampToValueAtTime(0.0001, s + t);
    o.connect(a).connect(c.destination);
    o.start();
    o.stop(s + t);
  } catch {}
}
document.addEventListener("click", (e) => {
  if (e.target.closest("button")) tone(760, 360, 0.07, 0.044);
});
function toast(s) {
  $("toast").textContent = s;
  $("toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => $("toast").classList.remove("show"), 2100);
}
function toggleSound() {
  p.sound = !p.sound;
  save();
  render();
  if (menu === "settings") panel(menu);
}
function need() {
  return 280 + 95 * p.lv;
}
function val(a) {
  return Math.round(
    (15 + a.l * 4) *
      factors[a.g] *
      cityTemper(a) *
      smithAmp(a.i) *
      (1 + 0.12 * p.forge[a.i]) *
      (1 + 0.05 * (p.r?.stars?.[a.i] || 0)) *
      (1 + 0.03 * (p.r?.sealsBound?.[a.i] || 0)),
  );
}
const affix = ["暴擊", "吸血", "急速", "猛攻"],
  rates = [4, 1, 4, 5];
function effectValue(a) {
  return a.mod == null
    ? 0
    : rates[a.mod] * (a.g >= 6 ? 2.5 : a.g === 5 ? 2 : a.g === 4 ? 1.5 : 1);
}
function affixName(a) {
  return a.mod == null ? "" : affix[a.mod] + " +" + effectValue(a) + "%";
}
function attrs(gear = p.gear) {
  const mods = [0, 0, 0, 0];
  for (let a of gear) if (a.mod != null) mods[a.mod] += effectValue(a);
  if (p.r?.origin === 5) mods[1] += 2;
  if (p.r?.wing === 1) mods[0] += 10;
  if (p.r?.wing === 2) mods[2] += 10;
  if (p.r?.wing === 3) mods[3] += 12;
  if (p.r?.wing === 4) mods[1] += 2;
  inscriptionStats(mods);
  const synergy = relicStats(gear, mods);
  const v = gear.map(val),
    s = v.reduce((a, b) => a + b, 0),
    set = gear.filter((a) => a.g >= 3).length,
    boost =
      empireAmp() *
      courtAmp() *
      mirrorAmplify(p.r) *
      charmAmp() *
      nationalAmp() *
      synergy.mult *
      estateBonus() *
      wingMod() *
      (1 + 0.02 * (p.r?.bless || 0)) *
      (set >= 6 ? 1.35 : set >= 3 ? 1.15 : 1) *
      (1 +
        Math.min(4, p.r?.rebirth || 0) * 0.15 +
        (p.r?.guild || 0) * 0.02 +
        (p.r?.jewels || []).reduce((s, v) => s + v, 0) * 0.012);
  return {
    mods,
    sets: synergy.sets,
    links: synergy.links,
    power: Math.round(
      (700 + p.lv * 160 + s * 4) *
        boost *
        (1 +
          gear.reduce(
            (z, a) =>
              z +
              (a.mod == null
                ? 0
                : a.g >= 6
                  ? 0.065
                  : a.g === 5
                    ? 0.05
                    : a.g === 4
                      ? 0.03
                      : 0.02),
            0,
          )),
    ),
    hp: Math.round(
      (1750 + 185 * p.lv + (v[1] + v[4]) * 6) *
        boost *
        (p.r?.wing === 5 ? 1.18 : 1) *
        (1 + (p.r?.repute?.[0] || 0) * 0.01),
    ),
    atk: Math.round(
      (100 + p.lv * 13 + (v[0] + v[5]) * 0.65) *
        boost *
        (1 + mods[3] / 100) *
        (1 + (p.r?.repute?.[1] || 0) * 0.01),
    ),
    def: Math.round(p.lv * 2 + v[2] * 0.5),
    speed: Math.min(430, 242 + v[3] * 0.62),
    set,
  };
}
function target(m = mode) {
  if(series?.kind==='army'&&series.id===m)return Math.max(1,playedArmy80(m));
  return m === 0 ? p.stage : p.wins[m] + 1;
}
function place(m = mode) {
  let n = target(m);
  return m === 0
    ? "第 " + n + " 關 · " + cities[(n - 1) % 9]
    : m === 1
      ? "第 " + n + " 趟 · " + ["長安古道", "金陵驛道", "洛陽官道"][(n - 1) % 3]
      : "第 " + n + " 層 · " + bosses[(n - 1) % 5];
}
function mission() {
  let j = p.quest,
    k = Math.floor(j / 4) + 1,
    i = j % 4;
  return [
    ["攻下 " + cities[(k - 1) % 9], p.wins[0], k],
    ["護送皇鏢抵達", p.wins[1], k],
    ["擊敗 " + bosses[(k - 1) % 5], p.wins[2], k],
    ["累計殺敵", p.kills, 100 * k],
  ][i];
}
function gain(a) {
  const gear = p.gear.slice();
  gear[a.i] = a;
  return attrs(gear).power - attrs().power;
}
function better(a) {
  return gain(a) > 0;
}
function optimal() {
  if (p.gear.some((x) => x.g >= 7) || p.bag.some((x) => x.g >= 7))
    return bestRelics();
  // For each slot retain the best ordinary and best set piece. Compare all set combinations.
  const bySlot = slots.map(() => [null, null]);
  for (let a of [...p.gear, ...p.bag]) {
    if (p.gear[a.i] !== a && (a.keep || p.gear[a.i].keep)) continue;
    const column = Number(a.g >= 3),
      slot = bySlot[a.i],
      prev = slot[column];
    if (!prev || gain(a) > gain(prev)) slot[column] = a;
  }
  let best = p.gear,
    power = attrs().power;
  for (let mask = 0; mask < 64; mask++) {
    const candidate = bySlot.map((s, i) => s[(mask >> i) & 1]);
    if (!candidate.every(Boolean)) continue;
    let score = attrs(candidate).power;
    if (score > power) {
      best = candidate;
      power = score;
    }
  }
  return best;
}
function wearBest() {
  if(lockedGear80(false))return;
  const gear = optimal();
  p.bag = [...p.bag, ...p.gear].filter((a) => !gear.includes(a));
  p.gear = gear;
}
function obsolete(a) {
  if (a.keep) return false;
  return [...p.gear, ...p.bag].some(
    (b) =>
      a !== b &&
      a.i === b.i &&
      a.g <= b.g &&
      (a.g < 7 || a.g === b.g) &&
      val(a) <= val(b) &&
      (a.mod === b.mod || a.mod == null || a.g < b.g) &&
      (p.gear.includes(b) ||
        val(b) > val(a) ||
        p.bag.indexOf(b) < p.bag.indexOf(a)),
  );
}

function render() {
  const [title, now, goal] = mission(),
    ready = now >= goal;
  $("profile").innerHTML =
    portraitTag() +
    p.lv +
    '</small></div><div><div class="name"><em>' +
    states[p.r.origin].name +
    "</em>" +
    p.name +
    '</div><div class="xp"><i style="width:' +
    (100 * p.xp) / need() +
    '%"></i></div><div class="power">戰力<b>' +
    num(attrs().power) +
    "</b></div></div>";
  $("wealth").innerHTML =
    '<div class="money" title="元寶">' +
    icon(6) +
    num(p.gold) +
    '</div><div class="money" title="銅錢">' +
    icon(7) +
    num(p.cash) +
    "</div>";
  $("sound").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3Z"/><path d="' +
    (p.sound ? "M15 8q4 4 0 8M18 5q7 7 0 14" : "M16 9l6 6m0-6-6 6") +
    '"/></svg>';
  $("quest").innerHTML =
    "<b>◆ 練兵場戰令</b><br>" +
    title +
    "<span>" +
    (ready ? "領取獎勵" : Math.min(now, goal) + " / " + goal) +
    "</span><small>獎勵　" +
    icon(6) +
    " 50　" +
    icon(7) +
    ' 3,000</small><i class="arrow">›</i>';
  $("nav").innerHTML = ["裝備", "鍛造", "功勳", "兵書"]
    .map(
      (x, i) =>
        '<button class="' +
        ([
          optimal() !== p.gear,
          false,
          awards().some((a, j) => a[1] >= a[2] && !p.claims.includes(j)),
          false,
        ][i]
          ? "dot"
          : "") +
        '" onclick="panel(\'' +
        ["bag", "forge", "quests", "help"][i] +
        "')\">" +
        icon(i + 8) +
        "<span>" +
        x +
        "</span></button>",
    )
    .join("");
  $("modes").innerHTML = modes
    .map(
      (x, i) =>
        '<button style="--x:' +
        i * 50 +
        '%" class="mode ' +
        (mode === i ? "active" : "") +
        '" onclick="selectMode(' +
        i +
        ')"><strong>' +
        x +
        "</strong><small>" +
        perks[i] +
        "</small>" +
        (mode === i ? "<i>✓</i>" : "") +
        "</button>",
    )
    .join("");
  $("contract").hidden = mode !== 1;
  $("contract").textContent =
    ["官銀鏢", "珠寶鏢", "御賜龍鏢"][p.r?.convoy || 0] +
    (p.r?.freight ? " · " + goods[p.r.freight - 1] : " · 揀鏢 ﹀");
  $("place").textContent = place() + "  ﹀";
  $("place").title = "戰況及難度";
  $("go").textContent = p.rank ? ranks[p.rank] + "出征" : "出 征";
}
function selectMode(i) {
  mode = i;
  if (!i) p.stage = p.wins[0] + 1;
  render();
}
function closePanel() {
  menu = "";
  $("overlay").hidden = true;
  if (game) game.paused = false;
  mixScore();
}
let panelInputAt = 0;
const panelPress = new Map();
let panelRelease;
function modal(type, title, body, actions = "", closable = true) {
  clearHands();
  if(typeof W!=="undefined" && W && W.clear && bossFalling()){
    afterFall(()=>modal(type,title,body,actions,closable));
    return;
  }
  panelPress.clear();
  panelRelease = null;
  panelInputAt = performance.now() + 450;
  $("content").dataset.reward =
    /^(end|pause|pass|failed|loot|outCamp|hallRoom|labRest|wildGear|lootRecord)$|(?:Win|Won|Result|End|Report|Prize|Reward|Loot)$/.test(type) ||
    /戰利品|戰果|結算|得勝|收穫/.test(title) ? "yes" : "no";
  const keepScroll =
    menu === type ? document.querySelector(".scroll")?.scrollTop || 0 : 0;
  menu = type;
  $("content").dataset.type = type;
  $("content").dataset.closable = closable ? "yes" : "no";
  $("overlay").hidden = false;
  $("content").innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    (closable
      ? '<button aria-label="關閉" class="close" onclick="closePanel()">×</button>'
      : "") +
    '<div class="scroll">' +
    body +
    '</div><div class="actions">' +
    actions +
    "</div>";
  if (keepScroll) document.querySelector(".scroll").scrollTop = keepScroll;
}
function btn(t, fn, main = false, off = false) {
  return (
    '<button class="' +
    (main ? "primary" : "secondary") +
    '" onclick="' +
    fn +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    t +
    "</button>"
  );
}
function item(a, cmd = "", label = "") {
  let i = a.i,
    c = colors[a.g];
  return (
    '<button class="item'+(a.g>=3?" illustrious":"")+'" style="--c:' +
    c +
    '" ' +
    (cmd ? 'onclick="' + cmd + '"' : "disabled") +
    ">" +
    gearIcon(a) +
    "<div><strong>" +
    gearTitle(a) +
    "</strong><small>Lv." +
    a.l +
    " · " +
    stats[i] +
    " " +
    num(val(a)) +
    "</small>" +
    (a.mod == null ? "" : "<small class=affix>" + affixName(a) + "</small>") +
    (label ? "<span>" + label + "</span>" : "") +
    "</div></button>"
  );
}
function awards() {
  return [
    ["初戰告捷", p.wins[0], 1],
    ["百人斬", p.kills, 100],
    ["鏢行天下", p.wins[1], 3],
    ["誅魔先鋒", p.wins[2], 5],
    ["橙裝加身", attrs().set, 6],
    ["一統九州", p.wins[0], 9],
    ["千軍破", p.kills, 1000],
    ["萬夫莫敵", p.lv, 50],
    ["天下無雙", p.wins[0], 36],
  ];
}
function row(t, r) {
  return '<div class="row"><div>' + t + "</div>" + r + "</div>";
}
function cost(i) {
  return (p.forge[i] + 1) * 750;
}
function panel(type) {
  const a = type === "hero" && p.r ? worldStats(true) : attrs(),
    money = icon(7) + num(p.cash) + "　" + icon(6) + num(p.gold),
    power = "戰力 " + num(a.power);
  if (type === "map") {
    const here = p.wins[0] % 9;
    modal(
      type,
      "練兵場 · 過關紀錄",
      "<center>第 " +
        (1 + Math.floor(p.wins[0] / 9)) +
        " 輪 · 已通關 " +
        here +
        ' / 9 城</center><div class="route">' +
        cities
          .map(
            (c, i) =>
              '<div class="' +
              (i === here ? "here" : i < here ? "taken" : "") +
              '">' +
              c +
              "<small>" +
              (i === here ? "交戰中" : i < here ? "已通關" : "未通關") +
              "</small></div>",
          )
          .join("") +
        "</div><h3>" +
        modes[mode] +
        " · " +
        place() +
        '</h3><div class="rank">' +
        ranks
          .map((r, i) => btn(r, "p.rank=" + i + ";refresh()", p.rank === i))
          .join("") +
        "</div><p>全模式敵軍攻血 ×" +
        mult[p.rank] +
        "　經驗與錢幣 ×" +
        bonus[p.rank] +
        "<br>勝利赤裝機率 " +
        [12, 38, 75][p.rank] +
        "% · 每過九關練兵必得赤裝</p>",
      btn("返回練兵場", "closePanel()") + btn("出征", "start()", true),
    );
  }
  if (type === "hero")
    modal(
      type,
      "主將 · " + p.name,
      "<center>" +
        country() +
        "　Lv." +
        p.lv +
        "　" +
        power +
        "<p>經驗 " +
        p.xp +
        " / " +
        need() +
        "</p></center>" +
        row("攻擊 " + num(a.atk), "氣血 " + num(a.hp)) +
        row("防禦 " + a.def, "移速 " + Math.round(a.speed)) +
        row(
          "暴擊 " +
            (a.crit == null ? 20 + a.mods[0] : Math.round(a.crit * 100)) +
            "%",
          "吸血 " + a.mods[1] + "%",
        ) +
        row("急速 " + a.mods[2] + "%", "猛攻 " + a.mods[3] + "%") +
        row("殺敵 " + num(p.kills), "練兵通關 " + p.wins[0]) +
        row("護鏢 " + p.wins[1], "討伐 " + p.wins[2]) +
        '<p>主將名號　<input id="name" maxlength="6" value="' +
        p.name +
        '"></p>',
      btn("更改名號", "rename()", true),
    );
  if (type === "bag") bagScreen(type, a, power);
  if (type === "forge")
    modal(
      type,
      "鍛造坊",
      '<div class="note">' +
        money +
        '</div><p>點選裝備強化，每級增加基礎屬性 12%，換裝保留。最高 30 級。</p><div class="grid">' +
        p.gear
          .map((g, i) =>
            item(
              g,
              "forge(" + i + ")",
              "+" +
                p.forge[i] +
                "　" +
                (p.forge[i] >= 30 ? "已滿級" : num(cost(i)) + " 錢"),
            ),
          )
          .join("") +
        "</div>" +
        forgeRow() +
        smithLink() +
        (p.lv >= 180
          ? row(
              "異獸戰利品",
              btn("巡獵", "huntDesk()") + btn("披風", "huntAlbum()"),
            )
          : "") +
        (labOpen(0)
          ? row(
              "地宮掉落",
              btn("十二地宮", "labPanel()") + btn("燈紋", "labCollection()"),
            )
          : "") +
        (outEarns()
          ? row(
              "開疆套裝",
              btn("萬里開疆", "outCampPage()") +
                btn("開疆圖譜", "outGallery()"),
            )
          : "") +
        (p.lv >= 360
          ? row(
              "神兵套裝 · 刻印共鳴",
              btn("神兵譜", "relicPanel()") + btn("名器坊", "regaliaPanel()"),
            )
          : "") +
        "<p>以 100 元寶鑄造一件當前等級嘅橙裝，有機會升為赤裝。</p>",
      btn("武庫", "panel('bag')") +
        (p.lv >= 220 ? btn("六界神鑄", "sigilPanel()") : "") +
        btn("鑄造神裝", "craft()", true, p.gold < 100),
    );
  if (type === "quests") {
    const [t, n, g] = mission();
    modal(
      type,
      "軍令與功勳",
      "<h3>練兵場戰令 · 50 元寶與 3,000 銅錢</h3>" +
        row(
          t + "　" + Math.min(n, g) + " / " + g,
          n >= g
            ? btn("領取", "claim(-1)", true)
            : btn("前往", "track()", true),
        ) +
        "<h3>功勳 · 每項 100 元寶</h3>" +
        awards()
          .map(([s, v, w], i) =>
            row(
              s + "　" + Math.min(v, w) + " / " + w,
              btn(
                p.claims.includes(i) ? "已領取" : "領取",
                "claim(" + i + ")",
                true,
                v < w || p.claims.includes(i),
              ),
            ),
          )
          .join(""),
    );
  }
  if (type === "help")
    modal(
      type,
      "行軍兵書",
      "<h3>練兵場</h3>你率領紅軍迎戰藍軍。擊破兩輪敵軍，再斬守將。連過九關即統一九州，下一輪敵軍會更強。每次勝利必得橙裝或以上。單場斬敵滿 100 額外掉一件橙裝。點出征上方關卡名切換難度，精銳及煉獄有更多赤裝。<h3>王城會戰</h3>先奪三旗，再護送衝車、打倒箭樓同攻破城門，最後斬將。按 Q 投石、E 軍醫、R 擂鼓。每一段各自存檔同派虎符，可以返營練兵。<h3>擂鼓助威</h3>斬敵或持續戰鬥可儲滿士氣。點擂鼓或按 R，全軍狂攻六秒，重置攻擊技能並召喚援軍。自動戰鬥亦可手動擂鼓。<h3>皇城運鏢</h3>沿途有三輪伏兵。清除賊兵令鏢車繼續前進，護送到右方取得大量銅錢。回春亦能修復鏢車。抵達時保留八成耐久可多得 3,000 銅錢。<h3>魔將討伐</h3>避開紅圈重擊，優先斬將。每次勝利至少兩件橙裝或以上。<h3>操控</h3>預設自動尋敵及施招。點地面或用 WASD、方向鍵接管走位，點敵人追擊。手動時近身仍會普攻。按 1 至 4 使用目前職業嘅四招技能。空白鍵切換自動，Esc 暫停。<h3>養成</h3>戰鬥結算後經驗自動升級。打輸仍有殺敵獎勵。武庫一鍵換裝後可回收舊裝。橙裝同赤裝附帶隨機屬性。暴擊提高打出 1.85 倍傷害嘅機率，吸血按實際傷害回血，急速縮短技能冷卻，猛攻增加攻擊。回收會保留唔同屬性嘅同級裝備。行囊超過 90 件，較弱裝備會自動換成銅錢。點左上頭像可改名。",
      btn("明白", "closePanel()", true),
    );
  if (type === "settings")
    modal(
      type,
      "遊戲設定",
      row("搖桿、瞄準同震動", btn("雙手操控", "controlsPanel()")) +
      row("本次遊戲靜音", btn(quietSession ? "解除靜音" : "全部靜音", "toggleQuiet()")) +
      row(
        "背景音樂",
        btn(["已關閉", "細聲", "中聲", "大聲"][p.r?.music || 0], "setMusic()"),
      ) +
        row("傷害字、特效同換裝", btn("遊玩設定", "showCombatOptions()")) +
        row("戰鬥音效", btn(p.sound ? "已開啟" : "已關閉", "toggleSound()")) +
        row(
          "練兵場預設自動戰鬥",
          btn(
            p.auto ? "已開啟" : "已關閉",
            "p.auto=!p.auto;save();panel('settings')",
          ),
        ) +
        row(
          "練兵場預設戰鬥速度",
          btn(p.speed + " 倍", "p.speed=p.speed%3+1;save();panel('settings')"),
        ) +
        seasonInfo() +
        journeySwitch() +
        saveStatus() +
        (window.offlineArt
          ? ""
          : '<center><a href="guide.html" target="_blank" rel="noopener">圖文攻略</a></center>') +
        '<input type="file" id="load" accept=".json" hidden onchange="restore(this)">',
      btn("本機備份", "vaultPanel()") +
        btn("匯入存檔", "$('load').click()") +
        btn("匯出存檔", "download()", true),
    );
}
function rename() {
  let n = $("name").value.trim();
  if (!/^[\p{L}\d]{1,6}$/u.test(n))
    return toast("請輸入一至六個中文字、字母或數字");
  p.name = n;
  refresh();
}
function refresh() {
  save();
  render();
  if (menu) panel(menu);
}
function track() {
  camp();
  selectMode([0, 1, 2, 0][p.quest % 4]);
  closePanel();
}
function claim(i) {
  if (i < 0) {
    let [, v, g] = mission();
    if (v < g) return;
    p.cash += 3000;
    p.gold += 50;
    p.quest++;
  } else {
    let [, v, g] = awards()[i];
    if (v < g || p.claims.includes(i)) return;
    p.claims.push(i);
    p.gold += 100;
  }
  refresh();
  toast("獎勵已入袋");
}
function swap(i) {
  if(lockedGear80())return;
  let a = p.bag[i];
  p.bag[i] = p.gear[a.i];
  p.gear[a.i] = a;
}
function equip(i) {
  swap(i);
  refresh();
}
function best() {
  let old = attrs().power;
  wearBest();
  refresh();
  toast("戰力提升 +" + num(attrs().power - old));
}
function recycle() {
  let sum = 0;
  p.bag = p.bag.filter((a) => {
    if (!obsolete(a)) return true;
    sum += 200 * (a.g + 1);
    return false;
  });
  p.cash += sum;
  refresh();
  toast("回收獲得 " + num(sum) + " 銅錢");
}
function batchPlan() {
  const levels = p.forge.slice();
  let total = 0,
    steps = 0;
  while (steps < 30) {
    const min = Math.min(...levels),
      index = levels.indexOf(min);
    if (min >= 30 || (min + 1) * 750 + total > p.cash) break;
    total += (min + 1) * 750;
    levels[index]++;
    steps++;
  }
  return { levels, total, steps };
}
function forgeRow() {
  const { steps, total } = batchPlan();
  return steps
    ? row(
        "由最低強化開始　" + num(total) + " 錢",
        btn("一鍵強化 " + steps + " 級", "batchForge()"),
      )
    : "";
}
async function batchForge() {
  if(lockedGear80())return;
  const { steps, total, levels } = batchPlan();
  if (!steps || !await ask80("使用 " + num(total) + " 銅錢強化 " + steps + " 次？"))
    return;
  p.cash -= total;
  p.forge = levels;
  refresh();
  toast("強化完成 · 合共提升 " + steps + " 級");
}
function forge(i) {
  if(lockedGear80())return;
  if (p.forge[i] >= 30) return toast("已滿級");
  if (p.cash < cost(i)) return toast("銅錢不足，運鏢可獲得大量銅錢");
  p.cash -= cost(i);
  p.forge[i]++;
  refresh();
  toast(slots[i] + " 強化成功 +" + p.forge[i]);
}
function drop(g) {
  return {
    g,
    i: Math.floor(Math.random() * 6),
    l: p.lv,
    mod: g >= 3 ? Math.floor(Math.random() * 4) : null,
  };
}
function addLoot(a, origin = 0) {
  seenLoot(a, origin);
  if (series && a.g >= 3)
    series.gear[a.g - 3] = (series.gear[a.g - 3] || 0) + 1;
  p.bag.unshift(a);
  while (p.bag.length > 90) {
    let i = p.bag.findLastIndex(
      (x) => (origin !== 389 || x !== a) && obsolete(x),
    );
    if (i < 0)
      i = p.bag.findLastIndex(
        (x) => (origin !== 389 || x !== a) && !x.keep && !better(x),
      );
    if (i < 0) i = p.bag.findLastIndex((x) => !x.keep);
    const removed = p.bag.splice(i, 1)[0];
    if (!depotSpare(removed)) p.cash += (removed.g + 1) * 200;
  }
  lootIn80(a);
}
function craft() {
  if (p.gold < 100) return;
  p.gold -= 100;
  let a = drop(Math.random() < 0.15 ? 4 : 3);
  addLoot(a);
  refresh();
  toast("獲得 " + grades[a.g] + slots[a.i]);
}
function download() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(saveData())], { type: "application/json" }),
  );
  a.download = "烽火九州-Lv" + p.lv + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function loadCharacter(q, label) {
  q = saves80.unpack(q);
  const nat = (v) => Number.isSafeInteger(v) && v >= 0,
    valid = (a) =>
      (a.keep == null || typeof a.keep === "boolean") &&
      nat(a.i) &&
      a.i < 6 &&
      nat(a.g) &&
      a.g < grades.length &&
      (a.mod == null || (nat(a.mod) && a.mod < 4)) &&
      nat(a.l) &&
      a.l > 0;
  if (
    (q.rank !== undefined && ![0, 1, 2].includes(q.rank)) ||
    !["lv", "xp", "cash", "gold", "kills", "quest", "stage"].every((k) =>
      nat(q[k]),
    ) ||
    !q.lv ||
    !q.stage ||
    typeof q.name !== "string" ||
    !/^[\p{L}\d]{1,6}$/u.test(q.name) ||
    ![1, 2, 3].includes(q.speed) ||
    typeof q.auto !== "boolean" ||
    typeof q.sound !== "boolean" ||
    q.wins.length !== 3 ||
    !q.wins.every(nat) ||
    !q.claims.every(nat) ||
    q.gear.length !== 6 ||
    !q.gear.every((a, i) => valid(a) && a.i === i) ||
    q.bag.length > 90 ||
    !q.bag.every(valid) ||
    !depotShape(q.r) ||
    (q.r?.mirrorOpen && !mirrorShape(q.r?.mirrorReserve)) ||
    q.gear.concat(q.bag).filter((a) => a.keep).length +
      mirrorLocks(q.r) +
      (q.r?.depot?.filter((a) => a.keep).length || 0) >
      24 ||
    q.forge.length !== 6 ||
    !q.forge.every((v) => nat(v) && v <= 30) ||
    q.xp >= 280 + 95 * q.lv ||
    q.stage !== q.wins[0] + 1
  )
    throw Error();
  const from = q.lv;
  q = recastCharacter(q);
  if (
    await ask80(
      (from === q.lv
        ? ""
        : "舊制 Lv." +
          num(from) +
          " 轉為 Lv." +
          num(q.lv) +
          "，裝備等級同天賦會一齊換算，通關紀錄保留。\n") +
        "以 " +
        q.name +
        " Lv." +
        q.lv +
        " 嘅存檔取代目前進度？",
    )
  ) {
    const loaded = { ...fresh(), ...q, r: readRealm(q.r,q.wins,q.lv) };
    if (!writeSnapshot(label)) return toast("未能備份目前角色，已取消載入。請先匯出存檔。");
    p = settle80(loaded);
    quietSession=p.r.quiet80;paintQuiet();mixScore();
    scheduleSnapshot();
    W.lastTraining = null;
    W.training = null;
    restartWorld();
    refresh();
    if (p.r.aidStart) aidAwayPanel();
    toast("存檔已載入");
  }
}
async function restore(input) {
  try {
    await loadCharacter(JSON.parse(await input.files[0].text()), "匯入前");
  } catch {
    toast("無效存檔");
  }
  input.value = "";
}
// A release from the underlying fight must never activate a fresh panel.
// Test the physical endpoint too: touch captures can retarget pointerup.
function panelInput(e) {
  // Native dialogs live in the browser's top layer above the game overlay.
  if (e.target.closest?.("dialog[open]")) return;
  if (!menu || $("overlay").hidden) return;
  const overlay = $("overlay");
  const block = () => {
    if (e.cancelable) e.preventDefault();
    e.stopImmediatePropagation();
  };
  if (performance.now() < panelInputAt) return block();
  if (e.type === "pointerdown") {
    if (!overlay.contains(e.target)) return block();
    panelRelease = null;
    panelPress.set(e.pointerId, e.target);
  } else if (e.type === "pointercancel") {
    panelPress.delete(e.pointerId);
  } else if (e.type === "pointerup") {
    const start = panelPress.get(e.pointerId);
    panelPress.delete(e.pointerId);
    if (!start) return block();
    panelRelease = {x: e.clientX, y: e.clientY, id: e.pointerId};
    if (start === overlay && e.target === overlay && e.button === 0 &&
        document.elementFromPoint(e.clientX, e.clientY) === overlay &&
        $("content").dataset.reward !== "yes" &&
        $("content").dataset.closable !== "no") {
      panelRelease.backdrop = true;
    }
  } else if (e.type === "click" && e.detail) {
    const q = panelRelease;
    panelRelease = null;
    if (!q || (e.pointerType !== "mouse" && e.pointerId > 0 && q.id !== e.pointerId) ||
        Math.hypot(q.x - e.clientX,q.y - e.clientY) > 24 ||
        (e.target === overlay && !q.backdrop)) return block();
  }
}
// WebKit only dispatches a touch click to an interactive target. Keep the
// overlay in place until then so the tap cannot hit the HUD underneath.
$("overlay").onclick = e => {
  if (e.detail && e.target === $("overlay")) closePanel();
};
for (const name of ["pointerdown", "pointerup", "pointercancel", "click", "keydown"])
  document.addEventListener(name, panelInput, true);
$("sparks").innerHTML = Array.from(
  { length: 48 },
  () =>
    '<i style="left:' +
    Math.random() * 100 +
    "%;top:" +
    (Math.random() * 75 + 28) +
    "%;animation-delay:-" +
    Math.random() * 7 +
    's"></i>',
).join("");
