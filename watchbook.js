"use strict";
// Paths are expressed as column/row pairs. Unlike a scrolling camp battle,
// enemies use the full length of a lane, including its bends and forks.
const watchStages = [
  [
    "梨花坡",
    1,
    "披甲獠王",
    "野豬衝過梨園，會帶埋身邊嘅軍隊加速。",
    "先守中間三個彎位，路程最長。",
    [[0, 1, 3, 1, 3, 3, 6, 3, 6, 0, 9, 0, 9, 2, 12, 2]],
  ],
  [
    "老鹽關",
    70,
    "蠍尾沙后",
    "號角響時帶兩名輕騎入場。",
    "鹽道繞咗兩個圈，箭樓放喺彎心。",
    [[0, 3, 2, 3, 2, 0, 5, 0, 5, 4, 9, 4, 9, 1, 12, 1]],
  ],
  [
    "赤蘆浦",
    140,
    "銅鉗水督",
    "銅殼合埋時四秒內減傷。",
    "南北兩邊水寇會喺河中心會合。",
    [
      [0, 0, 3, 0, 3, 2, 7, 2, 7, 4, 10, 4, 10, 2, 12, 2],
      [0, 4, 3, 4, 3, 2, 7, 2, 7, 4, 10, 4, 10, 2, 12, 2],
    ],
  ],
  [
    "石燈谷",
    220,
    "引魂道長",
    "令鄰近一座防塔熄燈四秒。",
    "谷中多飛騎，投石機打唔到半空。",
    [[0, 2, 2, 2, 2, 4, 5, 4, 5, 1, 8, 1, 8, 3, 10, 3, 10, 0, 12, 0]],
  ],
  [
    "萬刃營",
    260,
    "裴破嶺",
    "舉旗召喚鐵甲卒喺前面開路。",
    "鐵甲多，雷壇破甲最有效。",
    [
      [0, 2, 2, 2, 2, 0, 6, 0, 6, 3, 10, 3, 10, 2, 12, 2],
      [0, 2, 2, 2, 2, 4, 6, 4, 6, 1, 10, 1, 10, 2, 12, 2],
    ],
  ],
  [
    "楓霜道",
    300,
    "霜牙猞猁",
    "每隔幾秒會向前撲一段路。",
    "兩隊互相交叉，搵準時機叫援軍。",
    [
      [0, 0, 4, 0, 4, 3, 8, 3, 8, 1, 12, 1],
      [0, 4, 2, 4, 2, 1, 6, 1, 6, 4, 10, 4, 10, 1, 12, 1],
    ],
  ],
  [
    "鯨燈岸",
    350,
    "照海妖鯨",
    "能乘潮補血，身邊雜兵亦會受惠。",
    "海霧下面有醫師，集中火力清後排。",
    [
      [0, 2, 2, 2, 2, 0, 5, 0, 5, 4, 8, 4, 8, 2, 10, 2, 10, 4, 12, 4],
      [0, 4, 3, 4, 3, 2, 6, 2, 6, 0, 10, 0, 10, 4, 12, 4],
    ],
  ],
  [
    "機雲塢",
    420,
    "金輪鐵獅",
    "叫出小型衝車，快要到城下先拆車會太遲。",
    "木閘撐唔住幾下，提前叫兵擋車。",
    [[0, 3, 4, 3, 4, 1, 1, 1, 1, 0, 8, 0, 8, 4, 11, 4, 11, 2, 12, 2]],
  ],
  [
    "碎瓷原",
    490,
    "青花瓷姬",
    "間中放出兩塊瓷片，變成飛騎。",
    "騎兵走三條路，雷壇可以劈中飛騎。",
    [
      [0, 0, 4, 0, 4, 2, 9, 2, 9, 0, 11, 0, 11, 2, 12, 2],
      [0, 2, 4, 2, 4, 4, 9, 4, 9, 2, 12, 2],
      [0, 4, 2, 4, 2, 1, 6, 1, 6, 3, 10, 3, 10, 2, 12, 2],
    ],
  ],
  [
    "熔雪峰",
    555,
    "赤爐神像",
    "扔火石越過防塔，直接扣城防。",
    "用軍醫營回復城防，記得預留軍資。",
    [
      [0, 4, 3, 4, 3, 1, 8, 1, 8, 3, 5, 3, 5, 4, 11, 4, 11, 0, 12, 0],
      [0, 0, 1, 0, 1, 2, 5, 2, 5, 0, 10, 0, 10, 2, 11, 2, 11, 0, 12, 0],
    ],
  ],
  [
    "鏡水天",
    630,
    "玄光鏡使",
    "鏡面打開，距離最遠嗰座守塔會結冰。",
    "兩次轉向嘅長路，多起幾座寒晶柱。",
    [
      [
        0, 2, 1, 2, 1, 0, 6, 0, 6, 3, 3, 3, 3, 1, 9, 1, 9, 4, 11, 4, 11, 2, 12,
        2,
      ],
      [0, 4, 7, 4, 7, 2, 10, 2, 10, 0, 11, 0, 11, 2, 12, 2],
    ],
  ],
  [
    "千燈城",
    710,
    "不夜侯",
    "回復傷兵，召喚援軍再令全軍加速。",
    "三路攻城，最後兩波留住烈火令。",
    [
      [0, 0, 3, 0, 3, 3, 8, 3, 8, 1, 10, 1, 10, 2, 12, 2],
      [0, 2, 5, 2, 5, 0, 11, 0, 11, 2, 12, 2],
      [0, 4, 2, 4, 2, 1, 6, 1, 6, 4, 10, 4, 10, 2, 12, 2],
    ],
  ],
].map(([name, lv, boss, move, hint, paths], i) => ({
  name,
  lv,
  boss,
  move,
  hint,
  paths,
  i,
  art: "watchmap" + Math.floor(i / 2),
}));
const watchTowers = [
  ["連弩樓", 65, 236, 22, 0.46, "射速快，對飛騎雙倍，受鐵甲阻擋。", "#a2edff"],
  ["投石機", 104, 260, 66, 1.92, "打中一片地面敵軍，唔可以對空。", "#ffb45f"],
  [
    "寒晶柱",
    85,
    202,
    19,
    1.06,
    "打中嘅敵人同附近同袍關節結冰、減慢移速。",
    "#69dfff",
  ],
  ["戰鼓台", 96, 230, 0, 0, "附近其他塔增傷 32%，同類效果取最強。", "#ff8b6f"],
  ["驚雷壇", 128, 226, 36, 1.38, "無視鐵甲，連環劈三個目標。", "#ffeda1"],
  [
    "軍醫營",
    93,
    211,
    0,
    16,
    "定時修復城防，提升附近守塔射程。最多兩座。",
    "#78fab0",
  ],
];
const watchSoldiers = [
  ["短刀兵", 98, 76, 1, 7, 1],
  ["疾行盜", 66, 135, 1, 7, 1],
  ["鐵甲卒", 222, 58, 2, 10, 1.25],
  ["乘鷹客", 96, 110, 1, 9, 0.98],
  ["青袍醫", 128, 70, 1, 12, 1.06],
  ["衝城車", 387, 65, 4, 16, 1.35],
];
const watchLevels = ["守驛", "固守", "死戰"];
function watchDefaults() {
  return {
    watchMark: 0,
    watchTier: 0,
    watchWins: Array(36).fill(0),
    watchStars: Array(36).fill(0),
    watchScore: Array(36).fill(0),
    watchHeights: Array(6).fill(0),
    watchRivets: 0,
    watchTactics: [0, 0, 0],
    watchHistory: [0, 0, 0],
    watchSpeed: 1,
    watchRun: 0,
    watchAuto: true,
  };
}
function readWatch(r) {
  r.watchMark = Math.min(11, r.watchMark);
  r.watchTier = Math.min(2, r.watchTier);
  r.watchSpeed = clamp(r.watchSpeed, 1, 2);
  r.watchHeights = r.watchHeights.slice(0, 6).map((v) => Math.min(12, v));
  r.watchTactics = r.watchTactics.slice(0, 3).map((v) => Math.min(10, v));
  r.watchStars = r.watchStars.slice(0, 36).map((v) => Math.min(v, 3));
}
function watchOpen(i, k = 0) {
  const r = p.r;
  if (!watchStages[i] || !watchLevels[k]) return false;
  return k
    ? !!r.watchWins[i + 12 * (k - 1)]
    : p.lv >= watchStages[i].lv || !!r.watchWins[i];
}
function watchBadge(h) {
  return (
    '<div class="farBattle" style="--land:' +
    artURL(h.art) +
    ";--side:" +
    (h.i % 2 ? "100%" : "0%") +
    ';--light:#fd8">' +
    '<div class="farBackdrop"></div>' +
    atlasSprite("fortLord" + Math.floor(h.i / 6), h.i % 6, "farSprite") +
    '<div class="farTitle"><small>第 ' +
    (h.i + 1) +
    " 關 · " +
    h.paths.length +
    " 條進軍路線</small><b>" +
    h.name +
    "</b><span>" +
    h.boss +
    "</span></div></div>"
  );
}
function watchPanel(i = p.r.watchMark, k = p.r.watchTier) {
  const r = p.r,
    h = watchStages[i];
  if (!h || !watchLevels[k]) return;
  const id = i + k * 12;
  if (menu !== "watch" || i !== r.watchMark || k !== r.watchTier)
    menu = "switch";
  r.watchMark = i;
  r.watchTier = k;
  const ok = watchOpen(i, k),
    prev = k ? watchLevels[k - 1] + "難度" : watchStages[i - 1]?.name;
  let body =
    watchBadge(h) +
    '<div class="watchRow">' +
    watchStages
      .map(
        (v) =>
          '<button onclick="watchPanel(' +
          v.i +
          "," +
          k +
          ')" class="' +
          (v.i === i ? "on" : "") +
          '">' +
          v.name +
          "<small>" +
          (r.watchWins[v.i + 12 * k]
            ? "★".repeat(r.watchStars[v.i + 12 * k])
            : watchOpen(v.i, k)
              ? "可出戰"
              : "未開") +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    atlasTabs(watchLevels, k, "watchGrade") +
    row(
      "<b>" +
        h.boss +
        "</b>　·　" +
        h.move +
        "<br><small>" +
        h.hint +
        "</small>",
      btn("軍情", "watchIntel()") +
        (ok ? btn("試守", "watchStart(false,true)") : ""),
    ) +
    row(
      (ok
        ? "守住 " +
          num(r.watchWins[id]) +
          " 次　·　最高 " +
          num(r.watchScore[id]) +
          " 分"
        : k
          ? "先過" + prev
          : "到 Lv." + num(h.lv) + " 開放") +
        "<br><small>可用精鐵 " +
        num(r.watchRivets) +
        "　·　全關 " +
        r.watchStars.reduce((a, b) => a + b, 0) +
        " / 108 星</small>",
      btn("強化", "watchForge()"),
    );
  modal(
    "watch",
    "烽臺守關",
    body,
    btn("守城要訣", "watchGuide()") +
      btn("自動佈防", "watchStart(true)", false, !ok) +
      btn(ok ? "親自守城" : "未開放", "watchStart(false)", true, !ok),
  );
}
function watchGrade(k) {
  watchPanel(p.r.watchMark, k);
}
function watchIntel() {
  const v = p.r.watchMark;
  let s =
    watchBadge(watchStages[v]) +
    "<h3>敵情</h3>" +
    [
      "普通敵兵。",
      "移動特別快，沿途建寒晶柱。",
      "連弩只打到四成，雷電無視甲冑。",
      "投石機無法擊中，怕連弩。",
      "定時回復附近士卒氣血。",
      "唔易被拖慢，入城一次扣四點城防。",
    ]
      .map((tip, i) =>
        row(
          '<div class="goodRow">' +
            atlasSprite("fortUnit0", i, "waresIcon") +
            "<div><b>" +
            watchSoldiers[i][0] +
            "</b><br><small>" +
            tip +
            "</small></div></div>",
          "扣 " + watchSoldiers[i][3] + " 點",
        ),
      )
      .join("");
  modal(
    "watchInfo",
    "入侵敵軍",
    s,
    btn("要訣", "watchGuide()") + btn("守關", "watchPanel()", true),
  );
}
function watchForge() {
  const r = p.r;
  let s =
    '<div class="atlasIntro">精鐵 ' +
    num(r.watchRivets) +
    "　·　守住烽臺就有，每一場都可以攞。</div>";
  s += watchTowers
    .map(([name, , , d, , hint], i) => {
      const q = r.watchHeights[i],
        cost = 3 + q * 2;
      return row(
        '<div class="goodRow">' +
          atlasSprite("fortTower0", i, "waresIcon") +
          "<div><b>" +
          name +
          " " +
          q +
          " / 12</b><br><small>" +
          hint +
          "<br>每階" +
          (i === 3
            ? "增傷多兩個百分點"
            : i === 5
              ? "修理冷卻快半秒"
              : "傷害 +6%") +
          "</small></div></div>",
        btn(
          q >= 12 ? "已滿" : cost + " 精鐵",
          "watchTrain(" + i + ")",
          false,
          q >= 12 || r.watchRivets < cost,
        ),
      );
    })
    .join("");
  s +=
    "<h3>行軍令</h3>" +
    ["火牛 · 威力 +10%", "援軍 · 阻敵多半秒", "備糧 · 開場多 10 軍資"]
      .map((t, i) => {
        const a = r.watchTactics[i],
          c = 5 + 3 * a;
        return row(
          t + "　" + a + " / 10",
          btn(
            a >= 10 ? "已滿" : c + " 精鐵",
            "watchTrain(" + (6 + i) + ")",
            false,
            a >= 10 || r.watchRivets < c,
          ),
        );
      })
      .join("");
  modal(
    "watchForge",
    "守關工坊",
    s,
    btn("敵情", "watchIntel()") + btn("守關", "watchPanel()", true),
  );
}
function watchTrain(i) {
  const r = p.r,
    a = i < 6 ? r.watchHeights : r.watchTactics,
    j = i % 6,
    v = a[j],
    cost = i < 6 ? 3 + v * 2 : 5 + v * 3;
  if (v == null || v >= (i < 6 ? 12 : 10) || r.watchRivets < cost) return;
  r.watchRivets -= cost;
  a[j]++;
  save();
  watchForge();
}

function watchFinish(win) {
  const a = W.watch,
    r = p.r;
  if (!a || a.closed) return;
  a.closed = true;
  W.clear = true;
  let id = a.k * 12 + a.i,
    h = a.h,
    first = !r.watchWins[id],
    stars = win ? 1 + (a.hp >= 12 ? 1 : 0) + (a.hp === a.start ? 1 : 0) : 0;
  const best = r.watchStars[id],
    sc = Math.max(
      0,
      Math.ceil(
        a.hp * 230 +
          a.won * 47 +
          a.coins +
          a.bonus +
          a.down * 850 +
          (win ? 360 - a.t : 0),
      ),
    );
  let s =
    watchBadge(h) +
    row(
      "擊退 " + a.won + " 人　·　" + Math.ceil(a.t) + " 秒",
      "城防 " + Math.max(0, a.hp) + " / " + a.start,
    ) +
    row(
      "第 " + a.stage + " / " + a.cap + " 波 · " + sc + " 分",
      "★".repeat(stars) + "☆".repeat(3 - stars),
    );
  if (a.trial) s += "<p>本場係試守，唔扣物資。正式守住烽臺先會結算戰利品。</p>";
  else {
    r.watchRun++;
    if (win) {
      const ingot =
        6 + a.k * 3 + stars + Number(first) * 6 + Math.max(0, stars - best) * 2;
      const lv = 4 + 2 * a.k + (first ? 4 : 0) + (stars === 3 ? 1 : 0);
      r.watchRivets += ingot;
      r.watchScore[id] = Math.max(sc, r.watchScore[id]);
      r.watchWins[id]++;
      r.watchStars[id] = Math.max(stars, best);
      r.warCash += 4 + a.k;
      r.tigers += 2 + a.k;
      r.watchHistory[a.k]++;
      record("watch");
      grantLevels(lv);
      s += row(
        (first ? "首次過關　" : "") +
          "精鐵 " +
          ingot +
          "　·　軍餉 " +
          (4 + a.k),
        "虎符 " + (2 + a.k) + "　·　升 " + lv + " 級",
      );
    } else {
      const n = Math.min(3, Math.floor(a.won / 16));
      r.watchRivets += n;
      s +=
        "<p>守軍帶返 " +
        n +
        " 份精鐵。" +
        h.hint +
        "　敵將入城會即時落敗。</p>";
    }
  }
  tone(370, win ? 992 : 89, 0.49);
  save();
  const next = win && !a.trial && a.i < 11 && watchOpen(a.i + 1, a.k);
  modal(
    "watchResult",
    win ? "烽火不熄" : "守關失利",
    s,
    btn("回江湖", "watchLeave()") +
      btn("關隘", "watchLeave(true)") +
      (next
        ? btn("下一關", "watchNext(" + (a.i + 1) + "," + a.k + ")", true)
        : btn("再守一場", "watchStart(" + a.auto + ")", true)),
    false,
  );
}
function watchNext(i, k) {
  watchLeave();
  watchPanel(i, k);
}
function watchGuide(running = false) {
  let body =
    "<p>敵兵沿路線衝向城門。開波前揀一款守塔，再點地面嘅「＋」建塔。點起好嘅塔升級或者拆走，開局前拆塔退足軍資。守住全部波數就贏。城防不足或者敵將入城就會失守。<br>每場勝利攞一星，剩十二點城防有多一星，結算時城防滿晒再加一星。<br>1 至 6 揀塔　·　U 升級　·　空白鍵迎戰　·　A 交畀軍師　·　F 加速。點敵人集火，Q 火牛掃全場、E 派援軍拖住最前面嘅敵兵，集火時改為支援你揀嘅目標。軍師會自動起塔同出招，揀塔可以接管。<br>城防、軍資每場重置。精鐵帶返守關工坊，永久提升守塔同軍令。</p>" +
    watchTowers
      .map(([name, cost, , , time, hint], i) =>
        row(
          '<div class="goodRow">' +
            atlasSprite("fortTower0", i, "waresIcon") +
            "<div><b>" +
            name +
            "</b><br><small>" +
            hint +
            "</small></div></div>",
          cost + " 軍資",
        ),
      )
      .join("");
  modal(
    "watchHelp",
    "守關要訣",
    body,
    running
      ? btn("撤退", "watchLeave(true)") + btn("繼續守關", "closePanel()", true)
      : btn("返回", "watchPanel()", true),
    !running,
  );
}
