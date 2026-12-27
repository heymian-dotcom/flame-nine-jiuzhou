"use strict";
// Four expeditions beyond the rift. Each camp/checkpoint is independent.
// Reputation is cumulative, never a ticket. Levels can bypass the earlier leg.
const outChapters = [
  [
    "榕南",
    "碧翎",
    "舊時送去南方嘅稻種，竟然由一隻百歲犀鳥帶返嚟。跟羽毛嘅去向，搵返被記載成死人嘅屯軍。",
    "藤花再生",
    "每十秒以藤蔓纏住附近敵人，回復友軍氣血，重傷時額外回復。",
    "#8cf7bf",
  ],
  [
    "日西",
    "赤瞳",
    "沙海入面有三十六口泉。其中三十五口已經乾涸，最後嗰口有人肯用一城黃金嚟換。",
    "萬里流金",
    "以金刃斬向最遠三名敵人，再擊穿佢哋身邊嘅敵人。",
    "#ffd78a",
  ],
  [
    "永夜",
    "曜冰",
    "一支被困喺冰層下嘅船隊，喺寂靜三百年後，按時送返每日嘅平安信。",
    "雪域回響",
    "冰封附近敵人，向首領連發冰錐。凍結中嘅敵人承受額外一擊。",
    "#a2dfff",
  ],
  [
    "機天",
    "天機",
    "世界盡頭嘅機匠用齒輪複製咗一個太陽。但佢每行一圈，地上就會有一座城失去一日。",
    "倒轉天輪",
    "重置最長冷卻嘅一招，引爆身邊四道天雷，護體三秒。",
    "#ffaf72",
  ],
];
const outlands = [
  [
    1240,
    "千榕祠",
    "朱喙哨鳥",
    "翡翠羽蛇",
    "碧翎斬藤刀",
    "盤根鎖",
    "藤根先纏外圈再收緊。第一下企喺蛇身邊，第二下即刻跳出去。",
    0,
    "祠前仲有新鮮嘅軍糧。第一隊失蹤嘅屯軍啱啱先行過呢度。",
  ],
  [
    1280,
    "碎珊灘",
    "琉火蝦兵",
    "擎潮蟹伯",
    "赤珊藤甲",
    "雙鉗合潮",
    "兩邊蟹鉗會交叉剪落，之後沿住中間冒出水柱。先貼斜線縫，跟住走向岸邊。",
    1,
    "沙灘上嘅舊船板，刻住北方水師嘅名號。",
  ],
  [
    1320,
    "百骸沼",
    "沼澤獵蜥",
    "斷脊骨龍",
    "百骸牙冠",
    "龍骨陣",
    "三排骨刺會輪流升起。穿過第一排落返去嘅空位，避開最後一震。",
    2,
    "化石之間留低咗兩排馬蹄印，一排向前，一排向後。",
  ],
  [
    1360,
    "螢傘林",
    "螢菇卒",
    "月蕊巫姬",
    "夜蕊輕履",
    "寄生月種",
    "毒花由腳底連開三次。一路向橫跑，最後跟住青光入安全區。",
    3,
    "螢傘照亮咗木簡，上面寫住點樣將荒地變成水田。",
  ],
  [
    1400,
    "流金梯田",
    "禾靈",
    "割穗螳將",
    "垂穗佩",
    "稻浪三疊",
    "斜刃交錯之後重新橫掃。先行到交叉線外面，留一次躍身過最後一刀。",
    4,
    "田埂上排滿軍鞋。原來佢哋放低兵器，喺呢度落咗根。",
  ],
  [
    1440,
    "玄豹火壇",
    "幽林獵豹",
    "日冕豹神",
    "日輪牙戒",
    "獵日大祭",
    "豹神會封鎖外圈，向中間撲落。先入祭壇，跟住避開中央，再避四道火爪。",
    5,
    "守糧嘅人終於肯開口。佢哋將最後嘅種子送咗去日西。",
  ],
  [
    1480,
    "鏡鹽湖",
    "鹽牙獵犬",
    "銀翼鹽獅",
    "裂鏡彎刀",
    "鹽花映影",
    "第一下離開自己嘅倒影。反光會沿對角折返，再跳到相反方向。",
    6,
    "湖水愈來愈淺，一座平時浸喺水底嘅鹽倉露咗出嚟。",
  ],
  [
    1520,
    "萬鈴峽",
    "裂岩山羊",
    "鳴鐸角王",
    "鳴鈴鎖子甲",
    "金鈴山崩",
    "兩行山石一前一後跌落。留意黃圈嘅倒數，揀先爆嗰邊落腳。",
    7,
    "每響一次銅鈴，山上就有人倒下一車新鹽。",
  ],
  [
    1560,
    "碧泉驛",
    "琉璃刀衛",
    "藍焰泉主",
    "藍焰包金盔",
    "倒灌回泉",
    "水向兩邊倒灌，先入綠色河道，兩道刀浪會沿河口交叉。",
    1,
    "客商帶返一張當票，抵押品寫住泉眼三十五口。",
  ],
  [
    1600,
    "星帷沙丘",
    "旋月沙巫",
    "摘星術士",
    "夜行踏沙靴",
    "星盤連珠",
    "六點星光圍成一圈。第一擊唔好走遠，星光一散就離開中心。",
    4,
    "跟星圖搵到嗰個買家，竟然係一個一直生活喺雪地嘅人。",
  ],
  [
    1640,
    "金翼石殿",
    "沙岩隼",
    "守誓金像",
    "守泉雙翼璧",
    "封誓雙翼",
    "石像會拍低一對巨翼，入正前方嘅空隙，再向兩邊離開金環。",
    2,
    "殿內放住第一份契書，所有買賣都係為咗將泉水送上天。",
  ],
  [
    1680,
    "落霞天關",
    "紅巾騎",
    "赤駝大都督",
    "赤霞盟戒",
    "落日連營",
    "騎隊沿兩條窄路衝過。跟綠色通道走，最後一刻收住腳，避開箭雨。",
    0,
    "最後一口泉保住咗。大都督交出通往極北嘅航圖。",
  ],
  [
    1720,
    "白鯨冰縫",
    "冰脊海獸",
    "吞舟鯨蛟",
    "鯨骨裂冰槍",
    "裂海之歌",
    "冰面會分兩次裂開，企喺第一條裂縫隔籬，等裂紋一退就踏入去。",
    3,
    "百年前嘅海圖上面，用胭脂圈住一個今日先至結冰嘅海灣。",
  ],
  [
    1760,
    "極光獵場",
    "雪原蒼狼",
    "青角熊巫",
    "雲光獵袍",
    "逐光獵舞",
    "三個光圈由近到遠移動。跟到最後一圈先停低。",
    6,
    "每封信嘅蠟印都新淨得好似啱啱落筆。",
  ],
  [
    1800,
    "硫雪泉",
    "黑岩火靈",
    "沸泉山魈",
    "熔金雪盔",
    "寒熱相接",
    "內圈湧泉同外圈沸水交替。先出、再入，最後再出。",
    4,
    "溫泉下面有一條鎏金水道，流緊日西嘅泉水。",
  ],
  [
    1840,
    "紫晶天窟",
    "晶甲冰蛛",
    "千牙雪蓮",
    "紫棱飛靴",
    "七棱冰折",
    "三枝光柱會轉向，睇準白色虛線落點。下一輪避開同一位置嘅霜花。",
    7,
    "雪蓮入面封住嘅水手睜開眼。佢以為只係瞓咗半晝。",
  ],
  [
    1880,
    "凍帆舊港",
    "空骨水兵",
    "鎮海錨侯",
    "繫舟白玉",
    "死水拖錨",
    "鐵錨會喺你同船頭之間拖行，沿住兩條錨鏈中間跑，離開最後嗰撻浪。",
    5,
    "船艙仲有熱飯。每艘船嘅日晷都停喺同一刻。",
  ],
  [
    1920,
    "長夜王庭",
    "霜華戰隼",
    "永夜羽后",
    "永夜星環",
    "萬古極夜",
    "冰后會熄燈三次。企入暖光，再避交叉冰矛，最後回到另一盞燈。",
    2,
    "佢守住唯一一夜三百年，等你將天上嘅新太陽停低。",
  ],
  [
    1960,
    "潮輪機坊",
    "銅牙輪",
    "百臂輪師",
    "潮輪破甲刀",
    "水輪絞殺",
    "十字水輪轉動兩次，內圈有第二重機齒，喺白線之間留位。",
    1,
    "天工名冊第一頁係桃溪村嘅師傅。佢曾經試過帶住全村上天。",
  ],
  [
    2000,
    "紙鳶宮",
    "折紙靈狐",
    "丹頂紙鶴",
    "萬折紙鎧",
    "百摺剪影",
    "紙張由兩邊摺入嚟。先貼住中間摺痕，跟住離開最後一道剪口。",
    3,
    "一幅摺埋嘅舊地圖，攤開之後正好蓋住十國。",
  ],
  [
    2040,
    "浮玉天街",
    "金羽蜓",
    "撐天傘匠",
    "百巧雲冠",
    "傘骨風門",
    "開傘時要貼身，收傘時要避開傘尖。留意四面變向嘅風刃。",
    6,
    "傘匠話，佢每年都要為消失咗嘅一日重新造一把傘。",
  ],
  [
    2080,
    "震霄鐵爐",
    "電鎚衛",
    "雷火鑄君",
    "踏電神履",
    "九天落鎚",
    "兩把大鎚先向兩邊落，再轟正中心，跟住雷火會沿一條斜線傳開。",
    5,
    "鐵砧上放住嗰日原本應該鑄好嘅第一把農具。",
  ],
  [
    2120,
    "萬象儀台",
    "軌星銅鴞",
    "移星司辰",
    "斗柄天璣",
    "星軌逆行",
    "順住兩個青色星位行，轉盤逆轉嗰下要返去第一個星位。",
    7,
    "星軌只差一格就閉合。錯過今次，全天下又會少一日。",
  ],
  [
    2160,
    "天工日輪",
    "金焰機鳥",
    "赤日天工帝",
    "重光龍戒",
    "天地重光",
    "日輪先照外面，再爆中心，然後四道天火交叉。最後要跳入日冕。",
    0,
    "日輪停低。失去嘅嗰日返咗嚟，而桃溪村響起第一下晨鐘。",
  ],
].map(([lv, name, mob, boss, relic, move, hint, task, story], i) => ({
  i,
  lv,
  name,
  mob,
  boss,
  relic,
  move,
  hint,
  task,
  story,
  c: Math.floor(i / 6),
  j: i % 6,
  g: 18 + Math.floor(i / 6),
  art: "odysseyMap" + Math.floor(i / 2),
}));
const outMissions = [
  ["點烽", "依次企入三座烽臺，各守四秒，點齊綠火。"],
  ["引航", "貼住輜重車行，沿路清兵。離開架車太遠會停低。"],
  ["奪寶", "去金圈攞返兩箱物資，每次一箱，送返左邊營地。"],
  ["斷脈", "按次序打爆三個陣眼，未輪到嘅陣眼有護盾。"],
  ["解圍", "企喺藍圈入面守住據點二十四秒，清走企入圈內嘅敵人。"],
  ["擒旗", "擒住四名揹住紅旗嘅精英，唔使清晒其他人。"],
  [
    "救援",
    "企入綠圈幫三位傷兵包紮，每人三秒。按 E 可以加快救治。撐住伏兵，再帶佢哋去東營。",
  ],
  ["截運", "截停三隊過境運糧兵，唔好畀佢哋走到西邊。第三次走甩就會失敗。"],
];
const outWays = [
  ["毀糧", "斷敵後路。決戰時首領氣血少兩成，護甲削弱。"],
  ["救兵", "救出副將。每七秒有友軍箭雨支援，完成送額外軍餉。"],
  ["拓碑", "帶走碑文。決戰時首領更強，勝利多一件新裝，拓土功同鑄材提升。"],
];
function outDefaults() {
  const a = () => Array(24).fill(0);
  return {
    outFame: 0,
    outIndex: 0,
    outTier: 0,
    outSeason: 0,
    outAuto: true,
    outCamps: a(),
    outMarks: a(),
    outSides: a(),
    outAward: a(),
    outTroops: a(),
    outStars: a(),
    outSigil: a(),
    outExtra: a(),
    outArchive: a(),
    outPeak: a(),
    outParts: a(),
    outForge: a(),
    outTimes: a(),
    outStamp: 0,
    outTotal: 0,
    outLegacy: 0,
    outSolo: Array(4).fill(0),
    outClearTime: 0,
    outMix: false,
    outRun: 0,
  };
}
function readOutland(r) {
  for (let k of [
    "outCamps",
    "outMarks",
    "outSides",
    "outAward",
    "outTroops",
    "outStars",
    "outSigil",
    "outExtra",
    "outArchive",
    "outPeak",
    "outParts",
    "outForge",
    "outTimes",
  ]) {
    const top =
      {
        outCamps: 2,
        outMarks: 2,
        outSides: 3,
        outPeak: 7,
        outForge: 15,
        outStars: 7,
        outTroops: 7,
        outSigil: 24,
        outExtra: 12,
      }[k] ?? Number.MAX_SAFE_INTEGER;
    r[k] = r[k].slice(0, 24).map((x) => Math.min(top, x));
  }
  r.outSolo = r.outSolo.slice(0, 4).map((x) => Math.min(x, 20));
  r.outIndex = Math.min(23, r.outIndex);
  r.outTier = Math.min(r.outTier, 2);
  r.outLegacy = Math.min(4, r.outLegacy);
  for (let i = 0; i < 24; i++)
    if (r.outCamps[i] === 2 && !r.outSides[i]) r.outSides[i] = 1;
  if (r.outLegacy && !outComplete(r.outLegacy - 1, r)) r.outLegacy = 0;
}
function outID(a) {
  return (a.g - 18) * 6 + a.i;
}
function outItem(i) {
  const q = outlands[i];
  return { ...drop(q.g), i: q.j };
}
function outIcon(i, k = "Gear", css = "icon") {
  const q = outlands[i];
  return atlasSprite("odyssey" + k + q.c, q.j, css);
}
function outComplete(j, r = p.r) {
  return r.outArchive.slice(j * 6, j * 6 + 6).every(Boolean);
}
function outEarns(r = p.r) {
  return p.lv >= 1240;
}
function outOpen(i, r = p.r) {
  const q = outlands[i];
  return !!q && (!!r.outAward[i] || !!r.outCamps[i] || p.lv >= q.lv);
}
function outCredit(k, n = 1) {
  if (!outEarns()) return;
  const pts = {
    war: 16,
    defence: 12,
    siege: 9,
    guildwar: 18,
    cart: 6,
    familyCart: 10,
    duel: 5,
    spy: 5,
    brick: 5,
    raid: 4,
    fort: 5,
    dungeon: 8,
    tower: 2,
    guild: 3,
    arena: 4,
    omen: 6,
    assassin: 4,
    escort: 5,
    survey: 5,
    march: 11,
    sanctum: 10,
    watch: 14,
    sky: 8,
    cup: 9,
    trade: 6,
    rivalWin: 5,
    boat: 6,
    clanLord: 11,
    exam: 1,
    shoalWin: 11,
    capital: 4,
    farmOrder: 4,
    voyage: 8,
    boss: 1,
    hunt: 3,
    patrol: 5,
    palace: 12,
  };
  if (pts[k]) p.r.outFame += pts[k] * n;
}
function outNext() {
  const r = p.r;
  let q =
    outlands.find((a) => r.outCamps[a.i] && outOpen(a.i)) ||
    outlands.find((a) => outOpen(a.i) && !r.outAward[a.i]);
  if (!q) q = outlands.find((a) => !outOpen(a.i)) || outlands[r.outIndex];
  return q.i;
}
function outGearFactor(a) {
  return 1 + (p.r?.outForge?.[outID(a)] || 0) * 0.031;
}
function outStarsCount(i, r = p.r) {
  return [1, 2, 4].reduce((s, k) => s + Number(!!(r.outStars[i] & k)), 0);
}
function outSeasonBoost(r = p.r) {
  return 1 + 0.008 * Math.min(24, r.outTroops.filter((n) => n >= 3).length);
}
function outGroundCost(i) {
  const k = p.r.outTroops[i];
  return [2 + k * 2, Math.round((3 + k) * (k + 1) * 1300000)];
}
function outBuild(i) {
  const r = p.r;
  if (!r.outAward[i] || r.outTroops[i] >= 7) return;
  const [a, c] = outGroundCost(i);
  if (r.outStamp < a || p.cash < c) return toast("開疆印或者銅錢唔夠");
  r.outStamp -= a;
  p.cash -= c;
  r.outTroops[i]++;
  save();
  outDetail(i);
}
function outTune(i) {
  const r = p.r,
    t = r.outForge[i],
    k = t + 1;
  if (!r.outArchive[i] || t >= 15) return;
  if (r.outParts[i] < k || p.cash < k * 8000000)
    return toast("鑄材或者銅錢唔夠");
  r.outParts[i] -= k;
  p.cash -= k * 8000000;
  r.outForge[i]++;
  save();
  outArm(i);
}
function outPass(j) {
  if (!outComplete(j)) return;
  const r = p.r;
  r.outLegacy = r.outLegacy === j + 1 ? 0 : j + 1;
  save();
  outGallery(j);
}
function outChapterRaise(j) {
  const r = p.r,
    n = r.outSolo[j],
    cost = 6 + 3 * n;
  if (!outComplete(j) || n >= 20 || r.outStamp < cost) return;
  r.outSolo[j]++;
  r.outStamp -= cost;
  save();
  outGallery(j);
}
