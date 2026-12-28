"use strict";
// The chart and route are persisted separately from the combat instance. A loss or reload
// reopens exactly the pending island. A win commits before the player chooses the next blessing.
const starCharts = [
  [
    "翎羽天府",
    820,
    "金翎孔雀明尊",
    "開屏羽陣",
    "留意羽陣打開方向，沿住金箭行，避開羽刃。",
    "裂空天刃",
  ],
  [
    "玄甲天塢",
    860,
    "玄甲風鰩",
    "逆風天梯",
    "逆住風踩三個銅輪，最後一個係陣眼。",
    "萬象戰甲",
  ],
  [
    "血蓮仙圃",
    900,
    "紅蓮羅姬",
    "採蓮清瘴",
    "輪流觸碰兩邊嘅蓮台，中途避開毒霧。",
    "赤蓮天冠",
  ],
  [
    "北辰鏡塔",
    940,
    "照骨稜龍",
    "雙鏡迴光",
    "避開轉動嘅十字鏡光，企入光束之間。",
    "穿鏡靴",
  ],
  [
    "長生瀑",
    980,
    "長生鹿仙",
    "飛瀑三疊",
    "避開三條水路，最後行入長生泉。",
    "萬壽佩",
  ],
  [
    "兩儀天心",
    1020,
    "混元雙生神",
    "兩儀循環",
    "順序踩亮陰陽四印，留意陰陽會調轉。",
    "太初神戒",
  ],
].map(([name, lv, boss, move, hint, relic], j) => ({
  name,
  lv,
  boss,
  move,
  hint,
  relic,
  j,
  i: j + 24,
  c: 4,
  art: "land" + (12 + Math.floor(j / 2)),
}));
const seaTrials = [
  ["雙王", "另一位域主一齊上陣。先殺副王，解除主王減傷。"],
  ["獸潮", "每段召來一隊精英護衛，清晒全場先贏。"],
  ["守燈", "守住引路燈，行近燈台可以修復。"],
  ["逆流", "風暴每隔一段時間推開你，行近星眼回復。"],
  ["流星", "空中落下追蹤星火。變換位置，避開地面紅圈。"],
  ["禁術", "技能冷卻加長。走近浮動星泉縮短冷卻。"],
];
const seaTalents = [
  ["開山", "傷害 +25%"],
  ["鎮海", "氣血 +22%"],
  ["急雨", "技能冷卻縮短 12%"],
  ["回潮", "每秒回復 1.8% 氣血"],
  ["破軍", "對副王同護衛傷害 +60%"],
  ["金身", "敵人攻擊減 18%"],
  ["逐鹿", "跑速 +12%"],
  ["探寶", "收穫虛天砂 +2"],
  ["走馬", "破招時間加長 15%"],
  ["春雷", "每六秒召喚落雷"],
  ["援軍", "每段完結開護盾"],
  ["鼓角", "破招後反擊加成"],
];
const voidPowers = [
  ["萬劍", "向十二個目標落劍。"],
  ["鏡返", "以護盾擋傷，再打返畀對手。"],
  ["焚心", "優先引爆血量最低嘅四個敵人。"],
  ["天行", "重置三個攻擊技能嘅冷卻。"],
  ["甘露", "回復自身、鏢車同守護目標。"],
  ["陰陽", "奇數次爆發，偶數次回血減冷卻。"],
];
function chartName(i) {
  if (i >= 30) return heavenCourts[i - 30];
  return i >= 24 ? starCharts[i - 24] : horizons[i];
}
function seaDefaults() {
  return {
    seaChart: 0,
    seaClear: Array(6).fill(0),
    seaTrial: 0,
    seaDaily: 0,
    seaBest: 0,
    seaCycle: true,
    seaDifficulty: 0,
    seaSeconds: 0,
  };
}
function chartOpen(j) {
  const r = p.r;
  return (
    !!starCharts[j] &&
    (p.lv >= starCharts[j].lv ||
      !!r.seaClear[j] ||
      (!!r.abyssSeed && r.seaChart === j))
  );
}
function seaRandom(seed, index) {
  const x =
    Math.sin(((seed % 999983) + 7) * 0.013453 + index * 78.19 + 3.4) *
    23467.315;
  return x - Math.floor(x);
}
function abyssChoices(gate = p.r.abyssGate, chart = p.r.seaChart) {
  const r = p.r,
    seed = r.abyssSeed || chart * 6253 + (r.abyssRound + 1) * 31447 + 177;
  const u = (n) => Math.floor(seaRandom(seed, gate * 100 + 17 + n) * 24);
  return [0, 1, 2].map((k) => {
    const i = (u(1) + k * 7 + gate * 9) % 24,
      alt = (i + 1 + (u(8 + k) % 23)) % 24,
      mode = (u(2) + k * 2 + gate) % 6;
    return {
      chart,
      gate,
      k,
      i,
      alt,
      mode,
      second: (alt + 11) % 24,
      boss: gate === 5 ? starCharts[chart] : horizons[i],
      health: 0.17 * k + 0.13 * gate + 0.03 * chart,
      haste: (1 + r.abyssBuild[8] * 0.15) * (1 - 0.025 * k),
      reward: 2 + k + Number(mode === 0 || mode === 2),
    };
  });
}
function nextSeaRoute(j) {
  const r = p.r;
  return (
    Array.from({ length: 6 }, (_, i) => (j + i + 1) % 6)
      .filter(chartOpen)
      .sort((a, b) => r.seaClear[a] - r.seaClear[b])[0] ?? j
  );
}
function toggleSeaCycle() {
  p.r.seaCycle = !p.r.seaCycle;
  save();
  abyssPanel();
}
function starSelect(j) {
  if (!starCharts[j] || p.r.abyssRoute || p.r.abyssGate || p.r.abyssPick)
    return;
  p.r.seaChart = j;
  save();
  abyssPanel();
}
function seaBlurb(path) {
  return (
    "<b>" + seaTrials[path.mode][0] + "</b>　·　" + seaTrials[path.mode][1]
  );
}
function abyssDescription() {
  return (
    "<p>" +
    seaBlurb(W.deep) +
    "<br>二段變招　" +
    horizons[W.deep.alt].move +
    " · " +
    horizons[W.deep.alt].hint +
    "</p>"
  );
}
function seaRouteCard(path) {
  const h = path.boss,
    alternate = horizons[path.alt],
    r = p.r;
  return (
    '<button class="farCard seaRoute ' +
    (r.abyssRoute === path.k + 1 ? "preferred" : "") +
    '" style="' +
    atlasScene(h) +
    '" onclick="seaDetail(' +
    path.k +
    ')"><div class="farBackdrop"></div>' +
    atlasSprite("regent" + h.c, h.j) +
    '<div class="farStamp">' +
    ["順風", "險流", "風眼"][path.k] +
    '</div><div class="farTitle"><small>' +
    h.name +
    "</small><b>" +
    seaTrials[path.mode][0] +
    "</b><span>" +
    h.boss +
    "</span><small>變招 · " +
    alternate.move +
    '</small></div><div class="farDrop">虛天砂 × ' +
    (path.reward + 2 * r.abyssBuild[7]) +
    "<span>›</span></div></button>"
  );
}
function abyssPanel() {
  const r = p.r,
    j = r.seaChart,
    chart = starCharts[j],
    ok = chartOpen(j),
    active = r.abyssGate || r.abyssRoute || r.abyssPick;
  let body =
    '<div class="chartRoute">' +
    starCharts
      .map(
        (h, k) =>
          '<button class="' +
          (k === j ? "on" : "") +
          '" onclick="starSelect(' +
          k +
          ')" ' +
          (active && k !== j ? "disabled" : "") +
          ">" +
          h.name +
          "<small>" +
          (r.seaClear[k]
            ? "已破 " + r.seaClear[k]
            : chartOpen(k)
              ? "可出航"
              : "Lv." + num(h.lv)) +
          "</small></button>",
      )
      .join("") +
    "</div>";
  if (!ok)
    body +=
      "<p>Lv." + num(chart.lv) + " 可以出航。到級亦可以試航，唔會扣藥。</p>";
  if (!active)
    body +=
      bossPortrait(chart) +
      "<p>每次航行有六站。每站三條航線，地形、危機、對手同招式都會改變。中途揀嘅祝福會保留到終站。<br>通關送「" +
      chart.relic +
      "」。下一張海圖到級開放。</p>";
  body += row(
    r.seaCycle ? "完航後接去打得最少嘅海圖" : "完航後保留今條航線",
    btn(r.seaCycle ? "輪航中" : "固定航線", "toggleSeaCycle()", r.seaCycle),
  );
  body += row(
    "第 " + (r.abyssRound + 1) + " 航　·　第 " + (r.abyssGate + 1) + " / 6 站",
    "虛天砂 " + num(r.voidMark) + " · 勝 " + num(r.abyssWins),
  );
  if (r.abyssPick) {
    body +=
      "<h3>三選一 · 祝福隨船保留</h3>" +
      blessChoices()
        .map((k) =>
          row(
            "<b>" + seaTalents[k][0] + "</b>　" + seaTalents[k][1],
            btn("收下", "pickSea(" + k + ")", true),
          ),
        )
        .join("");
  } else if (ok) {
    body +=
      '<div class="atlasCards routes3">' +
      abyssChoices()
        .filter((x) => !r.abyssRoute || x.k === r.abyssRoute - 1)
        .map(seaRouteCard)
        .join("") +
      "</div>";
  }
  if (active) {
    body +=
      "<p>" +
      r.abyssBuild
        .map((n, i) => (n ? seaTalents[i][0] + " × " + n : ""))
        .filter(Boolean)
        .join("　") +
      "</p>" +
      row(
        "離開可以保留航程，再開新航先會放棄。",
        btn("放棄本航", "abandonSea()"),
      );
  } else
    body +=
      '<div class="smallLine">' +
      horizonTier
        .map((n, i) =>
          btn(
            n,
            "p.r.seaDifficulty=" + i + ";save();abyssPanel()",
            r.seaDifficulty === i,
          ),
        )
        .join("") +
      "</div>";
  modal(
    "abyss",
    "星海開拓",
    body + cityLink(),
    btn("四域", "atlasPanel(3)") +
      btn("虛天神兵", "voidPanel()", true) +
      btn("試航島主", "practiceSea(" + j + ")", false, !ok),
  );
}
function practiceSea(j) {
  if (!chartOpen(j)) return;
  if (!starCharts[j]) return;
  const route = abyssChoices(5, j)[0];
  beginVoyage(route.i, 0, true, route);
}
function seaDetail(k) {
  const r = p.r,
    path = abyssChoices()[k];
  if (!path || r.abyssPick || (r.abyssRoute && r.abyssRoute !== k + 1)) return;
  let h = path.boss;
  modal(
    "seaDetail",
    h.name,
    bossPortrait(h) +
      "<p>" +
      seaBlurb(path) +
      "</p>" +
      [h, horizons[path.alt], horizons[path.second]]
        .map((b, i) =>
          row(
            i + 1 + "　<b>" + b.move + "</b><br><small>" + b.hint + "</small>",
            "",
          ),
        )
        .join("") +
      "<p>揀定航線就會記錄低。打輸可以無限再試。</p>",
    btn("海圖", "abyssPanel()") +
      btn(
        "出航 · " + horizonTier[r.seaDifficulty],
        "startSea(" + k + ")",
        true,
      ),
  );
}
function startSea(k) {
  const r = p.r;
  if (
    !chartOpen(r.seaChart) ||
    !Number.isInteger(k) ||
    k < 0 ||
    k > 2 ||
    r.abyssPick ||
    (r.abyssRoute && r.abyssRoute !== k + 1)
  )
    return;
  if (!r.abyssSeed)
    r.abyssSeed = r.seaChart * 6253 + (r.abyssRound + 1) * 31447 + 177;
  r.abyssRoute = k + 1;
  const path = abyssChoices()[k];
  save();
  beginVoyage(path.i, r.seaDifficulty, false, path);
}
function blessChoices() {
  const r = p.r,
    n = Math.floor(seaRandom(r.abyssSeed, r.abyssGate * 113 + 22) * 12);
  return [n, (n + 5) % 12, (n + 8) % 12];
}
function pickSea(k) {
  const r = p.r;
  if (!r.abyssPick || !blessChoices().includes(k)) return;
  r.abyssBuild[k]++;
  r.abyssPick = false;
  save();
  abyssPanel();
}
function resetSea() {
  const r = p.r;
  r.abyssBuild.fill(0);
  r.abyssGate = r.abyssRoute = r.seaSeconds = 0;
  r.abyssPick = false;
  r.abyssSeed = 0;
}
async function abandonSea() {
  if (!await ask80("放棄目前航程同本航祝福？已取得嘅虛天砂同裝備會保留。")) return;
  resetSea();
  save();
  abyssPanel();
}
function setupAbyssRoom(v) {
  const r = p.r,
    z = W.deep,
    a = W.stats,
    h = z.boss;
  if (z.gate === 5) {
    W.far = h;
    W.map = h.art;
    W.name = "星海 · " + h.name;
    W.back = worldArt(h.art);
    worldArt("regent4");
    Object.assign(v.b, { far: h, id: h.j, name: h.boss });
    v.b.max *= 1.25;
    v.b.max = Math.round(v.b.max);
    v.b.hp = v.b.max;
  }
  z.next = 4;
  z.spark = 5;
  z.wave = -1;
  z.wind = 2;
  if (z.mode === 0) {
    const alt = horizons[z.alt],
      m = spawn(865, 668, alt.j, true, true);
    Object.assign(m, {
      id: alt.j,
      far: alt,
      name: alt.boss,
      atk: v.b.atk * 0.57,
      hp: Math.ceil(v.b.max * 0.33),
      voyager: true,
      twin: true,
    });
    m.max = m.hp;
    z.twin = m;
    W.target = m;
  }
  if (z.mode === 2) {
    const max = a.hp * 1.2;
    W.flag = { x: 1283, y: 765, hp: max, max };
  }
  if (z.mode === 5) z.spring = { x: 1000, y: 730 };
  if (z.mode === 3) z.eye = { x: 1152, y: 678 };
  note(seaTrials[z.mode][1]);
  v.limit = 210;
}
function abyssDamage(m, d) {
  const z = W.deep,
    r = p.r;
  if (z.twin?.alive && m !== z.twin) d *= 0.32;
  if (m !== W.voyage.b) d *= 1 + 0.6 * r.abyssBuild[4];
  return Math.round(
    d * (1 + (W.voyage.flash > 0 ? r.abyssBuild[11] * 0.55 : 0)),
  );
}
function abyssMechanic(v) {
  const z = W.deep;
  return [z.boss.i, z.alt, z.second][v.stage];
}
function abyssTick(dt) {
  const z = W.deep,
    v = W.voyage,
    r = p.r,
    h = W.hero,
    a = W.stats,
    lv = r.abyssBuild;
  if (lv[3]) h.hp = Math.min(a.hp, h.hp + dt * a.hp * lv[3] * 0.018);
  if (lv[9] && (z.spark -= dt) <= 0) {
    z.spark = 6;
    for (const m of W.mobs)
      if (m.alive) {
        deal(m, a.atk * 2.8 * lv[9], false);
        fxW("bolt", m.x, m.y, { c: "#76deff" }, 0.37);
      }
  }
  if (v.stage > z.wave) {
    z.wave = v.stage;
    if (lv[10]) W.shield = Math.max(W.shield, lv[10] * 2.5);
    if (z.mode === 1) {
      const total = 4 + z.k;
      for (let i = 0; i < total; i++) {
        const theta = (tau * i) / total,
          alt = horizons[(z.alt + i) % 24],
          m = spawn(
            1152 + 321 * Math.cos(theta),
            681 + 213 * Math.sin(theta),
            alt.j,
            true,
          );
        m.name = alt.mob;
        m.far = alt;
        m.hp = m.max = Math.ceil(region80(W.lv).atk*(1.4+z.k));
        m.atk=region80(W.lv).hp*.023;
        m.summon = true;
      }
    }
  }
  if (z.mode === 2) {
    const near = distance(h, W.flag) < 177;
    W.flag.hp = Math.min(
      W.flag.max,
      W.flag.hp + dt * W.flag.max * (near ? 0.072 : -0.008),
    );
    if ((z.next -= dt) < 0) {
      z.next = 4.4;
      W.flag.hp -= W.flag.max * 0.062;
      pop(W.flag, "守燈", "#ffc060");
    }
  }
  if (z.mode === 3) {
    if (distance(h, z.eye) < 185)
      h.hp = Math.min(a.hp, h.hp + a.hp * dt * 0.043);
    if (!W.dangers && (z.wind -= dt) < 0) {
      z.wind = 4;
      h.x = clamp(h.x + (h.x > 1140 ? 182 : -182), 264, 2016);
      fxW("halo", h.x, h.y, { r: 143, c: "#bdeeff" });
    }
  }
  if (z.mode === 4 && (z.next -= dt) < 0) {
    z.next = 3.4;
    W.warnings.push({
      x: h.x,
      y: h.y,
      t: 1.7,
      r: 104,
      shape: 0,
      source: { alive: true, atk: region80(W.lv).hp*.043 },
    });
  }
  if (z.mode === 5) {
    z.spring.x = 1152 + 230 * Math.cos(W.elapsed * 0.58);
    z.spring.y = 660 + 144 * Math.sin(W.elapsed * 0.58);
    let near = distance(z.spring, h) < 155;
    for (let i = 0; i < 4; i++)
      W.cool[i] = Math.max(
        0,
        W.cool[i] + (near ? -dt * 3 : W.cool[i] > 0 ? dt * 0.41 : 0),
      );
  }
}
function paintSea() {
  const z = W.deep;
  if (!z) return;
  const q = z.spring || z.eye || W.flag;
  if (!q) return;
  oval(q.x, q.y, z.spring ? 155 : 180, 117, "#74ede527", "#a6fcfd", 2);
  textW(
    z.spring ? "星泉" : z.eye ? "星眼" : "守燈",
    q.x,
    q.y + 55,
    22,
    "#d7fcff",
  );
}
function abyssEnd(win, v) {
  const z = W.deep,
    r = p.r,
    j = z.chart,
    result = win && z.gate === 5;
  let body =
    bossPortrait(z.boss) +
    row(
      "第 " + (z.gate + 1) + " 站 · " + seaTrials[z.mode][0],
      "破招 " + v.passes + " / 3",
    );
  if (!v.trial && win) {
    const sand = z.reward + 2 * r.abyssBuild[7] + v.t;
    r.voidMark += sand;
    r.abyssWins++;
    r.abyssRoute = 0;
    r.seaSeconds += Math.ceil(W.elapsed);
    record("abyss");
    record("voyage");
    experience(need() * (1.88 + 0.45 * v.t));
    body += row("虛天砂 +" + sand, "航行 " + r.seaSeconds + " 秒");
    if (result) {
      r.abyssRound++;
      r.seaClear[j]++;
      r.voidParts[j]++;
      r.voidArtXP[j]++;
      r.seaBest = Math.min(r.seaBest || 1e9, r.seaSeconds);
      const prize = { ...drop(11), i: j };
      addLoot(prize);
      if (r.autoEquip) wearBest();
      body += item(prize, "", "海圖完成 · 啟動新絕學");
      r.abyssHistory = [j + 1, ...r.abyssHistory.slice(0, 5)];
      resetSea();
      if (r.seaCycle) r.seaChart = nextSeaRoute(j);
    } else {
      r.abyssGate++;
      r.abyssPick = true;
    }
  } else
    body +=
      "<p>" +
      (v.trial ? "試航結束 · 唔扣藥，冇獎勵。" : "航程同已選祝福會保留。") +
      "　" +
      seaTrials[z.mode][1] +
      "</p>";
  save();
  modal(
    win ? "pass" : "failed",
    result ? "抵達終站" : win ? "破浪前行" : "退回錨地",
    body,
    btn("返程", "leaveVoyage()") +
      btn(
        win && !result && !v.trial ? "揀祝福" : "星海圖",
        "leaveVoyage(true)",
        true,
      ) +
      (!win && !v.trial ? btn("重試", "startSea(" + z.k + ")") : ""),
    false,
  );
}

