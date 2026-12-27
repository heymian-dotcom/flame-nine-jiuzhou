"use strict";
function outFace(q, t = q.name) {
  return (
    '<div class="dukePicture" style="--tile:' +
    artURL(q.art) +
    ";--side:" +
    (q.i % 2 ? "100%" : "0%") +
    '">' +
    outIcon(q.i, "King", "dukeHero") +
    "<div><small>" +
    outChapters[q.c][0] +
    " · 第 " +
    (q.j + 1) +
    " 境　Lv." +
    num(q.lv) +
    "</small><b>" +
    t +
    "</b><small>" +
    q.boss +
    " · " +
    q.move +
    "</small></div></div>"
  );
}
function outCampPage(page = Math.floor(outNext() / 6)) {
  if (!outChapters[page]) return;
  const r = p.r,
    book = outChapters[page],
    list = outlands.slice(page * 6, page * 6 + 6),
    target =
      list.find((q) => r.outCamps[q.i]) ||
      list.find((q) => !r.outAward[q.i]) ||
      list[0];
  const n = r.outAward.filter(Boolean).length;
  let s =
    atlasTabs(
      outChapters.map((a) => a[0]),
      page,
      "outCampPage",
    ) +
    outFace(target) +
    "<p>" +
    book[2] +
    '</p><div class="atlasIntro"><span>開疆 ' +
    n +
    "/24　·　拓土功 " +
    num(r.outFame) +
    "</span><b>開疆印 " +
    num(r.outStamp) +
    "</b></div>" +
    '<div class="atlasCards">' +
    list
      .map((q) => {
        const i = q.i,
          won = r.outAward[i],
          on = outOpen(i),
          label = r.outCamps[i]
            ? "進度 " + r.outCamps[i] + "/3"
            : won
              ? "已破 " + won + " 次"
              : on
                ? "進軍"
                : "未到級";
        return (
          '<button class="farCard outCard ' +
          (q === target ? "preferred" : "") +
          '" onclick="outDetail(' +
          i +
          ')" style="' +
          atlasScene(q) +
          '"><i class="farBackdrop"></i>' +
          outIcon(i, "King", "outAvatar") +
          "<small>Lv." +
          num(q.lv) +
          "　" +
          label +
          "</small><b>" +
          q.name +
          "</b><small>" +
          q.boss +
          "</small></button>"
        );
      })
      .join("") +
    "</div>" +
    row(
      "異地合戰　·　同時對付兩地嘅招式",
      btn(r.outMix ? "已開啟" : "未啟用", "outMixMode()", r.outMix, n < 2),
    ) +
    "<p>先打通兩地，再重打已開通嘅地區，就可以開異地合戰。首領輪流使出兩套招式，勝利額外送另一地嘅專屬裝備。現有進度會沿用出發時嘅設定。</p>" +
    "<p>Lv.1,240 起每 40 級開一區，每區打三仗。拓土功每 500 點令攻擊同氣血提升 1%，最多 12%。</p>" +
    row(
      "三級軍鎮 " +
        r.outTroops.filter((n) => n >= 3).length +
        " 座　·　合戰 " +
        num(r.outSeason) +
        " 場",
      btn("拓土功點賺", "outFamePage()"),
    );
  modal(
    "outBook" + page,
    "萬里開疆",
    s,
    btn("山河圖", "roadmap()") +
      btn("開疆圖譜", "outGallery(" + page + ")") +
      btn("前往" + target.name, "outDetail(" + target.i + ")", true),
  );
}
function outMixMode() {
  const r = p.r;
  if (r.outAward.filter(Boolean).length < 2) return;
  r.outMix = !r.outMix;
  save();
  const v = Number(String(menu).replace("outBook", "")) || 0;
  outCampPage(v);
}
function outFamePage() {
  const r = p.r;
  let s =
    row(
      "現有 " + num(r.outFame) + " 拓土功",
      outEarns() ? "已開始累積" : "未開始累積",
    ) +
    "<p>Lv.1,240 起，做以下活動就有拓土功。現時攻血加成 +" +
    Math.min(12, Math.floor(r.outFame / 500)) +
    "%。</p>" +
    [
      ["國戰 16 · 守國 12 · 幫會戰 18", "十國戰事", "warCouncil()"],
      ["押鏢 6 · 家族鏢 10", "鏢局", "convoyPanel()"],
      ["副本 8 · 行宮 12 · 守關 14", "副本", "worldPanel('dungeons')"],
      ["野外首領 1 · 巡獵異獸 3", "巡獵", "huntDesk()"],
      ["御劍 8 · 划艇 6 · 奪寶得勝 11", "御劍", "skyMap()"],
      ["開疆前哨同深入各 6 起，決戰 26 起", "開疆", "outCampPage()"],
    ]
      .map(([d, t, f]) => row(d, btn(t, f)))
      .join("");
  modal("outFame", "拓土功", s, btn("萬里開疆", "outCampPage()", true));
}
function outRank(i, tier) {
  if (!outlands[i] || p.r.outCamps[i] || !ranks[tier]) return;
  p.r.outTier = tier;
  save();
  outDetail(i);
}
function outAutoMode(i) {
  p.r.outAuto = !p.r.outAuto;
  save();
  outDetail(i);
}
function outRestart(i, accepted = false) {
  const r = p.r;
  if (!r.outCamps[i]) return;
  if (!accepted)
    return modal(
      "outCancel",
      "拆營重來",
      "<p>只會重置今次喺" +
        outlands[i].name +
        "嘅三段進度。之前嘅賞金、戰利品同軍鎮會保留。</p>",
      btn("繼續行軍", "outDetail(" + i + ")", true) +
        btn("拆營", "outRestart(" + i + ",true)"),
    );
  r.outCamps[i] = r.outMarks[i] = r.outSides[i] = r.outSigil[i] = 0;
  save();
  outDetail(i);
}
function outDetail(i) {
  const r = p.r,
    q = outlands[i];
  if (!q) return;
  const k = r.outCamps[i],
    tier = k ? r.outMarks[i] : r.outTier,
    ready = outOpen(i);
  const marks = r.outStars[i],
    troops = r.outTroops[i],
    cost = outGroundCost(i);
  const id = (q.task + (r.outAward[i] ? r.outAward[i] % 8 : 0)) % 8;
  let s =
    outFace(q) +
    (ready ? "" : "<p>升到 Lv." + num(q.lv) + " 就可以出發同試戰。" + "</p>") +
    '<div class="hWay">' +
    ranks
      .map((x, t) => btn(x, "outRank(" + i + "," + t + ")", tier === t, !!k))
      .join("") +
    "</div>" +
    row(
      "出發時　" +
        (r.outAuto ? "自動" : "手動") +
        (k ? "　已完成 " + k + "/3" : ""),
      btn("切換", "outAutoMode(" + i + ")") +
        (k ? btn("拆營重來", "outRestart(" + i + ")") : ""),
    );
  if (k === 1) {
    s +=
      "<h3>深入敵陣 · 揀路</h3>" +
      outWays
        .map(([t, d], j) => {
          const n = (q.task + [3, 5, 7][j] + r.outAward[i]) % 8;
          return row(
            "<b>" +
              t +
              " · " +
              outMissions[n][0] +
              "</b><br><small>" +
              d +
              "</small>",
            btn(
              "出發",
              "outStart(" + i + "," + tier + "," + (j + 1) + ")",
              j === 0,
            ),
          );
        })
        .join("");
  } else {
    s +=
      "<p><b>" +
      (k
        ? "深入 · " + outWays[r.outSides[i] - 1][0]
        : "前哨 · " + outMissions[id][0]) +
      "　</b>" +
      (k ? outWays[r.outSides[i] - 1][1] : outMissions[id][1]) +
      "</p>";
  }
  s +=
    "<p><b>" +
    q.move +
    "　</b>" +
    q.hint +
    "</p>" +
    (k && r.outSigil[i]
      ? "<p>合戰招式　" +
        outlands[r.outSigil[i] - 1].move +
        " · " +
        outlands[r.outSigil[i] - 1].hint +
        "</p>"
      : "") +
    "<p>普通同精銳可以自動處理機關。煉獄要自己避招同踩破甲印。按 Q 躍身、E 治療、R 震雷，手機可以直接撳畫面左邊嘅指令。</p>" +
    row(
      '<div class="goodRow">' +
        outIcon(i) +
        "<div><b>" +
        q.relic +
        "</b><br><small>" +
        outChapters[q.c][1] +
        " · " +
        slots[q.j] +
        "　決戰必掉</small></div></div>",
      btn("圖譜", "outArm(" + i + ")"),
    ) +
    row(
      "勝場 " +
        num(r.outAward[i]) +
        "　" +
        (r.outTimes[i] ? "最快 " + r.outTimes[i] + " 秒" : "未挑戰"),
      [1, 2, 4].map((a) => (marks & a ? "★" : "☆")).join(""),
    ) +
    "<p>決戰得勝、完全避開首領招式同破甲爆炸、限時 66 秒內擊殺，各得一星。每粒星另外獎勵三枚開疆印。星數可以分開攞。</p>";
  if (r.outAward[i])
    s +=
      row(
        "<b>軍鎮 " +
          troops +
          " / 7 級</b><br><small>每級提高本區攻血 4%。升到三級後，全境攻血 +0.8%。</small>",
        btn(
          troops === 7 ? "已滿" : cost[0] + " 印 · " + num(cost[1]),
          "outBuild(" + i + ")",
          false,
          troops === 7 || r.outStamp < cost[0] || p.cash < cost[1],
        ),
      ) +
      row(
        "持有 " + num(r.outStamp) + " 開疆印",
        r.outPeak[i] === 7
          ? "三階全勝"
          : ranks.filter((_, t) => r.outPeak[i] & (1 << t)).join("、") +
              " 已破",
      );
  modal(
    "outMap" + i,
    q.name,
    s,
    btn("地圖", "outCampPage(" + q.c + ")") +
      btn("試戰", "outStart(" + i + "," + tier + ",0,true)", false, !ready) +
      (ready
        ? k === 1
          ? ""
          : btn(k ? "決戰" : "進軍", "outStart(" + i + "," + tier + ")", true)
        : btn("開路", "outFamePage()")),
  );
}
function outGallery(page = Math.floor(outNext() / 6)) {
  const c = outChapters[page],
    r = p.r,
    ok = outComplete(page);
  if (!c) return;
  const cnt = p.gear.filter((a) => a.g === 18 + page).length,
    n = r.outSolo[page];
  let s =
    atlasTabs(
      outChapters.map((a) => a[1]),
      page,
      "outGallery",
    ) +
    row(
      "已收集 " +
        r.outArchive.filter(Boolean).length +
        " / 24　·　當前套裝 " +
        cnt +
        " / 6",
      "開疆印 " + num(r.outStamp),
    ) +
    '<div class="relicBook">' +
    outlands
      .slice(page * 6, page * 6 + 6)
      .map(
        (q) =>
          '<button class="' +
          (r.outArchive[q.i] ? "known" : "") +
          '" style="--light:' +
          c[5] +
          '" onclick="outArm(' +
          q.i +
          ')">' +
          outIcon(q.i) +
          "<b>" +
          q.relic +
          "</b><small>" +
          q.name +
          "</small><small>" +
          (p.gear[q.j].g === q.g
            ? "穿戴中"
            : r.outArchive[q.i]
              ? "已收錄"
              : "未入手") +
          "　+" +
          r.outForge[q.i] +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    row(
      "<b>" +
        c[3] +
        "</b>　" +
        (r.outLegacy === page + 1
          ? "傳承中"
          : cnt >= 4
            ? "已啟動"
            : "四件啟動") +
        "<br><small>" +
        c[4] +
        "</small>",
      btn(
        r.outLegacy === page + 1 ? "收起傳承" : "傳承",
        "outPass(" + page + ")",
        false,
        !ok,
      ),
    ) +
    row(
      "技能 " + n + "/20　每級傷害 +6.2%",
      btn(
        n >= 20 ? "已滿" : "修煉 " + (6 + n * 3) + " 印",
        "outChapterRaise(" + page + ")",
        false,
        !ok || r.outStamp < 6 + 3 * n || n >= 20,
      ),
    ) +
    "<p>兩件攻血 +6%，四件合共 +15% 並啟動戰技，六件合共 +28% 同強化招式。集齊六件之後，換裝亦可額外保留一種傳承。</p>";
  modal(
    "outGallery",
    "開疆圖譜",
    s,
    btn("武庫", "panel('bag')") +
      btn("百鍊坊", "orderPanel(" + (18 + page) + ")") +
      btn("萬里開疆", "outCampPage(" + page + ")", true),
  );
}
function outArm(i) {
  const q = outlands[i],
    r = p.r,
    n = r.outForge[i],
    k = n + 1;
  if (!q) return;
  const a = { g: q.g, i: q.j, l: p.lv };
  const s =
    outFace(q) +
    row(
      '<div class="goodRow">' +
        outIcon(i) +
        "<div>" +
        q.relic +
        "<br><small>當前級別基本屬性 " +
        num(val(a)) +
        "</small></div></div>",
      r.outArchive[i] ? "已收錄" : "未收錄",
    ) +
    row(
      "鍛印 +" + n + "/15　·　屬性 +" + (n * 3.1).toFixed(1) + "%",
      "鑄材 " + r.outParts[i],
    ) +
    row(
      "來自 " + q.boss + "　·　決戰必掉",
      btn("前往", "outDetail(" + i + ")"),
    ) +
    row(
      "鍛印會保留，換同款新裝仍然有效。",
      btn(
        n >= 15 ? "已滿" : "鍛印 " + k + " 鑄材 · " + num(k * 8000000),
        "outTune(" + i + ")",
        true,
        n >= 15 ||
          !r.outArchive[i] ||
          r.outParts[i] < k ||
          p.cash < k * 8000000,
      ),
    ) +
    row("重鑄可以自選詞綴。", btn("去百鍊坊", "orderView(" + (84 + i) + ")"));
  modal(
    "outArm" + i,
    q.relic,
    s,
    btn("圖譜", "outGallery(" + q.c + ")") + btn("武庫", "panel('bag')"),
  );
}
