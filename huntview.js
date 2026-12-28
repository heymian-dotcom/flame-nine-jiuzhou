"use strict";
function huntModeTitle(r = p.r) {
  return r.huntMode === 2
    ? "固定 · " + zones[r.huntHome][0]
    : canPatrol()
      ? "巡獵 · " + huntRegions[r.huntGroup]
      : huntModes[r.huntMode];
}
function huntModeHelp(r = p.r) {
  return canPatrol()
    ? "完成每區嘅追跡目標，打倒異獸就去下一站。每六站另送一份獎勵。"
    : r.huntMode === 2
      ? "只喺" + zones[r.huntHome][0] + "練功，升級都唔轉圖。"
      : "跟等級自動轉去最高獵場。" +
        (r.huntMode === 0 ? "開通天地歸墟後會改行巡獵路線。" : "");
}
function huntPic(i, cloak = false, cls = "farSprite") {
  return atlasSprite(
    (cloak ? "hunterCloak" : "wildHunter") + Math.floor(i / 6),
    i % 6,
    cls,
  );
}
function huntPortrait(i, sub, cloak = false) {
  const b = huntBeasts[i];
  return (
    '<div class="hunterScene" style="--land:' +
    artURL("hunterScene0") +
    '">' +
    huntPic(i, cloak, "hunterFigure") +
    "<div><small>" +
    sub +
    "</small><b>" +
    (cloak ? b.cloak : b.name) +
    "</b><small>" +
    (cloak ? b.name + " · " + b.power : b.move + " · " + b.cloak) +
    "</small></div></div>"
  );
}
function huntDesk() {
  const r = p.r,
    k = r.huntMode,
    enabled = p.lv >= 180,
    active = canPatrol(),
    u = huntQueue(),
    j = huntQuarry(),
    next = u[0],
    i = r.huntRuns;
  let body =
    '<div class="hWay">' +
    huntModes
      .map((x, y) =>
        btn(x, "setHuntMode(" + y + ")", k === y, y === 1 && !enabled),
      )
      .join("") +
    "</div>";
  if (k === 2)
    body += row(
      "指定刷裝　" + zones[r.huntHome][0],
      btn("揀獵場", "huntSites()"),
    );
  body +=
    "<p>" +
    huntModeHelp() +
    (W.training ? "　改動路線會結束今次練功。" : "") +
    "</p>";
  if (!enabled) body += row("Lv.180 開始巡獵", "等級 " + p.lv);
  if (enabled) {
    body +=
      '<div class="hWay">' +
      huntRegions
        .map((x, y) =>
          btn(
            x + " " + huntRange(y).length,
            "setHuntRegion(" + y + ")",
            r.huntGroup === y,
            !huntRange(y).length,
          ),
        )
        .join("") +
      "</div>";
  }
  body +=
    huntPortrait(
      j,
      "第 " +
        (Math.floor(i / 6) + 1) +
        " 巡 · 第 " +
        ((i % 6) + 1) +
        " 站" +
        (next ? "　" + zones[next][0] : ""),
    ) +
    row(
      "<b>" + huntBattleLabel() + "</b>",
      btn(r.huntMark ? "已鎖定" : "追蹤異獸", "huntFur(" + j + ")"),
    ) +
    '<div class="hWay">' +
    huntDifficulty
      .map((x, y) => btn(x, "setHuntRank(" + y + ")", y === r.huntTier))
      .join("") +
    "</div>" +
    "<p>" +
    [
      "自動閃避，追跡夠數就會引出異獸。",
      "異獸攻勢加快，帶返嚟嘅披風至少二品。自動閃避時間較短。",
      "至少三品，異獸出招快兩成。用方向鍵或者點地面自行走位。",
    ][r.huntTier] +
    "</p>";
  if (enabled)
    body +=
      '<h3>未來六站</h3><div class="hStops">' +
      u
        .map((z, n) => {
          const a = huntBeasts[huntQuarry(i + n)];
          return (
            '<button onclick="huntFur(' +
            a.i +
            ')">' +
            huntPic(a.i, false, "icon") +
            "<span><small>" +
            (n + 1) +
            "　" +
            zones[z][0] +
            "</small>" +
            a.name +
            "</span></button>"
          );
        })
        .join("") +
      "</div>";
  body +=
    "<p>獵場難度按地區固定，戰力高過建議兩倍可以碾壓。輪轉時優先去最少完成嘅地區。中途離開可以保留追跡數，下次返嚟異獸會滿血。每隻異獸必掉一件披風同一件當區裝備。</p>" +
    row(
      "已打倒 " +
        num(i) +
        " 隻　·　已走過 " +
        r.huntVisits.filter(Boolean).length +
        " 個獵場",
      num(r.huntStamps) + " 巡",
    ) +
    "<p>每六站另送 120 元寶、25 百鍊令、22 軍餉、25 靈絲。Lv.860 起另加 12 山海精氣。</p>";
  if (i)
    body +=
      "<h3>最近足跡</h3>" +
      r.huntTracks
        .map((z, t) =>
          z && r.huntNames[t]
            ? row(zones[z][0], huntBeasts[r.huntNames[t] - 1].name)
            : "",
        )
        .reverse()
        .join("");
  modal(
    "hunting",
    "巡獵路線",
    body,
    btn("異獸披風", "huntAlbum()") +
      btn("練功紀錄", "trainingPanel()") +
      (W.training
        ? btn("繼續", "closePanel()", true)
        : btn(active ? "出發巡獵" : "開始練功", "startTraining()", true)),
  );
}
function setHuntMode(k) {
  if (!huntModes[k] || (k === 1 && p.lv < 180)) return;
  if (k === 2) return huntSites();
  stopTraining(true);
  p.r.huntMode = k;
  save();
  huntDesk();
}
function huntSites(
  page = Math.floor(
    (p.r.huntMode === 2 ? p.r.huntHome - 1 : levelZone() - 1) / 12,
  ),
) {
  const r = p.r;
  const first = page * 12 + 1;
  const body =
    atlasTabs(
      ["初遊", "九州", "四域", "歸途", "山海", "天外"],
      page,
      "huntSites",
    ) +
    "<p>升級之後一樣留喺呢個獵場，方便追首領、刷指定裝備。揀好之後按「開始練功」。</p>" +
    zones
      .slice(first, first + 12)
      .map(([name, lv], i) => {
        const z = i + first,
          a = canReach(z),
          gear =
            z >= 45
              ? wilds[z - 45].relic
              : z >= 21
                ? horizons[z - 21].relic
                : z >= 15
                  ? "聖曜裝"
                  : z >= 13
                    ? "天命裝"
                    : "";
        return row(
          "<b>" +
            name +
            "</b>　<small>" +
            (a && z >= 13 ? "跟級" : "Lv." + lv) +
            "<br>" +
            worldBoss(z) +
            (gear ? " · " + gear : "") +
            "</small>",
          btn(
            a
              ? r.huntHome === z && r.huntMode === 2
                ? "已指定"
                : "指定"
              : "未開",
            "setHuntSite(" + z + ")",
            a && z === r.zone,
            !a,
          ),
        );
      })
      .join("");
  modal(
    "huntSites" + page,
    "指定獵場",
    body,
    btn("返回", "huntDesk()") +
      (r.zone && canReach(r.zone)
        ? btn("留喺" + zones[r.zone][0], "setHuntSite(" + r.zone + ")", true)
        : ""),
  );
}
function setHuntSite(z) {
  if (!canReach(z) || !z) return;
  stopTraining(true);
  p.r.huntHome = z;
  p.r.huntMode = 2;
  save();
  huntDesk();
}
function setHuntRegion(g, ok = false) {
  if (!huntRegions[g] || !huntRange(g).length) return;
  const r = p.r;
  if (r.huntNext && !patrolGroup(r.huntNext, g)) {
    if (!ok)
      return modal(
        "huntLeave",
        "改變路線",
        "<p>而家追緊" +
          zones[r.huntNext][0] +
          "嘅" +
          huntBeasts[huntQuarry()].name +
          "，換區會由頭追過。已完成嘅站數同披風會保留。</p>",
        btn("保留進度", "huntDesk()") +
          btn("換區", "setHuntRegion(" + g + ",true)", true),
      );
    r.huntNext = r.huntKills = r.huntGuard = r.huntElite = 0;
  }
  stopTraining(true);
  r.huntGroup = g;
  r.huntMode = 1;
  save();
  huntDesk();
}
function setHuntRank(i) {
  if (!huntDifficulty[i]) return;
  stopTraining(true);
  p.r.huntTier = i;
  save();
  huntDesk();
}
function huntAlbum() {
  const r = p.r,
    w = r.huntWear - 1;
  let s =
    (w >= 0
      ? huntPortrait(
          w,
          "穿戴中　" + furQuality[r.huntRare[w]] + "　+" + r.huntStars[w],
          true,
        )
      : "<p>由 Lv.180 開始，打倒每站嘅異獸就有一件披風。披風同時裝一件，提供額外攻血，同戰鬥技能。首件自動穿戴。</p>") +
    row(
      "收集 " +
        r.huntRare.filter(Boolean).length +
        "/12　靈絲 " +
        num(r.huntThread),
      btn(r.huntShow ? "隱藏披風" : "顯示披風", "showCloak()"),
    ) +
    (w >= 0
      ? row(
          "攻擊 +" +
            (100 * cloakBonus()).toFixed(1) +
            "%　氣血 +" +
            (100 * cloakBonus(true)).toFixed(1) +
            "%",
          btn("強化", "huntFur(" + w + ")", true),
        )
      : "") +
    '<div class="relicBook">' +
    huntBeasts
      .map(
        (b, i) =>
          '<button class="' +
          (r.huntRare[i] ? "known" : "") +
          '" style="--light:' +
          b.color +
          '" onclick="huntFur(' +
          i +
          ')">' +
          huntPic(i, true, "icon") +
          "<b>" +
          b.cloak +
          "</b><small>" +
          b.name +
          "</small><small>" +
          (w === i ? "穿戴 · " : r.huntMark === i + 1 ? "追蹤 · " : "") +
          furQuality[r.huntRare[i]] +
          (r.huntRare[i] ? " +" + r.huntStars[i] : "") +
          "</small></button>",
      )
      .join("") +
    "</div>" +
    "<p>重複會自動留低最高品，同一件披風嘅強化進度會繼承。追蹤指定異獸會暫停輪換，取消後自動恢復。</p>";
  modal(
    "huntAlbum",
    "異獸披風",
    s,
    btn("武庫", "panel('bag')") + btn("巡獵路線", "huntDesk()", true),
  );
}
function showCloak() {
  p.r.huntShow = !p.r.huntShow;
  save();
  huntAlbum();
}
function huntFur(i) {
  const r = p.r,
    b = huntBeasts[i],
    j = r.huntRare[i],
    star = r.huntStars[i],
    n = 5 + 3 * star,
    w = r.huntWear === i + 1,
    f = r.huntMark === i + 1;
  if (!b) return;
  const sample = {
    huntWear: i + 1,
    huntRare: r.huntRare,
    huntStars: r.huntStars,
  };
  const body =
    huntPortrait(i, "巡獵異獸 · 擊退 " + num(r.huntBook[i]) + " 次") +
    "<p><b>" +
    b.move +
    "　</b>" +
    b.hint +
    "</p>" +
    row(
      '<div class="goodRow">' +
        huntPic(i, true, "icon") +
        "<div><b>" +
        b.cloak +
        "</b>　" +
        furQuality[j] +
        "<br><small>" +
        (j
          ? "攻 +" +
            (cloakBonus(false, sample) * 100).toFixed(1) +
            "%　血 +" +
            (cloakBonus(true, sample) * 100).toFixed(1) +
            "%"
          : "打倒 " + b.name + " 必得") +
        "</small></div></div>",
      btn(w ? "除低" : "穿戴", "wearCloak(" + i + ")", !w, !j),
    ) +
    "<p><b>" +
    b.power +
    "　</b>" +
    b.text +
    " 跟神兵同時發動，約十秒一次。</p>" +
    row(
      "強化 +" + star + " / 20　·　靈絲 " + num(r.huntThread),
      btn(
        star === 20 ? "已滿" : "用 " + n + " 靈絲",
        "raiseCloak(" + i + ")",
        false,
        !j || n > r.huntThread || star === 20,
      ),
    ) +
    row(
      "品階 " + j + " / 6　·　追到第五次起，品質再升一品",
      btn(
        j === 6 ? "天工" : "升品 " + j * 45,
        "raiseCloak(" + i + ",true)",
        false,
        !j || j === 6 || r.huntThread < j * 45,
      ),
    );
  modal(
    "huntFur" + i,
    b.cloak,
    body,
    btn("圖譜", "huntAlbum()") +
      btn("巡獵路線", "huntDesk()") +
      btn(
        f ? "取消追蹤" : "指定追蹤",
        "markHunt(" + i + ")",
        true,
        p.lv < 180 && !f,
      ),
  );
}
function markHunt(i) {
  if (!huntBeasts[i] || p.lv < 180) return;
  stopTraining(true);
  p.r.huntMark = p.r.huntMark === i + 1 ? 0 : i + 1;
  p.r.huntMode = 1;
  save();
  huntDesk();
}
function wearCloak(i) {
  if (!p.r.huntRare[i]) return;
  p.r.huntWear = p.r.huntWear === i + 1 ? 0 : i + 1;
  save();
  huntFur(i);
}
function raiseCloak(i, promo = false) {
  const r = p.r,
    k = promo ? "huntRare" : "huntStars",
    n = r[k][i],
    cost = promo ? n * 45 : 5 + 3 * n;
  if (!r.huntRare[i] || n >= (promo ? 6 : 20) || r.huntThread < cost) return;
  r[k][i]++;
  r.huntThread -= cost;
  save();
  huntFur(i);
}