function islandPattern(d, pt, danger, spot, order, hold, safe) {
  const o = d.o;
  if (d.i === 24) {
    for (let j = -2; j <= 2; j++) {
      const b = j * 0.42;
      danger(o, 38, 0.41, 0.96, "羽刃", "slash", {
        dx: Math.cos(b),
        dy: Math.sin(b),
        initial: b,
      });
    }
    safe(pt(0, 230), "走入羽陣缺口");
  }
  if (d.i === 25) {
    spot(pt(-239, 120), 85, "銅輪一");
    spot(pt(0, -86), 81, "銅輪二");
    spot(pt(252, 113), 77, "陣眼", pathGold);
    order("逆風開啟三輪");
    d.duration += 1.2;
  }
  if (d.i === 26) {
    spot(pt(-260, -70), 81, "白蓮", "#def2ff");
    spot(pt(240, 118), 86, "紅蓮", "#ffaaaa");
    danger(pt(0, 185), 106, 0.32, 1, "毒蓮");
    danger(pt(21, -216), 129, 0.36, 1, "瘴霧");
    order("先白蓮，再紅蓮");
  }
  if (d.i === 27) {
    for (let j = 0; j < 2; j++) {
      let angle = j * Math.PI * 0.5;
      danger(o, 49, 0.33, 0.98, "鏡光", "slash", {
        dx: Math.cos(angle),
        dy: Math.sin(angle),
        initial: angle,
      });
    }
    safe(pt(199, 128), "跟住兩面鏡之間嘅空位");
  }
  if (d.i === 28) {
    for (let j = -1; j <= 1; j++)
      danger(
        pt(0, j * 196),
        56,
        0.27 + (j + 1) * 0.17,
        0.49 + (j + 1) * 0.17,
        "瀑布",
        "lane",
      );
    spot(pt(269, 102), 76, "長生泉");
    hold("避過瀑布，入長生泉", 0.28);
  }
  if (d.i === 29) {
    spot(pt(-219, 108), 80, "陰一", "#e7dfee");
    spot(pt(-122, -128), 87, "陽二", pathGold);
    spot(pt(130, -142), 84, "陰三", "#e7dfee");
    spot(pt(226, 92), 80, "陽四", pathGold);
    order("順序踩陰陽四印");
    d.duration += 1.4;
  }
}
function islandTime(d, f, dt) {
  if (d.i === 24 || d.i === 27) {
    const angle = d.i === 24 ? 0.42 * Math.sin(f * 6.28) : 2.58 * f;
    for (const q of d.hazards) {
      q.dx = Math.cos(angle + q.initial);
      q.dy = Math.sin(angle + q.initial);
    }
    let a = angle + (d.i === 24 ? Math.PI * 0.5 : Math.PI * 0.25);
    d.guide = { x: d.o.x + 235 * Math.cos(a), y: d.o.y + 235 * Math.sin(a) };
  }
  if (d.i === 25) W.hero.x = clamp(W.hero.x - dt * 94, 185, 2110);
  if (d.i === 29 && !d.moon && d.done === 2) {
    d.moon = true;
    const [a, b] = d.spots.slice(2);
    [a.y, b.y] = [b.y, a.y];
    pop(W.hero, "陰陽逆轉", pathGold, 22);
  }
}
function islandGoal(d) {
  return d.guide || d.spots[d.rule === "order" ? d.done : 0];
}
function voidPanel() {
  const r = p.r;
  let body =
    "<p>每次通關一張海圖，固定送島主專屬裝備，並解鎖一門絕學。穿戴兩件虛天裝可以選一招每十秒發動，四件同六件會強化效果。每次重鑄消耗 8 虛天砂。</p>" +
    row(
      "虛天砂 " + num(r.voidMark),
      "已裝 " + p.gear.filter((a) => a.g === 11).length + "/6",
    ) +
    starCharts
      .map(
        (h, i) =>
          '<div class="row"><div class="smallLine">' +
          gearIcon({ g: 11, i }) +
          "<div><b>" +
          h.relic +
          " · " +
          voidPowers[i][0] +
          "</b><br><small>" +
          voidPowers[i][1] +
          "</small><br><small>" +
          h.name +
          "　通關 " +
          r.seaClear[i] +
          ' 次</small></div></div><div class="smallLine">' +
          btn(
            "重鑄",
            "voidMake(" + i + ")",
            false,
            r.voidMark < 8 || !r.voidParts[i],
          ) +
          btn(
            r.voidArt === i + 1 ? "已啟動" : "選擇",
            "voidChoose(" + i + ")",
            r.voidArt === i + 1,
            !r.voidParts[i] || r.voidArt === i + 1,
          ) +
          "</div></div>",
      )
      .join("");
  modal(
    "voidPanel",
    "虛天神兵",
    body,
    btn("星海開拓", "abyssPanel()") +
      btn("神兵譜", "relicPanel(3)") +
      btn("裝備", "panel('bag')"),
  );
}
function voidMake(i) {
  const r = p.r;
  if (!r.voidParts[i] || r.voidMark < 8) return;
  r.voidMark -= 8;
  addLoot({ ...drop(11), i });
  save();
  voidPanel();
  toast("重鑄成功 · 新裝放入行囊");
}
function voidChoose(i) {
  if (!p.r.voidParts[i]) return;
  p.r.voidArt = i + 1;
  save();
  voidPanel();
}
function voidPulse(g, visible) {
  const s = g || W,
    n = s.stats.sets[4],
    a = s.stats,
    h = s.hero,
    i = p.r.voidArt - 1,
    amp = n >= 6 ? 1.9 : n >= 4 ? 1.45 : 1;
  const damage = (m, v) => {
    if (g) hit(m, a.atk * amp * v);
    else deal(m, a.atk * amp * v, false);
  };
  s.voidCount = (s.voidCount || 0) + 1;
  if (g) {
    fx("ring", h, { r: 313, c: "#fff1db" }, 0.5);
    label(h, voidPowers[i][0], "#ffd589", 25);
  } else {
    fxW("halo", h.x, h.y, { r: 302, c: "#fff1db" });
    pop(h, voidPowers[i][0], "#fddffe", 23);
  }
  if (i === 0 || (i === 5 && s.voidCount % 2))
    for (const m of visible.slice(0, 12)) damage(m, 2.85);
  if (i === 1) {
    s[g ? "soulGuard" : "shield"] = 3.2 * amp;
    damage(visible[0], 4.25);
  }
  if (i === 2)
    for (const m of visible.sort((a, b) => a.hp - b.hp).slice(0, 4))
      damage(m, 4.67);
  if (i === 3 || (i === 5 && s.voidCount % 2 === 0)) {
    let cds = s[g ? "cd" : "cool"];
    for (let k = 0; k < 3; k++) cds[k] = 0;
  }
  if (i === 4 || (i === 5 && s.voidCount % 2 === 0)) {
    h.hp = Math.min(a.hp, h.hp + a.hp * 0.24 * amp);
    const extra = g ? g.cart : W.flag;
    if (extra)
      extra.hp = Math.min(extra.max, extra.hp + extra.max * 0.12 * amp);
  }
}
