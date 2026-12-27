"use strict";
function roadDefaults() {
  return {
    weekNumber: 0,
    weekGoal: Array(18).fill(0),
    weekClaim: 0,
    weekClears: 0,
    weekMinutes: 0,
    roadStyle: 0,
    quickList: Array(6).fill(0),
  };
}
const weekActs = [
  ["war", 6],
  ["cart", 7],
  ["defence", 2],
  ["familyCart", 3],
  ["guildwar", 2],
  ["spy", 7],
  ["brick", 6],
  ["battle", 1200],
  ["boss", 28],
  ["dungeon", 12],
  ["palace", 3],
  ["voyage", 6],
  ["march", 12],
  ["sanctum", 5],
  ["rivalWin", 6],
  ["tame", 3],
  ["exam", 3],
  ["boat", 4],
];
const weekGifts = [
  [3, "斥候禮", "兵書 8、元寶 180、軍餉 10", "fieldNotes", 8, 180, 10],
  [6, "都尉禮", "虎符 15、元寶 360、軍餉 15", "tigers", 15, 360, 15],
  [9, "將軍禮", "護符砂 48、元寶 540、軍餉 24", "charmDust", 48, 540, 24],
  [12, "元帥禮", "靈砂 30、元寶 800、軍餉 40", "coreDust", 30, 800, 40],
];
function weekReset() {
  const r = p.r,
    m = leagueDate().monday;
  if (r.weekNumber === m) return;
  r.weekNumber = m;
  r.weekGoal = weekActs.map(([k]) =>
    Math.max(0, (r.counts[k] || 0) - (r.today[k] || 0)),
  );
  r.weekMinutes = Math.floor(r.minutes - r.dailyMinutes);
  r.weekClaim = 0;
}
function weeklyNow() {
  const r = p.r;
  let goals = weekActs.map(([k, n], i) => {
    let t = Math.max(0, (r.counts[k] || 0) - r.weekGoal[i]);
    return { k, n, t, done: t >= n };
  });
  return { goals, count: goals.filter((q) => q.done).length };
}
function takeWeek(n) {
  today();
  weekReset();
  let r = p.r,
    g = weekGifts[n];
  if (!g || r.weekClaim & (1 << n) || weeklyNow().count < g[0]) return;
  r.weekClaim |= 1 << n;
  r.weekClears++;
  r[g[3]] += g[4];
  p.gold += g[5];
  r.warCash += g[6];
  save();
  weekPanel();
  toast("已領 " + g[1] + "　" + g[2]);
}
function weekPanel() {
  today();
  weekReset();
  const r = p.r,
    w = weeklyNow();
  let head =
    '<div class="bannerField" style="--bg:' +
    artURL("bulwark0") +
    '"><b>本週完成 ' +
    w.count +
    " / " +
    w.goals.length +
    "</b><span>第 " +
    (leagueDate().day + 1) +
    " 日 · 星期一零時更新　累計領獎 " +
    r.weekClears +
    " 次</span></div>" +
    "<p>每星期自由揀十二項就可以攞齊獎勵。今週進度會跟角色一齊儲低，唔使逐項接令。</p>" +
    weekGifts
      .map(([need, name, hint], i) => {
        const claimed = !!(r.weekClaim & (1 << i)),
          ok = w.count >= need;
        return row(
          "<b>" + need + " 項　" + name + "</b><br><small>" + hint + "</small>",
          btn(
            claimed ? "已領" : ok ? "領賞" : "差 " + (need - w.count) + " 項",
            "takeWeek(" + i + ")",
            ok && !claimed,
            claimed || !ok,
          ),
        );
      })
      .join("");
  let body =
    "<h3>本週目標</h3>" +
    w.goals
      .map(({ k, n, t, done }) => {
        const route = pathAction(k);
        return row(
          "<b>" +
            (done ? "✓ " : "") +
            objectives[k] +
            "</b><br><small>" +
            num(Math.min(n, t)) +
            " / " +
            num(n) +
            '</small><div class="weekBar"><i style="width:' +
            Math.min(100, (t / n) * 100) +
            '%"></i></div>',
          btn("前往", route),
        );
      })
      .join("");
  modal(
    "weekly",
    "烽火週令",
    head + body,
    btn("每日", "worldPanel('day')") + btn("遊玩路線", "itinerary()", true),
  );
}
function pathAction(k) {
  const options = {
    watch: "watchPanel()",
    sky: "skyMap()",
    shoalWin: "shoalPanel()",
    farmOrder: "manorPanel()",
    assassin: "worldPanel('villagers')",
    escort: "worldPanel('villagers')",
    survey: "worldPanel('villagers')",
    shoal: "shoalPanel()",
    clanLord: "kinPanel()",
    farm: "manorPanel()",
    hatch: "nestPanel()",
    charted: "riftPanel()",
    maze: "mazePanel()",
    capital: "capitalPanel()",
    general: "generalDetail(activeCity())",
    patrol: "patrolPanel()",
    war: "warCouncil()",
    cart: "camp(1);convoyPanel()",
    defence: "warCouncil()",
    familyCart: "clanPanel()",
    guildwar: "clanPanel()",
    battle: "warCouncil()",
    boss: "worldPanel('boss')",
    dungeon: "worldPanel('dungeons')",
    palace: "palacePanel()",
    voyage: "atlasPanel()",
    march: "marchPanel()",
    sanctum: "sanctumPanel()",
    rivalWin: "duelPanel()",
    tame: "pasturePanel()",
    exam: "examDesk()",
    boat: "boatPanel()",
    abyss: "abyssPanel()",
    spy: "enterEvent('spy')",
    brick: "enterEvent('brick')",
    trade: "market()",
    cup: "familyPanel()",
    siege: "siegePanel()",
    omen: "openOmen()",
    guild: "worldPanel('guild')",
  };
  return options[k] || "seek('" + k + "')";
}
function roadSheet() {
  const r = p.r;
  let all = zones.slice(1, 21).map(([name, lv, art, , index, hint], k) => {
    const z = k + 1;
    return {
      name,
      lv,
      art,
      boss: worldBoss(z),
      drop: z >= 15 ? "聖曜" + slots[z - 15] : "橙裝或以上",
      type: "獵場",
      hint,
      open: p.lv >= lv,
      icon: z >= 15 ? icon(z - 15) : icon(0),
      go: p.lv >= lv ? "seek('boss'," + z + ")" : "worldPanel('travel')",
      status: p.lv >= lv ? "追蹤" : "地圖",
    };
  });
  all.push(
    ...horizons.map((h) => ({
      ...h,
      drop: h.relic,
      type: "四域",
      icon: gearIcon({ g: h.c + 7, i: h.j }),
      go: "atlasDetail(" + h.i + ")",
      open: p.lv >= h.lv,
      status:
        r.farWins[h.i] + r.farHard[h.i] + r.farPeak[h.i]
          ? "已討伐"
          : p.lv >= h.lv
            ? "討伐"
            : "預覽",
    })),
  );
  all.push(
    ...palaces.map((h) => ({
      ...h,
      drop: h.treasure,
      type: "行宮",
      icon: hallSprite(h.i, "charm", "icon"),
      go: "palaceDetail(" + h.i + ")",
      open: p.lv >= h.lv,
      status: r.palaceSeed[h.i]
        ? "第 " + (r.palacePart[h.i] + 1) + " 室"
        : r.palaceGrade[h.i]
          ? "已入手"
          : p.lv >= h.lv
            ? "入宮"
            : "預覽",
    })),
  );
  all.push(
    ...starCharts.map((h) => ({
      ...h,
      drop: h.relic,
      type: "星海",
      icon: gearIcon({ g: 11, i: h.j }),
      go: "seaRoad(" + h.j + ")",
      open: chartOpen(h.j),
      status: r.seaClear[h.j] ? "已破" : chartOpen(h.j) ? "海圖" : "預覽",
    })),
  );
  all.push(
    ...cityBook.map((h) => ({
      ...h,
      drop: h.relic,
      type: "王都",
      icon: citySprite(h.i, "relicCity", "icon"),
      go: "cityDetails(" + h.i + ")",
      open: p.lv >= h.lv,
      status: cityBossCount(h.i) ? "已破" : p.lv >= h.lv ? "決戰" : "入城",
    })),
  );
  all.push(
    ...wilds.map((h) => ({
      ...h,
      drop: h.relic,
      type: "山海",
      icon: riftIcon(h.i),
      go: "riftInfo(" + h.i + ")",
      open: wildOpen(h.i),
      status: r.riftPass[h.i]
        ? "開路"
        : riftReady(h.i)
          ? "交令"
          : wildOpen(h.i)
            ? "入山"
            : "預覽",
    })),
  );
  all.push(
    ...airRoads.map((h) => ({
      ...h,
      lv: 1,
      drop: h.i ? h.ride : "起始飛劍",
      type: "雲關",
      icon: atlasSprite("flyer0", h.i, "icon"),
      go: "skyMap(" + h.i + ",0)",
      open: !!skyOpen(h.i, 0),
      status: r.airWins[h.i] ? "已過" : skyOpen(h.i, 0) ? "起飛" : "試飛",
    })),
  );
  all.push(
    ...watchStages.map((h) => ({
      ...h,
      drop: "精鐵、虎符",
      type: "守關",
      icon: atlasSprite("fortTower0", h.i % 6, "icon"),
      go: "watchPanel(" + h.i + ",0)",
      open: watchOpen(h.i),
      status: r.watchWins[h.i] ? "已守" : watchOpen(h.i) ? "佈防" : "預覽",
    })),
  );
  all.push(
    ...marchBookData.map((h) => ({
      ...h,
      lv: 1,
      type: "戰圖",
      icon: frontBadge(h.i),
      go: "fieldTrophy(" + h.i + ")",
      open: true,
      status: r.fieldDrop[h.i] ? "兵符" : "名將",
    })),
  );
  all.push(
    ...outlands.map((h) => ({
      ...h,
      drop: h.relic,
      type: "開疆",
      icon: outIcon(h.i),
      go: "outDetail(" + h.i + ")",
      open: outOpen(h.i),
      status: r.outCamps[h.i]
        ? "續戰"
        : r.outAward[h.i]
          ? "已破"
          : outOpen(h.i)
            ? "進軍"
            : "預覽",
    })),
  );
  all.push(
    ...underworld.map((q) => ({
      ...q,
      drop: q.relic,
      type: "地宮",
      icon: labArt(q.i),
      go: "labDetail(" + q.i + ")",
      open: labOpen(q.i),
      status:
        r.labSeed && r.labIndex === q.i
          ? "續戰"
          : r.labWins[q.i]
            ? "已破"
            : labOpen(q.i)
              ? "入宮"
              : "預覽",
    })),
  );
  all.push(
    ...heavenCourts.map((q) => ({
      ...q,
      drop: q.set + "套裝",
      type: "天關",
      icon: courtArt(q.i, 0),
      go: "courtDetail(" + q.i + ")",
      open: courtOpen(q.i),
      status: p.r.heavenWins[q.i] ? "已破關" : "天關",
    })),
  );
  return all.sort((a, b) => a.lv - b.lv);
}
function seaRoad(j) {
  const r = p.r;
  if (r.abyssRoute || r.abyssGate || r.abyssPick) {
    if (j === r.seaChart) return abyssPanel();
    const h = starCharts[j];
    return modal(
      "seaRec",
      h.name,
      bossPortrait(h) +
        "<p>" +
        h.hint +
        "<br>你仲有一程未完成。完成或放棄之後，可以改揀其他海圖。</p>",
      btn("返回海圖", "abyssPanel()", true) +
        btn("試航", "practiceSea(" + j + ")", false, !chartOpen(j)),
    );
  }
  starSelect(j);
}
function roadChapter(lv) {
  return Math.max(
    0,
    [1, 220, 360, 580, 820, 1040, 1240, 1500, 1740, 2060].findLastIndex(
      (n) => lv >= n,
    ),
  );
}
function roadRibbon() {
  const table = roadSheet(),
    next = table.find((a) => !a.open && a.lv > p.lv),
    available = table.filter((a) => a.open).length;
  if (!next)
    return row(
      "<b>山河圖　·　已開放 " +
        available +
        " 處</b><br><small>天下巡戰每程十二站，守將會互相傳招。</small>",
      btn("山河圖", "roadmap()", true),
    );
  return row(
    "<b>下一站　·　" +
      next.name +
      "　Lv." +
      num(next.lv) +
      "</b><br><small>" +
      next.boss +
      "　·　" +
      next.drop +
      "　／　差 " +
      num(next.lv - p.lv) +
      " 級</small>",
    btn("山河圖", "roadmap(" + roadChapter(next.lv) + ")", true),
  );
}
function roadmap(chapter = roadChapter(p.lv)) {
  const all = roadSheet(),
    shown = all.filter((q) => roadChapter(q.lv) === chapter),
    n = all.filter((a) => a.open).length;
  const labels = [
    "入江湖",
    "220",
    "360",
    "580",
    "820",
    "1,040",
    "1,240",
    "1,500",
    "1,740",
    "2,060",
  ];
  if (roadmap.tab !== chapter) menu = "switch";
  roadmap.tab = chapter;
  const t =
    shown.find((a) => !a.open && a.type !== "雲關") ||
    shown.find((a) => !a.open) ||
    shown[shown.length - 1];
  const heroStyle = t.type === "山海" ? wildScene(t) : atlasScene(t);
  let body =
    '<div class="roadView" style="' +
    heroStyle +
    ";--size:" +
    (t.type === "獵場" ? "cover" : "100% 200%") +
    '"><small>Lv.' +
    num(p.lv) +
    "　·　已開放 " +
    n +
    " / " +
    all.length +
    " 處</small><b>" +
    t.name +
    "</b><span>Lv." +
    num(t.lv) +
    "　" +
    t.boss +
    "　·　" +
    t.drop +
    "</span></div>" +
    atlasTabs(labels, chapter, "roadmap") +
    "<p>" +
    (chapter === 0 ? "雲關由第一條航道出發，逐關開放。" : "") +
    "每 200 級一座天關。山海行由 860 級起，萬里開疆由 1,240 級起。1,740 級起逐宮挑戰，過上一宮再到級就可以打下一宮。王都守將到級先可以挑戰，入城行動隨時玩得。" +
    "</p>";
  body += shown
    .map((h) => {
      const badge =
        '<div class="roadBadge"><i>' +
        h.type +
        "</i><strong>Lv." +
        num(h.lv) +
        "</strong></div>";
      return (
        '<div class="roadRow ' +
        (h === t ? "lit" : "") +
        '">' +
        badge +
        "<div><b>" +
        h.name +
        "</b><small>" +
        h.boss +
        '</small></div><div class="roadLoot">' +
        h.icon +
        "<span>" +
        h.drop +
        "</span></div>" +
        btn(h.status, h.go, h.open && t === h) +
        "</div>"
      );
    })
    .join("");
  body +=
    "<p>每個獵場可以反覆打。行宮打完頭四室再戰宮主，星海一張圖有六站。選擇三合護符、神兵套裝同流派可以改變戰鬥方式。</p>";
  modal(
    "roadmap",
    "山河圖",
    body,
    btn("十二天關", "seasonPanel()") +
      btn("去練功", "trainingPanel()") +
      (chapter >= 5
        ? btn("山海行", "riftPanel()", true)
        : chapter >= 4
          ? btn("王都", "capitalPanel()", true)
          : btn("開四域", "atlasPanel()", true)),
  );
}
const focusNames = ["國戰", "打寶", "江湖"];
function roadSegments(focus = p.r.roadStyle) {
  const r = p.r;
  const tracks = [
    [
      "整備出征",
      "由鏢車賺軍餉，或者準備軍糧。",
      ["押鏢", "camp(1);convoyPanel()"],
      ["跑商", "market()"],
      ["練兵", "clanPanel()"],
    ],
    [
      "深入敵境",
      "睇吓敵國有咩動靜，先探路、搶磚再出兵。",
      ["刺探", "enterEvent('spy')"],
      ["搬磚", "enterEvent('brick')"],
      ["劫鏢", "beginFront('raid')"],
    ],
    [
      "沙場爭霸",
      "揀戰況最有利嘅一國出兵，下一場試試守城。",
      ["天下圖", "nationPanel()"],
      ["十國戰事", "warCouncil()"],
      ["王城會戰", "siegePanel()"],
    ],
    [
      "浴血奪城",
      "同家族出發，奪璽攞戰綢、搶城印收稅。",
      ["奪城", "clanPanel()"],
      ["聯賽", "familyPanel()"],
      ["皇城", "thronePanel()"],
    ],
    [
      "野外升級",
      "連續練功會按路線轉區，180 級開始可以輪轉巡獵。",
      ["練功", "trainingPanel()"],
      ["懸賞", "worldPanel('bounty')"],
      ["搵首領", "worldPanel('boss')"],
    ],
    [
      "地宮尋寶",
      "副本揀啱部位，可以一場接一場刷。",
      ["副本", "worldPanel('dungeons')"],
      ["連刷", "seriesPanel('dungeon',0)"],
      ["封魔", "sanctumPanel()"],
    ],
    [
      "破關試煉",
      p.lv >= 45
        ? "兩條路揀一條，沿途儲祝福，到尾關用嚟破招。"
        : "由七曜幻境打起，45 級之後可以挑戰第一座行宮。",
      ["七曜", "openOmen()"],
      ["遠征", "marchPanel()"],
      ["行宮", "palacePanel()"],
    ],
    [
      "收集神兵",
      p.lv >= 360
        ? "揀仲未收錄嘅部位，挑戰域主，攞完返神兵譜升級。"
        : "練習高階首領嘅機關，或者去通天塔衝破紀錄。",
      ["四域", "atlasPanel()"],
      ["通天塔", "enterEvent('tower')"],
      ["星海", "abyssPanel()"],
    ],
    [
      "桃溪見聞",
      "睇今日推介，收屋企人寄返嚟嘅材料，答文試。",
      ["主線", "worldPanel('story')"],
      ["書院", "examDesk()"],
      ["別院", "estatePanel()"],
    ],
    [
      "走訪江湖",
      "揀戰寵、約夥伴出發，幫桃溪村嘅人完成心願。",
      ["馴獸", "pasturePanel()"],
      ["家書", "paperPanel()"],
      ["夥伴", "companyPanel()"],
    ],
    [
      "切磋競技",
      "試下用自己套裝打宿敵，再同隊友搶玉璽。",
      ["恩怨", "duelPanel()"],
      ["龍舟", "boatPanel()"],
      ["奪璽", "familyPanel()"],
    ],
    [
      "分配戰利品",
      "睇週令仲欠邊幾項，鑲寶石、升裝備，為下一場做準備。",
      ["鍛造", "panel('forge')"],
      ["週令", "weekPanel()"],
      ["商城", "mall()"],
    ],
    [
      "上天下海",
      "御劍過雲關、喺逐鹿洲搶寶，或者賽一趟龍舟。",
      ["空戰", "skyMap()"],
      ["逐鹿洲", "shoalPanel()"],
      ["競渡", "boatPanel()"],
    ],
  ];
  const order = [
    [0, 1, 2, 3, 6, 11],
    [4, 5, 6, 7, 2, 11],
    [8, 9, 10, 0, 7, 11],
  ][focus];
  const pool = [
    [4, 10, 7, 5, 12],
    [9, 10, 3, 1, 12],
    [4, 6, 3, 5, 12],
  ][focus];
  order[4] = pool[(r.day + focus) % pool.length];
  tracks[2] = [
    "十國攻防",
    r.eastSeed
      ? "睇住補給線，喺軍師推薦嘅前線出兵。"
      : "即時開一場國戰，或者揀戰圖打一場可以分日完成嘅戰役。",
    ["國戰", "warCouncil()"],
    ["十國戰圖", "warAtlas()"],
    ["兵符", "fieldHall()"],
  ];
  if (p.lv >= 180)
    tracks[4] = [
      "輪轉巡獵",
      "揀一條路線，追異獸、刷首領同披風。指定獵場可以停喺同一區。",
      ["巡獵", "huntDesk()"],
      ["披風", "huntAlbum()"],
      ["練功", "trainingPanel()"],
    ];
  if (p.lv >= 860)
    tracks[7] = [
      "山海同星海",
      "山海一路同獵場首領交手，星海就揀海圖打六站遠航。",
      ["山海", "riftPanel()"],
      ["星海", "abyssPanel()"],
      ["珍器", "riftTreasury()"],
    ];
  if (outEarns()) {
    tracks.push([
      "萬里開疆",
      "打前哨，再揀毀糧、救兵或者拓碑做決戰準備。",
      ["開疆", "outCampPage()"],
      ["開路", "outFamePage()"],
      ["圖譜", "outGallery()"],
    ]);
    if (focus === 1) order[2] = 13;
    else if ((r.day + focus) % 2 === 0) order[4] = 13;
  }
  return order.map((i) => tracks[i]);
}
function itinerary(focus = p.r.roadStyle) {
  if (!focusNames[focus]) return;
  today();
  let r = p.r;
  if (r.roadStyle !== focus) {
    r.roadStyle = focus;
    save();
    menu = "tab";
  }
  const time = Math.floor(r.dailyMinutes),
    blocks = [0, 20, 50, 90, 120, 150, 180],
    done = time >= 180;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL(["bulwark0", "palace2", "village"][focus]) +
    '"><b>' +
    focusNames[focus] +
    "　·　今日 " +
    time +
    " 分鐘</b><span>" +
    (done
      ? "今日時間寶箱已經全部開放，隨時繼續。"
      : "兩個鐘玩頭四節，想玩多陣就繼續。") +
    "</span></div>" +
    atlasTabs(focusNames, focus, "itinerary") +
    "<p>呢份係建議行程。想玩邊項就直接撳，冇時間限制。揀選單同睇結算時唔計時，活動中先計。</p>";
  const parts = roadSegments(focus);
  let now = blocks.findLastIndex((x) => x <= time);
  body +=
    '<div class="timejump">' +
    parts
      .map(
        ([name], i) =>
          '<button class="' +
          (i === now ? "current" : i < now ? "past" : "") +
          '" onclick="scrollRoad(' +
          i +
          ')">' +
          blocks[i] +
          "分</button>",
      )
      .join("") +
    "</div>";
  body += parts
    .map(
      ([name, info, ...actions], i) =>
        '<section class="pathBlock ' +
        (i === now ? "now" : "") +
        '" id="segment' +
        i +
        '"><b>' +
        name +
        "</b><small>" +
        blocks[i] +
        " 至 " +
        blocks[i + 1] +
        " 分鐘" +
        (i === now ? " · 而家" : "") +
        "</small><p>" +
        info +
        '</p><div class="smallLine">' +
        actions.map(([s, fn], j) => btn(s, fn, j === 0 && i === now)).join("") +
        "</div></section>",
    )
    .join("");
  modal(
    "itinerary",
    "遊玩路線",
    body,
    btn("山河圖", "roadmap()") +
      btn("烽火週令", "weekPanel()") +
      btn("每日領賞", "worldPanel('day')", true),
  );
}
function scrollRoad(i) {
  const q = $("segment" + i);
  if (q) {
    const el = q.closest(".scroll");
    el.scrollTop +=
      q.getBoundingClientRect().top - el.getBoundingClientRect().top;
  }
}
function voyageHeld() {
  const r = p.r;
  return r.abyssRoute || r.abyssGate || r.abyssPick;
}
function examHeld() {
  const r = p.r;
  return r.examSeed && r.examStep < 15;
}
function otherProgress() {
  const r = p.r;
  let s = "";
  if (tradeDue()) s += exchangeLink();
  if (r.labSeed) s += labLink();
  if (r.eastSeed && !r.eastCleared)
    s += row(
      "十國戰圖　·　第 " +
        (r.eastYear + 1) +
        " 仗　·　" +
        linkedGates().length +
        " 城相連",
      btn("繼續戰役", "warAtlas()", true),
    );
  if (r.huntNext)
    s += row(
      "巡獵　·　" + zones[r.huntNext][0] + "　·　" + huntBattleLabel(),
      btn("巡獵路線", "huntDesk()", true),
    );
  for (let [i, step] of r.outCamps.entries())
    if (step)
      s += row(
        "開疆　·　" +
          outlands[i].name +
          "　·　" +
          (step === 1 ? "深入" : "決戰"),
        btn("繼續行軍", "outDetail(" + i + ")", true),
      );
  if (r.sagaTrail[r.sagaIndex] && !r.sagaPinned) s += nightLink();
  if (mailBalance()) s += mailSide();
  if (r.drillType)
    s += row(drillTitle(), btn("替身修行", "drillDesk()", !drillClock()));
  if (r.oathQuest)
    s += row(
      "同袍任務 · " + oathAssignments[r.oathQuest - 1][0],
      btn("結拜", "oathTasks()"),
    );
  if (r.routeSeed)
    s += row(
      "霧門迷陣 · " +
        wilds[r.routeWild].name +
        "　第 " +
        (r.routeMoves + 1) +
        " 步",
      btn("繼續破陣", "mazePanel()", true),
    );
  if (r.capitalStart)
    s += row(
      "天下巡戰 · 第 " +
        (r.cityLoop + 1) +
        " 程　第 " +
        (r.capitalPath + 1) +
        " 站",
      btn("繼續巡戰", "patrolPanel()", true),
    );
  if (voyageHeld())
    s += row(
      "星海 · " +
        starCharts[r.seaChart].name +
        "　第 " +
        (r.abyssGate + 1) +
        " 站" +
        (r.abyssPick ? "　待揀祝福" : ""),
      btn("繼續航程", "abyssPanel()", true),
    );
  if (r.mandateActive && horizons[r.mandate])
    s += row(
      "四域軍書　·　" + horizons[r.mandate].name,
      btn("軍書", "mandatePanel()"),
    );
  for (const [i, seed] of r.palaceSeed.entries())
    if (seed)
      s += row(
        palaces[i].name + "　·　第 " + (r.palacePart[i] + 1) + " 室",
        btn("繼續行宮", "palaceDetail(" + i + ")"),
      );
  if (examHeld())
    s += row(
      "科舉文試　·　第 " + (r.examStep + 1) + " 題",
      btn("接住答", "examDesk()"),
    );
  return s;
}
function planStrip() {
  let r = p.r;
  weekReset();
  let count = weeklyNow().count,
    can = weekGifts.some((g, i) => g[0] <= count && !(r.weekClaim & (1 << i)));
  return (
    '<div class="quickRoutes">' +
    btn("遊玩路線", "itinerary()") +
    btn("山河圖", "roadmap()") +
    btn(
      can ? "週令領獎" : "週令 " + count + "/" + weekActs.length,
      "weekPanel()",
      can,
    ) +
    "</div>"
  );
}
function currentNotices() {
  const r = p.r,
    t = activePalace(),
    h = horizons[farIndex()];
  let s = roadRibbon();
  if (outEarns()) s += outLink();
  if (!r.labSeed && labOpen(0)) s += labLink();
  if (p.lv >= 180) s += huntLink();
  if (p.lv >= 860) s += wildLink();
  if (p.lv >= 840 && (!cityBossCount(activeCity()) || !r.today.general))
    s += cityLink();
  if (r.invasion)
    s += row(
      "<b>" +
        country(r.invasion - 1) +
        "對我國宣戰</b><br><small>守衛王都，擊退五波攻城兵。</small>",
      btn("應戰", "warCouncil()", true),
    );
  if (p.lv >= 360 && h && !r.farWins[h.i] && !r.farHard[h.i] && !r.farPeak[h.i])
    s += row(
      "<b>域主首勝　·　" +
        h.name +
        "</b><br><small>首勝必得" +
        h.relic +
        "。</small>",
      btn("討伐", "atlasDetail(" + h.i + ")", true),
    );
  if (p.lv >= 45 && t < 0 && !r.today.palace) s += palaceLink();
  if (!r.today.exam && !examHeld())
    s += row("科舉文試　·　今日未交卷", btn("答題", "examDesk()"));
  if (!r.dailyBuys[24])
    s += row("商城　·　免費每日行囊", btn("去領取", "mall(4)"));
  if (!r.today.boat)
    s += row("龍舟競渡　·　同五隊對手鬥快", btn("睇賽道", "boatPanel()"));
  return s;
}

