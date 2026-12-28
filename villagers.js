"use strict";
const townsfolk = [
  [
    "陶伯",
    "村長",
    "story",
    "主線軍令",
    [
      ["家書", "我個仔戍守北關，信交畀岳將軍，佢會搵人送上去。", "letter", 4],
      [
        "修補城門",
        "月前暴雨沖爛咗城門。帶幾塊晶礦返嚟，石開就可以開爐。",
        "ore",
        5,
      ],
      ["護送鄉親", "城門修好之前，請你護送村民去避難。", "escort", 1],
    ],
  ],
  [
    "青蘿",
    "藥師",
    "work",
    "採集製藥",
    [
      ["一味甘草", "山上採藥嘅人仲未返，幫我搵幾株靈草救急。", "herb", 4],
      ["舊傷", "陶伯條腿遇着落雨就痛，幫我將呢包藥送過去。", "letter", 0],
      ["尋找藥圃", "我喺山中留低咗一個藥箱，跟住方位提示搵返佢。", "survey", 1],
    ],
  ],
  [
    "石開",
    "鐵匠",
    "forge",
    "裝備鍛造",
    [
      ["爐火重燃", "舊爐生鏽，造兩批寶石試試火候。", "craft", 2],
      [
        "無名斷刃",
        "流寇帶走咗一把斷刀，去清剿精英，睇吓有冇線索。",
        "elite",
        5,
      ],
      ["報仇雪恨", "帶頭劫走兵器嗰個人匿咗入敵營，搵佢算帳。", "assassin", 1],
    ],
  ],
  [
    "紅袖",
    "獵手",
    "bounty",
    "接取懸賞",
    [
      ["虎蹤", "竹林附近嘅野獸愈嚟愈多，獵戶連門都唔敢出。", "kill", 30],
      ["舊獵場", "東面山谷留低一個獵人木箱，幫我確認位置。", "survey", 1],
      ["山中王者", "獵場有兩頭巨獸阻路，打通山路先可以送糧。", "boss", 2],
    ],
  ],
  [
    "岳騰",
    "軍侯",
    "camp",
    "進入練兵場",
    [
      ["燃眉之急", "軍醫話止血散已經見底，請將急令交畀青蘿。", "letter", 1],
      ["守望烽臺", "守住旗陣，讓敵軍以為援兵已經到咗。", "fort", 1],
      ["斬將奪印", "趁住對方撤兵，潛入敵營截殺軍師，奪回令印。", "assassin", 1],
    ],
  ],
  [
    "錢掌櫃",
    "商賈",
    "shop",
    "買賣物資",
    [
      ["開市", "今日市集缺鮮魚，去村邊釣幾尾返嚟。", "fish", 4],
      ["商隊啟程", "我個夥計第一次行商，路上請你睇住佢。", "escort", 1],
      ["失而復得", "去敵境攔截運糧車，搶返佢哋劫走嘅貨。", "raid", 1],
    ],
  ],
];
function errand() {
  const r = p.r;
  if (!r.client) return null;
  let id = r.client - 1,
    a = townsfolk[id],
    q = a[4][r.favor[id] % 3];
  return {
    id,
    owner: a[0],
    title: q[0],
    speech: q[1],
    task: q[2],
    goal: q[2] === "letter" ? 1 : q[3],
    to: q[3],
  };
}
function errandCredit(k, n) {
  let q = errand(),
    r = p.r;
  if (!q || q.task !== k || r.credit >= q.goal) return;
  r.credit = Math.min(q.goal, r.credit + n);
  if (r.credit === q.goal) note(q.owner + "嘅委託完成，返村交差。", "#fff4aa");
}
function villagersPanel() {
  let r = p.r;
  modal(
    "villagers",
    "桃溪人情",
    townsfolk
      .map(([name, title], i) =>
        row(
          "<b>" +
            title +
            " · " +
            name +
            "</b><br><small>情義 " +
            r.favor[i] +
            " · " +
            townsfolk[i][4][r.favor[i] % 3][0] +
            "</small>",
          btn(
            r.client === i + 1 ? "追蹤" : "拜訪",
            "visit(" + i + ")",
            r.client === i + 1,
          ),
        ),
      )
      .join("") +
      "<p>每位村民有三段故事，完成後可以重溫。每次交差獲得經驗、寶石同家族貢獻，每三次獲得赤裝。</p>",
    btn("返村", "travel(0)") + btn("返回", "closePanel()", true),
  );
}
function visit(i) {
  if (W.type !== "town") travel(0);
  closePanel();
  W.to = W.gather = null;
  W.target = W.nodes.find((a) => a.kind === "npc" && a.idx === i);
}
function meet(i) {
  let [name, title, panelId, label, lines] = townsfolk[i],
    r = p.r,
    a = lines[r.favor[i] % 3],
    q = errand();
  if (q && q.task === "letter" && i === q.to && !r.credit) {
    errandCredit("letter", 1);
    save();
    return modal(
      "letter",
      name,
      "<p>「多謝你特登走一趟。請你返去話畀" + q.owner + "知，我收到喇。」</p>",
      btn("返回", "closePanel()") +
        btn("返去交差", "visit(" + q.id + ")", true),
    );
  }
  let active = q && q.id === i,
    done = active && r.credit >= q.goal;
  let basic =
    panelId === "camp"
      ? "camp()"
      : panelId === "forge"
        ? "panel('forge')"
        : "worldPanel('" + panelId + "')";
  modal(
    "meet",
    title + " · " + name,
    '<div class="npcLine"><i style="background-image:var(--people,url(people.webp));background-position:' +
      (i % 3) * 50 +
      "% " +
      (i > 2 ? 100 : 0) +
      '%"></i><div><b>' +
      a[0] +
      "　·　情義 " +
      r.favor[i] +
      "</b><p>「" +
      (done ? "辛苦你喇。呢份心意，請你收低。" : a[1]) +
      "」</p></div></div>" +
      (!active && q
        ? "<p>手上仲有 " + q.owner + " 嘅委託，交差後再接下一單。</p>"
        : ""),
    btn(label, basic) +
      btn("村民", "villagersPanel()") +
      btn(
        done ? "交差" : active ? "繼續" : "接下委託",
        done ? "deliver()" : "takeErrand(" + i + ")",
        true,
        !!q && !active,
      ),
  );
}
function takeErrand(i) {
  if (!p.r.client) {
    p.r.client = i + 1;
    p.r.credit = 0;
    save();
  }
  followErrand();
}
function deliver() {
  const q = errand(),
    r = p.r;
  if (!q || r.credit < q.goal) return;
  r.favor[q.id]++;
  r.client = r.credit = 0;
  r.contribution += 10;
  r.gem += 4;
  if (r.favor[q.id] % 3 === 0) addLoot(drop(4));
  grant(5000, 30, 3, 0.6);
  closePanel();
  announce("情義 +1 · " + q.owner);
}
function followErrand() {
  let q = errand();
  if (!q) return villagersPanel();
  if (p.r.credit >= q.goal) return visit(q.id);
  if (q.task === "letter") return visit(q.to);
  if (["escort", "survey", "assassin"].includes(q.task))
    return startErrand(q.task);
  if (q.task === "craft") return worldPanel("work");
  seek(q.task);
}
function startErrand(type) {
  let r = p.r;
  newMap(
    type,
    objectives[type],
    type === "escort" ? "road" : type === "survey" ? "meadow" : "outpost",
    ({escort:20,survey:12,assassin:36})[type],
    350,
    655,
  );
  r.afk = type !== "survey";
  W.passenger = null;
  W.nextWave = 0;
  W.round = 0;
  if (type === "escort") {
    W.passenger = {
      x: 275,
      y: 665,
      face: 1,
      idx: 5,
      kind: "npc",
      label: "行商",
      hp: W.stats.hp * 1.5,
      max: W.stats.hp * 1.5,
    };
    W.flag = W.passenger;
    node("exit", 1965, 670, "渡口");
  }
  if (type === "survey") {
    W.cache = coords(rand(1150, 1930), rand(405, 910));
    W.compass = "";
    for (let i = 0; i < 10; i++) packEnemy(i, 10);
  }
  if (type === "assassin") {
    for (let i = 0; i < 10; i++) {
      let m = packEnemy(i, 10);
      m.guard = true;
      m.name = "敵營親兵";
    }
    let m = spawn(1880, 465, 3, true, true, 1.85);
    m.rival = true;
    m.name = foe() + "軍師";
    W.mark = m;
    W.target = m;
  }
  announce(W.name);
}
function doErrand(dt) {
  let h = W.hero;
  if (W.type === "survey") {
    let d = distance(h, W.cache),
      a = Math.round(
        (Math.atan2(W.cache.y - h.y, W.cache.x - h.x) / Math.PI) * 4,
      );
    W.compass =
      ["東", "東南", "南", "西南", "西", "西北", "北", "東北"][(8 + a) % 8] +
      "方　" +
      Math.round(d / 10) +
      " 步";
    if (d < 205 && !W.nodes.length)
      node("survey", W.cache.x, W.cache.y, "失物");
    if (W.guide === "survey" && W.nodes.length) {
      W.guide = null;
      trackEvent();
    }
    if (W.tally > 0) clearRoom();
  } else if (W.type === "assassin") {
    if (!W.mark.alive) clearRoom();
  } else {
    let u = W.passenger;
    u.walk = false;
    if (W.round < 3 && u.x > 460 + W.round * 510) {
      for (let i = 0; i < 9; i++)
        spawn(u.x + rand(-130, 310), i % 2 ? 352 : 968, 5, i === 0);
      W.round++;
      announce("伏兵 · " + W.round + "/3");
    }
    if (distance(h, u) < 315 && !W.mobs.some((a) => a.alive))
      walkW(u, { x: 2025, y: 665 }, 76, dt);
    if (u.x >= 1950) clearRoom();
  }
}
