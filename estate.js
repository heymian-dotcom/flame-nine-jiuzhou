"use strict";
// Relationships and apprenticeship are entirely local. Timed assignments
// advance with play time, never with a real-world payment or subscription.
const allies = [
  [
    "紅袖",
    3,
    "平時都係我一個人守住成片林，有你喺度，我終於可以落山行吓。",
    "我想用第一支箭喺樹上留低記號，等你幾遠都搵到路返嚟。",
    "殺敵增傷",
  ],
  [
    "岳騰",
    4,
    "入伍嗰日我以為再冇屋企。今日上山見到炊煙，我竟然想快啲收工。",
    "今次我除低副甲。以後咩事都一齊揹。",
    "堅壁護身",
  ],
  [
    "青蘿",
    1,
    "我盞燈成晚都冇熄。落山出征之前，記得返嚟攞藥。",
    "第一年種落去嘅桂花開咗。每年呢個時候，一齊返嚟睇花好嗎？",
    "回復氣血",
  ],
];
const pupils = ["林越", "葉輕舟", "杜明燈", "陸藏鋒", "蘇晚晴", "沈知微"];
const hands = [
  ["採藥", 4, "herb", 8, "藥草", "喺斷橋下搵到一叢金線草，連根帶返嚟種。"],
  ["開礦", 8, "ore", 12, "晶礦", "礦道裏面風好大，喺最入面嘅石縫搵到啲好料。"],
  ["垂釣", 12, "fish", 14, "鮮魚", "魚簍滿到裝唔落。我留咗兩尾請村長食飯。"],
  ["抄書", 20, "book", 18, "秘笈", "藏書閣漏雨，抄落嚟嘅呢幾本總算保得住。"],
  ["尋寶", 35, "stardust", 7, "星塵", "原來河灘夜晚會發光。你睇吓袋入面係乜。"],
];
const fellowshipTasks = [
  ["elite", 6],
  ["guild", 1],
  ["cart", 1],
  ["boss", 2],
  ["dungeon", 1],
  ["fish", 4],
  ["fort", 1],
];
const vows = [
  ["herb", 8],
  ["ore", 6],
  ["guild", 1],
  ["escort", 1],
];
const lessonPath = [
  ["kill", 140],
  ["elite", 14],
  ["tower", 4],
  ["dungeon", 2],
  ["battle", 220],
  ["arena", 3],
];
const visibleFriend = () => (p.r.ally ? allies[p.r.ally - 1] : null);
const fellowshipQuest = (i) =>
  fellowshipTasks[(p.r.ties[i] + i * 2) % fellowshipTasks.length];
const studentQuest = () => lessonPath[p.r.lesson];
const nameOfVow = (w) => (w === 2 ? "成親" : "結義");
const estateBonus = () =>
  1 +
  (p.r?.house || 0) * 0.012 +
  Math.min(6,p.r?.graduates?.reduce((a,b)=>a+b,0)||0)*.02;
