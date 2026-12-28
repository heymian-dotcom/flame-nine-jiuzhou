"use strict";
// The 61 eastOwner entries are the only writable country flags. The five
// compatibility views below are projections. Scenario wins are history.
// 10 capitals + imperial city + 30 posts + 9 forts + 6 guild wards + 5 free.
// Choose posts nearest their capital and never remap a city when it changes hands.
const seats80 = new WeakMap();
function seatList80(r) {
  const known = seats80.get(r);
  if (known?.caps === r.eastCap && known.seed === r.eastSeed) return known.list;
  const pool = warCells.filter((v) => v.d && !r.eastCap.includes(v.i)),
    list = [];
  for (let round = 0; round < 3; round++)
    for (let i = 0; i < 10; i++) {
      const base = warCells[r.eastCap[i]];
      const distance = (t) => Math.hypot(base.x - t.x, base.y - t.y);
      const first = pool.reduce((a, b) =>
        distance(a) < distance(b) || (distance(a) === distance(b) && a.i < b.i)
          ? a
          : b,
      );
      list[i * 3 + round] = first.i;
      pool.splice(pool.indexOf(first), 1);
    }
  list.push(...pool.map((v) => v.i));
  seats80.set(r, { list, seed: r.eastSeed, caps: r.eastCap });
  return list;
}
function seatsFor80(r, key) {
  const seats = seatList80(r);
  switch (key) {
    case "bLands":
      return seats.slice(0, 30);
    case "hold":
      return seats.slice(30, 39);
    case "cityOwners":
      return seats.slice(39, 45);
    case "vassals":
      return r.eastCap;
    case "palaceMaster":
      return [warCentral];
    default:
      throw Error("Unknown territory");
  }
}
function provinceOwners80(r, key) {
  const cells = seatsFor80(r, key);
  return cells.map((idx, i) => {
    const n = r.eastOwner[idx];
    if (key === "hold") return Number(n === r.origin + 1);
    if (key === "cityOwners") return n ? 1 + ((n - 1) % 3) : 0;
    if (key === "bLands") return n - 1;
    if (key === "vassals" && n === i + 1) return 0;
    return n;
  });
}
function crownOf80(r, key, i, n) {
  if (key === "bLands") return n + 1;
  if (key === "hold") return n ? r.origin + 1 : 0;
  if (key === "vassals") return n || i + 1;
  return n;
}
function setFlag80(r, key, i, value) {
  const node = seatsFor80(r, key)[i],
    side = crownOf80(r, key, i, value);
  if (!warCells[node] || !Number.isInteger(side) || side < 0 || side > 10)
    return false;
  const old = r.eastOwner[node];
  if (old === side) return true;
  if (node === r.eastCap[r.eastOrigin] && side !== r.eastOrigin + 1)
    return false;
  warLedger(node, old, side, r);
  r.eastOwner[node] = side;
  // Field victories outside a campaign turn preserve the structures on that tile.
  r.eastUntil[node] = side === warMySide(r) ? r.eastYear + 3 : 0;
  return true;
}
function seatLink80(r, key, i) {
  const idx = seatsFor80(r, key)[i];
  return btn(warCellName(idx, r), "warAtlas(" + idx + ")");
}
function startFlags80(r) {
  seats80.delete(r);
  const slots = seatList80(r);
  // Each country starts with three border posts, including a supply link.
  for (let j = 0; j < 30; j++) r.eastOwner[slots[j]] = Math.floor(j / 3) + 1;
  for (let i = 39; i < 45; i++) r.eastOwner[slots[i]] = 1 + ((i - 38) % 3);
  r.eastSelected = adviseGate(r);
}
function bindMap80(r) {
  const active = !!r.eastSeed;
  if (!active) {
    const backup = {
      eastEarn: r.eastEarn.slice(),
      eastFood: r.eastFood,
      eastNews: r.eastNews.slice(),
      eastGrand: r.eastGrand,
    };
    setupTerritory(r, 0, 80417);
    Object.assign(r, backup);
    r.eastNew80 = true;
  }
  const migrate = !r.unified80;
  let offset = 0;
  for (const k of ["bLands", "hold", "cityOwners", "vassals", "palaceMaster"]) {
    const cells = seatsFor80(r, k);
    if (migrate) {
      const legacy = k === "palaceMaster" ? [r[k]] : r[k],
        projection = provinceOwners80(r, k);
      cells.forEach((idx, i) => {
        const v = legacy[i],
          n = crownOf80(r, k, i, v);
        if (!Number.isInteger(n) || n < 0 || n > 10) return;
        r.legacyFlags80[offset + i] = n;
        const native =
          idx === r.eastCap[r.eastOrigin] && n !== r.eastOrigin + 1;
        if (!active && !native) r.eastOwner[idx] = n;
        else if (
          v !== projection[i] &&
          (k === "bLands" ? v === r.origin || v !== Math.floor(i / 3) : v > 0)
        )
          r.conflicts80[offset + i] = 1;
      });
    }
    offset += cells.length;
    // Preserve the original export shape. A stale mirror from another slot
    // cannot change the owner when a save is reloaded.
    Object.defineProperty(r, k, {
      configurable: true,
      enumerable: true,
      get() {
        return k === "palaceMaster"
          ? r.eastOwner[warCentral]
          : provinceOwners80(r, k);
      },
    });
  }
  if (!active) r.eastSelected = adviseGate(r);
  r.unified80 = true;
  return r;
}
function flagConflicts80(r = p.r) {
  return r.conflicts80.filter(Boolean).length;
}
function reconcile80() {
  const r = p.r,
    n = flagConflicts80(r);
  if (!n || r.flagsPaid80) return;
  r.flagsPaid80 = true;
  p.cash += 8000 * n;
  p.gold += 20 * n;
  r.shards += 2 * n;
  r.warCash += 20 * n;
  save();
  render();
  warDiary();
  toast("已補回 " + n + " 項舊領地權益");
}
function mapNotes80() {
  const r = p.r,
    n = flagConflicts80(r);
  let html =
    "<h3>九路戰報 · 同一張戰圖</h3><p>三橋改邊疆旗主，遠征定屬國，爭帝定皇城。九州爭霸、王城會戰同練兵場都打九座軍鎮。幫會爭六郡，廿一城首勝推進前線。最終旗主睇十國戰圖，過關獎勵同戰績永久保留。</p>";
  if (n) {
    html += row(
      "舊簿有 " +
        n +
        " 項同戰圖唔同。每項補 8,000 銅錢、20 元寶、2 赤晶同 20 軍餉。",
      btn(
        r.flagsPaid80 ? "已補回" : "領補償",
        "reconcile80()",
        true,
        r.flagsPaid80,
      ),
    );
    html += "<details><summary>逐項核對舊旗主</summary>";
    r.conflicts80.forEach((v, i) => {
      if (!v) return;
      const name =
        i < 30
          ? place7(i + 1)
          : i < 39
            ? province[i - 30][0]
            : i < 45
              ? clanCities[i - 39][0]
              : i < 55
                ? states[i - 45].city
                : "皇城";
      const old = r.legacyFlags80[i];
      html += row(
        name,
        i >= 39 && i < 45
          ? alliances[old - 1]?.[0] || "未入幫"
          : old
            ? country(old - 1)
            : "無主",
      );
    });
    html += "</details>";
  }
  return html;
}
function reportSeat80(key, i, r = p.r) {
  const idx = seatsFor80(r, key)[i],
    n = r.eastOwner[idx];
  return warCellName(idx, r) + " · " + (n ? country(n - 1) : "無主");
}
function creditTown80(i, r = p.r) {
  if (!r?.unified80) return "";
  // A city campaign wins a named border post. Its first-clear record is never
  // consumed when the rival takes it back.
  const post = (3 * r.enemies + i) % 30;
  setFlag80(r, "bLands", post, r.origin);
  return reportSeat80("bLands", post, r);
}

