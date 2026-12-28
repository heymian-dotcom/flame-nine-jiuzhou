"use strict";
function districtLabel(i, r = p.r) {
  const own = r.eastOwner[i],
    home = warMySide(r),
    seat = r.eastCap.includes(i);
  if (i === warCentral)
    return (own ? states[own - 1].name + "國" : "禁軍") + " · 皇城";
  return (own ? states[own - 1].name + "國" : "中立") + (seat ? " · 都城" : "");
}
function drawWarMap(r, selected) {
  const towns = linkedGates(r),
    borders = borderTargets(r),
    home = warMySide(r);
  let s =
    '<svg class="fieldChart" viewBox="0 0 800 714" role="group" aria-label="十國戰圖，六十一城" style="--chart:' +
    artURL("warlordMap0") +
    '">';
  for (const h of warCells) {
    const i = h.i,
      xx = (400 + h.x * 49.8).toFixed(1),
      yy = (357 + h.y * 49.8).toFixed(1),
      a = r.eastOwner[i];
    const mine = a === home,
      lit = towns.includes(i),
      ok = borders.includes(i),
      keep = r.eastCap.includes(i),
      king = i === warCentral,
      t = i === selected,
      owned = mine && r.eastKeep[i];
    const position = owned
      ? warVillage[gateStructures(i, r)[0]][0]
      : keep
        ? "都城"
        : king
          ? "天子"
          : mine
            ? lit
              ? "我軍"
              : "斷路"
            : ok
              ? "可攻"
              : a
                ? states[a - 1].name + "軍"
                : "郊野";
    const color = mine
      ? lit
        ? "#89402f"
        : "#95675b"
      : a
        ? states[a - 1].color
        : king
          ? "#efbb42"
          : "#e5d3a8";
    const line = t
      ? "#fffcec"
      : mine
        ? "#f3a760"
        : ok
          ? "#fff5a3"
          : keep || king
            ? "#80421f"
            : "#433726a3";
    const name = king
      ? "皇城"
      : keep
        ? states[r.eastCap.indexOf(i)].name + "都"
        : cityNames[i];
    const caption = warCellName(i) + "　" + districtLabel(i) + "　" + position;
    s +=
      '<g role="button" tabindex="0" onclick="warAtlas(' +
      i +
      ')" onkeydown="if(event.key===&quot;Enter&quot;||event.key===&quot; &quot;){event.preventDefault();warAtlas(' +
      i +
      ')}" aria-label="' +
      caption +
      '" transform="translate(' +
      xx +
      " " +
      yy +
      ')" class="gateHex ' +
      (ok ? "can " : "") +
      (mine ? "ours " : "") +
      (t ? "lit" : "") +
      '"><title>' +
      caption +
      "</title>" +
      '<path d="M 0 -48 L 41 -24 L 41 24 L 0 48 L -41 24 L -41 -24 Z" fill="' +
      color +
      '" fill-opacity="' +
      (mine || t ? 0.89 : ok ? 0.8 : 0.62) +
      '" stroke="' +
      line +
      '" stroke-width="' +
      (t ? 7 : ok ? 4 : 1.7) +
      '"/>' +
      (t
        ? '<path d="M0 -40L33 -19V19L0 40L-33 19V-19Z" fill="none" stroke="#70370b" stroke-width="2"/>'
        : "") +
      '<text y="-1" class="provinceName">' +
      name +
      '</text><text y="21">' +
      position +
      "</text></g>";
  }
  return s + "</svg>";
}
function frontBadge(i) {
  return atlasSprite("writs" + Math.floor(i / 6), i % 6, "icon");
}
function armyPicture(i, title, sub) {
  let h = marchBookData[i];
  return (
    '<div class="dukePicture" style="--tile:' +
    artURL(h.art) +
    ";--side:" +
    (i % 2 ? "100%" : "0%") +
    '">' +
    atlasSprite("fieldLords" + Math.floor(i / 6), i % 6, "dukeHero") +
    "<div><small>" +
    sub +
    "</small><b>" +
    title +
    "</b></div></div>"
  );
}
function theaterLine() {
  const r = p.r;
  return row(
    "<b>十國戰圖</b>　·　六十一城<br><small>" +
      (r.eastSeed&&!r.eastNew80
        ? country(r.eastOrigin) +
          "　" +
          linkedGates().length +
          " 城相連　·　第 " +
          (r.eastYear + 1) +
          " 回合"
        : "攻城掠地、斷補給，十二位名將各有兵符。") +
      "</small>",
    btn(r.eastSeed&&!r.eastNew80 ? "繼續" : "開戰圖", "warAtlas()", true),
  );
}
function warChoice() {
  const r = p.r;
  let s =
    '<div class="bannerField" style="--bg:' +
    artURL("warlordMap0") +
    '"><b>' +
    country() +
    " · 逐鹿中原</b><span>六十一城　·　十國都城　·　中央皇城</span></div>" +
    "<p>揀今次戰役嘅目標。你率領所屬國出兵，另外九國每回合輪流出手。每場戰鬥結算就會儲存，隨時可以離開。</p>" +
    campaignGoals
      .map(([title, hint], i) =>
        row(
          "<b>" +
            title +
            "</b>　" +
            (r.eastWins[i] ? "通關 " + r.eastWins[i] + " 次" : "首戰") +
            "<br><small>" +
            hint +
            "　每回合最多 " +
            (i + 1) +
            " 支敵軍行動。</small>",
          btn("開局", "theaterStart(" + i + ")", !i),
        ),
      )
      .join("") +
    "<p>中途轉國，今局仍然代表開局國。新戰圖會跟返現有國籍。" +
    (r.eastSeed&&!r.eastNew80
      ? "重新開局會重置所有城池、屬國同皇位。保留兵符、獎勵同戰績。"
      : "國戰同押鏢都會補給你嘅軍隊。") +
    "</p>";
  modal(
    "warChoice",
    "十國戰圖",
    s,
    btn("兵符", "fieldHall()") +
      btn("戰法", "theaterHelp()") +
      (r.eastSeed&&!r.eastNew80
        ? btn("繼續今局", "warAtlas()", true)
        : btn("十國", "nationPanel()")),
  );
}
function warAtlas(i = p.r.eastSelected) {
  const r = p.r;
  if (!r.eastSeed||r.eastNew80) return warChoice();
  if (!warCells[i]) i = r.eastCap[r.eastOrigin];
  r.eastSelected = i;
  const a = eastBrief(),
    mine = warMySide(),
    cap = warCellName(i),
    own = r.eastOwner[i] === mine;
  const active = borderTargets().includes(i),
    joined = a.list.includes(i),
    field = marchBookData[r.eastPlace[i]],
    plan = lineMissions[r.eastPlan[i]],
    j = field.i;
  const names = warCellName(adviseGate());
  const material = gateStructures(i);
  let content =
    '<div class="warAtlas"><div class="fieldPane">' +
    drawWarMap(r, i) +
    '<div class="mapLegend"><span>◆ 我軍</span><span>◇ 金邊可攻</span><span>白邊選中</span></div></div><aside><div class="kingLine">' +
    "<b>" +
    campaignGoals[r.eastGoal][0] +
    (r.eastCleared ? " · 已達成" : "") +
    "</b><span>第 " +
    num(1 + r.eastYear) +
    " 回合</span></div>" +
    '<div class="kingCount">連城 ' +
    a.list.length +
    "/" +
    a.goal[2] +
    "　都城 " +
    a.towns.length +
    "/" +
    a.goal[3] +
    "　皇城 " +
    (a.king ? "✓" : "未佔") +
    "</div>" +
    armyPicture(j, cap, districtLabel(i) + "　·　" + field.name) +
    (own
      ? "<p>" +
        (joined ? "補給暢通" : "補給中斷，重新連接國都先有收益。") +
        "　" +
        (material[1]
          ? warVillage[material[0]][0] + " " + material[1] + " 級"
          : "未有設施") +
        "</p>" +
        btn("建設同設防", "warGovernor(" + i + ")", true)
      : '<div class="kingLine"><b>' +
        field.boss +
        "</b>" +
        btn("兵符", "fieldTrophy(" + j + ")") +
        "</div><p>" +
        (active
          ? "<b>" + plan[0] + " · </b>" + plan[1]
          : "先攻佔鄰接城池，打通由國都嚟嘅補給線。") +
        "</p>") +
    '<div class="kingPlan">' +
    btn(
      warPolicies[r.eastStance][0] + "陣 · " + ranks[r.eastTier],
      "warStrategy()",
    ) +
    btn(flagConflicts80(r)&&!r.flagsPaid80?"領補償":"領地簿", "warDiary()") +
    "</div>" +
    '<button class="kingTip" onclick="warAtlas(adviseGate())">軍師推薦 · ' +
    (names || "前線") +
    "　›</button></aside></div>";
  modal(
    "warAtlas",
    country(r.eastOrigin) + " · 十國戰圖",
    content,
    btn("戰法", "theaterHelp()") +
      btn("兵符", "fieldHall()") +
      btn("換戰役", "warChoice()") +
      (active
        ? btn("攻打" + cap, "leadArmy(" + i + ")", true)
        : own
          ? btn("經營" + cap, "warGovernor(" + i + ")", true)
          : btn("去前線", "warAtlas(adviseGate())", true)),
  );
}
function warStrategy() {
  const r = p.r;
  let s =
    "<h3>陣法</h3>" +
    warPolicies
      .map(([n, d], i) =>
        row(
          n + "<br><small>" + d + "</small>",
          btn(
            i === r.eastStance ? "當前" : "使用",
            "warStance(" + i + ")",
            i === r.eastStance,
          ),
        ),
      )
      .join("") +
    '<h3>戰鬥難度</h3><div class="smallLine">' +
    ranks
      .map((n, i) => btn(n, "warLevel(" + i + ")", i === r.eastTier))
      .join("") +
    "</div>" +
    "<p>普通難度開自動會識得召援軍同放萬箭。難度越高，敵將招式越密，獲得高品兵符嘅機會亦越高。陣法同難度只影響之後嘅戰鬥。</p>";
  modal(
    "warStrategy",
    "軍令",
    s,
    btn("戰法", "theaterHelp()") + btn("戰圖", "warAtlas()", true),
  );
}
function warLevel(i) {
  if (ranks[i]) {
    p.r.eastTier = i;
    save();
    warStrategy();
  }
}
function warStance(i) {
  if (warPolicies[i]) {
    p.r.eastStance = i;
    save();
    warStrategy();
  }
}
function theaterHelp() {
  let s =
    "<h3>由自己嘅都城出發</h3><p>紅色係我軍。點金邊嘅格再揀進攻。要贏到場戰役，需要滿足連城、都城、皇城三個目標。搶到手嘅都城同皇城唔會再被奪走。</p>" +
    "<h3>前線同補給</h3><p>同國都連成一片嘅領地先可以出兵、收錢同出糧。敵國主城畀你攻陷，就唔會再出兵。失去中間城池令補給中斷，打通失地就會恢復。</p>" +
    "<p>新攻佔嘅城有三回合保護。敵人每回合最多搶走你一個郡，攻陷會摧毁當地建築。三級烽臺保住所在城池，亦會幫隔籬友城防守。商埠、軍戶同屯田打勝仗有收益。</p>" +
    "<h3>臨陣指揮</h3><p>先處理前線嘅目標，之後名將先會出場。見到招式預告可以自己走位。Q 召援，E 萬箭，R 擂鼓。成功討伐一定攞到兵符。兵符可以裝兩個。</p>" +
    "<p>戰圖回合由出兵推進。三橋、會戰同其他奪城會改旗主，入侵過咗午夜未應戰亦可能失守。試招唔會失地，亦冇獎勵。</p>";
  modal(
    "theaterHelp",
    "開疆戰法",
    s,
    btn("十國戰事", "warCouncil()") +
      btn("兵符", "fieldHall()") +
      btn("戰圖", "warAtlas()", true),
  );
}

