"use strict";
// World progression is stored inside the original save. Temporary combat targets never go into storage.
const zones = [
  ["桃溪村", 1, "village", [], 0, "村長等緊你，去東邊竹林追查失蹤嘅鏢隊。"],
  [
    "翠竹林",
    1,
    "meadow",
    [0, 1, 5],
    0,
    "林間有狼群出沒，地上留低幾支刻住虎紋嘅斷箭。",
  ],
  [
    "紅葉驛",
    6,
    "road",
    [5, 1, 2],
    5,
    "驛卒交出一封燒剩一半嘅密函，仲睇得清北面山寨嘅印記。",
  ],
  [
    "黑風寨",
    12,
    "field",
    [5, 2, 0],
    2,
    "山賊偷偷運走軍糧，寨主身上有通往地宮嘅鑰匙。",
  ],
  ["幽王陵", 20, "crypt", [3, 4, 5], 1, "墓門封印破開，亡魂沿住石階湧向地面。"],
  [
    "碧潭澤",
    30,
    "marsh",
    [4, 0, 3],
    3,
    "地宮入面嘅毒水流入大澤，搵出喺水源藏身嘅蛟龍。",
  ],
  [
    "烈陽關",
    42,
    "fire",
    [5, 3, 2],
    2,
    "敵軍放火封關，必須先截斷糧道，再救守城軍。",
  ],
  [
    "霜華嶺",
    56,
    "ice",
    [0, 2, 3],
    4,
    "雪嶺烽火熄滅，守備營只剩低一隊陷入重圍嘅斥候。",
  ],
  [
    "龍眠谷",
    72,
    "meadow",
    [4, 2, 1],
    3,
    "斥候帶回一塊玉璧，傳說要用龍血先可以解開上面嘅字。",
  ],
  [
    "赤沙城",
    90,
    "sand",
    [5, 4, 3],
    5,
    "玉璧指向沙海古城，城外商隊聽見地下傳來戰鼓聲。",
  ],
  [
    "玄冥淵",
    110,
    "crypt",
    [3, 4, 0],
    1,
    "深淵嘅祭壇連接敵國王陵，先除掉守陵軍。",
  ],
  ["天門雪域", 135, "ice", [2, 0, 5], 4, "天門大開，舊日嘅盟友被冰封喺山上。"],
  [
    "九曜帝都",
    165,
    "fire",
    [3, 5, 2],
    5,
    "鳳火從皇城升起。奪回傳國玉璽，結束九州戰亂。",
  ],
  [
    "凌霄仙境",
    180,
    "sky",
    [2, 4, 0],
    3,
    "仙境守軍駐守 Lv.180 關口，蛟王有機會留下天命裝。",
  ],
  [
    "焚星煉獄",
    210,
    "ruins",
    [3, 1, 5],
    2,
    "熔岩噴發，避開地火。危險越高，天命裝掉率越高。",
  ],
  ["沉珠水府", 220, "tidal", [0, 0, 4], 0, "龍龜翻身掀起潮湧，避開橫向水浪。"],
  [
    "夜櫻幻林",
    240,
    "bamboo",
    [1, 1, 3],
    1,
    "靈草有治療作用，受傷時企喺附近恢復。",
  ],
  [
    "銅雀機城",
    260,
    "clockwork",
    [2, 2, 5],
    2,
    "機關可以修復精英傀儡，優先集火。",
  ],
  ["赤霄絕頂", 280, "cliff", [3, 3, 1], 3, "三道日焰接連落地，注意腳下。"],
  ["雷鳴天塹", 310, "thunder", [4, 4, 2], 4, "避開十字落雷，要向斜角移動。"],
  ["九天金闕", 340, "heaven", [5, 5, 3], 5, "帝君會召喚金羽天兵，斬斷援軍。"],
  ...farMaps,
  ...riftZones,
];
const dungeonNames = [
    "虎嘯古道",
    "幽冥王陵",
    "熔岩地宮",
    "青龍水府",
    "冰封天門",
    "鳳凰禁城",
  ],
  dungeonLevel = [1, 10, 25, 45, 75, 110],
  dungeonMaps = ["road", "crypt", "fire", "marsh", "ice", "field"],
  beastNames = ["蒼狼", "山豬", "猛虎", "骷髏兵", "毒蛇", "流寇"],
  lordNames = [
    "白虎王",
    "幽冥帝君",
    "熔岩巨靈",
    "碧水蛟王",
    "霜角獸皇",
    "金翎鳳凰",
  ],
  jobs = [
    [
      "霸刀",
      "近戰橫掃，承傷降低兩成",
      ["旋風斬", "破軍衝", "焚天", "回春"],
      86,
    ],
    [
      "神弓",
      "遠距連射，同時狙擊多個敵人",
      ["穿雲箭", "冰網", "萬箭雨", "回春"],
      300,
    ],
    [
      "炎法",
      "遠程爆破，普攻波及附近敵人",
      ["火球陣", "寒霜", "天火", "回春"],
      244,
    ],
    ["影刃", "高暴擊，擊殺回復氣血", ["影襲", "瞬殺", "血刃", "回春"], 88],
    ["御靈", "額外召喚一隻靈狐作戰", ["靈擊", "縛魂", "獸潮", "回春"], 205],
    [
      "醫仙",
      "普攻回復氣血，回春亦可護盾",
      ["靈符", "定身", "天罰", "聖佑"],
      210,
    ],
  ],
  objectives = {
    labRoom: "通過地宮房間",
    lab: "討伐宮主",
    watch: "守住烽臺",
    sky: "御劍過關",
    charted: "山海通行印",
    maze: "霧門破陣",
    shoal: "逐鹿洲參賽",
    shoalWin: "逐鹿洲勝利",
    farm: "田莊收成",
    farmOrder: "街坊交貨",
    feast: "篝火開席",
    hatch: "繁育異獸",
    clanLord: "家族首領",
    general: "王都列傳",
    capital: "王都行動",
    patrol: "天下巡戰",
    palace: "行宮破關",
    rivalWin: "江湖交鋒",
    tame: "馴服異獸",
    voyage: "討伐域主",
    abyss: "星海航行",
    guildwar: "幫會奪城",
    bountyPK: "緝拿宿敵",
    boat: "龍舟競渡",
    exam: "文試答題",
    answer: "文試答啱題目",
    province: "戰圖攻城",
    familyCart: "家族護鏢",
    defence: "守衛王都",
    cup: "家族奪璽",
    omen: "七曜試煉",
    trade: "跑商交貨",
    march: "山河遠征",
    siege: "王城會戰",
    sanctum: "封魔台",
    assassin: "暗殺敵將",
    survey: "山林尋物",
    escort: "護送行商",
    kill: "野外除妖",
    elite: "討伐精英",
    boss: "野外首領",
    herb: "採集藥草",
    ore: "開採晶礦",
    dungeon: "通關副本",
    spy: "敵境刺探",
    brick: "奪磚歸營",
    war: "三橋國戰勝利",
    practice: "練兵場勝利",
    skirmish: "攻城勝利",
    cart: "護送皇鏢",
    duel: "魔將討伐",
    tower: "試煉登樓",
    arena: "擂台取勝",
    fish: "池邊垂釣",
    guild: "家族討伐",
    battle: "戰場斬敵",
    raid: "劫取軍糧",
    fort: "爭奪據點",
    craft: "合成寶石",
    treasure: "尋獲寶藏",
  };
