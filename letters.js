"use strict";
// Every decision is made before accepting objectives. Only actions performed
// since that step began count. An old save can continue on either path.
const letters = [
  [
    "藏喺箭尾嘅紙",
    1,
    3,
    "你執嗰支箭尾有個暗格，入面張紙寫住「送到桃溪，勿開箱」。呢一帶啲狼專咬鏢箱，邊有人咁樣養狼㗎？",
    [
      "查箭上嘅藥",
      "herb4 kill24 fish2",
      "喺魚肚搵到同一種引狼草。落藥嘅人熟悉溪水。",
    ],
    ["摸上賊巢", "kill38 elite3 boss1", "狼群後面有一條車轍，直達驛站。"],
  ],
  [
    "失蹤嘅驛卒",
    2,
    0,
    "我個仔陶安有個兄弟喺驛站當值，兩個人同一晚冇咗消息。驛站又唔肯畀我睇名冊。",
    [
      "跟車尋人",
      "escort1 herb6 cart1",
      "沿路有人派粥，粥碗底留低陶安寫嘅三點水。",
    ],
    [
      "夜探驛站",
      "spy1 elite5 raid1",
      "你攞到兩本名冊。兩人調去黑風寨運送密箱。",
    ],
  ],
  [
    "一柄空心刀",
    3,
    2,
    "呢把刀中間挖空咗，裝住一張比蠶絲仲薄嘅地圖。仲差半幅先睇到目的地。",
    ["重鑄兵器", "ore8 dungeon1 tower2", "刀背遇熱，浮出幽王陵嘅入口。"],
    ["搶返地圖", "assassin1 brick1 war1", "軍師身上嘅地圖畫住一個陌生墓室。"],
  ],
  [
    "墓中有燈",
    4,
    1,
    "燈芯新換過，入面有人住。門後面有咳聲，有人喺度煎藥。",
    [
      "入陵救人",
      "herb8 survey1 guild1",
      "你救出兩個傷兵，佢哋話陶安去咗澤邊。",
    ],
    [
      "斬斷邪陣",
      "dungeon2 boss2 sanctum1",
      "鹿君倒下，燈裏面嗰縷綠煙向碧潭飄去。",
    ],
  ],
  [
    "深水嘅回音",
    5,
    5,
    "有批箱唔等天光就上咗船，船夫話佢只係載糧。點解糧船要帶住咁多弓手？",
    [
      "扮成行商",
      "fish5 trade1 spy1",
      "掌櫃認出箱上軍印。呢批係救濟糧，唔係軍糧。",
    ],
    [
      "水上截擊",
      "elite10 raid2 fort1",
      "敵船空空如也，甲板下面有條暗渠通往烈陽關。",
    ],
  ],
  [
    "火線以外",
    6,
    4,
    "前面兩條路。一條通去傷兵營，一條直通烽臺。我留低守關，你自己揀。",
    [
      "護送撤離",
      "escort2 cart2 march1",
      "最後一架車上面有個燒傷嘅驛卒。佢話陶安仲活住。",
    ],
    [
      "搶先破營",
      "war2 assassin1 siege1",
      "你奪回印信，發現陶安竟然被列為逃兵。",
    ],
  ],
  [
    "雪地腳印",
    7,
    3,
    "雪地兩行腳印，一深一淺。行得慢嗰個受咗傷。山口嘅人都話佢偷咗救命糧。",
    [
      "沿路留藥",
      "herb12 survey1 guild2",
      "行到山腰，陶安先肯現身。佢扛住一個傷兵。",
    ],
    ["追查通緝令", "spy2 duel2 arena3", "追兵供出幕後軍官。陶安係畀佢屈嘅。"],
  ],
  [
    "交出玉璧",
    8,
    0,
    "阿安返到嚟，袋住嘅係一塊碎玉。佢劈開鏢箱見到呢塊嘢，就一路有人追殺。",
    ["先修好碎玉", "ore12 tower5 treasure2", "兩半拼合後，玉璧照出九個地名。"],
    [
      "保護證人",
      "cart3 fort2 boss3",
      "擊退刺客，佢遺低嘅文書有九間糧庫嘅指模。",
    ],
  ],
  [
    "九個空倉",
    9,
    5,
    "赤沙城有九間空糧庫，每間庫門都掛住同一面鏡。夜晚鏡入面有人喺度搬糧。",
    [
      "籌糧過冬",
      "trade2 fish8 escort2",
      "城中人肯作證，第一批鏡係由王陵運出嚟。",
    ],
    [
      "撳住鏡入面隻手",
      "brick3 raid2 sanctum2",
      "你喺鏡後面摸到王陵嘅封條，印墨仲未乾。",
    ],
  ],
  [
    "將軍印",
    10,
    4,
    "印係我嘅。十年前我用佢封過一次地宮，之後個印一直擺喺身邊。今次我同你一齊入去。",
    [
      "驗明真偽",
      "survey2 ore18 dungeon3",
      "地底鑄有一模一樣嘅銅印，邊個都可以扮將軍。",
    ],
    [
      "引蛇出洞",
      "spy3 arena4 siege1",
      "假傳軍令嗰個人撞正岳騰，家將終於信你。",
    ],
  ],
  [
    "兩個陶安",
    11,
    1,
    "山上救返嚟嘅傷兵醒咗。佢話自己先係陶安。兩個人連嗰封家書都背得出。",
    [
      "分頭問舊事",
      "herb16 guild3 omen1",
      "一個講得出屋企嘅藥香，另一個只講得到藥名。",
    ],
    [
      "進鏡尋本體",
      "elite22 tower8 march3",
      "鏡底埋住一個小木人。佢只係想有個家。",
    ],
  ],
  [
    "唔好熄燈",
    12,
    2,
    "木心仲有熱力，熄燈就冇得救。要拆咗皇城嘅聚光鏡先可以留住佢。",
    [
      "造一盞長明燈",
      "ore16 treasure4 dungeon4",
      "木人拎住新燈，指住天上嘅城。",
    ],
    [
      "入宮拆鏡",
      "war4 sanctum3 siege1",
      "你見到天空浮城投落地下嘅影。糧車行咗入去。",
    ],
  ],
  [
    "雲中糧道",
    13,
    3,
    "上面啲人都捱緊餓。妖獸咬斷咗浮橋，佢哋靠偷運軍糧先活到今日。",
    [
      "駁返浮橋",
      "trade3 ore24 escort3",
      "天上人開門迎接，交出一封寫畀人間嘅求救信。",
    ],
    [
      "追查斷橋原因",
      "kill320 boss4 march4",
      "惡獸頸上綁住沉水石。有人想兩邊永遠打仗。",
    ],
  ],
  [
    "煉獄來客",
    14,
    4,
    "使節帶住白旗投奔，手臂上有一個用火烙出嚟嘅太陽。佢話星門每開一次，就要兩個人互相敵視。",
    ["護使節返去", "cart4 guild4 fort3", "佢留低一把水府鎖匙。"],
    [
      "直闖星門",
      "raid4 tower10 war5",
      "星門之下有座水府，控制星門嘅六個機關散落四方。",
    ],
  ],
  [
    "水底契書",
    15,
    5,
    "喺水府嘅石碑搵到一張兩界買賣契書。最後一個字寫住我阿爺個名。我想還返呢筆債。",
    ["開墟還糧", "trade4 fish16 boss4", "兩界重開墟市，商隊帶返第一枚星環。"],
    [
      "截走沉珠",
      "elite36 sanctum3 siege2",
      "龍龜吐出咗第一枚星環，餘下兩枚喺東面山上。",
    ],
  ],
  [
    "櫻花照夜",
    16,
    1,
    "成座山嘅人一齊發緊同一個夢。夢入面，爹娘唔使送仔女出征。你仲要叫醒佢哋嗎？",
    [
      "等佢哋醒",
      "herb32 survey3 guild5",
      "青蘿熬咗三晚藥。村民交出星環，同你道別。",
    ],
    [
      "破開夢境",
      "kill560 dungeon5 sanctum4",
      "夢散咗，花亦謝咗。樹根底下露出第二枚星環。",
    ],
  ],
  [
    "銅城嘅脈搏",
    17,
    2,
    "第三枚星環竟然係呢座城嘅心。拔走佢，啲機關就會停，木人亦會變返一嚿木頭。",
    [
      "另造新心",
      "ore36 boss6 march6",
      "木人醒返，第一句係叫我師父。三枚星環齊晒。",
    ],
    [
      "用自己嘅血啟動",
      "arena8 war6 siege2",
      "機關以人心為引。木人醒返，認得你係借心畀佢嗰個人。",
    ],
  ],
  [
    "太陽下山之前",
    18,
    3,
    "赤日神鷹帶住一封未寄出嘅信。寫信嘅人坐喺金闕，見唔到下面有幾多人捱餓。",
    [
      "將萬民嘅信送上天",
      "escort4 cart6 trade5",
      "各城收集到三千封信，仲差最後一個人。",
    ],
    ["借神鷹嘅翼", "elite48 boss7 sanctum5", "神鷹睇完啲信，肯帶你飛過雷谷。"],
  ],
  [
    "雷中一筆",
    19,
    4,
    "最後一封信，留畀我寫。十年前封印地宮嗰個人，就係下令停糧嘅第一個人。",
    [
      "護送請罪書",
      "dungeon6 guild6 march8",
      "岳騰卸低盔甲。桃溪村嘅父老話會等佢返嚟。",
    ],
    [
      "打開雷關",
      "spy5 fort5 siege3",
      "關頭停咗雷。岳騰一步一步行上階梯，手上冇帶兵器。",
    ],
  ],
  [
    "天闕有回音",
    20,
    0,
    "我只想聽阿安親口講聲「返嚟喇」。但係金闕嗰位話，只有一個世界可以睇到聽日嘅日出。",
    [
      "兩界共守",
      "boss8 march10 sanctum6",
      "三千封信喺星門前面化成三千點燈火。",
    ],
    [
      "斬落第二個太陽",
      "kill1000 sanctum6 siege3",
      "主帥放低長槍，皇城入面響起久違嘅收兵號。",
    ],
  ],
];
const endings = [
  [
    "兩地春耕",
    "第二年，九間糧庫再次裝滿。地上人同天上人用同一隻秤分糧，木人企喺秤旁，第一次識得笑。",
  ],
  [
    "守夜人",
    "你留守開咗嘅星門。每逢桃溪村放河燈，天上就有一盞燈沿住星河漂返落嚟。",
  ],
  [
    "雙城盟主",
    "岳騰交出虎符，兩界一齊訂下新軍令。桃溪村口冇咗徵兵榜，換成一張招募鏢師嘅告示。",
  ],
];
function readLetter(j = p.r.paper) {
  const r = p.r,
    [name, z, npc, speech, l, rgt] = letters[j];
  const choices = [l, rgt].map(([title, seq, end]) => ({
    title,
    steps: seq.split(" ").map((s) => {
      const [, kind, n] = s.match(/([a-z]+)(\d+)/);
      return {
        kind,
        goal: +n,
        zone: ["kill", "elite", "boss", "ore", "herb"].includes(kind) ? z : 0,
      };
    }),
    end,
  }));
  return { name, npc, z, speech, choices, lv: zones[z][1], index: j };
}
function paperTask() {
  const r = p.r;
  if (!r.decision) return null;
  const letter = readLetter();
  return letter.choices[r.decision - 1].steps[r.paperTask];
}
function chronicleCredit(k, n) {
  const r = p.r;
  if (!r.decision) return;
  const a = paperTask();
  if (k !== a.kind || (a.zone && a.zone !== r.zone) || r.paperCredit >= a.goal)
    return;
  r.paperCredit = Math.min(a.goal, r.paperCredit + n);
  if (r.paperCredit === a.goal) note("烽火家書 · 可以交差", "#9ff7d1");
}
function paperPanel() {
  const r = p.r,
    q = readLetter(),
    step = r.paperTask,
    decision = r.decision;
  let body =
    '<div class="marchScene" style="--scene:var(--' +
    zones[q.z][2] +
    ",url(" +
    zones[q.z][2] +
    '.webp))"><small>第 ' +
    (r.paper + 1) +
    " / " +
    letters.length +
    " 封　·　" +
    zones[q.z][0] +
    "　Lv." +
    q.lv +
    "</small><b>" +
    q.name +
    "</b></div>" +
    '<div class="npcLine"><i style="background-image:var(--people,url(people.webp));background-position:' +
    (q.npc % 3) * 50 +
    "% " +
    (q.npc > 2 ? 100 : 0) +
    '%"></i><div><b>' +
    townsfolk[q.npc][0] +
    "</b><p>「" +
    q.speech +
    "」</p></div></div>";
  if (!decision) {
    body +=
      "<p>揀一條路，逐項完成。每封信嘅選擇會改變結局，完成一輪可以重玩。</p>";
    for (let j = 0; j < 2; j++) {
      const path = q.choices[j];
      body += row(
        "<b>" +
          path.title +
          "</b><br><small>" +
          path.steps
            .map((s) => objectives[s.kind] + " ×" + s.goal)
            .join(" · ") +
          "</small>",
        btn("接下", "acceptPaper(" + (j + 1) + ")", false, p.lv < q.lv),
      );
    }
  } else {
    const path = q.choices[decision - 1];
    body +=
      "<h3>" +
      path.title +
      "</h3>" +
      path.steps
        .map((s, j) =>
          row(
            j +
              1 +
              "　" +
              objectives[s.kind] +
              (s.zone ? " · " + zones[s.zone][0] : ""),
            j < step
              ? "完成"
              : (j === step ? r.paperCredit : 0) + " / " + s.goal,
          ),
        )
        .join("");
    const s = paperTask();
    if (s.kind === "trade")
      body += "<p>由市集入貨再送鏢，普通官銀鏢唔計跑商。</p>";
    if (s.kind === "siege") body += "<p>王城會戰四段全部過關，計一次。</p>";
    if (s.kind === "survey")
      body += "<p>出發後睇左邊提示，根據方位行到目標附近先會見到失物。</p>";
  }
  let ready = decision && r.paperCredit >= paperTask().goal;
  modal(
    "paper",
    "烽火家書",
    body,
    btn("舊信", "paperArchive()") +
      (decision || r.pinPaper
        ? btn(r.pinPaper ? "取消追蹤" : "追蹤", "pinLetter()")
        : "") +
      (decision
        ? btn(ready ? "交差" : "出發", "followPaper()", true)
        : p.lv < q.lv
          ? btn("前往練功", "startTraining()", true)
          : btn("返回", "closePanel()")),
  );
}
function pinLetter() {
  p.r.pinPaper = !p.r.pinPaper;
  save();
  paperPanel();
}
function acceptPaper(i) {
  const r = p.r;
  if (r.decision || p.lv < readLetter().lv) return;
  r.decision = i;
  r.pinPaper = true;
  r.paperCredit = 0;
  r.paperTask = 0;
  save();
  paperPanel();
}
function followPaper() {
  const r = p.r,
    s = paperTask();
  if (!s) return paperPanel();
  if (r.paperCredit >= s.goal) return completePaper();
  const k = s.kind;
  if (k === "trade") return market();
  if (k === "sanctum") return sanctumPanel();
  if (k === "siege") return siegePanel();
  if (k === "march") return marchPanel();
  if (k === "omen") return openOmen();
  if (["survey", "escort", "assassin"].includes(k)) return startErrand(k);
  if (k === "treasure" && !r.clue) return worldPanel("shop");
  seek(k, s.zone);
}
function completePaper() {
  const r = p.r,
    q = readLetter(),
    s = paperTask();
  if (!s || r.paperCredit < s.goal) return;
  const choice = r.decision;
  r.paperTask++;
  r.paperCredit = 0;
  const final = r.paperTask === 3;
  let ending;
  if (final) {
    r.paperBook[r.paper] = choice;
    r.paper++;
    r.paperTask = 0;
    r.decision = 0;
    r.repute[choice - 1]++;
    r.stardust += q.z;
    addLoot(drop(q.z > 14 ? 6 : q.z > 11 ? 5 : 4));
    if (r.paper === letters.length) {
      const vote = r.paperBook.filter((n) => n === 2).length;
      ending = vote < 8 ? 0 : vote < 13 ? 1 : 2;
      r.endings[ending]++;
      r.lastBook = r.paperBook.slice();
      r.paperBook.fill(0);
      r.paper = 0;
      r.gem += 90;
    }
  }
  grant(q.z * 6000, final ? 120 : 30, final ? 10 : 3, final ? 1.6 : 0.55);
  if (!final) return paperPanel();
  let text =
    "<p>" +
    q.choices[choice - 1].end +
    "</p><center>" +
    ["安民", "武威"][choice - 1] +
    " +1　星塵 +" +
    q.z +
    "　獲得" +
    grades[q.z > 14 ? 6 : q.z > 11 ? 5 : 4] +
    "裝</center>";
  if (ending !== undefined)
    text +=
      "<h3>結局 · " +
      endings[ending][0] +
      "</h3><p>" +
      endings[ending][1] +
      "</p><center>全卷完成 · 寶石 +90　可以重讀家書揀另一條路。</center>";
  modal(
    "letterEnd",
    q.name,
    text,
    btn("舊信", "paperArchive()") +
      btn(ending !== undefined ? "重讀" : "下一封", "paperPanel()", true),
  );
}
function paperArchive() {
  const r = p.r;
  let body =
    "<h3>安民 " +
    r.repute[0] +
    "　武威 " +
    r.repute[1] +
    "</h3><p>安民每點永久增加 1% 氣血，武威每點永久增加 1% 攻擊。每封信第一條路累積安民，第二條累積武威。</p>";
  body += endings
    .map(([title, desc], i) =>
      row(
        r.endings[i]
          ? "<b>" + title + "</b><br><small>" + desc + "</small>"
          : "未揭曉嘅結局",
        r.endings[i] + " 次",
      ),
    )
    .join("");
  body += "<h3>已經讀過嘅信</h3>";
  for (let j = 0; j < letters.length; j++) {
    let n = r.paperBook[j] || r.lastBook[j];
    if (!n) continue;
    const a = readLetter(j);
    body += row(
      "<b>" +
        (j + 1) +
        " · " +
        a.name +
        "</b>　" +
        a.choices[n - 1].title +
        "<br><small>" +
        a.choices[n - 1].end +
        "</small>",
      "",
    );
  }
  modal("archive", "舊信", body, btn("返回", "paperPanel()", true));
}
function trackLetter() {
  const r = p.r,
    s = paperTask();
  const title = letters[r.paper][0],
    goal = s?.goal || 1;
  return (
    '<button onclick="paperPanel()"><b>◇ 家書 · ' +
    title +
    "</b><span>" +
    (s
      ? r.paperCredit >= goal
        ? "交差領賞"
        : objectives[s.kind] + "　" + r.paperCredit + "/" + goal
      : "打開下一封信") +
    "　›</span></button>"
  );
}
