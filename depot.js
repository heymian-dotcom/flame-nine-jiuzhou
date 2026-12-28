"use strict";
// A warehouse is outside the equip/recycle search space, including mass loot.
// Its records are an exact inventory, as distinct from the permanent codex.
function depotDefaults() {
  return {
    depot: [],
    storeUnits: 0,
    depotAuto: 1,
    depotSaved: 0,
    tokenOath: 3,
    flowers: 3,
    practicePosts: 2,
  };
}
function depotLimit(r = p.r) {
  return 120 + 30 * Math.min(8, r.storeUnits || 0);
}
function depotValid(a) {
  return (
    !!a &&
    Number.isInteger(a.i) &&
    a.i >= 0 &&
    a.i < 6 &&
    Number.isInteger(a.g) &&
    a.g >= 0 &&
    a.g < grades.length &&
    Number.isSafeInteger(a.l) &&
    a.l > 0 &&
    (a.mod == null || (Number.isInteger(a.mod) && a.mod >= 0 && a.mod < 4)) &&
    (a.keep == null || typeof a.keep === "boolean")
  );
}
function depotShape(r) {
  return (
    r?.depot == null ||
    (Array.isArray(r.depot) &&
      r.depot.length <= depotLimit(r) &&
      r.depot.every(depotValid))
  );
}
function readDepot(r, old) {
  r.storeUnits = Math.min(8, r.storeUnits);
  r.depotAuto = Math.min(2, r.depotAuto);
  r.depot = [];
  if (Array.isArray(old.depot))
    for (let a of old.depot.slice(0, depotLimit(r))) {
      if (!depotValid(a)) continue;
      let b = { g: a.g, i: a.i, l: a.l };
      if (a.mod != null) b.mod = a.mod;
      if (a.keep) b.keep = true;
      r.depot.push(b);
    }
}
function depotSpare(g) {
  const r = p.r;
  if (
    !r.depotAuto ||
    g.g < (r.depotAuto === 2 ? 3 : 7) ||
    r.depot.length >= depotLimit() ||
    r.depot.some((b) => b.g === g.g && b.i === g.i)
  )
    return false;
  r.depot.unshift(g);
  r.depotSaved++;
  note("寄存 · " + gearTitle(g) + " → 藏兵閣", "#b5efed");
  return true;
}
function depotFree() {
  return depotLimit() - p.r.depot.length;
}
function lockerLink() {
  const r = p.r;
  return row(
    "藏兵閣 " +
      r.depot.length +
      " / " +
      depotLimit() +
      "　·　滿袋寄存" +
      ["關閉", "神兵", "橙裝以上"][r.depotAuto],
    btn("倉庫", "depotPanel()", !depotFree()),
  );
}
let vaultView = { side: 0, part: 0, filter: 0, page: 0, sort: 0 };
const crateTitles = [
  "全部品級",
  "青銅至紫霄",
  "龍魂至聖曜",
  "四域神兵",
  "星海虛天",
  "王都名器",
  "山海珍器",
  "已鎖定",
  "開疆套裝",
  "地宮秘寶",
];
function crateFilter(g) {
  const f = vaultView.filter;
  return (
    (!vaultView.part || g.i === vaultView.part - 1) &&
    (!f ||
      [
        true,
        g.g < 3,
        g.g >= 3 && g.g <= 6,
        g.g >= 7 && g.g <= 10,
        g.g === 11,
        g.g === 12 || g.g === 13,
        g.g >= 14 && g.g < 18,
        !!g.keep,
        g.g >= 18 && g.g < 22,
        g.g >= 22,
      ][f])
  );
}
function crateList() {
  const pool = vaultView.side ? p.bag : p.r.depot;
  const items = pool.map((g, i) => ({ i, g })).filter((x) => crateFilter(x.g));
  if (vaultView.sort === 1) items.sort((a, b) => val(b.g) - val(a.g));
  if (vaultView.sort === 2)
    items.sort((a, b) => b.g.g - a.g.g || a.g.i - b.g.i || val(b.g) - val(a.g));
  return items;
}
function depotPanel(side = 0) {
  vaultView = { side, part: 0, filter: 0, page: 0, sort: 0 };
  depotView();
}
function depotSet(k, v) {
  if (!Object.hasOwn(vaultView, k)) return;
  vaultView[k] = Number(v);
  if (k !== "page") vaultView.page = 0;
  menu = "depotFlip";
  depotView();
}
function depotRules() {
  const r = p.r;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("guildstore0") +
    '"><b>倉庫 ' +
    r.depot.length +
    " / " +
    depotLimit() +
    "</b><span>已自動寄存 " +
    num(r.depotSaved) +
    " 件　·　擴建 " +
    r.storeUnits +
    " / 8 次</span></div>" +
    "<p>藏兵閣入面嘅裝備唔會被自動換走或者回收，手動存放唔限品級。鎖定狀態跟住裝備一齊搬，出戰、鏡身、倉庫同行囊一共可以鎖 24 件。</p><h3>行囊爆滿時</h3>" +
    [
      "直接按原有規則回收。",
      "寄存四域、星海、王都、山海行、開疆同地宮嘅神兵。",
      "寄存所有橙裝以上裝備。",
    ]
      .map((t, i) =>
        row(
          t,
          btn(
            i === r.depotAuto ? "已揀" : "使用",
            "depotRule(" + i + ")",
            r.depotAuto === i,
          ),
        ),
      )
      .join("") +
    "<p>自動寄存只會喺滿袋回收之前，留低倉庫未有嘅品級同部位各一件。倉庫已滿或者已經有同款，就會照常回收。想留多件同款，請用手動存放。</p>" +
    row(
      "每張圖則加三十格，最多三百六十格。",
      btn("商城", "mall(7)", true, r.storeUnits >= 8),
    );
  modal("depotRules", "寄存設定", body, btn("返回", "depotView()", true));
}
function depotRule(i) {
  if (![0, 1, 2].includes(i)) return;
  p.r.depotAuto = i;
  save();
  depotRules();
}
function depotView() {
  const v = vaultView,
    r = p.r,
    items = crateList(),
    last = Math.max(0, Math.ceil(items.length / 12) - 1);
  v.page = clamp(v.page, 0, last);
  const filtered = v.part || v.filter;
  function sel(k, list) {
    return (
      '<select aria-label="' +
      { part: "部位", filter: "品級", sort: "排序" }[k] +
      '" onchange="depotSet(\'' +
      k +
      "',this.value)\">" +
      list
        .map(
          (t, i) =>
            '<option value="' +
            i +
            '" ' +
            (v[k] === i ? "selected" : "") +
            ">" +
            t +
            "</option>",
        )
        .join("") +
      "</select>"
    );
  }
  let s =
    '<div class="bannerField" style="--bg:' +
    artURL("guildstore0") +
    '"><b>藏兵閣 ' +
    r.depot.length +
    " / " +
    depotLimit() +
    "</b><span>行囊 " +
    p.bag.length +
    " / 90　·　滿袋寄存 " +
    ["關閉", "神兵", "橙裝以上"][r.depotAuto] +
    "　·　累計寄存 " +
    r.depotSaved +
    "</span></div>" +
    atlasTabs(["倉庫 · 取出", "行囊 · 存入"], v.side, "crateTab") +
    '<div class="bagFilter">' +
    sel("part", ["全部部位", ...slots]) +
    sel("filter", crateTitles) +
    sel("sort", ["最新", "屬性優先", "按套裝"]) +
    "</div>" +
    '<div class="smallLine">' +
    btn("上一頁", "depotSet('page'," + (v.page - 1) + ")", false, !v.page) +
    "<span>" +
    (v.page + 1) +
    " / " +
    (last + 1) +
    "　·　" +
    items.length +
    " 件</span>" +
    btn(
      "下一頁",
      "depotSet('page'," + (v.page + 1) + ")",
      false,
      v.page === last,
    ) +
    "</div>" +
    '<div class="grid">' +
    items
      .slice(v.page * 12, v.page * 12 + 12)
      .map(({ g, i }) =>
        item(
          g,
          "depotPick(" + i + ")",
          (g.keep ? "鎖 · " : "") + (v.side ? "存入" : "取出"),
        ),
      )
      .join("") +
    "</div>";
  if (!items.length)
    s +=
      "<p>" +
      (filtered
        ? "呢個篩選暫時冇裝備。"
        : v.side
          ? "行囊仲有空位，打王攞新裝。"
          : "由行囊存入裝備，存好之後唔會自動回收。") +
      "</p>";
  let count = Math.min(v.side ? depotFree() : 90 - p.bag.length, items.length);
  if (count > 1)
    s += row(
      "按目前排序移動" +
        (count === items.length ? "全部篩選結果" : "頭 " + count + " 件"),
      btn((v.side ? "存入 " : "取出 ") + count + " 件", "depotMany()"),
    );
  modal(
    "depot",
    "藏兵閣",
    s,
    btn("武庫", "panel('bag')") +
      btn("寄存設定", "depotRules()") +
      btn(
        r.storeUnits >= 8 ? "已擴滿" : "擴建",
        "mall(7)",
        false,
        r.storeUnits >= 8,
      ),
  );
}
function crateTab(n) {
  depotSet("side", n);
}
function depotPick(i) {
  let s = vaultView.side,
    g = (s ? p.bag : p.r.depot)[i];
  if (!g) return;
  let test = p.gear.slice();
  test[g.i] = g;
  const power = attrs(test).power - attrs().power;
  let body =
    '<div class="compare">' +
    item(p.gear[g.i], "", "穿戴中") +
    item(g, "", s ? "行囊" : "倉庫") +
    "</div>" +
    row(
      "換上後戰力 " + (power >= 0 ? "+" : "") + num(power),
      g.keep ? "已鎖定" : "未鎖定",
    );
  if (!s && p.bag.length >= 90)
    body += "<p>行囊滿晒。可以同身上嘅裝備直接互換，原本身上嗰件會入倉。</p>";
  modal(
    "depotPick",
    gearTitle(g),
    body,
    btn("返回", "depotView()") +
      (s
        ? btn("檢視", "inspectGear(" + i + ")")
        : btn("直接換裝", "depotWear(" + i + ")")) +
      btn(
        s ? "存入" : "取出",
        "depotMove(" + i + ")",
        true,
        s ? !depotFree() : p.bag.length >= 90,
      ),
  );
}
function depotMove(i) {
  let s = vaultView.side;
  if (menu !== "depotPick" || !Number.isInteger(i) || i < 0) return;
  let [src, to] = s ? [p.bag, p.r.depot] : [p.r.depot, p.bag];
  if (!src[i] || to.length >= (s ? depotLimit() : 90)) return;
  to.unshift(src.splice(i, 1)[0]);
  save();
  depotView();
}
function depotWear(i) {
  if(lockedGear80())return;
  if (menu !== "depotPick" || vaultView.side) return;
  const r = p.r,
    g = r.depot[i];
  if (!g) return;
  [p.gear[g.i], r.depot[i]] = [g, p.gear[g.i]];
  save();
  render();
  depotView();
  toast("換上 " + gearTitle(g));
}
async function depotMany() {
  if (menu !== "depot") return;
  const r = p.r,
    s = vaultView.side,
    items = crateList().slice(0, s ? depotFree() : 90 - p.bag.length);
  if (
    !items.length ||
    !await ask80(
      "將篩選後頭 " +
        items.length +
        " 件" +
        (s ? "存入倉庫" : "取到行囊") +
        "？鎖定狀態會保留。",
    )
  )
    return;
  const take = new Set(items.map((x) => x.g));
  if (s) {
    p.bag = p.bag.filter((a) => !take.has(a));
    r.depot.unshift(...take);
  } else {
    r.depot = r.depot.filter((a) => !take.has(a));
    p.bag.unshift(...take);
  }
  save();
  depotView();
}

function depositDirect(i) {
  if (menu !== "inspect" || !Number.isInteger(i) || !p.bag[i] || !depotFree())
    return;
  const r = p.r,
    g = p.bag.splice(i, 1)[0];
  r.depot.unshift(g);
  save();
  panel("bag");
  toast("已寄存 · " + gearTitle(g));
}
