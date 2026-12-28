"use strict";
// The village remains playable on first launch. The enlistment card is
// optional and never creates a second character over an existing save.
let musterChoice = null;
function freshSoldier() {
  const r = p.r;
  return (
    !r.heroIntro &&
    p.lv === 1 &&
    !p.kills &&
    !r.rebirth &&
    !r.story &&
    !r.cycle &&
    !r.passport &&
    !r.allyCountry &&
    !r.invasion &&
    !r.policy &&
    !r.siegePart &&
    !r.nationalRep.some(Boolean) &&
    W.type === "town" &&
    !game
  );
}
function musterHero() {
  const r = p.r;
  musterChoice = {
    job: r.job,
    name: p.name,
    origin: r.origin,
    face: r.chosenFace,
  };
  musterScreen();
}
function musterPick(field, v) {
  const m = musterChoice;
  if (!m) return;
  m.name = $("musterName")?.value ?? m.name;
  if (field === "origin" && freshSoldier() && states[v]) m.origin = v;
  if (field === "job" && jobs[v]) m.job = v;
  if (field === "face" && v >= 0 && v <= 6) m.face = v;
  if (field === "name")
    m.name =
      pick([
        "長風",
        "雲祈",
        "乘霜",
        "野曉",
        "知白",
        "照夜",
        "越嶺",
        "棠溪",
        "雪亭",
        "阿月",
        "行舟",
        "雨歇",
        "南山",
        "秦歌",
        "燕行",
        "驚鴻",
      ]) + pick(["", "", "", "客", "君", "淮", "羽"]);
  musterScreen();
}
function musterScreen() {
  const m = musterChoice,
    n = states[m.origin],
    j = jobs[m.job],
    first = freshSoldier(),
    canSelect = ["town", "wild"].includes(W.type) && !game;
  const face = m.face || m.job + 1,
    shown = face - 1;
  let s =
    '<div class="musterHero" style="--land:' +
    artURL(cityBook[n.i].art) +
    ";--edge:" +
    (n.i % 2 ? "bottom" : "top") +
    ";--nation:" +
    n.color +
    '">' +
    atlasSprite("faces", shown, "musterMain") +
    '<div><div class="musterName"><input id="musterName" aria-label="主將名號" maxlength="6" autocomplete="off">' +
    btn("抽名", "musterPick(\'name\',0)") +
    "</div><strong>" +
    country(n.i) +
    "　·　" +
    n.city +
    "　·　" +
    n.army +
    "</strong><small>" +
    n.gift +
    "</small></div></div>" +
    '<div class="musterJobs">' +
    jobs
      .map(
        ([name], i) =>
          '<button class="' +
          (m.job === i ? "on" : "") +
          "\" onclick=\"musterPick('job'," +
          i +
          ')" ' +
          (!canSelect ? "disabled" : "") +
          ">" +
          atlasSprite("faces", i, "musterFace") +
          "<b>" +
          name +
          "</b></button>",
      )
      .join("") +
    "</div>" +
    '<div class="musterInfo"><b>' +
    j[0] +
    "</b>　" +
    j[1] +
    "<br><small>武學　" +
    schools
      .slice(m.job * 3, m.job * 3 + 3)
      .map((a) => a.branch)
      .join("　／　") +
    "</small></div>" +
    '<div class="musterRow"><span>頭像</span><button onclick="musterPick(\'face\',0)" class="' +
    (!m.face ? "on" : "") +
    '">跟職業</button>' +
    jobs
      .map(
        (a, i) =>
          '<button aria-label="頭像 ' +
          (i + 1) +
          '" class="' +
          (m.face === i + 1 ? "on" : "") +
          "\" onclick=\"musterPick('face'," +
          (i + 1) +
          ')">' +
          atlasSprite("faces", i, "musterPic") +
          "</button>",
      )
      .join("") +
    "</div>";
  if (first)
    s +=
      '<div class="musterStates">' +
      states
        .map(
          (z) =>
            '<button style="--nation:' +
            z.color +
            '" class="' +
            (m.origin === z.i ? "on" : "") +
            "\" onclick=\"musterPick('origin'," +
            z.i +
            ')">' +
            country(z.i) +
            "</button>",
        )
        .join("") +
      "</div><p>揀一國入籍，之後可以喺天下圖移民。名號、頭像同職業都可以再改。</p>";
  else
    s += row(
      canSelect
        ? "換職保留原有裝備、熟練同技能。"
        : "完成目前活動先可以更換職業。",
      btn("移民", "nationPanel()", false, !canSelect),
    );
  modal(
    "muster",
    first ? "初入九州" : "主將名帖",
    s,
    btn("返回", "closePanel()") +
      btn(first ? "入伍" : "保存名帖", "applyMuster()", true),
  );
  $("musterName").value = m.name;
}
function applyMuster() {
  const r = p.r,
    m = musterChoice,
    first = freshSoldier();
  if (menu !== "muster" || !m || !$("musterName")) return;
  const name = $("musterName").value.trim();
  if (!/^[\p{L}\d]{1,6}$/u.test(name))
    return toast("請用一至六個中文字、字母或數字");
  const ratio = W.hero ? W.hero.hp / worldStats().hp : 1;
  if (first) {
    r.origin = m.origin;
    r.joinedDay = r.day;
    if (r.origin === r.enemies)
      r.enemies = states.find((q) => q.i !== r.origin).i;
  }
  if (["town", "wild"].includes(W.type) && !game) r.job = m.job;
  p.name = name;
  r.chosenFace = m.face;
  r.heroIntro = true;
  musterChoice = null;
  if (W.hero && ["town", "wild"].includes(W.type) && !game)
    W.hero.hp = clamp(Math.round(worldStats().hp * ratio), 1, worldStats().hp);
  save();
  render();
  updateWorldUI(true);
  closePanel();
  note(p.name + " · " + country() + " " + jobs[r.job][0], "#ffdf96");
  if (first) postMuster();
}
function postMuster() {
  const r = p.r;
  modal(
    "postMuster",
    "點兵出陣",
    "<p>" +
      p.name +
      "，歡迎加入" +
      country() +
      "。你可以隨時改職業，唔會清空進度。<br>撳左邊任務會自己趕路，想親自行就用方向鍵或者點地面。</p>" +
      row(
        "村長失咗一趟鏢　·　去翠竹林搵線索",
        btn("跟主線", "claimStory()", true),
      ) +
      row("軍侯急召　·　組軍攻城或護送皇鏢", btn("去練兵場", "camp()")) +
      row(
        "今日行程　·　國戰、打寶、江湖三條路線",
        btn("睇路線", "itinerary()"),
      ) +
      row("第一次國戰之前可以先攞一件橙色武器。", btn("成長禮", "levelHall()")),
    btn("自由行", "closePanel()") + btn("武學流派", "schoolPanel()"),
  );
}
const levelGifts = [
  [1, "軍庫開封", "龍魂戰刃", "claimStory()", "主線", "starter", 1],
  [10, "虎口奪寶", "神武戰甲", "worldPanel('dungeons')", "副本", "red", 1],
  [30, "初掌軍旗", "軍餉", "warCouncil()", "國戰", "warCash", 18],
  [60, "百里追風", "獸魂契", "pasturePanel()", "馴獸", "petSeal", 6],
  [110, "鳳凰禁城", "赤晶", "worldPanel('dungeons')", "挑戰", "shards", 35],
  [180, "踏上仙途", "星塵", "worldPanel('work')", "工坊", "stardust", 50],
  [220, "六界神鑄", "星塵", "sigilPanel()", "六界", "stardust", 125],
  [260, "十二宮令", "護符砂", "palacePanel()", "行宮", "charmDust", 35],
  [310, "千里同袍", "副將兵書", "companyPanel()", "副將", "fieldNotes", 50],
  [360, "揚帆四域", "精煉靈砂", "atlasPanel(0)", "四域", "coreDust", 50],
  [480, "破軍令", "虎符", "siegePanel()", "會戰", "tigers", 60],
  [620, "獵獸歸途", "育獸石", "nestPanel()", "育獸", "trailSoul", 46],
  [700, "幽冥客棧", "軍餉", "atlasPanel(2)", "四域", "warCash", 150],
  [760, "銀河下凡", "精煉靈砂", "atlasPanel(3)", "四域", "coreDust", 100],
  [860, "開天之路", "山海精氣", "riftInfo(0)", "開路", "riftEcho", 40],
  [870, "名將列傳", "名匠精鋼", "capitalPanel()", "王都", "fineIngot", 45],
  [1120, "御筆親書", "玉筆金墨", "regaliaPanel()", "名器坊", "runeInk", 45],
  [1170, "君臨九州", "元寶", "generalDetail(11)", "聖皇", "ingot", 3800],
  [1340, "踏雪無痕", "山海精氣", "riftInfo(12)", "山海", "riftEcho", 160],
  [1580, "滄海遺珠", "山海精氣", "riftInfo(18)", "山海", "riftEcho", 200],
  [1780, "天地歸一", "元寶", "riftInfo(23)", "歸墟", "ingot", 9800],
  [1980, "深入地宮", "軍餉", "labDetail(4)", "地宮", "warCash", 300],
  [2160, "盡觀山河", "萬用鋼", "outDetail(23)", "開疆", "universalSteel", 24],
  [2400, "曦輪初照", "元寶", "courtDetail(11)", "終章", "ingot", 12000],
];
function giftStatus(j) {
  return p.r.firstGift & (1 << j) ? 2 : p.lv >= levelGifts[j][0] ? 1 : 0;
}
function countGift() {
  return levelGifts.reduce((s, h, j) => s + (giftStatus(j) === 1), 0);
}
function levelHall() {
  let n = countGift(),
    next = levelGifts.find((h, j) => giftStatus(j) === 0);
  let s =
    row(
      "現時 Lv." +
        num(p.lv) +
        (next ? "　·　下一份 Lv." + num(next[0]) : "　·　全數開放"),
      "<b>可領 " + n + " 份</b>",
    ) +
    "<p>每位角色每份只領一次。轉生後已領紀錄保留。舊存檔匯入之後達標嘅禮物都可以領。</p>";
  for (let state of [1, 0, 2])
    for (let [i, [lv, name, item, fn, link, k, v]] of levelGifts.entries()) {
      if (giftStatus(i) !== state) continue;
      s += row(
        "<b>Lv." +
          num(lv) +
          "　" +
          name +
          "</b><br><small>" +
          item +
          (v > 1 ? " × " + v : "") +
          "</small>",
        '<div class="levelBtns">' +
          btn(link, fn) +
          btn(
            state === 1 ? "領取" : state === 2 ? "已領" : "未到",
            "takeLevelGift(" + i + ")",
            state === 1,
            state !== 1,
          ) +
          "</div>",
      );
    }
  modal(
    "levelHall",
    "成長禮",
    s,
    btn("主將", "worldPanel('character')") +
      btn("武庫", "panel('bag')") +
      btn("一鍵領取", "takeLevelGift()", true, !n),
  );
}
function takeLevelGift(only = -1) {
  let r = p.r,
    cnt = 0;
  for (let [i, g] of levelGifts.entries()) {
    if (giftStatus(i) !== 1 || (only !== -1 && only !== i)) continue;
    cnt++;
    r.firstGift |= 1 << i;
    const [, , , , , k, n] = g;
    if (k === "starter") addLoot({ ...drop(3), i: 0, l: 1 });
    else if (k === "red") addLoot({ ...drop(4), i: 1, l: 10 });
    else if (k === "ingot") p.gold += n;
    else r[k] += n;
  }
  if (!cnt) return;
  if (r.autoEquip) wearBest();
  save();
  levelHall();
  tone(630, 1060, 0.27);
  toast("已領 " + cnt + " 份成長禮" + (r.autoEquip ? "" : " · 裝備喺武庫"));
}
