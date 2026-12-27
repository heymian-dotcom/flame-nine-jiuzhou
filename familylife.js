"use strict";
// The same eighteen memories are available to adoptive and married households.
// Each choice adds two points to a field and one point to the rotating interest.
const nursery = [
  ["小棠", "鍾意聽雨打瓦片，雨大嗰陣，聽聽吓就會笑。"],
  ["阿澄", "遠遠見到渡船嘅白帆，就會用雙手學隻雀咁拍翼。"],
  ["雁兒", "有一張畫住海嘅舊布，抱住塊布先肯瞓。"],
  ["雲生", "一見水車轉就睜大眼，停低咗仲會指住佢。"],
  ["竹君", "村裡隻狗成日走嚟床邊瞓，佢張被有一半留畀隻狗。"],
  ["阿柏", "聽到雀仔叫，識得跟住叫兩聲。"],
];
const upbringing = [
  [
    "聽見第一場雨",
    "細雨打喺瓦片，簷下坐住一個眼光光嘅小朋友。",
    "唱一首童謠",
    "用竹筒接雨",
    "攬住一齊聽",
  ],
  [
    "第一句說話",
    "學識講『返嚟』，每次有人出入都嗌一聲。",
    "講個歸家故事",
    "一齊做門鈴",
    "去門口迎客",
  ],
  [
    "河堤上面",
    "風將紙鳶捲上樹，隔籬個細路急到喊。",
    "諗辦法畫路線",
    "砌長竹竿",
    "借自己嗰隻",
  ],
  [
    "走失嘅羊仔",
    "白羊跟咗入院，耳背有半個淡咗色嘅紅印。",
    "查村口告示",
    "整個草圈認記",
    "先餵水同草",
  ],
  [
    "失物招領",
    "路上執到一串冇名嘅銅匙，應該屬於邊一戶？",
    "寫招領字條",
    "睇鎖匙齒紋",
    "陪住逐戶問",
  ],
  [
    "街市第一日",
    "攤檔得返一籃桃，落雨喇，陶伯仲未收得檔。",
    "幫陶伯埋數",
    "摺個防水棚",
    "幫手送貨",
  ],
  [
    "家塾開課",
    "先生喺黑板畫咗個方格，話格裡面可以有成個世界。",
    "寫首四句詩",
    "畫一座小城",
    "約同窗一齊畫",
  ],
  [
    "半頁殘書",
    "書院有本小書浸濕咗，最尾一頁睇唔清。",
    "諗一個結局",
    "試吓修補紙張",
    "搵老人家講古",
  ],
  [
    "放河燈",
    "每盞燈都會飄去唔同方向。點樣認得自己嗰盞？",
    "寫上自己個名",
    "摺一朵蓮花",
    "同朋友綁埋",
  ],
  [
    "橋邊小磨坊",
    "磨坊嘅水輪轉得慢咗，出唔切麵粉做節。",
    "計輪軸轉速",
    "清走水草",
    "派米畀等候嘅人",
  ],
  [
    "趕墟",
    "童年第一筆零用錢，只夠買一樣。",
    "買一本舊遊記",
    "買一盒彩泥",
    "買隻受傷乳鴿",
  ],
  [
    "修舊船",
    "幾塊船板漏水。阿公話自己以前都試過喺呢度擱淺。",
    "畫低水深",
    "補好船板",
    "陪阿公睇河",
  ],
  [
    "山草藥",
    "藥師帶班學生上山，一時間喺草叢聽到沙沙聲。",
    "分辨足印",
    "砌個觀察筒",
    "扶同學退後",
  ],
  [
    "月下信鴿",
    "信鴿飛到窗邊，腳上條繩纏住枯枝。",
    "記錄飛行方向",
    "拆開繩結",
    "幫信鴿敷藥",
  ],
  [
    "最後一盞燈",
    "村學最後熄燈嗰班人，想留份禮物畀後來嘅師弟妹。",
    "編本村史",
    "修理課桌",
    "辦個助學會",
  ],
  [
    "送別",
    "同窗要坐船去遠方讀書，仲有半日就出發。",
    "寫封餞別信",
    "送個銅指南",
    "親手煮碗麵",
  ],
  [
    "村中大事",
    "河水沖歪咗橋躉。過幾日就係一年一次嘅墟期。",
    "重排墟期同路線",
    "起座臨時便橋",
    "帶老人家搭船",
  ],
  [
    "成年禮",
    "將第一晚接到嘅雨水器皿擺上案頭。今次由自己決定，想留咩畀桃溪村？",
    "一本寫滿地名嘅書",
    "一座會轉嘅木磨",
    "一間夜診醫館",
  ],
];
const schoolSubjects = [
  ["學問", "#89dafe"],
  ["手藝", "#ffd588"],
  ["仁心", "#aeefa4"],
];
const homeCare = [
  ["安置搖籃", "ore", 6, "採集晶礦，請石開打幾粒圓頭釘，固定搖籃。"],
  ["尋訪郎中", "herb", 8, "送靈草去醫館，請青蘿上門睇一睇。"],
  ["迎接家人", "cart", 1, "護送載住冬衣、米糧同村民祝福嘅鏢車入村。"],
];
const alumniJobs = [
  [
    "修史官",
    0,
    0,
    "exam",
    1,
    "整理塾中舊卷",
    "秘笈",
    20,
    "book",
    "一頁頁補寫災後嘅縣志，為無名氏添上姓名。",
  ],
  [
    "驛丞",
    0,
    2,
    "trade",
    1,
    "護送兩地書信",
    "保色令",
    3,
    "wayWrits",
    "重開水陸驛站，話封信幾遠都送得到。",
  ],
  [
    "造船師",
    1,
    0,
    "boat",
    1,
    "測試新船身",
    "木料",
    6,
    "timber",
    "將舊船木做成一艘新船，重新接通南岸。",
  ],
  [
    "鑄劍師",
    1,
    1,
    "dungeon",
    2,
    "取回深洞礦石",
    "精鋼",
    6,
    "fineIngot",
    "重新點起石開師傅間鐵鋪嘅爐火，幫人修刀又修犁。",
  ],
  [
    "懸壺醫師",
    2,
    2,
    "herb",
    12,
    "巡山採靈草",
    "甘霖",
    2,
    "rainDrops",
    "開咗間夜診醫館，門口一向點住盞燈。",
  ],
  [
    "馴鷹師",
    2,
    1,
    "tame",
    1,
    "野外救護靈獸",
    "育獸石",
    4,
    "trailSoul",
    "帶住信鷹翻山越嶺，把第一份歸信送返村。",
  ],
];
const familyContrib = {
  guild: 2,
  clanLord: 7,
  guildwar: 6,
  familyCart: 5,
  cup: 5,
  boat: 4,
  feast: 3,
  farmOrder: 3,
  shoal: 3,
  defence: 4,
};
const familyPay = [
  [8, 25000, 22, 4],
  [20, 65000, 46, 8],
  [45, 128000, 88, 12],
  [80, 235000, 138, 18],
  [125, 330000, 198, 26],
];
function schoolDefaults() {
  return {
    homePupil: 0,
    homeUnion: 0,
    homePart: 0,
    homePaid: 0,
    homeStartSecond: 0,
    homeBonusSec: 0,
    homeYear: 0,
    homeScore: [0, 0, 0],
    homeTrail: Array(18).fill(0),
    homeClass: Array(6).fill(0),
    homeKind: Array(6).fill(0),
    homeStudy: Array(18).fill(0),
    homeHistory: Array(6).fill(0),
    homeProgress: Array(6).fill(0),
    homeSent: Array(6).fill(0),
    homeDay: 0,
    homeDegree: 0,
    homeScored: 0,
    homeDeeds: 0,
    homeWeek: 0,
    homeWealth: [0, 0, 0],
    homeTax: 0,
    homePrizes: 0,
  };
}
function readSchool(r) {
  r.homePupil = Math.min(r.homePupil, 6);
  r.homeYear = Math.min(18, r.homeYear);
  r.homePart = Math.min(r.homePart, 3);
  r.homeUnion = Math.min(r.homeUnion, 3);
  r.homeStartSecond = Math.min(r.homeStartSecond, Math.floor(r.minutes * 60));
  r.homeClass = r.homeClass.slice(0, 6).map((n) => Math.min(n, 6));
  r.homeKind = r.homeKind.slice(0, 6).map((n) => Math.min(n, 3));
  r.homeTrail = r.homeTrail.slice(0, 18).map((n) => Math.min(n, 3));
  r.homeScore = r.homeScore.slice(0, 3).map((n) => Math.min(54, n));
  if (r.homePupil && r.homeClass[r.homePupil - 1]) r.homePupil = 0;
  r.homeDegree = r.homeClass.filter(Boolean).length;
}
function familyBank() {
  const r = p.r;
  if (!r.homeWeek && !r.homeDeeds && !r.homeDegree) return;
  const newWeek = leagueDate().monday;
  if (r.homeWeek !== newWeek) {
    r.homeDeeds = r.homeTax = 0;
    r.homeWeek = newWeek;
  }
  if (r.homeDay !== r.day) {
    r.homeDay = r.day;
    r.homeProgress.fill(0);
  }
}
function householdCredit(k, n) {
  const r = p.r;
  if (!n || k === "kill" || k === "elite" || k === "battle") return;
  if (r.homePupil) {
    if (r.homePart < 3) {
      const [name, task, goal] = homeCare[r.homePart];
      if (k === task && r.homePaid < goal) {
        r.homePaid = Math.min(goal, r.homePaid + n);
        if (r.homePaid === goal) note("別院 · " + name + "已完成", "#ffd48b");
      }
    } else if (familyContrib[k]) r.homeBonusSec += n * 60;
  }
  if (!r.guild && !r.homeDegree) return;
  if (!r.homeWeek) r.homeWeek = leagueDate().monday;
  familyBank();
  if (r.guild && familyContrib[k]) {
    const before = r.homeDeeds;
    r.homeDeeds += familyContrib[k] * n;
    familyPay.forEach(([cap, silver, jade, mark]) => {
      if (before < cap && r.homeDeeds >= cap) {
        r.homeWealth[0] += silver;
        r.homeWealth[1] += jade;
        r.homeWealth[2] += mark;
        r.homeTax++;
        note("家族獎金 · 達到 " + cap + " 功", "#fbda7b");
      }
    });
  }
  if (r.homeDegree)
    r.homeClass.forEach((v, i) => {
      if (!v || r.homeSent[i] === r.day) return;
      const job = alumniJobs[v - 1];
      if (job[3] !== k || r.homeProgress[i] >= job[4]) return;
      r.homeProgress[i] = Math.min(job[4], r.homeProgress[i] + n);
      if (r.homeProgress[i] === job[4])
        note(nursery[i][0] + " · 已備好回禮", "#afeddc");
    });
}
function schoolStatus(r = p.r) {
  const i = r.homePupil - 1;
  if (i < 0) return r.homeDegree === 6 ? "六位已經成家立業" : "接小朋友返村";
  const a = nursery[i][0] + " · ";
  if (r.homePart < 3)
    return (
      a +
      homeCare[r.homePart][0] +
      " " +
      r.homePaid +
      "/" +
      homeCare[r.homePart][2]
    );
  return (
    a +
    (r.homeYear < 18
      ? r.homeYear + " 歲　·　可上 " + studyTime() + " 課"
      : "成年禮")
  );
}
function studyTime() {
  let r = p.r;
  return Math.min(
    18 - r.homeYear,
    Math.max(
      0,
      Math.floor((r.minutes * 60 - r.homeStartSecond + r.homeBonusSec) / 240) -
        r.homeYear,
    ),
  );
}
function startFamily(i, union) {
  const r = p.r;
  if (
    !nursery[i] ||
    r.homeClass[i] ||
    r.homePupil ||
    !r.house ||
    (union && (!r.marriage || !r.partner))
  )
    return;
  r.homePupil = i + 1;
  r.homeUnion = union ? r.partner : 0;
  r.homePart = r.homePaid = r.homeYear = r.homeBonusSec = 0;
  r.homeStartSecond = Math.floor(r.minutes * 60);
  r.homeScore.fill(0);
  r.homeTrail.fill(0);
  save();
  houseSchool();
}
function homeMilestone(j) {
  const r = p.r,
    q = homeCare[j];
  if (!r.homePupil || !q || j !== r.homePart || r.homePaid < q[2]) return;
  r.homePart++;
  r.homePaid = 0;
  if (r.homePart === 3) {
    r.homeStartSecond = Math.floor(r.minutes * 60);
    r.homeBonusSec = 0;
    r.pots += 12;
    r.gem += 8;
  }
  save();
  houseSchool();
}
function preferredTopic(i, year) {
  return (year + (i + 1) * 2 + Math.floor(year / 3)) % 3;
}
function teachAtHome(year, q) {
  const r = p.r,
    i = r.homePupil - 1;
  if (
    i < 0 ||
    r.homePart !== 3 ||
    !studyTime() ||
    r.homeYear !== year ||
    !schoolSubjects[q] ||
    year >= 18
  )
    return;
  r.homeScore[q] += 2;
  r.homeScore[preferredTopic(i, year)]++;
  r.homeTrail[year] = q + 1;
  r.homeYear++;
  save();
  houseSchool();
}
function homeQualified(z, scores = p.r.homeScore) {
  const role = alumniJobs[z];
  return (
    !!role &&
    scores[role[1]] >= 12 &&
    (role[1] === role[2] || scores[role[2]] >= 10)
  );
}
function graduateHome(i, z) {
  const r = p.r;
  if (
    i !== r.homePupil - 1 ||
    !nursery[i] ||
    r.homeYear !== 18 ||
    !homeQualified(z)
  )
    return;
  r.homeClass[i] = z + 1;
  r.homeKind[i] = r.homeUnion;
  r.homeStudy.splice(i * 3, 3, ...r.homeScore);
  r.homeHistory[i] = r.homeTrail.reduce((v, n) => v * 3 + (n - 1), 0);
  r.homeDegree++;
  r.homePupil = 0;
  r.homeYear = 0;
  r.homeProgress[i] = 0;
  r.homePart = 0;
  r.gem += 20;
  r.moonInk += 6;
  r.orderMoney += 60;
  r.orderLifetime += 60;
  grantLevels(15);
  save();
  familyAlbum(i);
}
function claimFamilyBonus() {
  today();
  familyBank();
  const r = p.r;
  if (!r.homeWealth.some(Boolean)) return;
  const [a, b, c] = r.homeWealth;
  p.cash += a;
  p.gold += b;
  r.warCash += c;
  r.homeWealth.fill(0);
  r.homePrizes++;
  save();
  kinTreasury();
  toast("銅錢 +" + num(a) + "　元寶 +" + b + "　軍餉 +" + c);
}
function familyReturn(i) {
  today();
  familyBank();
  const r = p.r,
    v = r.homeClass[i],
    job = alumniJobs[v - 1];
  if (!job || r.homeSent[i] === r.day || r.homeProgress[i] < job[4]) return;
  r.homeSent[i] = r.day;
  r[job[8]] += job[7];
  r.homeScored++;
  p.gold += 12;
  r.contribution += 5;
  save();
  familyAlbum(i);
  toast(job[6] + " +" + job[7] + "　元寶 +12　家族貢獻 +5");
}
