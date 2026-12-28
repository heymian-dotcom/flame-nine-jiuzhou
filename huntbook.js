"use strict";
// The hunt never consumes a world boss or its respawn timer. Progress and
// equipment belong to the character. Hit points and warnings belong to a visit.
const huntBeasts = [
  [
    "驚瀾海虬",
    "滄浪紋氅",
    "潮壁",
    "兩重海浪由外向內湧。貼近龍頭，等第二重嗰陣再退後。",
    "瀾湧",
    "向身前掃出海潮，每擊中一人回復 3% 氣血，最多 18%。",
    "#67e6ff",
  ],
  [
    "青銅天鹿",
    "青丘金纓",
    "金枝",
    "鹿角會朝斜前方長出三道金光，繞到鹿後面。",
    "春生",
    "自己同附近五名友軍回復 18% 氣血。鏢車或守護目標亦會復原。",
    "#82e8ae",
  ],
  [
    "掣電雷鵬",
    "霆鳴飛羽",
    "五雷",
    "頭四道雷會圍住你，最後一道打正中心，第一批落雷後移開。",
    "逐雷",
    "放出五道雷電，優先追擊唔同敵人。敵人愈多，後幾擊愈強。",
    "#fee580",
  ],
  [
    "桃煙九尾",
    "桃夭霞衣",
    "迷徑",
    "幻影散開，三個圈會先後爆開，沿住佢哋走過嘅位置退。",
    "攝魂",
    "魅惑附近小怪三秒，令佢哋停手。同時縮短第二、三招冷卻。",
    "#ffa7d5",
  ],
  [
    "焚嶺赤彪",
    "燎原朱氅",
    "踏火",
    "火線由虎首方向衝過，緊接兩邊燃起火牆。先向側邊行，再返中間。",
    "裂爪",
    "連擊氣血最低嘅敵人四次。敵人低過半血時傷害翻倍。",
    "#ff9456",
  ],
  [
    "鎮川墨鼉",
    "玄甲重披",
    "鐵池",
    "甲殼震盪時留喺綠光入面，躲過第一輪就即刻離開。",
    "鐵壁",
    "加持護體四秒，震傷貼近嘅敵人。",
    "#c3bcfa",
  ],
  [
    "鐵鱗騰蛇",
    "蛇影流蘇",
    "游蛇",
    "紫霧由左至右連爆，向相反方向穿過爆完嘅空位。",
    "蠶食",
    "攻擊氣血最高嘅敵人，按佢已損失嘅氣血比例加重傷害，自己補血 12%。",
    "#d69cff",
  ],
  [
    "碧霄麒麟",
    "雲麓翠錦",
    "翠門",
    "兩排玉門會先後合上。跟住亮起嘅門縫移動。",
    "麒麟引",
    "為自己同三位低血友軍補血。自己氣血低過一半會額外護體。",
    "#63efb6",
  ],
  [
    "雪翼白額",
    "踏霜素羽",
    "霜爪",
    "一對旋轉冰刃掃過後，直線腳印會爆裂，留意最後指向。",
    "飛霜",
    "放出冰刃，令一條直線上嘅小怪凍結三秒，首領受額外傷害。",
    "#afeaff",
  ],
  [
    "丹砂犀甲",
    "赤鐵金縷",
    "甲裂",
    "兩個半圓夾埋，落地後先沿住斜紋離開。",
    "破軍",
    "對鏢賊、塔同城門等目標傷害加倍，並攻擊周圍三個敵人。",
    "#ff907d",
  ],
  [
    "曜金蟾祖",
    "日輪金衣",
    "吞日",
    "金光灑落後，日輪會響腳下炸開。先入圈，再走到遠處。",
    "日照",
    "令第四招冷卻減六秒，灼傷周圍最多八個敵人。",
    "#ffdf5e",
  ],
  [
    "冰魄夜蛾",
    "月織蝶影",
    "寒夢",
    "冰翅造成交叉風雪，第一輪過後，另一對翅膀會改變方向。",
    "星眠",
    "放出兩圈月影，打斷周圍普通敵人。每擊中一人再減少首招一秒冷卻。",
    "#a3baff",
  ],
].map(([name, cloak, move, hint, power, text, color], i) => ({
  i,
  name,
  cloak,
  move,
  hint,
  power,
  text,
  color,
}));
const huntModes = ["隨級開荒", "輪轉巡獵", "指定獵場", "追最高級"],
  huntRegions = ["全境", "四域", "山海", "九州"],
  huntDifficulty = ["追蹤", "凶險", "絕境"],
  furQuality = ["未得", "素", "良", "珍", "玄", "神", "天工"];
