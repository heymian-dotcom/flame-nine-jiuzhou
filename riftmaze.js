"use strict";
// A seeded, connected labyrinth. Terrain, consumables and fog are part of
// the character save. Its combat is turn-based and pauses the real-time field.
const mazeMeta = [
  ["空地", ""],
  ["斷牆", ""],
  ["銅鑰", "鑰"],
  ["陣門", "王"],
  ["伏兵", "兵"],
  ["地刺", "刺"],
  ["靈泉", "泉"],
  ["照明燈", "燈"],
  ["寶匣", "匣"],
  ["移形門", "移"],
  ["路人", "客"],
  ["破軍符", "符"],
  ["營地", "營"],
  ["守印者", "將"],
];
const mazeRules = [
  ["春潮", "每六步潮漲。冇護身符會扣 6 氣血。"],
  ["烈焰", "地刺同伏兵加 7 傷害。靈泉可以滅火，加一張護身符。"],
  ["天風", "每行五步，下一步免傷。移形門額外送 3 步。"],
  ["逆時", "每七步時間加快，少兩步。每個寶匣補返 3 步。"],
];
const mazeGoals = [
  ["問路", 2, "搵齊兩個迷路嘅人。"],
  ["滿載", 3, "打開三個寶匣。"],
  ["除害", 3, "打低三個伏兵或守印者。"],
  ["長明", 2, "點起兩盞燈。"],
  ["奇門", 1, "用一對移形門穿過迷陣。"],
  ["破陣", 2, "打低兩個守印者。"],
];
const mazeOrders = [
  ["重擊", "回身架刀", 1, "架刀接住重擊再還手。"],
  ["蓄勢", "乘隙猛攻", 0, "敵人蓄勢，猛攻可以打斷。"],
  ["追魂箭", "側身閃避", 2, "追魂箭飛過嚟，閃身反擊。"],
];
const mazeMoves = ["猛攻", "架刀", "閃避"];
let mazeMemo = "",
  mazeLast = 0;
