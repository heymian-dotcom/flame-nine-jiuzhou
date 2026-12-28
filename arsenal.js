"use strict";
// Locks follow an item through manual swaps. They exclude it from both
// automatic changes and recycling, while leaving room for new loot.
const lockTotal = () =>
  [...p.bag, ...p.gear].filter((a) => a.keep).length +
  mirrorLocks(p.r) +
  (p.r?.depot?.filter((a) => a.keep).length || 0);
let bagSlot = -1,
  bagGrade = -1;
function filterBag(type, n) {
  if (type === 0) bagSlot = n;
  else bagGrade = n;
  menu = "filter";
  panel("bag");
}
function bagHeader() {
  return (
    '<div class="bagFilter"><select aria-label="篩選部位" onchange="filterBag(0,+this.value)">' +
    ["全部部位", ...slots]
      .map(
        (s, i) =>
          '<option value="' +
          (i - 1) +
          '" ' +
          (bagSlot === i - 1 ? "selected" : "") +
          ">" +
          s +
          "</option>",
      )
      .join("") +
    '</select><select aria-label="裝備品級" onchange="filterBag(1,+this.value)">' +
    [
      [-1, "全部品級"],
      [3, "橙裝以上"],
      [4, "赤裝以上"],
      [5, "天命以上"],
      [6, "聖曜以上"],
      ...grades.slice(7).map((n, i) => [107 + i, n]),
      [7, "已鎖定"],
    ]
      .map(
        ([n, name]) =>
          '<option value="' +
          n +
          '" ' +
          (bagGrade === n ? "selected" : "") +
          ">" +
          name +
          "</option>",
      )
      .join("") +
    "</select><span>已鎖 " +
    lockTotal() +
    "/24</span></div>"
  );
}
function bagScreen(type, a, power) {
  if (menu !== "filter" && menu !== "bag" && menu !== "inspect") {
    bagSlot = -1;
    bagGrade = -1;
  }
  const matches = (x) =>
    (bagSlot < 0 || x.i === bagSlot) &&
    (bagGrade === 7
      ? x.keep
      : bagGrade >= 107
        ? x.g === bagGrade - 100
        : x.g >= bagGrade);
  let body =
    (p.r.mirrorOpen
      ? row(
          mirrorNames[p.r.mirrorSide] +
            "出戰　·　" +
            jobs[p.r.mirrorJob][0] +
            "休息中",
          btn("兩身裝備", "mirrorWardrobe()"),
        )
      : "") +
    gearLine7()+'<div class="note">橙裝以上 ' +
    a.set +
    '/6　｜　三件攻血 +15% · 六件 +35%</div><div class="grid">' +
    p.gear
      .map((g, i) =>
        item(
          g,
          "inspectGear(" + (i - 6) + ")",
          (g.keep ? "鎖 · " : "") + "鍛造 +" + p.forge[i],
        ),
      )
      .join("") +
    "</div><div class='smallLine'>" +
    btn("五行魂鏈", "inlayPanel()") +
    btn("四域神兵", "relicPanel()") +
    btn("百鍊坊", "orderPanel()") +
    "</div>" +
    lockerLink() +
    row(
      "裝備交易同淬鍊",
      btn("寄賣行", "tradeHouse()", !!tradeDue()) +
        btn("淬鍊坊", "smithPanel()"),
    ) +
    (p.r.orderTarget ? orderSummary() : "") +
    "<h3>行囊 " +
    p.bag.length +
    "/90 · 點選比較、洗煉同鎖定</h3>" +
    bagHeader() +
    '<div class="grid">' +
    (p.bag
      .map((g, i) =>
        matches(g)
          ? item(
              g,
              "inspectGear(" + i + ")",
              (g.keep ? "鎖 · " : "") + (better(g) ? "↑ +" : "") + num(gain(g)),
            )
          : "",
      )
      .join("") || "<small>暫無符合裝備</small>") +
    "</div>";
  modal(
    type,
    "武庫 · " + power,
    body,
    btn("入手紀錄", "lootRecord()") +
      btn("回收舊裝", "recycle()", false, !p.bag.some(obsolete)) +
      btn("一鍵換裝", "best()", true, optimal() === p.gear),
  );
}
function shownGear(n) {
  return n >= 0 ? p.bag[n] : p.gear[n + 6];
}
function protectGear(n) {
  const g = shownGear(n);
  if (!g) return;
  if (!g.keep && lockTotal() >= 24) return toast("已鎖住 24 件，請先解除一件");
  g.keep = !g.keep;
  save();
  inspectGear(n);
}
function temperRate(g) {
  return [(g.g - 2) * 6000, (g.g - 2) * 2];
}
async function chooseAffix(n, j) {
  const g = shownGear(n);
  if (!g || g.g < 3 || j === g.mod) return;
  const [cash, shards] = temperRate(g);
  if (p.cash < cash || p.r.shards < shards) return toast("銅錢或赤晶不足");
  if (
    !await ask80(
      "用 " +
        num(cash) +
        " 錢同 " +
        shards +
        " 赤晶將詞綴改為「" +
        affixName({ ...g, mod: j }) +
        "」？",
    )
  )
    return;
  p.cash -= cash;
  p.r.shards -= shards;
  g.mod = j;
  save();
  inspectGear(n);
  toast("洗煉成功 · " + affixName(g));
}
function inspectGear(n) {
  const g = shownGear(n);
  if (!g) return panel("bag");
  const a = attrs(),
    now = p.gear[g.i],
    swapTo = p.gear.slice();
  swapTo[g.i] = g;
  const b = attrs(swapTo);
  let body =
    '<div class="compare">' +
    (n >= 0 ? item(now, "", "穿戴中") : "") +
    item(g, "", n < 0 ? "穿戴中" : "行囊") +
    "</div>";
  const accents = ["", "受擊時浮現護甲光弧", "受擊時護印閃耀", "移動時留下流光足跡", "回春時升起靈光", "暴擊時迸出星芒"];
  body += '<p class="artHint">' + (g.i===0 ? artLabel(g) :
    '<b style="color:'+colors[g.g]+'">'+grades[g.g]+' · '+slots[g.i]+'</b>　'+accents[g.i])+'</p>';
  if (n >= 0) {
    const diff = (title, k) => title + " " + num(a[k]) + " → " + num(b[k]);
    body +=
      row(diff("戰力", "power"), diff("攻擊", "atk")) +
      row(diff("氣血", "hp"), diff("防禦", "def"));
    body += row(
      "藏兵閣　剩 " + depotFree() + " 格",
      btn("存入倉庫", "depositDirect(" + n + ")", false, !depotFree()),
    );
    body += row(
      "多餘裝備　·　" +
        (g.keep
          ? "已鎖定"
          : smithYields(g)
            ? "可熔出 " + smithYields(g) + " 鋼"
            : "未達橙裝"),
      btn("寄賣", "offerPiece(" + n + ")", false, !!g.keep) +
        btn(
          "熔煉",
          "smeltPanel(" + g.i + ")",
          false,
          g.keep || !smithYields(g),
        ),
    );
    if (now.keep)
      body += "<p>手動換裝會將目前鎖定嘅裝備放入行囊，原有鎖定保留。</p>";
  }
  if (g.g >= 22)
    body += row(
      labSets[g.g - 22][0] +
        "　·　" +
        labSets[g.g - 22][1] +
        "　·　燈紋 " +
        p.r.labUp[labID(g)] +
        "/18",
      btn("地宮秘寶", "labItemPage(" + labID(g) + ")"),
    );
  else if (g.g >= 18)
    body += row(
      outChapters[g.g - 18][1] +
        "　·　" +
        outChapters[g.g - 18][3] +
        "　·　鍛印 " +
        p.r.outForge[outID(g)] +
        "/15",
      btn("開疆圖譜", "outArm(" + outID(g) + ")"),
    );
  else if (g.g >= 14)
    body += row(
      reaches[g.g - 14] +
        "　·　" +
        riftArts[g.g - 14][0] +
        "　·　銘刻 " +
        p.r.riftForge[riftItemId(g)] +
        "/12",
      btn("珍器譜", "reachedLoot(" + riftItemId(g) + ")"),
    );
  body += "<p>鎖定後，自動換裝同回收都會略過呢件裝備。最多保留 24 件。</p>";
  if (g.g >= 3) {
    const [cash, shards] = temperRate(g);
    body +=
      "<h3>洗煉 · 自選詞綴</h3><center>每次用 " +
      num(cash) +
      " 錢同 " +
      shards +
      " 赤晶　已有 " +
      num(p.r.shards) +
      ' 赤晶</center><div class="temper">' +
      affix
        .map((name, i) =>
          btn(
            affixName({ ...g, mod: i }),
            "chooseAffix(" + n + "," + i + ")",
            i === g.mod,
            i === g.mod || p.cash < cash || p.r.shards < shards,
          ),
        )
        .join("") +
      "</div><p>暴擊傷害為 1.85 倍。急速縮短技能冷卻，吸血按造成傷害回復，猛攻提高攻擊。轉職同換裝都會保留詞綴。</p>";
  } else body += "<p>橙裝以上可以洗煉，野外首領必掉橙裝或以上。</p>";
  modal(
    "inspect",
    gearTitle(g),
    body,
    btn("武庫", "panel('bag')") +
      btn(g.keep ? "解鎖" : "鎖定", "protectGear(" + n + ")") +
      (n < 0
        ? btn("鍛造", "panel('forge')", true)
        : btn("穿戴", "equip(" + n + ");panel('bag')", true)),
  );
}
function seenLoot(item, origin = 0) {
  const r = p.r;
  if (!r) return;
  r.obtained[item.g]++;
  if (item.g >= 22) r.labArchive[labID(item)]++;
  else if (item.g >= 18) r.outArchive[outID(item)]++;
  else if (item.g >= 14) r.riftAlbum[riftItemId(item)]++;
  else if (item.g >= 12) {
    const id = cityGradeIndex(item);
    r.capitalSlots[id]++;
    if (!r.capitalBadge[item.i]) r.capitalBadge[item.i] = id + 1;
  }
  if (farSet(item.g)) r.relics[(item.g - 7) * 6 + item.i]++;
  if (item.g < 4) return;
  const source = origin
    ? origin
    : game
      ? game.siege
        ? 22
        : 23
      : W.hall?.kin
        ? 260 + W.hall.i
        : W.hall?.general
          ? 200 + W.hall.i
          : W.citadel
            ? 200 + W.citadel.i
            : W.hall
              ? 220 + W.hall.i
              : W.type === "cup"
                ? 26
                : W.type === "wild"
                  ? W.rift
                    ? 320 + W.rift.i
                    : r.zone >= 21
                      ? r.zone + 100
                      : r.zone
                  : W.type === "voyage"
                    ? 121 + W.far.i
                    : W.type === "deep"
                      ? 149
                      : W.type === "sanctum"
                        ? 24
                        : W.type === "dungeon"
                          ? 21
                          : W.type === "march"
                            ? 25
                            : 0;
  r.latest.unshift(item.i, item.l, item.g, (item.mod ?? -1) + 1, source);
  r.latest.length = 50;
}
function lootRecord() {
  const r = p.r;
  let body =
    '<p>累計入手嘅裝備，包括打造、拍賣同獎勵。回收或者換走之後紀錄都會保留。</p><div class="rank lootCounts">' +
    grades
      .slice(1)
      .map(
        (name, i) =>
          '<span style="color:' +
          colors[i + 1] +
          '">' +
          name +
          "<br>" +
          num(r.obtained[i + 1]) +
          "</span>",
      )
      .join("") +
    "</div><h3>最近十件赤裝或以上</h3>";
  let list = "";
  for (let j = 0; j < 50; j += 5) {
    const [i, l, g, mod, z] = r.latest.slice(j, j + 5);
    if (!l || i > 5 || g >= grades.length || mod > 4) continue;
    const name =
      (!z
        ? "其他"
        : z === 480
          ? "十國寄賣行"
          : z >= 450
            ? underworld[z - 450]?.name
            : z >= 400
              ? outlands[z - 400]?.name
              : z === 389
                ? "百鍊坊"
                : z >= 320
                  ? wilds[z - 320]?.name
                  : z >= 260
                    ? clanGuardians[z - 260]?.boss
                    : z >= 220
                      ? palaces[z - 220]?.name
                      : z >= 200
                        ? cityBook[z - 200]?.name
                        : z === 149
                          ? "星海"
                          : z >= 121
                            ? zones[z - 100]?.[0]
                            : z < 21
                              ? zones[z][0]
                              : [
                                  "副本",
                                  "王城會戰",
                                  "練兵場",
                                  "封魔台",
                                  "山河遠征",
                                  "家族聯賽",
                                ][z - 21]) || "其他";
    list += item(
      { i, l, g, mod: mod ? mod - 1 : null },
      "",
      "獲得時 · " + name,
    );
  }
  body += '<div class="grid">' + (list || "暫時未有紀錄") + "</div>";
  modal("lootRecord", "入手紀錄", body, btn("武庫", "panel('bag')", true));
}