const chapters = [
  ["竹林失鏢", "kill", 8, "herb", 3, "boss", 1, "dungeon", 1],
  ["風中密函", "kill", 24, "ore", 4, "cart", 1, "elite", 3],
  ["斷糧奇襲", "kill", 36, "spy", 1, "boss", 1, "war", 1],
  ["亡魂夜行", "elite", 4, "herb", 6, "dungeon", 1, "tower", 3],
  ["毒潭潛龍", "kill", 65, "fish", 3, "boss", 2, "brick", 1],
  ["烽煙再起", "kill", 75, "cart", 2, "war", 2, "guild", 1],
  ["雪夜救兵", "elite", 8, "ore", 10, "boss", 2, "duel", 2],
  ["血染玉璧", "kill", 100, "dungeon", 2, "tower", 5, "boss", 3],
  ["沙海戰鼓", "elite", 12, "spy", 2, "brick", 2, "arena", 3],
  ["王陵血祭", "kill", 150, "ore", 16, "boss", 3, "dungeon", 2],
  ["故人重逢", "elite", 16, "guild", 2, "tower", 8, "war", 3],
  ["鳳火歸元", "kill", 200, "boss", 4, "dungeon", 3, "war", 5],
];
const dailyList = [
  ["kill", 120],
  ["elite", 12],
  ["boss", 3],
  ["dungeon", 2],
  ["spy", 2],
  ["brick", 2],
  ["cart", 2],
  ["war", 2],
  ["duel", 2],
  ["tower", 5],
  ["arena", 3],
  ["fish", 4],
  ["herb", 10],
  ["ore", 10],
  ["guild", 1],
  ["treasure", 1],
];
const dayKey = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
const blank = () => ({
  ...pacingDefaults(),
  ...balanceDefaults80(),
  ...idleDefaults80(),
  ...marchDefaults(),
  ...stewardDefaults(),
  ...horizonDefaults(),
  ...seaDefaults(),
  ...mallDefaults(),
  ...nationDefaults(),
  ...standardDefaults(),
  unified80:false,eastNew80:false,flagsPaid80:false,
  legacyFlags80:Array(56).fill(0),conflicts80:Array(56).fill(0),
  ...clanDefaults(),
  ...disciplineDefaults(),
  ...companyDefaults(),
  ...pastureDefaults(),
  ...feudDefaults(),
  ...riverDefaults(),
  ...palaceDefaults(),
  ...examDefaults(),
  ...roadDefaults(),
  ...caravanDefaults(),
  ...cityDefaults(),
  ...gardenDefaults(),
  ...kinDefaults(),
  ...shoalDefaults(),
  ...riftDefaults(),
  ...restDefaults(),
  ...orderDefaults(),
  ...comfortDefaults(),
  ...airDefaults(),
  ...mirrorDefaults(),
  ...depotDefaults(),
  ...courierDefaults(),
  ...oathDefaults(),
  ...watchDefaults(),
  ...sagaDefaults(),
  ...schoolDefaults(),
  ...theaterDefaults(),
  ...huntDefaults(),
  ...outDefaults(),
  ...labDefaults(),
  ...exchangeDefaults(),
  ...dragonDefaults(),
  warCash: 0,
  leagueTier: 0,
  leagueMonday: 0,
  leagueScore: 0,
  leaguePaid: 0,
  leagueGames: 0,
  leagueLast: [0, 0, 0, 0],
  medals: 0,
  cupWins: 0,
  cupGames: 0,
  silk: 0,
  flags: [0, 0, 0, 0, 0, 0],
  banner: 0,
  obtained: Array(grades.length).fill(0),
  latest: Array(50).fill(0),
  cadet: 0,
  lesson: 0,
  taught: 0,
  graduates: [0, 0, 0, 0, 0, 0],
  house: 0,
  handwork: [0, 0, 0],
  backAt: [0, 0, 0],
  ties: [0, 0, 0],
  together: [0, 0, 0],
  partner: 0,
  marriage: false,
  partnerDay: 0,
  promised: 0,
  vowStep: 0,
  vowKind: 0,
  prepared: 0,
  paper: 0,
  decision: 0,
  paperTask: 0,
  paperCredit: 0,
  pinPaper: false,
  paperBook: Array(20).fill(0),
  lastBook: Array(20).fill(0),
  repute: [0, 0],
  endings: [0, 0, 0],
  siegePart: 0,
  siegeWins: 0,
  siegeKills: 0,
  siegeField: 0,
  siegeTier: 0,
  tigers: 0,
  formation: 0,
  drills: Array(4).fill(0),
  wing: 0,
  trialTier: 0,
  plume: Array(6).fill(0),
  feathers: Array(6).fill(0),
  trialWins: Array(18).fill(0),
  trialBest: Array(18).fill(0),
  trialDay: Array(6).fill(0),
  music: p.sound ? 1 : 0,
  bids: [0, 0, 0],
  stalls: Array(9).fill(0),
  deals: 0,
  freight: 0,
  freightCost: 0,
  freightValue: 0,
  expStage: 0,
  expCycle: 0,
  expWave: 0,
  expRoute: 0,
  expTier: 0,
  expLv: 1,
  expSeed: 0,
  expPick: false,
  expWins: 0,
  expDaily: 0,
  expKills: 0,
  expTactic: Array(9).fill(0),
  souls: [0, 0, 0],
  soulLevel: [0, 0, 0],
  soul: 0,
  client: 0,
  credit: 0,
  favor: [0, 0, 0, 0, 0, 0],
  day: dayKey(),
  counts: {},
  today: {},
  claimed: [],
  convoy: 0,
  totalDays: 0,
  recentDays: Array(48).fill(0),
  zone: 0,
  x: 1152,
  y: 651,
  story: 0,
  progress: 0,
  cycle: 0,
  bounty: 0,
  done: 0,
  bounties: 0,
  job: 0,
  mastery: [0, 0, 0, 0, 0, 0],
  talent: [0, 0, 0, 0],
  tech: Array(24).fill(0),
  jewels: [0, 0, 0, 0, 0, 0],
  gem: 0,
  book: 0,
  ore: 0,
  herb: 0,
  fish: 0,
  pots: 5,
  pet: 0,
  petLevel: 1,
  horse: 0,
  mounted: false,
  guild: 0,
  contribution: 0,
  ally: 0,
  arena: 0,
  tower: 0,
  depth: [0, 0, 0, 0, 0, 0],
  codex: Array(24).fill(0),
  pity: 0,
  seals: Array(6).fill(0),
  stars: Array(6).fill(0),
  rebirth: 0,
  afk: false,
  minutes: 0,
  dailyMinutes: 0,
  autoEquip: false,
  clue: 0,
  run: null,
  hard: 0,
  streak: 0,
  bossTime: Array(zones.length).fill(0),
  chest: false,
  boons: [0, 0, 0],
  hpRatio: 1,
  tokens: 0,
  bless: 0,
  omenDay: 0,
  bonusDay: 0,
  omenWins: 0,
  shards: 0,
  stardust: 0,
  ranked: 0,
  merit: 0,
  hold: Array(9).fill(0),
  supplies: Array(18).fill(0),
  paid: 0,
  raid: 0,
  season: 0,
  prize: 0,
  week: 0,
});
function readRealm(old, wins=[], level=1) {
  let r = blank();
  if (!old || typeof old !== "object") return bindMap80(r);
  const nat = (v) =>
    Number.isFinite(v) && v >= 0 && v <= Number.MAX_SAFE_INTEGER;
  for (const k in r) {
    let a = old[k];
    if (typeof r[k] === "boolean" && typeof a === "boolean") r[k] = a;
    if (typeof r[k] === "number" && nat(a))
      r[k] = ["dailyMinutes", "minutes"].includes(k) ? a : Math.floor(a);
    if (Array.isArray(r[k]) && Array.isArray(a) && k !== "depot") {
      // Each fixed-size field has its own shape in blank(). A bad member
      // must not invalidate any neighbouring tier, city, or inventory cell.
      if (k === "claimed") {
        r[k] = [...new Set(a.filter(v => Number.isInteger(v) && v >= 0 && v < 23))];
      } else if (k === "mirrorReserve") {
        if (mirrorShape(a)) r[k] = a.slice();
      } else {
        r[k] = r[k].map((initial, j) => {
          if (!nat(a[j])) return initial;
          return (k === "stalls" && j % 3 === 1) || k === "backAt"
            ? a[j] : Math.floor(a[j]);
        });
      }
    }
  }
  for (let k of ["counts", "today"])
    for (let x in objectives)
      if (nat(old[k]?.[x])) r[k][x] = Math.floor(old[k][x]);
  for (let [k, max] of Object.entries({
    roadStyle: 2,
    seaChart: 5,
    seaDifficulty: 2,
    banner: 6,
    leaguePaid: 3,
    leagueTier: 2,
    cadet: 6,
    lesson: 5,
    partner: 3,
    promised: 3,
    vowStep: 3,
    vowKind: 2,
    paper: 19,
    decision: 2,
    paperTask: 2,
    siegePart: 3,
    siegeTier: 2,
    formation: 2,
    wing: 6,
    trialTier: 2,
    music: 3,
    freight: 3,
    expStage: 35,
    expWave: 5,
    expRoute: 3,
    expTier: 2,
    soul: 3,
    client: 6,
    convoy: 2,
    zone: zones.length - 1,
    pity: 7,
    job: 5,
    pet: 2,
    ally: 3,
    story: 47,
    bounty: 7,
    hard: 2,
    horse: 10,
  }))
    r[k] = clamp(r[k], 0, max);
  checkNations(r, old);
  readStandard(r,old);
  readClan(r);
  readDiscipline(r);
  readCompany(r);
  readPasture(r);
  readFeuds(r);
  readRiver(r);
  readPalaces(r);
  checkExam(r);
  readWay(r);
  readCities(r);
  readGarden(r);
  readKin(r);
  readShoal(r);
  readRift(r);
  readRest(r, old);
  if (old.growthNotice80 == null && (r.rebirth > 4 || r.quickCampaign)) r.growthNotice80 = true;
  if (r.quickCampaign && old.returnUntil80 == null) r.returnUntil80 = Date.now() + 7200000;
  if (r.returnUntil80 <= Date.now()) r.quickCampaign = false;
  readOrders(r);
  readComfort(r);
  readAir(r);
  readMirror(r);
  readDepot(r, old);
  readCourier(r);
  readOath(r);
  // Existing village vows count as signed. Migration never re-awards a bonus.
  if(r.partner>0&&r.partner<=3&&!r.marriage)r.oathSigned|=1<<(5+r.partner);
  readWatch(r);
  readSaga(r, old);
  readSchool(r);
  readTheater(r);
  readHunt(r);
  readOutland(r);
  readLab(r);
  readExchange(r);
  readDragons(r);
  readPacing(r);
  readMarch21(r,old);
  normalizeHorizon(r, old, nat);
  readMall(r, old);
  r.tech = Array.from({ length: 24 }, (_, i) => Math.min(r.tech[i] || 0, 20));
  r.codex = Array.from({ length: 24 }, (_, i) =>
    nat(old.codex?.[i]) ? Math.floor(old.codex[i]) : 0,
  );
  for (let i of [0, 3, 6]) if (r.stalls[i] > 5) r.stalls.fill(0, i, i + 3);
  r.handwork = r.handwork.map((n) => (n <= 5 ? n : 0));
  for (let k of ["paperBook", "lastBook"])
    r[k] = r[k].map((n) => (n < 3 ? n : 0));
  if (r.banner && !r.flags[r.banner - 1]) r.banner = 0;
  if (r.wing && !r.plume[r.wing - 1]) r.wing = 0;
  if (r.freight) r.convoy = r.freight - 1;
  r.hpRatio = nat(old.hpRatio) ? clamp(old.hpRatio, 0.01, 1) : 1;
  r.x = clamp(r.x, 130, 2170);
  r.y = clamp(r.y, 230, 1120);
  r.bossTime = Array.from({ length: zones.length }, (_, i) => {
    const t = Number(old.bossTime?.[i]),
      now = Date.now();
    return t > now && t <= now + 65000 ? t : 0;
  });
  if (
    old.run &&
    nat(old.run.id) &&
    old.run.id < 6 &&
    nat(old.run.room) &&
    old.run.room < 5 &&
    nat(old.run.lv)
  )
    r.run = {
      id: Math.floor(old.run.id),
      room: Math.floor(old.run.room),
      lv: Math.floor(old.run.lv),
      bonus: clamp(Math.floor(Number(old.run.bonus) || 0), 0, 3),
      hard: clamp(Math.floor(Number(old.run.hard) || 0), 0, 2),
    };
  if(!Array.isArray(old.armyRooms80))for(let i=0;i<3;i++)r.armyRooms80[i*3]=wins[i]||0;
  if(!Array.isArray(old.firstRooms80))r.firstRooms80=r.depth.map(n=>n?1:0);
  previousHunts80(r, old, level);
  if(r.idleSite80>=zones.length)r.idleSite80=0;
  return bindMap80(r);
}
const initial80 = saves80.open();
if (initial80) {
  try {
    const converted = recastCharacter(structuredClone(initial80));
    p = {...p, ...converted, r: readRealm(converted.r,converted.wins,converted.lv)};
  } catch {
    saves80.corrupt(JSON.stringify(initial80));
    p.r = readRealm(p.r);
  }
} else {
  p = recastCharacter(p);
  p.r = readRealm(p.r);
}
settle80(p);
quietSession=p.r.quiet80;
scheduleSnapshot();
// A short play history doubles as a quick return to open checkpoints. The
// record contains only totals, never a second copy of a save.
function dayRecord() {
  const r = p.r;
  return [
    r.day,
    Math.floor(r.dailyMinutes),
    p.lv,
    r.today.kill || 0,
    r.today.boss || 0,
    r.today.dungeon || 0,
    r.today.war || 0,
    r.today.cart || 0,
  ];
}
function today() {
  let r = p.r;
  if (r.day >= dayKey()) return;
  restDawn(r);
  if (r.dailyMinutes >= 1 || Object.keys(r.today).length)
    r.recentDays = [...dayRecord(), ...r.recentDays.slice(0, 40)];
  r.day = dayKey();
  r.chain80=0;
  r.paid = 0;
  r.bids.fill(0);
  r.dailyBuys.fill(0);
  r.expDaily = 0;
  r.today = {};
  r.claimed = [];
  r.labToday = 0;
  r.dailyMinutes = 0;
  r.duelChain = 0;
  r.totalDays++;
  r.streak = 0;
  weekReset();
  familyBank();
  standardDawn(r);
  save();
  saves80.backupDay();
}
function currentStory() {
  const r = p.r,
    i = Math.floor(r.story / 4),
    a = chapters[i],
    j = r.story % 4;
  return {
    z: i + 1,
    title: a[0],
    kind: a[1 + j * 2],
    goal: a[2 + j * 2],
    index: j,
    lv: zones[i + 1][1],
  };
}
const bountySet = [
  ["kill", 18],
  ["elite", 3],
  ["ore", 4],
  ["boss", 1],
  ["herb", 5],
  ["dungeon", 1],
  ["fish", 2],
  ["tower", 2],
];
function record(k, n = 1, sharedVictory=false) {
  today();
  let r = p.r,
    a = currentStory(),
    b = bountySet[r.bounty];
  if (k === "familyCart") r.kindness += 2 * n;
  householdCredit(k, n);
  nightCredit(k, n);
  mailCredit(k, n);
  mirrorCredit(k, n);
  companyCredit(k, n);
  farmBoost(k, n);
  riftCredit(k, n);
  kinCredit(k, n);
  salaryFor(k, n);
  restCredit(k, n);
  orderCredit(k, n);
  if(!sharedVictory)nationalCredit(k, n);
  outCredit(k, n);
  homeRecord(k, n);
  chronicleCredit(k, n);
  frontierRecord(k, n);
  errandCredit(k, n);
  r.today[k] = (r.today[k] || 0) + n;
  r.counts[k] = (r.counts[k] || 0) + n;
  seasonCredit(k);
  if (
    k === a.kind &&
    (!["kill", "elite", "boss", "herb", "ore"].includes(k) || r.zone === a.z) &&
    r.progress < a.goal
  ) {
    r.progress = Math.min(r.progress + n, a.goal);
    if (r.progress === a.goal) note("主線完成 · 點左邊領賞", "#ffe598");
  }
  if (k === b[0] && r.done < b[1]) {
    r.done = Math.min(r.done + n, b[1]);
    if (r.done === b[1]) note("懸賞達成 · 可領賞");
  }
}
function experience(n, exact = false) {
  if (!exact) n = paceXP(n);
  let old = p.lv;
  tallyXP(n);
  if (p.lv > old) {
    announce("升級　Lv." + p.lv);
    note("等級提升 · 可分配天賦點", "#ffee88");
    if (W.hero && !W.cup) {
      W.stats = worldStats();
      W.hero.hp = W.stats.hp;
    }
    tone(430, 1270, 0.42);
  }
}
function grant(coins, ingots, books, ratio) {
  p.cash += coins;
  p.gold += ingots;
  p.r.book += books;
  experience(need() * ratio);
  save();
  toast(
    "獲得 " + num(coins) + " 銅錢 · " + ingots + " 元寶 · " + books + " 秘笈",
  );
}
function claimStory() {
  let r = p.r,
    a = currentStory();
  if (r.progress < a.goal) return seek(a.kind, a.z);
  r.progress = 0;
  r.story++;
  if (r.story >= 48) {
    r.story = 0;
    r.cycle++;
    if (!r.sagaManual) r.sagaPinned = true;
    r.gem += 30;
  }
  let g = drop(a.index === 3 ? 4 : 3);
  addLoot(g);
  note("軍令賞賜 · " + grades[g.g] + slots[g.i], colors[g.g]);
  grant(3500 * a.z, 55, 3, 1);
  closePanel();
  announce(
    a.index === 3
      ? r.story === 0 && r.sagaPinned
        ? "續篇開放 · 長歌"
        : "新章 · " + currentStory().title
      : "主線 · " + objectives[currentStory().kind],
  );
}
function claimBounty() {
  let r = p.r,
    [k, n] = bountySet[r.bounty];
  if (r.done < n) return seek(k);
  r.bounties++;
  r.bounty = (r.bounty + 1) % bountySet.length;
  r.done = 0;
  r.gem += 2;
  r.clue++;
  grant(4200, 18, 2, 0.35);
  closePanel();
}
function claimDay(i, batch = false) {
  let r = p.r;
  today();
  if (r.claimed.includes(i)) return;
  if (i < 16) {
    let [k, n] = dailyList[i];
    if (!(r.today[k] >= n)) return seek(k);
  } else if (
    i < 19 &&
    r.claimed.filter((x) => x < 16).length < [4, 8, 12][i - 16]
  )
    return;
  else if (i >= 19 && r.dailyMinutes < [30, 60, 120, 180][i - 19]) return;
  r.claimed.push(i);
  r.gem += i < 16 ? 1 : 6;
  r.shards += i < 16 ? 1 : 4;
  if (i >= 16) addLoot(drop(4));
  grant(
    i < 16 ? 3500 : 20000,
    i < 16 ? 30 : 100,
    i < 16 ? 2 : 8,
    i < 16 ? 0.3 : 1,
  );
  if (!batch) worldPanel("day");
}
function worldStats(armyMode = false) {
  let a = attrs(),
    r = p.r,
    t = r.talent,
    chamber = !armyMode && W?.lab ? W.lab.perks : null,
    frontBonus =
      outSeasonBoost(r) *
      (!armyMode && W?.out ? 1 + 0.04 * r.outTroops[W.out.i] : 1),
    hall = !armyMode && W?.type === "hall" ? W.hall : null,
    currentSea = !armyMode && W?.deep && !W.voyage?.trial ? r.abyssBuild : null,
    tactic = !armyMode && W?.type === "march" ? r.expTactic : null,
    b = !armyMode && W?.type === "tower" ? r.boons : [0, 0, 0];
  const stats80 = {
    ...a,
    atk: Math.round(
      a.atk *
        (1 + 0.2 * (chamber?.[0] || 0)) *
        frontBonus *
        (1 + cloakBonus()) *
        (1 + bannerStrength()) *
        (1 + lanternGrade(1) * 0.01) *
        cubAmp() *
        kinAmp() *
        (mealOn(2) ? 1.15 : 1) *
        (hall
          ? 1 + hall.buff[0] * 0.24 + (hall.omen === 0 && hall.team ? 0.1 : 0)
          : 1) *
        (1 + companyBoost(0) + tackBonus(1) + r.medalTier * 0.006) *
        (r.origin === 0 ? 1.04 : 1) *
        (1 + (currentSea?.[0] || 0) * 0.25) *
        [1, 1.03, 1, 1.05, 1, 1.05, 1.08][r.banner] *
        (1 + (tactic?.[0] || 0) * 0.12) *
        (1 +
          0.018 * talentUnits(t[0]) +
          Math.min(0.6, r.mastery[r.job] * 0.00012) +
          0.05 * b[0]),
    ),
    hp: Math.round(
      a.hp *
        frontBonus *
        (1 + cloakBonus(true)) *
        (1 + lanternGrade(0) * 0.01) *
        cubAmp() *
        kinAmp() *
        (mealOn(1) ? 1.18 : 1) *
        (hall ? 1 + hall.buff[1] * 0.25 : 1) *
        (1 + companyBoost(1) + tackBonus(0)) *
        (r.origin === 1 ? 1.07 : 1) *
        (1 + (currentSea?.[1] || 0) * 0.22) *
        [1, 1, 1.05, 1, 1.08, 1.05, 1.08][r.banner] *
        (1 + 0.025 * talentUnits(t[1]) + 0.06 * b[1]),
    ),
    crit: Math.min(
      0.85,
      0.18 +
        tackBonus(3) +
        (r.origin === 6 ? 0.06 : 0) +
        0.008 * t[2] +
        a.mods[0] / 100 +
        (r.job === 3 ? 0.24 : 0),
    ),
    cd:
      Math.pow(0.85, chamber?.[3] || 0) *
      (hall ? 1 - 0.13 * hall.buff[3] : 1) *
      (1 - companyBoost(2)) *
      (r.origin === 9 ? 0.94 : 1) *
      Math.max(0.52, 1 - (currentSea?.[2] || 0) * 0.12) *
      Math.max(0.5, 1 - (tactic?.[4] || 0) * 0.06) *
      (!armyMode && W.type === "omen" && W.sign === 0 ? 0.5 : 1) *
      Math.max(0.42, 1 - 0.006 * t[3] - a.mods[2] / 100 - 0.03 * b[2]),
    speed:
      (1 + 0.12 * (chamber?.[2] || 0)) *
      (!armyMode ? airFactor() : 1) *
      (hall ? 1 + 0.12 * hall.buff[2] + (hall.omen === 4 ? 0.12 : 0) : 1) *
      (1 + companyBoost(2) + tackBonus(2)) *
      (r.origin === 2 ? 1.08 : 1) *
      (1 + (currentSea?.[6] || 0) * 0.12) *
      Math.min(475, a.speed + rideSpeed80(r)) *
      (!armyMode && W.dangers?.ice ? 0.68 : 1) *
      (!armyMode && W.ritual === 4 && W.chillFree <= 0 ? 0.63 : 1),
    range: jobs[r.job][3],
  };
  stats80.power=battlePower80(stats80);
  return stats80;
}
function points() {
  return p.lv + p.r.rebirth * 25 - p.r.talent.reduce((a, b) => a + b, 0);
}
async function improve(k, i = 0) {
  const r = p.r;
  if (k === "job") {
    r.job = i;
    note("轉職 · " + jobs[i][0]);
  }
  if (k === "talent") {
    r.talentMode = 0;
    r.talent[i] += talentStep(i);
  }
  if (k === "reset") {
    r.talentMode = 0;
    r.talent = [0, 0, 0, 0];
  }
  if (k === "horse") {
    if (r.horse >= 10 || p.cash < 5000 * (r.horse + 1))
      return toast("銅錢不足或已滿級");
    p.cash -= 5000 * ++r.horse;
    equipRide80("toggle");
  }
  if (k === "mount") {
    if(!equipRide80("toggle",0,!r.mounted))return worldPanel("team");
    if(menu==="team")worldPanel("team");
    save();
    return;
  }
  if (k === "pet") r.pet = i;
  if (k === "feed") {
    if (r.fish < 1 || r.herb < 2) return toast("需要 1 尾魚同 2 株藥草");
    r.fish--;
    r.herb -= 2;
    r.petLevel++;
  }
  if (k === "ally") {
    if (i > r.guild) return toast("提升家族等級以招募");
    r.ally = i;
  }
  if (k === "guild") {
    let cost = 2500 * (1 + r.guild);
    if (r.guild >= 30 || p.cash < cost || r.contribution < r.guild * 5)
      return toast("家族貢獻或金錢不足");
    p.cash -= cost;
    r.contribution -= r.guild * 5;
    r.guild++;
    r.ally = Math.max(r.ally, 1);
  }
  if (k === "jewel") {
    if(lockedGear80())return;
    if(r.jewels[i]>=30)return toast("每件裝備最多鑲嵌 30 級");
    if (r.gem < r.jewels[i] + 1) return toast("寶石不足");
    r.gem -= ++r.jewels[i];
  }
  if (k === "craft") {
    if (r.ore < 3) return toast("需要 3 塊晶礦");
    r.ore -= 3;
    r.gem += 2;
    record("craft");
  }
  if (k === "brew") {
    if (r.herb < 2) return toast("需要 2 株藥草");
    r.herb -= 2;
    r.pots += 5;
  }
  if (k === "teach") {
    if (r.mastery[r.job] >= 5000) return toast("修煉增傷已達上限");
    if (r.book < 3) return toast("需要 3 本秘笈");
    r.book -= 3;
    r.mastery[r.job] += 180;
  }
  if (k === "celestial") {
    if (p.lv < 180 || r.stardust < 18) return toast("需要 Lv.180 同 18 粒星塵");
    r.stardust -= 18;
    let a = drop(5);
    a.i = i;
    addLoot(a);
    toast("鑄成 " + grades[5] + slots[i]);
  }
  if (k === "red") {
    if (r.shards < 8) return toast("需要 8 塊赤晶");
    r.shards -= 8;
    let a = drop(4);
    a.i = i;
    addLoot(a);
    toast("鑄成 " + grades[4] + slots[i]);
  }
  if (k === "rebirth") {
    if (
      p.lv < 180 ||
      !await ask80(
        "轉生後回到 1 級，保留裝備、任務，重置天賦，每次另加 25 天賦點。頭四次每次加 15% 攻血同 10% 打怪經驗，上限分別係 60% 同 40%。確定？",
      )
    )
      return;
    writeSnapshot("轉生前");
    r.rebirth++;
    r.mirrorTalent = [0, 0, 0, 0];
    if (r.expRoute) r.expLv = 1;
    r.talent = [0, 0, 0, 0];
    p.lv = 1;
    applySpread();
    p.xp = 0;
    r.run = null;
    r.zone = 0;
    restartWorld();
  }
  save();
  if (menu) worldPanel(menu);
}
function equipWorld() {
  let before = attrs().power;
  wearBest();
  save();
  toast("換裝完成 · 戰力 +" + num(attrs().power - before));
}
function camp(m = 0) {
  if (series) terminateSeries();
  stopTraining(true);
  saveWorld();
  closePanel();
  $("realm").hidden = true;
  $("home").hidden = false;
  selectMode(m);
  mixScore();
}
function returnWorld() {
  if (game) home();
  closePanel();
  $("home").hidden = true;
  $("realm").hidden = false;
  keys.clear();
  mixScore();
  W.last = performance.now();
  updateWorldUI(true);
}
function levelZone() {
  if (p.lv >= 860) return 45 + currentWild();
  return zones.reduce((best, a, i) => (p.lv >= a[1] ? i : best), 1);
}
function seek(k, z) {
  closePanel();
  let r = p.r;
  z = z || levelZone();
  if(k==="war")return standardHub();
  if (["cart", "duel"].includes(k))
    return camp(["war", "cart", "duel"].indexOf(k));
  if (k === "dungeon") return worldPanel("dungeons");
  if (k === "fort") return beginFront(k);
  if (["spy", "brick", "raid","tower", "arena", "guild"].includes(k))
    return enterEvent(k);
  if (k === "fish") {
    travel(0);
    return guide("fish");
  }
  if (k === "treasure") return huntChest();
  if (!canReach(z)) {
    toast("先練到 Lv." + zones[z][1] + " · 已帶你去合適獵場");
    z = levelZone();
    k = "kill";
  }
  if (W.type !== "wild" || r.zone !== z) travel(z);
  guide(k);
}
function guide(k) {
  stopTraining();
  let r = p.r;
  W.target = null;
  W.to = null;
  W.gather = null;
  W.guide = k;
  const storyTask = r.sagaTrail[r.sagaIndex] && nightTask();
  W.nightGather = !!(
    storyTask &&
    storyTask[0] === k &&
    r.sagaCredit < storyTask[1] &&
    isNightLocation(k, storyTask[2])
  );
  const line=currentStory(),[kind,goal]=bountySet[r.bounty];
  W.harvest=W.nightGather?storyTask[1]-r.sagaCredit:
   line.kind===k&&line.z===r.zone&&line.goal>r.progress?line.goal-r.progress:
   k===kind&&goal>r.done?goal-r.done:
   Math.max(1,(dailyList.find(x=>x[0]===k)?.[1]||1)-(r.today[k]||0));
  r.afk = ["kill", "elite", "boss"].includes(k);
  if (k === "boss" && !W.mobs.some((a) => a.boss && a.hp > 0))
    note("首領重生中，先清理附近妖獸");
  if (!r.afk)
    W.target = nearest(
      W.hero,
      W.nodes.filter((x) => x.kind === k && x.timer <= 0),
    );
  save();
}
function trainingPanel(){return aidPanel()}
function reportTraining(t) {
  return (
    row(
      "時間 " + Math.floor(t.t / 60) + " 分 " + Math.floor(t.t % 60) + " 秒",
      "Lv." + t.lv + " → Lv." + t.end,
    ) +
    row("擊殺 " + num(t.kills), "首領 " + t.boss) +
    (t.patrol
      ? row("巡獵異獸 " + (t.quarries || 0) + " 隻", huntBattleLabel())
      : "") +
    row("橙裝 " + t.gear[0] + "　赤裝 " + t.gear[1], "天命裝 " + t.gear[2]) +
    (t.gear[3] ? row("聖曜裝", t.gear[3] + " 件") : "") +
    (t.gear.slice(4).some(Boolean)
      ? row("各地珍裝", t.gear.slice(4).reduce((x, y) => x + y, 0) + " 件")
      : "") +
    row("獲得經驗 " + num(t.xp), "途經 " + t.zones + " 個獵場")
  );
}
function startTraining() {
  if (aidNeedsSpace80()) return idlePanel80(canPatrol() ? 1 : 0);
  travel(huntBegin());
  guide("kill");
  W.training = {
    patrol: canPatrol(),
    found: new Set(),
    picked: 0,
    swaps: 0,
    quarries: 0,
    lv: p.lv,
    end: p.lv,
    t: 0,
    kills: 0,
    xp: 0,
    boss: 0,
    zones: 1,
    gear: Array(grades.length - 3).fill(0),
  };
  wearBest();
  saveWorld();
  announce("連續練功 · " + W.name);
}
function stopTraining(manual = false) {
  if (!W.training) return;
  if (W.training.prey) {
    const m = W.training.prey;
    m.alive = false;
    if (W.target === m) W.target = null;
    W.mobs = W.mobs.filter((u) => u !== m);
    W.training.prey = null;
  }
  if (W.training.assistant) {
    aidPrint(W.training, 2);
    p.r.aidOpen = false;
    p.r.afk = false;
  }
  W.lastTraining = W.training;
  W.training = null;
  if (manual) {
    W.target = W.to = W.guide = null;
    p.r.afk = false;
    saveWorld();
  }
}
function trainingTick(dt) {
  const t = W.training;
  if (!t) return;
  t.t += dt;
  if(t.until&&t.t>=t.until-1e-6)t.t=t.until;
  t.end = p.lv;
  if (t.assistant) return aidTick(t);
  if (t.found && aidNeedsSpace80()) {
    stopTraining(true);
    return idlePanel80(1);
  }
  if(t.until&&t.t>=t.until){stopTraining(true);return idlePanel80()}
  if (t.patrol) return huntAdvance(t, dt);
  if (p.r.huntMode === 2 && canReach(p.r.huntHome)) return;
  if (newField80() && W.type === "wild" && !W.dead) {
    const z = levelZone();
    W.training = null;
    travel(z);
    guide("kill");
    W.training = t;
    t.zones++;
    note("自動轉場 · " + W.name, "#ffe28b");
  }
}
function convoyPanel() {
  const r = p.r;
  modal(
    "contract",
    "揀選鏢車",
    (r.freight
      ? "<center>已入貨 · " +
        goods[r.freight - 1] +
        "　" +
        buyers[r.freight - 1] +
        " 交貨</center>"
      : "") +
      wayBrief() +
      "<p>貨物愈貴重，沿路劫匪就愈多。鏢車耐久保留八成有額外獎賞。</p>" +
      ["官銀鏢", "珠寶鏢", "御賜龍鏢"]
        .map((n, i) =>
          row(
            "<b>" +
              n +
              "</b>　銅錢 ×" +
              [1, 1.8, 3][i] +
              "<br><small>劫匪攻血 ×" +
              [1, 1.55, 2.35][i] +
              " · 伏兵 " +
              (66 + i * 15) +
              " 人</small>",
            btn(
              i === r.convoy ? "已選" : "選擇",
              "p.r.convoy=" + i + ";save();render();convoyPanel()",
              i === r.convoy,
              !!r.freight && i !== r.freight - 1,
            ),
          ),
        )
        .join(""),
    btn("返回", "closePanel()") +
      btn("市集跑商", "market()") +
      btn("起鏢", "start()", true),
  );
}
