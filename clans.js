"use strict";
// 家族跟住角色。佢所屬嘅幫會先擁有城池，同一城每日只可收稅一次。
const alliances = [
  ["赤焰盟", "軍械世家，戰車射擊快兩成。"],
  ["飛鴻社", "漕運商幫，家族鏢車速度加兩成，沿途有斥候。"],
  ["穹山閣", "鎮守險隘，城稅多兩成，王都守城時城樓減傷三成。"],
];
const clanCities = [
  ["歸雁關", "白鷺灘", "road", "騎兵頻頻由後方包抄。", "ore", 8, "晶礦"],
  [
    "萬刃堡",
    "斬鐵城",
    "citadel",
    "重甲守衛血量提升五成。",
    "shards",
    6,
    "赤晶",
  ],
  [
    "龍牙港",
    "滄江口",
    "outpost",
    "軍械庫外有箭雨，離開藍色圈。",
    "book",
    5,
    "秘笈",
  ],
  ["流沙寨", "大漠戈壁", "sand", "風沙令我軍射程縮短。", "timber", 10, "木料"],
  [
    "瑤光臺",
    "雪峰",
    "ice",
    "大雪減慢行軍速度，每奪一庫有兩名敵將出戰。",
    "gem",
    8,
    "寶石",
  ],
  [
    "丹陽城",
    "赤焰谷",
    "fire",
    "敵將身懷火種，地上會有火圈。",
    "tigers",
    4,
    "虎符",
  ],
];
const siegeWorkshop = [
  ["鑄甲", "戰車同家族鏢車增加耐久。"],
  ["連弩", "提高火力，每三級多射一個目標。"],
  ["飛輪", "提高戰車、家族鏢車速度同連弩射程。"],
];
function clanDefaults() {
  return {
    clan: 0,
    formerClan: 0,
    clanService: [0, 0, 0],
    cityOwners: [2, 3, 1, 2, 3, 1],
    cityPaid: Array(6).fill(0),
    cityDefence: Array(6).fill(0),
    chariot: [0, 0, 0],
    takeChariot: true,
    clanCarts: 0,
    countyWins: 0,
    convoyLong: 0,
  };
}
function readClan(r) {
  r.clan = Math.min(3, r.clan);
  r.formerClan = Math.min(3, r.formerClan);
  for (let [k, n, m] of [
    ["clanService", 3, 1e10],
    ["cityOwners", 6, 3],
    ["cityPaid", 6, 1e11],
    ["cityDefence", 6, 6],
    ["chariot", 3, 12],
  ])
    r[k] = r[k].slice(0, n).map((v) => Math.min(v, m));
  if (!r.guild) r.clan = 0;
  if (!r.chariot[0]) r.chariot.fill(0);
}
function clanOfficer() {
  const r = p.r,
    n = r.clanService[r.clan - 1];
  return n >= 2000
    ? "幫主"
    : n >= 950
      ? "副幫主"
      : n >= 360
        ? "堂主"
        : n >= 135
          ? "護法"
          : "幫眾";
}
function clanPanel() {
  today();
  const r = p.r,
    c = r.clan;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("estate") +
    '"><b>' +
    (c ? alliances[c - 1][0] + " · " + clanOfficer() : "幫會聚義") +
    "</b><span>炎武堂 Lv." +
    r.guild +
    "　家族貢獻 " +
    num(r.contribution) +
    "　木料 " +
    num(r.timber) +
    "</span></div>";
  body +=
    row(
      "<b>家族護鏢</b>　押送五波<br><small>鏢車完好可額外領木料，每趟有軍餉。</small>",
      r.guild
        ? btn("開始", "launchGrand(4)", true)
        : btn("創立家族", "worldPanel('guild')", true),
    ) +
    row(
      "<b>家族戰車</b>　" +
        (r.chariot[0]
          ? "甲 " +
            r.chariot[0] +
            " · 弩 " +
            r.chariot[1] +
            " · 輪 " +
            r.chariot[2]
          : "可跟隊出征、奪城同押鏢"),
      btn("工坊", "workshopPanel()"),
    ) +
    row("組隊、培養副將、學習小隊陣法", btn("軍校", "academy()"));
  if (!c) {
    body +=
      "<h3>帶領家族入幫</h3><p>三個幫會各有領地。入幫可攻城、收稅、捐獻。離開後保留家族同已累積嘅幫功。</p>";
    body += alliances
      .map(([n, t], i) =>
        row(
          "<b>" +
            n +
            "</b>　領地 " +
            r.cityOwners.filter((o) => o === i + 1).length +
            "<br><small>" +
            t +
            "</small>",
          btn("加入", "joinClan(" + (i + 1) + ")", true),
        ),
      )
      .join("");
  } else {
    const gain = r.clanService[c - 1],
      threshold = [135, 360, 950, 2000].find((t) => t > gain);
    body +=
      row(
        "<b>幫功 " +
          num(gain) +
          (threshold ? " / " + threshold : " · 號令全幫") +
          "</b>　領地 " +
          r.cityOwners.filter((x) => x === c).length +
          "/6<br><small>" +
          alliances[c - 1][1] +
          "</small>",
        btn("捐獻", "clanDonate()"),
      ) +
      "<h3>領地爭奪 · " +
      ranks[r.sovereignTier] +
      '</h3><div class="smallLine">' +
      ranks
        .map((n, i) =>
          btn(
            n,
            "p.r.sovereignTier=" + i + ";save();clanPanel()",
            r.sovereignTier === i,
          ),
        )
        .join("") +
      "</div>";
    body += clanCities
      .map(([name, loc, art, rule, key, n, material], i) => {
        const ours = r.cityOwners[i] === c;
        return row(
          "<b>" +
            name +
            "</b> · " +
            (ours
              ? "我方 " + r.cityDefence[i] + " 階"
              : alliances[r.cityOwners[i] - 1]?.[0] || "無主") +
            "<br><small>" +
            (ours
              ? r.cityPaid[i] === r.day
                ? "今日已領"
                : "今日可領 " + material + "同銅錢"
              : rule) +
            "</small>",
          btn(
            ours ? "城務" : "奪城",
            "cityPanel(" + i + ")",
            ours && r.cityPaid[i] !== r.day,
          ),
        );
      })
      .join("");
    body += row("離幫後仍保留原有家族同幫功。", btn("離幫", "quitClan()"));
  }
  modal(
    "clan",
    "家族與幫會",
    body,
    btn("家族", "worldPanel('guild')") +
      btn("聯賽", "familyPanel()") +
      btn("十國戰事", "warCouncil()"),
  );
}
async function joinClan(c) {
  const r = p.r;
  if (c < 1 || c > 3 || r.clan) return;
  if (!r.guild) {
    worldPanel("guild");
    return toast("要先創立家族。炎武堂創立費 2,500 銅錢");
  }
  if (r.formerClan !== 0 && r.formerClan !== c && p.cash < 40000)
    return toast("轉幫需要 40,000 銅錢");
  if (r.formerClan && r.formerClan !== c) {
    if (!await ask80("轉到" + alliances[c - 1][0] + "要 40,000 銅錢。確定轉幫？"))
      return;
    p.cash -= 40000;
  }
  r.clan = c;
  r.formerClan = c;
  save();
  clanPanel();
}
async function quitClan() {
  if (
    !p.r.clan ||
    !await ask80("確定離開幫會？重返原幫免費，轉幫費用係 40,000 銅錢。")
  )
    return;
  p.r.clan = 0;
  save();
  clanPanel();
}
function clanDonate(pay = false) {
  const r = p.r;
  if (!r.clan) return;
  if (pay) {
    if (p.cash < 25000 || r.ore < 2)
      return toast("捐獻需要 25,000 銅錢同兩塊晶礦");
    r.ore -= 2;
    p.cash -= 25000;
    r.clanService[r.clan - 1] += 40;
    r.contribution += 8;
    r.timber += 2;
    save();
  }
  modal(
    "clanDonate",
    "幫會 · 捐獻",
    "<p>每次捐獻獲得 40 幫功、8 家族貢獻同兩份木料。護鏢每次賺 40 幫功，奪城每次 90 幫功。</p>" +
      row(
        "目前 " + clanOfficer() + "　幫功 " + num(r.clanService[r.clan - 1]),
        "木料 " + r.timber,
      ) +
      row("銅錢 " + num(p.cash), "晶礦 " + num(r.ore)) +
      "<p>135 護法、360 堂主、950 副幫主、2,000 幫主。堂主以上可以提升城防四至六階，副幫主以上城稅額外加一成，幫主開戰多 10 名親衛。</p>",
    btn("返回", "clanPanel()") +
      btn("捐 25,000 錢同 2 礦", "clanDonate(true)", true),
  );
}
function cityTax(i) {
  const r = p.r,
    n = clanCities[i],
    step =
      1 +
      0.25 * r.cityDefence[i] +
      (r.clan === 3 ? 0.2 : 0) +
      (r.clanService[r.clan - 1] >= 950 ? 0.1 : 0);
  return [Math.floor(n[5] * step), Math.round(18000 * step)];
}
function cityPanel(i) {
  const r = p.r,
    c = clanCities[i];
  if (!r.clan || !c) return clanPanel();
  const [name, land, art, rule, key, n, res] = c,
    hold = r.cityOwners[i] === r.clan,
    l = r.cityDefence[i],
    [q, cash] = cityTax(i);
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL(art) +
    '"><b>' +
    name +
    " · " +
    land +
    "</b><span>" +
    (alliances[r.cityOwners[i] - 1]?.[0]||"無主") +
    "　·　守城 " +
    l +
    " 階</span></div>" +
    row("十國戰圖 · "+reportSeat80("cityOwners",i),seatLink80(r,"cityOwners",i))+
    row("每日可收 " + res + " × " + q, "銅錢 " + num(cash)) +
    "<p>要拆兩座軍械庫，再斬守城主將。<br>" +
    rule +
    "</p>";
  if (hold) {
    body +=
      row(
        "城防每級增加 25% 基本城稅。<br><small>升級用 " +
          (l + 1) * 4 +
          " 木料、" +
          (l + 1) * 3 +
          " 家族貢獻。現有木料 " +
          num(r.timber) +
          "。</small>",
        btn(l === 6 ? "已滿" : "加固", "fortifyCity(" + i + ")", false, l >= 6),
      ) + "<p>可打演練賺取幫功同戰利品。城稅每日只可領一次。</p>";
  }
  modal(
    "clanCity",
    hold ? "城務" : "幫會奪城",
    body,
    btn("幫會", "clanPanel()") +
      (hold
        ? btn(
            r.cityPaid[i] === r.day ? "已領" : "收稅",
            "levyCity(" + i + ")",
            true,
            r.cityPaid[i] === r.day,
          )
        : "") +
      btn(hold ? "演練" : "進攻", "launchGrand(3," + i + ")", !hold),
  );
}
function levyCity(i) {
  today();
  const r = p.r,
    c = clanCities[i];
  if (!c || !r.clan || r.cityOwners[i] !== r.clan || r.cityPaid[i] === r.day)
    return;
  let [q, cash] = cityTax(i);
  r.cityPaid[i] = r.day;
  p.cash += cash;
  r[c[4]] += q;
  save();
  cityPanel(i);
  toast("收稅 · " + cash + " 銅錢，" + c[6] + " +" + q);
}
function fortifyCity(i) {
  const r = p.r,
    l = r.cityDefence[i] + 1;
  if (!r.clan || r.cityOwners[i] !== r.clan || l > 6) return;
  if (l > 3 && r.clanService[r.clan - 1] < 360)
    return toast("升到堂主先可以加固四階以上");
  if (r.timber < l * 4 || r.contribution < l * 3)
    return toast("木料或貢獻不足");
  r.timber -= 4 * l;
  r.contribution -= 3 * l;
  r.cityDefence[i] = l;
  save();
  cityPanel(i);
}
function workshopPanel() {
  const r = p.r,
    b = r.chariot;
  modal(
    "workshop",
    "家族戰車",
    '<div class="bannerField" style="--bg:' +
      artURL("outpost") +
      '"><b>炎武堂 · 神機營</b><span>木料 ' +
      num(r.timber) +
      "　·　晶礦 " +
      num(r.ore) +
      "　·　銅錢 " +
      num(p.cash) +
      "</span></div>" +
      "<p>先鑄甲製造戰車。出動時會跟住主將或鏢車，用連弩掃射。十國戰事可用，打壞咗下場自動修復。</p>" +
      siegeWorkshop
        .map(([n, t], i) => {
          const l = b[i],
            need = l + 1;
          return row(
            "<b>" +
              n +
              " " +
              l +
              "/12</b>　" +
              t +
              "<br><small>木料 " +
              need * 2 +
              "　·　銅錢 " +
              num(need * 5000) +
              "</small>",
            btn(
              l >= 12 ? "已滿" : !l && !i ? "製造" : "改良",
              "upgradeCart(" + i + ")",
              l < 12,
              l >= 12,
            ),
          );
        })
        .join("") +
      row(
        "派戰車同行",
        btn(
          r.takeChariot ? "已啟用" : "已關閉",
          "p.r.takeChariot=!p.r.takeChariot;save();workshopPanel()",
        ),
      ) +
      row("木工 · 兩塊晶礦換三份木料", btn("開工", "craftWood()")),
    btn("幫會", "clanPanel()") +
      btn("商城", "mall(2)") +
      btn("開鏢", "launchGrand(4)", true, !r.guild),
  );
}
function upgradeCart(i) {
  const r = p.r,
    n = r.chariot[i] + 1;
  if (!r.guild) return toast("先創立家族");
  if (i && !r.chariot[0]) return toast("先鑄甲整好第一架戰車");
  if (n > 12 || r.timber < n * 2 || p.cash < n * 5000)
    return toast("木料或銅錢不足");
  r.chariot[i] = n;
  r.timber -= n * 2;
  p.cash -= n * 5000;
  save();
  workshopPanel();
}
function craftWood() {
  const r = p.r;
  if (r.ore < 2) return toast("晶礦不足，去野外開礦或去商城入貨");
  r.ore -= 2;
  r.timber += 3;
  record("craft");
  save();
  workshopPanel();
}
function clanPayout(d) {
  const r = p.r;
  if (d.kind === 4) {
    r.clanCarts++;
    let q = game.cart.hp > game.cart.max * 0.7 ? 8 : 4;
    r.timber += q;
    if (r.clan) r.clanService[r.clan - 1] += 40;
    return "順利抵達　·　木料 +" + q + (r.clan ? "　·　幫功 +40" : "");
  }
  const t = d.town;
  const owned = r.cityOwners[t] === r.clan;
  r.countyWins++;
  setFlag80(r,"cityOwners",t,r.clan);
  r.clanService[r.clan - 1] += 90;
  r.timber += 4;
  return (
    (owned ? "演練成功" : "奪得" + clanCities[t][0]) +
    "　·　幫功 +90　·　木料 +4"
  );
}
function deployWarCart(g) {
  const r = p.r,
    b = r.chariot,
    d = g.grand;
  if (r.clan && r.clanService[r.clan - 1] >= 2000) grandArmy(0, 10, 262);
  if (d.kind === 3 && d.town === 4) g.hero.v *= 0.72;
  if (d.kind === 4 && r.clan === 2) {
    g.cart.v *= 1.2;
    grandArmy(0, 8, 339);
  }
  if (!r.guild || !r.takeChariot || !b[0]) return;
  const c = (d.truck = soldier(
    0,
    4,
    g.hero.x - 83,
    460,
    d.unit * (54 + b[0] * 15),
    d.unit * (0.96 + b[1] * 0.26),
    103 + 10 * b[2],
  ));
  c.engine = 1;
  c.truck = true;
  c.range = 361 + b[2] * 10;
  c.cd = 0.3;
}
function chariotStep(g, c, dt) {
  let anchor = g.cart || g.hero;
  const goal = {
    x: clamp(anchor.x + (g.cart ? 96 : -100), 78, 1160),
    y: clamp(anchor.y + 76, 201, 570),
  };
  if (distance(c, goal) > 26) move(c, goal.x, goal.y, dt);
  if (c.cd > 0) return;
  const foes = g.units
    .filter((m) => m.side && m.hp > 0 && distance(m, c) < c.range)
    .sort((a, b) => distance(a, anchor) - distance(b, anchor))
    .slice(0, 3 + Math.floor(p.r.chariot[1] / 3));
  if (!foes.length) return;
  c.cd = p.r.clan === 1 ? 1 : 1.2;
  c.swing = 0.17;
  for (const foe of foes) {
    fx("arrow", c, { tx: foe.x, ty: foe.y }, 0.19);
    hit(foe, c.atk);
  }
}
function cityTurn(g, dt) {
  const d = g.grand,
    t = d.town;
  if (t !== 2 && t !== 5) return;
  if (d.barrage) {
    const a = d.barrage;
    a.wait -= dt;
    if (a.wait <= 0) {
      for (const u of g.units)
        if (!u.side && distance(u, a) < 118)
          hit(u, d.unit * (t === 5 ? 2.2 : 1.7));
      fx("ring", a, { r: 132, c: t === 5 ? "#ff6d30" : "#73d4ff" }, 0.5);
      d.barrage = null;
    }
  }
  if (g.t >= d.timed && !d.barrage) {
    d.barrage = { x: g.hero.x, y: g.hero.y, wait: 2.1 };
    d.timed = g.t + (t === 5 ? 4 : 5.3);
  }
}
function cityWeather(d) {
  let a = d.barrage;
  if (!a) return;
  let fire = d.town === 5;
  ellipse(
    a.x,
    a.y,
    118,
    95,
    fire ? "#fe541639" : "#39a1de40",
    fire ? "#fdb878" : "#9bd8ff",
    4,
  );
  ellipse(
    a.x,
    a.y,
    (118 * a.wait) / 2.1,
    (95 * a.wait) / 2.1,
    null,
    "#ffc976",
    3,
  );
  word(fire ? "火陣" : "箭雨", a.x, a.y + 68, 20);
}
