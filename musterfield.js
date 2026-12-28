"use strict";
// Field missions share the army simulation. All objectives resolve from the
// positions and health of the same units that the player is controlling.
function setupField(g, d) {
  const r = p.r,
    h = marchBookData[d.lord],
    k = d.mission;
  const econ = warTownCount();
  d.stance = r.eastStance;
  d.stage = 0;
  d.bossAt = 0;
  d.level = d.town === warCentral ? 2 : r.eastCap.includes(d.town) ? 1 : 0;
  d.diff = [0.94, 1.61, 2.32][d.tier] * (d.practice ? 1 : 1 + d.level * 0.091);
  d.waves = 0;
  d.next = 5;
  d.camp = { x: 173, y: 369 };
  d.loss = 0;
  d.crates = [];
  d.guardians = [];
  d.summon = 0;
  d.sparks = 0;
  d.blade = 6;
  d.emergency = 1;
  d.horn = 8;
  d.boostOn = 0;
  d.mend = 2;
  d.events = [];
  d.pattern = 0;
  d.nextHit = 3;
  d.freeze = 0;
  d.lastBeat = 0;
  d.avoid = 0;
  d.opacity = 0;
  d.route = (d.stance === 2 ? 1.4 : 1) * (frontOn(9) ? 1.23 : 1);
  if (!d.practice) r.warSupplies -= d.food;
  g.f = d.unit * d.diff * 0.009;
  g.friend = d.unit * 0.01;
  g.hero.x = 323;
  g.hero.y = 368;
  g.hero.atk *= d.stance === 0 ? 1.24 : 1;
  g.hero.v *= d.stance === 2 ? 1.2 : 1;
  g.morale = 32;
  if (k === 0)
    d.posts = [
      { x: 540, y: 224, m: 0 },
      { x: 922, y: 493, m: 0 },
    ];
  if (k === 5) {
    const arr = [
      { x: 546, y: 238 },
      { x: 936, y: 376 },
      { x: 512, y: 496 },
    ];
    d.posts = Array.from({ length: 3 }, (_, j) => ({
      ...arr[(d.lord + j + g.enemy) % 3],
      m: 0,
    }));
  }
  if (k === 2) {
    const cart = (g.cart = soldier(
      0,
      4,
      106,
      370,
      d.unit * (295 + 12 * r.drills[0]) * (d.stance === 3 ? 1.46 : 1),
      0,
      32,
    ));
    cart.engine = 0;
    cart.structure = true;
    g.hero.x = 188;
  }
  worldArt("fieldLords" + Math.floor(d.lord / 6));
  const recruits =
    48 +
    (d.stance === 1 ? 16 : 0) +
    Math.min(30, 2 * econ[1]) +
    3 * d.food +
    (edict(2) ? 12 : 0) +
    (r.allyCountry ? 7 : 0);
  grandArmy(0, recruits, 350);
  grandArmy(1, 72, 899);
  deployWarCart(g);
  $("siegeOrders").hidden = false;
  $("hint").textContent = lineMissions[k][1];
  shout(h.name + " · " + lineMissions[k][0]);
  save();
}
function theaterSoldier(m, d) {
  if (m.side) return;
  if (d.stance === 0) m.max = m.hp = Math.floor(m.hp * 0.88);
  if (frontOn(7)) m.max = m.hp = Math.ceil(m.hp * 1.25);
  if (d.stance === 1) m.atk *= 1.18;
}
function theaterDamage(g, u, amount) {
  const d = g.grand;
  if (u === g.hero && (d.stance === 3 || (frontOn(8) && d.boostOn > 0)))
    amount *= d.stance === 3 ? 0.74 : 0.51;
  if (u === g.boss) {
    if (frontOn(6)) amount *= 1.29;
    const elapsed = g.t - d.bossAt;
    if (elapsed < 4.2 && u.hp - amount < u.max * 0.58)
      return Math.max(0, u.hp - u.max * 0.58);
    if (elapsed < 9.1 && u.hp - amount < u.max * 0.24)
      return Math.max(0, u.hp - u.max * 0.24);
  }
  return amount;
}
function fieldSupport(g, dt) {
  const d = g.grand,
    h = g.hero;
  if (frontOn(0) && (d.blade -= dt) <= 0) {
    const m = nearest(
      h,
      g.units.filter((a) => a.side && a.hp > 0),
    );
    if (m) {
      fx("ring", m, { r: 168, c: "#69f9dd" }, 0.43);
      d.blade = 7.5;
      for (let u of g.units)
        if (u.side && distance(m, u) < 169) hit(u, d.unit * 2);
    }
  }
  if (frontOn(3) && g.kills - d.lastBeat >= 50) {
    g.morale = Math.min(100, g.morale + 30);
    d.lastBeat = g.kills;
    label(h, "赤鸞旗", "#ffbe7b");
  }
  if (frontOn(5) && (d.horn -= dt) <= 0) {
    grandArmy(0, 15, h.x - 58);
    d.horn = 13;
  }
  if (d.boostOn > 0) d.boostOn -= dt;
  if (
    frontOn(8) &&
    g.t > d.summon &&
    g.units.filter((u) => u.side && distance(u, h) < 150).length >= 4
  ) {
    d.boostOn = 4;
    d.summon = g.t + 12;
    fx("ring", h, { r: 142, c: "#ffe1a5" }, 0.32);
  }
  if (frontOn(10) && g.rage > 0 && (d.mend -= dt) <= 0) {
    h.hp = Math.min(h.max, h.hp + h.max * 0.05);
    d.mend = 1.6;
    fx("ring", h, { r: 75, c: "#88dcff" }, 0.38);
  }
  if (frontOn(11) && h.hp < h.max * 0.29 && d.emergency) {
    h.hp = Math.min(h.max, h.hp + h.max * 0.4);
    d.emergency = 0;
    label(h, "鳳鳴護心", "#ffc956");
    fx("ring", h, { r: 174, c: "#ffe549" }, 0.5);
  }
}
function fieldMedic(g) {
  if (!frontOn(1)) return;
  for (let u of g.units)
    if (!u.side && u !== g.hero && distance(g.hero, u) < 268)
      u.hp = Math.min(u.max, u.hp + u.max * 0.5);
  fx("ring", g.hero, { r: 262, c: "#9fffac" }, 0.42);
}
function theaterAim(g, list) {
  const d = g.grand,
    h = g.hero;
  if (d.boss) {
    let a = evadeField(g, h);
    if (a) return { ...a, goal: true };
    if (g.boss?.hp > 0) return g.boss;
    return nearest(h, list);
  }
  let q;
  if (d.mission === 1) {
    const m = nearest(
      d.camp,
      list.filter((u) => u.fireUnit),
    );
    return m || nearest(h, list);
  }
  if (d.mission === 3) {
    const u = nearest(
      d.camp,
      list.filter((x) => x.forager),
    );
    if (u) return u;
    if (h.x < 464) return { x: 524, y: 365, goal: true };
  }
  if (d.mission === 4) return nearest(h, d.guardians) || nearest(h, list);
  if (d.mission === 2) q = g.cart;
  else q = d.posts.find((a) => a.m < 1);
  if (!q) return nearest(h, list);
  let limit = d.mission === 2 ? 135 : d.mission === 0 ? 86 : 65;
  if (distance(h, q) >= limit)
    return { x: q.x + (d.mission === 2 ? 46 : 0), y: q.y, goal: true };
  const u = nearest(h, list);
  if (u && distance(h, u) < Math.min(175, h.range)) return u;
  return { x: q.x + (d.mission === 2 ? 65 : 0), y: q.y, goal: true };
}
function theaterAI(m, dt) {
  const g = game,
    d = g.grand;
  if (m.fireUnit) {
    if (distance(m, d.camp) > 87) move(m, d.camp.x, d.camp.y, dt);
    else {
      m.hp = 0;
      d.roof = Math.max(
        0,
        d.roof - 0.055 * Math.sqrt(d.diff) * (d.stance === 3 ? 0.65 : 1),
      );
      fx("ring", m, { r: 96, c: "#fb6b41" }, 0.57);
      label(m, "火攻", "#ff945e");
    }
    return true;
  }
  if (m.forager) {
    m.x -= dt * m.v;
    m.walk = true;
    m.y = m.lane + Math.sin(m.x * 0.008) * 19;
    if (m.x < 102) {
      m.hp = 0;
      m.escaped = true;
      d.loss++;
      shout("糧車逃走 " + d.loss + " 輛");
    }
    return true;
  }
  return false;
}
function siegeParty(g) {
  const d = g.grand,
    k = d.mission,
    j = d.waves;
  const time = [10, 8, 7.6, 10.5, 11.7, 8.5][k];
  if (g.t < d.next) return;
  const limit = [4, 4, 5, 3, 3, 4][k];
  if (j >= limit) return;
  d.waves++;
  d.next = g.t + time;
  g.wave = d.waves;
  grandArmy(1, 39 + j * 5, 923, j % 2 === 1);
  grandArmy(0, 14, Math.max(128, g.hero.x - 143));
  if (k === 1) {
    for (let n = 0; n < 6 + j; n++) {
      let a = soldier(
        1,
        1,
        1050 + 26 * n,
        n % 2 ? 175 : 547,
        d.unit * 2 * d.diff,
        d.unit * 0.14,
        rand(75, 93),
      );
      a.fireUnit = true;
    }
    shout("火兵偷襲 · 第 " + d.waves + " 輪");
  } else if (k === 3) {
    let m = soldier(
      1,
      4,
      1190,
      [218, 512, 362][j],
      d.unit * (26 + 2 * j) * d.diff,
      0,
      65 + 4 * j,
    );
    m.forager = true;
    m.lane = m.y;
    m.structure = true;
    d.crates.push(m);
    shout("敵糧車出發 · " + (j + 1) + " / 3");
  } else if (k === 4) {
    let m = grandCaptain(1110, j % 2 ? 541 : 194, false);
    m.hp = m.max = Math.ceil(m.hp * 1.9);
    m.atk *= 1.35;
    m.v = 163;
    d.guardians.push(m);
    shout("偏將領兵出陣 · " + d.waves + "/3");
  }
}
function frontMission(g, dt) {
  const h = g.hero,
    d = g.grand,
    k = d.mission;
  siegeParty(g);
  if (k === 0 || k === 5) {
    let q = d.posts[d.stage];
    if (!q) return true;
    let ratio =
      g.units.filter((u) => u.side && distance(u, q) < 129).length > 9
        ? 0.7
        : 1;
    if (distance(h, q) < 118) {
      q.m = Math.min(1, q.m + dt * (k === 0 ? 0.105 : 0.179) * d.route * ratio);
      if (q.m === 1) {
        d.stage++;
        grandArmy(1, 28, 882, true);
        grandCaptain(q.x + 94, 392, false);
        shout("大軍推進 · " + d.stage + "/" + d.posts.length);
      }
    }
    return d.stage === d.posts.length;
  }
  if (k === 1)
    return d.waves === 4 && !g.units.some((u) => u.fireUnit && u.hp > 0);
  if (k === 2) {
    const cart = g.cart,
      near = distance(h, cart) < 216,
      enemy = g.units.some((u) => u.side && distance(u, cart) < 157);
    if (near) {
      cart.walk = true;
      cart.x = Math.min(
        1108,
        cart.x + dt * cart.v * d.route * (enemy ? 0.54 : 1),
      );
      cart.y = 367 + 85 * Math.sin((cart.x - 106) * 0.005);
    }
    return cart.x >= 1108;
  }
  if (k === 3) return d.waves === 3 && d.crates.every((b) => b.hp <= 0);
  if (k === 4) return d.waves === 3 && d.guardians.every((b) => b.hp <= 0);
  return false;
}
function theaterStep(dt) {
  const g = game,
    d = g.grand;
  if (g.t > 210 || d.roof <= 0 || d.loss >= 2) return finish(false);
  d.orders = d.orders.map((n) => Math.max(0, n - dt));
  if (g.auto && !d.tier) {
    if (
      d.orders[0] <= 0 &&
      (g.hero.hp < g.hero.max * 0.79 ||
        g.units.length - g.alive < 48 ||
        d.roof < 0.89)
    )
      grandCommand(0, true);
    if (d.orders[1] <= 0 && (g.alive > 5 || d.boss)) grandCommand(1, true);
  }
  fieldSupport(g, dt);
  if (!d.boss) {
    if (frontMission(g, dt)) {
      if (d.loss >= 2 || d.roof <= 0) return finish(false);
      d.bossAt = g.t;
      d.stage = 0;
      const m = grandCaptain(992, 352, true);
      m.fieldLord = d.lord;
      m.max = m.hp = Math.round(
        d.unit * 183 * d.diff * (d.practice ? 1 : 1 + 0.03 * d.level),
      );
      m.v = 78;
      d.nextHit = 0.81;
      d.next = g.t + 12;
      grandArmy(1, 48, 896, true);
      grandArmy(0, 14, 177);
      shout(marchBookData[d.lord].boss + "到陣");
    }
  } else {
    if (g.boss.hp <= 0) return finish(true);
    if (g.t > d.next) {
      d.next = g.t + 14;
      grandArmy(1, 25, 954, true);
    }
    theaterMoves(g, dt);
  }
}
function theaterProgress(g, d) {
  if (d.boss)
    return (
      marchBookData[d.lord].boss +
      (d.events.length ? " · " + marchBookData[d.lord].move : "")
    );
  let v;
  switch (d.mission) {
    case 0:
    case 5:
      v = d.stage + "/" + d.posts.length;
      break;
    case 1:
      v = Math.ceil(100 * d.roof) + "%　" + d.waves + "/4";
      break;
    case 2:
      v = Math.floor((g.cart.x - 106) / 10.02) + "%";
      break;
    case 3:
      v =
        d.crates.filter((c) => c.hp <= 0 && !c.escaped).length +
        "/3　走 " +
        d.loss;
      break;
    default:
      v = d.guardians.filter((c) => c.hp <= 0).length + "/3";
  }
  return lineMissions[d.mission][0] + "　" + v;
}
function theaterResult(win) {
  const g = game,
    d = g.grand,
    r = p.r;
  if (g.ended) return;
  g.ended = true;
  d.won = win;
  const h = marchBookData[d.lord],
    a = d.sparks + d.avoid;
  let main =
    armyPicture(
      d.lord,
      d.title,
      h.boss + "　·　" + lineMissions[d.mission][0],
    ) +
    row(
      "出動 " + num(d.total) + " 人　·　斬敵 " + num(g.kills),
      "歷時 " + Math.round(g.t) + " 秒",
    ) +
    row(
      "名將招式 · " + h.move,
      "避開 " + d.avoid + " 次　中招 " + d.sparks + " 次",
    );
  if (!win)
    main +=
      "<p>" +
      (d.loss >= 2
        ? "走甩兩輛糧車。守住左邊攔截線，見到糧車即刻轉目標。"
        : !d.roof
          ? "營門失守。盯實火攻兵，唔好畀佢哋衝入營。"
          : g.cart?.hp <= 0
            ? "衝車被破，靠近衝車用回春恢復耐久。"
            : g.t >= 210
              ? "軍令到期。留意戰場上金色旗陣，先處理目標。"
              : d.boss
                ? h.hint
                : lineMissions[d.mission][1]) +
      "</p>";
  if (d.practice) {
    modal(
      "end",
      win ? "試招過關" : "試招再練",
      main + "<p>演練唔派戰利品，城池同戰圖回合保持不變。</p>",
      btn("回江湖", "home();returnWorld()") +
        btn("兵符", "resumeMap()") +
        btn("再試", "retryTheater()", true),
      false,
    );
    return;
  }
  let lv = p.lv,
    original = r.warCash;
  let goal = campaignTurn(d.town, win),
    pay = warDividend(win),
    headline = goal ? "戰役達成" : win ? "攻城報捷" : "暫退整軍";
  const loot = win ? rewardStandard(d.lord, d.tier, g.t) : null;
  p.kills += g.kills;
  r.mastery[g.job] += Math.ceil(g.kills / 3);
  record("battle", g.kills);
  let silver = Math.round((win ? 80000 : 1000) + g.kills * 82 + 34000 * d.tier);
  p.cash += silver;
  r.eastBattle++;
  if (win) {
    const jade = 115 + 42 * d.tier;
    r.warCash += 10 + 3 * d.tier;
    r.contribution += 20;
    r.merit += 25;
    p.gold += jade;
    record("skirmish");
    record("province");
    if (goal) {
      const bonus = 1 + r.eastGoal;
      r.warCash += 70 * bonus;
      r.fieldPoints += 22 * bonus;
      p.gold += 700 * bonus;
      grantLevels(20 * bonus);
      main += row(
        "<b>" +
          campaignGoals[r.eastGoal][0] +
          " · 戰役達成</b><br><small>元寶 " +
          700 * bonus +
          "、印石 " +
          22 * bonus +
          "、軍餉 " +
          70 * bonus +
          "</small>",
        "升 " + 20 * bonus + " 級",
      );
    }
    grantLevels(4 + d.tier);
    main +=
      row(
        '<div class="goodRow">' +
          frontBadge(h.i) +
          "<div><b>" +
          h.drop +
          "　" +
          loot.grade +
          " 品</b><br><small>" +
          h.gift +
          "</small></div></div>",
        loot.first ? "新兵符" : loot.improved ? "品質提升" : "已化印石",
      ) +
      row(
        "元寶 +" +
          jade +
          "　·　軍餉 +" +
          (r.warCash - original - (goal ? 70 * (r.eastGoal + 1) : 0)),
        "銅錢 +" + num(silver + pay[0]),
      ) +
      (pay[1] ? row("屯田收益", "軍糧 +" + pay[1]) : "");
  }
  experience(Math.round(need() * (win ? g.kills * 0.0035 : 0.13)));
  const stats = eastBrief();
  main += row(
    "相連城池 " + stats.list.length + " / 61",
    "升 " + (p.lv - lv) + " 級",
  );
  if (r.eastCleared)
    main += "<p>戰役已經達成。你可以繼續收復其餘城池，或者開新局。</p>";
  save();
  render();
  tone(win ? 420 : 275, win ? 1290 : 76, 0.45);
  modal(
    "end",
    headline,
    main,
    btn("回江湖", "home();returnWorld()") +
      (win
        ? btn("兵符台", "home();returnWorld();fieldTrophy(" + d.lord + ")")
        : btn("再攻", "retryTheater()")) +
      btn("戰圖", "resumeMap()", true),
    false,
  );
}
function retryTheater() {
  const d = game?.grand;
  if (!game?.ended || d?.kind !== 5) return;
  home();
  returnWorld();
  if (d.practice) return rouseCampaign(d.lord, d.town, d.tier, true, d.mission);
  if (borderTargets().includes(d.town)) return leadArmy(d.town);
  warAtlas();
}
