"use strict";
// A four-part battle on top of the same army simulation. The checkpoint
// belongs to the stage, not a particular frame or device clock.
const siegeParts = [
  [
    "三旗渡口",
    "field",
    "踏入旗圈帶隊佔領。友軍會協助守旗，累積 108 點軍勢就可以渡河。",
  ],
  [
    "龍首衝車",
    "road",
    "敵軍會分頭襲擊衝車。打退車旁嘅伏兵，護送衝車到右方城門。回春可以同時修車。",
  ],
  [
    "飛石破關",
    "field",
    "先拆上下兩座箭樓，投石車就會集中攻擊城門。點箭樓或大門可以鎖定攻擊。",
  ],
  ["決戰金殿", "citadel", "擊潰三隊禁軍同兩名護軍都尉，最後斬殺敵國主帥。"],
];
const siegeCity = [
    "臨淵府",
    "長纓城",
    "棲霞郡",
    "紫雲京",
    "昭陽府",
    "龍城",
    "青川衛",
    "朔陽宮",
    "未央京",
  ],
  siegeWeather = [
    "晴空 · 投石傷害提升五成",
    "夜襲 · 敵軍由後方增援",
    "疾風 · 兩軍弓兵射程增加",
  ],
  siegeOfficers = ["先鋒軍", "神臂營", "機關營", "虎賁衛"],
  siegeTech = ["步兵耐久同傷害", "弓兵耐久同傷害", "投石車威力", "軍醫回復量"],
  siegeName = () => siegeCity[p.r.siegeWins % 9];