function mazeAdjacent(j) {
  const q = [];
  if (j >= 7) q.push(j - 7);
  if (j % 7 < 6) q.push(j + 1);
  if (j < 42) q.push(j + 7);
  if (j % 7 > 0) q.push(j - 1);
  return q;
}
function revealMaze(j, rad = 1, r = p.r) {
  for (let i = 0; i < 49; i++)
    if (
      Math.max(
        Math.abs((i % 7) - (j % 7)),
        Math.abs(Math.floor(i / 7) - Math.floor(j / 7)),
      ) <= rad
    )
      r.routeSeen[i] = 1;
}
function newMaze(i, trial = false) {
  if (!wildOpen(i)) return;
  const h = wilds[i];
  if (!h) return;
  const r = p.r,
    seed = 1 + Math.floor(Math.random() * 921887423);
  let u = 0;
  function choose(n) {
    return Math.floor(seaRandom(seed, ++u) * n);
  }
  const grid = Array(49).fill(0);
  grid[42] = 12;
  grid[6] = 3;
  // Each of three different sectors contains a visible key. A wall must not
  // disconnect the playable area even when both portals are still unexplored.
  for (let sector of [0, 1, 2]) {
    let at =
      (sector === 2 ? 4 : 0) * 7 +
      (sector === 0 ? 0 : 4) +
      choose(3) +
      7 * choose(3);
    if (at === 6) at = 12;
    grid[at] = 2;
  }
  let cells = grid.map((x, j) => j).filter((j) => grid[j] === 0);
  for (let n = cells.length - 1; n > 0; n--) {
    const k = choose(n + 1);
    [cells[n], cells[k]] = [cells[k], cells[n]];
  }
  let blocks = 0;
  for (let at of cells) {
    if (blocks >= 7 + h.c) break;
    grid[at] = 1;
    let queue = [42];
    for (let j of queue)
      for (let other of mazeAdjacent(j))
        if (grid[other] !== 1 && grid[other] !== 3 && !queue.includes(other))
          queue.push(other);
    if (
      queue.length === 47 - blocks &&
      mazeAdjacent(6).some((j) => queue.includes(j))
    )
      blocks++;
    else grid[at] = 0;
  }
  cells = cells.filter((j) => !grid[j]);
  // Portals are optional. They never cut off the route to a key.
  for (let q of [
    9, 9, 8, 8, 8, 6, 6, 6, 7, 7, 4, 4, 4, 4, 4, 5, 5, 5, 5, 13, 13, 10, 10, 11,
    11, 11, 8, 6, 7,
  ])
    grid[cells.shift()] = q;
  Object.assign(r, {
    routeSeed: seed,
    routeGrid: grid,
    routeSeen: grid.map((v) => +(v === 3 || v === 2 || v === 1)),
    routeWild: i,
    routeScout: [0, 0, 0, 0, 0, 0],
    routeHP: 100,
    routeWard: 2,
    routeLoot: 0,
    routeKey: 0,
    routeBoss: 0,
    routeStep: 0,
    routeMoves: 0,
    routeMs80: 0,
    routeGoal: 0,
    routePos: 42,
    routePlan: +trial,
    routeCamp: 2,
    routeStrike: 1,
    routeLimit: 58 - 2 * h.c,
    routeFreeze: 0,
    routeBest: 0,
  });
  revealMaze(42);
  // Dry-run only the generated layout. Leave spare turns for a detour and the
  // final duel, including moves consumed by the fourth region's time penalty.
  const scout = {
    ...r,
    routeGrid: grid.slice(),
    routeSeen: r.routeSeen.slice(),
    routeScout: r.routeScout.slice(),
    routeLimit: 999,
  };
  for (let k = 0; k < 7 && !scout.routeBoss && scout.routeSeed; k++)
    mazeAuto(true, scout);
  if (!scout.routeBoss) return newMaze(i, trial);
  r.routeLimit = Math.max(
    r.routeLimit,
    scout.routeMoves + 999 - scout.routeLimit + 12,
  );
  mazeMemo = "先搵齊三把銅鑰，去右上破陣。";
  mazeLast = performance.now();
  save();
}
function mazeMenu(i = currentWild()) {
  const r = p.r,
    h = wilds[i],
    goal = mazeGoals[h.j];
  let p1 =
    wildPortrait(h) +
    row(
      mazeRules[h.c][0] + "　·　" + h.move,
      "最佳 " + (r.riftBest[i] || "—") + " 步",
    ) +
    "<p>" +
    mazeRules[h.c][1] +
    "<br>額外目標　" +
    goal[0] +
    "。" +
    goal[2] +
    "</p><p>用方向鍵或者點格仔拾齊三把鑰匙，跟住去右上角。可以用「引路」行一格，或者「趕路」行到下一個目標。首領要睇提示拆招。關閉可以留低進度。</p>" +
    row("守門人　·　" + h.boss, btn("玩法", "mazeGuide(" + i + ")"));
  if (r.routeSeed)
    p1 += row(
      "已有進度　" + wilds[r.routeWild].name + "　" + r.routeMoves + " 步",
      btn("放棄舊局", "quitMaze(" + i + ")"),
    );
  modal(
    "mazeMenu",
    "霧門迷陣",
    p1,
    btn("山海行", "riftPanel(" + h.c + ")") +
      (!r.routeSeed && wildOpen(i)
        ? btn("免費試行", "beginMaze(" + i + ",true)")
        : btn("地圖委託", "riftInfo(" + i + ")")) +
      btn(
        r.routeSeed ? "繼續舊局" : wildOpen(i) ? "入霧門" : "Lv." + num(h.lv),
        r.routeSeed ? "mazePanel()" : "beginMaze(" + i + ")",
        true,
        !r.routeSeed && !wildOpen(i),
      ),
  );
}
function beginMaze(i, trial = false) {
  if (!p.r.routeSeed && !wildOpen(i)) return;
  if (!p.r.routeSeed) newMaze(i, trial);
  mazePanel();
}
function openMaze(i) {
  const r = p.r;
  if (!wilds[i]) return;
  if (r.routeSeed && r.routeWild === i) return mazePanel();
  mazeMenu(i);
}
async function quitMaze(i) {
  if (
    !p.r.routeSeed ||
    !await ask80("放棄呢一局迷陣？已取得嘅通行印、珍器同破陣紀錄會保留。")
  )
    return;
  p.r.routeSeed = 0;
  save();
  mazeMenu(i);
}
function mazeGuide(i = p.r.routeWild) {
  const h = wilds[i];
  modal(
    "mazeGuide",
    "霧門行軍訣",
    "<p>氣血 100，每走一格或同首領過一招都用一步。集齊三把銅鑰去到右上門前，按提示克制首領。氣血或剩餘步數歸零就要再嚟。</p>" +
      row("兵 / 將 / 刺", "扣 14 / 25 / 18 氣血") +
      row("泉 / 客 / 燈", "補 27 血 / 補藥 / 照亮及送護身符") +
      row("匣 / 符 / 移", "加獎勵 / 破軍符 / 移去另一道門") +
      "<p>Q 藥包即補 36 血。E 護身符免接落嚟三步傷害。破軍符自動抵銷伏兵、守印者一次，剩低嘅破軍符會加強首領戰。預設先用護身符效果。<br>方向鍵或 WASD 行，上下左右都可以。按 F 引路行一步，按 1 至 3 拆招。趕路跟最短安全路線，會自動用藥同護身符。額外任務要自己繞路去做。</p>" +
      row(mazeRules[h.c][0], mazeRules[h.c][1]) +
      row("另行委託", mazeGoals[h.j][2]) +
      "<p>正式通關有圖芯、精氣同經驗。試行無消耗，無正式獎勵，唔會扣你身上嘅藥。</p>",
    btn("返回", p.r.routeSeed ? "mazePanel()" : "mazeMenu(" + i + ")", true),
  );
}
function mazeTime() {
  const now = performance.now(),
    r = p.r;
  if (mazeLast && menu === "maze") {
    let f = Math.min(15, Math.max(0, (now - mazeLast) / 1000)) / 60;
    r.routeMs80 += Math.round(60000 * f);
    r.minutes += f;
    r.dailyMinutes += f;
  }
  mazeLast = now;
}
function mazeMedicine(e, r = p.r) {
  if (!r.routeSeed) return false;
  if (e === 0 && r.routeCamp > 0 && r.routeHP < 100) {
    r.routeCamp--;
    r.routeHP = Math.min(100, r.routeHP + 36);
    return true;
  }
  if (e === 1 && r.routeWard > 0 && !r.routeFreeze) {
    r.routeWard--;
    r.routeFreeze = 3;
    return true;
  }
  return false;
}
function useMazeSupply(s) {
  mazeTime();
  if (mazeMedicine(s)) {
    mazeMemo = s ? "護身符生效，三步免傷。" : "已包紮傷口。";
    save();
    mazePanel();
  }
}
function mazeTarget(r = p.r) {
  const G = r.routeGrid,
    start = r.routePos;
  const weights = G.map(() => 1e6),
    paths = G.map(() => []),
    done = [];
  weights[start] = 0;
  for (let t = 0; t < 49; t++) {
    let j = -1;
    for (let z = 0; z < 49; z++)
      if (!done[z] && weights[z] < 1e6 && (j < 0 || weights[z] < weights[j]))
        j = z;
    if (j < 0) break;
    if (G[j] === 2 || (G[j] === 3 && r.routeKey === 3)) return paths[j];
    done[j] = true;
    for (let n of mazeAdjacent(j)) {
      if (done[n] || G[n] === 1 || (G[n] === 3 && r.routeKey < 3)) continue;
      let v = G[n],
        cost = 1;
      if (r.routeSeen[n] && [4, 5, 13].includes(v))
        cost += r.routeFreeze ? 0 : v === 13 ? 3 : 1.65;
      if (r.routeSeen[n] && v === 9) cost += 3;
      if (r.routeSeen[n] && v === 6 && r.routeHP < 80) cost -= 0.42;
      if (weights[n] > weights[j] + cost) {
        weights[n] = weights[j] + cost;
        paths[n] = [...paths[j], n];
      }
    }
  }
  return [];
}
function mazeOrder(r = p.r) {
  return mazeOrders[Math.floor(3 * seaRandom(r.routeSeed, 176 + r.routeStep))];
}
function mazeGateLife(i) {
  return 96 + wilds[i].c * 12;
}
function mazeTickEffect(lost = 0, r = p.r) {
  const c = wilds[r.routeWild].c;
  if (c === 0 && r.routeMoves % 6 === 0) {
    lost += 6;
    mazeMemo += "　漲潮。";
  }
  if (c === 3 && r.routeMoves % 7 === 0) {
    r.routeLimit -= 2;
    mazeMemo += "　逆時，步數 −2。";
  }
  if (r.routeFreeze) {
    r.routeFreeze--;
    lost = 0;
  }
  if (c === 2 && r.routeMoves % 5 === 0)
    r.routeFreeze = Math.max(1, r.routeFreeze);
  if (lost) {
    r.routeHP = Math.max(0, r.routeHP - lost);
    mazeMemo += "　−" + lost + " 血";
  }
  if (!r.routeHP || r.routeMoves >= r.routeLimit) {
    if (r === p.r) mazeResult(false);
    else r.routeSeed = 0;
    return false;
  }
  return true;
}
function mazeTakeStep(to, r = p.r) {
  const h = wilds[r.routeWild],
    G = r.routeGrid;
  if (
    !r.routeSeed ||
    r.routeBoss ||
    !mazeAdjacent(r.routePos).includes(to) ||
    G[to] === 1
  )
    return false;
  const v = G[to];
  if (v === 3 && r.routeKey < 3) {
    mazeMemo = "未齊三把鑰匙，陣門未開。";
    return false;
  }
  r.routePos = to;
  r.routeMoves++;
  revealMaze(to, 1, r);
  mazeMemo = "前進。";
  let loss = 0;
  if (v !== 3 && v !== 12) G[to] = 0;
  if (v === 2) {
    r.routeKey++;
    mazeMemo = "取得銅鑰 " + r.routeKey + " / 3。";
    if (r === p.r) tone(660, 1120, 0.12);
  }
  if (v === 3) {
    r.routeBoss = mazeGateLife(h.i);
    mazeMemo = "守門人現身，睇招拆招。";
  }
  if (v === 4 || v === 13) {
    r.routeScout[2]++;
    if (!r.routeFreeze && r.routeStrike) {
      r.routeStrike--;
      mazeMemo = "用破軍符擊退" + mazeMeta[v][0] + "。";
    } else {
      loss = (v === 4 ? 14 : 25) + (h.c === 1 ? 7 : 0);
      mazeMemo = "擊退" + mazeMeta[v][0] + "。";
    }
    if (v === 13) r.routeScout[5]++;
  }
  if (v === 5) {
    loss = 18 + (h.c === 1 ? 7 : 0);
    mazeMemo = "踩中地刺。";
  }
  if (v === 6) {
    r.routeHP = Math.min(100, r.routeHP + 27);
    if (h.c === 1) r.routeWard++;
    mazeMemo = "靈泉回氣。";
  }
  if (v === 7) {
    revealMaze(to, 3, r);
    r.routeWard++;
    r.routeScout[3]++;
    mazeMemo = "點燈，取得護身符。";
  }
  if (v === 8) {
    r.routeLoot++;
    r.routeScout[1]++;
    if (h.c === 3) r.routeLimit += 3;
    mazeMemo = "開寶匣，獎勵增加。";
  }
  if (v === 9) {
    const exit = G.indexOf(9);
    if (exit >= 0) {
      r.routeScout[4]++;
      r.routePos = exit;
      G[exit] = 0;
      revealMaze(exit, 1, r);
      if (h.c === 2) r.routeLimit += 3;
      mazeMemo = "穿過移形門。";
    }
  }
  if (v === 10) {
    r.routeScout[0]++;
    r.routeCamp++;
    mazeMemo = "迷途路人送你藥包。";
  }
  if (v === 11) {
    r.routeStrike++;
    mazeMemo = "搵到破軍符。";
  }
  r.routeGoal = r.routeScout[h.j];
  return mazeTickEffect(loss, r);
}
function mazeGo(to) {
  mazeTime();
  let r = p.r;
  if (!r.routeSeed || r.routeBoss) return;
  mazeTakeStep(to);
  if (r.routeSeed) {
    save();
    mazePanel();
  }
}
function mazeAuto(run = false, r = p.r) {
  if (!r.routeSeed || r.routeBoss) return;
  if (r === p.r) mazeTime();
  for (let k = 0; k < (run ? 30 : 1); k++) {
    let n = mazeTarget(r)[0];
    if (n == null) break;
    if (r.routeHP < 61) mazeMedicine(0, r);
    const a = r.routeGrid[n];
    if (a === 5 || ([4, 13].includes(a) && !r.routeStrike)) mazeMedicine(1, r);
    if (!mazeTakeStep(n, r) || !r.routeSeed || r.routeBoss || a === 2) break;
  }
  if (r === p.r && r.routeSeed) {
    save();
    mazePanel();
  }
}
function mazeFight(k) {
  const r = p.r;
  if (!r.routeSeed || !r.routeBoss || k < 0 || k > 2) return;
  mazeTime();
  const order = mazeOrder(),
    ok = k === order[2],
    dmg = (ok ? 35 : 11) + (r.routeStrike > 0 ? 12 : 0);
  if (r.routeStrike) r.routeStrike--;
  r.routeMoves++;
  r.routeStep++;
  r.routeBoss -= dmg;
  if (r.routeBoss <= 0) return mazeResult(true);
  mazeMemo = (ok ? "拆招成功" : "硬食一招") + "，打中 " + dmg + "。";
  if (mazeTickEffect(ok ? 0 : 22)) {
    save();
    mazePanel();
  }
}
function mazeResult(won) {
  const r = p.r;
  if (!r.routeSeed) return;
  const i = r.routeWild,
    h = wilds[i],
    bonus = +(r.routeGoal >= mazeGoals[h.j][1]),
    trial = r.routePlan;
  r.routeSeed = 0;
  r.routeBoss = 0;
  let t = "";
  if (!won)
    t =
      "<p>" +
      (r.routeHP <= 0 ? "氣血耗盡" : "陣門已經關閉") +
      "，再行一次會重新佈陣。身上裝備同金錢都冇損失。</p>";
  else if (trial) {
    r.riftTrials[i]++;
    t = "<p>完成試行，再入霧門就可以正式攞獎。試行唔會扣道具。</p>";
  } else {
    const first = !r.riftMaze[i],
      xp = combatXP80(h.lv, Math.min(r.routeMs80 / 1000, r.routeMoves * 3), h.c),
      parts = 1 + bonus + Number(first),
      echo = 2 + h.c + 2 * bonus + r.routeLoot;
    r.riftMaze[i]++;
    r.riftParts[i] += parts;
    r.riftEcho += echo;
    r.riftBest[i] = Math.min(r.riftBest[i] || 1e5, r.routeMoves);
    p.gold += 10 * r.routeLoot + 20 * bonus;
    experience(xp);
    record("maze");
    t =
      row(
        "圖芯 " + parts + "　·　精氣 " + echo,
         "經驗 +" + num(paceXP(xp)) + "　·　元寶 " + (10 * r.routeLoot + 20 * bonus),
      ) + row("最佳 " + r.riftBest[i] + " 步", "通關 " + r.riftMaze[i] + " 次");
  }
  tone(370, won ? 1120 : 180, 0.37);
  save();
  modal(
    "mazeEnd",
    won ? "破陣成功" : "破陣失利",
    wildPortrait(h) +
      row(
        "行咗 " + r.routeMoves + " 步　·　寶匣 " + r.routeLoot,
        mazeGoals[h.j][0] + " " + (bonus ? "已達成" : "未完成"),
      ) +
      t,
    btn("山海行", "riftPanel(" + h.c + ")") +
      btn("再行一次", "beginMaze(" + i + ")") +
      btn("開路委託", "riftInfo(" + i + ")", true),
  );
}