function enemyCity80() {
  const h = p.r.enemies;
  if (Number.isInteger(h) && h >= 0 && h < 10 && !cityFriendly(h)) return h;
  // Never substitute a different country without showing the selected target.
  return -1;
}
function goCity80(k) {
  const i = enemyCity80();
  if (i < 0) {
    nationPanel();
    return toast("呢個係友城。請先揀一個敵國再行動。");
  }
  startStreet(i, k);
}
function hostileRows80() {
  const i = enemyCity80();
  if (i < 0)
    return row("現時係友城，先揀敵國。", btn("揀敵國", "nationPanel()"));
  return (
    row(
      "目標 · " +
        country(i) +
        "　" +
        cityBook[i].name +
        " · " +
        p.r.temple[i] +
        " 磚",
      btn("轉目標", "nationPanel()"),
    ) + cityMissionRows(i, false)
  );
}
function raiseCrown80(r, h) {
  if (r.crowned[h]) return false;
  r.crowned[h] = 1;
  r.exchequer[h] += 40;
  r.warCash += 18;
  return true;
}

// One equipped steed. Purchased cosmetics and regalia keep the chosen
// stable's learned trait, all riding levels and all four pieces of tack.
const steedTraits80 = [
  [0, 0, 0, 0],
  [0, 0, 0.12, 0],
  [0.06, 0, 0, 0],
  [0, 0.05, 0, 0],
];
function mountBonus80(i, r = p.r) {
  if (!r.mounted) return 0;
  return r.horseTack[i] * tackInfo[i][2] + steedTraits80[r.stable || 0][i];
}
function rideSpeed80(r) {
  return r.mounted ? 65 + 12 * r.horse : 0;
}
function riding80(r = p.r) {
  const base = r.stable ? wildlife[r.stable + 5][0] : "戰馬";
  const item = r.skinMount
    ? wares.find((a) => a.kind === "garb" && a.n === r.skinMount + 3)
    : null;
  const name = r.bRegalia ? glorySets[r.bRegalia][1] : item?.name || base;
  return {
    name,
    base,
    ride: r.mounted,
    speed: rideSpeed80(r),
    bridge: r.mounted
      ? 9 + Math.min(6, r.horse) + Math.round(10 * mountBonus80(2, r))
      : 0,
  };
}
function steedLine80() {
  const r = p.r,
    m = riding80(r);
  const effects = tackInfo
    .map(([_, label], i) =>
      mountBonus80(i)
        ? label + " +" + Number((mountBonus80(i) * 100).toFixed(1)) + "%"
        : "",
    )
    .filter(Boolean);
  return (
    (m.ride
      ? m.name + " · 騎術 " + r.horse + "　移速 +" + m.speed
      : "步戰 · " + m.name + " 待命") +
    "<br><small>本騎 " +
    m.base +
    (m.ride ? "　" + (effects.join("　") || "未配馬具") : "　上馬先生效") +
    "</small>"
  );
}
function equipRide80(type, index = 0, on = true, r = p.r) {
  if (type === "stable") {
    if (
      !Number.isInteger(index) ||
      index < 1 ||
      index > 3 ||
      !r.animals[index + 5]
    )
      return false;
    r.stable = index;
    r.horse = Math.max(1, r.horse);
    r.skinMount = r.bRegalia = 0;
  } else if (type === "garb") {
    if (
      !Number.isInteger(index) ||
      !isRidingGarb(index) ||
      !r.wardrobe[index - 1]
    )
      return false;
    r.skinMount = index - 3;
    r.bRegalia = 0;
  } else if (type === "glory") {
    if (!gloryOpen(index, r)) return false;
    if (!index) on = r.mounted && !!(r.horse || r.stable || r.skinMount);
    r.bRegalia = index;
  } else if (type !== "toggle") return false;
  if (on && !r.horse && !r.stable && !r.skinMount && !r.bRegalia) return false;
  if (on || r.bRegalia) {
    r.airEnabled = false;
    r.echoShown = false;
  }
  r.mounted = !!on;
  return true;
}
// Original rig-compatible mount silhouettes. The rider and weapon remain
// separate moving layers. These plates share the same hoof line and seat.
const divineRides80 = new Map();
function ridePlate80(n) {
  return retain80(divineRides80, n, 3, () => {
    const g = surface80(560, 328);
    g.scale(4, 4);
    g.translate(70, 81);
    const [, , edge, gem] = glorySets[n],
      tiger = n === 2,
      qilin = n === 3;
    const ink = "#231831",
      gold = "#f8c669";
    const path = (s, fill, stroke = ink, width = 1.6) => {
      const v = new Path2D(s);
      if (fill) {
        g.fillStyle = fill;
        g.fill(v);
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = width;
        g.stroke(v);
      }
    };
    g.lineJoin = "round";
    g.lineCap = "round";
    const coat = g.createLinearGradient(0, -53, 0, -4);
    coat.addColorStop(0, tiger ? "#fff" : qilin ? "#9bfacd" : "#7e353f");
    coat.addColorStop(0.53, tiger ? "#a7d3ec" : qilin ? "#148782" : "#392031");
    coat.addColorStop(1, tiger ? "#5877ba" : "#241732");
    if (tiger) {
      path("M-32 -38Q-62 -48 -57 -19T-67 -15", null, ink, 7);
      path("M-32 -38Q-62 -48 -57 -19T-67 -15", null, "#b8f2fc", 4);
    } else
      path(
        "M-29 -42C-56 -59 -49 -28 -69 -15L-55 -19L-63 -7Q-38 -18 -39 -31L-28 -36Z",
        edge,
        gold,
        1,
      );
    for (const x of [-30, 22, -16, 31]) {
      g.save();
      g.translate(x, 0);
      if (x < 0) g.scale(-1, 1);
      path(
        tiger
          ? "M-9 -32L8 -29L4 -9Q17 -5 11 -1H-2L-6 -16Z"
          : "M-8 -30L8 -32L-2 -16L5 -6L10 -4V-1H-3L-10 -16Z",
        coat,
      );
      path("M-4 -8L4 -10L7 -6L-3 -4Z", gold, ink, 0.8);
      g.restore();
    }
    path(
      tiger
        ? "M-38 -21Q-51 -54 -9 -46L29 -43L44 -53L56 -35Q35 -12 9 -18L-15 -17Z"
        : "M-36 -19Q-51 -56 -5 -45L12 -43L31 -66L50 -62L38 -38Q31 -10 6 -17Z",
      coat,
    );
    if (tiger) {
      path(
        "M29 -43L21 -54L32 -54L32 -62Q39 -65 43 -56L54 -55Q60 -64 64 -57L61 -46L68 -36L58 -29L48 -31L39 -24L39 -33L25 -27L31 -37L20 -37Z",
        coat,
      );
      for (const x of [-36, -26, 14, 22, 30, 38, 47])
        path("M" + x + " -44l7 1 -5 12Z", ink, null);
      path("M40 -53L53 -51L46 -45Z M54 -45L62 -44L56 -40Z", ink, null);
      path("M50 -36L53 -26L56 -34M60 -35L61 -27L64 -36", "#fff", ink, 1);
    } else {
      path(
        "M13 -43L3 -63L17 -59L11 -73L35 -63L49 -52L31 -48L40 -41L24 -28Z",
        edge,
        gold,
        1,
      );
      path(
        "M28 -60L35 -73L45 -62L53 -60L66 -40L56 -34L44 -42L31 -44L25 -35Z",
        coat,
      );
      path("M30 -57L34 -67L54 -61L51 -54L58 -48L43 -54L32 -46Z", edge, gold, 1);
      if (qilin) {
        path(
          "M43 -57L31 -69L23 -77L34 -73L35 -80L39 -70L50 -62M51 -60L57 -78L59 -70L65 -73L55 -58Z",
          gold,
          ink,
          1,
        );
        for (let j = 0; j < 4; j++)
          path(
            "M" + (18 + j * 5) + " " + (-36 - j * 4) + "l7 3 -5 4Z",
            gem,
            ink,
            0.65,
          );
      }
    }
    path(
      tiger ? "M49 -43L55 -42L51 -40Z" : "M44 -51L52 -51L48 -48Z",
      gem,
      ink,
      1,
    );
    path("M-29 -46L14 -44L9 -21L-7 -14L-27 -26Z", edge, gold, 2);
    path("M-18 -33L-7 -42L2 -32L-7 -20Z", ink, gold, 1.2);
    path("M-12 -32L-7 -38L-2 -32L-7 -26Z", gem, gold, 1);
    return seal80(g);
  });
}

