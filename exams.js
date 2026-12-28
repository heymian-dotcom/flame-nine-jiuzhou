"use strict";
// Fixed session seeds make the same question and option order survive a reload.
const examLessons = [
  [
    "要連續幾場打同一個副本，應該揀邊項？",
    "連刷副本",
    "連續練功",
    "王城會戰",
    "每日行程",
    "喺副本揀連刷，可以預設要幾場同優先揀邊種增益。",
  ],
  [
    "想同另外一國一齊出兵，要做邊件事？",
    "同對方結盟",
    "遷往對方國家",
    "轉職",
    "換套時裝",
    "天下圖入面可以送禮同締結盟約，有盟國時出兵會獲得援軍。",
  ],
  [
    "皇城爭帝要先稱王，仲要令幾多個其他國家臣服？",
    "三國",
    "兩國",
    "五國",
    "九國",
    "揀敵國後打十國遠征。令三國臣服，就有資格爭皇位。",
  ],
  [
    "守城時有一批兵直衝城樓。要優先攔邊種？",
    "攻城兵",
    "自己嘅援軍",
    "友軍戰車",
    "軍醫",
    "攻城兵會直撲城樓。打守城戰嗰陣按 Q 召援，仲會回復部分城防。",
  ],
  [
    "皇鏢成功想增加基本銅錢收益，可以先用邊一樣？",
    "護鏢金令",
    "悟道丹",
    "尋寶露",
    "金瘡藥",
    "商城買完要去百寶袋用。起鏢嗰刻會記低護鏢金令嘅加成。",
  ],
  [
    "十國戰事入面 E 係咩軍令？",
    "萬箭齊發",
    "擂鼓",
    "召援",
    "敲鐘",
    "Q 召援，E 萬箭，R 擂鼓。敵軍聚集嘅時候先射箭。",
  ],
  [
    "返去鍛造之前，唔想心儀嘅裝備畀自動換走，可以點做？",
    "鎖定裝備",
    "擂鼓",
    "去釣魚",
    "換國家",
    "武庫有鎖定功能，會保護你想保留嘅裝備。",
  ],
  [
    "商城軍餉喺邊度賺得到？",
    "國戰同押鏢",
    "改角色名",
    "領取外觀",
    "打開小地圖",
    "刺探、搬磚、家族鏢、會戰同國戰等行動都有軍餉。",
  ],
  [
    "想一邊練級一邊自動轉去合適嘅獵場，應該用咩？",
    "連續練功",
    "釣魚",
    "家族聯賽",
    "試戰域主",
    "連續練功會跟等級搵獵場。原地切換自動戰鬥只會打附近嘅怪。",
  ],
  [
    "喺副本見到兩名護法互相復活，應該點打？",
    "十二秒內連續擊倒",
    "先返村交任務",
    "等齊三分鐘",
    "避開藥車",
    "行宮嘅禁軍雙璧，第一位倒下後會開始十二秒復活倒數。",
  ],
  [
    "十二行宮嘅生肖護符最多可以戴幾個？",
    "三個",
    "一個",
    "九個",
    "十二個",
    "護符匣有三個位。湊齊三合生肖會額外提高攻擊同氣血。",
  ],
  [
    "龍王出「鐘樓夜火」，見到金圈縮入綠邊要做乜？",
    "撳 R 敲鐘",
    "撳 E 打鼓",
    "企喺紅圈中心",
    "回城",
    "鐘聲會愈響愈密，逐下跟提示反敲。",
  ],
  [
    "以下邊組可以組成水局？",
    "鼠、龍、猴",
    "牛、龍、猴",
    "鼠、雞、羊",
    "兔、羊、豬",
    "申子辰三合水局。另一組亥卯未係木局。",
  ],
  [
    "去邊度可以學陣法，揀最多四名副將出戰？",
    "組隊好友",
    "星海開拓",
    "廣場比武",
    "競投",
    "先結識及招募同伴，再編隊同選擇陣法。",
  ],
  [
    "想保留份存檔搬去另一部機，最穩陣係點做？",
    "先匯出 JSON",
    "只轉去軍營",
    "先轉職",
    "只係返城",
    "右上角設定匯出，另一部機喺設定匯入。每個瀏覽器嘅儲存分開。",
  ],
  [
    "四域首領未夠等級又想練走位，可以點做？",
    "試戰",
    "拜師",
    "起鏢",
    "拎城稅",
    "試戰可以先練習，冇正式戰利品。等級達標再去討伐。",
  ],
  [
    "第一個用遊戲幣買嘅悟道丹，幾時開始計時？",
    "喺百寶袋使用時",
    "入商城時",
    "揀數量時",
    "改名時",
    "用咗先生效，按遊戲入面嘅活動時間扣。",
  ],
  [
    "今次行宮揀咗「機巧」祝福，會得到咩幫助？",
    "考驗時間延長",
    "即刻得一隻戰寵",
    "宮主唔再出手",
    "裝備升一品",
    "機巧延長破招時間，適合需要走位同睇提示嘅挑戰。",
  ],
  [
    "揀「國探」國策，最適合跟住做咩？",
    "刺探同搬磚",
    "釣魚",
    "改名",
    "換衣服",
    "國探期間，刺探同搬磚各有額外經驗同軍餉。",
  ],
  [
    "家族龍舟賽嘅主要操作係咩？",
    "跟節拍划槳",
    "按次序點宮燈",
    "同敵人換裝備",
    "採集晶礦",
    "睇下一槳嘅提示，配合節奏划，仲有戰術可以用。",
  ],
];
const civilLessons = [
  [
    "十二地支入面，辰對應邊種生肖？",
    "龍",
    "虎",
    "兔",
    "蛇",
    "子鼠、丑牛、寅虎、卯兔，跟住就到辰龍。",
  ],
  [
    "行軍文書寫住「未時點兵」，大約係而家幾點？",
    "下午一至三點",
    "早上七至九點",
    "中午十一至一點",
    "下晝五至七點",
    "未時排喺午時之後，一個時辰約等於兩小時。",
  ],
  [
    "書房有一套文房四寶。紙、墨、硯，仲爭邊樣？",
    "筆",
    "印",
    "琴",
    "書",
    "文房四寶係筆、墨、紙、硯。",
  ],
  [
    "五行相生，金生水，水生咩？",
    "木",
    "火",
    "土",
    "金",
    "五行相生係木生火、火生土、土生金、金生水、水生木。",
  ],
  [
    "邊個節日通常會扒龍舟同食糉？",
    "端午",
    "元宵",
    "重陽",
    "中秋",
    "農曆五月初五係端午節。",
  ],
  [
    "燈謎打一個字。上面有田，下面有力。",
    "男",
    "勇",
    "功",
    "界",
    "「田」同「力」上下組合，就係「男」字。",
  ],
  [
    "燈謎打一個字。日同月並肩企。",
    "明",
    "朋",
    "昌",
    "晶",
    "日月組合成「明」，兩個日上下先係「昌」。",
  ],
  [
    "燈謎打一個字。一個人企喺樹旁歇腳。",
    "休",
    "林",
    "住",
    "木",
    "單人旁加個木，係休息嘅「休」。",
  ],
  [
    "「四面楚歌」呢個典故同邊位將領最有關？",
    "項羽",
    "李廣",
    "霍去病",
    "岳飛",
    "垓下被圍、四面聞楚歌，係楚漢相爭末段嘅故事。",
  ],
  [
    "「紙上談兵」最常用嚟講邊個戰國人物？",
    "趙括",
    "孫臏",
    "廉頗",
    "白起",
    "趙括熟讀兵書，長平一戰慘敗。呢句話提醒人要識得應變。",
  ],
  [
    "古時一日一夜分成幾多個時辰？",
    "十二",
    "六",
    "十",
    "二十四",
    "十二時辰由子時數到亥時。",
  ],
  [
    "一封軍報記載「甲子」之後一年。應該寫咩？",
    "乙丑",
    "乙寅",
    "甲丑",
    "丙子",
    "天干同地支各自順推一位，甲子之後係乙丑。",
  ],
  [
    "古代打仗講「鳴金收兵」，係叫將士點做？",
    "撤回隊伍",
    "衝鋒",
    "起火",
    "發餉",
    "金屬軍器發聲，用作退兵號令。",
  ],
  [
    "春夏秋冬四季，邊個節氣一般喺九月下旬？",
    "秋分",
    "冬至",
    "大暑",
    "芒種",
    "秋分一般喺九月二十二至二十四日之間。",
  ],
  [
    "軍營落令「兵馬未動」，下一句通常係咩？",
    "糧草先行",
    "萬事俱備",
    "投筆從戎",
    "草木皆兵",
    "出兵前要先安排好運糧同補給。",
  ],
  [
    "象棋裏面，邊隻棋要隔住一隻棋先食到子？",
    "炮",
    "車",
    "馬",
    "兵",
    "炮移動可以直行，食子一定要有一個炮架。",
  ],
  [
    "用傳統算盤，普通一粒下珠代表一，上一粒上珠代表幾多？",
    "五",
    "二",
    "十",
    "四",
    "上珠每粒值五，下珠每粒值一。同一檔計相同位值。",
  ],
  [
    "四書入面，以下邊本同《論語》同列？",
    "孟子",
    "左傳",
    "孫子兵法",
    "史記",
    "四書係《大學》《中庸》《論語》《孟子》。",
  ],
  [
    "粵語俗語「有幾大個頭」，之後點講？",
    "戴幾大頂帽",
    "過幾多條橋",
    "着幾多件衫",
    "就有幾多隻手",
    "意思係要量力而為。",
  ],
  [
    "行路向正北，連續兩次向右轉九十度，依家向邊？",
    "南",
    "北",
    "東",
    "西",
    "向北右轉到東，再向右九十度就向南。",
  ],
];
const titlesExam = ["鄉試", "會試", "殿試"],
  examSections = ["兵法", "文史", "算學", "山河", "燈下書"];
