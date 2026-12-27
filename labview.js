"use strict";
function labBanner(i) {
  const q = underworld[i];
  if (!q) return "";
  return (
    '<div class="dukePicture" style="--tile:' +
    artURL(q.art) +
    ";--side:" +
    (q.i % 2 ? "100%" : "0%") +
    '">' +
    labArt(i, "King", "dukeHero") +
    "<div><small>第 " +
    (i + 1) +
    " 宮　Lv." +
    num(q.lv) +
    "</small><b>" +
    q.name +
    "</b><span>" +
    q.boss +
    "　·　" +
    q.move +
    "</span></div></div>"
  );
}
function labBoonList(a) {
  const selected = a
    .map((n, k) =>
      n
        ? '<span style="color:' +
          labBoon[k][2] +
          '">' +
          labBoon[k][0] +
          " ×" +
          n +
          "</span>"
        : "",
    )
    .filter(Boolean);
  return selected.length
    ? "<center>祝福　" + selected.join("　") + "</center>"
    : "";
}
function labLink() {
  const r = p.r,
    i = labSuggested();
  return row(
    "十二地宮　·　" +
      (r.labSeed
        ? underworld[i].name +
          "　第 " +
          (r.labRoom + 1) +
          " 室" +
          (r.labChoice ? "　岔路" : "")
        : r.labUnique + " / 12　隨機岔路、暗格、宮主"),
    btn(
      r.labSeed ? "繼續地宮" : "十二地宮",
      r.labSeed ? "labContinue()" : "labPanel()",
      !!r.labSeed,
    ),
  );
}
function labPanel(page = Math.floor(labSuggested() / 6)) {
  const r = p.r,
    target =
      underworld.slice(page * 6, page * 6 + 6).find((q) => !r.labWins[q.i]) ||
      underworld[page * 6];
  if (!target) return;
  let body =
    atlasTabs(["地下古道", "畫中天梯"], page, "labPanel") +
    labBanner(target.i) +
    row(
      "已破 " + r.labUnique + " / 12 宮　·　開匣 " + num(r.labChest),
      "地宮印 " + r.labMarks + "　燈髓 " + num(r.labSoul),
    ) +
    row(
      "打通十二宮可覺醒金龍",
      btn("真龍殿", "dragonHall()") +
        btn(
          "幻宮 · " + (r.spiralFloor + 1) + " 層",
          "spiralPage()",
          r.labUnique === 12,
        ),
    ) +
    (r.labSeed ? labLink() : "") +
    "<p>入宮行五間迷宮，過岔路揀祝福，再決戰宮主。每次路線同機關位置都唔同。第一宮 Lv.1,740 開放。之後每 60 級一宮，要過上一宮先可以入。到 2,400 級就可以挑戰最尾一宮。</p>" +
    underworld
      .slice(page * 6, page * 6 + 6)
      .map((q) =>
        row(
          '<div class="goodRow">' +
            labArt(q.i, "King") +
            "<div><b>" +
            q.name +
            "</b>　Lv." +
            num(q.lv) +
            "<br><small>" +
            q.boss +
            "　·　" +
            q.relic +
            "</small></div></div>",
          btn(
            r.labSeed && r.labIndex === q.i
              ? "續戰"
              : r.labWins[q.i]
                ? "已破 " + r.labWins[q.i]
                : labOpen(q.i)
                  ? "開路"
                  : "預覽",
            "labDetail(" + q.i + ")",
            labOpen(q.i) && !r.labWins[q.i],
          ),
        ),
      )
      .join("");
  modal(
    "labBook" + page,
    "十二地宮",
    body,
    btn("山河圖", "roadmap()") +
      btn("地宮秘寶", "labCollection(" + page + ")", true) +
      btn("開疆", "outCampPage()"),
  );
}
function labToggle(k, i, tier) {
  if (!["labAuto", "labTreasure"].includes(k)) return;
  p.r[k] = !p.r[k];
  save();
  labDetail(i, tier);
}
function labDetail(i, tier = 0) {
  const q = underworld[i],
    r = p.r;
  if (!q) return;
  const open = labOpen(i),
    ongoing = r.labSeed && r.labIndex === i,
    other = r.labSeed && !ongoing,
    cur = r.labRoom;
  if (ongoing) tier = r.labTier;
  const tide = labTides[ongoing ? r.labTide : labTideDay(i)];
  const words = r.labGrade[i];
  let body =
    labBanner(i) +
    (ongoing
      ? '<div class="hallTrack">' +
        Array.from(
          { length: 6 },
          (_, k) =>
            '<span class="' +
            (k < cur || (r.labChoice && k === cur)
              ? "done"
              : k === cur
                ? "now"
                : "") +
            '">' +
            (k === 5 ? "宮主" : "第 " + (k + 1) + " 室") +
            "</span>",
        ).join("") +
        "</div>" +
        row(
          r.labChoice
            ? "等待揀路線"
            : ranks[tier] + " · 第 " + (cur + 1) + " 室",
          "寶匣 " + r.labCache + "　" + r.labTime + " 秒",
        ) +
        labBoonList(r.labBless)
      : atlasTabs(ranks, tier, "labDetail" + i).replaceAll(
          "labDetail" + i + "(",
          "labDetail(" + i + ",",
        )) +
    row(
      "擅長　" + q.move,
      "通關 " +
        r.labWins[i] +
        (r.labQuick[i] ? "　最快 " + r.labQuick[i] + " 秒" : ""),
    ) +
    "<p><b>" +
    q.boss +
    "　</b>" +
    q.hint +
    "</p>" +
    "<p><b>" +
    (ongoing ? "今趟" : "今日") +
    "地勢　" +
    tide[0] +
    "　</b>" +
    tide[1] +
    " 每日首次通關多四個匣，試行冇地勢、冇掉落，唔消耗藥品。</p>" +
    row(
      '<div class="goodRow">' +
        labArt(i) +
        "<div><b>" +
        q.relic +
        "</b><br><small>" +
        grades[q.g] +
        "　" +
        slots[q.j] +
        "　·　必掉</small></div></div>",
      btn("燈紋", "labItemPage(" + i + ")"),
    ) +
    row(
      "出發時　" + (r.labAuto ? "自動戰鬥" : "親自操作"),
      btn("切換", "labToggle('labAuto'," + i + "," + tier + ")"),
    ) +
    row(
      "自動路線　" + (r.labTreasure ? "搜尋暗格同寶匣" : "直奔目標"),
      btn("切換", "labToggle('labTreasure'," + i + "," + tier + ")"),
    ) +
    "<p>撳地面行路，撳內牆會行近破牆。Q 破壁或躍身　E 照明同護身　R 震雷。普通同精銳會幫手避招，煉獄要自己閃。精銳同煉獄宮主限制吸血，冇護盾中招會疊燈傷，按 E 消一層。每過一室自動存低進度。</p>" +
    (ongoing
      ? row("重揀地宮會清空今次祝福同未開寶匣。", btn("放棄", "labRestart()"))
      : other
        ? labLink()
        : !open
          ? "<p>升到 Lv." +
            num(q.lv) +
            (i ? "，再確認已經打通" + underworld[i - 1].name : "") +
            "就可以入宮同試戰。</p>"
          : "") +
    row(
      ranks.map((s, k) => s + ((words >> k) & 1 ? " ★" : " ☆")).join("　"),
      btn("試迷宮", "labStart(" + i + "," + tier + ",0)", false, !open),
    );
  modal(
    "labInfo",
    "地宮 · " + q.name,
    body,
    btn("地圖", "labPanel(" + q.c + ")") +
      btn("試宮主", "labStart(" + i + "," + tier + ",5)", false, !open) +
      (ongoing
        ? btn("續戰", "labContinue()", true)
        : btn(
            "入宮",
            "labStart(" + i + "," + tier + ")",
            true,
            !open || !!other,
          )),
  );
}
function labCollection(c = 0) {
  const r = p.r,
    book = labSets[c];
  if (!book) return;
  let body =
    atlasTabs(["玄鑰", "神繪"], c, "labCollection") +
    row(
      "收集 " +
        r.labArchive.filter(Boolean).length +
        " / 12　·　地宮印 " +
        r.labMarks,
      "燈髓 " + num(r.labSoul),
    ) +
    '<div class="relicBook">' +
    underworld
      .slice(c * 6, c * 6 + 6)
      .map(
        (q) =>
          '<button class="' +
          (r.labArchive[q.i] ? "known" : "") +
          '" style="--light:' +
          q.color +
          '" onclick="labItemPage(' +
          q.i +
          ')">' +
          labArt(q.i) +
          "<b>" +
          q.relic +
          "</b><small>" +
          q.name +
          "</small><small>" +
          (r.labArchive[q.i] ? "已入手" : "未入手") +
          "　+" +
          r.labUp[q.i] +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>" + book[1] + "　·　四件啟動</b><br><small>" + book[2] + "</small>",
      btn(
        r.labLegacy === c + 1 ? "卸下" : "傳承",
        "labPass(" + c + ")",
        !!labComplete(c),
        !labComplete(c),
      ),
    ) +
    "<p>兩件攻血 +6%，四件合共 +15% 並啟動套技，六件合共 +28% 並強化。收齊全套可以額外保留一種地宮套技，換裝都用得到。</p>";
  modal(
    "labTreasury",
    "地宮秘寶",
    body,
    btn("武庫", "panel('bag')") +
      btn("百鍊坊", "orderPanel(" + (22 + c) + ")") +
      btn("十二地宮", "labPanel(" + c + ")", true),
  );
}
function labItemPage(i) {
  const r = p.r,
    q = underworld[i];
  if (!q) return;
  const level = r.labUp[i],
    need = 8 + level * 4;
  const body =
    labBanner(i) +
    row(
      '<div class="goodRow">' +
        labArt(i) +
        "<div><b>" +
        q.relic +
        "</b>　" +
        grades[q.g] +
        " " +
        slots[q.j] +
        "<br><small>當前級別基本屬性 " +
        num(val({ g: q.g, i: q.j, l: p.lv })) +
        "</small></div></div>",
      r.labArchive[i] ? "入手 " + r.labArchive[i] : "未收錄",
    ) +
    row(
      "燈紋 " + level + " / 18　·　屬性 +" + (level * 3.3).toFixed(1) + "%",
      "燈髓 " + num(r.labSoul),
    ) +
    row(
      "同名裝備共用，換裝亦會保留。",
      btn(
        level === 18 ? "已滿" : "刻印 " + need,
        "labSmith(" + i + ")",
        true,
        !r.labArchive[i] || level >= 18 || r.labSoul < need,
      ),
    ) +
    "<p>決戰" +
    q.boss +
    "必掉一件。首勝或者十八個寶匣會多一件，二十六個寶匣或者精銳以上再多一件，煉獄另外多一件。<br>" +
    labSets[q.c][1] +
    "　·　" +
    labSets[q.c][2] +
    "</p>";
  modal(
    "labItem",
    q.relic,
    body,
    btn("秘寶", "labCollection(" + q.c + ")") +
      btn("定製", "orderView(" + (108 + i) + ")") +
      btn("去挑戰", "labDetail(" + i + ")", true),
  );
}