function warGovernor(i) {
  const r = p.r;
  if (!r.eastSeed || r.eastOwner[i] !== warMySide()) return warAtlas();
  const [type, lv] = gateStructures(i),
    s = gateShield(i);
  let q =
    armyPicture(
      r.eastPlace[i],
      warCellName(i),
      linkedGates().includes(i) ? "補給暢通" : "補給中斷",
    ) +
    row(
      "銅錢 " + num(p.cash),
      "防偷襲 " + (s >= 1 ? "免疫" : Math.round(s * 100) + "%"),
    ) +
    warVillage
      .map(([name, hint], k) => {
        const used = type === k,
          cost = warCost(k, lv);
        return row(
          "<b>" +
            name +
            (used ? "　" + lv + " 級" : "") +
            "</b><br><small>" +
            hint +
            "</small>",
          type >= 0 && !used
            ? ""
            : btn(
                lv === 3 ? "滿級" : (used ? "升級" : "興建") + " " + num(cost),
                "warWorks(" + i + "," + k + ")",
                lv < 3 && p.cash >= cost,
                lv >= 3 || p.cash < cost,
              ),
        );
      })
      .join("") +
    "<p>只有相連城池可以提供物資，每城可以建一種設施，最多升至三級。三級烽臺保護隔籬友城，增加 24% 防偷襲。</p>";
  modal(
    "warTown",
    "治城",
    q,
    (lv ? btn("拆除", "warRaze(" + i + ")") : "") +
      btn("領地簿", "warDiary()") +
      btn("戰圖", "warAtlas()", true),
  );
}
function warDiary() {
  const r = p.r,
    a = eastBrief(),
    v = warTownCount(),
    h = r.eastNews;
  let s =
    "<h3>" +
    country(r.eastOrigin) +
    " · " +
    a.goal[0] +
    "</h3><p>" +
    a.goal[1] +
    "</p>" +
    row(
      "今局已勝 " + r.eastGrand + " 場",
      a.list.length + " 城相連　" + a.towns.length + " 座都城",
    ) +
    row(
      "累計入庫",
      "銅錢 " +
        num(r.eastEarn[0]) +
        "　軍糧 " +
        num(r.eastEarn[1]) +
        "　軍餉 " +
        num(r.eastEarn[2]),
    ) +
    row(
      "勝仗入庫",
      "銅錢 " +
        num(v[3] * 14000) +
        "　軍糧 " +
        Math.min(15, v[2]) +
        "　軍餉 " +
        Math.floor(v[3] / 3),
    ) +
    '<h3>各國勢力</h3><div class="decisionGrid">' +
    states
      .map(({ i, name, color }) => {
        let n = linkedGates(r, i + 1).length,
          t = r.eastCap[i];
        return btn(
          name + " · " + (n ? n + " 城" : "已降"),
          "warAtlas(" + t + ")",
          i === r.eastOrigin,
        );
      })
      .join("") +
    "</div><h3>邊關軍報</h3>";
  for (let j = 0; j < 60 && h[j+1]; j += 4) {
    let [n, b, x, y] = h.slice(j, j + 4),
      title = warCellName(b - 1);
    s += row(
      "第 " + n + " 回合　" + title,
      !y
        ? "我軍退兵"
        : country(y - 1) + "奪取 · " + (x ? country(x - 1) : "中立"),
    );
  }
  modal(
    "warDiary",
    "領地簿",
    mapNotes80()+s,
    btn("換戰役", "warChoice()") +
      btn("戰法", "theaterHelp()") +
      btn("戰圖", "warAtlas()", true),
  );
}
function fieldHall(tab = 0) {
  const r = p.r,
    n = r.fieldPurity.filter(Boolean).length,
    used = r.fieldEquipped;
  let s =
    armyPicture(tab * 6, "名將兵符", "已得 " + n + " / 12") +
    "<p>裝兩枚兵符，一齊提升野外同戰場攻擊。戰圖仲會額外觸發專屬效果。重複取得會保留最高品質，另送印石。</p>" +
    row(
      "攻擊 +" +
        (bannerStrength() * 100).toFixed(1) +
        "%　·　印石 " +
        r.fieldPoints,
      used
        .map((n, j) =>
          btn(
            n ? marchBookData[n - 1].drop : "未裝",
            "fieldTrophy(" + (n - 1) + ")",
            !!n,
            !n,
          ),
        )
        .join(""),
    ) +
    atlasTabs(["關山", "天闕"], tab, "fieldHall") +
    '<div class="relicBook">' +
    marchBookData
      .slice(tab * 6, tab * 6 + 6)
      .map((h) => {
        let i = h.i;
        return (
          '<button class="' +
          (r.fieldPurity[i] ? "known" : "") +
          '" onclick="fieldTrophy(' +
          i +
          ')" style="--light:#ffd69b">' +
          frontBadge(i) +
          "<b>" +
          h.drop +
          "</b><small>" +
          (r.fieldPurity[i]
            ? r.fieldPurity[i] + " 品　+" + r.fieldPolish[i]
            : h.boss) +
          "</small></button>"
        );
      })
      .join("") +
    "</div>";
  modal(
    "fieldHall",
    "兵符台",
    s,
    btn("十國戰事", "warCouncil()") + btn("戰圖", "warAtlas()", true),
  );
}
function warClosest(i) {
  const r = p.r;
  if (!r.eastSeed) return -1;
  const candidates = borderTargets();
  for (let j of candidates) if (r.eastPlace[j] === i) return j;
  return (
    warCells.find(
      (h) => r.eastPlace[h.i] === i && r.eastOwner[h.i] !== warMySide(),
    )?.i ?? -1
  );
}
function fieldTrophy(i) {
  const r = p.r,
    h = marchBookData[i];
  if (!h) return;
  const n = r.fieldPurity[i],
    u = r.fieldPolish[i],
    to = warClosest(i),
    [coin, pt] = badgePrice(i);
  let s =
    armyPicture(i, h.name, h.boss + "　·　" + h.move) +
    row(
      '<div class="goodRow">' +
        frontBadge(i) +
        "<div><b>" +
        h.drop +
        "</b><br><small>" +
        (n
          ? n +
            " 品　+" +
            u +
            "　·　攻擊 +" +
            (n * 1.2 + u * 0.4).toFixed(1) +
            "%"
          : "未取得") +
        "</small></div></div>",
      "擊敗 " + r.fieldDrop[i] + " 次",
    ) +
    "<p>" +
    h.gift +
    "</p><p>破招 · " +
    h.hint +
    "</p>" +
    (n
      ? row(
          "兵符位置",
          r.fieldEquipped
            .map((v, k) =>
              btn(
                (v === i + 1 ? "已裝" : "換入") + ["左槽", "右槽"][k],
                "bannerChoose(" + i + "," + k + ")",
                v === i + 1,
                v === i + 1,
              ),
            )
            .join(""),
        ) +
        row(
          "印石 " + r.fieldPoints + "　銅錢 " + num(p.cash),
          btn(
            u < 15 ? "升級 · " + pt + " 石 " + num(coin) : "已升滿",
            "bannerPolish(" + i + ")",
            true,
            u >= 15 || r.fieldPoints < pt || p.cash < coin,
          ),
        )
      : "") +
    "<h3>臨陣試招　·　唔派獎勵</h3>" +
    ranks
      .map((t, z) => {
        const id = z * 12 + i;
        return row(
          t +
            " · " +
            r.fieldDown[id] +
            " 勝　" +
            (r.fieldBest[id] ? "最快 " + r.fieldBest[id] + " 秒" : ""),
          btn("試招", "challengeArmy(" + i + "," + z + ")"),
        );
      })
      .join("") +
    (to < 0 && r.eastSeed
      ? "<p>今局呢幾座城都係我方領地，守將已經投降。可以試招或者去下一局再打。</p>"
      : "");
  modal(
    "fieldTrophy",
    "兵符 · " + h.drop,
    s,
    btn("兵符台", "fieldHall(" + Math.floor(i / 6) + ")") +
      btn(
        to < 0 ? "戰圖" : "去" + warCellName(to),
        to < 0 ? "warAtlas()" : "warAtlas(" + to + ")",
        true,
      ),
  );
}