function huntLink() {
  const r = p.r,
    b = huntBeasts[huntQuarry()];
  return row(
    "<b>輪轉巡獵</b>　·　" +
      (p.lv < 180 ? "Lv.180" : "第 " + ((r.huntRuns % 6) + 1) + " 站") +
      "<br><small>" +
      b.name +
      " · 必掉 " +
      b.cloak +
      "　收集 " +
      r.huntRare.filter(Boolean).length +
      "/12</small>",
    btn("路線", "huntDesk()"),
  );
}
function outLink() {
  const r = p.r,
    i = outNext(),
    q = outlands[i];
  return row(
    "<b>萬里開疆</b>　" +
      r.outAward.filter(Boolean).length +
      "/24<br><small>" +
      q.name +
      " · " +
      q.boss +
      "　" +
      q.relic +
      "</small>",
    btn(outOpen(i) ? "進軍" : "預覽", "outCampPage(" + q.c + ")"),
  );
}
function manualLinks() {
  return (
    "<h3>由呢度揀一條路</h3>" +
    row("新主將　·　改名、職業、國家", btn("名帖", "musterHero()")) +
    row("每日兩至三個鐘　·　國戰、打寶、江湖", btn("行程", "itinerary()")) +
    courtLink() +
    row("首領同專屬掉落　·　按等級搵下一站", btn("山河圖", "roadmap()")) +
    row(
      "國戰　·　單場攻守或者分日攻城",
      btn("國戰", "warCouncil()") + btn("戰圖", "warAtlas()"),
    ) +
    row("押鏢　·　揀貨、押運、劫鏢", btn("鏢局", "postHouse()")) +
    row("武庫　·　揀部位同詞綴", btn("百鍊坊", "orderPanel()")) +
    row("只用遊戲幣　·　銅錢、元寶、軍餉", btn("商城", "mall()")) +
    huntLink() +
    outLink() +
    labLink() +
    exchangeLink() +
    smithLink() +
    "<p>「更多」可以搜尋同自訂六個常用入口。點「每日 → 九州行紀」可以睇返未完成嘅行程，點「設定 → 本機備份」管理存檔。十國兵將、對手、隊友同家人都由本機模擬。</p>"
  );
}
