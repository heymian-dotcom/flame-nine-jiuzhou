"use strict";
// Every expedition has its own seed. A checkpoint holds the room number,
// the party's rewards and route choices. Reloading rebuilds the same layout.
const underworld = [
  [
    1740,
    "沉金沙井",
    "黃沙犀蜥",
    "黑日聖甲",
    "落日彎刀",
    "黃沙埋骨",
    "沙湧追住你連爆，等佢鎖定再走開。",
    "黃沙池下發現一封浸蠟嘅信。有人喺地下開咗一條官道。",
    "#ffcf75",
  ],
  [
    1800,
    "靛海冰穴",
    "冰角刃兔",
    "霜爪梟熊",
    "寒玉玄衣",
    "裂冰長矛",
    "狹縫沿冰面伸延。企入缺口，避開下一排冰矛。",
    "冰封咗百幾年嘅車轍，仍然有新鮮嘅腳印。",
    "#9bedff",
  ],
  [
    1860,
    "風鳶局",
    "銅翼隼",
    "逐風神匠",
    "赤隼冠",
    "風輪",
    "三道風刃會旋轉。繞過首領，唔好企喺正中心。",
    "小紙鳶穿過通氣孔，從地底捎返一粒蒲公英。",
    "#ffba79",
  ],
  [
    1920,
    "幽蘭石窟",
    "吞人蘭",
    "紫蕊蘭君",
    "夜蘭踏露",
    "花開花落",
    "先行近花心避外圍花粉，跟住退後。",
    "一行用花汁塗寫嘅細字，由牆腳一路伸延落去。",
    "#edbcff",
  ],
  [
    1980,
    "蝕鐵囚庭",
    "縛索鐵衛",
    "鎔爐巨靈",
    "鎮獄玉佩",
    "鎖刑",
    "兩面火牆夾埋。金圈係出口，跟住向前行。",
    "十條鐵鏈鎖住嘅嘢，原來只係一支未蘸墨嘅筆。",
    "#ffad77",
  ],
  [
    2040,
    "青瓷水府",
    "寄瓷蟹",
    "青瓷海王",
    "滄浪瓷戒",
    "碎瓷浪",
    "來回三陣橫浪，向水光缺口移動。",
    "打開瓷罐，聽到海水倒流。第二重地宮嘅圖散咗成六塊。",
    "#82ffdd",
  ],
  [
    2100,
    "百瞳石廟",
    "蛇影刺客",
    "百瞳蛇皇",
    "蛇信雙刃",
    "蛇眸",
    "睇清楚同時睜開嘅蛇眼，中間有一條窄路。",
    "蛇神收埋最後一隻眼，牆上顯出百年冇人行過嘅天梯。",
    "#bcf58c",
  ],
  [
    2160,
    "太虛星驛",
    "流星銀駒",
    "御星騎帥",
    "河漢鎧",
    "牽星墜",
    "三粒星先後墜落。踩到藍光可以借星光護身。",
    "天梯頂有間驛站。桌面有十二封寫好但未寄出嘅信。",
    "#acd2ff",
  ],
  [
    2220,
    "千燈戲樓",
    "機巧小旦",
    "赤面戲尊",
    "百戲鳳冕",
    "換面",
    "先避扇面再避背後嘅回馬槍，兩邊可以走。",
    "戲台空晒。幔後傳嚟鑼聲，竟然係有人敲緊地板求救。",
    "#ffe89d",
  ],
  [
    2280,
    "鳴雷古窯",
    "雷晶刺蝟",
    "金角震嶽",
    "雷火長靴",
    "九宮雷",
    "九格落雷之後有十字雷。離開發光嘅直線。",
    "爐火熄滅，燒好嘅白瓷上面印住一張熟悉嘅臉。",
    "#ffdc67",
  ],
  [
    2340,
    "霧隱茶山",
    "小熊茶盜",
    "負簍鶴仙",
    "竹心同結",
    "茶霧",
    "真茶香會發出綠光。香氣轉位前有金色提示。",
    "山上茶客等咗一百年。佢話畫師已經畫好山河，等你提字。",
    "#a7f986",
  ],
  [
    2400,
    "無字畫城",
    "水墨九狐",
    "執筆無名",
    "丹青龍環",
    "留白",
    "避開頭兩筆濃墨。最後一筆跟住唯一留白嘅地方。",
    "你寫低自己嘅名。畫紙展開，變返入村嗰日嘅天空。熄燈再點，十二座地宮又排成另一條路。",
    "#ffd5ae",
  ],
].map(([lv, name, mob, boss, relic, move, hint, story, color], i) => ({
  lv,
  name,
  mob,
  boss,
  relic,
  move,
  hint,
  story,
  color,
  i,
  c: Math.floor(i / 6),
  j: i % 6,
  g: 22 + Math.floor(i / 6),
  art: "labFloor" + Math.floor(i / 2),
}));
const labSets = [
  [
    "玄鑰",
    "破陣鎖",
    "每十秒放出追魂鎖鏈，連擊附近敵人並回復氣血。六件多跳四次，回復翻倍。",
  ],
  [
    "神繪",
    "妙筆生花",
    "每十秒畫出一名分身，重複你嘅職業招式。六件雙重落筆，縮短技能冷卻。",
  ],
];
const labBoon = [
  ["赤燈", "攻擊 +20%", "#ffa16a"],
  ["金鐘", "受到傷害減少約一成半", "#fff26e"],
  ["追影", "步速 +12%　躍身更快", "#96efaa"],
  ["飛星", "技能冷卻縮短一成半", "#a7eaff"],
  ["鳴玉", "每八秒回復 12% 氣血", "#8bffdc"],
  ["炙炎", "每五秒炸開附近敵人", "#ff947b"],
  ["鎖魂", "擊殺小怪時機關停頓兩秒", "#acb5ff"],
  ["千金", "通關時多一個寶匣", "#fbe692"],
];
const labScenes = [
  ["開鎖", "搵齊三條金鑰，去青色出口。"],
  ["危燈", "依次點亮三盞燈。數字會提示次序。"],
  ["擒首", "擊敗四名持印侍衛，打開通道。"],
  ["引路", "搵到書生，帶佢抵達出口。行太遠佢會停低。"],
  ["鎮石", "企入陣內各守三秒。守陣期間有伏兵。"],
  ["歸寶", "將兩件貢品逐件送返起點。"],
  ["破咒", "依次打破三粒壓住地脈嘅咒石。"],
  ["星橋", "穿過四個星位。每一段會開放一個新星位。"],
  ["靈息", "搵到泉水，再取火種，最後搵爐。行啱次序先可以開門。"],
];
const labRoutes = [
  ["安道", "少啲精英，回復氣血。", 0],
  ["密道", "多一個匣，精英守路。", 1],
  ["險道", "多兩個匣。機關密集，敵人更強。", 2],
];
const labTides = [
  ["平靜", "機關照常運作。"],
  ["回春", "敵人每八秒回復氣血。"],
  ["殘燼", "敵人陣亡會留低一團火種。"],
  ["夜巡", "視野縮短。額外獲得一個寶匣。"],
  ["奔流", "敵人移速加快。"],
  ["雙生", "每開一個寶匣會招來伏兵。"],
  ["冬至", "機關落招加快。"],
];
function labDefaults() {
  return {
    labSeed: 0,
    labIndex: 0,
    labRoom: 0,
    labTier: 0,
    labPath: Array(5).fill(0),
    labBless: Array(8).fill(0),
    labChoice: false,
    labHP: 1000,
    labTime: 0,
    labCache: 0,
    labDeaths: 0,
    labAttempts: 0,
    labRun: 0,
    labUnique: 0,
    labSoul: 0,
    labChest: 0,
    labTide: 0,
    labHunt: 0,
    labMarks: 0,
    labWins: Array(12).fill(0),
    labGrade: Array(12).fill(0),
    labQuick: Array(12).fill(0),
    labArchive: Array(12).fill(0),
    labUp: Array(12).fill(0),
    labLegacy: 0,
    labTreasure: true,
    labAuto: true,
    labToday: 0,
    labDates: Array(12).fill(0),
  };
}
function readLab(r) {
  for (const [k, n] of Object.entries({
    labPath: 3,
    labBless: 5,
    labGrade: 7,
    labUp: 18,
  }))
    r[k] = r[k].map((t) => Math.min(t, n));
  r.labIndex = Math.min(11, r.labIndex);
  r.labRoom = Math.min(5, r.labRoom);
  r.labTier = Math.min(2, r.labTier);
  r.labTide = Math.min(6, r.labTide);
  r.labHP = clamp(r.labHP, 1, 1000);
  r.labUnique = r.labWins.filter(Boolean).length;
  if (!r.labSeed || (r.labChoice && r.labRoom > 4)) r.labChoice = false;
  if (r.labLegacy > 2 || (r.labLegacy && !labComplete(r.labLegacy - 1, r)))
    r.labLegacy = 0;
}
function labID(a) {
  return (a.g - 22) * 6 + a.i;
}
function labArt(i, key = "Loot", extra = "icon") {
  return atlasSprite("lab" + key + Math.floor(i / 6), i % 6, extra);
}
function labComplete(c, r = p.r) {
  return r.labArchive.slice(c * 6, c * 6 + 6).every(Boolean);
}
function labOpen(i, r = p.r) {
  const q = underworld[i];
  return (
    !!q &&
    (!!r.labWins[i] ||
      (!!r.labSeed && r.labIndex === i) ||
      (p.lv >= q.lv && (!i || !!r.labWins[i - 1])))
  );
}
function labSuggested() {
  const r = p.r;
  return r.labSeed
    ? r.labIndex
    : (underworld.find((q) => !r.labWins[q.i])?.i ?? (r.day + 2) % 12);
}
function labTideDay(i) {
  return 1 + ((i * 5 + p.r.day) % 6);
}
function labChapter() {
  return 1000 + ((p.r.day * 17 + 97 * p.r.labRun) % 239890);
}
function labRand(s) {
  let n = s >>> 0;
  return function (next = 1) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return (n / 4294967296) * next;
  };
}
function labDeal(a, f) {
  const t = a.slice();
  for (let i = t.length - 1; i > 0; i--) {
    const k = Math.floor(f(i + 1));
    [t[i], t[k]] = [t[k], t[i]];
  }
  return t;
}
function labPlan(seed, i, room, route = 0) {
  let f = labRand(seed + i * 359 + 73),
    order = labDeal([0, 1, 2, 3, 4, 5, 6, 7, 8], f);
  return room === 5
    ? 9
    : order[
        room + (room < 4 && route && route === ((i + room) % 2) + 1 ? 5 : 0)
      ];
}
function labOffers(r = p.r) {
  const f = labRand(r.labSeed + 9973 * r.labRoom + 53 * r.labIndex);
  return labDeal([0, 1, 2, 3, 4, 5, 6, 7], f).slice(0, 3);
}
function labRate(id) {
  return 1 + 0.033 * (p.r?.labUp?.[id] || 0);
}
function labSmith(i) {
  const r = p.r,
    q = underworld[i];
  if (!q || !r.labArchive[i]) return;
  const k = r.labUp[i],
    cost = 8 + k * 4;
  if (k >= 18 || r.labSoul < cost) return;
  r.labSoul -= cost;
  r.labUp[i]++;
  save();
  labItemPage(i);
  toast("燈紋 +" + (k + 1));
}
function labPass(c) {
  if (!labComplete(c)) return;
  const r = p.r;
  r.labLegacy = r.labLegacy === c + 1 ? 0 : c + 1;
  save();
  labCollection(c);
}
function labRelics(g, visible) {
  const s = g || W,
    a = s.stats,
    h = s.hero,
    r = p.r;
  if (!a.sets) return;
  for (let j = 0; j < 2; j++) {
    const n = a.sets[j + 15],
      double = n === 6;
    if (n < 4 && r.labLegacy !== j + 1) continue;
    const col = j ? "#ffbeb3" : "#5ef7fb",
      title = labSets[j][1];
    const live = visible.filter(
      (m) => m.hp > 0 && (!W.lab || g || labSight(W.lab, W.hero, m)),
    );
    if (!live.length) continue;
    if (g) {
      fx("ring", h, { r: 178, c: col }, 0.47);
      label(h, title, col, 21);
    } else {
      fxW("halo", h.x, h.y, { r: 243, c: col }, 0.6);
      pop(h, title, col, 22);
    }
    const strike = (m, p, t) => {
      if (!m || m.hp <= 0) return;
      if (g) {
        hit(m, p * a.atk);
        fx("ring", m, { r: 58, c: col }, 0.38);
      } else {
        deal(m, p * a.atk, false);
        fxW("shot", t.x, t.y - 76, { tx: m.x, ty: m.y - 77, c: col }, 0.35);
      }
    };
    if (j === 0) {
      let t = h;
      for (let k = 0; k < (double ? 11 : 7); k++) {
        const next =
          live
            .filter((m) => m.hp > 0 && m !== t)
            .sort((x, y) => distance(t, x) - distance(t, y))[0] ||
          live.find((m) => m.hp > 0);
        if (!next) break;
        strike(next, 1.55, t);
        t = next;
      }
      h.hp = Math.min(a.hp, h.hp + a.hp * (double ? 0.26 : 0.13));
    } else {
      let job = r.job;
      if (!g)
        for (let k of double ? [-1, 1] : [1])
          fxW("labEcho", h.x + 87 * k, h.y - 26, { job, f: h.face }, 1.25);
      const loops = double ? 2 : 1;
      for (let k = 0; k < loops; k++) {
        const q = live
          .filter((m) => m.hp > 0)
          .sort((x, y) => distance(h, x) - distance(h, y));
        for (let m of q.slice(0, [6, 4, 8, 2, 5, 4][job]))
          strike(m, [3, 4, 2.5, 7, 3.4, 3][job], h);
        if (job === 5) h.hp = Math.min(a.hp, h.hp + 0.14 * a.hp);
        if (job === 4) for (let u of q.slice(0, 3)) strike(u, 1.8, h);
      }
      if (double) {
        let a = g ? g.cd : W.cool;
        for (let k = 0; k < 4; k++) a[k] = Math.max(0, a[k] - 3);
      }
    }
  }
}