function siegePanel() {
  if (!$("realm").hidden) camp(0);
  if (game) home();
  selectMode(0);
  const r = p.r,
    i = r.siegePart,
    [name, map, goal] = siegeParts[i];
  let body =
    '<div class="siegeIntro" style="background-image:linear-gradient(90deg,#211106ec,#20110882),url(' +
    asset(map) +
    ')"><b>' +
    siegeName() +
    " · " +
    name +
    "</b><br>第 " +
    (r.siegeWins + 1) +
    " 戰　" +
    siegeWeather[r.siegeWins % 3] +
    "</div>";
  body +=
    '<div class="siegeRoute">' +
    siegeParts
      .map(
        ([n], j) =>
          '<div class="' +
          (j < i ? "complete" : i === j ? "current" : "") +
          '"><small>' +
          (j < i ? "已攻破" : "第 " + (j + 1) + " 段") +
          "</small>" +
          n +
          "</div>",
      )
      .join("") +
    "</div><p>" +
    goal +
    "</p>";
  body +=
    '<div class="rank">' +
    ranks
      .map((n, j) => btn(n, "siegeRank(" + j + ")", r.siegeTier === j))
      .join("") +
    "</div>" +
    '<h3>主將陣法</h3><div class="rank">' +
    ["鋒矢", "鐵壁", "長蛇"]
      .map((s, j) => btn(s, "selectFormation(" + j + ")", r.formation === j))
      .join("") +
    "</div>" +
    "<p>" +
    [
      "主將同全軍傷害提升 25%。",
      "主將、士兵同衝車受傷減少 30%。",
      "軍隊移速提升 45%，投石同軍醫冷卻縮短四成。",
    ][r.formation] +
    "<br>戰鬥中按 Q 集火投石，E 軍醫救援，R 擂鼓。普通難度自動戰鬥會代你下令。每段過關存檔，可以返營整裝。</p>" +
    "<center>攻打" +
    country(r.siegeAgainst ? r.siegeAgainst - 1 : r.enemies) +
    " · 今次會戰斬敵 " +
    num(r.siegeKills) +
    "　虎符 " +
    num(r.tigers) +
    "　已奪 " +
    r.siegeWins +
    " 城</center>";
  modal(
    "siege",
    "王城會戰",
    body,
    btn("回營", "closePanel()") +
      btn("練兵", "barracks()") +
      btn(i ? "繼續進軍" : "出兵", "startSiege()", true),
  );
}
function siegeRank(j) {
  p.r.siegeTier = j;
  save();
  siegePanel();
}
function selectFormation(j) {
  p.r.formation = j;
  save();
  siegePanel();
}
const soldierCost = (n) => 2 + Math.floor(n * 0.5) + Math.floor((n * n) / 10);
function barracks() {
  const r = p.r;
  let body =
    "<center>虎符 ×" +
    r.tigers +
    "　軍功 " +
    num(r.merit) +
    "</center><p>會戰每段都會發虎符，攻入金殿仲有額外獎賞。各營每級強化 5%，效果適用於王城會戰，轉生保留。</p>";
  for (let i = 0; i < 4; i++) {
    const n = r.drills[i],
      cost = soldierCost(n);
    body += row(
      "<b>" +
        siegeOfficers[i] +
        " · " +
        n +
        " 級</b><br><small>" +
        siegeTech[i] +
        " +" +
        5 * n +
        "%</small>",
      btn("虎符 ×" + cost, "drill(" + i + ")", false, cost > r.tigers),
    );
  }
  modal("barracks", "校場練兵", body, btn("王城會戰", "siegePanel()", true));
}
function drill(i) {
  const r = p.r,
    n = soldierCost(r.drills[i]);
  if (r.tigers < n) return;
  r.tigers -= n;
  r.drills[i]++;
  save();
  barracks();
}
function startSiege() {
  if (!p.r.siegePart || !p.r.siegeAgainst) p.r.siegeAgainst = p.r.enemies + 1;
  if (!$("realm").hidden) camp(0);
  terminateSeries();
  selectMode(0);
  start(true);
}
function siegeSpawn(side, count, edge, ambush = false) {
  const g = game,
    s = g.siege;
  const begin = g.units.length;
  count = Math.min(
    count,
    (side ? 136 : 98) -
      g.units.filter((u) => u.side === side && u.hp > 0).length,
  );
  if (count <= 0) return;
  army(side, count, edge);
  s.spawned += count;
  for (let i = 0; i < count; i++) {
    const u = g.units[begin + i],
      bow = u.kind === 2;
    if (ambush && side) {
      const x = g.cart?.x || g.hero.x;
      u.x = clamp(x + rand(-260, 245), 55, 1190);
      u.y = i % 2 ? rand(150, 200) : rand(535, 585);
    }
    if (side && g.cart && i % 4 === 0) u.raider = true;
    if (bow && s.weather === 2) u.range = 308;
    if (side) {
      u.hp = u.max = Math.round(s.unit * (bow ? 2.35 : 3.6) * s.diff);
      u.atk = s.unit * (bow ? 0.24 : 0.32) * Math.sqrt(s.diff);
    } else {
      const perk = 1 + 0.05 * p.r.drills[bow ? 1 : 0];
      u.hp = u.max = Math.round(s.unit * (bow ? 2.3 : 3.15) * perk);
      u.atk = s.unit * (bow ? 0.34 : 0.42) * perk;
      if (s.form === 2) u.v *= 1.45;
    }
    u.v *= 1.1;
    if (s.part === 0) u.post = s.nextPost++ % 3;
  }
}
function siegeStructure(engine, x, y, hp) {
  const g = game,
    s = g.siege;
  const u = soldier(
    1,
    4,
    x,
    y,
    Math.round(s.unit * hp * s.diff),
    s.unit * 0.66,
    0,
  );
  u.engine = engine;
  u.structure = true;
  u.range = 525;
  u.cd = 1.45;
  return u;
}
function prepareSiege(g) {
  const r = p.r,
    part = r.siegePart,
    hero = g.hero;
  const band=region80(72+part*35,r.siegeTier),unit=band.atk;
  let s = (g.siege = {
    part,
    unit,
    regionHP:band.hp,
    weather: r.siegeWins % 3,
    spawned: 1,
    nextPost: 0,
    orders: [0, 0],
    form: r.formation,
    diff:
      [1, 1.46, 2.08][r.siegeTier] * (1 + 0.015 * Math.min(16, r.siegeWins)),
    tier: r.siegeTier,
    score: 0,
    nextWave: 8,
    waves: 1,
    flags: [],
    towers: [],
    officers: [],
    shots: [],
    rock: 0,
    icon: 0,
    title: siegeName() + " · " + siegeParts[part][0],
  });
  hero.x = part === 1 ? 265 : 381;
  g.auto = p.auto;
  $("siegeOrders").hidden = false;
  $("hint").style.display = "none";
  canvas.style.backgroundImage = "url(" + asset(siegeParts[part][1]) + ")";
  worldArt("engines");
  if (part === 0) {
    s.flags = [
      { x: 485, y: 244, m: 0 },
      { x: 675, y: 510, m: 0 },
      { x: 893, y: 269, m: 0 },
    ];
  } else if (part === 1) {
    g.cart = soldier(0, 4, 103, 387, unit * 255, 0, 24);
    g.cart.engine = 0;
  } else if (part === 2) {
    s.towers = [
      siegeStructure(4, 995, 249, 168),
      siegeStructure(4, 995, 560, 168),
    ];
    s.gate = siegeStructure(3, 1150, 411, 516);
  } else {
    s.guard = 1;
  }
  siegeSpawn(0, part === 1 ? 48 : 64, part === 1 ? 295 : 380);
  siegeSpawn(1, part === 1 ? 50 : 78, part === 2 ? 740 : 790);
  if (part === 3) sendOfficer();
  shout(siegeParts[part][0]);
}
function sendOfficer() {
  const s = game.siege;
  if (s.waves === 3) {
    const u = (game.boss = soldier(
      1,
      3,
      1100,
      390,
      Math.round(s.unit * 305 * s.diff),
      s.unit * 2.25 * s.diff,
      85,
    ));
    u.cast = 1.25;
    s.officers.push(u);
    shout(country(game.enemy) + "主帥 · 迎戰");
  } else {
    const u = soldier(
      1,
      3,
      1060,
      s.waves === 1 ? 248 : 519,
      Math.round(s.unit * 128 * s.diff),
      s.unit * 1.8 * s.diff,
      73,
    );
    u.lieutenant = true;
    s.officers.push(u);
    shout("護軍都尉 · 第 " + s.waves + " 陣");
  }
}
function siegeDamage(u, power) {
  let g = game,
    s = g.siege;
  if (u === s.gate && s.towers.some((m) => m.hp > 0)) return 0;
  if (u.side && s.form === 0) power *= 1.25;
  if (!u.side && s.form === 1) power *= 0.7;
  if (u === g.hero) {
    const reduction =
      1 / (1 + Math.min(0.75, g.stats.def / (s.regionHP * 0.27)));
    power =
      (power / s.unit) *
      s.regionHP *
      [0.009, 0.014, 0.019][s.tier] *
      reduction *
      (g.soulGuard > 0 ? 0.28 : 1);
  }
  return Math.max(1, Math.round(power));
}
function siegeCommand(i, auto = false) {
  if (game?.waybill) return postOrder(i);
  if (game?.grand) return grandCommand(i, auto);
  const g = game,
    s = g?.siege;
  if (!s || g.paused || g.ended || s.orders[i] > 0) return;
  if (!i) {
    const foes = g.units.filter((u) => u.side && u.hp > 0 && u !== s.gate);
    const target =
      g.lock?.hp > 0
        ? g.lock
        : s.towers.find((u) => u.hp > 0) ||
          g.boss ||
          s.officers.find((u) => u.hp > 0) ||
          s.gate ||
          nearest(g.hero, foes);
    if (!target) return;
    const amp = (1 + 0.05 * p.r.drills[2]) * (s.weather === 0 ? 1.5 : 1);
    for (let j = 0; j < 5; j++) {
      s.shots.push({
        x: target.x + rand(-72, 72),
        y: target.y + rand(-75, 75),
        left: 0.8 + j * 0.14,
        duration: 0.8 + j * 0.14,
        dmg: s.unit * amp * 2.4,
      });
    }
    tone(172, 62, 0.67, 0.22);
    if (!auto) shout("投石集火");
  } else {
    let power = Math.min(0.75, 0.26 * (1 + 0.05 * p.r.drills[3]));
    for (let u of g.units)
      if (!u.side && u.hp > 0) u.hp = Math.min(u.max, u.hp + power * u.max);
    fx("ring", g.hero, { r: 290, c: "#7cffe6" }, 0.66);
    if (g.cart) fx("ring", g.cart, { r: 200, c: "#87dfa0" }, 0.47);
    label(g.hero, "軍醫救援", "#9dffbf");
    tone(360, 1080, 0.46);
  }
  s.orders[i] = [11, 19][i] * (s.form === 2 ? 0.6 : 1);
}
function siegeAI(u, red, blue, dt) {
  const g = game,
    s = g.siege,
    h = g.hero;
  if (u.structure) {
    if (u === s.gate) return true;
    const tar = nearest(u, red);
    if (tar && u.cd <= 0 && distance(u, tar) < u.range) {
      u.cd = 1.8;
      for (const m of red) if (m.hp > 0 && distance(tar, m) < 85) hit(m, u.atk);
      fx("arrow", u, { tx: tar.x, ty: tar.y }, 0.32);
      fx("ring", tar, { r: 94, c: "#ff7447" }, 0.41);
    }
    return true;
  }
  if (!s.part) {
    const f = s.flags[u.post ?? 0];
    if (
      distance(u, f) > 108 &&
      !g.units.some((m) => m.hp > 0 && m.side !== u.side && distance(u, m) < 63)
    ) {
      move(u, f.x, f.y, dt);
      return true;
    }
  }
  return false;
}
function siegeTarget(g, blue) {
  let s = g.siege;
  if (s.part === 2) {
    const alive = s.towers.filter((a) => a.hp > 0);
    return nearest(g.hero, alive) || s.gate;
  }
  if (s.part === 1) {
    return (
      nearest(
        g.cart,
        blue.filter((u) => u.raider && distance(u, g.cart) < 205),
      ) || nearest(g.cart, blue)
    );
  }
  if (s.part === 3)
    return s.officers.find((m) => m.hp > 0) || nearest(g.hero, blue);
  const flag = nearest(
    g.hero,
    s.flags.filter((q) => q.m < 0.85),
  );
  if (flag) {
    const enemy = nearest(flag, blue);
    if (enemy && distance(flag, enemy) < 180) return enemy;
    return nearest(g.hero, blue);
  }
  return nearest(g.hero, blue);
}
function siegeStep(dt) {
  const g = game,
    s = g.siege;
  if (g.t >= 210) return finish(false);
  s.orders = s.orders.map((v) => Math.max(0, v - dt));
  for (const rock of s.shots)
    if ((rock.left -= dt) <= 0) {
      fx("ring", rock, { r: 145, c: "#ffc865" }, 0.47);
      g.shake = Math.max(3.5, g.shake);
      for (const u of g.units)
        if (u.side && u.hp > 0 && distance(u, rock) < 157) hit(u, rock.dmg);
      impact(0.15, 0.22, 860);
    }
  s.shots = s.shots.filter((q) => q.left > 0);
  if (g.auto && !s.tier) {
    if (g.morale === 100) rally();
    if (!s.orders[0]) siegeCommand(0, true);
    if (
      !s.orders[1] &&
      (g.hero.hp < g.hero.max * 0.74 ||
        (g.cart && g.cart.hp < 0.77 * g.cart.max))
    )
      siegeCommand(1, true);
  }
  if (s.part === 0) {
    for (let f of s.flags) {
      let diff = 0;
      for (let u of g.units)
        if (distance(u, f) <= 120) diff += u === g.hero ? 14 : u.side ? -1 : 1;
      f.m = clamp(f.m + clamp(diff, -5, 5) * dt * 0.085, 0, 1);
      if (f.m >= 0.98) s.score += dt;
    }
    if (s.score >= 108) return finish(true);
  } else if (s.part === 1) {
    const near = g.units.filter(
      (u) => u.side && distance(u, g.cart) < 111,
    ).length;
    if (near < 8) {
      g.cart.x += dt * g.cart.v * (near > 2 ? 0.56 : 1);
      g.cart.y = 383 + Math.sin(0.005 * g.cart.x) * 60;
      g.cart.walk = true;
    }
    if (g.cart.x > 1160) return finish(true);
  } else if (s.part === 2) {
    if (s.gate.hp <= 0) return finish(true);
    if (!s.breach && s.towers.every((u) => u.hp <= 0)) {
      s.breach = true;
      shout("箭樓已破 · 猛攻城門");
    }
    if ((s.rock -= dt) <= 0) {
      const aim = s.towers.find((u) => u.hp > 0) || s.gate;
      s.shots.push({
        x: aim.x,
        y: aim.y,
        left: 1.32,
        duration: 1.32,
        dmg:
          s.unit * 7 * (1 + 0.05 * p.r.drills[2]) * (s.weather === 0 ? 1.5 : 1),
      });
      s.rock = 4.5;
    }
  } else {
    if (g.boss && g.boss.hp <= 0) return finish(true);
    if (!g.boss && s.officers.every((u) => u.hp <= 0) && g.alive < 14) {
      s.waves++;
      siegeSpawn(1, 76, 897);
      siegeSpawn(0, 40, 270);
      sendOfficer();
    }
  }
  if (!g.alive && s.part < 2) s.nextWave = Math.min(s.nextWave, g.t + 1.6);
  if (g.t >= s.nextWave) {
    s.nextWave = g.t + (s.part === 3 ? 11 : 6.4);
    const ambush = s.part === 1 || s.weather === 1;
    siegeSpawn(
      0,
      Math.min(34, 77 - (g.units.length - g.alive)),
      g.cart ? g.cart.x + 60 : 265,
    );
    siegeSpawn(1, s.part === 3 ? 30 : 53, 935, ambush);
    if (s.part !== 3) s.waves++;
    if (s.part === 1) shout("衝車受襲 · 第 " + s.waves + " 波");
  }
}
function siegeResult(win) {
  const g = game,
    s = g.siege,
    r = p.r;
  g.ended = true;
  const lv = p.lv,
    final = s.part === 3;
  const oldWins = r.siegeWins;
  const coins = Math.round(
      (win ? 24500 + 15500 * s.part : 3000) * bonus[s.tier] + g.kills * 40,
    ),
    ingots = win ? Math.round(60 * bonus[s.tier]) : 0;
  const xp = Math.floor(
    need() * ((win ? 1.5 + s.part * 0.3 : 0) + g.kills * 0.003) * bonus[s.tier],
  );
  const badges = win ? (s.tier + 1) * (final ? 6 : 2) : 0;
  p.kills += g.kills;
  p.cash += coins;
  p.gold += ingots;
  r.mastery[g.job] += Math.floor(g.kills * 0.25);
  record("battle", g.kills);
  let loot = [];
  if (win) {
    r.siegeKills += g.kills;
    r.siegeField += s.spawned;
    r.siegePart = (s.part + 1) % 4;
    r.tigers += badges;
    r.merit += 25 * (s.tier + 1);
    r.contribution += 15;
    r.souls[(oldWins + s.part) % 3] += 3 * (1 + s.tier);
    if (final) {
      setFlag80(r,"hold",oldWins%9,1);
      r.siegeWins++;
      record("skirmish");
      record("siege");
      p.r.siegeAgainst = 0;
    }
    const grade =
      final && p.lv >= 220
        ? 6
        : p.lv >= 180 && (final || Math.random() < 0.46)
          ? 5
          : 4;
    loot.push(
      p.lv >= 360 && final
        ? farReward(farIndex(), s.tier === 2, 2 + s.tier)
        : drop(grade),
    );
  }
  if (g.prize) loot.push(g.prize);
  experience(xp);
  for (let a of loot) {
    a.l = p.lv;
    addLoot(a);
  }
  let title = !win
    ? g.t >= 210
      ? "軍令時間已到"
      : g.cart && g.cart.hp <= 0
        ? "衝車被毀"
        : "兵敗退守"
    : final
      ? "攻佔" + siegeCity[oldWins % 9]
      : siegeParts[s.part][0] + " · 告捷";
  let desc = win
    ? final
      ? "全役 " +
        num(r.siegeField) +
        " 人次出戰 · 斬敵 " +
        num(r.siegeKills) +
        "　收復一城"
      : "進軍至 " + siegeParts[s.part + 1][0] + " · 已儲存"
    : "保留本段進度 · 可以調整陣法再戰";
  if (win && final) {
    r.siegeField = 0;
    r.siegeKills = 0;
  }
  save();
  modal(
    "end",
    title,
    "<center>" +
      desc +
      "</center>" +
      row("Lv." + lv + " → Lv." + p.lv, "本段斬敵 " + num(g.kills)) +
      row(
        "經驗 +" + num(paceXP(xp)),
        "銅錢 +" + num(coins) + "　元寶 +" + ingots,
      ) +
      row("虎符 +" + badges, "用時 " + Math.ceil(g.t) + " 秒") +
      '<div class="grid">' +
      loot.map((a) => item(a)).join("") +
      "</div>",
    btn("回營", "home()") +
      btn("換裝", "equipWorld()") +
      btn("陣法", "siegePanel()") +
      btn(win ? (final ? "下座城" : "下一段") : "再戰", "startSiege()", true),
    false,
  );
  tone(win ? 380 : 170, win ? 1190 : 54, 0.72);
}
function enginePic(id, x, y, size) {
  const im = worldArt("engines");
  if (!im.naturalWidth) return;
  const w = im.naturalWidth / 3,
    h = im.naturalHeight / 2;
  const top = id > 2 ? 4 : 0;
  ctx.drawImage(
    im,
    (id % 3) * w + 4,
    Math.floor(id / 3) * h + top,
    w - 8,
    h - 18,
    x - size / 2,
    y - size,
    size,
    size,
  );
}
function siegePaint() {
  const s = game.siege;
  if (!s) return;
  if (!s.part)
    for (const f of s.flags) {
      ellipse(
        f.x,
        f.y,
        120,
        97,
        f.m >= 0.98 ? "#ff933436" : "#2877df42",
        f.m >= 0.98 ? "#ffe66b" : "#8bc6ff",
        3,
      );
      enginePic(f.m >= 0.98 ? 2 : 5, f.x, f.y, 97);
      ctx.fillStyle = "#342214";
      ctx.fillRect(f.x - 47, f.y + 8, 94, 9);
      ctx.fillStyle = "#f6bf56";
      ctx.fillRect(f.x - 46, f.y + 9, f.m * 92, 7);
    }
  if (s.part === 2) {
    enginePic(1, 100, 319, 128);
    enginePic(1, 100, 566, 128);
  }
  for (const q of s.shots) {
    let v = 1 - q.left / q.duration;
    let x = 100 + (q.x - 100) * v,
      y = 415 + (q.y - 415) * v - 260 * Math.sin(v * Math.PI);
    ellipse(q.x, q.y, 123, 77, "#ffa4251a", "#ffd474", 2);
    ellipse(x, y, 12, 12, "#362214", "#ffce78", 3);
  }
}
function siegeProgress() {
  const g = game,
    s = g.siege;
  s.orders.forEach((cd, i) => {
    let msg = ["Q 投石", "E 軍醫"][i] + (cd > 0 ? " " + Math.ceil(cd) : "");
    const button = $("strat" + i);
    if (button.textContent !== msg) {
      button.disabled = cd > 0;
      button.textContent = msg;
    }
  });
  return (
    [
      "軍勢 " + Math.floor(s.score) + "/108",
      "護送 " +
        (g.cart ? Math.min(100, Math.floor((g.cart.x - 103) / 10.57)) : 0) +
        "%",
      s.breach
        ? "破城門"
        : "攻箭樓 " + s.towers.filter((u) => u.hp <= 0).length + "/2",
      g.boss ? "斬主帥" : "禁軍 " + s.waves + "/3",
    ][s.part] +
    " · " +
    Math.ceil(210 - g.t) +
    "秒"
  );
}
