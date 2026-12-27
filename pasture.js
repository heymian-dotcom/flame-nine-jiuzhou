"use strict";
const wildlife = [
  [
    "九尾雪狐",
    "靈火連彈，連擊一個目標三次。",
    "經常轉彎，會回頭搵你。",
    127,
    4.05,
  ],
  [
    "焰翼豹",
    "對血量少過四成嘅敵人發動撲殺。",
    "沿直線疾衝，再歇一陣。",
    171,
    3.5,
  ],
  ["玄冰鼉", "開冰甲護主。", "慢慢行，受驚就會縮成一團。", 96, 3.1],
  ["春山鹿", "低血量會為你補血。", "跟住花香繞圈走。", 154, 3.75],
  ["丹鳳", "火翼橫掃，最多燒到六人。", "忽快忽慢，向外圍飛。", 182, 3.25],
  [
    "魔晶蠍",
    "毒刺凍結附近普通敵人，會打傷首領。",
    "倒行、急停，會鑽入草叢。",
    134,
    2.9,
  ],
  ["金栗", "騎乘時移速額外 +12%。", "脾氣溫馴，從西往東跑。", 193, 4.25],
  ["碧霄", "騎乘時額外氣血 +6%。", "追住水聲，會折返。", 188, 3.4],
  ["夜魅", "騎乘時額外攻擊 +5%。", "警覺極高，會連續衝刺。", 224, 3.22],
];
const tackInfo = [
  ["馬鞍", "氣血", 0.012],
  ["馬蹬", "攻擊", 0.008],
  ["蹄鐵", "移速", 0.008],
  ["護額", "暴擊", 0.003],
];
function pastureDefaults() {
  return {
    animals: Array(9).fill(0),
    beastLevel: Array(6).fill(0),
    stable: 0,
    withBeast: 0,
    horseTack: [0, 0, 0, 0],
    beastXp: 0,
  };
}
function readPasture(r) {
  if (r.stable > 3 || !r.animals[r.stable + 5]) r.stable = 0;
  if (r.withBeast > 6 || !r.animals[r.withBeast - 1]) r.withBeast = 0;
  r.horseTack = r.horseTack.slice(0, 4).map((n) => Math.min(15, n));
  r.beastLevel = r.beastLevel.slice(0, 6).map((n) => Math.min(30, n));
}
function tackBonus(i) {
  let r = p.r;
  if (!r.mounted) return 0;
  return (
    r.horseTack[i] * tackInfo[i][2] +
    (r.stable === 1 && i === 2
      ? 0.12
      : r.stable === 2 && i === 0
        ? 0.06
        : r.stable === 3 && i === 1
          ? 0.05
          : 0)
  );
}
function beastIcon(i) {
  return atlasSprite(i >= 6 ? "steeds0" : "beasts0", i % 6, "schoolArt");
}
function pasturePanel(tab = 0) {
  const r = p.r;
  if (menu === "pasture" && pasturePanel.tab !== tab) menu = "changeTab";
  pasturePanel.tab = tab;
  const banner =
    '<div class="bannerField" style="--bg:' +
    artURL("pasture0") +
    '"><b>雲澤牧場</b><span>獸魂契 ' +
    r.petSeal +
    " · 御獸糧 " +
    r.petFeed +
    " · 馴服 " +
    r.animals.filter(Boolean).length +
    " / 9</span></div>";
  let body =
    banner +
    atlasTabs(["異獸", "良駒", "馬具"], tab, "pasturePanel") +
    (tab === 0
      ? row("育獸院 · " + nestSummary(), btn("繁育", "nestPanel()", true))
      : "");
  if (tab === 2) {
    body +=
      "<p>騎乘先會生效，轉馬或換坐騎外觀都保留。<br>晶礦 " +
      num(r.ore) +
      "　靈砂 " +
      num(r.coreDust) +
      "　銅錢 " +
      num(p.cash) +
      "</p>";
    body += tackInfo
      .map(([n, k, v], i) => {
        const l = r.horseTack[i],
          q = l + 1;
        return row(
          "<b>" +
            n +
            " " +
            l +
            " 階</b>　" +
            k +
            " +" +
            (l * v * 100).toFixed(1) +
            "%<br><small>" +
            (q <= 15
              ? num(q * 6000) +
                " 銅錢　" +
                q * 2 +
                " 礦" +
                (q >= 6 ? "　" + Math.floor(q / 3) + " 砂" : "")
              : "已達頂級") +
            "</small>",
          btn("打造", "fitTack(" + i + ")", true, l >= 15),
        );
      })
      .join("");
  } else {
    body +=
      "<p>跟住目標，綠圈收細時撳結契。成功先扣一張獸魂契。<br>" +
      (tab
        ? "捕獲可以即刻騎。馬具同原本騎術繼續有效。"
        : "每隻異獸各有一招。收服後可以用御獸糧培養，另可帶原本戰寵。") +
      "</p>";
    body += wildlife
      .map(([name, ability], i) => {
        if (tab ? i < 6 : i >= 6) return "";
        const horse = i >= 6,
          on = horse ? r.mounted && r.stable === i - 5 : r.withBeast === i + 1;
        return (
          '<div class="friendLine">' +
          beastIcon(i) +
          "<div><b>" +
          name +
          (on
            ? " · 同行"
            : r.animals[i]
              ? horse
                ? " · 已馴服"
                : " · Lv." + r.beastLevel[i]
              : "") +
          "</b><br><small>" +
          ability +
          "</small></div><div>" +
          btn("追捕", "beastIntro(" + i + ")", !r.animals[i]) +
          (r.animals[i]
            ? btn(horse ? "騎乘" : "培養", "carePanel(" + i + ")", !on)
            : "") +
          "</div></div>"
        );
      })
      .join("");
    body += row(
      "煉契 · 兩粒寶石同三株草藥做一張",
      btn("製作", "makeSeal(" + tab + ")"),
    );
  }
  modal(
    "pasture",
    "馴獸場",
    body,
    btn("夥伴", "worldPanel('team')") +
      btn("商城", "mall(2)") +
      btn("採集", "worldPanel('work')"),
  );
}
function makeSeal(tab) {
  let r = p.r;
  if (r.herb < 3 || r.gem < 2) return toast("要兩粒寶石同三株草藥");
  r.herb -= 3;
  r.gem -= 2;
  r.petSeal++;
  record("craft");
  save();
  pasturePanel(tab);
}
function fitTack(i) {
  const r = p.r,
    n = r.horseTack[i] + 1,
    need = n >= 6 ? Math.floor(n / 3) : 0;
  if (n > 15) return;
  if (r.ore < n * 2 || r.coreDust < need || p.cash < 6000 * n)
    return toast("先準備齊所需物資");
  r.ore -= n * 2;
  r.coreDust -= need;
  p.cash -= 6000 * n;
  r.horseTack[i]++;
  record("craft");
  save();
  pasturePanel(2);
}
function carePanel(i) {
  const r = p.r;
  if (!r.animals[i]) return;
  const horse = i >= 6,
    active = horse ? r.mounted && r.stable === i - 5 : r.withBeast === i + 1,
    lv = r.beastLevel[i],
    feed = 1 + Math.floor(lv / 6);
  modal(
    "care",
    wildlife[i][0],
    '<div class="schoolLine">' +
      beastIcon(i) +
      "<div><b>" +
      (horse ? "騎術 " + r.horse + " 級" : "異獸 " + lv + " 級") +
      "</b><br><small>" +
      wildlife[i][1] +
      "</small></div></div>" +
      "<p>累計馴服 " +
      r.animals[i] +
      " 隻。重複捕獲獲得御獸糧同靈砂。</p>" +
      (horse
        ? row(
            "騎乘期間馬具會生效，商城外觀可另外切換。",
            btn("馬具", "pasturePanel(2)"),
          )
        : row(
            "御獸糧 " +
              r.petFeed +
              "　·　每級提升攻擊同戰技 5%<br><small>異獸會跟你落野外、副本，軍營定期施展戰技。</small>",
            btn(
              lv >= 30 ? "已滿" : "餵 " + feed + " 糧",
              "nurture(" + i + ")",
              false,
              lv >= 30,
            ),
          )),
    btn("牧場", "pasturePanel(" + (horse ? 1 : 0) + ")") +
      btn("再捉", "beastIntro(" + i + ")") +
      btn(
        active ? "收起" : horse ? "騎乘" : "同行",
        "selectAnimal(" + i + ")",
        true,
      ),
  );
}
function selectAnimal(i) {
  const r = p.r;
  if (!r.animals[i]) return;
  if (i >= 6) {
    if (r.mounted && r.stable === i - 5) {
      r.stable = 0;
      r.mounted = false;
    } else {
      r.horse = Math.max(1, r.horse);
      r.stable = i - 5;
      r.mounted = true;
      r.skinMount = 0; r.bRegalia=0;
    }
  } else r.withBeast = r.withBeast === i + 1 ? 0 : i + 1;
  save();
  carePanel(i);
}
function nurture(i) {
  const r = p.r,
    l = r.beastLevel[i],
    n = 1 + Math.floor(l / 6);
  if (l >= 30 || !r.animals[i]) return;
  if (r.petFeed < n) return toast("御獸糧不足，重複捕捉或去商城補充");
  r.beastLevel[i]++;
  r.petFeed -= n;
  save();
  carePanel(i);
}
function beastIntro(i) {
  const r = p.r,
    tab = i >= 6 ? 1 : 0;
  modal(
    "huntIntro",
    wildlife[i][0],
    '<div class="schoolLine">' +
      beastIcon(i) +
      "<div><b>" +
      wildlife[i][0] +
      "</b><br><small>" +
      wildlife[i][2] +
      "</small></div></div>" +
      "<h3>九十秒內結契四次</h3><p>點目標跟住跑，或者自己用方向鍵。行入外圈，等內圈變綠，撳 Q 結契。準確命中白色範圍會有額外糧。<br>E 誘餌可以定住目標，R 疾跑兩秒半。進場有三份免費誘餌。</p>" +
      row(
        "持有獸魂契 " + r.petSeal + " 張，成功先用一張。",
        btn("商城", "mall(2)"),
      ),
    btn("牧場", "pasturePanel(" + tab + ")") +
      btn("自動", "goTame(" + i + ",true)", false, !r.petSeal) +
      btn("手動追捕", "goTame(" + i + ",false)", true, !r.petSeal),
  );
}
function goTame(i, auto = false) {
  if (!wildlife[i] || !p.r.petSeal) return toast("需要獸魂契");
  saveWorld();
  newMap("herd", wildlife[i][0] + " · 追捕", "pasture0", p.lv, 1045, 703);
  worldArt(i >= 6 ? "steeds0" : "beasts0");
  let m = spawn(1290, 620, i % 6);
  m.name = wildlife[i][0];
  m.herd = i + 1;
  W.herd = {
    i,
    m,
    auto,
    follow: true,
    t: 0,
    beat: 0,
    sprint: 0,
    slow: 0,
    coast: 0,
    ready: [0, 0, 0],
    goal: null,
    taps: 0,
    perfect: 0,
    baits: 3,
    skip: 0,
  };
  $("realm").classList.add("taming");
  updateHerd();
}
function huntPoint(to) {
  const v = W.herd;
  if (!v || W.clear || menu) return;
  v.follow = distance(to, v.m) < 137;
  W.to = v.follow ? null : to;
}
function tameKey(e, k) {
  if (k === "escape") beastPause();
  if (k === " ") {
    e.preventDefault();
    tameAction(3);
    return;
  }
  if ("qer".includes(k) && k.length === 1) {
    tameAction("qer".indexOf(k));
    return;
  }
  if (
    [
      "arrowleft",
      "arrowright",
      "arrowup",
      "arrowdown",
      "a",
      "d",
      "s",
      "w",
    ].includes(k)
  ) {
    keys.add(k);
    e.preventDefault();
  }
}
function beastPause() {
  if (!W.herd) return;
  keys.clear();
  modal(
    "pauseTaming",
    "暫停追捕",
    "<p>行入金圈，等細圈變綠嗰刻撳 Q。<br>點目標會自動跟住跑，撳空白鍵開關自動結契。</p>",
    btn("離開", "leaveHerd()") + btn("繼續", "closePanel()", true),
    false,
  );
}
function leaveHerd(detail = false) {
  let t = W.herd?.i;
  travel(0);
  if (detail) carePanel(t);
  else pasturePanel(t >= 6 ? 1 : 0);
}
function tameAction(k) {
  let v = W.herd;
  if (!v || W.clear || menu) return;
  const h = W.hero,
    m = v.m,
    d = distance(h, m);
  if (k === 3) {
    v.auto = !v.auto;
    v.follow = true;
    W.to = null;
    updateHerd();
    return;
  }
  if (v.ready[k] > 0) return;
  if (k === 1) {
    if (!v.baits) return;
    v.ready[1] = 4.4;
    v.slow = 3.2;
    v.baits--;
    fxW("halo", m.x, m.y, { r: 169, c: "#ffd264" });
    return;
  }
  if (k === 2) {
    v.sprint = 2.5;
    v.ready[2] = 6.4;
    return;
  }
  if (d > 179) {
    v.follow = true;
    W.to = null;
    pop(h, "行近啲", "#ffc99e");
    return;
  }
  const diff = Math.abs(v.beat - 0.755);
  if (diff > 0.146 || v.skip === v.cycle) {
    v.ready[0] = 0.68;
    pop(m, v.skip === v.cycle ? "等下次" : "太早或太遲", "#ff956d");
    return;
  }
  v.skip = v.cycle;
  v.ready[0] = 0.6;
  v.taps++;
  let exact = diff <= 0.045 && !v.auto;
  if (exact) v.perfect++;
  pop(h, (exact ? "完美 · " : "結契 ") + v.taps + " / 4", "#93ffea", 26);
  fxW("halo", m.x, m.y, { r: 190, c: "#83fdcb" });
  v.goal = null;
  v.slow = 0;
  tone(562 + v.taps * 38, 1190, 0.21);
  if (v.taps === 4) finishTaming(true);
}
function herdStep(dt) {
  const v = W.herd,
    m = v.m,
    h = W.hero,
    i = v.i,
    data = wildlife[i],
    a = W.stats;
  if ((v.t += dt) > 90) return finishTaming(false);
  v.beat = (v.t % data[4]) / data[4];
  v.cycle = 1 + Math.floor(v.t / data[4]);
  v.sprint -= dt;
  v.slow -= dt;
  v.coast -= dt;
  v.ready = v.ready.map((q) => Math.max(0, q - dt));
  m.walk = h.walk = false;
  if (!v.goal || distance(m, v.goal) < 33) {
    v.goal = { x: rand(550, 1840), y: rand(394, 951) };
    if (i === 0 && v.cycle % 2 === 0)
      v.goal = { x: h.x + rand(-138, 107), y: h.y + rand(-133, 116) };
    if (i === 1 || i === 6) v.goal.x = m.x < 1150 ? 1810 : 620;
    if (i === 3) {
      v.goal.x = 1130 + 395 * Math.cos(v.t * 0.41);
      v.goal.y = 670 + 220 * Math.sin(v.t * 0.41);
    }
    if (i === 7) v.goal.y = m.y < 669 ? 848 : 415;
    if ((i === 1 || i === 5) && v.slow <= 0) v.coast = 1.28;
  }
  let speed =
    data[3] *
    (i === 4 || i === 8 ? 1 + 0.5 * Math.sin(v.t * 2.5) : 1) *
    (v.slow > 0 || v.coast > 0 ? 0.03 : 1);
  walkW(m, v.goal, speed, dt);
  let dx =
      +(keys.has("d") || keys.has("arrowright")) -
      +(keys.has("a") || keys.has("arrowleft")),
    dy =
      +(keys.has("s") || keys.has("arrowdown")) -
      +(keys.has("w") || keys.has("arrowup"));
  if (dx || dy) {
    v.follow = false;
    W.to = { x: h.x + dx * 69, y: h.y + dy * 69 };
  }
  if (v.auto) {
    v.follow = true;
    if (distance(m, h) > 193) {
      if (v.baits && v.beat > 0.44) tameAction(1);
      else tameAction(2);
    }
    if (
      v.beat > 0.79 &&
      v.beat < 0.89 &&
      v.cycle !== v.skip &&
      distance(m, h) < 175
    )
      tameAction(0);
  }
  if (W.clear) return;
  if ((v.follow && distance(m, h) > 83) || (!v.follow && W.to))
    walkW(h, v.follow ? m : W.to, a.speed * (v.sprint > 0 ? 1.85 : 1), dt);
}
function finishTaming(win) {
  let v = W.herd,
    r = p.r;
  if (!v || W.clear) return;
  W.clear = true;
  let msg = "時間到，獸魂契會保留。";
  if (win && r.petSeal > 0) {
    r.petSeal--;
    r.animals[v.i]++;
    r.petFeed += v.perfect + (r.animals[v.i] > 1 ? 3 : 1);
    if (r.animals[v.i] > 1) r.coreDust++;
    if (v.i < 6) {
      r.beastLevel[v.i] = Math.max(1, r.beastLevel[v.i]);
      r.withBeast = v.i + 1;
    } else {
      r.horse = Math.max(r.horse, 1);
      r.stable = v.i - 5;
      r.mounted = true;
      r.skinMount = 0; r.bRegalia=0;
    }
    experience(Math.round(need() * 0.45));
    record("tame");
    save();
    msg =
      wildlife[v.i][0] +
      " 已同行　·　完美結契 " +
      v.perfect +
      " 次<br>御獸糧 +" +
      (v.perfect + (r.animals[v.i] > 1 ? 3 : 1)) +
      (r.animals[v.i] > 1 ? "　·　靈砂 +1" : "");
  }
  modal(
    "tamed",
    win ? "結契成功" : "追捕結束",
    "<center>" + beastIcon(v.i) + "<p>" + msg + "</p></center>",
    btn("牧場", "leaveHerd()") +
      (win
        ? btn("查看", "leaveHerd(true)", true)
        : btn("再試", "goTame(" + v.i + "," + v.auto + ")", true)),
    false,
  );
}
function herdCircle() {
  const v = W.herd;
  if (!v) return;
  const m = v.m,
    close = distance(m, W.hero) < 179,
    ready = v.skip !== v.cycle && Math.abs(v.beat - 0.755) < 0.146;
  const tint = ready ? "#70ffc3" : "#ffe079",
    s = 0.27 + 0.73 * (1 - v.beat);
  oval(m.x, m.y, 179, 152, ready ? "#29fb992f" : "#b9981618", tint, 3);
  oval(m.x, m.y, 176 * s, 150 * s, null, tint, 6);
  if (v.slow > 0) textW("誘餌", m.x, m.y + 76, 19, "#ffd275");
  if (!close || ready)
    textW(close ? "撳 Q 結契" : "追上去", m.x, m.y + 44, 24, tint);
}
function updateHerd() {
  const v = W.herd;
  if (!v) return;
  let ready =
    v.skip !== v.cycle &&
    Math.abs(v.beat - 0.755) < 0.146 &&
    distance(v.m, W.hero) <= 179;
  setWorld(
    "herdPanel",
    '<div class="huntTitle"><b>' +
      wildlife[v.i][0] +
      "　結契 " +
      v.taps +
      " / 4</b>　餘 " +
      Math.ceil(90 - v.t) +
      ' 秒</div><div class="huntBar"><div></div><i style="left:' +
      Math.round(v.beat * 100) +
      '%"></i></div><span>' +
      (v.skip === v.cycle
        ? "等下一輪"
        : ready
          ? "撳 Q · 結契"
          : distance(W.hero, v.m) > 179
            ? "行入金圈"
            : "等游標進入綠色位置") +
      "</span>",
  );
  let keyText = [
    "Q 結契",
    "E 誘餌 ×" + v.baits,
    "R 疾跑",
    v.auto ? "自動中" : "手動",
  ];
  keyText.forEach((t, j) => {
    const b = $("tame" + j);
    let cd = v.ready[j] || 0;
    let label = cd > 0 ? Math.ceil(cd) + " 秒" : t;
    if (b.textContent !== label) b.textContent = label;
    b.classList.toggle("glow", (j === 0 && ready) || (j === 3 && v.auto));
    b.disabled = cd > 0 || (j === 1 && !v.baits);
  });
}
function activeSteed() {
  return !!(p.r.mounted && p.r.stable && !p.r.skinMount);
}
function drawSteedArmy(u, w) {
  const img = worldArt("steeds0"),
    i = p.r.stable - 1;
  if (!img.naturalWidth) return;
  if (u.face < 0) ctx.scale(-1, 1);
  const a = img.naturalWidth / 3,
    b = img.naturalHeight / 2;
  ctx.drawImage(img, i * a + 2, b + 2, a - 4, b - 4, -w / 2, -w, w, w);
}
function beastArt(u) {
  const j = u.herd ? u.herd - 1 : u.id - 21;
  const w = u.herd ? (j >= 6 ? 148 : 109) : 85;
  const second = !u.herd && j < 6 && p.r.kennelGrade[j];
  tile(
    j >= 6 ? "steeds0" : second ? "hatchling0" : "beasts0",
    j % 6,
    0,
    0,
    second ? w * 1.17 : w,
    u.face < 0,
  );
}
function beastSpell(g, dt) {
  const i = p.r.withBeast - 1;
  if (i < 0) return;
  if ((g.beastClock = (g.beastClock ?? 2) - dt) > 0) return;
  const war = g === game,
    h = g.hero,
    f = (1 + 0.05 * p.r.beastLevel[i]) * (1 + 0.08 * p.r.kennelGrade[i]);
  const source = war ? h : g.companions.find((t) => t.id === 21 + i) || h;
  const targets = (
    war
      ? g.units.filter((m) => m.side && m.hp > 0)
      : W.mobs.filter((m) => m.alive)
  ).filter((m) => distance(h, m) < 385);
  if (!targets.length) {
    g.beastClock = 0.45;
    return;
  }
  if (i === 3 && h.hp > g.stats.hp * 0.79) return;
  const tint = [
    "#edfff7",
    "#ff9042",
    "#7edfff",
    "#99ffbc",
    "#ff8739",
    "#dab7ff",
  ][i];
  g.beastClock = [5.3, 5.6, 9.1, 9.5, 6.7, 7][i];
  if (i === 3) h.hp = Math.min(g.stats.hp, h.hp + g.stats.hp * 0.116 * f);
  else if (i === 2) {
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, 1.25 * f);
    else W.shield = Math.max(W.shield, 1.25 * f);
  } else {
    targets.sort((a, b) =>
      i === 1 ? a.hp / a.max - b.hp / b.max : distance(h, a) - distance(h, b),
    );
    for (
      let j = 0;
      j < (i === 0 ? 3 : i === 1 ? 1 : Math.min(6, targets.length));
      j++
    ) {
      const m = targets[i === 0 ? 0 : j];
      if (i === 5 && m.kind !== 3 && !m.boss && !m.structure) {
        if (war) m.stunT = 1.57;
        else m.stun = 1.57;
      }
      const power =
        g.stats.atk *
        f *
        [0.52, m.hp < m.max * 0.4 ? 4.2 : 1.58, 0, 0, 1.04, 0.79][i];
      if (war) {
        fx("bolt", m, { origin: source }, 0.41);
        hit(m, power);
      } else {
        fxW(
          "shot",
          source.x,
          source.y - 55,
          { tx: m.x, ty: m.y - 42, c: tint },
          0.3,
        );
        deal(m, power, false);
      }
    }
  }
  cubSkill(g, i, targets);
  if (war)
    label(h, p.r.kennelGrade[i] ? cubNames[i] : wildlife[i][0], tint, 18);
  else {
    fxW("halo", source.x, source.y, { r: 104, c: tint }, 0.5);
    pop(source, p.r.kennelGrade[i] ? cubNames[i] : wildlife[i][0], tint, 18);
  }
}