function homeRecord(k, n) {
  const r = p.r;
  if (r.cadet && r.lesson < lessonPath.length) {
    const [task, qty] = studentQuest();
    if (k === task && r.taught < qty) {
      r.taught = Math.min(qty, r.taught + n);
      if (r.taught === qty)
        note(pupils[r.cadet - 1] + " · 可以驗收功課", "#bce8ff");
    }
  }
  const i = r.ally - 1;
  if (i >= 0) {
    let [task, qty] = fellowshipQuest(i);
    if (k === task && r.together[i] < qty) {
      r.together[i] = Math.min(qty, r.together[i] + n);
      if (r.together[i] === qty)
        note(allies[i][0] + " · 同行心願完成", "#ffd7ec");
    }
    if (r.promised === r.ally) {
      const [x, max] = vows[r.vowStep];
      if (k === x && r.prepared < max) {
        r.prepared = Math.min(max, r.prepared + n);
        if (r.prepared === max) note("別院 · 赴約準備完成", "#ffd7ec");
      }
    }
  }
}
function estateReady() {
  const r = p.r;
  if (gardenReady()) return true;
  if (r.cadet && r.taught >= studentQuest()[1]) return true;
  if (r.promised && r.prepared >= vows[r.vowStep][1]) return true;
  if (r.together.some((n, i) => i < 3 && n >= fellowshipQuest(i)[1]))
    return true;
  for (let i = 0; i < 3; i++)
    if (r.handwork[i] && r.minutes >= r.backAt[i]) return true;
  return r.partner && r.partnerDay !== r.day;
}
function estatePanel() {
  const r = p.r;
  today();
  let h = r.house + 1,
    price = 3500 * h * h,
    ally = r.partner
      ? allies[r.partner - 1][0] + " · " + (r.marriage ? "伴侶" : "知己")
      : "暫未立誓";
  let done = r.handwork.filter((n, i) => n && r.minutes >= r.backAt[i]).length;
  const title =
    '<div class="homeView"><small>桃溪村　·　家園 ' +
    r.house +
    " 級</small><b>桃溪別院</b><span>" +
    ally +
    "</span></div>";
  const body =
    title +
    farmLink() +
    schoolLink() +
    mailSide() +
    row(drillTitle(), btn("替身修行", "drillDesk()")) +
    row(
      "銅錢 " + num(p.cash) + "　家族貢獻 " + num(r.contribution),
      "晶礦 " + r.ore,
    ) +
    row(
      "<b>修繕別院</b> · 攻血 +" +
        Math.round(12 * r.house) / 10 +
        "%<br><small>升級用 " +
        num(price) +
        " 錢　" +
        (3 + h) +
        " 礦　" +
        2 * h +
        " 貢獻</small>",
      btn(
        "修繕",
        "buildVilla()",
        false,
        p.cash < price || r.ore < 3 + h || r.contribution < 2 * h,
      ),
    ) +
    row(
      "<b>桃溪信箱</b><br><small>派遣 " +
        r.handwork.filter(Boolean).length +
        " / 3　等你收信 " +
        done +
        "</small>",
      btn("派人辦事", "dispatchPanel()", done > 0),
    ) +
    row(
      "<b>江湖情緣</b><br><small>" +
        (r.promised
          ? "同" + allies[r.promised - 1][0] + "準備" + nameOfVow(r.vowKind)
          : "招募同伴，同行解心願，結義或成親") +
        "</small>",
      btn("同伴", "partnerPanel()", r.partner && r.partnerDay !== r.day),
    ) +
    row(
      "<b>授徒傳藝</b><br><small>" +
        (r.cadet
          ? pupils[r.cadet - 1] + " · 第 " + (r.lesson + 1) + " 課"
          : "已出師 " + r.graduates.reduce((a, b) => a + b, 0) + " 人") +
        "</small>",
      btn("學堂", "mentorPanel()", r.cadet && r.taught >= studentQuest()[1]),
    ) +
    "<p>修繕每級永久加 1.2% 攻血。材料可以喺工坊採集，或者去商號買晶礦。家園同人脈轉生後保留。</p>";
  modal(
    "estate",
    "桃溪別院",
    body,
    btn("家族", "worldPanel('guild')") +
      btn("工坊", "worldPanel('work')") +
      btn("商號", "worldPanel('shop')"),
  );
}
function buildVilla() {
  if(p.r.house>=20)return toast('別院已達 20 級');
  const r = p.r,
    h = r.house + 1,
    price = 3500 * h * h;
  if (p.cash < price || r.ore < 3 + h || r.contribution < 2 * h) return;
  r.house++;
  r.ore -= 3 + h;
  p.cash -= price;
  r.contribution -= 2 * h;
  save();
  estatePanel();
  toast("別院已修繕 · 第 " + h + " 級");
}
function dispatchPanel() {
  let r = p.r,
    body =
      "<p>請三位村民幫手，按實際遊玩時間計。完成後喺呢度收信，領取回禮。別院每升一級，每趟多一份材料。</p>";
  for (let i = 0; i < 3; i++) {
    const name = ["陶伯", "石開", "錢掌櫃"][i],
      n = r.handwork[i] - 1;
    const l = r.backAt[i] - r.minutes;
    if (n < 0) {
      body += row(name, "喺屋企");
      continue;
    }
    let h = hands[n];
    body += row(
      "<b>" +
        name +
        " · " +
        h[0] +
        "</b><br><small>" +
        (l > 0 ? "約 " + Math.ceil(l) + " 分鐘後返嚟" : "「" + h[5] + "」") +
        "<br>" +
        h[4] +
        " ×" +
        (h[3] + r.house) +
        "</small>",
      btn(l > 0 ? "路上" : "收信", "openParcel(" + i + ")", l <= 0, l > 0),
    );
  }
  body += "<h3>揀差事</h3>";
  for (let i = 0; i < hands.length; i++) {
    const [task, time, , count, name] = hands[i],
      cost = time * 200;
    body += row(
      task + " · " + time + " 分鐘　" + name + " ×" + (count + r.house),
      btn(
        num(cost) + " 錢",
        "sendHand(" + i + ")",
        false,
        r.handwork.every(Boolean) || p.cash < cost,
      ),
    );
  }
  modal("dispatch", "桃溪信箱", body, btn("返回別院", "estatePanel()", true));
}
function sendHand(i) {
  let r = p.r,
    place = r.handwork.indexOf(0),
    minutes = hands[i][1];
  if (place < 0 || p.cash < minutes * 200) return;
  p.cash -= minutes * 200;
  r.handwork[place] = i + 1;
  r.backAt[place] = r.minutes + minutes;
  save();
  dispatchPanel();
}
function openParcel(i) {
  const r = p.r;
  if (!r.handwork[i] || r.minutes < r.backAt[i]) return;
  const [, , prop, n, name] = hands[r.handwork[i] - 1];
  r[prop] += n + r.house;
  r.handwork[i] = 0;
  r.backAt[i] = 0;
  save();
  dispatchPanel();
  toast("收信 · " + name + " ×" + (n + r.house));
}
function estateTask(k) {
  if (["escort", "survey", "assassin"].includes(k)) return startErrand(k);
  if (k === "battle") return camp();
  return seek(k);
}
function faceBadge(i) {
  return (
    '<i class="demonArt classFace" style="background-position:' +
    (i % 3) * 50 +
    "% " +
    (i > 2 ? 100 : 0) +
    '%"></i>'
  );
}
function mentorPanel() {
  const r = p.r,
    n = r.cadet - 1;
  let body =
    "<center>門下出師 " +
    r.graduates.reduce((a, b) => a + b, 0) +
    " 人 · 永久攻血 +" +
    Math.min(12,r.graduates.reduce((a, b) => a + 2 * b, 0)) +
    "%</center>";
  if (n < 0) {
    body +=
      "<p>收徒後，徒弟同你一齊出戰。六課畢業後可以再收徒。出師一次，該職業熟練度 +500，所有職業永久攻血 +2%，最多計六位。</p>";
    body += pupils
      .map(
        (name, i) =>
          '<div class="demonRow">' +
          faceBadge(i) +
          "<div><b>" +
          name +
          "　" +
          jobs[i][0] +
          "</b><br><small>" +
          jobs[i][1] +
          "<br>出師 " +
          r.graduates[i] +
          " 次</small></div>" +
          btn("收徒", "takePupil(" + i + ")") +
          "</div>",
      )
      .join("");
  } else {
    body +=
      '<div class="demonRow">' +
      faceBadge(n) +
      "<div><b>" +
      pupils[n] +
      " · " +
      jobs[n][0] +
      "</b><br>「師父，今日練邊一招？」<br><small>目前助戰傷害 · 攻擊 " +
      (25 + 8 * r.lesson) +
      "%</small></div></div>";
    body += lessonPath
      .map(([k, q], j) =>
        row(
          ["紮馬", "磨刀", "輕功", "破陣", "實戰", "出師"][j] +
            " · " +
            objectives[k],
          r.lesson === j
            ? btn(
                r.taught >= q ? "交功課" : r.taught + " / " + q + "　前往",
                "lessonAction()",
                true,
              )
            : r.lesson > j
              ? "完成"
              : "×" + q,
        ),
      )
      .join("");
    body +=
      "<p>練兵場斬敵都計入功課。每堂學完要返學堂交功課，徒弟嘅招式亦會加強。</p>";
  }
  modal(
    "mentor",
    "別院學堂",
    body,
    btn("別院", "estatePanel()") +
      btn("職業", "worldPanel('jobs')") +
      btn("返回", "closePanel()"),
  );
}
function takePupil(i) {
  if(p.r.graduates.reduce((a,b)=>a+b,0)>=6)return toast('已教滿六位徒弟');
  const r = p.r;
  if (r.cadet) return;
  r.cadet = i + 1;
  r.lesson = r.taught = 0;
  save();
  mentorPanel();
}
function lessonAction() {
  const r = p.r;
  if (!r.cadet) return;
  const [k, n] = studentQuest();
  if (r.taught < n) return estateTask(k);
  r.lesson++;
  r.taught = 0;
  const grad = r.lesson === lessonPath.length,
    idx = r.cadet - 1;
  if (grad) {
    r.graduates[idx]++;
    r.kindness += 12;
    r.mastery[idx] += 500;
    r.cadet = 0;
    r.lesson = 0;
    addLoot(drop(p.lv >= 220 ? 6 : p.lv >= 180 ? 5 : 4));
  }
  grant(8000, 40, 5, 0.45);
  if (grad)
    modal(
      "diploma",
      "出師之日",
      '<div class="demonRow">' +
        faceBadge(idx) +
        "<div><b>" +
        pupils[idx] +
        "拜別師門</b><p>「我去守住山嗰邊嘅村，你得閒就嚟同我飲茶。」</p></div></div><center>永久攻擊氣血 +2%　" +
        jobs[idx][0] +
        "熟練度 +500　裝備一件</center>",
      btn("別院", "estatePanel()") + btn("再收徒", "mentorPanel()", true),
    );
  else mentorPanel();
}
function partnerPanel(){return oathPanel(true)}
function companionRows80() {
  const r = p.r;
  let body =
    "<p>紅袖、岳騰同青蘿係桃溪村嘅成年同伴。先提升家族等級招募，再一齊完成心願。每次加 1 點默契，滿 3 點可以揀一位結義或成親。</p>";
  if (r.partner) {
    const j = r.partner - 1;
    body +=
      '<div class="homeView"><small>' +
      (r.marriage ? "結為伴侶" : "義結金蘭") +
      "</small><b>" +
      allies[j][0] +
      " · 默契 " +
      r.ties[j] +
      "</b><span>一起出戰，同行招式更強</span></div>";
    body += row(
      r.partnerDay === r.day ? "今日已收到家書" : "「今日都要平安返嚟。」",
      btn("收回禮", "familyLetter()", true, r.partnerDay === r.day),
    );
    body += row("保留默契，回復普通朋友關係", btn("解除誓約", "endBond()"));
  } else if (r.promised)
    body += row(
      "<b>" +
        allies[r.promised - 1][0] +
        " · " +
        nameOfVow(r.vowKind) +
        "籌備</b>",
      btn("進度", "vowPanel()", true),
    );
  for (let i = 0; i < 3; i++) {
    let [name, id] = allies[i],
      active = r.ally === i + 1,
      locked = r.guild <= i;
    const [kind, goal] = fellowshipQuest(i);
    body +=
      '<div class="demonRow">' +
      faceBadge([1, 0, 5][i]) +
      "<div><b>" +
      name +
      " · 默契 " +
      r.ties[i] +
      "</b><br><small>" +
      (locked
        ? "家族 Lv." + (i + 1) + " 招募"
        : objectives[kind] +
          " " +
          r.together[i] +
          "/" +
          goal +
          (active ? " · 同行中" : "")) +
      "</small></div><div>" +
      btn(
        locked
          ? "去家族"
          : active
            ? r.together[i] >= goal
              ? "交差"
              : "出發"
            : "同行",
        "wish(" + i + ")",
        active && r.together[i] >= goal,
      ) +
      (r.ties[i] >= 3 && !r.partner && !r.promised
        ? btn("立誓", "vowChoice(" + i + ")")
        : "") +
      "</div></div>";
  }
  return body;
}
function wish(i) {
  let r = p.r;
  if (r.guild <= i) return worldPanel("guild");
  if (r.ally !== i + 1) {
    r.ally = i + 1;
    save();
    return partnerPanel();
  }
  const [k, goal] = fellowshipQuest(i);
  if (r.together[i] < goal) return estateTask(k);
  r.together[i] = 0;
  r.ties[i]++;
  r.contribution += 15;
  grant(4400, 25, 3, 0.32);
  partnerPanel();
}
function vowChoice(i) {
  const r = p.r;
  if (r.partner || r.promised || r.ties[i] < 3) return;
  modal(
    "vowChoice",
    allies[i][0] + " · 約定",
    "<p>「" +
      allies[i][2] +
      "」</p><p>可以結為知己或者伴侶，一齊準備四份心意，送返村就完成約定。兩種誓約獎勵相同，保留普通同伴關係亦可以繼續做心願。</p>",
    btn("留下做朋友", "partnerPanel()") +
      btn("結義", "promiseTo(" + i + ",1)") +
      btn("成親", "promiseTo(" + i + ",2)"),
  );
}
function promiseTo(i, n) {
  let r = p.r;
  if (!allies[i]||![1,2].includes(n)||r.partner || r.promised || r.ties[i] < 3) return;
  r.promised = r.ally = i + 1;
  r.vowKind = n;
  r.vowStep = r.prepared = 0;
  save();
  vowPanel();
}
function vowPanel() {
  const r = p.r;
  if (!r.promised) return partnerPanel();
  let a = allies[r.promised - 1];
  let body =
    "<p>" +
    a[0] +
    "　「" +
    a[3] +
    "」</p>" +
    vows
      .map(([k, n], j) =>
        row(
          ["採花釀酒", "採礦打信物", "請族人見證", "接親友入村"][j] +
            " · " +
            objectives[k],
          r.vowStep === j
            ? btn(
                r.prepared >= n ? "交差" : r.prepared + "/" + n + "　同行",
                "vowAction()",
                true,
              )
            : r.vowStep > j
              ? "完成"
              : "×" + n,
        ),
      )
      .join("");
  modal(
    "vow",
    nameOfVow(r.vowKind) + "準備",
    body,
    btn("返回", "partnerPanel()") + btn("取消約定", "endBond()"),
  );
}
function vowAction() {
  const r = p.r;
  if (!r.promised) return;
  const [task, n] = vows[r.vowStep];
  r.ally = r.promised;
  if (r.prepared < n) {
    save();
    return estateTask(task);
  }
  r.prepared = 0;
  if (++r.vowStep !== vows.length) {
    save();
    return vowPanel();
  }
  r.marriage = r.vowKind === 2;
  r.partner = r.promised;
  if(!r.marriage)signOath80(r,5+r.partner);
  r.promised = r.vowKind = r.vowStep = 0;
  const title = r.marriage ? "花好月圓" : "義結金蘭",
    actor = allies[r.partner - 1];
  travel(0);
  for (let j = 0; j < 30; j++)
    fxW(
      "halo",
      rand(670, 1570),
      rand(370, 890),
      { r: rand(45, 185), c: pick(["#ffe59a", "#fb9997", "#fffde5"]) },
      1.7 + Math.random() * 1.8,
    );
  announce(title);
  modal(
    "vowFinish",
    title,
    '<div class="homeView"><b>' +
      p.name +
      "　與　" +
      actor[0] +
      "</b><span>" +
      actor[3] +
      "</span></div><p>鄉親喺別院掛起燈籠。陶伯斟咗兩杯酒，石開送上親手打嘅一對信物。今後一齊出戰，同行招式會加強，每日仲可以返別院收一封家書。</p>",
    btn("回村", "closePanel()") +
      btn("家塾", "houseSchool()") +
      btn("收信", "partnerPanel()", true),
  );
}
function familyLetter() {
  let r = p.r;
  today();
  if (!r.partner || r.partnerDay === r.day) return;
  r.partnerDay = r.day;
  r.pots += 15;
  r.gem += 6;
  r.contribution += 15;
  save();
  partnerPanel();
  toast("金瘡藥 +15 · 寶石 +6 · 家族貢獻 +15");
}
async function endBond() {
  let r = p.r;
  if (!await ask80("解除約定，保留所有已完成心願同默契？")) return;
  r.promised = r.partner = r.vowKind = r.vowStep = r.prepared = 0;
  r.marriage = false;
  save();
  partnerPanel();
}
function portraitTag() {
  const i = p.r?.chosenFace ? p.r.chosenFace - 1 : p.r?.job || 0;
  return (
    '<div class="portrait" style="background-position:' +
    (i % 3) * 50 +
    "% " +
    (i > 2 ? 100 : 0) +
    '%"><small>Lv.'
  );
}
function placeGroups() {
  return [
    [
      "行程",
      [
        ["遊玩路線", "itinerary()"],
        ["逐鹿廿一城", "m21Panel()"],
        ["掛機", "aidPanel()"],
        ["十二天關", "seasonPanel()"],
        ["天關套裝", "courtWear()"],
        ["山河圖", "roadmap()"],
        ["烽火週令", "weekPanel()"],
        ["休整經驗", "idlePanel80(2)"],
        ["主將名帖", "musterHero()"],
        ["成長禮", "levelHall()"],
      ],
    ],
    [
      "十國天下",
      [
        ["天下圖", "nationPanel()"],
        ["王都列傳", "capitalPanel()"],
        ["天下巡戰", "patrolPanel()"],
        ["國家大事", "courtPanel()"],
        ["太廟", "templePanel()"],
        ["三橋國戰","standardHub()"], ["神裝坐騎","gloryHall()"], ["十國戰事", "warCouncil()"],
        ["皇城爭帝", "thronePanel()"],
        ["幫會", "clanPanel()"],
      ],
    ],
    [
      "四域風雲",
      [
        ["百鍊坊", "orderPanel()"],
        ["山海行", "riftPanel()"],
        ["萬里開疆", "outCampPage()"],
        ["十二地宮", "labPanel()"],
        ["無盡幻宮", "spiralPage()"],
        ["真龍殿", "dragonHall()"],
        ["地宮秘寶", "labCollection()"],
        ["開疆圖譜", "outGallery()"],
        ["霧門迷陣", "mazePanel()"],
        ["山海珍器", "riftTreasury()"],
        ["四域圖錄", "atlasPanel()"],
        ["軍書", "mandatePanel()"],
        ["神兵譜", "relicPanel()"],
        ["星海開拓", "abyssPanel()"],
        ["名器坊", "regaliaPanel()"],
        ["五行魂鏈", "inlayPanel()"],
        ["遊戲商城", "mall()"],
      ],
    ],
    [
      "江湖任務",
      [
        ["每日行程", "day"],
        ["九州行紀", "journal()"],
        ["科舉文試", "examDesk()"],
        ["長歌續篇", "nightPanel()"],
        ["主線", "story"],
        ["烽火家書", "paperPanel()"],
        ["懸賞尋寶", "bounty"],
        ["村民委託", "villagers"],
        ["連續練功", "training"],
        ["巡獵路線", "idlePanel80(1)"],
        ["異獸披風", "huntAlbum()"],
        ["七曜試煉", "omen"],
        ["山海圖鑑", "codex"],
      ],
    ],
    [
      "首領與征戰",
      [
        ["秘境副本", "dungeons"],
        ["十二行宮", "palacePanel()"],
        ["生肖護符", "charmsPanel()"],
        ["山河遠征", "marchPanel()"],
        ["野外首領", "boss"],
        ["封魔台", "sanctumPanel()"],
        ["十國戰圖", "warAtlas()"],
        ["兵符台", "fieldHall()"],
        ["王城會戰", "siegePanel()"],
        ["烽臺守關", "watchPanel()"],
        ["九州爭霸", "front"],
        ["王都行動", "border"],
        ["國戰運鏢", "camp()"],
        ["萬里鏢局", "postHouse()"],
        ["通天塔", "enterEvent('tower')"],
        ["比武擂台", "enterEvent('arena')"],
        ["江湖恩怨", "duelPanel()"],
        ["通緝榜", "duelPanel(1)"],
        ["段位勳章", "duelMedal()"],
        ["練兵場戰令", "panel('quests')"],
        ["連刷副本", "idlePanel80(1)"],
      ],
    ],
    [
      "角色與裝備",
      [
        ["組隊好友", "companyPanel()"],
        ["陣法", "formationsPanel()"],
        ["幫會軍校", "academy()"],
        ["角色天賦", "character"],
        ["元神雙修", "mirrorPanel()"],
        ["職業修煉", "jobs"],
        ["武學流派", "schoolPanel()"],
        ["技能研習", "skillPanel()"],
        ["坐騎戰寵", "team"],
        ["馴獸場", "pasturePanel()"],
        ["馬具", "pasturePanel(2)"],
        ["替身修行", "idlePanel80(2)"],
        ["藏兵閣", "depotPanel()"],
        ["鍛造", "panel('forge')"],
        ["六界神鑄", "sigilPanel()"],
        ["天羽閣", "wingsPanel()"],
        ["戰魂殿", "soulPanel()"],
      ],
    ],
    [
      "桃溪生活",
      [
        ["桃溪別院", "estatePanel()"],
        ["同袍結拜", "oathPanel()"],
        ["驛站信箱", "courier()"],
        ["桃溪田莊", "manorPanel()"],
        ["篝火伙房", "kitchenPanel()"],
        ["育獸院", "nestPanel()"],
        ["家族神卵", "kinPanel()"],
        ["江湖情緣", "partnerPanel()"],
        ["桃溪家塾", "houseSchool()"],
        ["家族獎金", "kinTreasury()"],
        ["收徒傳藝", "mentorPanel()"],
        ["桃溪信箱", "dispatchPanel()"],
        ["雲上六關", "skyMap()"],
        ["御劍台", "swordHall()"],
        ["逐鹿洲", "shoalPanel()"],
        ["龍舟競渡", "boatPanel()"],
        ["家族聯賽", "familyPanel()"],
        ["家族", "guild"],
        ["商號", "shop"],
        ["市集跑商", "market()"],
        ["十國寄賣行", "tradeHouse()"],
        ["裝備淬鍊", "smithPanel()"],
        ["採集製作", "work"],
      ],
    ],
  ];
}
let quickTab = -1,
  editingQuick = false;
