"use strict";
// Independent of levels, the gate campaign and idle rewards. Dates are local civil days.
const marchCities = [
  [
    "煙雨柳津",
    "折葦刀客",
    "雨水沖走了浮橋，最後一艘渡船載着傷兵。",
    "借船運糧",
    "截斷蘆蕩",
    "渡口重張，船伕把舊槳刻成了軍符。",
  ],
  [
    "桃燈小市",
    "花燈夜叉",
    "萬盞花燈藏有火藥，市集還有人未走。",
    "開巷疏散",
    "水箭滅燈",
    "桃燈次第點亮，今夜再沒有一聲爆響。",
  ],
  [
    "鏡鹽沙汀",
    "白鹽巨蠍",
    "鹽鏡映出數百個敵影，真身藏在足印之下。",
    "分鹽換水",
    "撒沙辨跡",
    "鹽商重開南路，第一車白鹽送進了軍營。",
  ],
  [
    "獅頭寨",
    "醒獅山君",
    "山寨以醒獅傳令，三響鼓後便會落石封山。",
    "請來鼓手",
    "奇襲鼓樓",
    "彩獅在寨門叩首，向遠征軍送行。",
  ],
  [
    "石鐘山",
    "銅鐘力士",
    "山腹銅鐘一震，崖邊的棧道便裂開一截。",
    "重修棧道",
    "反敲銅鐘",
    "古鐘又回到山寺，風起時才輕響。",
  ],
  [
    "紙鳶谷",
    "引風夫人",
    "紙鳶捲走糧草，也帶來一封用血寫的求救信。",
    "放鳶回信",
    "纏斷風索",
    "孩子們收好了風線，留一隻紙鳶報平安。",
  ],
  [
    "千窯鎮",
    "青火窯龍",
    "窯火青得不尋常，老匠人認出了龍的鱗粉。",
    "引溪護窯",
    "碎瓦誘龍",
    "第一爐新瓷出窯，七城的名字刻在杯底。",
  ],
  [
    "麥浪平川",
    "鐮月將軍",
    "麥田就要收割，鐮刀騎兵已摸到村口。",
    "搶收軍糧",
    "埋伏麥田",
    "田埂響起收割的歌聲，稻草人穿着敵將的披風。",
  ],
  [
    "星螢水寨",
    "百目蟾王",
    "螢火忽明忽暗，水下睜開了無數隻眼睛。",
    "照亮水道",
    "雷擊淺灘",
    "漁家重掛網，星星又落回水裏。",
  ],
  [
    "五色丹崖",
    "飛虹女將",
    "崖上五色旗齊動，只有一條是真正的進山路。",
    "請獵戶領路",
    "偽造軍旗",
    "崖頂的彩旗縫成了五色的帳篷。",
  ],
  [
    "孤煙驛",
    "沙海巨蜥",
    "驛卒失蹤，沙下只露出半枚驛印。",
    "掘井尋人",
    "沙中設餌",
    "一匹快馬衝出驛站，捎着遲來的家書。",
  ],
  [
    "星盤古城",
    "天機監正",
    "城盤逆轉，昨夜的星位變成了今日的陷阱。",
    "校準星位",
    "逆轉機關",
    "觀星台再度指向北辰，商旅不再迷途。",
  ],
  [
    "龍骸灣",
    "骨潮戰鯊",
    "巨骨浮出海面，船隊被截在潮線之外。",
    "結船成橋",
    "魚叉列陣",
    "潮退後，一隻小船從巨骨間穿過。",
  ],
  [
    "潮音樓",
    "玉笛海妖",
    "玉笛一響，守樓的水師竟向自己人拔刀。",
    "塞耳護軍",
    "擊鼓亂音",
    "海上只聞潮音，水師掛起十四面捷旗。",
  ],
  [
    "霜竹寒林",
    "踏霜白虎",
    "冰竹一折，白虎便知道了我們的位置。",
    "裹足潛行",
    "敲竹誘敵",
    "霜痕漸遠，白虎回到林深處守着幼崽。",
  ],
  [
    "紅爐雪堡",
    "赤甲熊王",
    "爐門被撞開，堡內的雪水正在倒灌。",
    "分流雪水",
    "點燃熔爐",
    "鍛爐重新燃起，鐵匠打出第一把春犁。",
  ],
  [
    "萬卷藏樓",
    "墨羽書靈",
    "飛散的墨字幻化成兵，正一頁頁吞掉城史。",
    "搶救古卷",
    "潑水洗墨",
    "書吏翻到最後一頁，提筆寫下你的名字。",
  ],
  [
    "幽曇墓城",
    "冥花太后",
    "曇花只開一夜，枯萎時會帶走城中人的記憶。",
    "護住花種",
    "破開墓門",
    "黎明花落，城裏的人還叫得出彼此的名字。",
  ],
  [
    "雲梯劍閣",
    "斷岳劍聖",
    "萬劍封鎖雲梯，只有劍鞘落地時才有空隙。",
    "結盾攀梯",
    "空手奪劍",
    "萬劍歸鞘，雲海給大軍讓開一條路。",
  ],
  [
    "天河金堤",
    "鎏金神龜",
    "金堤即將決口，神龜卻把閘門當成了巢穴。",
    "開渠泄洪",
    "震甲移龜",
    "神龜浮上海面，龜背上站着最後一隊工匠。",
  ],
  [
    "萬國朝陽殿",
    "無冕戰皇",
    "二十城的軍旗懸在殿前，皇座上空無一人。",
    "諸城同盟",
    "直取皇座",
    "朝陽照進空殿。你收起王冠，讓二十一城各自掌燈。",
  ],
];
const m21Seals = ["流螢", "赤獅", "金穗", "星沙", "海月", "寒墨", "朝陽"],
  m21Relics = ["玉扣", "兵符", "將印"],
  m21Boons = [
    "首招威力提升",
    "護陣延長一秒",
    "加快行軍兩成",
    "第三招齊射增援",
    "救護多回 12 點",
    "首招冷卻減一秒",
    "武將傷害加一成",
  ],
  m21Names = ["護糧", "奪旗", "破陣", "城主", "皇旗", "奇襲", "輪迴征", "演練"],
  m21Orders = [
    ["驛道", "渡口", "林徑", "浮橋", "關隘", "城門"],
    ["點烽", "搶灘", "固守", "解圍", "連營", "拔旗"],
    ["探營", "奇襲", "斷糧", "暗渡", "摧城", "破軍"],
  ],
  m21Patterns = ["落雷", "橫掃", "熔圈", "縱斬", "三連星", "烈十字", "雙潮"],
  m21Mods = ["乘風", "鐵衛", "伏弩", "灼地", "狼群", "神射", "回春"],
  m21Traits = [
    "敵軍移動更快",
    "重甲兵帶頭衝陣",
    "每輪多一名弩手",
    "落雷雙發",
    "額外兩名突擊兵",
    "遠程弓射得更遠",
    "軍醫會為敵軍回復生命",
  ],
  m21Quotas = [24, 24, 24],
  m21One = 4;
