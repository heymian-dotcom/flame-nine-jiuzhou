"use strict";
// The sovereign battles share movement, skills, player equipment and morale
// with the campaign. Only the objectives, reinforcements and results differ.
const grandModes = [
  ["十國遠征", "拔掉兩座軍旗，擋住側翼增援，再斬敵國主帥。", "bulwark0"],
  [
    "王都保衛",
    "守住西面城樓。截住帶火攻城兵，捱過五波，再斬攻城主將。",
    "bulwark0",
  ],
  [
    "皇城爭帝",
    "率軍佔領中央龍座，集齊 100 皇威，再擊敗兩名禁軍統領同皇城攝政王。",
    "court0",
  ],
  [
    "幫會奪城",
    "攻入城牆內圍，拆毀兩座軍械庫，再搶走敵將身上嘅城印。",
    "citadel",
  ],
  ["家族押鏢", "護送家族鏢隊經過五次截擊。家族戰車會沿路掃清伏兵。", "road"],
];
function warCouncil() {
  const r = p.r,
    foeName = country(r.enemies);
  let body =
    nationBanner() +
    '<div class="bannerField" style="--bg:' +
    artURL("bulwark0") +
    '"><b>' +
    country() +
    " 對 " +
    foeName +
    "</b><span>軍糧 " +
    num(r.warSupplies) +
    "　·　遠征降服 " +
    countConquered() +
    " 國</span></div>" +
    '<div class="smallLine">' +
    ranks
      .map((a, j) =>
        btn(
          a,
          "p.r.sovereignTier=" + j + ";save();warCouncil()",
          r.sovereignTier === j,
        ),
      )
      .join("") +
    "</div>" +
    row("<b>三橋烽火</b>　十二家族攻守王城",btn("三橋國戰","standardHub()",true))+
    theaterLine() +
    grandModes
      .map(([name, hint], i) =>
        row(
          "<b>" +
            name +
            (i === 1 && r.invasion
              ? " · " + country(r.invasion - 1) + "來犯"
              : "") +
            "</b><br><small>" +
            hint +
            "</small>",
          btn(
            ["出征", "守城", "帝位", "幫會", "押鏢"][i],
            i === 2
              ? "thronePanel()"
              : i > 2
                ? "clanPanel()"
                : "launchGrand(" + i + ")",
            !i,
          ),
        ),
      )
      .join("") +
    "<p>開戰時自動用最多 5 份軍糧，每份加派 3 人。護鏢、刺探、劫鏢可以補充。軍糧用盡照樣可以出兵。<br>Q 召援、E 萬箭、R 擂鼓。普通難度開自動會幫你指揮。國戰或守城勝出，接住十五分鐘野外打怪多兩成經驗。</p>";
  modal(
    "warCouncil",
    "十國戰事",
    body,
    btn("揀敵國", "nationPanel()") +
      btn("王城會戰", "siegePanel()") +
      btn("三橋國戰", "standardHub()", true),
  );
}
function launchGrand(kind, town = -1) {
  const r = p.r;
  if (!grandModes[kind] || (game && !game.ended)) return;
  if(kind===0&&r.enemies===r.eastOrigin&&r.origin!==r.eastOrigin)return toast("呢座係今局戰圖嘅開局國都。請揀另一個敵國，或者去十國戰圖換戰役。");
  if (kind === 2 && !emperorReady()) return thronePanel();
  if (kind === 3 && (!r.clan || town < 0 || town >= 6)) return clanPanel();
  if (kind === 4 && !r.guild) return toast("先喺家族創立炎武堂");
  if (kind === 4 && r.freight) return toast("先送完已入貨嘅皇鏢，再接家族鏢");
  const [label, , background] = grandModes[kind],
    scene = kind === 3 ? clanCities[town][2] : background,
    enemy = kind === 1 && r.invasion ? r.invasion - 1 : r.enemies;
  const title =
    kind === 2
      ? label
      : kind === 3
        ? clanCities[town][0] + " · 奪城"
        : kind === 4
          ? label + " · " + country()
          : label + " · " + country(enemy);
  if (game) home();
  terminateSeries();
  camp(kind === 4 ? 1 : 0);
  start(false, { kind, town, enemy, scene, title, tier: r.sovereignTier });
}
function prepareGrand(g, plan) {
  const r = p.r,
    t = plan.tier,
    kind = plan.kind;
  const base=region80(110+t*50+kind*7);
  const scale=base.atk*.44+base.hp*.024;
  const d = (g.grand = {
    ...plan,
    total: 0,
    orders: [3, 6],
    shots: [],
    posts: [],
    timed: 0,
    boss: false,
    unit: scale,
    regionHP:base.hp,
    stage: 0,
    reinforce: 0,
    next: 9,
    banner: 0,
    damage: 0,
    roof: 1,
    king: 0,
    turn: 0,
    food: Math.min(5, r.warSupplies),
    aid: 0,
    diff:
      [0.9, 1.55, 2.3][t] *
      clamp(
        0.86 +
          (0.14 * r.nationPower[plan.enemy]) /
            Math.max(1, r.nationPower[r.origin]),
        0.9,
        1.25,
      ),
  });
  if (kind === 5) return setupField(g, d);
  r.warSupplies -= d.food;
  g.hero.x = 355;
  g.hero.y = 397;
  g.morale = 30;
  g.wave = 1;
  // The relation between strong and weak states is bounded; high-level characters
  // can always choose the standard difficulty and earn their way back.
  g.f = scale * d.diff * 0.009;
  g.friend = scale * 0.01;
  if (kind === 0)
    d.posts = [
      { x: 549, y: 257 },
      { x: 895, y: 503 },
    ].map((o) => ({ ...o, m: 0 }));
  if (kind === 1) d.fort = { x: 149, y: 369 };
  if (kind === 2) d.seat = { x: 655, y: 370 };
  if (kind === 3)
    d.posts = [
      { x: 568, y: 502 },
      { x: 939, y: 252 },
    ].map((o) => ({ ...o, m: 0 }));
  if (kind === 4) {
    g.cart = soldier(
      0,
      4,
      112,
      372,
      scale * (302 + r.guild * 8 + r.chariot[0] * 18),
      0,
      29 + r.chariot[2] * 1.8,
    );
    g.hero.x = 195;
    g.wave = 0;
    d.next = 0;
  }
  const allies = (r.allyCountry ? 17 : 0) + d.food * 3 + (edict(2) ? 12 : 0);
  grandArmy(0, (kind === 4 ? 24 : 60) + allies, kind === 4 ? 245 : 401);
  grandArmy(1, kind === 4 ? 32 : 88, kind === 1 ? 903 : 834);
  if (kind === 4) g.wave = 1;
  if (kind === 2) grandCaptain(872, 258, false);
  deployWarCart(g);
  $("siegeOrders").hidden = false;
  $("hint").textContent = grandModes[kind][1];
  shout(d.title);
  save();
}
function grandArmy(side, n, x, flank = false) {
  const g = game,
    d = g.grand,
    r = p.r;
  const from = g.units.length;
  n = Math.min(
    n,
    (side ? 141 : 105) -
      g.units.filter((m) => m.hp > 0 && m.side === side).length,
  );
  if (n <= 0) return;
  army(side, n, x);

  for (let i = 0; i < n; i++) {
    const m = g.units[from + i],
      bow = m.kind === 2;
    const hp = side
      ? d.diff * (1 + 0.06 * d.stage)
      : (0.91 + 0.032 * r.drills[0]) *
        (r.origin === 8 ? 1.15 : 1) *
        (edict(3) ? 1.1 : 1);
    m.hp = m.max = Math.max(12, Math.round(d.unit * (bow ? 1.2 : 1.82) * hp));
    m.atk =
      d.unit *
      (bow ? 0.114 : 0.146) *
      (side ? Math.sqrt(d.diff) : 0.98 + 0.034 * r.drills[1]) *
      (edict(2) && !side ? 1.2 : 1);
    if (d.kind === 5) theaterSoldier(m, d);
    m.v *= side ? 1.1 : 1.21;
    if (side && flank) {
      m.x = rand(602, 1145);
      m.y = i % 2 ? rand(152, 198) : rand(536, 588);
    }
    if (side && d.kind === 1 && i % 5 === 0) {
      m.sapper = true;
      m.v = 91;
      m.hp = m.max = Math.round(m.hp * 1.2);
    }
    if (d.kind === 3) {
      if (side && d.town === 0 && i % 6 === 0) {
        m.x = 51;
        m.v *= 1.5;
      }
      if (side && d.town === 1) m.hp = m.max = Math.round(m.hp * 1.5);
      if (!side && d.town === 3 && bow) m.range *= 0.45;
      if (!side && d.town === 4) m.v *= 0.76;
    }
    if (side && d.kind === 4 && i % 4 === 0) {
      m.raider = true;
      m.atk *= 2;
    }
    if (side) {
      if (d.enemy === 2 || d.enemy === 6) m.v *= 1.16;
      if (d.enemy === 4 || d.enemy === 1) m.hp = m.max = Math.ceil(m.hp * 1.09);
      if (d.enemy === 8 || d.enemy === 9) m.range += 18;
      if (d.enemy === 0 || d.enemy === 3) m.atk *= 1.08;
    }
  }
}
function grandCaptain(x, y, final) {
  const g = game,
    d = g.grand;
  let m = soldier(
    1,
    3,
    x,
    y,
    Math.round(d.unit * (final ? 103 : 33) * d.diff),
    d.unit * (final ? 1.6 : 1.05) * Math.sqrt(d.diff),
    88,
  );
  m.cast = 1.4;
  m.lieutenant = !final;
  if (final) {
    g.boss = m;
    d.boss = true;
    shout(d.kind === 2 ? "攝政王現身" : "主帥親臨");
  }
  return m;
}
function grandTarget(g, list) {
  const d = g.grand,
    h = g.hero;
  if (d.kind === 5) return theaterAim(g, list);
  if (d.kind === 4) {
    const u = nearest(
      g.cart,
      list.filter((m) => m.raider && m.hp > 0),
    );
    if (u) return u;
  }
  if (d.kind === 1) {
    const enemy = nearest(
      d.fort,
      list.filter((m) => m.sapper && m.hp > 0),
    );
    if (enemy && distance(enemy, d.fort) < 681) return enemy;
  }
  const anchor =
    d.posts.find((q) => q.m < 1) ||
    (d.kind === 2 && d.king < 100 ? d.seat : null);
  if (anchor) {
    const near = nearest(anchor, list);
    if (near && distance(near, anchor) < 96 && distance(h, anchor) < 139)
      return near;
    if (distance(h, anchor) > 19) return { ...anchor, goal: true };
    return near && distance(near, anchor) < Math.max(95, h.range) ? near : null;
  }
  return nearest(h, list);
}
function grandAI(m, dt) {
  const d = game.grand;
  if (m.truck) {
    chariotStep(game, m, dt);
    return true;
  }
  if (d.kind === 5 && theaterAI(m, dt)) return true;
  if (m.sapper) {
    if (distance(m, d.fort) > 71) move(m, d.fort.x, d.fort.y, dt);
    else if (m.cd <= 0) {
      d.roof = Math.max(
        0,
        d.roof - 0.018 * d.diff * (p.r.clan === 3 ? 0.7 : 1),
      );
      m.cd = 1.3;
      m.swing = 0.28;
      fx("ring", m, { r: 62, c: "#fc7840" }, 0.37);
    }
    return true;
  }
  return false;
}
function grandCommand(i, auto = false) {
  const g = game,
    d = g?.grand;
  if (!d || g.paused || g.ended || d.orders[i] > 0) return;
  let enemies = g.units.filter((m) => m.side && m.hp > 0);
  if (i === 0) {
    grandArmy(
      0,
      21 + (d.kind === 5 && frontOn(2) ? 8 : 0),
      Math.max(98, g.hero.x - 89),
    );
    for (let m of g.units)
      if (!m.side && m.hp > 0) m.hp = Math.min(m.max, m.hp + m.max * 0.24);
    if (d.kind === 5 && d.mission === 1) d.roof = Math.min(1, d.roof + 0.16);
    if (d.kind === 1) d.roof = Math.min(1, d.roof + 0.105);
    fx("ring", g.hero, { r: 242, c: "#65ffd5" }, 0.56);
    label(g.hero, "援軍到陣", "#bdf9f7");
    d.orders[i] = 18;
  } else {
    const a = g.lock?.hp > 0 ? g.lock : nearest(d.fort || g.hero, enemies);
    if (!a) return;
    for (let m of enemies)
      if (distance(m, a) < (d.kind === 5 && frontOn(4) ? 327 : 247)) {
        fx("arrow", g.hero, { tx: m.x, ty: m.y }, 0.19);
        hit(m, d.unit * (1.7 + 0.1 * p.r.drills[2]));
      }
    fx("ring", a, { r: 225, c: "#ffaf45" }, 0.55);
    d.orders[i] = 12;
    tone(550, 130, 0.34);
  }
  if (!auto) shout(i ? "萬箭齊發" : "家國同袍");
}
function grandStep(dt) {
  const g = game,
    d = g.grand,
    r = p.r,
    h = g.hero;
  if (d.kind === 5) return theaterStep(dt);
  if (g.t > 195 || d.roof <= 0 || h.hp <= 0 || g.cart?.hp <= 0)
    return finish(false);
  d.orders = d.orders.map((v) => Math.max(0, v - dt));
  if (g.auto && !d.tier) {
    if (
      !d.orders[0] &&
      (h.hp < h.max * 0.81 ||
        g.units.length - g.alive < 35 ||
        d.roof < 0.88 ||
        g.cart?.hp < g.cart?.max * 0.85)
    )
      grandCommand(0, true);
    if (!d.orders[1] && g.alive > 6) grandCommand(1, true);
  }
  if (d.kind === 4) {
    const cart = g.cart;
    if (
      !g.alive ||
      (cart.hp > cart.max * 0.27 &&
        g.units.every(
          (m) => !(m.raider && m.hp > 0 && distance(m, cart) < 175),
        ))
    ) {
      cart.walk = true;
      cart.x = Math.min(1162, cart.x + cart.v * dt * (g.alive ? 0.44 : 1));
      cart.y = 363 + 53 * Math.sin(cart.x * 0.007);
    }
    if (g.wave < 5 && cart.x > 163 + g.wave * 175) {
      g.wave++;
      d.stage++;
      grandArmy(1, 29 + g.wave * 6, 850, true);
      grandArmy(0, 10, cart.x + 87);
      shout("敵騎截鏢 · 第 " + g.wave + " 波");
    }
    if (cart.x >= 1160 && g.alive <= 2) return finish(true);
    return;
  }
  if (d.kind === 3) cityTurn(g, dt);
  if (d.kind === 0 || d.kind === 3) {
    const q = d.posts.find((o) => o.m < 1);
    if (q) {
      const present = distance(q, h) < 125;
      const hands = g.units.filter(
        (m) => m.side === 0 && distance(m, q) < 118,
      ).length;
      const around = g.units.filter(
        (m) => m.side === 1 && distance(m, q) < 118,
      ).length;
      const speed = present ? (d.kind === 3 ? 0.083 : 0.099) : 0;
      q.m = Math.min(
        1,
        q.m +
          dt * (speed + Math.min(6, hands) * 0.012) * (around > 6 ? 0.56 : 1),
      );
      if (q.m >= 1) {
        d.stage++;
        grandArmy(1, 55, 928, true);
        grandArmy(0, 23, q.x - 122);
        g.wave++;
        if (d.town === 4) grandCaptain(q.x + 99, 462, false);
        grandCaptain(q.x + 176, 376, false);
        shout(d.kind === 0 ? "拔旗 · 敵將出動" : "糧庫已破");
      }
    }
  }
  if (d.kind === 1) {
    const t = g.t;
    if (d.stage < 4 && t >= 10.5 * (d.stage + 1)) {
      d.stage++;
      g.wave++;
      grandArmy(1, 50 + d.stage * 5, 964, d.stage === 3);
      grandArmy(0, 19, 287);
      shout("守城 · 第 " + g.wave + " 波");
    }
  }
  if (d.kind === 2) {
    const nearby = g.units.filter(
      (m) => m.side && distance(m, d.seat) < 168,
    ).length;
    if (distance(h, d.seat) < 124)
      d.king = Math.min(100, d.king + dt * (nearby > 6 ? 1.49 : 2.45));
    if (d.stage < 3 && d.king >= 25 * (d.stage + 1)) {
      d.stage++;
      g.wave++;
      grandArmy(1, 76, 951, true);
      grandArmy(0, 19, 336);
      if (d.stage === 2) grandCaptain(844, 465, false);
      shout("皇威　" + Math.floor(d.king));
    }
  }
  if (!d.boss && g.t >= d.next && d.kind !== 1) {
    d.next += 11;
    grandArmy(1, 37, 945, true);
    grandArmy(0, 12, 408);
  }
  const ready =
    d.kind === 1 ? d.stage >= 4 : d.kind === 2 ? d.king >= 100 : d.stage >= 2;
  if (ready && !d.boss && g.alive < 29) {
    grandCaptain(1044, 364, true);
    grandArmy(1, 24, 1050);
  }
  if (
    d.boss &&
    g.boss.hp <= 0 &&
    (d.kind !== 2 || !g.units.some((m) => m.lieutenant && m.hp > 0))
  )
    finish(true);
}
function grandProgress() {
  const g = game,
    d = g.grand;
  ["Q 召援", "E 萬箭"].forEach((label, i) => {
    const text = d.orders[i] > 0 ? label + " " + Math.ceil(d.orders[i]) : label;
    if ($("strat" + i).textContent !== text) $("strat" + i).textContent = text;
  });
  if (d.kind === 5) return theaterProgress(g, d);
  if (d.boss) return "擊敗敵方主帥";
  return [
    "奪旗 " + d.stage + "/2",
    "城防 " + Math.ceil(100 * d.roof) + "% · " + g.wave + "/5",
    "皇威 " + Math.floor(d.king) + "/100",
    "軍械庫 " + d.stage + "/2",
    "第 " +
      g.wave +
      " 波　鏢程 " +
      Math.floor(100 * clamp(((g.cart?.x || 112) - 112) / 1048, 0, 1)) +
      "%",
  ][d.kind];
}
function paintGrand() {
  const g = game,
    d = g.grand;
  if (d.kind === 5) return paintTheater(g, d);
  cityWeather(d);
  for (const [i, q] of d.posts.entries()) {
    ellipse(
      q.x,
      q.y,
      123,
      86,
      q.m >= 1 ? "#59da9e40" : "#f4c84938",
      q.m >= 1 ? "#76e4c3" : "#ffd35b",
      4,
    );
    if (d.kind === 3 && q.m < 1) enginePic(4, q.x, q.y, 116);
    else {
      ctx.fillStyle = "#502c11";
      ctx.fillRect(q.x - 3, q.y - 80, 6, 83);
      ctx.fillStyle = q.m >= 1 ? "#bd391f" : "#3e80c5";
      ctx.fillRect(q.x, q.y - 80, 49, 33);
    }
    word(
      q.m >= 1
        ? "已奪"
        : i > d.stage
          ? "未開"
          : (d.kind === 3 ? "焚毀 " : "奪旗 ") + Math.floor(100 * q.m) + "%",
      q.x,
      q.y + 61,
      21,
    );
  }
  if (d.kind === 1) {
    enginePic(4, d.fort.x, d.fort.y + 36, 162);
    word("王都 " + Math.ceil(100 * d.roof) + "%", 149, 432, 22);
  }
  if (d.kind === 2) {
    ellipse(d.seat.x, d.seat.y, 125, 122, "#efb83541", "#fbe197", 4);
    word("龍座 · " + Math.floor(d.king) + "%", d.seat.x, d.seat.y + 83, 24);
  }
}
function backToCouncil(kind) {
  home();
  returnWorld();
  if (kind >= 3) return clanPanel();
  if (kind === 2) return thronePanel();
  warCouncil();
}
function grandResult(win) {
  const g = game,
    d = g.grand,
    r = p.r,
    k = d.kind;
  if (d.kind === 5) return theaterResult(win);
  if (g.ended) return;
  g.ended = true;
  const exp = Math.round(
    need() *
      ((win ? [2.7, 2.6, 4.9, 2.85, 2.33][k] : 0.1) + g.kills * 0.003) *
      bonus[d.tier],
  );
  const coins = Math.round(
    (win
      ? k === 4
        ? 92000 * (1 + (g.stateCargo ? 0.5 : 0) + (g.goldPass ? 0.5 : 0))
        : 35000
      : 2000) *
      bonus[d.tier] +
      g.kills * 66,
  );
  const original = r.warCash;
  p.cash += coins;
  p.kills += g.kills;
  r.mastery[g.job] += Math.ceil(g.kills / 3);
  record("battle", g.kills);
  let result = "";
  if (win) {
    if (k === 0) {
      r.expeditionWins++;
      setFlag80(r,"vassals",d.enemy,r.origin+1);
      r.merit += 18;
      worldNews(0, r.origin, d.enemy);
      result = country(d.enemy) + "臣服　·　合計 " + countConquered() + " 國";
    }
    if (k === 1) result = "城防餘 " + Math.ceil(100 * d.roof) + "%　王都得保";
    if (k === 2) {
      r.imperialWins++;
      setFlag80(r,"palaceMaster",0,r.origin+1);
      r.merit += 60;
      worldNews(8, r.origin, d.enemy);
      result = country() + "一統皇城　·　攻血 +4%";
    }
    if (k === 3 || k === 4) result = clanPayout(d);
    record(["skirmish", "defence", "skirmish", "guildwar", "familyCart"][k]);
    if (k === 4) record("cart");
    r.warCash += 4 + d.tier * 2;
    r.tigers += 3 + d.tier * 2;
    r.shards += 7 + 2 * d.tier;
    r.contribution += 20;
    p.gold += 86 + 40 * d.tier;
  } else
    result = d.roof <= 0 ? "城門失守" : g.t >= 195 ? "時限已到" : "主力潰散";
  experience(exp);
  let gear = "";
  if (win) {
    const relic =
      p.lv >= 360
        ? farReward(farIndex(), d.tier > 0, 2)
        : drop(p.lv >= 220 ? 6 : p.lv >= 180 ? 5 : 4);
    addLoot(relic);
    gear = item(relic, "", "已存入武庫");
    if (g.prize) addLoot(g.prize);
    if (r.autoEquip) wearBest();
  }
  save();
  render();
  tone(win ? 430 : 270, win ? 1200 : 66, 0.49);
  modal(
    "end",
    win ? "鳴金報捷" : "退兵整軍",
    "<center><b>" +
      d.title +
      "</b><p>" +
      result +
      "</p>雙方共出動 " +
      num(d.total + 1) +
      " 人　·　斬敵 " +
      num(g.kills) +
      "　·　" +
      Math.ceil(g.t) +
      " 秒</center>" +
      row("經驗 +" + num(paceXP(exp)), "銅錢 +" + num(coins)) +
      (win
        ? row(
            "軍餉 +" + (r.warCash - original),
            "元寶 +" + (86 + 40 * d.tier) + "　·　虎符 +" + (3 + 2 * d.tier),
          ) +
          gear +
          (k <= 2 ? "<p>得勝令 · 野外經驗 +20%　十五分鐘</p>" : "")
        : ""),
    btn("回江湖", "home();returnWorld()") +
      btn("回戰事", "backToCouncil(" + k + ")") +
      btn("再戰", "launchGrand(" + k + "," + d.town + ")", true),
    false,
  );
}
