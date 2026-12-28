"use strict";
// The imperial heartland consists of 61 connected counties. Static geometry is
// shared, but every new war redraws the capitals, battlefields and initial fiefs.
const marchBookData = [
  [
    "飛瀑棧道",
    "紙傘郎君",
    "碧水傘",
    "千傘穿雲",
    "向兩旁讓開三道扇形傘刃。",
    "出兵先鋒定期發射迴旋刃。",
  ],
  [
    "沉鐘禪寺",
    "銅身上人",
    "迦陵鐘",
    "百步鳴鐘",
    "跳入內圈或者行出鐘聲範圍。",
    "回春同時保護附近軍士。",
  ],
  [
    "玉璧渡",
    "走蛟浪將",
    "候潮螺",
    "逆浪衝陣",
    "潮水橫掃戰場，沿住金色缺口行。",
    "召援多派八個兵。",
  ],
  [
    "九繡臺",
    "紅妝槍魁",
    "赤鸞旗",
    "金針飛渡",
    "交錯四條絲帶，企喺格仔之間。",
    "每斬五十人擂一次鼓，士氣增加。",
  ],
  [
    "絕雲門",
    "白鷹王",
    "霜翎扣",
    "長空俯衝",
    "連續兩次標記你嘅位置，見到紅線即刻走。",
    "萬箭攻擊範圍增加。",
  ],
  [
    "鹿鳴苑",
    "蒼角侯",
    "百獸角",
    "獵場分身",
    "帶金環嘅係真身，打破兩個幻影會暈住本體。",
    "定時召喚一隊精兵。",
  ],
  [
    "流金沙關",
    "鳴沙娘子",
    "琉璃沙壺",
    "沉沙陷陣",
    "揀冇流沙嘅地方落腳，避開減速。",
    "對敵將傷害額外增加。",
  ],
  [
    "青瓷古窯",
    "玄青窯主",
    "青花獅符",
    "窯火連營",
    "兩排爐火夾擊，佔住未起火嘅路。",
    "軍士出陣氣血提升。",
  ],
  [
    "戰舟塢",
    "破艦都督",
    "赤輪舟",
    "江火伏砲",
    "炮彈會沿住船板滾動，橫向走避。",
    "前鋒衝入人群會有護盾。",
  ],
  [
    "八門山城",
    "八門軍師",
    "玄武盤",
    "轉盤八陣",
    "八支旗會一齊轉，將落定嘅旗陣避開。",
    "提升佔領同拆城效率。",
  ],
  [
    "暮雪行宮",
    "斷雁太傅",
    "流冰箋",
    "風雪封關",
    "按次序踏入暖光，避開冰風。",
    "擂鼓期間定時治療。",
  ],
  [
    "丹鳳御街",
    "九麟天將",
    "鳳鳴御印",
    "金麟焚城",
    "先避開十字，跟住走出鳳火爆發點。",
    "主將危急時回復氣血，每場一次。",
  ],
].map(([name, boss, drop, move, hint, gift], i) => ({
  name,
  boss,
  drop,
  move,
  hint,
  gift,
  i,
  art: "marchfield" + Math.floor(i / 2),
}));
const campaignGoals = [
  ["河山初定", "打通十座相連城池，奪取皇城。", 10, 1],
  ["合縱連橫", "版圖連成十八城，包括皇城同五國都城。", 18, 5],
  ["天下歸心", "連通四十城，拿下皇城同十國都城。", 40, 10],
];
const lineMissions = [
  ["燃烽", "搶先點亮南北兩座烽火臺，打開山路。"],
  ["護關", "守住中軍大營，攔低四輪偷襲營門嘅火兵。"],
  ["衝車", "貼住衝車護送。敵兵靠近會拖慢行軍，撞穿右方城門就破陣。"],
  ["斷糧", "截住由右邊逃向左邊嘅三輛糧車，唔可以放走兩輛。"],
  ["擒將", "追擊三隊騎兵，擊敗帶領佢哋嘅三名偏將。"],
  ["破陣", "敵軍三路列陣，順住金光次序破三面陣旗。"],
];
const warVillage = [
  ["烽臺", "每級減少敵軍搶城成功率，滿級免受偷襲，並保護相連友城。"],
  ["軍戶", "每級可增加兩名援軍，最多加三十人。"],
  ["屯田", "每回合每級多收一份軍糧，最多十五份。"],
  ["商埠", "每回合每級加 14,000 銅錢，每三級加一份軍餉。"],
];
const warPolicies = [
  ["鋒矢", "主將傷害加 24%，軍士氣血減 12%。"],
  ["雁行", "援軍加 16 人，軍士攻擊加 18%。"],
  ["長蛇", "走快兩成，奪旗、行車加快四成。"],
  ["偃月", "受到軍陣傷害減 26%，營門同衝車更加耐打。"],
];
const warCells = (() => {
  const a = [];
  for (let s = -4; s <= 4; s++)
    for (let q = -4; q <= 4; q++) {
      const d = Math.max(Math.abs(s), Math.abs(q), Math.abs(q + s));
      if (d > 4) continue;
      const i = a.length,
        x = Math.sqrt(3) * (q + s * 0.5),
        y = s * 1.5;
      a.push({ i, q, s, d, x, y, edge: [], angle: Math.atan2(y, x) });
    }
  for (let b of a)
    b.edge = a
      .filter(
        (t) =>
          Math.max(
            Math.abs(b.s - t.s),
            Math.abs(b.q - t.q),
            Math.abs(b.q + b.s - t.q - t.s),
          ) === 1,
      )
      .map((t) => t.i);
  return a;
})();
const warBelt = warCells
  .filter((v) => v.d === 4)
  .sort((a, b) => a.angle - b.angle);