function mazePanel() {
  const r = p.r;
  if (!r.routeSeed) return mazeMenu();
  const i = r.routeWild,
    h = wilds[i],
    goal = mazeGoals[h.j],
    gate = r.routeBoss > 0,
    path = gate ? [] : mazeTarget(),
    walk = mazeAdjacent(r.routePos);
  if (menu !== "maze") {
    mazeLast = performance.now();
    mazeMemo = r.routeMoves
      ? "已返回第 " + (1 + r.routeMoves) + " 步。"
      : "集齊三把銅鑰，去右上破陣。";
  }
  let board = '<div class="mistGrid" style="' + wildScene(h) + '">';
  if (gate) {
    const order = mazeOrder();
    board +=
      '<div class="mistFight">' +
      riftIcon(i, "riftLord", "mistLord") +
      "<strong>" +
      h.boss +
      "　" +
      r.routeBoss +
      ' 血</strong><div class="mistBar"><span style="width:' +
      (r.routeBoss / mazeGateLife(i)) * 100 +
      '%"></span></div><b>' +
      order[0] +
      "</b><small>" +
      order[3] +
      "</small></div>";
  } else {
    for (let j = 0; j < 49; j++) {
      let v = r.routeGrid[j],
        seen = !!r.routeSeen[j],
        hero = j === r.routePos,
        can = walk.includes(j) && v !== 1,
        css =
          "mistCell cell" +
          (seen ? v : "Fog") +
          (can ? " near" : "") +
          (hero ? " now" : "") +
          (path[0] === j ? " step" : ""),
        tag = seen ? mazeMeta[v][0] : "霧",
        face = !seen
          ? ""
          : hero
            ? '<i class="mistHero">帥</i>'
            : v === 3
              ? riftIcon(i, "riftLord", "mistToken")
              : v === 13
                ? riftIcon(i, "riftFoe", "mistToken")
                : mazeMeta[v][1];
      board +=
        '<button aria-label="' +
        (hero ? "所在位置" : tag) +
        "　" +
        ((j % 7) + 1) +
        " 列 " +
        (1 + Math.floor(j / 7)) +
        ' 行" title="' +
        tag +
        '" class="' +
        css +
        '" onclick="mazeGo(' +
        j +
        ')" ' +
        (!can ? "disabled" : "") +
        ">" +
        face +
        "</button>";
    }
  }
  board += "</div>";
  const right =
    '<div class="mistRight"><b>' +
    (r.routePlan ? "試行 · " : "") +
    h.name +
    "　" +
    mazeRules[h.c][0] +
    "</b>" +
    '<div class="mistNumbers"><span>氣血 <b>' +
    r.routeHP +
    "</b></span><span>餘步 <b>" +
    (r.routeLimit - r.routeMoves) +
    "</b></span><span>鑰 <b>" +
    r.routeKey +
    "/3</b></span></div>" +
    '<div class="mistBar"><span style="width:' +
    r.routeHP +
    '%"></span></div>' +
    '<div class="mistPouch"><span>匣 ' +
    r.routeLoot +
    "</span><span>破軍 " +
    r.routeStrike +
    "</span><span>免傷 " +
    r.routeFreeze +
    "</span></div>" +
    '<div class="mistSupplies">' +
    btn(
      "藥 " + r.routeCamp + " Q",
      "useMazeSupply(0)",
      false,
      !r.routeCamp || r.routeHP === 100,
    ) +
    btn(
      "護 " + r.routeWard + " E",
      "useMazeSupply(1)",
      false,
      !r.routeWard || r.routeFreeze > 0,
    ) +
    "</div>" +
    '<small class="mistJob">' +
    goal[2] +
    " " +
    Math.min(goal[1], r.routeGoal) +
    " / " +
    goal[1] +
    '</small><div class="mistText" aria-live="polite">' +
    mazeMemo +
    "</div>" +
    '<div class="mistLinks">' +
    btn("圖例", "mazeGuide()") +
    btn("重開", "quitMaze(" + i + ")") +
    "</div></div>";
  let actions = gate
    ? mazeMoves
        .map((m, j) => btn(j + 1 + " " + m, "mazeFight(" + j + ")"))
        .join("")
    : btn("留低進度", "riftInfo(" + i + ")") +
      btn("引路 F", "mazeAuto()") +
      btn("趕路", "mazeAuto(true)", true);
  modal(
    "maze",
    gate ? "霧門　·　拆招" : "霧門迷陣",
    '<div class="mistLayout">' + board + right + "</div>",
    actions,
  );
}
window.addEventListener(
  "keydown",
  (e) => {
    if (menu !== "maze" || !p.r.routeSeed || e.ctrlKey || e.metaKey || e.altKey)
      return;
    const k = e.key.toLowerCase(),
      dir = {
        a: -1,
        d: 1,
        w: -7,
        s: 7,
        arrowleft: -1,
        arrowright: 1,
        arrowup: -7,
        arrowdown: 7,
      };
    const i = dir[k];
    if (!i && !["q", "e", "f", "1", "2", "3"].includes(k)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat) return;
    if (k === "q" || k === "e") return useMazeSupply(+(k === "e"));
    if (p.r.routeBoss) {
      if (["1", "2", "3"].includes(k)) mazeFight(Number(k) - 1);
      return;
    }
    if (k === "f") return mazeAuto();
    if (i) mazeGo(p.r.routePos + i);
  },
  true,
);