function huntDefaults() {
  return {
    huntMode: 0,
    huntGroup: 0,
    huntHome: 1,
    huntTier: 0,
    huntNext: 0,
    huntKills: 0,
    huntElite: 0,
    huntGuard: 0,
    huntRuns: 0,
    huntVictories: 0,
    huntThread: 0,
    huntWear: 0,
    huntShow: true,
    huntVisits: Array(56).fill(0),
    huntBook: Array(12).fill(0),
    huntRare: Array(12).fill(0),
    huntStars: Array(12).fill(0),
    huntMark: 0,
    huntNames: Array(6).fill(0),
    huntTracks: Array(6).fill(0),
    huntStamps: 0,
  };
}
function readHunt(r) {
  for (let [k, max] of Object.entries({
    huntMode: 3,
    huntGroup: 3,
    huntTier: 2,
    huntHome: 68,
    huntNext: 68,
    huntMark: 12,
  }))
    r[k] = Math.min(max, r[k]);
  r.huntHome = Math.max(1, r.huntHome);
  for (let k of [
    "huntRare",
    "huntBook",
    "huntStars",
    "huntVisits",
    "huntNames",
    "huntTracks",
  ])
    r[k] = r[k].slice(
      0,
      k === "huntVisits"
        ? 56
        : k === "huntNames" || k === "huntTracks"
          ? 6
          : 12,
    );
  r.huntNames = r.huntNames.map((x) => Math.min(x, 12));
  r.huntTracks = r.huntTracks.map((x) => Math.min(x, 68));
  r.huntRare = r.huntRare.map((x) => Math.min(x, 6));
  r.huntStars = r.huntStars.map((x) => Math.min(x, 20));
  if (!r.huntRare[r.huntWear - 1]) r.huntWear = 0;
}
function canPatrol(r = p.r) {
  return (
    p.lv >= zones[13][1] &&
    (r.huntMode === 1 || (r.huntMode === 0 && wildOpen(23)))
  );
}
function patrolGroup(z, g) {
  return (
    z >= 13 &&
    z <= 68 &&
    (!g ||
      (g === 1 && z >= 21 && z <= 44) ||
      (g === 2 && z >= 45) ||
      (g === 3 && z < 21))
  );
}
function huntRange(g = p.r.huntGroup) {
  return zones.map((_, z) => z).filter((z) => patrolGroup(z, g) && canReach(z));
}
function huntQueue(r = p.r, n = 6) {
  let pool = huntRange();
  if (!pool.length) pool = huntRange(0);
  if (!pool.length) return [];
  let list = [],
    counts = r.huntVisits.slice();
  for (let k = 0; k < n; k++) {
    let next = pool.includes(r.huntNext) && !k ? r.huntNext : 0;
    if (!next) {
      const last = list.at(-1) || r.huntTracks.at(-1);
      const score = (z) =>
        counts[z - 13] +
        seaRandom((r.huntRuns + k + 1) * 12323, z) * 0.87 +
        (last === z && pool.length > 1 ? 64 : 0);
      next = pool.reduce((x, y) => (score(x) <= score(y) ? x : y));
    }
    counts[next - 13]++;
    list.push(next);
  }
  return list;
}
function huntBegin(r = p.r) {
  if (!canPatrol())
    return r.huntMode === 2 && canReach(r.huntHome) ? r.huntHome : levelZone();
  if (!huntRange().length) r.huntGroup = 0;
  return (r.huntNext = huntQueue(r, 1)[0]);
}
function huntQuarry(run = p.r.huntRuns, r = p.r) {
  if (r.huntMark) return r.huntMark - 1;
  // A seeded shuffle bag awards each beast once per lap of twelve.
  const seed = Math.floor(run / 12) * 131 + 76;
  return huntBeasts
    .map((x) => x.i)
    .sort((a, b) => seaRandom(seed, a) - seaRandom(seed, b))[run % 12];
}
function huntGoal(run = p.r.huntRuns) {
  return [
    [160, 9, 1],
    [224, 12, 1],
    [128, 15, 1],
    [180, 14, 1],
    [240, 10, 1],
    [288, 15, 2],
  ][run % 6];
}
function huntReady(r = p.r) {
  const [n, m, b] = huntGoal();
  return r.huntKills >= n && r.huntElite >= m && r.huntGuard >= b;
}
function huntBattleLabel(r = p.r) {
  const [n, m, b] = huntGoal(),
    h = huntBeasts[huntQuarry()];
  return huntReady()
    ? h.name +
        " · " +
        (W.training?.prey?.alive
          ? Math.ceil((W.training.prey.hp / W.training.prey.max) * 100) +
            "%　" +
            h.move
          : "現身")
    : "追跡 " +
        Math.min(n, r.huntKills) +
        "/" +
        n +
        "　精英 " +
        Math.min(m, r.huntElite) +
        "/" +
        m +
        "　王 " +
        Math.min(b, r.huntGuard) +
        "/" +
        b;
}
function cloakBonus(hp = false, r = p.r) {
  if (!r.huntWear) return 0;
  const i = r.huntWear - 1;
  const part = [1, 5, 7, 11].includes(i)
    ? 0.35
    : [0, 3, 8, 9].includes(i)
      ? 0.5
      : 0.65;
  return (
    (hp ? 1 - part : part) * (0.03 * r.huntRare[i] + 0.007 * r.huntStars[i])
  );
}
function huntCredit(m) {
  const r = p.r;
  if (!W.training?.patrol || r.huntNext !== r.zone || m.summon || m.apex)
    return;
  if (m.boss) r.huntGuard++;
  else if (m.elite) r.huntElite++;
  r.huntKills++;
}
function huntLoot(m) {
  const r = p.r,
    t = W.training;
  if (
    !t?.patrol ||
    t.prey !== m ||
    m.apex !== huntQuarry() + 1 ||
    r.zone !== r.huntNext
  )
    return;
  const i = m.apex - 1,
    b = huntBeasts[i],
    previous = r.huntRare[i],
    tier = r.huntTier;
  const q = Math.random(),
    rare = Math.min(
      6,
      1 +
        tier +
        (q < 0.019 ? 4 : q < 0.08 ? 3 : q < 0.27 ? 2 : q < 0.6 ? 1 : 0) +
        (r.huntBook[i] >= 4 ? 1 : 0),
    );
  r.huntRuns++;
  r.huntVisits[r.zone - 13]++;
  r.huntBook[i]++;
  r.huntRare[i] = Math.max(previous, rare);
  if (!previous && !r.huntWear && !r.huntVictories) r.huntWear = i + 1;
  r.huntVictories++;
  outCredit("hunt");
  const circuit = r.huntRuns % 6 === 0,
    silk = (circuit ? 25 : 0) + 4 + tier * 4 + (rare <= previous ? rare : 0);
  r.huntThread += silk;
  r.huntTracks.shift();
  r.huntTracks.push(r.zone);
  r.huntNames.shift();
  r.huntNames.push(i + 1);
  const bonus =
    r.zone >= 45
      ? riftArtifact(r.zone - 45)
      : r.zone >= 21
        ? farReward(r.zone - 21, true)
        : drop(6);
  bonus.l = p.lv;
  if (!t.found || !overflow80(bonus)) {
    const old = t.found && p.gear.slice();
    addLoot(bonus);
    wearBest();
    if (old) aidSort(t, bonus, old);
    t.gear[bonus.g - 3]++;
  }
  const xp = huntXP(
    (44 + tier * 10) * (11 + 0.68 * p.lv) * (1 + r.rebirth * 0.1),
  );
  experience(xp, true);
  t.xp += xp;
  t.kills++;
  t.quarries++;
  p.kills++;
  r.mastery[r.job]++;
  if (circuit) {
    r.huntStamps++;
    p.gold += 120;
    r.orderMoney += 25;
    r.orderLifetime += 25;
    r.orderKinds[0] += 25;
    r.warCash += 22;
    r.riftEcho += p.lv >= 860 ? 12 : 0;
  }
  r.huntKills = r.huntElite = r.huntGuard = r.huntNext = 0;
  const message = furQuality[rare] + " · " + b.cloak + "　靈絲 +" + silk;
  note(b.name + "　" + message, b.color);
  note("額外獲得 " + gearTitle(bonus), colors[bonus.g]);
  t.message = (circuit ? "一巡告捷　" : "") + message;
  m.respawn = Infinity;
  afterFall(()=>{
    W.lootUntil = W.time + 3;
    setWorld(
      "rareLoot",
      huntPic(i, true, "icon") +
        '<div style="color:' +
        b.color +
        '">' +
        b.cloak +
        "<small>" +
        furQuality[rare] +
        "品 · " +
        (rare > previous ? "已收錄" : "轉化靈絲") +
        "</small></div>",
    );
    tone(755, 1585, 0.38, 0.056);
  });
}
function huntAdvance(t, dt) {
  const r = p.r;
  if (W.dead > 0 || W.type !== "wild") return;
  if (!r.huntNext && t.message) {
    W.training = null;
    const z = huntBegin();
    travel(z);
    guide("kill");
    W.training = t;
    t.zones++;
    t.prey = null;
    t.patrol = canPatrol();
    announce(t.message);
    note(
      "巡獵 · " + W.name + "　下一隻 " + huntBeasts[huntQuarry()].name,
      "#ffe8bb",
    );
    t.message = null;
    saveWorld();
    return;
  }
  if (t.prey) {
    if (t.prey.alive) huntMove(t.prey, dt);
    return;
  }
  if (huntReady()) {
    const h = W.hero,
      i = huntQuarry(),
      b = huntBeasts[i],
      k = r.huntTier;
    const m = (t.prey = spawn(
      clamp(h.x + (h.x < 1300 ? 200 : -200), 170, 2120),
      clamp(h.y, 310, 1050),
      i % 6,
      true,
    ));
    Object.assign(m, {
      apex: i + 1,
      high: false,
      rift: null,
      far: null,
      name: b.name,
      atk: Math.ceil(region80(W.lv).hp * (0.056 + k * 0.018)),
      next: 0.55,
      hazards: [],
      cycle: 0,
    });
    m.hp=m.max=Math.ceil(region80(W.lv).atk*[214,320,412][k]);
    W.target = W.enemy = m;
    W.to = null;
    announce("追獵 · " + b.name);
    note(b.move + "　" + b.hint, b.color);
    worldArt("wildHunter" + Math.floor(i / 6));
    return;
  }
  const [, elites, kings] = huntGoal();
  if (W.manual > 0 || W.to) return;
  const boss = r.huntGuard < kings && W.mobs.find((m) => m.boss && m.alive);
  if (boss) W.target = boss;
  else if (r.huntElite < elites && !W.target?.elite) {
    const nearestElite = nearest(
      W.hero,
      W.mobs.filter((m) => m.alive && m.elite && !m.summon && !m.boss),
    );
    if (nearestElite) W.target = nearestElite;
  }
}