const examRivals = [
  "白箏",
  "杜映月",
  "余江南",
  "沈秋衡",
  "陳朝光",
  "白小春",
  "沙聞笛",
  "連臨",
  "高朗",
  "顏空",
  "莊爭",
  "唐星回",
  "梁雲輕",
  "魏敬之",
  "武凌霄",
];
function examDefaults() {
  return {
    examDay: 0,
    examPaid: 0,
    examSeed: 0,
    examStep: 0,
    examChoice: Array(15).fill(0),
    examHelp: [0, 0, 0],
    examCount: 0,
    examStars: 0,
    examBest: 0,
    examCrown: 0,
    examRank: 0,
    examWon: 0,
    examSim: false,
  };
}
function checkExam(r) {
  r.examStep = Math.min(15, r.examStep);
  r.examChoice = r.examChoice.slice(0, 15).map((n) => (n <= 4 ? n : 0));
  r.examHelp = r.examHelp.slice(0, 3).map((n) => (n <= 15 ? n : 0));
  r.examBest = Math.min(15, r.examBest);
  r.examRank = Math.min(15, r.examRank);
  if (!r.examSeed) r.examStep = 0;
  if (r.examStep < 15) {
    let invalid = r.examChoice.slice(0, r.examStep).indexOf(0);
    if (invalid >= 0) r.examStep = invalid;
  }
}
function shuffleExam(array, seed, u) {
  let list = array.slice();
  for (let i = list.length - 1; i > 0; i--) {
    let j = Math.floor(seaRandom(seed, u + i) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function mathPaper(seed, q) {
  const f = (j) => seaRandom(seed, 601 + q * 31 + j);
  const type = shuffleExam([0, 1, 2, 3, 4, 5], seed, 526)[q],
    a = 4 + Math.floor(f(1) * 7),
    b = 3 + Math.floor(f(2) * 6),
    c = 12 + Math.floor(f(3) * 9);
  const easy = (hint, n, why) => [
    hint,
    String(n),
    String(n - 2),
    String(n + 1),
    String(n + 3),
    why + "，答案係 " + n + "。",
  ];
  switch (type) {
    case 0:
      return easy(
        "有 " +
          a +
          " 架鏢車，每架載 " +
          c +
          " 袋米。途中交咗 " +
          b +
          " 袋，仲有幾多袋？",
        a * c - b,
        a + " × " + c + " − " + b,
      );
    case 1:
      return easy(
        "守軍 " +
          c * b +
          " 名，平均編入 " +
          b +
          " 隊，每隊再補 " +
          a +
          " 人。最後一隊有幾多人？",
        c + a,
        c * b + " ÷ " + b + " ＋ " + a,
      );
    case 2:
      return easy(
        "商隊買入 " +
          a +
          " 匹布，每匹 " +
          c +
          " 錢。每匹多收 " +
          b +
          " 錢賣晒，總共淨賺幾多錢？",
        a * b,
        "每匹賺 " + b + "，乘以 " + a + " 匹",
      );
    case 3:
      return easy(
        "路程全長 " +
          b * c +
          " 里，驛馬每個時辰行 " +
          b +
          " 里，中間休息 " +
          a +
          " 個時辰。連休息一共幾多個時辰？",
        c + a,
        b * c + " ÷ " + b + " ＋ " + a,
      );
    case 4:
      return easy(
        "每座城門用 " +
          c +
          " 支火把，另留 " +
          b +
          " 支備用。共有 " +
          (a * c + b) +
          " 支，夠幾座城門用？",
        a,
        "扣除 " + b + " 支備用，再除以 " + c,
      );
    default:
      return easy(
        "藥房煉好 " +
          a * b +
          " 粒丹，另有 " +
          b +
          " 粒舊貨。每袋裝 " +
          b +
          " 粒，裝得滿幾多袋？",
        a + 1,
        "新舊一共有 " + (a * b + b) + " 粒，除以 " + b,
      );
  }
}
function examQuestion(j, seed = p.r.examSeed) {
  const round = Math.floor(j / 5),
    kind = j % 5;
  let questions = kind === 0 ? examLessons : civilLessons;
  let chosen;
  if (kind === 2) chosen = mathPaper(seed, round);
  else if (kind === 3) {
    const h = shuffleExam(horizons, seed, 90)[round];
    const pool = shuffleExam(
      horizons.filter((a) => a !== h),
      seed,
      120 + round,
    ).slice(0, 3);
    let field = ["relic", "boss", "mob"][
      Math.floor(seaRandom(seed, 255 + round) * 3)
    ];
    chosen = [
      h.name +
        {
          relic: "嘅專屬神兵係邊件？",
          boss: "由邊位域主鎮守？",
          mob: "有邊種小怪出沒？",
        }[field],
      h[field],
      ...pool.map((a) => a[field]),
      "去四域圖錄搵「" +
        h.name +
        "」。" +
        h.boss +
        "嘅招式叫「" +
        h.move +
        "」，" +
        h.hint,
    ];
  } else {
    const n = kind === 4 ? 3 + round : round;
    chosen = shuffleExam(questions, seed, kind === 0 ? 340 : 301)[n];
  }
  const [label, answer, b, c, d, why] = chosen,
    options = shuffleExam([answer, b, c, d], seed, 400 + j * 5);
  return { kind, label, options, correct: options.indexOf(answer) + 1, why };
}
function scoreExam(r = p.r) {
  if (!r.examSeed) return 0;
  let score = 0;
  for (let j = 0; j < 15; j++)
    if (r.examChoice[j] === examQuestion(j, r.examSeed).correct) score++;
  return score;
}
function examBoard(r = p.r) {
  const board = examRivals.map((name, i) => ({
    name,
    score: 4 + Math.floor(seaRandom(r.examSeed, 500 + i) * 11),
    npc: true,
  }));
  board.push({ name: p.name, score: scoreExam(r), npc: false });
  return board.sort(
    (a, b) => b.score - a.score || Number(a.npc) - Number(b.npc),
  );
}
function examTitle(rank, score) {
  if (score < 6) return "入門";
  return (
    ["狀元", "榜眼", "探花"][rank - 1] ||
    (score >= 11 ? "進士" : score >= 8 ? "舉人" : "秀才")
  );
}
function examBanner(upper, lower) {
  return (
    '<div class="examHead"><small>桃溪書院　·　文試</small><b>' +
    upper +
    "</b><span>" +
    lower +
    "</span></div>"
  );
}
function examDesk() {
  today();
  const r = p.r,
    ongoing = r.examSeed && r.examStep < 15,
    done = r.examPaid === r.day;
  const prev = r.examDay !== r.day && ongoing;
  let body =
    examBanner(
      done
        ? "今日已放榜"
        : ongoing
          ? (r.examSim ? "習作 · " : "") +
            titlesExam[Math.floor(r.examStep / 5)]
          : "金榜題名",
      "完成 " + r.examCount + " 卷　·　狀元 " + r.examCrown + " 次",
    ) +
    "<p>鄉試、會試、殿試各五題。每場可以問先生一次，撇走兩個錯嘅答案。冇計時，隨時停筆都會記低進度。</p>" +
    row(
      "<b>今日文試</b><br><small>答啱每題有秘笈同銅錢，總分愈高經驗愈多。<br>首三名額外有副將兵書。與十五名電腦考生同場，同分你優先。</small>",
      done
        ? "已領獎"
        : ongoing && !r.examSim && !prev
          ? "第 " + (r.examStep + 1) + " 題"
          : "未交卷",
    ) +
    row(
      "最佳成績　" + r.examBest + " / 15　·　現有文星 " + num(r.examStars),
      btn("研讀", "studyExam()"),
    );
  if (prev)
    body += "<p>舊卷仲未答完。繼續答只計練習，開新卷先有今日正式獎勵。</p>";
  if (r.examStep === 15)
    body += row(
      "上一卷 · " + scoreExam() + " / 15" + (r.examSim ? "　練習" : ""),
      btn("重溫", "examResults(true)"),
    );
  modal(
    "examDesk",
    "科舉文試",
    body,
    btn("每日", "worldPanel('day')") +
      (ongoing ? btn("繼續答題", "takeExam()", !prev) : "") +
      (ongoing && !prev && !(r.examSim && !done)
        ? ""
        : btn(done ? "新練習" : "入場應試", "startExam()", true)),
  );
}
async function startExam() {
  today();
  let r = p.r;
  if (
    r.examSeed &&
    r.examStep < 15 &&
    !await ask80("要放低手上未做完嘅舊卷，另開新卷？")
  )
    return;
  r.examDay = r.day;
  r.examSim = r.examPaid === r.day;
  r.examSeed =
    1 +
    Math.floor((r.examSim ? Math.random() : seaRandom(r.day, 117)) * 865000);
  r.examChoice.fill(0);
  r.examHelp.fill(0);
  r.examStep = 0;
  save();
  takeExam();
}
function takeExam() {
  const r = p.r,
    n = r.examStep,
    k = Math.floor(n / 5);
  if (!r.examSeed) return examDesk();
  if (n === 15) return examResults();
  const q = examQuestion(n),
    a = r.examChoice[n],
    x = r.examHelp[k] === n + 1;
  const wrong = shuffleExam(
    [1, 2, 3, 4].filter((z) => z !== q.correct),
    r.examSeed,
    950 + n * 5,
  );
  let body =
    examBanner(
      titlesExam[k] + " · " + examSections[q.kind],
      (r.examSim || dayKey() !== r.examDay ? "練習" : "正式") +
        "　第 " +
        (n + 1) +
        " / 15 題　·　答啱 " +
        scoreExam() +
        " 題",
    ) +
    '<div class="questionPips">' +
    r.examChoice
      .map(
        (u, j) =>
          '<span class="' +
          (u
            ? u === examQuestion(j).correct
              ? "right"
              : "wrong"
            : j === n
              ? "next"
              : "") +
          '"></span>',
      )
      .join("") +
    "</div>" +
    '<div class="examQuestion">' +
    q.label +
    '</div><div class="examAnswers">' +
    q.options
      .map((s, j) => {
        const chosen = a === j + 1,
          right = q.correct === j + 1,
          hidden = x && !right && wrong[0] !== j + 1;
        return (
          '<button class="' +
          (a && right ? "right" : chosen ? "wrong" : "") +
          '" onclick="examAnswer(' +
          n +
          "," +
          (j + 1) +
          ')" ' +
          (a || hidden ? "disabled" : "") +
          "><i>" +
          "甲乙丙丁"[j] +
          "</i><span>" +
          (hidden ? "已排除" : s) +
          "</span>" +
          (a && right ? " ✓" : chosen ? " ✕" : "") +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  if (a)
    body +=
      '<div class="examNote"><b>' +
      (a === q.correct
        ? "答啱！"
        : "正解係「" + q.options[q.correct - 1] + "」。") +
      "</b>" +
      q.why +
      "</div>";
  else
    body +=
      "<p>" +
      (r.examHelp[k]
        ? "今場已經問過先生。"
        : "今場仲可以問先生一次，幫你排除兩項。") +
      "</p>";
  modal(
    "takingExam",
    "科舉文試",
    body,
    btn("停筆", "examDesk()") +
      (a
        ? btn(
            n === 14 ? "交卷放榜" : n % 5 === 4 ? "下一場" : "下一題",
            "nextExam(" + n + ")",
            true,
          )
        : btn("問先生", "examHint(" + n + ")", false, !!r.examHelp[k])),
  );
}
function examHint(n) {
  const r = p.r,
    k = Math.floor(n / 5);
  if (
    !r.examSeed ||
    n !== r.examStep ||
    n >= 15 ||
    r.examChoice[n] ||
    r.examHelp[k]
  )
    return;
  r.examHelp[k] = n + 1;
  save();
  takeExam();
}
function examAnswer(n, i) {
  const r = p.r;
  if (
    !r.examSeed ||
    n !== r.examStep ||
    n >= 15 ||
    r.examChoice[n] ||
    i < 1 ||
    i > 4
  )
    return;
  r.examChoice[n] = i;
  if (i === examQuestion(n).correct) nightCredit("answer", 1);
  tone(
    i === examQuestion(n).correct ? 460 : 320,
    i === examQuestion(n).correct ? 960 : 162,
    0.29,
  );
  save();
  takeExam();
}
function examPrizes(rank, n) {
  return {
    xp: 1 + Math.floor(n / 4) + (rank === 1 ? 1 : 0),
    book: n,
    money: 5500 + 2400 * n,
    stars: 2 + Math.floor(n / 3),
    orders: rank <= 3 ? 5 - rank : 0,
  };
}
function nextExam(i) {
  const r = p.r;
  if (!r.examSeed || r.examStep !== i || !r.examChoice[i] || i >= 15) return;
  today();
  r.examStep++;
  if (r.examStep === 15) {
    if (!r.examSim && r.examDay === r.day && r.examPaid !== r.day) {
      const n = scoreExam(),
        rank = examBoard().findIndex((a) => !a.npc) + 1,
        prize = examPrizes(rank, n);
      r.examPaid = r.day;
      r.examCount++;
      r.examBest = Math.max(r.examBest, n);
      r.examStars += prize.stars;
      r.examWon += n;
      r.examRank = rank;
      if (rank === 1) r.examCrown++;
      p.cash += prize.money;
      r.book += prize.book;
      r.fieldNotes += prize.orders;
      grantLevels(prize.xp);
      record("exam");
      W.dirty = true;
    } else r.examSim = true;
  }
  save();
  takeExam();
}
function examResults(review = false) {
  let r = p.r;
  if (r.examStep !== 15) return examDesk();
  const board = examBoard(),
    rank = board.findIndex((z) => !z.npc) + 1,
    n = scoreExam(),
    v = examPrizes(rank, n);
  let body =
    examBanner(
      examTitle(rank, n) + " · " + n + " / 15",
      (r.examSim ? "練習" : "文試") + "　第 " + rank + " 名　·　共 16 名",
    ) +
    (r.examSim
      ? "<p>練習卷，唔計獎勵。</p>"
      : row(
          "升 " +
            v.xp +
            " 級　·　銅錢 +" +
            num(v.money) +
            "<br>秘笈 +" +
            n +
            "　文星 +" +
            v.stars +
            (v.orders ? "　副將兵書 +" + v.orders : ""),
          "已派獎",
        ));
  if (review) {
    body += r.examChoice
      .map((u, j) => {
        const q = examQuestion(j),
          good = u === q.correct;
        return (
          "<h3>" +
          (j + 1) +
          ". " +
          q.label +
          "</h3><p>" +
          (good
            ? "✓ " + q.options[u - 1]
            : "你揀咗 " +
              q.options[u - 1] +
              "。正解係 " +
              q.options[q.correct - 1]) +
          "<br>" +
          q.why +
          "</p>"
        );
      })
      .join("");
  } else {
    body +=
      "<h3>電腦考生榜</h3>" +
      board
        .map(
          (z, i) =>
            '<div class="examRank ' +
            (z.npc ? "" : "myRank") +
            '"><span>' +
            String(i + 1).padStart(2, "0") +
            "</span><b>" +
            z.name +
            (z.npc ? "" : "　·　你") +
            "</b><span>" +
            examTitle(i + 1, z.score) +
            "</span><b>" +
            z.score +
            " 題</b></div>",
        )
        .join("");
  }
  modal(
    "examResults" + (review ? "Review" : ""),
    review ? "重溫考卷" : "金榜題名",
    body,
    btn("書院", "examDesk()") +
      btn(review ? "睇榜" : "睇答案", "examResults(" + !review + ")") +
      btn("研讀", "studyExam()", true),
  );
}
const examGifts = [
  ["兵法解義", "副將兵書 ×5", "fieldNotes", 5, 3],
  ["丹青筆記", "護符砂 ×12", "charmDust", 12, 5],
  ["九州異聞", "獸魂契 ×4", "petSeal", 4, 3],
  ["名將兵符", "虎符 ×8", "tigers", 8, 6],
];
function studyExam() {
  const r = p.r;
  let body =
    examBanner(
      "經世堂",
      "文星 " + r.examStars + " · 正式答啱 " + r.examWon + " 題",
    ) +
    "<p>每次完成正式文試可以攞文星，用嚟研讀一卷典籍。揀好就會扣文星同收到相應物資。</p>" +
    examGifts
      .map(([name, g, k, n, c], i) =>
        row(
          "<b>" +
            name +
            "</b>　·　" +
            g +
            "<br><small>已有 " +
            num(r[k]) +
            "</small>",
          btn(
            "讀　" + c + " 文星",
            "buyText(" + i + ")",
            false,
            r.examStars < c,
          ),
        ),
      )
      .join("");
  modal(
    "examBooks",
    "書院藏書",
    body,
    btn("軍校", "academy()") + btn("文試", "examDesk()", true),
  );
}
function buyText(i) {
  const r = p.r,
    [name, gift, k, n, c] = examGifts[i];
  if (r.examStars < c) return;
  r.examStars -= c;
  r[k] += n;
  save();
  studyExam();
  toast(name + " · " + gift);
}
