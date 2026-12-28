"use strict";
function courtArt(i, j, cls = "icon") {
  return atlasSprite("heavenGear" + Math.floor(i / 2), (i % 2) * 3 + j, cls);
}
function courtBanner(q) {
  return (
    '<div class="dukePicture heavenCover" style="--tile:' +
    artURL(q.art) +
    ";--side:" +
    (q.i % 2 ? 100 : 0) +
    '%">' +
    atlasSprite(
      "heavenKing" + q.c,
      q.j,
      "dukeHero" + (q.c ? "" : q.j < 3 ? " firstCourt" : " secondCourt"),
    ) +
    "<div><small>第 " +
    (q.i + 1) +
    " 關　·　Lv." +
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
function courtNotice() {
  const m = $("summits");
  if (!m) return;
  const q = courtNext(),
    win = !!p.r.heavenWins[q.i],
    ok = courtOpen(q.i);
  m.classList.toggle("ready", !win && ok);
  const label = win ? "全通" : ok ? "可戰" : num(q.lv);
  if (m.lastElementChild.textContent !== label)
    m.lastElementChild.textContent = label;
  m.title = q.name + " · " + q.boss + " · " + q.set + "套裝";
}
function courtLink() {
  const r = p.r,
    q = courtNext();
  return row(
    "<b>十二天關　·　" +
      r.heavenWins.filter(Boolean).length +
      " / 12</b><br><small>" +
      (r.heavenWins[11]
        ? "已通關 · 收集三階戰績"
        : "Lv." + num(q.lv) + "　" + q.name + " · " + q.set + "套裝") +
      "</small>",
    btn("天關", "seasonPanel()", true),
  );
}
function seasonPanel(page = Math.floor(courtNext().i / 4)) {
  seasonPanel.page = page;
  const r = p.r,
    next = courtNext(),
    i = next.i,
    group = heavenCourts.slice(page * 4, page * 4 + 4),
    q = group.includes(next)
      ? next
      : group.find((x) => !r.heavenWins[x.i]) || group[3],
    open = courtOpen(q.i),
    cap = p.lv >= summitLevel;
  let s =
    '<div class="heavenMeter"><div>主將 Lv.' +
    num(p.lv) +
    ' <small>/ 2,400</small></div><div><i style="width:' +
    (p.lv * 100) / 2400 +
    '%"></i></div><div>已破 ' +
    r.heavenWins.filter(Boolean).length +
    " / 12</div></div>";
  s+=poolLine80();
  s += atlasTabs(["初入九州", "踏遍山海", "日月終章"], page, "seasonPanel");
  s +=
    '<div class="courtGrid">' +
    group
      .map((x) => {
        const id = x.i,
          done = r.heavenWins[id] > 0,
          on = courtOpen(id),
          n = stamps(r.heavenLoot[id]);
        return (
          '<button class="courtCell ' +
          (on ? "unsealed " : "") +
          (id === i ? "current" : "") +
          '" onclick="courtDetail(' +
          id +
          ')">' +
          courtBanner(x) +
          "<span>" +
          courtArt(id, 0) +
          " " +
          x.set +
          "套裝　" +
          n +
          "/3 <em>" +
          (done
            ? "已破關"
            : on
              ? "挑戰"
              : x.lv > p.lv
                ? "差 " + num(x.lv - p.lv) + " 級"
                : "先過前關") +
          "</em></span></button>"
        );
      })
      .join("") +
    "</div>";
  s += row(
    (cap
      ? "滿級歷練 " + num(r.meritRounds) + " 次"
      : "每 200 級一關，最後一關要打贏前十一關。") +
      "<br><small>" +
      (cap
        ? "每條經驗換 2 百鍊令，每十條加送萬用鋼同軍餉。"
        : "旅程賞 " +
          stamps(r.pathMarks[stampIndex()]) +
          "/4　完成唔同活動可以加速升級。") +
      "</small>",
    btn("旅程賞", "courtRoutes()"),
  );
  s += paceChoice();
  const future = roadSheet()
    .filter((x) => !x.open && x.lv > p.lv)
    .slice(0, 4);
  if (future.length)
    s +=
      "<h3>就快開放</h3>" +
      future
        .map((x) =>
          row(
            "Lv." + num(x.lv) + "　" + x.name + " · " + x.boss,
            btn(x.type, x.go),
          ),
        )
        .join("");
  if (r.heavenWins[11])
    s += row("終章以後 · 逐宮挑戰同無盡幻宮", btn("地宮", "labPanel()"));
  modal(
    "season",
    "十二天關",
    s,
    btn("山河圖", "roadmap()") +
      btn("套裝", "courtWear()") +
      btn(
        open ? "睇呢一關" : "去升級",
        open ? "courtDetail(" + q.i + ")" : "courtRoutes()",
        true,
      ),
  );
}
function courtRoutes() {
  const r = p.r,
    stage = stampIndex(),
    mask = r.pathMarks[stage],
    cnt = stamps(mask),
    id = r.heavenTrack - 1;
  const cap = p.lv >= summitLevel;
  let s =
    courtLink() +
    paceChoice() +
    (cap
      ? "<p>已經滿級。繼續打怪同完成任務，可以換百鍊令、萬用鋼同軍餉。</p>"
      : "<p>Lv." +
        num(Math.max(1, stage * 200)) +
        " 至 " +
        num(stage * 200 + 199) +
        "　·　已領 " +
        cnt +
        "/4<br>每段任揀四類，首次完成每類即加 " +
        (stage ? 6 : 3) +
        " 級。到下一段會自動更新，唔使等聽日。</p>");
  if (!cap) {
    const next = roadSheet().find((x) => !x.open && x.lv > p.lv);
    if (next)
      s += row(
        "<b>下一站　Lv." +
          num(next.lv) +
          " · " +
          next.name +
          "</b><br><small>" +
          next.boss +
          "　·　" +
          next.drop +
          "</small>",
        btn("山河圖", "roadmap(" + roadChapter(next.lv) + ")"),
      );
  }
  if (id >= 0)
    s += row(
      courtArt(id, 0) +
        " 追蹤中　" +
        heavenCourts[id].set +
        "　" +
        stamps(r.heavenLoot[id]) +
        "/3<br><small>換一類活動可以補一件配飾，同升級獎勵分開計。</small>",
      btn("睇套裝", "courtDetail(" + id + ")"),
    );
  s += stampKinds
    .map(([name, , go], j) =>
      row(
        name +
          "<br><small>" +
          (cap
            ? "滿級歷練"
            : mask & (1 << j)
              ? "已領賞"
              : cnt === 4
                ? "本段已集齊"
                : "完成加 " + (stage ? 6 : 3) + " 級") +
          (id >= 0 && !(r.heavenExtra[id] & (1 << j)) ? "　·　可得配飾" : "") +
          "</small>",
        btn("出發", go),
      ),
    )
    .join("");
  modal(
    "courtRoutes",
    "旅程賞",
    s,
    btn("十二天關", "seasonPanel()") +
      btn("領成長禮", "levelHall()") +
      btn("連續練功", "trainingPanel()", true),
  );
}
function courtDetail(i, t = 0) {
  const q = heavenCourts[i],
    r = p.r;
  if (!q) return;
  const on = courtOpen(i),
    n = stamps(r.heavenLoot[i]),
    active = r.heavenActive === i + 1;
  if (courtDetail.last !== i) menu = "switch";
  courtDetail.last = i;
  const pieces =
    '<div class="courtPieces">' +
    courtPieces
      .map(
        (s, j) =>
          '<div class="' +
          (n > j ? "obtained" : "") +
          '">' +
          courtArt(i, j) +
          "<span>" +
          q.set +
          s +
          "<small>" +
          (n > j ? " 已得" : " 未得") +
          "</small></span></div>",
      )
      .join("") +
    "</div>";
  let body =
    courtBanner(q) +
    pieces +
    row(
      "<b>" + q.skill + "　·　三件絕學</b><br><small>" + q.benefit + "</small>",
      n && !active
        ? btn("換上", "courtSet(" + i + ")")
        : active
          ? "已穿戴"
          : n + "/3",
    );
  body +=
    "<p><b>" + q.move + "</b>　" + q.hint + " 輕功按 Q。探路會自動走位。</p>";
  body +=
    '<div class="hWay">' +
    horizonTier
      .map((label, j) =>
        btn(
          label + (r.heavenStars[i] & (1 << j) ? " ★" : ""),
          "courtDetail(" + i + "," + j + ")",
          j === t,
        ),
      )
      .join("") +
    "</div>";
  if (!on)
    body += row(
      "需要 Lv." + num(q.lv) + (i === 11 ? " 同前十一關首勝" : ""),
      p.lv < q.lv
        ? btn("升級", "courtRoutes()")
        : btn("前往", "courtDetail(" + courtNext().i + ")"),
    );
  if (n && n < 3)
    body += row(
      "再贏一次，或者完成一類旅程活動補一件。",
      btn(r.heavenTrack === i + 1 ? "拎配飾" : "追蹤", "courtTrack(" + i + ")"),
    );
  else
    body += n
      ? row(
          "穿戴後攻擊同氣血 +" +
            courtBonus(i) +
            "%　勝 " +
            r.heavenWins[i] +
            " 次",
          "最快 " + r.heavenTime[i] + " 秒",
        )
      : "<p>首勝必得冠、萬用鋼同元寶。再贏或參加唔同類別嘅旅程活動，可以補齊護腕同腰帶。唔佔主裝備位。</p>";
  modal(
    "courtDetail",
    q.name,
    body,
    btn("天關", "seasonPanel(" + Math.floor(i / 4) + ")") +
      btn("套裝", "courtWear(" + Math.floor(i / 6) + ")") +
      btn(
        on ? "挑戰" : "未開放",
        "beginVoyage(" + i + "," + t + ",false,null,true)",
        true,
        !on,
      ),
  );
}
function courtWear(page = 0) {
  const r = p.r,
    i = r.heavenActive - 1,
    n = r.heavenLoot.reduce((s, v) => s + stamps(v), 0);
  let body =
    row(
      i >= 0
        ? "穿戴中　" +
            heavenCourts[i].set +
            "　攻擊同氣血 +" +
            courtBonus(i) +
            "%"
        : "打贏第一關自動換上配飾",
      "已收集 " + n + "/36",
    ) +
    atlasTabs(["第一至六關", "第七至十二關"], page, "courtWear") +
    "<p>可以同時用一套配飾。每件 +4%，每過一種難度再 +2%。集齊三件出戰，附近有敵人時每十秒使出一招。</p>";
  for (const q of heavenCourts.slice(page * 6, page * 6 + 6)) {
    const id = q.i,
      n = stamps(r.heavenLoot[id]);
    body += row(
      courtArt(id, 0) +
        courtArt(id, 1) +
        courtArt(id, 2) +
        "　<b>" +
        q.set +
        " " +
        n +
        "/3</b>　" +
        q.skill +
        "<br><small>" +
        q.benefit +
        "</small>",
      btn(
        id === i ? "使用中" : n ? "換上" : "來源",
        n && id !== i ? "courtSet(" + id + ")" : "courtDetail(" + id + ")",
        id === i,
      ),
    );
  }
  modal(
    "courtWear",
    "天關套裝",
    body,
    btn("十二天關", "seasonPanel()") + btn("補配飾", "courtRoutes()", true),
  );
}