const warCentral = warCells.find((v) => !v.d).i;
const cityNames =
  "西風 靈犀 磐石 柳港 暮雲 龍山 玉嶺 白石 陵安 常平 玄壺 大澤 明沙 雲夢 承嶺 棠林 棲梧 海州 龍漕 丹丘 雁林 黎川 白原 平荊 建德 永寧 越江 金陵 漢陽 安平 皇城 望京 臨山 嘉谷 宿錦 雙橋 幽谷 飛鴻 白鹿 建昌 盧城 崇山 雲麓 安泰 柳州 建元 山陰 棋山 靈溪 直沽 涼原 清水 鶴洲 破浪 會稽 廣陵 定陽 昇州 東武 日南 鳳山".split(
    " ",
  );
function theaterDefaults() {
  return {
    eastSeed: 0,
    eastYear: 0,
    eastGoal: 0,
    eastOrigin: 0,
    eastSelected: 0,
    eastStance: 1,
    eastTier: 0,
    eastCleared: false,
    eastFood: 0,
    eastBattle: 0,
    eastGrand: 0,
    eastLost: 0,
    eastCap: Array(10).fill(0),
    eastOwner: Array(61).fill(0),
    eastPlace: Array(61).fill(0),
    eastKeep: Array(61).fill(0),
    eastPlan: Array(61).fill(0),
    eastUntil: Array(61).fill(0),
    eastNews: Array(60).fill(0),
    eastState: 0,
    eastNext: 0,
    eastFav: 0,
    eastWins: [0, 0, 0],
    eastCrown: 0,
    eastGift: 0,
    eastEarn: [0, 0, 0],
    fieldDown: Array(36).fill(0),
    fieldBest: Array(36).fill(0),
    fieldDrop: Array(12).fill(0),
    fieldPurity: Array(12).fill(0),
    fieldPolish: Array(12).fill(0),
    fieldPoints: 0,
    fieldEquipped: [0, 0],
    fieldPlans: 0,
  };
}
function readTheater(r) {
  r.eastTier = Math.min(r.eastTier, 2);
  r.eastGoal = Math.min(r.eastGoal, 2);
  r.eastStance = Math.min(r.eastStance, 3);
  r.eastSelected = Math.min(r.eastSelected, 60);
  r.eastOrigin = Math.min(9, r.eastOrigin);
  r.fieldPurity = r.fieldPurity.slice(0, 12).map((x) => Math.min(6, x));
  r.fieldPolish = r.fieldPolish.slice(0, 12).map((x) => Math.min(15, x));
  r.fieldEquipped = r.fieldEquipped
    .slice(0, 2)
    .map((x) => (x <= 12 && r.fieldPurity[x - 1] ? x : 0));
  if (r.fieldEquipped[1] === r.fieldEquipped[0]) r.fieldEquipped[1] = 0;
  if (!r.eastSeed) return;
  if (
    new Set(r.eastCap).size !== 10 ||
    r.eastCap.length !== 10 ||
    !r.eastCap.every((i) => warCells[i]?.d === 4) ||
    r.eastPlace.some((x) => x > 11) ||
    r.eastOwner.some((x) => x > 10) ||
    r.eastPlan.some((x) => x > 5)
  ) {
    r.eastSeed = 0;
    return;
  }
  for (let tag of [
    "eastPlace",
    "eastOwner",
    "eastPlan",
    "eastKeep",
    "eastUntil",
  ])
    r[tag] = r[tag].slice(0, 61);
  r.eastKeep = r.eastKeep.map((u) => Math.min(u, 12));
  r.eastOwner[r.eastCap[r.eastOrigin]] = r.eastOrigin + 1;
}
function warCellName(i, r = p.r) {
  let j = r.eastCap.indexOf(i);
  return !r.eastSeed || j < 0 ? cityNames[i] : states[j].city;
}
function warMySide(r = p.r) {
  return r.eastOrigin + 1;
}
function linkedGates(r = p.r, side = warMySide(r)) {
  if (!r.eastSeed || (!r.eastCap[side - 1] && r.eastCap[side - 1] !== 0))
    return [];
  let start = r.eastCap[side - 1];
  if (r.eastOwner[start] !== side) return [];
  let cells = [start],
    seen = new Set(cells);
  for (let i of cells)
    for (let n of warCells[i].edge) {
      if (seen.has(n) || r.eastOwner[n] !== side) continue;
      seen.add(n);
      cells.push(n);
    }
  return cells;
}
function borderTargets(r = p.r, side = warMySide(r)) {
  const now = linkedGates(r, side),
    goals = new Set();
  for (let j of now)
    for (let k of warCells[j].edge) if (r.eastOwner[k] !== side) goals.add(k);
  return [...goals];
}
function eastBrief(r = p.r) {
  const list = linkedGates(r),
    towns = r.eastCap.filter((j) => list.includes(j)),
    goal = campaignGoals[r.eastGoal],
    king = list.includes(warCentral);
  return {
    list,
    towns,
    goal,
    king,
    won: list.length >= goal[2] && towns.length >= goal[3] && king,
  };
}
async function theaterStart(k = 0) {
  const r = p.r;
  if (!campaignGoals[k] || game) return;
  if (
    r.eastSeed &&
    !await ask80(
      "重新開局會重畫戰圖、清除今局城池同建築。所有兵符、榮譽、人物裝備同已領戰利品會保留。確定重新開局？",
    )
  )
    return;
  r.eastSeed = 1 + Math.floor(Math.random() * 1700031);
  setupTerritory(r, k, r.eastSeed);
  save();
  warAtlas();
}
function setupTerritory(r, k, seed) {
  r.eastGoal = k;
  r.eastYear = 0;
  r.eastSeed = seed;
  r.eastOrigin = r.origin;
  r.eastFood = 0;
  r.eastGrand = 0;
  r.eastState = 0;
  r.eastCleared = false;
  for (let a of ["eastKeep", "eastOwner", "eastUntil", "eastNews", "eastEarn"])
    r[a].fill(0);
  let z = 20,
    roll = (n) => Math.floor(n * seaRandom(seed, z++));
  const tiles = Array.from({ length: 60 }, (_, i) => i % 12);
  for (let i = tiles.length - 1; i > 0; i--) {
    let j = roll(i + 1);
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }
  for (let c of warCells) {
    r.eastPlace[c.i] = c.d ? tiles.pop() : 11;
    r.eastPlan[c.i] = roll(6);
  }
  const start = roll(24);
  for (let i = 0; i < 10; i++) {
    const j = warBelt[(Math.floor(i * 2.4) + start) % 24].i;
    r.eastCap[i] = j;
    r.eastOwner[j] = i + 1;
  }
  for (let i = 0; i < 10; i++) {
    const arr = warCells[r.eastCap[i]].edge.filter(
      (v) => !r.eastOwner[v] && warCells[v].d < 4,
    );
    if (arr.length) r.eastOwner[arr[roll(arr.length)]] = i + 1;
  }
  r.eastSelected = adviseGate(r);
}
function warCost(i, l) {
  return Math.floor([14500, 23000, 15000, 72000][i] * [1, 7, 32][l]);
}
function gateStructures(i, r = p.r) {
  const j = r.eastKeep[i];
  return [j ? Math.floor((j - 1) / 3) : -1, j ? ((j - 1) % 3) + 1 : 0];
}
function warTownCount(r = p.r) {
  const a = [0, 0, 0, 0];
  for (let i of linkedGates(r)) {
    const [j, n] = gateStructures(i, r);
    if (n) a[j] += n;
  }
  return a;
}
function warWorks(j, k) {
  const r = p.r;
  if (!warVillage[k] || !r.eastSeed || r.eastOwner[j] !== warMySide()) return;
  const [i, l] = gateStructures(j);
  if ((i >= 0 && i !== k) || l >= 3) return;
  const fee = warCost(k, l);
  if (p.cash < fee) return toast("銅錢唔夠");
  p.cash -= fee;
  r.eastKeep[j] = k * 3 + 1 + l;
  save();
  warGovernor(j);
}
async function warRaze(j) {
  const r = p.r;
  if (
    !r.eastSeed ||
    r.eastOwner[j] !== warMySide() ||
    !r.eastKeep[j] ||
    !await ask80("拆除" + warCellName(j) + "嘅設施？建設費唔退還。")
  )
    return;
  r.eastKeep[j] = 0;
  save();
  warGovernor(j);
}
function gateShield(i, r = p.r) {
  if (!r.eastSeed || r.eastOwner[i] !== warMySide(r)) return 0;
  if (r.eastYear < r.eastUntil[i] || i === warCentral || r.eastCap.includes(i))
    return 1;
  const direct = r.eastKeep[i];
  if (direct === 3) return 1;
  let value = direct <= 2 ? direct * 0.3 : 0;
  for (let j of warCells[i].edge)
    if (r.eastOwner[j] === warMySide(r) && r.eastKeep[j] === 3) value += 0.24;
  return Math.min(1, value);
}
function adviseGate(r = p.r) {
  if (!r.eastSeed) return 0;
  let a = eastBrief(r),
    targets = borderTargets(r);
  if (!targets.length) return r.eastCap[r.eastOrigin];
  const open = r.eastCap.filter((j) => !a.towns.includes(j));
  const score = (i) => {
    const c = warCells[i],
      dist = open.length
        ? Math.min(
            ...open.map((n) => {
              const b = warCells[n],
                x = c.q - b.q,
                y = c.s - b.s;
              return Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y));
            }),
          )
        : 0;
    const aid = c.edge.filter(
      (v) => r.eastOwner[v] === warMySide(r) && !a.list.includes(v),
    ).length;
    return (
      (i === warCentral ? 100 : 0) +
      (open.includes(i) ? 44 : 0) +
      (a.king ? (open.length ? 16 - dist * 5 : 0) : 24 - c.d * 9) +
      aid * 36 +
      (!r.fieldPurity[r.eastPlace[i]] ? 6 : 0) +
      (r.eastOwner[i] ? 1 : 0)
    );
  };
  return targets.sort((i, j) => score(j) - score(i) || i - j)[0];
}
// Opposing states make one move each on a rotating timetable. The player's
// home and captured capitals stay safe. Provinces can be isolated and recovered.
function warLedger(i, from, to, r = p.r) {
  r.eastNews = [r.eastYear, i + 1, from, to, ...r.eastNews.slice(0, 56)];
}
function campaignTurn(j, won, r = p.r) {
  if (!r.eastSeed || !warCells[j]) return false;
  const side = warMySide(r),
    before = r.eastOwner[j];
  r.eastYear++;
  if (won) {
    warLedger(j, before, side, r);
    r.eastOwner[j] = side;
    r.eastUntil[j] = r.eastYear + 3;
    r.eastKeep[j] = 0;
    r.eastGrand++;
  } else {
    r.eastLost++;
    warLedger(j, side, 0, r);
  }
  const m = r.eastYear,
    roll = (n) => seaRandom(r.eastSeed, m * 139 + n);
  let remaining = [1, 2, 3][r.eastGoal],
    took = 0;
  for (let step = 0; step < 10 && remaining; step++) {
    const enemy = ((step + m * 3 + r.eastSeed) % 10) + 1;
    if (enemy === side || r.eastOwner[r.eastCap[enemy - 1]] !== enemy) continue;
    const choices = borderTargets(r, enemy).filter(
      (x) => !r.eastCap.includes(x),
    );
    const targets = choices.filter(
      (x) =>
        r.eastOwner[x] !== side ||
        (!took &&
          won &&
          linkedGates(r, side).length >= 6 &&
          roll(91 + step) < [0.14, 0.26, 0.42][r.eastGoal] &&
          roll(101 + step) > gateShield(x, r)),
    );
    if (!targets.length) continue;
    const score = (n, y) =>
      n === warCentral
        ? 5
        : r.eastOwner[n] === side
          ? 4
          : !r.eastOwner[n]
            ? 2 + roll(y)
            : roll(y);
    let pos = targets.sort((a, b) => score(b, b) - score(a, a))[0],
      victim = r.eastOwner[pos];
    if (victim === side) took++;
    remaining--;
    warLedger(pos, victim, enemy, r);
    r.eastOwner[pos] = enemy;
    r.eastKeep[pos] = 0;
    r.eastUntil[pos] = 0;
  }
  const a = eastBrief(r);
  r.eastSelected = adviseGate(r);
  r.eastCrown = Math.max(r.eastCrown, a.list.length);
  const victory = won && a.won && !r.eastCleared;
  if (victory) {
    r.eastWins[r.eastGoal]++;
    r.eastCleared = true;
  }
  return victory;
}
function warDividend(win) {
  const r = p.r;
  if (!win) return [0, 0, 0];
  const b = warTownCount(),
    coins = 14000 * b[3],
    food = Math.min(15, b[2]),
    pay = Math.floor(b[3] / 3);
  p.cash += coins;
  r.warSupplies += food;
  r.warCash += pay;
  r.eastEarn[0] += coins;
  r.eastEarn[1] += food;
  r.eastEarn[2] += pay;
  return [coins, food, pay];
}
function frontOn(i, r = p.r) {
  return r.fieldEquipped.includes(i + 1) && !!r.fieldPurity[i];
}
function bannerStrength(r = p.r) {
  if (!r?.fieldEquipped) return 0;
  let n = 0;
  for (let i of r.fieldEquipped)
    if (i) n += r.fieldPurity[i - 1] * 0.012 + r.fieldPolish[i - 1] * 0.004;
  return n;
}
function bannerChoose(i, j) {
  const r = p.r;
  if (!r.fieldPurity[i] || ![0, 1].includes(j)) return;
  const other = 1 - j;
  if (r.fieldEquipped[other] === i + 1)
    r.fieldEquipped[other] = r.fieldEquipped[j];
  r.fieldEquipped[j] = i + 1;
  save();
  fieldTrophy(i);
  W.dirty = true;
}
function badgePrice(i) {
  const r = p.r,
    t = r.fieldPolish[i] || 0;
  return [65000 * (t + 1) * (t + 1), 1 + Math.floor(t / 3)];
}
function bannerPolish(i) {
  const r = p.r;
  if (!r.fieldPurity[i] || r.fieldPolish[i] >= 15) return;
  const [coin, stone] = badgePrice(i);
  if (r.fieldPoints < stone || p.cash < coin) return toast("銅錢或者印石唔夠");
  r.fieldPoints -= stone;
  p.cash -= coin;
  r.fieldPolish[i]++;
  save();
  fieldTrophy(i);
  W.dirty = true;
}
function rewardStandard(i, diff, t) {
  const r = p.r,
    idx = i + diff * 12;
  const grade = clamp(
    1 + diff + (t < 80 ? 1 : 0) + Math.floor(Math.random() * (2 + diff)),
    1,
    6,
  );
  const improved = grade > r.fieldPurity[i],
    first = !r.fieldDrop[i];
  r.fieldPurity[i] = Math.max(r.fieldPurity[i], grade);
  r.fieldDrop[i]++;
  r.fieldDown[idx]++;
  r.fieldPoints += 1 + diff + (improved ? 0 : 1);
  r.fieldBest[idx] = r.fieldBest[idx]
    ? Math.min(r.fieldBest[idx], Math.ceil(t))
    : Math.ceil(t);
  if (first && r.fieldEquipped.includes(0))
    r.fieldEquipped[r.fieldEquipped.indexOf(0)] = i + 1;
  return { grade, improved, first };
}
function challengeArmy(index, tier) {
  if (game || !marchBookData[index] || ![0, 1, 2].includes(tier)) return;
  rouseCampaign(index, 0, tier, true, (index + p.r.fieldPlans) % 6);
}
function leadArmy(j) {
  const r = p.r;
  if (game || !warCells[j] || !r.eastSeed || !borderTargets().includes(j))
    return;
  r.eastSelected = j;
  rouseCampaign(r.eastPlace[j], j, r.eastTier, false, r.eastPlan[j]);
}
function rouseCampaign(i, j, tier, practice, mission) {
  const r = p.r,
    h = marchBookData[i],
    mine = r.eastOrigin,
    side = r.eastOwner[j];
  let enemy = practice
    ? r.enemies
    : side > 0
      ? side - 1
      : (mine + 1 + (j % 9)) % 10;
  const title = (practice ? "演練" : warCellName(j)) + " · " + h.name;
  if (practice) r.fieldPlans++;
  camp(0);
  start(false, {
    kind: 5,
    town: j,
    enemy,
    title,
    scene: h.art,
    tier,
    lord: i,
    mission,
    practice,
  });
}
function resumeMap(detail = false) {
  const d = game?.grand;
  if (game) {
    home();
    returnWorld();
  }
  if (d?.practice) return fieldTrophy(d.lord);
  return warAtlas(detail ? d?.town : undefined);
}
