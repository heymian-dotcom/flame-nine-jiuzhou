"use strict";
// A compact persistent strategy world. No NPC actions run while the game is closed.
const states = [
  ["炎", "南火城", "燎原騎", "野外同戰場攻擊 +4%", 40, 75, "#ff9c64"],
  ["霜", "朔雪關", "霜狼衛", "氣血 +7%", 56, 14, "#8be5ff"],
  ["嵐", "雲谷驛", "神風弩", "移速 +8%", 14, 39, "#85f6b7"],
  ["瀧", "濱江府", "滄海軍", "皇鏢基本銅錢 +20%", 83, 68, "#74caff"],
  ["鈞", "太岳州", "重甲軍", "全隊受傷減 5%", 18, 72, "#e5c3fa"],
  ["璃", "蓮安府", "藥王營", "吸血 +2%", 37, 18, "#ffb7d8"],
  ["朔", "大漠城", "踏沙騎", "暴擊機率 +6%", 12, 13, "#f5c173"],
  ["澤", "靈台郡", "遊俠衛", "野外打怪經驗 +8%", 32, 44, "#95f0d5"],
  ["虞", "長歌城", "金羽軍", "戰場盟軍血量 +15%", 79, 23, "#ffdd83"],
  ["珩", "潛龍門", "驚雷營", "技能冷卻時間減 6%", 61, 70, "#e4cdff"],
].map(([name, city, army, gift, x, y, color], i) => ({
  name,
  city,
  army,
  gift,
  x,
  y,
  color,
  i,
}));
const decrees = [
  ["國運", "皇鏢額外加五成基本經驗同銅錢，耐久加兩成。"],
  ["國探", "刺探、搬磚各加一份軍餉同一級經驗。"],
  ["徵兵", "戰場加派十二人，軍士攻擊提升兩成。"],
  ["大祭", "主將同全軍攻血提升一成。"],
];
function nationDefaults() {
  return {
    siegeAgainst: 0,
    origin: 0,
    enemies: 1,
    countryMoves: 0,
    passport: false,
    allyCountry: 0,
    invasion: 0,
    policy: 0,
    policyEnd: 0,
    stateClock: 0,
    newsIndex: 0,
    capitalTreasury: 0,
    palaceMaster: 0,
    nationPower: [680, 765, 590, 645, 736, 554, 802, 496, 622, 565],
    temple: [30, 34, 26, 32, 31, 25, 37, 20, 28, 24],
    exchequer: [60, 89, 52, 70, 86, 55, 94, 58, 63, 72],
    nationalRep: Array(10).fill(0),
    treaties: Array(10).fill(45),
    defeated: Array(10).fill(0),
    protection: Array(10).fill(0),
    stateNews: Array(60).fill(0),
    crowned: Array(10).fill(0),
    vassals: Array(10).fill(0),
    imperialWins: 0,
    imperialTax: 0,
    defenseWins: 0,
    expeditionWins: 0,
    warSupplies: 0,
    sovereignTier: 0,
    joinedDay: 0,
  };
}
function checkNations(r, old) {
  for (const id of ["origin", "enemies"]) r[id] = Math.min(r[id], 9);
  for (const id of ["allyCountry", "invasion", "palaceMaster", "siegeAgainst"])
    r[id] = Math.min(10, r[id]);
  if (r.allyCountry === r.origin + 1) r.allyCountry = 0;
  if (r.invasion === r.origin + 1 || r.invasion === r.allyCountry)
    r.invasion = 0;
  r.sovereignTier = Math.min(2, r.sovereignTier);
  r.policy = Math.min(4, r.policy);
  if (!old.nationalRep) r.nationalRep[0] = Math.min(r.merit, 600);
  if (r.enemies === r.origin || r.enemies === r.allyCountry - 1)
    r.enemies = states.find(
      (a) => a.i !== r.origin && a.i !== r.allyCountry - 1,
    ).i;
  for (const k of [
    "nationPower",
    "temple",
    "exchequer",
    "nationalRep",
    "treaties",
    "defeated",
    "protection",
    "crowned",
    "vassals",
  ])
    r[k] = r[k].slice(0, 10);
  r.nationPower = r.nationPower.map((x) => clamp(x, 200, 4000));
  r.treaties = r.treaties.map((x) => clamp(x, 0, 100));
}
function country(n = p.r.origin) {
  return states[n].name + "國";
}
function foe() {
  return country(p.r.enemies);
}
function myArmy() {
  return states[p.r.origin].name + "軍";
}
function nationRank(i = p.r.origin) {
  return p.r.nationPower.filter((s) => s > p.r.nationPower[i]).length + 1;
}
function edict(i) {
  return (
    i >= 0 && i < 4 && p.r.policy === i + 1 && p.r.policyEnd > p.r.minutes * 60
  );
}
function templeBonus() {
  let r = p.r,
    n = r.temple[r.origin];
  return 0.02 * clamp(Math.floor((n - 25) / 10), 0, 8);
}
function nationalAmp() {
  return (
    1 +
    fortune7().boost/100 +
    templeBonus() +
    (edict(3) ? 0.1 : 0) +
    (p.r.palaceMaster === p.r.origin + 1 ? 0.04 : 0)
  );
}
function office(i = p.r.origin) {
  const r = p.r;
  if (r.crowned[i]) return r.palaceMaster === i + 1 ? "九州皇帝" : "國君";
  const n = r.nationalRep[i];
  return n >= 150 ? "元帥" : n >= 65 ? "將軍" : n >= 20 ? "校尉" : "義勇";
}
function alliesLabel() {
  return p.r.allyCountry ? country(p.r.allyCountry - 1) : "未結盟";
}
function nationBanner() {
  const r = p.r,
    i = r.origin;
  return (
    '<div class="countryBar"><b>' +
    country() +
    " · " +
    office() +
    "</b><span>國力第 " +
    nationRank() +
    "　·　盟國 " +
    alliesLabel() +
    "</span><small>本國聲望 " +
    num(r.nationalRep[i]) +
    "　國庫 " +
    num(r.exchequer[i]) +
    "　軍餉 " +
    num(r.warCash) +
    "</small></div>"
  );
}
const nationActs = [
  "稱臣",
  "盟約",
  "宣戰",
  "移民",
  "敵襲",
  "太廟",
  "繳獲",
  "保衛",
  "爭帝",
  "反攻",
];
function worldNews(code, from, to, value = 0) {
  const r = p.r;
  r.newsIndex++;
  r.stateNews = [
    r.newsIndex,
    code,
    from,
    to,
    Math.floor(value),
    ...r.stateNews.slice(0, 55),
  ];
}
function newsText(code, a, b, n) {
  if (!states[a] || !states[b]) return "";
  const u = country(a),
    v = country(b);
  return (
    [
      v + "戰敗，向" + u + "進貢。",
      u + "同" + v + "締結互助盟約。",
      u + "攻入" + v + "，國力提升 " + n + "。",
      p.name + "由" + u + "遷往" + v + "。",
      u + "集結攻打" + v + "，守軍求援。",
      u + "從" + v + "太廟帶走 " + n + " 塊金磚。",
      u + "截獲" + v + "軍糧，國庫增加 " + n + "。",
      u + "守城成功，擊退" + v + "軍。",
      u + "擊敗" + v + "禁軍，入主皇城。",
      v + "邊防軍反攻，" + u + "撤軍。",
    ][code] || ""
  );
}
function nationNews(all = false) {
  const r = p.r;
  let body = "";
  for (let j = 0; j < (all ? 60 : 15); j += 5) {
    const [id, k, a, b, n] = r.stateNews.slice(j, j + 5);
    if (!id) break;
    const text = newsText(k, a, b, n);
    if (text)
      body +=
        '<div class="bulletin"><span>第 ' + id + " 報</span>" + text + "</div>";
  }
  return (
    body || "<p>十國偵騎已出發。每遊玩四分鐘或打完一場國戰，會有新戰報。</p>"
  );
}
function shiftPower(a, b, amt) {
  const r = p.r;
  r.nationPower[a] = Math.min(4000, r.nationPower[a] + amt);
  r.nationPower[b] = Math.max(200, r.nationPower[b] - Math.ceil(amt * 0.75));
}
function stepPolitics(afterBattle = false) {
  const r = p.r,
    time = Math.floor(r.minutes / 4);
  if (!afterBattle && r.stateClock >= time) return;
  r.stateClock = time;
  const turn = r.newsIndex + 1,
    candidates = states.filter((x) => x.i !== r.origin),
    a = candidates[Math.floor(seaRandom(turn, 27) * 9)].i;
  const b = states.filter((x) => x.i !== a && x.i !== r.origin)[
    Math.floor(seaRandom(turn, 19) * 8)
  ].i;
  if (!r.invasion && turn % 4 === 0 && a !== r.allyCountry - 1) {
    r.invasion = a + 1; alert80(r);
    worldNews(4, a, r.origin);
    note(country(a) + "來犯 · 十國可應戰", "#ffc087");
  } else {
    const lead =
        r.nationPower[a] * rand(0.7, 1.4) > r.nationPower[b] * rand(0.75, 1.33)
          ? a
          : b,
      other = lead === a ? b : a;
    const gain = 6 + (turn % 11);
    shiftPower(lead, other, gain);
    r.exchequer[lead] += 3;
    r.temple[lead] += 1;
    if (r.temple[other] > 10) r.temple[other]--;
    worldNews(2, lead, other, gain);
    if (lead === r.allyCountry - 1) r.exchequer[r.origin] += 3;
  }
}
function crownBonus() {
  const r = p.r;
  return r.palaceMaster === r.origin + 1 && r.imperialTax !== r.day;
}
function nationalCredit(k, n) {
  const value = {
    war: 12,
    siege: 16,
    cart: 4,
    spy: 5,
    brick: 7,
    raid: 6,
    fort: 6,
    defence: 14,
    guildwar: 10,
    familyCart: 9,
    boat: 3,
  }[k];
  if (!value) return;
  const r = p.r,
    home = r.origin,
    opponent =
      bridgeSession?.foe ?? game?.enemy ??
      (W.citadel?.i < 10 ? W.citadel.i : null) ??
      (W.type === "brick" || W.type === "spy" ? W.foreign : null) ??
      r.enemies,
    target =
      opponent === home || opponent === r.allyCountry - 1
        ? r.enemies
        : opponent;
  r.nationalRep[home] += value * n;
  r.exchequer[home] += Math.ceil((value * n) / 2);
  if (k === "cart" || k === "familyCart")
    r.warSupplies += n * (k === "familyCart" ? 4 : 1 + r.convoy);
  if (k === "spy" || k === "brick") {
    if (edict(1)) {
      r.warCash += 1;
      experience(need());
      note("國探令 · 軍餉 +1　經驗 +1 級");
    }
    if (k === "spy") r.warSupplies += 2 * n;
    else {
      const take = Math.min(3 * n, Math.max(0, r.temple[target] - 4));
      r.temple[target] -= take;
      r.temple[home] += take;
      worldNews(5, home, target, take);
      W.bricks = take;
      note(
        "太廟進帳 " +
          take +
          " 磚 · 攻血 +" +
          Math.round(templeBonus() * 100) +
          "%",
      );
    }
  }
  if (k === "raid") {
    r.warSupplies += 4;
    r.exchequer[home] += 8;
    worldNews(6, home, target, 8);
  }
  if (k === "war" || k === "defence") {
    r.warInspire = Math.floor(60 * r.minutes) + 900;
    note("得勝令 · 野外經驗多兩成，持續 15 分鐘");
    const points = (k === "war" ? 15 : 22) + (game?.grand ? 15 : 0);
    shiftPower(home, target, points);
    r.treaties[target] = Math.max(0, r.treaties[target] - 8);
    if (k === "war") {
      r.defeated[target]++;
      worldNews(2, home, target, points);
    } else {
      r.defenseWins++;
      r.invasion = 0;
      worldNews(7, home, target, points);
    }
    if (r.allyCountry) {
      r.nationPower[r.allyCountry - 1] = Math.min(
        4000,
        r.nationPower[r.allyCountry - 1] + 4,
      );
    }
    stepPolitics(true);
  }
}
function nationPanel() {
  today();
  stepPolitics();
  const r = p.r,
    h = r.origin,
    a = states[h],
    b = states[r.enemies];
  const body =
    nationBanner() +
    '<div class="statesMap">' +
    states
      .map(
        (x) =>
          '<button aria-label="' +
          x.name +
          '國" class="statePin ' +
          (x.i === h
            ? "homePin"
            : x.i === b.i
              ? "foePin"
              : r.allyCountry - 1 === x.i
                ? "allyPin"
                : "") +
          '" style="--pin:' +
          x.color +
          ";left:" +
          x.x +
          "%;top:" +
          x.y +
          '%" onclick="nationInfo(' +
          x.i +
          ')"><b>' +
          x.name +
          "</b><small>" +
          (x.i === h
            ? "本國"
            : x.i === b.i
              ? "出征"
              : r.allyCountry === x.i + 1
                ? "盟友"
                : "國力 " + r.nationPower[x.i]) +
          "</small></button>",
      )
      .join("") +
    '<button class="palacePin" onclick="thronePanel()">皇城</button></div>' +
    '<div class="smallLine">' +
    btn("國家大事", "courtPanel()") +
    btn("太廟", "templePanel()") +
    btn("幫會", "clanPanel()") +
    btn("爭帝", "thronePanel()") +
    "</div>" +
    (r.invasion
      ? row(
          "<b>" + country(r.invasion - 1) + "來犯</b>　·　守住王都",
          btn("守城", "enterBridge(1)", true),
        )
      : "") +
    row(
      "<b>目標　" +
        foe() +
        " · " +
        b.city +
        "</b><br><small>點地圖上嘅國家，可以宣戰、結盟、移民。</small>",
      btn("出兵", "warCouncil()", true),
    ) +
    theaterLine() +
    cityLink() +
    "<h3>十國風雲</h3>" +
    nationNews() +
    row(
      "每四分鐘推演一次，離線期間唔會失城。",
      btn("戰報", "nationalReports()"),
    );
  modal(
    "nations",
    "十國天下",
    body,
    btn("敵境", "worldPanel('border')") +
      btn("三橋國戰", "standardHub()") +
      btn("戰事", "warCouncil()", true),
  );
}
function nationalReports() {
  let body =
    "<h3>國力榜</h3>" +
    states
      .slice()
      .sort((a, b) => p.r.nationPower[b.i] - p.r.nationPower[a.i])
      .map((s, i) =>
        row(
          i +
            1 +
            "　" +
            country(s.i) +
            " · " +
            num(p.r.nationPower[s.i]) +
            "<br><small>太廟 " +
            num(p.r.temple[s.i]) +
            "　國庫 " +
            num(p.r.exchequer[s.i]) +
            "</small>",
          btn("詳情", "nationInfo(" + s.i + ")"),
        ),
      )
      .join("") +
    "<h3>最近十二份戰報</h3>" +
    nationNews(true);
  modal("reports", "邊關塘報", body, btn("天下圖", "nationPanel()", true));
}

