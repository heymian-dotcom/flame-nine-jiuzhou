"use strict";
// Provinces can be taken in branches. A fresh campaign is optional, so yesterday's progress survives.
const province = [
  [
    "雲門驛",
    [],
    ["kill", 45],
    ["cart", 1],
    "raid",
    "敵糧車每晚經過官道，搶回物資畀村民過冬。",
  ],
  [
    "南屏砦",
    [0],
    ["herb", 7],
    ["elite", 6],
    "fort",
    "保護三座烽火臺，切斷山賊求援嘅狼煙。",
  ],
  [
    "西陵渡",
    [0],
    ["spy", 1],
    ["ore", 6],
    "raid",
    "斥候已經畫好敵軍路線，截停渡口嘅軍糧。",
  ],
  [
    "長河營",
    [1],
    ["war", 2],
    ["boss", 2],
    "fort",
    "敵將親自領兵渡河，守住河堤。",
  ],
  [
    "琉璃關",
    [1, 2],
    ["dungeon", 2],
    ["tower", 5],
    "raid",
    "敵人偷走地宮寶物，快截住押運嘅軍隊。",
  ],
  [
    "望月山",
    [2],
    ["fish", 6],
    ["guild", 1],
    "fort",
    "家族集結，全軍搶佔制高點。",
  ],
  [
    "孤城",
    [3, 4],
    ["brick", 2],
    ["arena", 4],
    "fort",
    "孤城受困，等援軍到埗之前唔好失守。",
  ],
  [
    "伏龍谷",
    [4, 5],
    ["duel", 3],
    ["treasure", 2],
    "raid",
    "山谷最後一隊補給一到，攻城就會功虧一簣。",
  ],
  [
    "帝京",
    [6, 7],
    ["war", 3],
    ["boss", 4],
    "fort",
    "兵臨城下，今日要喺帝京升起我國戰旗。",
  ],
];
function openProvince(i) {
  return province[i][1].every((j) => p.r.hold[j]);
}
function frontierRecord(k, n) {
  let r = p.r;
  for (let i = 0; i < province.length; i++)
    if (openProvince(i) && !r.hold[i]) {
      for (let j = 0; j < 2; j++) {
        const [kind, goal] = province[i][j + 2];
        if (k === kind)
          r.supplies[i * 2 + j] = Math.min(goal, r.supplies[i * 2 + j] + n);
      }
    }
  if (
    ["war", "cart", "duel", "spy", "brick", "guild", "fort", "raid"].includes(k)
  )
    r.merit += n * 5;
}
function provisioned(i) {
  return province[i]
    .slice(2, 4)
    .every(([, n], j) => p.r.supplies[i * 2 + j] >= n);
}
function frontierPanel(i = -1) {
  let r = p.r,
    total = r.hold.reduce((s, n) => s + n, 0);
  let text =
    "<center>第 " +
    (r.season + 1) +
    " 季　城池 " +
    total +
    " / 9　軍功 " +
    num(r.merit) +
    "　" +
    ["新兵", "校尉", "偏將", "大將軍", "鎮國侯", "兵馬元帥"][
      Math.min(5, Math.floor(r.merit / 100))
    ] +
    "</center>";
  if (i < 0) {
    text +=
      '<p>先籌糧備戰，再截鏢或守旗。佔領嘅城池每日有軍餉。</p><div class="route">';
    province.forEach(
      ([name, prev, a, b, k], j) =>
        (text +=
          '<button class="' +
          (r.hold[j] ? "taken" : openProvince(j) ? "here" : "") +
          '" onclick="frontierPanel(' +
          j +
          ')">' +
          name +
          "<small>" +
          (r.hold[j]
            ? "已佔領"
            : openProvince(j)
              ? provisioned(j)
                ? "出戰"
                : objectives[k]
              : "未開放") +
          "</small></button>"),
    );
    text +=
      "</div><p>每日每城發 8,000 銅錢、20 元寶同 2 塊赤晶。<br>統一後可自行開新一季。裝備、軍功同戰利品全部保留。</p>";
    modal(
      "front",
      "九州爭霸",
      text,
      btn("領軍餉", "salary()", true, total <= r.paid) +
        btn("下一季", "newSeason()", false, total < 9) +
        btn("王城會戰", "siegePanel()") +
        btn("練兵場", "camp()"),
    );
    return;
  }
  let [name, prev, a, b, k, summary] = province[i];
  text += "<h3>" + name + " · " + objectives[k] + "</h3><p>" + summary + "</p>";
  if (!openProvince(i))
    text += "<p>先攻佔 " + prev.map((j) => province[j][0]).join("、") + "</p>";
  else if (!r.hold[i])
    for (let j = 0; j < 2; j++) {
      let [task, n] = [a, b][j + 0],
        value = r.supplies[2 * i + j];
      text += row(
        objectives[task] + "　" + value + " / " + n,
        btn(
          value >= n ? "備妥" : "前往",
          "seek('" + task + "')",
          false,
          value >= n,
        ),
      );
    }
  text +=row("十國戰圖 · "+reportSeat80("hold",i),seatLink80(r,"hold",i))+
    "<p>" +
    (k === "fort"
      ? "佔領三處據點累積 90 分。靠近旗幟並擊退附近敵軍，無人進攻時旗幟會持續得分。"
      : "喺敵軍糧車去到城門之前擊毀佢。護衛每隔幾秒就會增援，優先追擊糧車。") +
    "</p>";
  modal(
    "front",
    name,
    text,
    btn("戰況圖", "frontierPanel()") +
      btn(
        r.hold[i] ? "已佔領" : "領兵出戰",
        "beginFront('" + k + "'," + i + ")",
        true,
        !!r.hold[i] || !openProvince(i) || !provisioned(i),
      ),
  );
}
function salary() {
  let r = p.r,
    n = r.hold.reduce((s, x) => s + x, 0) - r.paid;
  if (n <= 0) return;
  r.paid += n;
  p.cash += 8000 * n;
  p.gold += 20 * n;
  r.shards += 2 * n;
  save();
  frontierPanel();
  toast(n + " 城軍餉已入袋");
}
async function newSeason() {
  let r = p.r;
  if (
    !r.hold.every(Boolean) ||
    !await ask80("重開戰線，九城重新由敵人控制。領取本季天命裝一件？")
  )
    return;
  salary();
  r.season++;
  for(let i=0;i<9;i++)setFlag80(r,"hold",i,0);
  r.supplies.fill(0);
  r.paid = 0;
  addLoot(drop(5));
  save();
  frontierPanel();
}
function beginFront(k, i = -1) {
  // The convoy encounter is reserved for provisioned nine-fort scenarios.
  if(k==="raid"&&i<0)return goCity80(2);
  let r = p.r;
  newMap(
    k,
    k === "fort" ? "烽火奪旗" : "截擊敵鏢",
    k === "fort" ? "field" : "road",
    54+24*Math.max(0,i)+60*r.season,
    530,
    680,
  );
  W.seat = i;
  W.nextWave = 0;
  W.score = 0;
  W.round = 0;
  r.afk = true;
  W.standards = [];
  W.wagon = null;
  if (k === "fort") {
    W.standards = [
      { x: 535, y: 675, t: 0 },
      { x: 1152, y: 440, t: 0 },
      { x: 1640, y: 842, t: 0 },
    ];
    announce("進入旗圈 · 守住據點");
  } else {
    let a = (W.wagon = spawn(286, 645, 0, true, false));
    a.id = 1;
    a.max = a.hp =
      Math.max(region80(W.lv).atk*35,a.hp*11) * (1 + 0.08 * r.season);
    a.wagon = true;
    a.name = foe() + "糧車";
    a.face = 1;
    W.target = a;
    announce("限時截鏢 · 阻止敵軍");
  }
}
function frontierStep(dt) {
  let r = p.r;
  W.mobs = W.mobs.filter((m) => m.alive);
  if (W.elapsed >= W.nextWave) {
    W.nextWave = W.elapsed + (W.type === "fort" ? 8 : 6);
    W.round++;
    let count = W.type === "fort" ? 8 : 7;
    for (let i = 0; i < count; i++) {
      let a = W.type === "fort" ? W.standards[(W.round + i) % 3] : W.wagon;
      let b = spawn(
        clamp(a.x + rand(-295, 295), 220, 2075),
        clamp(a.y + rand(-250, 250), 305, 1060),
        5,
        i % 5 === 0,
        false,
        1 + r.season * 0.12,
      );
      b.soldier = true;
      b.name = foe() + "軍";
      if (!W.wagon) b.post = a;
    }
  }
  if (W.type === "raid") {
    if (!W.wagon.alive) return clearRoom();
    if (W.wagon.x > 2025) return failFront("糧車已經入城");
    if (r.afk && !W.to && !W.target?.alive) W.target = W.wagon;
  } else {
    let h = W.hero;
    for (let q of W.standards) {
      let defended = distance(h, q) < 143,
        hostile = W.mobs.some((u) => distance(q, u) < 126);
      if (defended && !hostile) q.t = Math.min(1, q.t + dt * 0.55);
      if (!defended && hostile) q.t = Math.max(0, q.t - dt * 0.16);
      if (q.t >= 1) W.score += dt;
    }
    if (W.score >= 90) return clearRoom();
    if (W.elapsed > 165) return failFront("軍令時間已到");
  }
}
function failFront(message) {
  W.clear = true;
  modal(
    "failed",
    message,
    "<p>已籌備嘅物資會保留，可以再戰。</p>",
    btn("返村", "travel(0)") +
      btn("再戰", "beginFront('" + W.type + "'," + W.seat + ")", true),
    false,
  );
}
function finishFront() {
  let r = p.r,
    i = W.seat;
  r.shards += 3;
  r.merit += 10;
  if (i >= 0 && !r.hold[i]) {
    setFlag80(r,"hold",i,1);
    r.merit += 35;
    r.stardust += 6;
    note("攻佔 " + province[i][0] + " · 星塵 +6");
  }
}
function drawFront() {
  for (let q of W.standards || []) {
    let col = q.t >= 1 ? "#ffc43c" : "#72e5ff";
    oval(q.x, q.y, 143, 143, col + "21", col, 3);
    tile("emblems", 3, q.x, q.y, 74);
    textW(q.t >= 1 ? myArmy() + "據點" : "進圈奪旗", q.x, q.y - 93, 21);
    meter(q.x, q.y - 85, q.t, 105, col);
  }
}
