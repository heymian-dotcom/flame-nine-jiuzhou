"use strict";
const watchGrid = (i, j) => ({ x: 63 + 114 * i, y: 157 + 113 * j });
function traceWatch(raw) {
  const line = [],
    samples = [];
  let l = 0;
  for (let i = 0; i < raw.length; i += 2) {
    let a = watchGrid(raw[i], raw[i + 1]),
      b = line.at(-1);
    if (b) l += distance(a, b);
    a.d = l;
    line.push(a);
  }
  const route = { line, len: l, samples };
  for (let i = 0; i < l; i += 54) samples.push(watchPoint(route, i));
  return route;
}
function watchPoint(path, dist) {
  const line = path.line;
  let a = line[0];
  for (let i = 1; i < line.length; i++) {
    const b = line[i];
    if (dist <= b.d) {
      const f = clamp((dist - a.d) / (b.d - a.d || 1), 0, 1);
      return {
        x: a.x + f * (b.x - a.x),
        y: a.y + f * (b.y - a.y),
        face: b.x < a.x ? -1 : 1,
      };
    }
    a = b;
  }
  return { x: a.x, y: a.y, face: 1 };
}
function watchPads(paths) {
  let cells = [];
  for (let j = 0; j < 5; j++)
    for (let i = 1; i <= 11; i++) {
      const a = watchGrid(i, j);
      let min = 1e4,
        scores = paths.map((q) =>
          q.samples.reduce((sum, z) => {
            const d = distance(z, a);
            min = Math.min(d, min);
            return sum + Math.max(0, 1 - (d / 246) ** 2);
          }, 0),
        );
      if (min < 90) continue;
      a.quality =
        scores.reduce((n, v) => n + v, 0) / scores.length +
        Math.min(...scores) * 0.72 +
        Math.sin(i * 0.28);
      a.type = -1;
      a.rank = 0;
      a.cool = 0;
      a.mute = 0;
      a.focus = 0;
      a.total = 0;
      a.spent = 0;
      cells.push(a);
    }
  cells.sort((a, b) => b.quality - a.quality);
  let picked = [];
  for (let d of [199, 142, 90]) {
    for (let a of cells) {
      if (picked.length >= 13) break;
      if (!picked.some((b) => distance(b, a) < d)) picked.push(a);
    }
  }
  return picked;
}
function watchStart(auto, trial = false) {
  const r = p.r,
    i = r.watchMark,
    k = r.watchTier,
    h = watchStages[i];
  if (!h || !watchLevels[k] || !watchOpen(i, k) || (W.watch && !W.clear))
    return;
  saveWorld();
  const last = W.watch?.last || {
    zone: r.zone,
    hpRatio: r.hpRatio,
    x: r.x,
    y: r.y,
    afk: r.afk,
  };
  newMap("watch", h.name, h.art, p.lv);
  let paths = h.paths.map(traceWatch),
    pads = watchPads(paths);
  const a = (W.watch = {
    i,
    k,
    h,
    last,
    trial,
    paths,
    pads,
    t: 0,
    tick: 0,
    stage: 0,
    cap: 5 + Math.floor(i / 4) + k,
    hp: 20 + Math.floor(lanternGrade(0) / 4),
    start: 20 + Math.floor(lanternGrade(0) / 4),
    down: 0,
    coins: 260 + lanternGrade(2) * 5 + 12 * i + 10 * r.watchTactics[2],
    won: 0,
    bonus: 0,
    rounds: [],
    prep: !auto,
    auto,
    speed: r.watchSpeed,
    chosen: 0,
    pad: -1,
    focus: null,
    lock: 0,
    hint: "",
    shout: 0,
    hover: null,
    units: [],
    shots: [],
    dust: [],
    auras: [],
    stars: 0,
    turn: 1,
    clock: 0,
    until: 0,
    remaining: 0,
    cool: [0, 0],
    call: 0,
    stun: null,
    king: null,
    flare: null,
    closed: false,
    burst: 0,
    light: 0,
    earned: 0,
    seed: r.day + 71 * i + 137 * k + 59 * r.watchRun,
    action: 0,
  });
  a.rounds = Array.from({ length: a.cap }, (_, j) => watchWave(a, j));
  r.watchAuto = !!auto;
  $("realm").classList.add("watching");
  for (let key of ["fortUnit0", "fortTower0", "fortLord" + Math.floor(i / 6)])
    worldArt(key);
  a.until = auto ? 3.5 : 0;
  if (auto) watchAutoBuild(a);
  keys.clear();
  watchHud();
  mixScore();
}
function watchLeave(back = false) {
  const a = W.watch;
  if (!a) return;
  const r = p.r,
    last = a.last;
  Object.assign(r, last);
  travel(canReach(last.zone) ? last.zone : 0, true);
  r.afk = !!(last.afk && r.zone);
  saveWorld();
  if (back) watchPanel();
}
function watchWave(a, n) {
  const index = a.i,
    trial = a.k,
    final = n === a.cap - 1;
  const roads = a.paths.length,
    spot = [0, 1, 1, 3, 2, 1, 4, 5, 3, 5, 4, 2][index],
    other = (n + index) % 6;
  let items = [],
    limit = 8 + n + Math.floor(index / 3) + trial * 2;
  for (let j = 0; j < limit; j++) {
    let k = j % 4 === 1 || j % 7 === 5 ? spot : 0;
    if (n >= 1 && j % 5 === 3) k = (j + index + 2 * n) % Math.min(6, n + 3);
    if (n >= 2 && j % 8 === 4) k = other;
    if (index < 2 && n === 0) k = 0;
    if (j === limit - 1 && n > 0) k = n % 3 === 0 ? 5 : 2;
    if (trial && j % 5 === 2) k = (j + index + n + trial * 3) % 6;
    let path = (n + j + trial) % roads;
    if (final && j === Math.floor(limit * 0.42)) items.push({ id: 6, path });
    items.push({ id: k, path });
  }
  return items;
}
function startWave(a) {
  if (a.stage >= a.cap || a.closed) return;
  a.prep = false;
  a.until = 0;
  a.turn = 0;
  a.stage++;
  a.clock = 0;
  a.remaining = a.rounds[a.stage - 1].length;
  a.coins += a.stage === 1 ? 0 : 48 + a.i * 3;
  watchSay(
    a,
    "第 " + a.stage + " 波　·　" + (a.stage === a.cap ? a.h.boss : "敵軍入境"),
  );
  if (a.auto) watchAutoBuild(a);
}
function watchRush() {
  let a = W.watch;
  if (menu || !a || a.closed) return;
  if (a.prep || a.stage === 0 || a.until > 0) {
    if (a.stage && a.until > 0) a.coins += Math.min(32, Math.ceil(a.until * 4));
    startWave(a);
  }
}
function watchSay(a, msg, sec = 1.9) {
  a.hint = msg;
  a.shout = sec;
}
function watchCost(u) {
  return Math.floor(watchTowers[u.type][1] * (u.rank === 1 ? 0.83 : 1.34));
}
function watchPower(u) {
  const r = p.r;
  return (
    (1 + 0.01 * lanternGrade(1)) *
    watchTowers[u.type][3] *
    [0, 1, 1.76, 2.94][u.rank] *
    (1 + 0.06 * r.watchHeights[u.type])
  );
}
function watchReach(a, u) {
  const extra = a.pads.some(
    (v) => v.type === 5 && v !== u && v.mute <= 0 && distance(u, v) < 210,
  )
    ? 33
    : 0;
  return watchTowers[u.type][2] + 17 * (u.rank - 1) + extra;
}
function watchBoost(a, u) {
  let top = 0;
  for (let d of a.pads)
    if (d.type === 3 && d.mute <= 0 && distance(d, u) < watchReach(a, d))
      top = Math.max(
        top,
        0.32 + 0.135 * (d.rank - 1) + 0.02 * p.r.watchHeights[3],
      );
  return 1 + top;
}
function watchBuild(a, u, k, manual = true) {
  if (!u || u.type >= 0 || !watchTowers[k]) return false;
  let cost = watchTowers[k][1];
  if (a.coins < cost) {
    if (manual) watchSay(a, "仲欠 " + (cost - a.coins) + " 軍資");
    return false;
  }
  if (k === 5 && a.pads.filter((q) => q.type === 5).length >= 2) {
    if (manual) watchSay(a, "最多兩座軍醫營");
    return false;
  }
  a.coins -= cost;
  u.type = k;
  u.rank = 1;
  u.spent = cost;
  u.cool = k === 5 ? 7 : 0;
  u.total = 0;
  u.focus = 0;
  watchFlash(a, u, watchTowers[k][6], 40);
  tone(240, 640, 0.12, 0.018);
  if (manual) {
    a.pad = -1;
    watchSay(a, watchTowers[k][0] + " 建成", 1);
  }
  return true;
}
function watchUpgrade(a = W.watch, u = a?.pads[a.pad]) {
  if (!u || u.type < 0 || u.rank >= 3 || a.closed) return false;
  const fee = watchCost(u);
  if (a.coins < fee) return false;
  a.coins -= fee;
  u.spent += fee;
  u.rank++;
  u.cool = 0;
  watchFlash(a, u, "#ffdd72", 64);
  tone(380, 852, 0.22, 0.019);
  return true;
}
function watchSell() {
  const a = W.watch,
    u = a?.pads[a.pad];
  if (!u || u.type < 0 || a.closed) return;
  const price = watchRefund(a, u);
  a.coins += price;
  u.type = -1;
  u.mute = 0;
  u.rank = 0;
  u.spent = 0;
  u.total = 0;
  u.cool = 0;
  a.pad = -1;
  watchSay(a, "拆塔 · 退返 " + price + " 軍資");
}
function watchRefund(a, u) {
  return Math.floor(u.spent * (a.stage ? 0.76 : 1));
}
function watchSelect(k) {
  const a = W.watch;
  if (!a || menu || a.closed || !watchTowers[k]) return;
  a.auto = false;
  a.chosen = k;
  a.pad = -1;
  watchSay(a, watchTowers[k][0] + "　·　" + watchTowers[k][5], 2.6);
}
function watchTouch(e) {
  let a = W.watch;
  if (!a || a.closed || menu) return;
  let q = worldPoint(e),
    point = { x: q.x * 1500, y: q.y * 850 };
  let mob = a.units
    .filter((u) => u.hp > 0)
    .map((u) => [u, distance(point, { x: u.x, y: u.y - 24 })])
    .sort((v, w) => v[1] - w[1])[0];
  const u = a.pads.find(
    (u) => distance({ x: u.x, y: u.y - (u.type >= 0 ? 19 : 1) }, point) < 57,
  );
  if (u) {
    a.auto = false;
    if (u.type < 0) {
      a.pad = -1;
      watchBuild(a, u, a.chosen);
    } else a.pad = a.pads.indexOf(u);
    return;
  }
  a.pad = -1;
  if (mob && mob[1] < 75) {
    a.focus = mob[0];
    watchSay(
      a,
      "集火 · " + (a.focus.boss ? a.h.boss : watchSoldiers[a.focus.id][0]),
    );
  } else {
    a.focus = null;
    watchSay(a, "優先攻擊就快到城門嘅敵人");
  }
}
function watchDrive(k) {
  const a = W.watch;
  if (!a || menu || a.closed) return;
  if (k === 0) {
    a.speed = a.speed === 1 ? 2 : 1;
    p.r.watchSpeed = a.speed;
  } else {
    a.auto = !a.auto;
    a.pad = -1;
    if (a.auto) {
      watchAutoBuild(a);
      if (a.prep) watchRush();
    }
  }
}
function watchKey(e, k) {
  if (k === "escape") return watchGuide(true);
  if (k === " ") {
    e.preventDefault();
    watchRush();
  }
  if (k >= "1" && k <= "6" && k.length === 1) watchSelect(+k - 1);
  if (k === "a") watchDrive(1);
  if (k === "f") watchDrive(0);
  if (k === "q" || k === "e") watchCommand(k === "q" ? 0 : 1);
  if (k === "u") watchUpgrade();
}