function nationInfo(i) {
  const r = p.r,
    a = states[i],
    home = i === r.origin,
    allied = i + 1 === r.allyCountry;
  const friend = r.treaties[i],
    cost = r.passport ? 35000 : 0;
  let body =
    nationBanner() +
    row("<b>" + a.city + "　·　" + a.army + "</b>", "國力第 " + nationRank(i)) +
    row(
      "<b>入城行動</b><br><small>" +
        (cityFriendly(i) ? "送信、修太廟、救人" : "刺探、搬磚、燒糧、尋寶") +
        "</small>",
      btn("入城", "cityDetails(" + i + ")", true),
    ) +
    row("國家專長", a.gift) +
    row("太廟 " + r.temple[i] + " 磚", "國庫 " + r.exchequer[i]) +
    row("本地官職　" + office(i), "聲望 " + r.nationalRep[i]) +
    (nationRank(i) >= 8
      ? "<p>弱國扶持 · 打怪經驗額外增加 12%，可跨國力結盟。</p>"
      : "");
  if (!home)
    body +=
      row(
        "邦交　" +
          friend +
          " / 100<br><small>贈送一萬銅錢，友好度 +20。</small>",
        btn(
          "贈禮",
          "giftNation(" + i + ")",
          false,
          friend >= 100 || p.cash < 10000,
        ),
      ) +
      row(
        (allied ? "盟友　·　出戰會派援軍" : "結盟需要友好度 60") +
          "<br><small>國力頭三嘅國家唔可以互相結盟。</small>",
        btn(
          allied ? "解盟" : "結盟",
          "treaty(" + i + ")",
          false,
          !allied && !canTreaty(i),
        ),
      ) +
      row(
        "移民　·　" +
          (cost ? num(cost) + " 銅錢" : "首次免費") +
          "<br><small>保留等級、裝備、軍功同家族。官職跟國家記錄。</small>",
        btn("遷入", "migrate(" + i + ")", false, p.cash < cost),
      )+row("叛國投敵 · 舊國會出兵追擊",btn("叛國","betray7("+i+")"));
  else body += row("本國兵力同政令", btn("國家大事", "courtPanel()"));
  modal(
    "nationInfo",
    country(i) + " · " + a.city,
    body,
    btn("天下圖", "nationPanel()") +
      btn("國力榜", "nationalReports()") +
      (home
        ? btn("戰事", "warCouncil()", true)
        : btn("定為目標", "targetState(" + i + ")", true, allied)),
  );
}
function canTreaty(i) {
  const r = p.r;
  return (
    i !== r.origin &&
    r.treaties[i] >= 60 &&
    !(nationRank(i) < 4 && nationRank() < 4)
  );
}
async function treaty(i) {
  const r = p.r;
  if (i === r.origin) return;
  if (r.siegePart && r.siegeAgainst === i + 1)
    return toast("會戰期間唔可以同對手結盟");
  if (r.allyCountry === i + 1) r.allyCountry = 0;
  else {
    if (!canTreaty(i)) return;
    if (
      r.allyCountry &&
      !await ask80(
        "改為聯同" +
          country(i) +
          "，會解除同" +
          alliesLabel() +
          "嘅舊約。確定？",
      )
    )
      return;
    r.allyCountry = i + 1;
    if (r.invasion === r.allyCountry) r.invasion = 0;
    if (r.enemies === i)
      r.enemies = states.find((s) => s.i !== i && s.i !== r.origin).i;
    worldNews(1, r.origin, i);
  }
  save();
  nationInfo(i);
}
function giftNation(i) {
  const r = p.r;
  if (i === r.origin || r.treaties[i] >= 100 || p.cash < 10000) return;
  p.cash -= 10000;
  r.treaties[i] = Math.min(100, r.treaties[i] + 20);
  save();
  nationInfo(i);
}
async function migrate(i) {
  const r = p.r,
    cost = r.passport ? 35000 : 0;
  if (!states[i] || r.origin === i || p.cash < cost) return;
  if (!["town", "wild"].includes(W.type) || game)
    return toast("先完成目前活動，返到村或者獵場再移民");
  if (
    !await ask80(
      "移居" +
        country(i) +
        "，" +
        (cost ? "需要 35,000 銅錢，" : "首次免費，") +
        "原有盟約同國令會解除。保留兩地聲望。確定？",
    )
  )
    return;
  if (r.siegePart && r.siegeAgainst === i + 1)
    return toast("先打完進行中嘅王城會戰");
  p.cash -= cost;
  worldNews(3, r.origin, i);
  r.enemies = r.origin;
  r.origin = i;
  r.allyCountry = r.invasion = r.policy = 0;
  r.countryMoves++;
  r.passport = true;
  r.joinedDay = dayKey();
  save();
  render();
  nationPanel();
  toast("已遷入" + country(i) + " · " + states[i].gift);
}
function targetState(i) {
  const r = p.r;
  if (!states[i] || r.origin === i || r.allyCountry === i + 1) return;
  r.enemies = i;
  save();
  warCouncil();
}
function canCrown() {
  const r = p.r;
  return (
    r.nationalRep[r.origin] >= 150 &&
    (r.expeditionWins > 0 || r.siegeWins > 0 || r.hold.some(Boolean))
  );
}
function courtPanel() {
  const r = p.r,
    i = r.origin,
    king = r.crowned[i],
    amt = r.nationalRep[i];
  let body =
    nationBanner() +
    row("六族選王 · 贏得 55 票亦可登基",btn("家族選王","familyCouncil7()"))+
    row(
      "官階 · " +
        office() +
        "<br><small>校尉 20　將軍 65　元帥 150 聲望</small>",
      btn(
        king ? "已登基" : "登基",
        "claimCrown()",
        true,
        !!king || !canCrown(),
      ),
    ) +
    "<p>打國戰、護鏢、搬磚、刺探都可以升官。成為元帥後，打贏一場遠征、會戰或者佔領一座城就可以登基。</p>" +
    row(
      "捐十萬銅錢充實國庫 +20",
      btn("捐助", "giftCourt()", false, p.cash < 100000),
    ) +
    "<h3>國令　·　每次消耗 20 國庫</h3><p>校尉可以發佈國運同國探，將軍可以徵兵，國君先可以大祭。國令維持 20 分鐘遊玩時間，同時只可以有一條生效。</p>" +
    decrees
      .map(([name, what], k) =>
        row(
          "<b>" + name + "令</b><br><small>" + what + "</small>",
          btn(
            edict(k)
              ? "餘 " + Math.ceil((r.policyEnd - r.minutes * 60) / 60) + " 分"
              : "發令",
            "issueDecree(" + k + ")",
            edict(k),
            edict(k) ||
              r.exchequer[i] < 20 ||
              amt < [20, 20, 65, 150][k] ||
              (k === 3 && !king),
          ),
        ),
      )
      .join("");
  modal(
    "court",
    "國家大事",
    body,
    btn("天下圖", "nationPanel()") +
      btn("太廟", "templePanel()") +
      btn("皇城爭帝", "thronePanel()", true),
  );
}
function claimCrown() {
  const r = p.r;
  if (!canCrown() || r.crowned[r.origin]) return;
  r.crowned[r.origin] = 1;
  r.exchequer[r.origin] += 40;
  r.warCash += 18;
  save();
  courtPanel();
  toast("登基為" + country() + "之君　·　軍餉 +18");
}
function giftCourt() {
  if (p.cash < 100000) return;
  p.cash -= 100000;
  p.r.exchequer[p.r.origin] += 20;
  save();
  courtPanel();
}
async function issueDecree(i) {
  const r = p.r,
    home = r.origin;
  if (
    !decrees[i] ||
    edict(i) ||
    r.exchequer[home] < 20 ||
    r.nationalRep[home] < [20, 20, 65, 150][i] ||
    (i === 3 && !r.crowned[home])
  )
    return;
  if (
    edict(r.policy - 1) &&
    !await ask80("以「" + decrees[i][0] + "」取代原有國令？")
  )
    return;
  r.exchequer[home] -= 20;
  r.policy = i + 1;
  r.policyEnd = Math.floor(60 * r.minutes) + 1200;
  save();
  courtPanel();
}
function templePanel() {
  const r = p.r,
    i = r.origin,
    b = r.temple[i],
    target = r.enemies;
  let body =
    nationBanner() +
    '<div class="templePlate"><b>' +
    country() +
    "太廟</b><span>" +
    num(b) +
    " 塊金磚　·　攻血 +" +
    Math.round(templeBonus() * 100) +
    "%</span></div>" +
    "<p>每次潛入敵境可以偷運三塊金磚返國。太廟由 35 塊起，每十塊金磚額外提升攻血 2%，最高 16%。國戰同野外一齊生效。敵國至少保留四塊金磚。</p>" +
    row(
      foe() + "太廟　" + r.temple[target] + " 塊",
      btn("轉目標", "nationPanel()"),
    ) +
    row(
      "開採 12 晶礦，撥 6 國庫築磚 +2",
      btn("築磚", "buildTemple()", false, r.ore < 12 || r.exchequer[i] < 6),
    );
  modal(
    "temple",
    "太廟爭奪",
    body,
    btn("天下圖", "nationPanel()") +
      btn("國探令", "courtPanel()") +
      btn("搬磚", "enterEvent('brick')", true),
  );
}
function buildTemple() {
  const r = p.r,
    i = r.origin;
  if (r.ore < 12 || r.exchequer[i] < 6) return;
  r.ore -= 12;
  r.exchequer[i] -= 6;
  r.temple[i] += 2;
  save();
  templePanel();
}
function countConquered() {
  return p.r.vassals.filter((n, i) => n === p.r.origin + 1 && i !== p.r.origin)
    .length;
}
function emperorReady() {
  return !!p.r.crowned[p.r.origin] && countConquered() >= 3;
}
function thronePanel() {
  const r = p.r;
  let body =
    '<div class="bannerField" style="--bg:' +
    artURL("court0") +
    '"><b>九州皇城</b><span>' +
    (r.palaceMaster ? country(r.palaceMaster - 1) + "主政" : "帝位懸空") +
    "</span></div>" +
    row("登基　·　" + office(), btn("朝堂", "courtPanel()")) +
    row(
      "遠征降服三國　" + countConquered() + " / 3",
      btn("揀目標", "nationPanel()"),
    ) +
    "<p>以國君身份喺十國遠征打低三個唔同國家，再去皇城守住龍座。皇帝所屬國家全員攻血 +4%，每日可額外收一次貢品。</p>" +
    row(
      "累計稱帝 " + num(r.imperialWins) + " 次　·　今日貢品",
      btn("收取", "collectTax()", true, !crownBonus()),
    );
  modal(
    "palace",
    "皇城爭帝",
    body,
    btn("天下圖", "nationPanel()") +
      btn("遠征", "warCouncil()") +
      btn("爭帝", "launchGrand(2)", true, !emperorReady()),
  );
}
function collectTax() {
  if (!crownBonus()) return;
  const r = p.r;
  r.imperialTax = r.day;
  r.warCash += 10;
  r.tigers += 4;
  grant(250000, 158, 36, 1);
  thronePanel();
}
