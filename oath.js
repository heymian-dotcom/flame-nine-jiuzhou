"use strict";
// Sworn companions and normal party members share recruited officers. Never
// create a second officer if the same person was already in the fighting line.
const oathTeams = [
  ["雁行", "同闖江湖，萬里有信。", "經驗", 0.04],
  ["赤心", "執手同袍，城在人在。", "護盾", 1.75],
  ["松風", "風起同路，飲水同源。", "治療", 0.14],
];
const oathAssignments = [
  ["十里護糧", "cart", 1, "war", 1, "boss", 2],
  ["驛站急報", "spy", 2, "brick", 1, "raid", 1],
  ["走山河", "dungeon", 2, "boss", 3, "tower", 2],
  ["賽龍奪錦", "boat", 1, "rivalWin", 1, "trade", 1],
  ["斷鼓重振", "fort", 1, "war", 2, "guild", 1],
  ["飛書與劍", "sky", 2, "exam", 3, "elite", 8],
  ["獵風", "kill", 120, "tame", 1, "boss", 3],
  ["赤城取勝", "capital", 1, "defence", 1, "familyCart", 1],
  ["登雲", "palace", 1, "dungeon", 3, "sanctum", 1],
  ["江湖夜雨", "shoal", 1, "duel", 1, "cup", 1],
];
function oathDefaults() {
  return {
    sworn: Array(6).fill(0),
    pledge: 0,
    swornMarks: 0,
    oathRule: 0,
    oathQuest: 0,
    oathBase: [0, 0, 0],
    oathRound: 0,
    oathNext: 0,
    oathUsed: 0,
    flowerDay: Array(6).fill(0),
    oathSigned: 0,
  };
}
function readOath(r) {
  let n = 0;
  r.sworn = r.sworn
    .slice(0, 6)
    .map((v, i) => (v && r.friendly[i] && n++ < 5 ? 1 : 0));
  r.oathBase = r.oathBase.slice(0, 3);
  r.oathRule = Math.min(2, r.oathRule);
  r.pledge = Math.min(2, r.pledge);
  if (r.oathQuest > oathAssignments.length) r.oathQuest = 0;
  r.oathNext = Math.min(r.oathNext, Math.ceil(r.minutes * 60) + 120);
}
// Slots 0–5 are recruited officers. Slots 6–8 are village companions.
// Keep the mutually exclusive village promise or marriage and all five
// officer seats, even for a legacy save with both rosters full.
function swornList(r=p.r) {
  const list=r.sworn.map((a, i) => (a ? i : -1)).filter((i) => i >= 0);
  if(r.partner>=1&&r.partner<=3&&!r.marriage)list.push(5+r.partner);
  return list;
}
function signOath80(r,i){
  if(r.oathSigned & (1<<i))return;
  r.oathSigned|=1<<i;r.tokenOath+=2;r.swornMarks+=2;
}
function oathName80(i){return (i<6?officers[i]:allies[i-6])[0]}
function oathScale() {
  return Math.min(20, Math.floor(Math.sqrt(p.r.swornMarks / 3)));
}
function oathWait() {
  return Math.max(0, Math.ceil(p.r.oathNext - 60 * p.r.minutes));
}
function oathBattleBonus(k) {
  let r = p.r;
  return !r || r.pledge !== k || !swornList(r).length
    ? 0
    : oathTeams[k][3] * (1 + oathScale() * 0.05);
}
function oathSkillAmp(i) {
  const r = p.r;
  if (!r.sworn[i]) return 0;
  return 0.08 + oathScale() * 0.015;
}
function oathLink() {
  const r = p.r;
  return row(
    "結拜同袍 " +
      swornList().length +
      " / 6　·　義氣 " +
      num(r.swornMarks) +
      "<br><small>同袍令 " +
      r.tokenOath +
      " 面　解鎖戰時求援</small>",
    btn("結拜", "oathPanel()"),
  );
}
function oathPanel(village=false) {
  today();
  const r = p.r,
    n = swornList().length,
    s = oathTeams[r.pledge],
    count = r.friendly.filter((x) => x >= 12).length;
  const villagers=swornList().filter(i=>i>=6);
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("oathyard0") +
    '"><b>' +
    s[0] +
    " · " +
    (n + 1) +
    " 人同行</b><span>義氣 " +
    r.swornMarks +
    "　·　情義 " +
    oathScale() +
    " / 20　·　同袍令 " +
    r.tokenOath +
    "</span></div>" +
    "<p>五位副將同一位村中知己共用誓言、義氣、任務同求援。每人首次結義送兩面同袍令同兩點義氣。成親保留家書同伴侶招式。</p>" +
    (n?row("同袍",swornList().map(oathName80).join("、")):"")+
    row("桃溪村 · 默契 3 點立誓　副將 · 交情 12 點結拜",btn(village?"副將":"村中同伴","oathPanel("+!village+")"))+
    row(
      n
        ? "同袍戰技 +" + Math.round(100 * (0.08 + oathScale() * 0.015)) + "%"
        : "符合條件 " + count + " 位",
      btn("結義任務", "oathTasks()", !!n, !n),
    ) +
    row(
      "遇險求援 · " +
        ["自己決定", "血量低過三成", "瀕死先求援"][r.oathRule] +
        "<br><small>" +
        (oathWait() ? "尚餘 " + oathWait() + " 秒" : "可即時支援") +
        "</small>",
      btn("設定", "oathHelp()"),
    );
  body += village?companionRows80():officers
    .map(([name, title], i) => {
      const a = r.friendly[i],
        b = r.sworn[i];
      return (
        '<div class="friendLine">' +
        atlasSprite("guards0", i, "schoolArt") +
        "<div><b>" +
        name +
        " · " +
        title +
        "</b><br><small>" +
        (b ? "結義同袍" : !a ? "未招募" : "交情 " + a) +
        "</small></div><div>" +
        btn(
          a ? "書信" : "招募",
          a ? "messageOfficer(" + i + ")" : "officerPanel(" + i + ")",
        ) +
        (a
          ? btn(
              b ? "告別" : a >= 12 ? "結拜" : "送茶",
              b
                ? "oathLeave(" + i + ")"
                : a >= 12
                  ? "oathJoin(" + i + ")"
                  : "officerPanel(" + i + ")",
              !b && a >= 12,
              !b && a >= 12 && n-villagers.length >= 5,
            )
          : "") +
        "</div></div>"
      );
    })
    .join("");
  body +=
    "<h3>你哋嘅誓言</h3>" +
    oathTeams
      .map(([name, t], i) =>
        row(
          name +
            "　" +
            ["打怪經驗 +4%", "求援多 1.75 秒護盾", "求援多補 14% 氣血"][i] +
            "<br><small>" +
            t +
            "</small>",
          btn(
            r.pledge === i ? "已選" : "更改",
            "oathChoose(" + i + ")",
            false,
            r.pledge === i,
          ),
        ),
      )
      .join("") +
    "<p>至少有一位結拜同袍先會生效，每級情義多加基本效果嘅半成。可隨時更改誓言。</p>";
  modal(
    "oath",
    "義結同袍 · 江湖情緣",
    body,
    (village?btn("別院","estatePanel()"):btn("組隊", "companyPanel()")) +
      (village?btn("家族","worldPanel(\'guild\')"):btn("信箱", "courier()")) +
      btn("結義任務", "oathTasks()", true, !n),
  );
}
function oathJoin(i) {
  const r = p.r;
  if (
    !officers[i] ||
    !Number.isInteger(i) ||
    r.friendly[i] < 12 ||
    r.sworn[i] ||
    r.sworn.filter(Boolean).length >= 5
  )
    return;
  r.sworn[i] = 1;
  signOath80(r,i);
  save();
  oathPanel();
  toast("同 " + officers[i][0] + " 立下誓言");
}
async function oathLeave(i) {
  const r = p.r;
  if (
    !r.sworn[i] ||
    !await ask80("同 " + officers[i][0] + " 暫別？保留交情同義氣。")
  )
    return;
  r.sworn[i] = 0;
  save();
  oathPanel();
}
function oathChoose(i) {
  if (!oathTeams[i]) return;
  p.r.pledge = i;
  save();
  oathPanel();
}
function oathHelp() {
  const r = p.r;
  let s =
    "<p>一面同袍令召喚結拜好友支援 20 秒，回復三成血量、護體 2 秒，冷卻 90 秒。同行嘅副將唔會重複出現。每次求援耗一面令，結義、做任務同商城都可以補給。<br>野外、一般副本、遠征同練兵場戰事適用。特殊試煉同公平競技有獨立規則。</p>" +
    row(
      "同袍令 " + r.tokenOath + " 面　·　已用過 " + r.oathUsed + " 次",
      btn("商城", "mall(7)"),
    ) +
    ["只限手動（Y）", "血量低過三成自動求援", "受到致命一擊嗰刻先自動求援"]
      .map((t, i) =>
        row(
          t,
          btn(
            i === r.oathRule ? "使用中" : "選擇",
            "oathMode(" + i + ")",
            false,
            i === r.oathRule,
          ),
        ),
      )
      .join("") +
    "<p>手動可以按 Y，或者喺呢度撳即時求援。自動求援只會喺戰鬥期間用令。戰場結束、離開地圖就會同援兵道別。</p>";
  modal(
    "oathHelp",
    "烽火求援",
    s,
    btn("結拜", "oathPanel()") +
      btn(
        "即時求援",
        "oathDirect()",
        true,
        !oathAllowed(W) ||
          !swornList().length ||
          !r.tokenOath ||
          oathWait() > 0,
      ),
  );
}
function oathMode(i) {
  if (![0, 1, 2].includes(i)) return;
  p.r.oathRule = i;
  save();
  oathHelp();
}
function oathDirect() {
  if ($("realm").hidden) return;
  if (oathCall(W, true)) closePanel();
}
function oathAllowed(s) {
  return s === game
    ? !!game && !game.ended
    : s === W &&
        !$("realm").hidden &&
        [
          "wild",
          "dungeon",
          "guild",
          "march",
          "tower",
          "omen",
          "sanctum",
          "raid",
          "fort",
          "escort",
          "survey",
          "assassin",
        ].includes(W.type) &&
        !W.clear &&
        !(W.dead > 0);
}
function oathCheck(s, dt) {
  if (s.oathTime > 0) {
    s.oathTime -= dt;
    if (s.oathTime <= 0) {
      if (s === game) for (let u of s.units) if (u.reinforcement) u.hp = 0;
      s.oathComrades = [];
    }
  }
  const r = p.r;
  if (r.oathRule && s.hero.hp <= s.stats.hp * (r.oathRule === 2 ? 0 : 0.3))
    oathCall(s, false);
}
function oathCall(s, manual = false) {
  if (!oathAllowed(s) || !p.r.tokenOath || oathWait() > 0 || s.oathTime > 0)
    return false;
  const r = p.r,
    people = swornList(),
    army = s === game;
  if (!people.length) return false;
  r.tokenOath--;
  r.oathUsed++;
  r.oathNext = Math.ceil(r.minutes * 60 + 90);
  const h = s.hero,
    life = army ? h.max : s.stats.hp;
  h.hp = Math.min(life, Math.max(0, h.hp) + life * (0.3 + oathBattleBonus(2)));
  s.oathTime = 20;
  s.oathComrades = people.filter((i) =>
    army
      ? !s.units.some((u) => (i<6?u.officer===i:u.swornAlly80===i) && u.hp > 0)
      : i<6?!r.retainers.includes(i+1):r.ally!==i-5,
  );
  const guard = 2 + oathBattleBonus(1);
  if (army) {
    s.soulGuard = Math.max(s.soulGuard || 0, guard);
    label(h, "同袍來援", "#9bffed", 28);
    for (let j of s.oathComrades) {
      let pos = backupPos(s, j),
        v = j<6?officerAmp(j):1+Math.min(.6,r.ties[j-6]*.04);
      let u = soldier(
        0,
        j === 0 || j === 3 ? 1 : 2,
        clamp(pos.x, 62, 1092),
        clamp(pos.y, 177, 572),
        Math.round(life * 0.33 * v),
        s.stats.atk * 0.21 * v,
        220,
      );
      if(j<6)u.officer=j;else u.swornAlly80=j;
      u.station = 4 + j;
      u.aid = 0.25 + j * 0.38;
      u.reinforcement = true;
      u.range = [76, 329, 239, 97, 174, 198,244,95,329][j];
    }
  } else {
    s.shield = Math.max(s.shield, guard);
    fxW("halo", h.x, h.y, { r: 278, c: "#9cffd6" }, 0.72);
    announce("同袍來援 · " + people.map(oathName80).join(" "));
  }
  r.swornMarks++;
  tone(365, 902, 0.22);
  save();
  return true;
}
function backupPos(s, i) {
  const t = (i * Math.PI) / 3;
  return { x: s.hero.x + 209 * Math.cos(t), y: s.hero.y + 137 * Math.sin(t) };
}

