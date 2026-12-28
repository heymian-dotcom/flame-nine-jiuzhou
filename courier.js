"use strict";
// This is an in-world post office. All correspondents are simulated characters.
// Unclaimed attachments from the same sender stack across calendar days.
const mailClerks = [
  [
    "石勇",
    "關口有我",
    "頭先同袍換更，喺關口留低幾支火把。仁兄行夜路睇清路面，見到旗先入關。",
    "warSupplies",
    5,
    "軍糧",
  ],
  [
    "沈翎",
    "雁北嘅靶場",
    "你上次射穿嗰個靶，我掛返上樹喇。下次帶埋弓，一齊練三箭破風。",
    "practicePosts",
    1,
    "演武木樁",
  ],
  [
    "玄松",
    "雷雨前夕",
    "山腰烏雲未散，行石階會滑。呢包砂用嚟打磨飛劍，唔好硬闖。",
    "airDust",
    8,
    "星砂",
  ],
  [
    "夜蝠",
    "大家各自走",
    "城南橋頭有伏兵。我將截到嘅信收埋喺斗笠入面，你去護送車隊，我斷後。",
    "wayWrits",
    1,
    "保色令",
  ],
  [
    "洛青",
    "靈獸平安",
    "山洞入面兩隻小獸都食得好飽。遲啲你得閒，帶你隻戰寵上嚟一齊玩。",
    "petFeed",
    6,
    "御獸糧",
  ],
  [
    "南絮",
    "營帳未熄燈",
    "呢幾日太多人入嚟包紮，我啱啱先可以寫低幾句。你平安返嚟已經係最好嘅回禮。",
    "pots",
    35,
    "金瘡藥",
  ],
  [
    "村長陶伯",
    "闖江湖第一日",
    "竹林隻山虎幾難纏，收好路費。練完功返村，我喺茶檔等你。",
    "cash",
    22000,
    "銅錢",
  ],
  [
    "鏢局總管",
    "今日平安鏢",
    "前面一程靠晒你。聽朝我叫人喺路上畫返啲路標。",
    "flowers",
    2,
    "心意花束",
  ],
  [
    "守城衛",
    "城樓有信",
    "營門嗰支殘旗我哋補好咗。下次殺入敵陣，記得叫埋我哋。",
    "tokenOath",
    2,
    "同袍令",
  ],
  [
    "雲遊道人",
    "野外所得",
    "你尋日話練刀冇陪手？呢件嘢畀替身練習，聽朝睇返成果。",
    "practicePosts",
    1,
    "演武木樁",
  ],
  [
    "行宮掌燈人",
    "天光之前",
    "宮門嘅長明燈終於點得返，收低呢盒護符砂，往後仲會有用。",
    "charmDust",
    6,
    "護符砂",
  ],
  [
    "御劍使",
    "雲海飛書",
    "上次俯衝落海嘅飛劍有人執返。忘記飛行路線就睇吓空中星晶排成嘅弧。",
    "moonInk",
    2,
    "月華",
  ],
  [
    "工匠阿岑",
    "開爐大吉",
    "副本石門後面有堆赤晶夠靚，我帶咗返嚟，分返啲畀你洗煉。",
    "shards",
    4,
    "赤晶",
  ],
];
const courierGoals = [
  ["kill", 10],
  ["cart", 1],
  ["war", 1],
  ["boss", 2],
  ["palace", 1],
  ["sky", 2],
  ["dungeon", 3],
];
function courierDefaults() {
  return {
    mailCount: mailClerks.map(() => 0),
    mailLast: mailClerks.map(() => 0),
    mailRead: mailClerks.map(() => 0),
    mailToday: mailClerks.map(() => 0),
    mailOpinion: Array(6).fill(0),
    mailTaken: 0,
    drillType: 0,
    drillTeacher: 0,
    drillStart: 0,
    drillEnd: 0,
    drillDone: 0,
    drillUnits: 0,
  };
}
function readCourier(r) {
  if (r.drillType > 3 || r.drillTeacher > 5 || r.drillEnd < r.drillStart)
    r.drillEnd = r.drillType = 0;
  r.drillUnits = Math.min(3, r.drillUnits);
  r.mailOpinion = r.mailOpinion.slice(0, 6).map((z) => Math.min(z, 2));
}
function sendParcel(i) {
  const r = p.r;
  if (!mailClerks[i] || r.mailToday[i] === r.day) return;
  r.mailToday[i] = r.mailLast[i] = r.day;
  r.mailCount[i]++;
  note("新信件 · " + mailClerks[i][1], "#ffdd86");
}
function mailCredit(k, n) {
  const r = p.r;
  for (let j = 0; j < courierGoals.length; j++) {
    const [task, goal] = courierGoals[j];
    if (task !== k || r.mailToday[j + 6] === r.day) continue;
    if ((r.today[k] || 0) + n >= goal) sendParcel(j + 6);
  }
}
function mailBalance() {
  return p.r.mailCount.reduce((a, b) => a + b, 0);
}
function mailSide() {
  return row(
    "飛鴿驛站　·　" +
      (mailBalance()
        ? "待領 " + mailBalance() + " 份附件"
        : "今日信件同副將回信"),
    btn("信箱", "courier()", !!mailBalance()),
  );
}
function mailLine(i) {
  const r = p.r,
    [name, title, , , n, desc] = mailClerks[i],
    x = r.mailCount[i];
  const goal = courierGoals[i - 6];
  return row(
    "<b>" +
      (x ? "✉ " : "") +
      name +
      " · " +
      title +
      "</b><br><small>" +
      (x
        ? desc + " ×" + num(n * x)
        : i < 6
          ? "今日已收信"
          : r.mailToday[i] === r.day
            ? "今日已領"
            : "每日 · " + objectives[goal[0]] + " ×" + goal[1]) +
      "</small>",
    btn(
      x ? "拆信" : i >= 6 && !x && r.mailToday[i] !== r.day ? "出發" : "回顧",
      i >= 6 && !x && r.mailToday[i] !== r.day
        ? pathAction(goal[0])
        : "mailOpen(" + i + ")",
      x > 0,
    ),
  );
}
function courier(k = 0) {
  today();
  const r = p.r,
    n = mailBalance();
  let s =
    '<div class="bannerField" style="--bg:' +
    artURL("guildstore0") +
    '"><b>飛鴿驛站 · ' +
    n +
    " 份未領</b><span>收到 " +
    (n + r.mailTaken) +
    " 份附件　·　花束 " +
    r.flowers +
    "　·　只限遊戲內模擬人物</span></div>" +
    atlasTabs(["收件", "寄信", "每日來函", "舊信"], k, "courier");
  if (k === 0) {
    let list = mailClerks
      .map((_, i) => i)
      .filter((i) => r.mailCount[i])
      .sort((a, b) => r.mailLast[b] - r.mailLast[a]);
    s +=
      list.map(mailLine).join("") ||
      "<p>暫時冇未領信件。做活動或者寄一束花畀副將，可以收到新信。</p>";
    s += row(
      "未領嘅附件會跨日保留，同一位寄件人會合併。",
      btn("領取全部", "allMail()", true, !n),
    );
  }
  if (k === 1) {
    s +=
      "<p>每位已招募副將，每日可以寄一封信連花束。揀一句想同佢講嘅說話，收到回信可以領附件。</p>";
    s += officers
      .map(([name], i) =>
        row(
          name + " · " + (r.friendly[i] ? "交情 " + r.friendly[i] : "未招募"),
          btn(
            r.friendly[i]
              ? r.flowerDay[i] === r.day
                ? "已寄"
                : "寄信"
              : "招募",
            r.friendly[i]
              ? "messageOfficer(" + i + ")"
              : "officerPanel(" + i + ")",
            r.friendly[i] && r.flowerDay[i] !== r.day,
          ),
        ),
      )
      .join("");
  }
  if (k === 2)
    s +=
      "<p>每日首次完成下列目標會收到人物來信，附件可以留低日後先領。</p>" +
      courierGoals.map((_, j) => mailLine(6 + j)).join("");
  if (k === 3)
    s +=
      mailClerks
        .map(([name, title], i) =>
          r.mailRead[i]
            ? row(name + " · " + title, btn("睇信", "mailOpen(" + i + ")"))
            : "",
        )
        .join("") || "<p>仲未拆過信。</p>";
  if (k !== courier.tab) menu = "switch";
  courier.tab = k;
  modal(
    "courier",
    "驛站信箱",
    s,
    btn("替身", "drillDesk()") +
      btn("結拜", "oathPanel()") +
      btn("更多", "activityIndex()"),
  );
}
function messageOfficer(i) {
  today();
  const r = p.r;
  if (!r.friendly[i]) return officerPanel(i);
  const sent = r.flowerDay[i] === r.day;
  let s =
    '<div class="schoolLine">' +
    atlasSprite("guards0", i, "schoolArt") +
    "<div><b>" +
    officers[i][0] +
    "</b><br><small>好友交情 " +
    r.friendly[i] +
    "　·　花束 " +
    r.flowers +
    "</small></div></div>" +
    (sent
      ? row("今日已寄信", btn("睇回信", "mailOpen(" + i + ")"))
      : "<p>寄信需要一束花。送上祝福加六點交情，邀請同練加三點交情，同時提升目前職業六十點熟練。</p>" +
        row(
          "「山路多霧，記得帶多件衫。」",
          btn("祝福", "sendFlower(" + i + ",1)", true, !r.flowers),
        ) +
        row(
          "「等我返嚟同你過兩招，睇吓邊個進步得快。」",
          btn("同練", "sendFlower(" + i + ",2)", true, !r.flowers),
        ));
  modal(
    "mailOut",
    "寫信",
    s,
    btn("副將", "officerPanel(" + i + ")") +
      btn("信箱", "courier(1)") +
      btn("買花", "mall(7)", !r.flowers),
  );
}
function sendFlower(i, k) {
  today();
  const r = p.r;
  if (
    ![1, 2].includes(k) ||
    !r.friendly[i] ||
    !r.flowers ||
    r.flowerDay[i] === r.day
  )
    return;
  r.flowers--;
  r.flowerDay[i] = r.day;
  r.mailOpinion[i] = k;
  r.friendly[i] = Math.min(9999, r.friendly[i] + (k === 1 ? 6 : 3));
  if (k === 2) r.mastery[r.job] += 60;
  sendParcel(i);
  save();
  mailOpen(i);
}
function mailOpen(i) {
  const r = p.r,
    a = mailClerks[i];
  if (!a || !r.mailLast[i]) return;
  const [name, title, letter, , n, d] = a;
  r.mailRead[i] = r.mailLast[i];
  save();
  let text =
    i >= 6
      ? ""
      : r.mailOpinion[i] === 1
        ? "衫帶咗，花都擺喺窗邊。"
        : "約好咗，朝早城門見。";
  let s =
    '<div class="letterPaper"><h3>' +
    title +
    "</h3><p>" +
    p.name +
    "，<br>" +
    text +
    letter +
    "</p><p>—— " +
    name +
    "　" +
    r.mailLast[i] +
    "</p></div>" +
    row(
      "附件　" + d + " ×" + num(n * Math.max(1, r.mailCount[i])),
      r.mailCount[i] ? "可以領取" : "已領取",
    );
  modal(
    "mailRead",
    name + "來函",
    s,
    btn("信箱", "courier()") +
      (i < 6 ? btn("副將", "officerPanel(" + i + ")") : "") +
      btn("領取", "takeMail(" + i + ")", true, !r.mailCount[i]),
  );
}
function takeMail(i, together = false) {
  const r = p.r,
    n = r.mailCount[i];
  if (!n) return;
  const [, , , kind, m] = mailClerks[i];
  if (kind === "cash") p.cash += n * m;
  else r[kind] += n * m;
  r.mailTaken += n;
  r.mailRead[i] = r.mailLast[i];
  r.mailCount[i] = 0;
  if (!together) {
    save();
    mailOpen(i);
    toast("已領 " + mailClerks[i][5] + " ×" + num(m * n));
  }
}
function allMail() {
  const n = mailBalance();
  if (!n) return;
  mailClerks.forEach((_, i) => takeMail(i, true));
  save();
  courier();
  toast("已領晒 " + n + " 份附件");
}

