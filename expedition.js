"use strict";
// A run contains twelve regions, each with three encounters. The start of each
// wave is a checkpoint, independent of the dungeon and open-world saves.
const marchLands = [
  [
    "竹海烽煙",
    "meadow",
    "東南村落入夜後接連失火。循住山道上嘅獸爪印，追查火頭。",
  ],
  ["落葉長堤", "road", "難民擠滿官道，最後一班渡船尚未離岸。"],
  ["孤軍破陣", "field", "前鋒軍三日無音訊。營門插住兩支相同嘅黑旗。"],
  ["斷橋殘夢", "marsh", "敵人毀掉吊橋。入夜之後，水面竟然浮起一排燈籠。"],
  ["帝陵驚變", "crypt", "長明燈指住地宮入口，一班守墓人守喺門外。"],
  ["落日荒城", "sand", "玉門之外，舊王朝嘅金器散落一地，沙底傳出軍號。"],
  ["長夜冰原", "ice", "大雪封山。搵返去北境探路嘅斥候，帶佢哋落山。"],
  ["雪關告急", "outpost", "軍中出現內應，敵人已經摸到我軍糧倉。"],
  ["赤焰圍城", "fire", "城樓起火，兵馬分成三路，逐戶救出被困百姓。"],
  ["古都灰燼", "ruins", "地火撕開古都，露出一座埋藏千年嘅銅門。"],
  ["問劍雲端", "sky", "踏過銅門，黑旗插遍天闕。背後只剩一道石階。"],
  [
    "萬里歸心",
    "village",
    "最後一支敵軍已經潛入故里。趕返桃溪村，守住身後嘅萬家燈火。",
  ],
];
const waves = [
  ["先鋒", "突進騎兵會衝向你最後位置"],
  ["箭陣", "外圍弓手同時放箭，注意腳下紅圈"],
  ["招魂", "優先擊退召魂師，截斷敵人增援"],
  ["鐵壁", "破盾攻擊，先斬旗兵解除全軍減傷"],
  ["飛騎", "騎兵同弓手會交替追擊"],
  ["主將", "擊破親兵，避開首領蓄力重擊"],
];
const marchRoutes = [
  ["突襲斬將", "白虎", "打破護衛陣，逢雙數波迎戰首領。"],
  ["守衛烽臺", "碧蛟", "守住中間烽臺，企近烽臺可以修復耐久。"],
  ["追截寶賊", "朱雀", "優先攔截向東逃跑嘅寶賊，每隻額外掉落元寶。"],
];
const seals = [
  ["破軍", "攻擊增加 12%"],
  ["重甲", "受到嘅傷害降低 8%，最多降低六成"],
  ["奔雷", "每隔六秒電擊附近四個敵人"],
  ["回春", "擊殺回復最大氣血 1%"],
  ["風行", "技能冷卻縮短 6%，最多縮短一半"],
  ["連弩", "每三秒向首領或最近敵人連射兩箭"],
  ["戰旗", "每波開場獲得四秒護盾"],
  ["天火", "每九秒對全場敵人造成範圍傷害"],
  ["聚寶", "殺怪額外獲得 16% 經驗"],
];
const soulCards = [
  ["白虎", "裂山", "向首領或最近敵人連擊三次", 0, "#ffcd77"],
  ["碧蛟", "潮生", "回復氣血，暫時獲得護盾", 3, "#70fce0"],
  ["朱雀", "燎原", "焚燒附近大範圍敵人", 5, "#ff946b"],
];
const marchRegion = () => Math.floor(p.r.expStage / 3);
const onMarch = () => W.type === "march" && !W.clear;
function marchModifier(index) {
  const r = p.r;
  return [0, 1, 2, 4, 6][
    ((r.expSeed || dayKey()) + r.expStage * 3 + r.expCycle * 7 + index * 2) % 5
  ];
}
function marchWeather(i) {
  return [...rites, "靈龍援護"][marchModifier(i)];
}
function marchChoices() {
  const r = p.r;
  let j = (r.expSeed + r.expStage * 5 + r.expCycle) % 9;
  return [j, (j + 2 + (r.expStage % 2)) % 9, (j + 5 + (r.expStage % 3)) % 9];
}
function tacticsList() {
  let r = p.r;
  return (
    '<div class="marchTags">' +
    seals
      .map(([name, desc], i) =>
        r.expTactic[i]
          ? '<span title="' +
            desc +
            '">' +
            name +
            " ×" +
            r.expTactic[i] +
            "</span>"
          : "",
      )
      .join("") +
    "</div>"
  );
}
function marchPanel() {
  today();
  const r = p.r;
  let region = marchRegion(),
    [title, map, story] = marchLands[region];
  let intro =
    '<div class="marchScene" style="--scene:var(--' +
    map +
    ",url(" +
    map +
    '.webp))"><small>第 ' +
    (r.expCycle + 1) +
    " 輪　｜　第 " +
    (region + 1) +
    "/12 地</small><b>" +
    title +
    "</b><span>" +
    story +
    "</span></div>";
  let route =
    '<div class="marchSteps">' +
    marchLands
      .map(
        ([n], i) =>
          '<i title="' +
          n +
          '" class="' +
          (i < region ? "done" : i === region ? "active" : "") +
          '">' +
          (i + 1) +
          "</i>",
      )
      .join("") +
    "</div>";
  let summary =
    "<center>第 " +
    (r.expStage + 1) +
    " / 36 關　·　第 " +
    (r.expWave + 1) +
    " / 6 波　·　今日攻破 " +
    r.expDaily +
    " 關</center>";
  if (r.expPick) {
    let picks = marchChoices()
      .map((i) =>
        row(
          "<b>" +
            seals[i][0] +
            "　" +
            (r.expTactic[i] || 0) +
            " → " +
            (r.expTactic[i] + 1) +
            "</b><br><small>" +
            seals[i][1] +
            "</small>",
          btn("選用", "chooseTactic(" + i + ")", true),
        ),
      )
      .join("");
    return modal(
      "marchPick",
      "挑選戰策",
      summary +
        picks +
        "<p>效果可以累加，今輪遠征結束後重置。</p>" +
        tacticsList(),
      btn("稍後再揀", "closePanel()"),
    );
  }
  let content = intro + route + summary;
  if (!r.expRoute) {
    content +=
      '<div class="rank">' +
      ranks
        .map((s, i) => btn(s, "setMarchTier(" + i + ")", i === r.expTier))
        .join("") +
      "</div>";
    for (let i = 0; i < 3; i++) {
      let [name, soul, desc] = marchRoutes[i];
      content += row(
        "<b>" +
          name +
          "</b>　" +
          soul +
          "魂玉 ×" +
          (4 + 2 * r.expTier) +
          "<br><small>" +
          marchWeather(i) +
          " · " +
          desc +
          "</small>",
        btn("出戰", "beginMarch(" + (i + 1) + ")", false),
      );
    }
  } else {
    let [name, soul, desc] = marchRoutes[r.expRoute - 1];
    content += row(
      "<b>" +
        ranks[r.expTier] +
        " · " +
        name +
        "</b>　" +
        marchWeather(r.expRoute - 1) +
        "<br><small>" +
        desc +
        "</small>",
      btn(
        onMarch() ? "返回戰場" : "繼續遠征",
        onMarch() ? "closePanel()" : "beginMarch()",
        true,
      ),
    );
    if (r.expTier > 0)
      content += row(
        "保留波數，減低敵人攻血同報酬",
        btn("調低一級", "easeMarch()"),
      );
  }
  content +=
    tacticsList() +
    "<p>每波自動存檔，暫離可以從該波開始。每關揀一項戰策，每三關有天命裝，每日首三關額外送魂玉。完成後可重開下一輪。</p>";
  modal(
    "march",
    "山河遠征",
    content,
    btn("戰魂", "soulPanel()") +
      btn("遠征紀錄", "marchBook()") +
      btn("返回", "closePanel()"),
  );
}
function marchBook() {
  const r = p.r;
  modal(
    "marchBook",
    "遠征紀錄",
    "<center>完成 " +
      r.expCycle +
      " 輪 · 共 " +
      num(r.expWins) +
      " 關 · 斬敵 " +
      num(r.expKills) +
      "</center>" +
      marchLands
        .map(([name], i) =>
          row(name, Math.min(3, Math.max(0, r.expStage - i * 3)) + " / 3"),
        )
        .join("") +
      "<h3>本輪戰策</h3>" +
      seals
        .map(([n, d], i) =>
          row(n + " ×" + r.expTactic[i], "<small>" + d + "</small>"),
        )
        .join(""),
    btn("返回", "marchPanel()"),
  );
}
function setMarchTier(i) {
  if (p.r.expRoute) return;
  p.r.expTier = i;
  save();
  marchPanel();
}
async function easeMarch() {
  if (
    p.r.expRoute &&
    p.r.expTier > 0 &&
    await ask80("保留進度，以較低難度重打當前一波？")
  ) {
    p.r.expTier--;
    save();
    beginMarch();
  }
}
function chooseTactic(i) {
  let r = p.r;
  if (!r.expPick || !marchChoices().includes(i)) return;
  r.expTactic[i]++;
  r.expPick = false;
  r.expSeed = 0;
  save();
  marchPanel();
}
function beginMarch(route) {
  let r = p.r;
  if (r.expPick) return marchPanel();
  if (!r.expRoute) {
    if (![1, 2, 3].includes(route)) return marchPanel();
    r.expRoute = route;
    r.expSeed = dayKey();
    r.expLv = Math.min(2400,90+62*r.expStage+96*r.expCycle);
  }
  const [title, map] = marchLands[marchRegion()];
  newMap("march", title + " · " + (r.expStage + 1), map, r.expLv);
  r.afk = true;
  W.ritual = marchModifier(r.expRoute - 1);
  W.tacticCD = [3, 1.5, 5];
  W.charge = 0;
  if (r.expRoute === 2) {
    const max = worldStats().hp * 2.25;
    W.flag = { x: 1152, y: 635, hp: max, max };
  }
  marchWave();
}
function marchWave() {
  let r = p.r,
    i = r.expWave,
    a = worldStats(),
    stage = r.expStage;
  W.mobs = [];
  W.warnings = [];
  W.target = null;
  W.standard = null;
  W.focusMob = null;
  W.hero.hp = Math.min(a.hp, W.hero.hp + a.hp * 0.4);
  W.shield = Math.max(W.shield, r.expTactic[6] * 4);
  if (W.flag) W.flag.hp = Math.min(W.flag.max, W.flag.hp + W.flag.max * 0.25);
  W.round = i + 1;
  const angle = rand(0, 6.28);
  let count = [18, 22, 19, 24, 26, 16][i] + (stage % 3) * 2;
  const enemyPower = 1 + stage * 0.018 + Math.min(2, r.expCycle * 0.08);
  const band=region80(W.lv);
  const base = 115 + W.lv * 38 + Math.pow(W.lv, 1.18) * 10;
  const normalHP =
    base *
    Math.max(1, Math.pow(band.atk / base / 2.1, 0.58)) *
    enemyPower *
    [1.3, 2.2, 3.65][r.expTier];
  const normalAtk =
    (1250 + W.lv * 178) *
    Math.max(1, Math.sqrt(band.hp / (2050 + W.lv * 285))) *
    Math.sqrt(enemyPower) *
    [1, 1.43, 2][r.expTier];
  const bossId = (r.expSeed + stage + r.expCycle + i) % 6;
  function unit(x, y, id, elite = false, boss = false) {
    let m = spawn(x, y, id, elite, boss);
    m.max = m.hp = Math.round(
      normalHP * (boss ? (i === 5 ? 68 : 40) : elite ? 11 : 4.1),
    );
    m.atk = Math.ceil(normalAtk * (boss ? 0.042 : elite ? 0.012 : 0.005));
    return m;
  }
  for (let j = 0; j < count; j++) {
    const q = angle + (j * 6.283) / count;
    let x = 1152 + Math.cos(q) * rand(430, 788),
      y = 650 + Math.sin(q) * rand(260, 365);
    const m = unit(x, y, (j + stage + i) % 6, j % 7 === 0);
    if (r.expRoute === 1 && j % 4 === 3) {
      m.soldier = true;
      m.name = foe() + "親衛";
    }
    if ((i === 0 || i === 4) && j % 4 === 0) {
      m.lancer = true;
      m.soldier = true;
      m.name = "突騎";
      m.windup = 2 + (j % 3) * 0.7;
    }
    if ((i === 1 && j % 4 === 1) || (i === 4 && j % 6 === 1)) {
      m.archer = true;
      m.soldier = true;
      m.name = "弓手";
      m.cd = rand(0.9, 1.7);
    }
    if (i === 2 && j < 3) {
      m.caller = true;
      m.soldier = false;
      m.id = 3;
      m.name = "召魂師";
      m.summons = 3;
      m.summonIn = 3 + j * 1.3;
      m.max = m.hp = Math.round(normalHP * 20);
    }
    if (i === 3 && j === 0) {
      W.standard = m;
      m.soldier = true;
      m.name = "護陣旗兵";
      m.max = m.hp = Math.round(normalHP * 29);
    }
  }
  if (r.expRoute === 3) {
    let thief = unit(256, rand(454, 813), 5, true);
    thief.runner = true;
    thief.name = "寶賊";
    thief.max = thief.hp = Math.ceil(normalHP * 14);
    W.runner = thief;
  }
  if ((r.expRoute === 1 && i % 2 === 1) || i === 5) {
    let m = unit(1705, 605, bossId, true, true);
    m.name = (i === 5 ? "鎮關 · " : "前鋒 · ") + m.name;
    if (i === 5 && stage % 3 === 2)
      unit(616, 575, (bossId + 3) % 6, true, true);
  }
  announce("第 " + W.round + " / 6 波 · " + waves[i][0]);
  note(waves[i][1], "#ffe585");
  saveWorld();
}
function marchFormation(m, h, dt) {
  if (m.caller && m.summons > 0 && (m.summonIn -= dt) <= 0) {
    m.summons--;
    m.summonIn = 5;
    for (let i = 0; i < 3; i++) {
      let u = spawn(
        m.x + rand(-60, 60),
        m.y + rand(-60, 60),
        3,
        false,
        false,
        0.6,
      );
      u.summon = true;
    }
    pop(m, "召魂", "#c7b6ff", 20);
  }
  if (m.lancer) {
    if (m.chargeTo) {
      walkW(m, m.chargeTo, 680, dt);
      if (
        distance(m, h) < 88 ||
        distance(m, m.chargeTo) < 10 ||
        (m.chargeTime -= dt) <= 0
      ) {
        if (distance(m, h) < 88) hurt(m.atk * 3);
        fxW("halo", m.x, m.y, { r: 100, c: "#f08648" });
        m.chargeTo = null;
      }
      return true;
    }
    if ((m.windup -= dt) <= 0) {
      m.chargeTo = { x: h.x, y: h.y };
      m.windup = 6;
      m.chargeTime = 1.4;
      return true;
    }
  }
  if (m.archer) {
    if (m.cd <= 0) {
      m.cd = rand(3.1, 4.6);
      m.swing = 0.28;
      W.warnings.push({
        x: h.x + rand(-130, 130),
        y: h.y + rand(-90, 90),
        shape: 0,
        t: 1.45,
        source: m,
        r: 96,
      });
      fxW("shot", m.x, m.y - 40, { tx: h.x, ty: h.y - 25, c: "#ffc686" }, 0.42);
    }
    if (distance(m, h) > 630) walkW(m, h, 118, dt);
    return true;
  }
  return false;
}
function marchTick(dt) {
  const r = p.r,
    h = W.hero,
    t = r.expTactic;
  if (W.flag && distance(h, W.flag) < 156)
    W.flag.hp = Math.min(W.flag.max, W.flag.hp + dt * W.flag.max * 0.018);
  if (r.afk && !W.to && W.manual <= 0) {
    let focus = W.runner?.alive
      ? W.runner
      : W.standard?.alive
        ? W.standard
        : W.mobs.find((m) => m.alive && m.caller);
    if (focus && W.target !== focus) W.target = focus;
  }
  if (!W.mobs.some((m) => m.alive)) {
    if (r.expWave < 5) {
      r.expWave++;
      return marchWave();
    }
    return completeMarch();
  }
  const times = [6, 3, 9];
  for (let i = 0; i < 3; i++) {
    let lv = t[[2, 5, 7][i]];
    if (!lv || (W.tacticCD[i] -= dt) > 0) continue;
    W.tacticCD[i] = times[i];
    const targets = W.mobs.filter((m) => m.alive);
    if (!targets.length) break;
    const power = W.stats.atk * (1 + (lv - 1) * 0.5);
    if (i === 0) {
      for (const m of targets
        .sort((a, b) => distance(a, h) - distance(b, h))
        .slice(0, 4)) {
        fxW("bolt", m.x, m.y, { c: "#68cdff" }, 0.36);
        deal(m, power * 2, false);
      }
    } else if (i === 1) {
      const m = targets.find((m) => m.boss) || nearest(h, targets);
      for (let k = 0; k < 2; k++) {
        fxW(
          "shot",
          h.x - 50 + k * 100,
          h.y - 90,
          { tx: m.x, ty: m.y - 32, c: "#ffc052" },
          0.3,
        );
        deal(m, power * 0.95, false);
      }
    } else
      for (const m of targets) {
        fxW("halo", m.x, m.y, { r: 80, c: "#ff5019" }, 0.46);
        deal(m, power * 1.9, false);
      }
  }
}
function marchStrike() {
  if (!onMarch() || menu || W.charge < 30) return;
  W.charge = 0;
  let h = W.hero;
  W.shield = Math.max(3, W.shield);
  fxW("halo", h.x, h.y, { r: 725, c: "#ffdc60" }, 0.72);
  tone(180, 55, 0.5, 0.22);
  impact(0.45, 0.55, 1640);
  for (let m of W.mobs.filter((m) => m.alive)) {
    fxW("bolt", m.x, m.y, { c: "#ffe7a1" }, 0.45);
    deal(m, W.stats.atk * 6, false);
  }
}
function marchKill(m) {
  let r = p.r;
  r.expKills++;
  W.charge = Math.min(30, W.charge + 1);
  if (m.runner) {
    p.gold += 20;
    note("截回寶物 · 元寶 +20", "#ffda73");
  }
  W.hero.hp = Math.min(
    W.stats.hp,
    W.hero.hp + W.stats.hp * 0.01 * r.expTactic[3],
  );
}
function failMarch() {
  W.clear = true;
  save();
  modal(
    "failed",
    W.flag?.hp <= 0 ? "烽臺失守" : "遠征受阻",
    "<p>已保留第 " +
      (p.r.expWave + 1) +
      " 波進度同全部戰利品。可以返村整理裝備，再從「副本 → 山河遠征」繼續。</p>",
    btn("返村", "travel(0)") +
      (p.r.expTier ? btn("降低難度", "easeMarch()") : "") +
      btn("再戰", "beginMarch()", true),
    false,
  );
}
function completeMarch() {
  if (W.clear) return;
  today();
  W.clear = true;
  const r = p.r;
  let prev = r.expStage,
    route = r.expRoute - 1,
    name = marchRoutes[route][1];
  r.expWins++;
  r.expDaily++;
  record("march");
  const souls = 4 + 2 * r.expTier + (r.expDaily <= 3 ? 3 : 0);
  r.souls[route] += souls;
  r.expStage++;
  r.expRoute = 0;
  r.expWave = 0;
  r.expPick = true;
  const finish = r.expStage === 36;
  if (finish) {
    r.expStage = 0;
    r.expCycle++;
    r.expPick = false;
    r.expSeed = 0;
    r.expTactic.fill(0);
    for (let i = 0; i < 3; i++) r.souls[i] += 15;
  }
  r.stardust += 2 + r.expTier;
  r.gem += 6;
  const itemDrop = drop((prev + 1) % 3 === 0 || r.expTier === 2 ? 5 : 4);
  addLoot(itemDrop);
  grant(23000 * (1 + r.expTier), 120, 8, roomXP80(r.expTier) / need());
  let desc =
    name + "魂玉 ×" + souls + "　星塵 ×" + (2 + r.expTier) + "　寶石 ×6";
  modal(
    "pass",
    finish ? "山河重光" : "遠征 · 第 " + (prev + 1) + " 關告捷",
    "<center>" +
      desc +
      "<p>" +
      (finish
        ? "十二地已收復，三種魂玉各加十五。下一輪可重新揀戰策。"
        : "六波敵軍已清，進度已記下。") +
      '</p><div class="grid">' +
      item(itemDrop, "", better(itemDrop) ? "可提升戰力" : "已放入行囊") +
      "</div></center>",
    btn("返村", "travel(0)") +
      btn("換裝", "equipWorld()") +
      btn(finish ? "下一輪" : "揀戰策", "travel(0);marchPanel()", true),
    false,
  );
}
function soulPanel() {
  const r = p.r;
  let body =
    "<p>遠征、野外首領、練兵場勝仗同副本都可以取得魂玉。每次啟用一隻戰魂，行走江湖同練兵場戰鬥都有效。</p>";
  soulCards.forEach(([name, move, desc, id, col], i) => {
    let lv = r.soulLevel[i],
      cost = 3 + lv * 2;
    body +=
      '<div class="soul"><i style="background-position:' +
      (id % 3) * 50 +
      "% " +
      (id < 3 ? 0 : 100) +
      '%"></i><div><b style="color:' +
      col +
      '">' +
      name +
      " · " +
      move +
      "　Lv." +
      lv +
      "</b><br><small>每 8 秒" +
      desc +
      "<br>魂玉 " +
      r.souls[i] +
      " / " +
      cost +
      "　" +
      (i === 1
        ? "回血 " + Math.min(70, 12 + lv * 2) + "%"
        : i === 0
          ? "每擊 " + (240 + 18 * lv) + "%"
          : "傷害 " + (185 + 15 * lv) + "%") +
      "</small></div><div>" +
      btn(
        lv ? "強化" : "喚醒",
        "soulAdvance(" + i + ")",
        false,
        r.souls[i] < cost,
      ) +
      btn(
        r.soul === i + 1 ? "休息" : "出戰",
        "summonSoul(" + i + ")",
        r.soul === i + 1,
        !lv,
      ) +
      "</div></div>";
  });
  modal(
    "souls",
    "戰魂殿",
    body +
      "<p>斬將得白虎，守烽臺得碧蛟，追寶賊得朱雀。強化後可以隨時切換，轉生同換裝亦保留。</p>",
    btn("首領", "worldPanel('boss')") + btn("山河遠征", "marchPanel()", true),
  );
}
function soulAdvance(i) {
  let r = p.r,
    cost = 3 + r.soulLevel[i] * 2;
  if (r.souls[i] < cost) return;
  r.souls[i] -= cost;
  r.soulLevel[i]++;
  if (!r.soul) r.soul = i + 1;
  save();
  soulPanel();
}
function summonSoul(i) {
  if (!p.r.soulLevel[i]) return;
  p.r.soul = p.r.soul === i + 1 ? 0 : i + 1;
  save();
  soulPanel();
}
function spiritPulse(dt, g = null) {
  const r = p.r;
  if (!r?.soul) return;
  const i = r.soul - 1,
    lv = r.soulLevel[i];
  if (!lv) return;
  const scene = g || W,
    h = scene.hero;
  scene.soulCD = (scene.soulCD ?? 3) - dt;
  if (scene.soulCD > 0) return;
  const live = g
    ? g.units.filter((u) => u.side && u.hp > 0)
    : W.mobs.filter((m) => m.alive && distance(h, m) < 510);
  if (
    !live.length ||
    (!g && ["spy", "brick", "survey"].includes(W.type) && !W.enemy)
  )
    return;
  let focus = live.find((m) => m.boss || m.kind === 3) || nearest(h, live);
  if (!focus) return;
  scene.soulCD = 8;
  const [name, move, , id, col] = soulCards[i],
    a = scene.stats;
  if (g) {
    label(h, name + " · " + move, col);
    fx("ring", h, { c: col, r: i === 2 ? 360 : 170 }, 0.54);
  } else {
    fxW("soul", h.x, h.y - 70, { id, c: col }, 0.84);
    fxW("halo", h.x, h.y, { c: col, r: i === 2 ? 420 : 160 }, 0.59);
    pop(h, name + " · " + move, col, 24);
  }
  if (i === 1) {
    h.hp = Math.min(a.hp, h.hp + a.hp * Math.min(0.7, 0.12 + 0.02 * lv));
    if (g) g.soulGuard = 2.5;
    else W.shield = Math.max(W.shield, 2.5);
  } else {
    let targets =
      i === 0
        ? [focus, focus, focus]
        : live.filter((m) => distance(m, h) < 420);
    for (let m of targets) {
      let power = a.atk * (i === 0 ? 2.4 + 0.18 * lv : 1.85 + 0.15 * lv);
      if (g) hit(m, power, true);
      else {
        fxW("bolt", m.x, m.y, { c: col }, 0.32);
        deal(m, power, false);
      }
    }
  }
}