function oathTally() {
  const r = p.r,
    a = oathAssignments[r.oathQuest - 1];
  if (!a) return [];
  return [0, 1, 2].map((j) => {
    const k = a[1 + 2 * j],
      qty = a[2 + 2 * j],
      count = clamp((r.counts[k] || 0) - r.oathBase[j], 0, qty);
    return { k, qty, count };
  });
}
function oathTasks() {
  const r = p.r,
    t = oathTally(),
    ready = t.length === 3 && t.every((q) => q.count >= q.qty);
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("oathyard0") +
    '"><b>同袍任務 · ' +
    r.oathRound +
    " 輪</b><span>每輪義氣 +9　·　同袍令 3　·　花束 2</span></div>";
  if (t.length) {
    body +=
      "<h3>" +
      oathAssignments[r.oathQuest - 1][0] +
      "</h3>" +
      t
        .map((q) =>
          row(
            objectives[q.k] + "　" + q.count + " / " + q.qty,
            btn("前往", pathAction(q.k)),
          ),
        )
        .join("") +
      row("改接其他任務會重設今輪進度。", btn("改接", "oathDrop()"));
  } else {
    body +=
      "<p>每輪由三份委託揀一份，接咗先開始計，唔限時間。結拜同袍會幫忙搵嚮導同送補給。</p>";
    for (let i of oathChoices()) {
      const a = oathAssignments[i];
      body += row(
        "<b>" +
          a[0] +
          "</b><br><small>" +
          [1, 3, 5].map((j) => objectives[a[j]] + " ×" + a[j + 1]).join("、") +
          "</small>",
        btn("接令", "oathTake(" + i + ")", true, !swornList().length),
      );
    }
  }
  modal(
    "oathTasks",
    "同袍任務",
    body,
    btn("結拜", "oathPanel()") +
      btn("領賞", "oathRedeem()", true, !swornList().length || !ready),
  );
}
function oathChoices() {
  const q = p.r.oathRound;
  return [q % 5, 5 + (q % 4), (q * 3 + 2) % (p.lv >= 45 ? 10 : 9)].map(
    (a, i, x) => (i === 2 && x.slice(0, 2).includes(a) ? (q + 1) % 5 : a),
  );
}
function oathTake(i) {
  const r = p.r;
  if (!swornList().length || r.oathQuest || !oathChoices().includes(i)) return;
  r.oathQuest = i + 1;
  r.oathBase = [1, 3, 5].map((j) => r.counts[oathAssignments[i][j]] || 0);
  save();
  oathTasks();
}
async function oathDrop() {
  if (!p.r.oathQuest || !await ask80("放棄當前委託，清除今輪任務進度？")) return;
  p.r.oathQuest = 0;
  save();
  oathTasks();
}
function oathRedeem() {
  const r = p.r,
    a = oathTally();
  if (!swornList().length || !a.length || !a.every((q) => q.qty <= q.count))
    return;
  r.oathQuest = 0;
  r.oathRound++;
  r.tokenOath += 3;
  r.swornMarks += 9;
  r.flowers += 2;
  for (let j of swornList()){
    if(j<6)r.friendly[j]=Math.min(9999,r.friendly[j]+2);
    else r.ties[j-6]++;
  }
  grantLevels(3);
  save();
  oathTasks();
  toast("同袍同心 · 義氣 +9　同袍令 +3　花束 +2　升三級");
}