const drillPlaces = [
  ["竹林試招", 10, 1, 2, 50, 2],
  ["雁門演武", 60, 2, 6, 180, 6],
  ["地宮閉關", 480, 3, 18, 480, 15],
];
function drillClock(t = Date.now()) {
  const r = p.r;
  if (!r.drillType) return 0;
  return Math.max(0, Math.ceil((r.drillEnd - t) / 60000));
}
function drillTitle() {
  const r = p.r;
  return !r.drillType
    ? "替身待命"
    : drillClock()
      ? "修行餘 " + drillClock() + " 分鐘"
      : "替身修行完成";
}
function cancelFutureDrill() {
  const r = p.r, d = drillPlaces[r.drillType - 1];
  if (!d || r.drillStart <= Date.now()) return;
  r.practicePosts += d[2];
  r.drillType = r.drillStart = r.drillEnd = 0;
  save();
  drillDesk();
  toast("已取消修行，退回 " + d[2] + " 個木樁");
}
function drillDesk() {
  const r = p.r,
    a = drillPlaces[r.drillType - 1],
    v = drillClock(),
    j = r.drillTeacher;
  let s =
    '<div class="bannerField" style="--bg:' +
    artURL("mirrorLake0") +
    '"><b>' +
    drillTitle() +
    "</b><span>已完成 " +
    r.drillDone +
    " 次　·　木樁 " +
    r.practicePosts +
    " 個</span></div>" +
    "<p>替身拜入一門修行，揀你想練嘅職業。離線期間照計時間，完成之後返到嚟領獎。每日打低兩隻野外首領，記得去驛站領木樁。商城亦有得補充。</p>";
  if (a) {
    s +=
      row(
        '<div class="schoolLine">' +
          mirrorArt(j) +
          "<div><b>" +
          a[0] +
          " · " +
          jobs[j][0] +
          "</b><br><small>" +
          a[1] +
          " 分鐘　·　" +
          (v ? "修行緊" : "已完成") +
          "</small></div></div>",
        r.drillStart > Date.now()
          ? btn("時間有誤 · 取消並退木樁", "cancelFutureDrill()", true)
          : btn("領取", "drillClaim()", true, v > 0),
      ) +
      '<div class="weekBar"><i style="width:' +
      clamp((1 - v / a[1]) * 100, 0, 100) +
      '%"></i></div>' +
      row(
        "升 " + a[3] + " 級、熟練 +" + a[4] + "、秘笈 " + a[5] + " 本",
        btn(v ? "刷新" : "攞獎", v ? "drillDesk()" : "drillClaim()", !v),
      );
  } else {
    s +=
      atlasTabs(
        jobs.map((a) => a[0]),
        j,
        "drillChoose",
      ) +
      row(
        jobs[j][0] + " · 目前熟練 " + r.mastery[j],
        btn("武學", "schoolPanel()"),
      ) +
      drillPlaces
        .map(([title, m, t, lv, f, b], i) =>
          row(
            "<b>" +
              title +
              " · " +
              (m === 480 ? "八個鐘" : m + " 分鐘") +
              "</b><br><small>升 " +
              lv +
              " 級、熟練 +" +
              f +
              "、秘笈 " +
              b +
              " 本</small>",
            btn(
              "用 " + t + " 木樁",
              "drillStart(" + i + ")",
              true,
              t > r.practicePosts,
            ),
          ),
        )
        .join("");
  }
  modal(
    "drill",
    "替身修行",
    s,
    btn("信箱", "courier()") +
      btn("休整", "restPanel()") +
      btn("商城", "mall(7)"),
  );
}
function drillChoose(i) {
  if (!jobs[i] || p.r.drillType) return;
  p.r.drillTeacher = i;
  save();
  drillDesk();
}
function drillStart(i) {
  const r = p.r,
    a = drillPlaces[i];
  if (!a || r.drillType || r.practicePosts < a[2]) return;
  r.drillStart = Date.now();
  r.drillEnd = r.drillStart + 60000 * a[1];
  r.practicePosts -= a[2];
  r.drillType = i + 1;
  save();
  drillDesk();
}
function drillClaim() {
  const r = p.r,
    a = drillPlaces[r.drillType - 1];
  if (!a || drillClock()) return;
  r.drillEnd = r.drillStart = r.drillType = 0;
  r.drillDone++;
  r.mastery[r.drillTeacher] += a[4];
  r.book += a[5];
  grantLevels(a[3]);
  save();
  drillDesk();
  toast(jobs[r.drillTeacher][0] + " 熟練 +" + a[4] + " · 升 " + a[3] + " 級");
}
