"use strict";
// The same real buttons keep their own pointer capture, cooldowns and listeners.
// Slots only assign geometry. No cloned combat buttons or forwarded taps.
function ask80(text) {
  const box = $("ask80");
  if (box.open) return Promise.resolve(false);
  const owner = p,
    prior = menu;
  clearHands();
  keys.clear();
  $("askText80").textContent = text;
  box.returnValue = "no";
  return new Promise((resolve) => {
    box.addEventListener(
      "close",
      () => {
        W.last = performance.now();
        resolve(
          box.returnValue === "yes" &&
            owner === p &&
            prior === menu &&
            !saves80.blocked,
        );
      },
      { once: true },
    );
    box.showModal();
  });
}
window.addEventListener(
  "keydown",
  (e) => {
    if ($("ask80").open) e.stopImmediatePropagation();
  },
  true,
);
const hudPages80 = [
  ["冒險", 5, "today80()"],
  ["國戰", 3, "standardHub()"],
  ["角色", 11, "character80()"],
  ["家園", 12, "estatePanel()"],
  ["商城", -7, "mall()"],
];
function pages80() {
  return hudPages80
    .map(([name, i, call]) =>
      btn((i < 0 ? icon(-i) : emblem(i)) + "<span>" + name + "</span>", call),
    )
    .join("");
}
function character80() {
  modal(
    "self80",
    p.name + " · " + jobs[p.r.job][0],
    "<p>戰力 " +
      num(worldStats().power) +
      "　銅錢 " +
      num(p.cash) +
      "　金子 " +
      num(p.gold) +
      "</p>" +
      '<div class="menuGrid80">' +
      btn("裝備 · 行囊", "panel('bag')") +
      btn("鍛造", "panel('forge')") +
      btn("轉職", "worldPanel('jobs')") +
      btn("天賦", "worldPanel('character')") +
      btn("神裝坐騎", "gloryHall()") +
      btn("夥伴", "worldPanel('team')") +
      btn("改名換相", "musterHero()") +
      btn("成長禮", "levelHall()") +
      "</div>",
    btn("行程選單", "paths80()") + btn("完成", "closePanel()", true),
  );
}
function today80() {
  const tasks = [
    freshSoldier()
      ? ["揀職業同國家", "musterHero()"]
      : ["主線 · " + currentStory().title, "closePanel();claimStory()"],
    firstTrail80()
      ? ["翠竹林 · 挑戰首領", "firstHunt80()"]
      : ["獵場 · 去打寶", "seek('boss')"],
    ["第 " + m21Day() + " 城 · " + marchCities[m21Day() - 1][0], "m21Panel()"],
  ];
  modal(
    "today80",
    "今日三件事",
    tasks
      .map(([s, go], i) => row("〇" + (i + 1) + "　" + s, btn("出發", go, !i)))
      .join(""),
    btn("世界地圖", "worldPanel('travel')") +
      btn("全部玩法", "activityIndex()"),
  );
}
function paths80() {
  if (W.watch) return build80();
  if (W.boat) return pauseRace();
  if (W.type === "cup") return W.cup.isle ? shoreGuide(true) : cupGuide(true);
  if (W.flight || W.herd) return;
  const free = aidInTown();
  let links = free
    ? pages80() +
      btn("廿一城", "m21Panel()") +
      btn("打寶託管", "idlePanel80()") +
      btn("軍營", "camp(0)")
    : "";
  const actions = Array.from(
    document.querySelectorAll("#tracking button,#echoSwitch button"),
  )
    .filter((b) => b.hasAttribute("onclick"))
    .map((b) =>
      btn(
        b.textContent.trim().slice(0, 25),
        "closePanel();" + b.getAttribute("onclick"),
        false,
        b.disabled,
      ),
    )
    .join("");
  modal(
    "paths80",
    "九州行程",
    '<div class="menuGrid80">' +
      links +
      btn("任務", "nightGo()") +
      btn("每日", "worldPanel('day')") +
      btn("首領", "worldPanel('boss')") +
      btn("副本", "worldPanel('dungeons')") +
      btn(
        "封魔台" + (p.lv < 18 ? " · Lv.18" : ""),
        "sanctumPanel()",
        false,
        p.lv < 18,
      ) +
      btn("王都行動", "worldPanel('border')") +
      btn("爭霸", "worldPanel('front')") +
      btn("銅錢商號", "worldPanel('shop')") +
      btn("背包", "panel('bag')") +
      btn("更多玩法", "activityIndex()", true) +
      btn("遊戲設定", "panel('settings')") +
      btn("雙手操控", "controlsPanel()") +
      btn("8.0 更新","patchNotes80()")+
      (flagConflicts80()&&!p.r.flagsPaid80?btn("舊領地補償","warDiary()",true):"")+
      btn(quietSession ? "開聲" : "靜音", "toggleQuiet();paths80()") +
      "</div>" +
      (actions
        ? '<h3>當前行程</h3><div class="menuGrid80">' + actions + "</div>"
        : ""),
    btn("返回桃溪村", "travel(0)") + btn("繼續", "closePanel()", true),
  );
}
function pause80() {
  modal(
    "stop80",
    "暫停 · " + W.name,
    "<p>Lv." +
      p.lv +
      "　" +
      jobs[p.r.job][0] +
      "　經驗 " +
      num(p.xp) +
      " / " +
      num(need()) +
      "</p>" +
      W.log
        .slice(-3)
        .map((v) => "<p>" + v.s + "</p>")
        .join(""),
    btn("行程", "paths80()") +
      btn("調整操控", "controlsPanel()") +
      btn("繼續", "closePanel()", true),
  );
}
function firstTrail80() {
  return !p.r.counts.boss && !p.r.idleBoss80[1] && p.lv < 18;
}
function firstHunt80() {
  seek("boss", 1);
  W.firstTrail80 = true;
}
function quest80() {
  if (W.type === "town" && freshSoldier()) return musterHero();
  if ((W.type === "town" || W.type === "wild") && firstTrail80())
    return firstHunt80();
  if (W.lab) return labHelp();
  if (W.type !== "town" && W.type !== "wild") return pocketTasks();
  if (!pocketClaim80()) claimStory();
}
function pocketClaim80() {
  const link = $("tracking")
    .querySelector("button:not(.trackGo) b")
    ?.closest("button");
  if (!link) return false;
  link.click();
  return true;
}
function teaching80() {
  return (
    p.r.lesson80 !== 15 &&
    p.lv < 18 &&
    !p.r.counts.boss &&
    (W.type === "town" || W.type === "wild")
  );
}
function lesson80(bit) {
  if (!teaching80() || p.r.lesson80 & bit) return;
  p.r.lesson80 |= bit;
  if (bit === 8) W.practiceRing80 = null;
  if (p.r.lesson80 === 15) toast("四式學齊！可以挑戰翠竹林首領");
  W.dirty = true;
}
function practiceRing80() {
  if (!teaching80() || (p.r.lesson80 & 7) !== 7) {
    W.practiceRing80 = null;
    return;
  }
  const h = W.hero;
  if (!W.practiceRing80 || distance(W.practiceRing80, h) > 120)
    W.practiceRing80 = { x: h.x, y: h.y };
  const q = W.practiceRing80;
  c.beginPath();
  c.arc(q.x, q.y, 96, 0, 2 * Math.PI);
  c.lineWidth = 4;
  c.strokeStyle = "#ff3028";
  c.fillStyle = "#e1121240";
  c.fill();
  c.stroke();
}
function line80() {
  const train = teaching80(),
    tip = $("lesson80"),
    r = p.r,
    town = W.type === "town";
  if (train && keys.striking && performance.now() - keys.heldAt80 >= 280)
    lesson80(2);
  const next = [1, 2, 4, 8].findIndex((bit) => !(r.lesson80 & bit));
  tip.hidden = !train || next < 0;
  if (!tip.hidden)
    tip.textContent =
      next +
      1 +
      " / 4　" +
      [
        "推圓盤，行幾步",
        "按住普攻，連續出刀",
        r.tapOnly ? "操控設定揀「拖動瞄準」" : "拖住一招，瞄準再放手",
        "企喺紅圈，撳輕功跳出去",
      ][next];
  const short = $("tracking").querySelector("button b")?.textContent || W.name;
  const q =
    town && freshSoldier()
      ? "揀職業同國家"
      : firstTrail80() && (town || W.type === "wild")
        ? W.firstTrail80
          ? "翠竹林 · 按住普攻追擊"
          : "挑戰翠竹林首領"
        : short;
  setWorld("quest80", "◆ " + q.replace(/^◆\s*/, "") + "　›");
  const label = !town && W.type !== "wild" ? "任務" : q;
  $("quest80").setAttribute("aria-label", label);
}
function size80(doc = document) {
  const r = p.r,
    root = doc.documentElement;
  root.dataset.left80 = r.padLeft80 ? "1" : "0";
  root.dataset.eco80 = r.ecoMode ? "1" : "0";
  root.style.setProperty("--pad-x", [0, 9, 18][r.padX80] + "px");
  root.style.setProperty("--pad-y", [0, 20, 40][r.padY80] + "px");
  for (const [key, v] of Object.entries({
    stick: [104, 118, 90],
    hit: [88, 96, 84],
    spell: [58, 64, 56],
  }))
    root.style.setProperty("--" + key + "-size", v[r.padSize] + "px");
  if (doc !== document) {
    const style = getComputedStyle(document.documentElement);
    for (const k of ["--notchL", "--notchR", "--notchT", "--notchB"])
      root.style.setProperty(k, style.getPropertyValue(k));
  }
}
function board80(root) {
  const doc = root.ownerDocument;
  size80(doc);
  const stage =
    root.id === "war"
      ? "camp"
      : root.id === "hud"
        ? "bridge"
        : root.id === "realm"
          ? root.dataset.play80
          : "city";
  const slot = (selector, key) => {
    const e = root.querySelector(selector);
    if (e) e.dataset.k80 = key;
  };
  const maps = {
    world: ["#hotbar .skill", "#leapNow", "#pause80", "#hunt", "#paths80"],
    camp: ["#skills .skill", "#rally", "#orders button", "#auto", "#speed"],
    city: [".m21Pad button", null, ".m21Top button"],
    bridge: [
      ".spell",
      "#aid",
      "header nav button:last-child",
      "#driver",
      "#vantage",
    ],
    cup: ["#cupSpells button", null, "#cupPause", "#cupAuto"],
    boat: ["#strategies button", null, "#rowPause", "#rowAuto"],
    watch: [
      "#fortTactics button",
      "#fortSpeed",
      "#fortPause",
      "#fortAuto",
      "#build80",
    ],
  };
  if (!maps[stage]) return;
  const [skills, dash, pause, auto, more] = maps[stage];
  root.querySelectorAll(skills).forEach((el, i) => (el.dataset.k80 = "s" + i));
  for (const [k, v] of Object.entries({ dash, pause, auto, more }))
    if (v) slot(v, k);
  slot(".handControls .direction", "stick");
  slot(".handControls .strikeKey", "hit");
  if (stage === "world") slot("#aidOpen", "fish");
  if (stage === "cup" || stage === "bridge") {
    const all = root.querySelectorAll(
      stage === "cup" ? "#cupOrders button:not(#cupAuto)" : ".route",
    );
    all.forEach((e, i) => (e.dataset.k80 = "o" + i));
  }
  if (stage === "bridge") {
    slot("#decree", "s3");
    slot("#rally", "call");
  }
  if (stage === "watch") slot("#fortRush", "s2");
  if (stage === "camp") slot("#seriesStop", "call");
  const action = root.querySelector(".strikeKey");
  const label = stage === "boat" ? "落槳" : stage === "watch" ? "建塔" : "普攻";
  action.querySelector("span").textContent = label;
  action.setAttribute(
    "aria-label",
    label === "普攻" ? "普攻，按住連擊" : label,
  );
}
function worldControls80(force) {
  const root = $("realm"),
    k = W.watch
      ? "watch"
      : W.boat
        ? "boat"
        : W.type === "cup"
          ? "cup"
          : W.flight || W.herd
            ? "extra"
            : "world";
  const type = W.type === "town" ? "1" : "0";
  if (root.dataset.town80 !== type) root.dataset.town80 = type;
  if (!force && root.dataset.play80 === k) return;
  if (force) size80();
  root.dataset.play80 = k;
  if (k === "watch" || k === "boat")
    root.style.setProperty("--blur80", "url(" + W.back.src + ")");
  if (!$("pages80").childElementCount) $("pages80").innerHTML = pages80();
  $("fish80").dataset.k80 = "fish";
  board80(root);
}
function build80() {
  const a = W.watch;
  if (!a) return;
  const sel = a.pads[a.pad];
  const buttons = watchTowers
    .map(([label, price], i) =>
      btn(
        label + " · " + price,
        "watchSelect(" + i + ");closePanel()",
        i === a.chosen,
      ),
    )
    .join("");
  modal(
    "build80",
    "佈防 · 軍資 " + a.coins,
    '<p>推搖桿揀位，按建塔落子。亦可以直接撳地面。再撳塔身就可以升級。</p><div class="menuGrid80">' +
      buttons +
      "</div>",
    (sel?.type >= 0
      ? btn("升級 " + watchCost(sel), "watchUpgrade();closePanel()") +
        btn("拆除", "watchSell();closePanel()")
      : "") + btn("返回", "closePanel()", true),
  );
}
function boardMove80(k, prev) {
  if (k !== keys || !k.axis || prev || $("realm").hidden) return;
  const { dx, dy } = k.axis;
  if (W.boat)
    W.boat.dir80 =
      Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : dy > 0 ? 3 : 1;
  else if (W.watch) {
    const a = W.watch;
    a.cursor80 =
      ((a.cursor80 ?? 0) +
        a.pads.length +
        ((Math.abs(dx) > Math.abs(dy) ? dx : dy) > 0 ? 1 : -1)) %
      a.pads.length;
    a.pad = a.cursor80;
    watchSay(a, "塔位 " + (a.cursor80 + 1) + " · " + watchTowers[a.chosen][0]);
  } else lesson80(1);
}
function boardStrike80(k) {
  if (k !== keys || $("realm").hidden) return;
  if (W.boat) paddle(W.boat.dir80 ?? 1);
  if (W.watch) {
    const a = W.watch,
      u = a.pads[a.pad] || a.pads[a.cursor80 || 0];
    if (u.type < 0) {
      watchBuild(a, u, a.chosen);
      a.pad = a.pads.indexOf(u);
    } else build80();
  }
}