const quickWords = {
  萬里開疆:
    "開疆 拓土功 高級地圖 後期 地圖 新王 远征 開路 史詩 合戰 榕南 日西 永夜 機天 套裝 討伐 boss 万里开疆",
  開疆圖譜: "開疆 碧翎 赤瞳 曜冰 天機 裝備 高級 武器 鍛印 鑄材",
  巡獵路線: "巡獵路線 練功 打怪 自動 刷裝 指定獵場 轉圖 轮转 挂机 巡猎",
  異獸披風: "異獸 披風 裝備 追蹤 外觀 技能 養成 靈絲 斗篷 异兽 披风",
  十國戰圖: "戰略 佔領 格仔 國戰 攻城 統一天下 反攻 持久戰 十国战图",
  兵符台: "名將 兵符 裝備 戰圖 副手",
  桃溪家塾:
    "子女 育兒 成親 結婚 養育 領養 收養 生兒育女 養成 孩子 仔女 小朋友 家庭相簿 子女养成",
  家族獎金: "每週獎金 族庫 家族奖金 薪酬",
  逐鹿洲: "英雄島 俠客島 公平奪寶戰場 3v3 擂台 组队竞技 竞赛 宝石",
  桃溪田莊: "農田 種植 收穫 莊園 庄园 种田 耕種 肥料 收成 交貨",
  篝火伙房: "開席 家族 聚會 篝火 烹飪 餐 飲食 酒",
  育獸院: "繁殖 玄獸 戰寵 異獸 配對 二代 宠物 幻化 進化",
  家族神卵: "boss 家族王 家族boss 果園 守護神 首領",
  王都列傳: "十國王城 各國 入城 大將 lv100000 將軍 國家 行動 搬磚 燒糧 刺探",
  天下巡戰: "進階 巡迴 城池 名將 接力 三將",
  名器坊: "王都 裝備 神器 淬火 銘文 刻印",
  野外首領: "boss 打王 爆裝 打怪 野王 獵場 野外首领",
  遊玩路線: "行程 指引 两小时 兩三個鐘 建議 每日",
  逐鹿廿一城: "新地圖 每日 城主 兵印 分享",
  掛機: "託管 自動掛機 托管 打怪 練功 離線 拾取 換裝",
  十二天關: "新地圖 天门 后期 升級 路線 套裝 天关 新王 boss",
  天關套裝: "天关 套装 饰品 配飾 絕學",
  山河圖: "新地圖 2400 地图 升級 后期 後期",
  天下圖: "十國 國家 移民 盟國 外交 结盟 轉國",
  國家大事: "國策 君主 國王 俸祿 國運 國探",
  三橋國戰:"国战 國戰 三桥 旗 反攻 國王 選王 軍糧 攻城 戰報",
  神裝坐騎:"神装 坐骑 幻化 特效 發光 馬 裝備",
  十國戰事: "国战 國戰 出征 攻城 守城 远征",
  萬里鏢局: "鏢車 護鏢 保色令 進貨 重鏢",
  國戰運鏢: "押鏢 押镖 運镖 運鏢 鏢車 运镖 皇鏢",
  王都行動: "敵境行動 劫糧 出國 刺探 搬砖 搬磚 奪磚 劫鏢 偷磚 劫镖",
  組隊好友: "队友 npc 同伴 組隊 夥伴 出戰",
  幫會: "战车 戰車 家族護鏢 幫派 奪城 佔領",
  江湖情緣: "結婚 成親 婚姻 結義 结拜 夫妻 離婚",
  武學流派: "轉職 技能 技能樹 轉職 兼修 職業",
  主將名帖: "創角 角色 名字 改名 名號 頭像 職業 阵营 轉職 国家 国籍",
  成長禮: "獎勵 等級 開服 新手 升級 升级礼包",
  百鍊坊: "追寶 裝備 打造 百炼 词缀 追裝 追進度",
  山海行: "山海 地圖 後期 地图 打王 boss 通行印 委託",
  霧門迷陣: "迷宮 地牢 走格仔 雾门 破陣",
  山海珍器: "裝備 武器 裝備圖鑑 神器 套裝 收藏",
  四域圖錄: "boss 打王 裝備 神兵 強敵 打寶 试战 試戰",
  十二行宮: "副本 boss 十二生肖 行宫 护符",
  段位勳章: "競技 武鬥 排行 段位",
  五行魂鏈: "鑲嵌 寶石 打孔 插槽 綁定 靈魂鎖鏈",
  連續練功: "挂機 挂机 懶人 auto 升級 練級",
  遊戲商城: "商店 購物 商城 時裝 外觀 商铺 商城",
  十國寄賣行:
    "交易 裝備 市場 擺攤 寄卖行 交易行 訂造 交易所 買賣 交收 買裝 賣裝 商人",
  裝備淬鍊: "鍛造 淬煉 强化 鋼 熔煉 回收 鎔煉 銘印",
  十二地宮: "地宫 地下城 暗格 肉鴿 迷宮 迷宫 手遊 闖關 打王",
  市集跑商: "交易 擺攤 拍賣 商人 金幣 押鏢",
  桃溪別院: "家園 房屋 派遣 生產 家园",
  江湖恩怨: "pk 紅名 競技 pvp 仇人 对手 對手",
  坐騎戰寵: "馬 坐骑 寵物 宝宝 寵 騎術",
  科舉文試: "答題 燈謎 字謎 測驗",
  角色天賦: "能力 屬性 加點 洗點 轉生 轉世",
  商號: "買藥 物品 補給 金瘡藥",
  馴獸場: "寵物 宠物 捉寵 捕獲 坐騎 馬",
  長歌續篇: "主線 新章 續章 故事 分支 結局 路燈 續集 主线",
  烽臺守關: "塔防 守城 關卡 守關 塔樓 守塔 建塔",
  驛站信箱: "郵件 送花 鮮花 邮件 信件 收件 寄信 信箱",
  同袍結拜: "兄弟令 結拜 结拜 同袍令 求援 援兵 好友",
  替身修行: "离线 替身寶寶 替身宝宝 閉關 離線 掛機 挂机 修煉",
  藏兵閣: "倉庫 仓库 寄存 擴建 扩建 裝備 取出 武庫 存裝 背包",
  元神雙修: "分身 雙職業 副職業 鏡身 兩套裝備 本尊 切換 合擊 元神双修",
  雲上六關: "御劍 飞剑 飛行 飞行 空戰 空战 星砂 天空 飛龍 青龍 神獸",
  御劍台: "輕功 轻功 閃避 飛行 御剑 坐騎 飛劍 飛龍",
  龍舟競渡: "划艇 划船 賽艇 比賽",
  幫會軍校: "副將 兵書 家族 訓練",
};
function quickId(label) {
  // Keep all six pinned shortcuts from the old menu.
  if(label==="王都行動")label="敵境行動";
  let n = 1;
  for (let c of label) n = (n * 31 + c.codePointAt(0)) % 2147483647;
  return n;
}
function switchQuick(k) {
  quickTab = k;
  $("quickFind").value = "";
  for (const [n, u] of Array.from($("quickTabs").children).entries())
    u.classList.toggle("on", k === n - 1);
  redrawQuick();
  document.querySelector("#content .scroll").scrollTop = 0;
}
function starPlace(id) {
  const r = p.r,
    list = r.quickList.filter(Boolean);
  if (list.includes(id)) list.splice(list.indexOf(id), 1);
  else if (list.length >= 6) return toast("最多揀六個，撳有星號嗰個可以取消。");
  else list.push(id);
  r.quickList = [...list, ...Array(6 - list.length).fill(0)];
  save();
  redrawQuick();
}
function editPlaces() {
  editingQuick = !editingQuick;
  $("quickEdit").textContent = editingQuick ? "完成" : "常用設定";
  redrawQuick();
}
function redrawQuick() {
  const r = p.r,
    find = $("quickFind").value.trim().toLowerCase(),
    groups = placeGroups();
  let content = "",
    n = 0;
  function grid(title, list) {
    if (!list.length) return "";
    n += list.length;
    return (
      "<h3>" +
      title +
      '</h3><div class="actGrid">' +
      list
        .map(([label, call]) => {
          const id = quickId(label),
            yes = r.quickList.includes(id);
          const active = editingQuick
            ? yes
            : (label === "桃溪別院" && estateReady()) ||
              (label === "烽火家書" && r.pinPaper);
          return btn(
            (editingQuick && yes ? "★ " : "") + label,
            editingQuick
              ? "starPlace(" + id + ")"
              : call.includes("(")
                ? call
                : "worldPanel('" + call + "')",
            active,
          );
        })
        .join("") +
      "</div>"
    );
  }
  if (editingQuick)
    content +=
      "<p>撳一下加入或取消常用玩法。已揀 " +
      r.quickList.filter(Boolean).length +
      " / 6。</p>";
  if (!find && quickTab < 0) {
    const flat = groups.flatMap((a) => a[1]),
      chosen = r.quickList
        .map((k) => flat.find(([label]) => k && quickId(label) === k))
        .filter(Boolean);
    content += grid("常用", chosen.length ? chosen : groups[0][1].slice(0,6));
  }
  groups.forEach(([title, list], index) => {
    if (!find && index !== quickTab) return;
    content += grid(
      title,
      list.filter(
        ([label]) =>
          !find ||
          find
            .split(/\s+/)
            .every((k) =>
              (title + " " + label + " " + (quickWords[label] || ""))
                .toLowerCase()
                .includes(k),
            ),
      ),
    );
  });
  if (!n)
    content +=
      "<p>搵唔到呢個玩法。試下「鏢」、「打王」、「國戰」或者「坐騎」。</p>";
  $("quickView").innerHTML = content;
  $("quickClear").hidden = !find;
  $("quickTabs").hidden = !!find;
}
function toggleQuickEquip() {
  p.r.autoEquip = !p.r.autoEquip;
  save();
  $("quickWear").textContent = p.r.autoEquip ? "已開啟" : "已關閉";
}
function activityIndex() {
  const r = p.r;
  quickTab = -1;
  editingQuick = false;
  let content =
    '<div class="quickHead"><div><input id="quickFind" type="search" autocomplete="off" placeholder="搵玩法　例如 押鏢、打王、結婚" aria-label="搜尋玩法" oninput="redrawQuick()" />' +
    '<button id="quickClear" onclick="switchQuick(-1)" hidden>清除</button><button id="quickEdit" class="secondary" onclick="editPlaces()">常用設定</button></div>' +
    '<div id="quickTabs">' +
    ["常用", "行程", "十國", "四域", "任務", "征戰", "裝備", "生活"]
      .map(
        (s, j) =>
          '<button class="' +
          (j ? "" : "on") +
          '" onclick="switchQuick(' +
          (j - 1) +
          ')">' +
          s +
          "</button>",
      )
      .join("") +
    "</div></div>" +
    '<div id="quickView"></div>' +
    row(
      "自動換上高戰力裝備",
      '<button id="quickWear" class="secondary" onclick="toggleQuickEquip()">' +
        (r.autoEquip ? "已開啟" : "已關閉") +
        "</button>",
    );
  modal(
    "more",
    "江湖百事",
    content,
    btn("返村", "travel(0)") +
      btn("玩法", "worldPanel('manual')") +
      btn("設定存檔", "panel('settings')"),
  );
  redrawQuick();
}
