"use strict";
// Routes change the sky, the hazards and the guardian's attack pattern.
// All riders unlock through play. An equipped mount is restored on landing.
const airRoads = [
  [
    "丹霞早渡",
    "金翅天鯉",
    "碧水飛劍",
    "三道水箭會散開，瞄準空隙。",
    "萬劍",
    "飛劍傷害加兩成。",
    "#75efdf",
  ],
  [
    "月下雁門",
    "玉輪靈兔",
    "乘雲白鶴",
    "月輪去到你左邊會折返，避開舊路。",
    "風羽",
    "升降加快，附近嘅補給品會飛過嚟。",
    "#e5cfff",
  ],
  [
    "霧雪天池",
    "寒霜鴞王",
    "冰輪天盤",
    "雪崩前會有一條線閃光，行開再出手。",
    "冰心",
    "飛行護盾持續多一秒。",
    "#abe7ff",
  ],
  [
    "赤雲爐",
    "焚天雙鷲",
    "流焰赤鳳",
    "雙鷲連續噴火球，爆開之前飛走。",
    "燎原",
    "普攻每三次多一對火箭。",
    "#ff9b76",
  ],
  [
    "碧海懸宮",
    "浮島玄龜",
    "游天青龍",
    "龜甲減傷，打破上下兩塊玉先打真身。",
    "天雨",
    "每拾五粒星晶補 9 點耐久。",
    "#93ffb5",
  ],
  [
    "天河盡處",
    "天河龍君",
    "浮光蓮舟",
    "先避開雷網，龍君會衝過左邊，飛高飛低閃開。",
    "九霄",
    "萬劍訣消耗少兩粒星晶。",
    "#ffe591",
  ],
].map(([name, boss, ride, hint, skill, passive, color], i) => ({
  i,
  name,
  boss,
  ride,
  hint,
  skill,
  passive,
  color,
  art: "windMap" + Math.floor(i / 2),
}));
const airTrials = ["穿雲", "追星", "破霄"];
function airDefaults() {
  return {
    airMap: 0,
    airMode: 0,
    airMount: 0,
    airAuto: true,
    airWins: Array(18).fill(0),
    airBest: Array(18).fill(0),
    airStars: Array(18).fill(0),
    airRecord: Array(6).fill(0),
    airRides: [1, 0, 0, 0, 0, 0],
    airPicks: 0,
    airAttempts: 0,
    airDust: 0,
    airGear: [0, 0, 0],
    stepMaster: 0,
    stepTimes: 0,
    airEnabled: false,
  };
}
function readAir(r) {
  r.airMap = Math.min(5, r.airMap);
  r.airMode = Math.min(2, r.airMode);
  r.airMount = Math.min(5, r.airMount);
  r.airRides[0] = 1;
  if (!r.airRides[r.airMount]) r.airMount = 0;
  r.stepMaster = Math.min(r.stepMaster, 12);
  r.airGear = r.airGear.slice(0, 3).map((n) => Math.min(12, n));
}
function windAllowed() {
  return (
    [
      "town",
      "wild",
      "tower",
      "arena",
      "guild",
      "dungeon",
      "march",
      "omen",
      "sanctum",
    ].includes(W.type) &&
    !W.clear &&
    !(W.dead > 0)
  );
}
function inAir() {
  return p.lv >= 8 && p.r.airEnabled && windAllowed();
}
function airFactor() {
  return inAir() ? 1.11 + p.r.airGear[1] * 0.012 : 1;
}
function breezeReady() {
  return windAllowed() && p.lv >= 8 && !W.jump && !W.stepLeft && !menu;
}
function leapTo(point = null) {
  if (!breezeReady()) return;
  const h = W.hero,
    r = p.r;
  let dx =
      +(keys.has("d") || keys.has("arrowright")) -
      +(keys.has("a") || keys.has("arrowleft")),
    dy =
      +(keys.has("s") || keys.has("arrowdown")) -
      +(keys.has("w") || keys.has("arrowup"));
  const target = point || W.to;
  if (target && (point || (!dx && !dy))) {
    dx = target.x - h.x;
    dy = target.y - h.y;
  }
  if (!dx && !dy) dx = h.face || 1;
  const length = Math.hypot(dx, dy),
    dist = Math.min(
      target && (!keys.size || point) ? length : 1e6,
      262 + r.stepMaster * 8,
    );
  let tx = clamp(h.x + (dx / length) * dist, 183, 2110),
    ty = clamp(h.y + (dy / length) * dist, 281, 1072);
  if (Math.hypot(tx - h.x, ty - h.y) < 28) {
    if (target) return;
    tx = clamp(h.x - (dx / length) * dist, 183, 2110);
    ty = clamp(h.y - (dy / length) * dist, 281, 1072);
  }
  W.jump = { sx: h.x, sy: h.y, tx, ty, t: 0, lift: 0 };
  W.stepLeft = 5.4 - r.stepMaster * 0.16;
  W.manual = 0.65;
  W.guide = null;
  W.target = W.gather = W.to = null;
  r.stepTimes++;
  fxW("halo", h.x, h.y, { r: 108, c: "#afffec" }, 0.38);
  tone(380, 931, 0.25, 0.034);
}
function airLeap(dt) {
  const a = W.jump;
  if (!a) return false;
  const h = W.hero,
    frac = clamp((a.t += dt) / 0.36, 0, 1),
    q = 1 - (1 - frac) ** 2;
  h.x = a.sx + (a.tx - a.sx) * q;
  h.y = a.sy + (a.ty - a.sy) * q;
  h.face = a.tx >= a.sx ? 1 : -1;
  a.lift = Math.sin(Math.PI * frac) * 92;
  if (frac >= 1) {
    W.jump = null;
    fxW("halo", h.x, h.y, { r: 96, c: "#bcf5ff" }, 0.29);
  }
  return true;
}
function drawLeap() {
  const a = W.jump;
  if (!a) return;
  c.save();
  c.lineCap = "round";
  for (let j = -1; j <= 1; j++) {
    c.strokeStyle = j ? "#5ee9ff75" : "#e2feffee";
    c.lineWidth = j ? 2 : 4;
    c.beginPath();
    const f = clamp(a.t / 0.36, 0, 1);
    for (let i = 0; i < 10; i++) {
      const t = f * (i / 9),
        q = 1 - (1 - t) ** 2;
      c.lineTo(
        a.sx + (a.tx - a.sx) * q,
        a.sy + (a.ty - a.sy) * q - 24 - (94 + 15 * j) * Math.sin(Math.PI * t),
      );
    }
    c.stroke();
  }
  c.restore();
}
function airCard(h) {
  return (
    '<div class="farBattle" style="--land:' +
    artURL(h.art) +
    ";--side:" +
    (h.i % 2 ? "100%" : "0%") +
    ";--light:" +
    h.color +
    '"><div class="farBackdrop"></div>' +
    atlasSprite("skyBeast0", h.i, "farSprite") +
    '<div class="farTitle"><small>第 ' +
    (h.i + 1) +
    " 航道</small><b>" +
    h.name +
    "</b><span>" +
    h.boss +
    "</span></div></div>"
  );
}
function skyOpen(i, tier = 0) {
  const w = p.r.airWins;
  return (
    i >= 0 &&
    i < 6 &&
    tier >= 0 &&
    tier <= 2 &&
    (!i || w[i - 1]) &&
    (!tier || w[(tier - 1) * 6 + i] > 0)
  );
}
function skyMap(i = p.r.airMap, tier = p.r.airMode) {
  const r = p.r,
    h = airRoads[i];
  if (!h || !airTrials[tier]) return;
  r.airMap = i;
  r.airMode = tier;
  const can = skyOpen(i, tier),
    j = i + tier * 6,
    prior = tier ? h.name + " · " + airTrials[tier - 1] : airRoads[i - 1]?.name;
  if (menu !== "skyMap") menu = "switch";
  let s =
    '<div class="chartRoute">' +
    airRoads
      .map(
        (v, k) =>
          '<button class="' +
          (k === i ? "on" : "") +
          '" onclick="skyMap(' +
          k +
          "," +
          tier +
          ')">' +
          v.name +
          "<small>" +
          (r.airWins[k + tier * 6]
            ? "已過關"
            : skyOpen(k, tier)
              ? "可以出發"
              : "可試飛") +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    airCard(h) +
    atlasTabs(airTrials, tier, "skySetMode") +
    "<p>" +
    h.hint +
    "<br>先避過沿途障礙，擊退守關靈獸。三個功勳目標分別係過關、拾齊 " +
    skyStarGoal(i, tier) +
    " 粒星晶同保留六成耐久。</p>" +
    row(
      (can
        ? "已通關 " + r.airWins[j] + " 次　·　最佳 " + r.airBest[j] + " 分"
        : "先通過 " + prior) +
        "<br><small>功勳 " +
        r.airStars[j] +
        " / 3　·　" +
        (!tier && i ? "首勝得「" + h.ride + "」" : "首勝額外獎勵 4 星砂") +
        "</small>",
      btn("玩法", "skyHelp()"),
    ) +
    row(
      '<div class="goodRow">' +
        atlasSprite("flyer0", r.airMount, "waresIcon") +
        "<div><b>" +
        airRoads[r.airMount].ride +
        "</b><br><small>可用星砂 " +
        num(r.airDust) +
        "　·　" +
        airRoads[r.airMount].passive +
        "</small></div></div>",
      btn("御劍台", "swordHall()"),
    );
  modal(
    "skyMap",
    "雲上六關",
    s,
    btn("御劍台", "swordHall()") +
      btn(can ? "自動試闖" : "自動試飛", "skyStart(true)") +
      btn(can ? "親自操縱" : "免費試飛", "skyStart(false)", true),
  );
}
function skySetMode(k) {
  skyMap(p.r.airMap, k);
}
function skyStarGoal(i, k) {
  return [
    [17, 21, 23, 27, 33, 35],
    [30, 37, 41, 46, 52, 55],
    [46, 53, 60, 63, 75, 80],
  ][k][i];
}
function skyHelp(active = false) {
  modal(
    "skyHelp",
    "雲上六關 · 操縱",
    "<p>按住方向鍵、WASD，或者用手指拖住畫面移動。飛行時會向右自動發射飛劍。靠近星晶、藍色靈液、紅燈籠收集。用 Q 護體，E 穿雲衝過障礙，R 萬劍訣消耗 5 粒星晶攻擊全場。空白鍵切換自動飛行，Esc 暫停。<br>紅燈籠可以加強攻擊，靈液修補耐久。避開暗礁、黑雲、戰鳶同靈獸嘅招式。過關解鎖新坐騎、下一關同原航道更高難度。坐騎絕招只喺空戰生效。試飛可練習，冇正式獎勵。<br>自動會幫忙應付普通關卡，高難度要睇準時機自行避招。</p>",
    active
      ? btn("退出", "skyExit(true)") + btn("繼續", "closePanel()", true)
      : btn("返回", "skyMap()", true),
    !active,
  );
}
function swordHall() {
  const r = p.r;
  let body =
    '<div class="atlasIntro">已收集 ' +
    r.airRides.filter(Boolean).length +
    " / 6　·　星砂 " +
    num(r.airDust) +
    "　·　軍餉 " +
    num(r.warCash) +
    "</div>" +
    '<div class="relicBook">' +
    airRoads
      .map(
        (h) =>
          '<button class="' +
          (h.i === r.airMount ? "known" : "") +
          '" style="--light:' +
          h.color +
          '" onclick="rideOn(' +
          h.i +
          ')">' +
          atlasSprite("flyer0", h.i, "icon") +
          "<b>" +
          h.ride +
          "</b><small>" +
          (h.i === r.airMount
            ? "使用中"
            : r.airRides[h.i]
              ? "換乘"
              : "去闖關") +
          "</small><small>" +
          h.skill +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>" +
        airRoads[r.airMount].skill +
        "</b>　" +
        airRoads[r.airMount].passive,
      btn("雲上六關", "skyMap()", true),
    ) +
    row(
      "野外御劍 · 移速 +" + Math.round((airFactorForDisplay() - 1) * 100) + "%",
      btn(
        r.airEnabled ? "落地" : p.lv >= 8 ? "起飛" : "Lv.8",
        "switchAir()",
        false,
        p.lv < 8 && !r.airEnabled,
      ),
    ) +
    "<p>Lv.8 可喺村鎮、獵場同一般副本御劍。飛行時顯示御劍外觀同加速，落地後原有裝扮同座騎會回復。<br>輕功唔需要起飛。按方向加 Shift 或 V、撳「輕功」、或者喺地面連撳兩次。騰空可以避開攻擊。</p>" +
    row(
      "輕功　" +
        r.stepMaster +
        " / 12　·　用過 " +
        r.stepTimes +
        " 次<br><small>" +
        (262 + r.stepMaster * 8) +
        " 步　·　冷卻 " +
        (5.4 - 0.16 * r.stepMaster).toFixed(1) +
        " 秒</small>",
      btn(
        "修習",
        "refineAir(3)",
        false,
        r.stepMaster >= 12 || r.airDust < airPrice(3),
      ),
    ) +
    ["飛劍傷害 +6%", "飛行速度 +1.2%", "空戰耐久 +6"]
      .map((n, j) =>
        row(
          n + "　·　" + r.airGear[j] + " / 12",
          btn(
            r.airGear[j] === 12 ? "已滿" : airPrice(j) + " 星砂",
            "refineAir(" + j + ")",
            false,
            r.airGear[j] >= 12 || r.airDust < airPrice(j),
          ),
        ),
      )
      .join("") +
    "<p>雲上六關有星砂。修習輕功需要 " +
    (r.stepMaster === 12 ? "嘅星砂已經齊晒" : airPrice(3) + " 星砂") +
    "。</p>";
  modal(
    "swordHall",
    "御劍台",
    body,
    btn("夥伴", "worldPanel('team')") + btn("雲上六關", "skyMap()", true),
  );
}
function airFactorForDisplay() {
  return 1.11 + p.r.airGear[1] * 0.012;
}
function refineAir(k) {
  const r = p.r,
    price = airPrice(k),
    s = k === 3 ? r.stepMaster : r.airGear[k];
  if (!Number.isInteger(s) || s >= 12 || r.airDust < price) return;
  r.airDust -= price;
  if (k === 3) r.stepMaster++;
  else r.airGear[k]++;
  save();
  swordHall();
}
function airPrice(k) {
  return 4 + 2 * (k === 3 ? p.r.stepMaster : p.r.airGear[k]);
}
function rideOn(i) {
  const r = p.r;
  if (!r.airRides[i]) return skyMap(i, 0);
  r.airMount = i;
  save();
  swordHall();
}
function switchAir() {
  const r = p.r;
  if (p.lv < 8 && !r.airEnabled) return;
  r.airEnabled = !r.airEnabled;
  save();
  worldArt("flyer0");
  swordHall();
}
