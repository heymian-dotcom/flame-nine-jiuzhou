"use strict";
const nightPaths = [
  ["護鄉", "暖燈", "每盞燈增加 1% 氣血，守關每四盞多一點城防。", "#b9f1ab"],
  ["出陣", "戰燈", "每盞燈增加 1% 攻擊，守關每盞加 1% 傷害。", "#ffb48a"],
  ["查證", "明燈", "每盞燈多 2% 野外經驗，守關每盞多 5 軍資。", "#99ddff"],
];
const nightEnds = [
  [
    "千門萬戶",
    "由今日起，冇人需要獨自守夜。村口掛起第一盞燈，望過對岸，一條新路順住炊煙伸到山裡。禾娘話佢聽晚會休息，已經同阿哥約好咗去行燈會。",
    "借燈人",
  ],
  [
    "十城一更",
    "軍營收到第一封由十國一齊署名嘅信。信上面淨係有一張更表。守住城門嘅兵由今日起可以按時返屋企，再唔使同親人等足七年。你將軍旗摺好，掛上今日當值嗰盞燈。",
    "更鼓將軍",
  ],
  [
    "照見歸途",
    "十二個燈罩拼埋，露出成張信網。有人當年假傳緊急軍情，令城門一閂就閂咗七年。禾娘同阿哥逐封整好，將遲到嘅信送到每個曾經等過嘅人手上。",
    "明鏡使",
  ],
  [
    "長河未央",
    "十二盞燈照住三條路，總有人揀其中一條去行。禾娘同阿哥開咗間新驛站，你上小船嗰日一齊嚟送行。鏢箱今次裝住十二封信，每封都有清楚嘅地址。",
    "十二燈主",
  ],
];
function sagaDefaults() {
  return {
    sagaIndex: 0,
    sagaStep: 0,
    sagaCredit: 0,
    sagaTrail: Array(24).fill(0),
    sagaLegend: Array(24).fill(0),
    sagaPinned: false,
    sagaManual: false,
    sagaRuns: 0,
    sagaEnds: [0, 0, 0, 0],
    sagaLast: 0,
    lantern: 0,
    lanternPower: 0,
    lanternBest: 0,
  };
}
function readSaga(r, old) {
  r.sagaIndex = Math.min(24, r.sagaIndex);
  r.sagaStep = Math.min(3, r.sagaStep);
  r.sagaLast = Math.min(r.sagaLast, 3);
  r.sagaTrail = r.sagaTrail
    .slice(0, 24)
    .map((n, i) => (i > r.sagaIndex ? 0 : Math.min(n, 2)));
  r.sagaLegend = r.sagaLegend.slice(0, 24).map((v) => v & 3);
  r.lanternPower = Math.min(12, r.lanternPower);
  r.lantern = Math.min(3, r.lantern);
  if (!r.sagaTrail[r.sagaIndex]) {
    r.sagaStep = 0;
    r.sagaCredit = 0;
  } else r.sagaCredit = Math.min(r.sagaCredit, nightTask(r)[1]);
  if (r.cycle && !Object.hasOwn(old, "sagaPinned")) r.sagaPinned = true;
}
function nightOn() {
  return (
    p.r.cycle ||
    p.lv >= 180 ||
    p.r.sagaIndex ||
    p.r.sagaRuns ||
    p.r.sagaTrail[0]
  );
}
function nightTask(r = p.r) {
  const h = nightBook[r.sagaIndex];
  if (!h) return;
  const option = h.choices[r.sagaTrail[h.i] - 1];
  if (r.sagaStep === 0) return h.a;
  if (r.sagaStep === 1) return h.b;
  if (r.sagaStep === 2) return option ? option.slice(2, -1) : null;
  return h.d;
}
function taskMap(k, z) {
  if (z == null) return "";
  if (k === "watch") return watchStages[z].name;
  if (k === "dungeon") return dungeonNames[z];
  if (k === "palace") return palaces[z].name;
  if (k === "voyage") return horizons[z].name;
  return zones[z]?.[0] || "";
}
function taskThreshold(k, z) {
  return z == null
    ? 0
    : k === "watch"
      ? 0
      : k === "dungeon"
        ? dungeonLevel[z]
        : k === "palace"
          ? palaces[z].lv
          : k === "voyage"
            ? horizons[z].lv
            : zones[z]?.[1] || 0;
}
function nightTaskName(t, full = true) {
  if (!t) return "";
  const [k, , z] = t,
    title = taskMap(k, z);
  if (!title) return objectives[k];
  if (!full)
    return k === "boss"
      ? worldBoss(z)
      : k === "voyage"
        ? horizons[z].boss
        : k === "watch"
          ? "守" + title
          : title;
  if (k === "watch") return "守住" + title + " · " + watchStages[z].boss;
  if (k === "boss") return title + " · " + worldBoss(z);
  if (k === "voyage") return title + " · " + horizons[z].boss;
  if (k === "palace") return title + " · " + palaces[z].boss;
  return title + " · " + objectives[k];
}
function isNightLocation(k, i) {
  if (i == null) return true;
  if (k === "watch") return W.watch?.i === i && !W.watch.trial;
  if (k === "dungeon") return W.type === "dungeon" && p.r.run?.id === i;
  if (k === "palace") return W.hall?.i === i && !W.hall.trial;
  if (k === "voyage")
    return W.voyage?.i === i && !W.voyage.heaven && !W.deep && !W.voyage.trial;
  return W.type === "wild" && p.r.zone === i;
}
function nightCredit(k, n) {
  const r = p.r;
  if (!r.sagaTrail[r.sagaIndex] || n <= 0) return;
  const [kind, need, z] = nightTask(r);
  if (kind !== k || r.sagaCredit >= need || !isNightLocation(k, z)) return;
  r.sagaCredit = Math.min(need, r.sagaCredit + n);
  if (r.sagaCredit === need)
    note("長歌 · " + nightBook[r.sagaIndex].name + " 可以交差", "#b2f4dd");
}
function lanternGrade(type) {
  const r = p.r;
  return r?.lantern === type + 1 ? r.lanternPower : 0;
}
function nightChoose(i, q) {
  const r = p.r,
    h = nightBook[i];
  if (
    !nightOn() ||
    !h ||
    h.i !== r.sagaIndex ||
    !h.choices[q] ||
    r.sagaTrail[i] ||
    menu !== "night"
  )
    return;
  r.sagaTrail[i] = q + 1;
  r.sagaPinned = true;
  r.sagaManual = true;
  r.sagaStep = r.sagaCredit = 0;
  menu = "change";
  save();
  nightPanel();
}
function nightTrack(on) {
  const r = p.r;
  if (on && !nightOn()) return nightPanel();
  r.sagaManual = true;
  r.sagaPinned = on;
  save();
  W.dirty = true;
  if (on) nightPanel();
  else worldPanel("story");
}
function nightLead() {
  const r = p.r,
    i = r.sagaIndex,
    choice = r.sagaTrail[i];
  if (!choice || !nightOn()) return nightPanel();
  const t = nightTask(),
    [k, n, z] = t;
  if (r.sagaCredit >= n) return nightPanel();
  const lv = taskThreshold(k, z);
  if (p.lv < lv) {
    const fn =
      k === "voyage"
        ? "atlasDetail(" + z + ")"
        : k === "palace"
          ? "palaceDetail(" + z + ")"
          : "roadmap(" + roadChapter(lv) + ")";
    return modal(
      "chapterLevel",
      "去" + taskMap(k, z),
      row("需要 Lv." + num(lv), "現有 Lv." + num(p.lv)) +
        "<p>主線進度會留低。可以繼續練功、打國戰同做其他委託。試戰唔計入主線。</p>",
      btn("返回", "nightPanel()") +
        btn("詳情", fn) +
        btn("練功", "trainingPanel()", true),
    );
  }
  if (k === "watch") return watchPanel(z, 0);
  if (k === "dungeon" && z != null) return dungeon(z, r.hard, r.run?.id === z);
  if (k === "palace") return palaceDetail(z);
  if (k === "voyage") return atlasDetail(z);
  if (z != null) return seek(k, z);
  if (["escort", "survey", "assassin"].includes(k)) return startErrand(k);
  if (k === "guildwar" || k === "familyCart") return clanPanel();
  if (k === "war") return standardHub();
  if (k === "cart") return camp(1);
  if (k === "defence") return warCouncil();
  if (k === "duel") return camp(2);
  if (k === "rivalWin") return duelPanel();
  if (k === "academy") return academy();
  if (k === "boat") return boatPanel();
  if (k === "capital") return capitalPanel();
  if (k === "tame") return pasturePanel();
  if (k === "omen") return openOmen();
  if (k === "sanctum") return sanctumPanel();
  if (k === "march") return marchPanel();
  if (k === "trade") return market();
  if (k === "farmOrder") return granary();
  if (k === "siege") return siegePanel();
  if (k === "sky") return skyMap();
  if (k === "answer") return examDesk();
  return seek(k);
}
function nightVotes() {
  const r = p.r,
    a = [0, 0, 0];
  for (let i = 0; i < r.sagaIndex; i++) {
    let h = nightBook[i],
      c = h.choices[r.sagaTrail[i] - 1];
    if (c) a[c[1]]++;
  }
  return a;
}
function nightEnd() {
  const v = nightVotes(),
    m = Math.max(...v);
  return m - Math.min(...v) <= 1
    ? 3
    : v.lastIndexOf(m) === v.indexOf(m)
      ? v.indexOf(m)
      : [...nightBook]
          .reverse()
          .map((h) => h.choices[p.r.sagaTrail[h.i] - 1]?.[1])
          .find((t) => v[t] === m);
}
function nightReward(i, j) {
  const end = j === 3,
    st = Math.floor(i / 4);
  return {
    lv: end ? 8 + st : 2 + Math.floor(st / 2),
    money: end ? 30 + 5 * st : 6 + st,
    ingot: end ? 14 : 3,
    gold: end ? 125 : 32,
  };
}
function nightSettle(i, j) {
  const r = p.r,
    h = nightBook[i];
  if (
    menu !== "night" ||
    i !== r.sagaIndex ||
    j !== r.sagaStep ||
    !h ||
    !r.sagaTrail[i] ||
    r.sagaCredit < nightTask()[1]
  )
    return;
  const award = nightReward(i, j),
    q = r.sagaTrail[i] - 1,
    decision = h.choices[q];
  r.sagaCredit = 0;
  r.sagaStep++;
  r.orderMoney += award.money;
  r.orderLifetime += award.money;
  r.watchRivets += award.ingot;
  p.gold += award.gold;
  if (j === 3) {
    r.sagaLegend[i] |= 1 << q;
    r.sagaIndex++;
    r.sagaStep = 0;
    if (h.d[0] === "watch") {
      r.lanternPower = Math.max(r.lanternPower, Math.floor(r.sagaIndex / 2));
      if (!r.lantern) r.lantern = decision[1] + 1;
    }
    if (r.sagaIndex === 24) {
      const end = nightEnd();
      r.sagaRuns++;
      r.sagaLast = end;
      r.sagaEnds[end]++;
      r.gem += 80;
      r.warCash += 100;
      r.moonInk += 12;
    }
  }
  grantLevels(award.lv);
  save();
  tone(441, 992, 0.28);
  W.dirty = true;
  if (j < 3) {
    nightPanel();
    toast(
      "升 " +
        award.lv +
        " 級 · 百鍊令 +" +
        award.money +
        " · 精鐵 +" +
        award.ingot,
    );
    return;
  }
  let text =
    nightPicture(h.stage) +
    "<h3>" +
    h.name +
    " · 章終</h3><p>" +
    decision.at(-1) +
    h.end +
    "</p>" +
    row(
      "升 " + award.lv + " 級　·　元寶 " + award.gold,
      "百鍊令 " + award.money + "　·　精鐵 " + award.ingot,
    ) +
    (i % 2
      ? row("路燈 " + r.lanternPower + " / 12", btn("換燈", "lanternPanel()"))
      : "");
  modal(
    "nightEnd",
    "長歌 · " + (i + 1) + " / 24",
    text,
    btn("紀事", "nightArchive()") +
      btn(i === 23 ? "睇結局" : "揭開下一章", "nightPanel()", true),
  );
}