function patchNotes80() {
  modal(
    "patch80",
    "烽火九州 · 8.0",
    "<h3>雙手出招</h3><p>左手推搖桿，右手按住普攻連擊。拖技能瞄準，放手出招，拖入紅區取消。去「雙手操控」可以對調雙手。換高階武器會換外觀，六職出招各有節奏。</p>" +
      "<h3>掛機同手動都玩到</h3><p>離線最多結算十二小時。打寶留第三招畀你，首戰同天關要親手過。每二百級一關，過關前嘅多餘經驗存入歷練池。</p>" +
      "<h3>三橋國戰同廿一城</h3><p>帶六族打三種地形。每城九戰，廿二日起每週輪迴征。舊戰線按比例承接，永久加成照留。</p>" +
      "<h3>舊角色點算</h3><p>舊檔保留喺原有網址同瀏覽器。建議先匯出 JSON 備份。副將同村中知己共用結義任務，成親同家書保留。神騎外觀沿用本騎同馬具。王都行動合併刺探、搬磚同劫糧。元帥戰功或六族 55 票可以登基。</p>" +
      mapNotes80(),
    btn("領地簿", "warDiary()") +
      btn("遊戲設定", "panel('settings')") +
      btn("返回行程", "paths80()", true),
  );
}

function beforeLink80() {
  try {
    if (localStorage.getItem(key + "-pre80"))
      return row(
        "升級 8.0 前保存嘅原檔",
        btn("下載原檔", "saves80.exportBefore()"),
      );
  } catch {}
  return "";
}