function marchDefaults() {
  let d = restSerial(dayKey());
  return {
    m21Start: d,
    m21Through: d,
    m21Front: Array(63).fill(0), // Original outposts remain the permanent bonus ledger.
    m21Road80: Array(63).fill(0),
    m21Old80: Array(21).fill(0),
    m21Event80: 0,
    m21CycleDay80: d,
    m21Times80: Array(21 * 7).fill(0),
    m21Week80: 0,
    m21WeekBest80: Array(21).fill(0),
    m21Choice: Array(21).fill(0),
    m21Wins: Array(21).fill(0),
    m21Best: Array(21).fill(0),
    m21Gold: 0,
    m21Seal: 0,
    m21Formation: 0,
    m21Clears: 0,
  };
}
function m21Day(r = p.r) {
  const n = restSerial(dayKey());
  r.m21Through = Math.min(
    r.m21Start + 20,
    Math.max(n, r.m21Through, r.m21Start),
  );
  return r.m21Through - r.m21Start + 1;
}
function readMarch21(r, old = {}) {
  if (!r.m21Start || r.m21Start > 3000000) r.m21Start = restSerial(dayKey());
  r.m21Front = r.m21Front
    .slice(0, 63)
    .map((n, i) => Math.min(n, m21Quotas[i % 3]));
  for (let k of ["m21Choice", "m21Best", "m21Wins"]) r[k] = r[k].slice(0, 21);
  r.m21Choice = r.m21Choice.map((i) => Math.min(2, i));
  r.m21Formation %= 3;
  r.m21Gold &= 2097151;
  r.m21Event80 &= 2097151;
  r.m21CycleDay80 = Math.max(
    r.m21Start,
    Math.min(r.m21CycleDay80, r.m21Start + 36525),
  );
  r.m21Road80 = r.m21Road80.map((n) => Math.min(2, n));
  if (!Array.isArray(old.m21Road80))
    for (let i = 0; i < 21; i++) {
      // Six ordinary battles replace 72, round once per city. Assign the spare
      // credit to the route with the highest fractional completion.
      const lanes = r.m21Front.slice(i * 3, i * 3 + 3);
      const cleared = lanes.reduce((s, n) => s + n, 0);
      const count =
        cleared + Number(r.m21Wins[i] > 0) + Number(!!(r.m21Gold & (1 << i)));
      r.m21Old80[i] = count;
      const road = lanes.map((n) => Math.floor(n / 12));
      let missing = Math.ceil(cleared / 12) - road.reduce((a, n) => a + n, 0);
      for (const j of [0, 1, 2].sort(
        (a, b) => (lanes[b] % 12) - (lanes[a] % 12),
      )) {
        if (missing > 0 && road[j] < 2) {
          road[j]++;
          missing--;
        }
      }
      r.m21Road80.splice(i * 3, 3, ...road);
      if (count === 74) r.m21Event80 |= 1 << i;
    }
  if (r.m21Seal > 7 || !m21Complete(r.m21Seal - 1, r)) r.m21Seal = 0;
  m21Day(r);
  readSteward(r);
}
function m21Complete(q, r = p.r) {
  return q >= 0 && q < 7 && r.m21Wins.slice(q * 3, q * 3 + 3).every(Boolean);
}
function m21Stars(i, r = p.r) {
  return r.m21Road80.slice(i * 3, i * 3 + 3).filter((n) => n === 2).length;
}
function m21Total(i, r = p.r) {
  return (
    r.m21Road80.slice(i * 3, i * 3 + 3).reduce((s, n) => s + n, 0) +
    Number(!!r.m21Wins[i]) +
    Number(!!(r.m21Gold & (1 << i))) +
    Number(!!(r.m21Event80 & (1 << i)))
  );
}
function m21Round80(r = p.r) {
  const day = (r.m21CycleDay80 = Math.max(
    r.m21CycleDay80,
    restSerial(dayKey()),
  ));
  const week = Math.max(0, Math.floor((day - r.m21Start - 21) / 7) + 1);
  let seed = (week * 179 + 4573) >>> 0;
  const pool = Array.from({ length: 21 }, (_, i) => i),
    towns = [];
  while (towns.length < 3) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    towns.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return { week, towns };
}
function m21Affix80(i, week) {
  return Math.floor(seaRandom(week * 73 + i * 43, 1147) * 7) % 7;
}
function m21CanFight(i, l, r = p.r) {
  if (
    !Number.isInteger(i) ||
    i < 0 ||
    i >= m21Day(r) ||
    !Number.isInteger(l) ||
    l < 0 ||
    l > 7
  )
    return false;
  if (l === 7) return i === 0 && p.lv >= 2400;
  if (l === 6) {
    const round = m21Round80(r);
    return !!round.week && round.towns.includes(i);
  }
  if (!r.m21Choice[i]) return false;
  if (l < 3) return true;
  if (l === 5) return !!(r.m21Gold & (1 << i));
  if (l === 4) return m21Stars(i, r) === 3 && !!r.m21Wins[i];
  return (
    !!r.m21Wins[i] ||
    m21Stars(i, r) >= 1 ||
    (!!r.m21Old80[i] &&
      r.m21Front.slice(i * 3, i * 3 + 3).some((n) => n >= m21One))
  );
}
function empireAmp() {
  if (!p.r?.m21Wins) return 1;
  const r = p.r,
    earned = r.m21Front.map((n, j) =>
      Math.max(n, 12 * (r.m21Road80?.[j] || 0)),
    );
  return (
    1 +
    (r.m21Wins.filter(Boolean).length * 3 +
      earned.filter((n) => n === 24).length +
      Math.floor(earned.reduce((a, n) => a + Math.floor(n / m21One), 0) / 6) +
      r.m21Wins.filter((_, i) => r.m21Gold & (1 << i)).length * 2) /
      1000
  );
}
function m21Date(i) {
  let d = new Date((p.r.m21Start + i) * 86400000);
  return d.getUTCMonth() + 1 + " 月 " + d.getUTCDate() + " 日";
}
function m21Mod(i, l, n) {
  return (i * 2 + l * 3 + Math.floor(n / 4) + (n % 4) * 3) % 7;
}
function m21Gift(i) {
  return m21Seals[Math.floor(i / 3)] + m21Relics[i % 3];
}
function m21Prize(b) {
  const r = p.r,
    i = b.i,
    l = b.l,
    boss = l === 3 || l === 4,
    j = 3 * i + l,
    lines = [],
    newRelic = boss && !r.m21Wins[i],
    gold = l === 4 && !(r.m21Gold & (1 << i));
  if (l === 7) return ["演練完畢，唔消耗物資，唔記入正式戰績。"];
  if (l === 6) {
    const id = i * 7 + b.mod,
      old = r.m21Times80[id],
      t = Math.ceil(10 * b.t);
    r.m21Times80[id] = Math.min(old || Infinity, t);
    if (r.m21Week80 !== b.cycle) {
      r.m21Week80 = b.cycle;
      r.m21WeekBest80.fill(0);
    }
    r.m21WeekBest80[i] = Math.min(r.m21WeekBest80[i] || Infinity, t);
    lines.push(
      m21Mods[b.mod] +
        " · " +
        t / 10 +
        " 秒" +
        (old
          ? " · 舊紀錄 " +
            old / 10 +
            " 秒 · " +
            (t < old ? "快咗" : "慢咗") +
            Math.abs(t - old) / 10 +
            " 秒"
          : " · 首次留名"),
    );
  } else if (l === 5) {
    r.m21Event80 |= 1 << i;
    lines.push(m21TerrainNames80[i][0] + " · 奇襲成功");
  } else if (boss) {
    r.m21Wins[i]++;
    if (l === 3)
      r.m21Best[i] = Math.min(r.m21Best[i] || Infinity, Math.ceil(b.t));
    if (newRelic) {
      lines.push("十國戰圖 · "+creditTown80(i,r));
      lines.push("首勝 · " + m21Gift(i) + "　全境戰力 +0.3%");
      if (m21Complete((i / 3) | 0)) {
        r.m21Seal = ((i / 3) | 0) + 1;
        lines.push(
          "已佩戴 " + m21Seals[(i / 3) | 0] + "套印 · " + m21Boons[(i / 3) | 0],
        );
      }
    }
    if (gold) {
      r.m21Gold |= 1 << i;
      lines.push("皇旗到手 · 全境戰力 +0.2%");
    }
  } else if (b.n === r.m21Road80[j] && r.m21Road80[j] < 2) {
    r.m21Road80[j]++;
    r.m21Front[j] = Math.max(r.m21Front[j], r.m21Road80[j] * 12);
    if (r.m21Road80[j] === 2)
      lines.push(m21Names[l] + "全線收復 · 城主可挑戰 · 全境戰力 +0.1%");
    if (m21Stars(i) === 3) lines.push("三星達成 · 解鎖掃蕩");
  }
  r.m21Clears++;
  let cash = boss ? 18000 : 3200,
    goldDrop = gold ? 300 : newRelic ? 120 : boss ? 32 : 8,
    books = boss ? 12 : 2;
  p.cash += cash;
  p.gold += goldDrop;
  r.book += books;
  experience(need() * (newRelic ? 2 : boss ? 0.6 : 0.14));
  lines.push(num(cash) + " 銅錢　" + goldDrop + " 元寶　" + books + " 秘笈");
  if (boss || l >= 5 || b.n === 1) {
    r.universalSteel += gold ? 12 : boss ? 3 : 1;
    if (p.bag.length < 90) {
      let a = drop(grade80());
      addLoot(a);
      if (r.autoEquip) wearBest();
      lines.push("獲得 " + grades[a.g] + slots[a.i]);
    } else (lines.push("背包已滿 · 裝備折算 3,000 銅錢"), (p.cash += 3000));
    lines.push("萬用精鋼 ×" + (gold ? 12 : boss ? 3 : 1));
  }
  save();
  return lines;
}
