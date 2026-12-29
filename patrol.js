"use strict";
// Twelve stops, deterministic choices, freely chosen between successful fights.
// A campaign remembers which generals were available when its route was drawn.
const patrolPerks = [
  ["破陣", "攻擊提高 24%"],
  ["鐵壁", "氣血提高 25%"],
  ["飛馳", "移速提高 12%"],
  ["連擊", "招式冷卻減少 13%"],
  ["玉露", "每秒回復 1.6% 氣血"],
  ["定神", "破招時間延長 15%"],
  ["神護", "護盾快兩秒"],
  ["商旅", "每站多 2 精鋼"],
  ["巧匠", "每站多 2 金墨"],
];
const patrolSky = [
  ["月滿", "有同伴時攻擊加 10%"],
  ["霧隱", "守將移速快 20%"],
  ["日蝕", "守將傷害多 10%"],
  ["晴空", "無額外異象"],
  ["烈風", "雙方移速快 12%"],
  ["寒潮", "每隔十秒有冰落地"],
  ["星辰", "流星定時追擊守將"],
];
function scaleGeneral(v) {
  const r = p.r,
    b = v.boss;
  const grades = p.gear.reduce((s, a) => s + clamp((a.g - 6) / 7, 0, 1), 0) / 6;
  const temper =
    r.capitalBadge.reduce(
      (s, u) => s + (u ? r.capitalForge[u - 1] / 15 : 0),
      0,
    ) / 6;
  const technique = Math.min(1, (r.mastery[r.job] || 0) / 6200);
  const edge = 0.213 * grades + 0.153 * temper + 0.085 * technique;
  let adjustment =
    ((1 - edge) * (v.trial ? 0.92 : 1.045)) /
    (1 + v.buff[0] * 0.24 + (v.omen === 0 && v.team ? 0.1 : 0));
  b.max = b.hp = Math.max(1, Math.floor(b.max * adjustment));
  b.atk *= (1 - 0.6 * edge) / (1 + v.buff[1] * 0.25);
}
function patrolApply(v) {
  const route = v.route,
    b = v.boss;
  b.hp = b.max = Math.ceil(b.max * (1 + route.threat * 0.134));
  b.atk *= 1 + route.threat * 0.081;
  for (let j of route.moves) worldArt("sovereign" + cityBook[j].group);
}
function patrolBuffs() {
  return p.r.cityBoons.slice(0, 8);
}
function patrolRank(t) {
  const r = p.r;
  if (r.capitalStart || ![0, 1, 2].includes(t)) return;
  r.patrolTier = t;
  save();
  patrolPanel();
}
function patrolChoices() {
  const r = p.r,
    seed = r.capitalStart,
    stage = r.capitalPath,
    rank = r.patrolTier,
    max = r.patrolPeak + 1;
  if (!seed) return [];
  const gate = stage % 4 === 3;
  const pick = (n, m) => Math.floor(seaRandom(seed, stage * 57 + n + 104) * m);
  const base = pick(2, max);
  return [0, 1, 2].map((slot) => {
    let city = slot === 0 && !gate;
    let i = city ? pick(6, 12) : (base + slot + stage) % max;
    const threat = (gate ? 2 : 0) + slot + Math.floor(stage / 4);
    const count = !slot ? 1 : slot === 1 ? 2 : 3;
    let moves = [i, i, i];
    if (count >= 2) {
      const b = (i + 1 + pick(7 + slot, 11)) % 12;
      moves[1] = b;
      if (count === 3) {
        const rest = cityBook.map((a) => a.i).filter((j) => j !== i && j !== b);
        moves[2] = rest[pick(14, 10)];
      }
    }
    const eligible = patrolPerks
      .map((q, j) => j)
      .filter((j) => !r.cityBoons[j]);
    const boon = eligible.length
      ? eligible[(pick(5, eligible.length) + slot) % eligible.length]
      : 9;
    const k = pick(21, 4),
      omen = pick(24 + slot, 7);
    return {
      slot,
      seed,
      stage,
      gate,
      rank,
      i,
      city,
      k,
      omen,
      threat,
      moves,
      boon,
      time: 240 - threat * 8,
      cash: 2 + rank + threat,
      coin: 4 + threat * 2 + rank * 2,
    };
  });
}
function patrolBegin() {
  const r = p.r;
  if (p.lv < 840 || r.capitalStart) return;
  r.capitalStart = 1 + Math.floor(Math.random() * 952383);
  r.capitalPath = 0;
  r.patrolPeak = activeCity();
  r.patrolPrize = 0;
  r.patrolSpent = 0;
  r.capitalRoute.fill(0);
  r.cityBoons.fill(0);
  r.citySweep = 0;
  save();
  patrolPanel();
}
function patrolStart(slot) {
  const r = p.r,
    o = patrolChoices()[slot];
  if (!o || game) return;
  r.citySweep = slot + 1;
  save();
  if (o.city) startStreet(o.i, o.k, true);
  else startGeneral(o.i, o.rank, false, true);
}
function patrolChallenge(i, t) {
  const r = p.r,
    q = patrolChoices()[r.citySweep - 1];
  if (q && !q.city && q.i === i && q.rank === t) return q;
  return null;
}
function patrolStreet(i, k) {
  const r = p.r,
    q = patrolChoices()[r.citySweep - 1];
  if (q && q.city && q.i === i && q.k === k) return q;
  return null;
}
function finishPatrolStage(v) {
  const r = p.r,
    q = v.route;
  if (
    !q ||
    !v.patrol ||
    r.capitalStart !== q.seed ||
    r.capitalPath !== q.stage ||
    r.citySweep !== q.slot + 1
  )
    return "";
  r.capitalRoute[q.stage] = q.slot + 1;
  r.capitalPath++;
  r.citySweep = 0;
  r.siteTriumph++;
  r.patrolSpent += Math.ceil((v.timer ?? v.t) * 10);
  let grant = q.coin;
  r.patrolPrize += grant;
  r.patrolSilver += grant;
  r.warCash += q.cash;
  const steel = q.slot + 1 + (r.cityBoons[7] ? 2 : 0),
    ink = 1 + (r.cityBoons[8] ? 2 : 0);
  r.fineIngot += steel;
  r.runeInk += ink;
  if (q.boon < 9) r.cityBoons[q.boon] = 1;
  else {
    r.patrolSilver += 4;
    r.patrolPrize += 4;
    grant += 4;
  }
  let text =
    "<h3>巡戰 " +
    r.capitalPath +
    " / 12　·　" +
    (patrolPerks[q.boon]?.[0] || "行賞") +
    "</h3>" +
    row(
      "軍餉 +" + q.cash + "　·　巡戰錢 +" + grant,
      "精鋼 +" + steel + "　·　金墨 +" + ink,
    );
  if (r.capitalPath === 12) {
    let extra = 40 + q.rank * 24;
    r.cityLoop++;
    r.patrolSilver += extra;
    r.patrolPrize += extra;
    r.cityLog = [
      r.cityLoop,
      r.patrolTier,
      r.patrolSpent,
      r.patrolPrize,
      r.day,
      q.i + 1,
      ...r.cityLog.slice(0, 36),
    ];
    p.gold += 380 + q.rank * 190;
    record("patrol");
    const xp = combatXP80(840 + q.rank * 120, r.patrolSpent / 100, q.rank);
    experience(xp);
    text +=
      "<h3>完成第 " +
      r.cityLoop +
      " 程</h3>" +
      row(
        "額外經驗 +" + num(paceXP(xp)) + "　·　元寶 +" + (380 + q.rank * 190),
        "巡戰錢 +" + extra,
      );
    r.capitalStart = 0;
    r.capitalPath = 0;
    r.cityBoons.fill(0);
    r.capitalRoute.fill(0);
  }
  return text;
}
function patrolReport(o) {
  let msg = o.city
    ? "城中多三個巡邏兵，警戒上升得快啲。"
    : o.moves
        .map(
          (i, j) =>
            "<b>" +
            (j + 1) +
            "　" +
            cityBook[i].boss +
            " · " +
            cityBook[i].move +
            "</b><br><small>" +
            cityBook[i].hint +
            "</small>",
        )
        .join("<br>");
  return (
    "<h3>" +
    cityBook[o.i].name +
    "　·　" +
    (o.city ? "入城" : patrolSky[o.omen][0]) +
    "</h3><p>" +
    msg +
    "</p>"
  );
}
function patrolDetail(slot) {
  const q = patrolChoices()[slot];
  if (!q) return patrolPanel();
  let body =
    cityCard(q.i, q.city ? 1 : 0) +
    patrolReport(q) +
    row(
      q.city ? streetTask(q.k, cityFriendly(q.i))[0] : patrolSky[q.omen][1],
      q.city ? "123 秒" : q.time + " 秒",
    ) +
    row(
      "<b>" +
        (patrolPerks[q.boon]?.[0] || "行賞") +
        "</b><br><small>" +
        (patrolPerks[q.boon]?.[1] || "額外 4 巡戰錢") +
        "</small>",
      "巡戰錢 +" + q.coin,
    );
  if (q.city)
    body += row(
      "行動策略 · " + streetPolicy[p.r.cityPolicy],
      btn("改策略", "cityDetails(" + q.i + ")"),
    );
  modal(
    "patrolDetail",
    "巡戰第 " + (q.stage + 1) + " 站",
    body,
    btn("返回", "patrolPanel()") +
      btn("出發", "patrolStart(" + slot + ")", true),
  );
}
function patrolPanel() {
  const r = p.r,
    active = r.capitalStart,
    t = r.patrolTier,
    ok = p.lv >= 840;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("bulwark0") +
    '"><b>第 ' +
    (r.cityLoop + 1) +
    " 程　·　" +
    cityGrades[t] +
    "</b><span>累計 " +
    r.siteTriumph +
    " 站　·　巡戰錢 " +
    num(r.patrolSilver) +
    "</span></div>";
  if (active) {
    let choices = patrolChoices();
    body +=
      "<h3>" +
      (choices[0].gate ? "決戰　" : "") +
      "第 " +
      (r.capitalPath + 1) +
      " / 12 站　·　三揀一</h3>";
    body += choices
      .map((q) => {
        let h = cityBook[q.i],
          task = streetTask(q.k, cityFriendly(q.i))[0];
        return row(
          '<div class="goodRow">' +
            citySprite(q.i, q.city ? "soldiers" : "sovereign", "waresIcon") +
            "<div><b>" +
            h.name +
            " · " +
            (q.city ? task : h.boss) +
            "</b><br><small>" +
            (q.city
              ? "入城"
              : patrolSky[q.omen][0] +
                " · " +
                ["守將", "雙將", "三將"][q.slot]) +
            "　" +
            (patrolPerks[q.boon]?.[0] || "行賞") +
            "　巡戰錢 " +
            q.coin +
            "</small></div></div>",
          btn(
            "預覽",
            "patrolDetail(" + q.slot + ")",
            r.citySweep === q.slot + 1,
          ),
        );
      })
      .join("");
    body +=
      "<p>已儲存至呢一站。過關後獲得行軍加成，持續到今程完結。雙將、三將會交替使出各自招式，掉落同第一位守將一致。</p>" +
      row(
        "<b>今程加成</b><br><small>" +
          (r.cityBoons
            .map((n, j) => (n ? patrolPerks[j][0] : ""))
            .filter(Boolean)
            .join("、") || "未有") +
          "</small>",
        "今程得 " + r.patrolPrize + " 錢",
      );
  } else {
    body +=
      atlasTabs(cityGrades, t, "patrolRank") +
      "<p>Lv.840 開放。每程十二站，路線同守將配搭會變。可以潛入城池、打單將，亦可以挑戰外地守將接力，每四站決戰一次。打輸唔會退站。</p>" +
      row(
         "全程獎勵　·　按十二站作戰時間加經驗<br><small>元寶 " +
          (380 + t * 190) +
          "　巡戰錢 " +
          (40 + t * 24) +
          "</small>",
        btn(ok ? "啟程" : "未開放", "patrolBegin()", true, !ok),
      );
  }
  for (let j = 0; j < 42; j += 6) {
    const [n, k, time, coins, day, h] = r.cityLog.slice(j, j + 6);
    if (!n || !cityBook[h - 1]) break;
    body += row(
      "第 " + n + " 程　" + cityGrades[k] + " · " + cityBook[h - 1].boss,
      "用時 " + (time / 10).toFixed(1) + " 秒　" + coins + " 錢",
    );
  }
  modal(
    "patrolPanel",
    "天下巡戰",
    body,
    btn("王都", "capitalPanel()") +
      (active ? btn("重畫路線", "redrawPatrol()") : "") +
      btn("戰功兌換", "patrolExchange()", true),
  );
}
async function redrawPatrol() {
  const r = p.r;
  if (
    !r.capitalStart ||
    !await ask80(
      "重新啟程會清除呢一程嘅站數同加成。已經到手嘅錢同物資會保留。確定？",
    )
  )
    return;
  r.capitalStart = 0;
  r.capitalPath = 0;
  r.cityBoons.fill(0);
  r.citySweep = 0;
  save();
  patrolPanel();
}
function patrolExchange() {
  const r = p.r;
  let body =
    row(
      "巡戰錢 " + num(r.patrolSilver) + "　·　累計兌換 " + r.patrolGear + " 次",
      btn("名器坊", "regaliaPanel()"),
    ) +
    "<p>巡戰錢只可以由巡戰取得。每件名器要 76 巡戰錢，跟足目前等級，首次獲得亦會收錄同解鎖刻印。</p>" +
    row(
      "名匠精鋼 ×5　·　12 錢",
      btn("兌換", "spendPatrol(12)", false, r.patrolSilver < 12),
    ) +
    row(
      "玉筆金墨 ×5　·　10 錢",
      btn("兌換", "spendPatrol(13)", false, r.patrolSilver < 10),
    );
  body += cityBook
    .map((h) =>
      row(
        '<div class="goodRow">' +
          citySprite(h.i, "relicCity", "waresIcon") +
          "<div><b>" +
          h.relic +
          "</b><br><small>" +
          h.name +
          "　Lv." +
          num(h.lv) +
          "</small></div></div>",
        btn(
          r.capitalSlots[h.i] ? "再換" : "兌換",
          "spendPatrol(" + h.i + ")",
          false,
          p.lv < h.lv || r.patrolSilver < 76,
        ),
      ),
    )
    .join("");
  modal("patrolTrade", "戰功兌換", body, btn("返回", "patrolPanel()", true));
}
function spendPatrol(i) {
  const r = p.r,
    n = i === 12 ? 12 : i === 13 ? 10 : 76;
  if (
    r.patrolSilver < n ||
    !Number.isInteger(i) ||
    i < 0 ||
    i > 13 ||
    (i < 12 && p.lv < cityBook[i].lv)
  )
    return;
  r.patrolSilver -= n;
  r.patrolGear++;
  if (i === 12) r.fineIngot += 5;
  else if (i === 13) r.runeInk += 5;
  else {
    addLoot(townGear(i));
    if (r.autoEquip) wearBest();
  }
  save();
  patrolExchange();
  toast(i < 12 ? cityBook[i].relic : "已放入背囊");
}
