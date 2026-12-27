"use strict";
// Integer cell ids keep pathfinding independent of screen resolution.
const labDX = 144,
  labDY = 124;
function labCoord(n) {
  return { x: 144 + (n % 15) * labDX, y: 162 + Math.floor(n / 15) * labDY, n };
}
function labGrid(a) {
  return (
    clamp(Math.round((a.x - 144) / labDX), 0, 14) +
    15 * clamp(Math.round((a.y - 162) / labDY), 0, 8)
  );
}
function labInside(n) {
  return n >= 16 && n <= 118 && n % 15 !== 0 && n % 15 !== 14;
}
function labAdjacent(n) {
  return [n - 1, n + 1, n - 15, n + 15].filter(labInside);
}
function labField(v, t) {
  const cost = new Int16Array(135);
  cost.fill(-1);
  if (v.blocks[t] || !labInside(t)) return cost;
  const queue = [t];
  cost[t] = 0;
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    for (const k of [n - 1, n + 1, n - 15, n + 15]) {
      if (k < 0 || k >= 135 || cost[k] !== -1 || v.blocks[k]) continue;
      cost[k] = cost[n] + 1;
      queue.push(k);
    }
  }
  return cost;
}
function labCost(v, t) {
  if (!v.fields.has(t)) v.fields.set(t, labField(v, t));
  return v.fields.get(t);
}
function labPath(v, origin, target) {
  const s = labGrid(origin),
    t = labGrid(target),
    f = labCost(v, t);
  if (f[s] < 0) return [];
  let path = [s],
    i = s;
  while (i !== t) {
    const k = labAdjacent(i).find((z) => f[z] === f[i] - 1);
    if (k === undefined) return [];
    path.push(k);
    i = k;
  }
  return path;
}
function labFree(v, a, buffer = 14) {
  if (!buffer) return !v.blocks[labGrid(a)];
  for (const x of [a.x - buffer, a.x + buffer])
    for (const y of [a.y - buffer, a.y + buffer]) {
      if (v.blocks[labGrid({ x, y })]) return false;
    }
  return true;
}
function labSight(v, a, b, margin = 0) {
  const n = Math.ceil(distance(a, b) / 23);
  for (let j = 1; j < n; j++) {
    const x = a.x + ((b.x - a.x) * j) / n,
      y = a.y + ((b.y - a.y) * j) / n;
    if (!labFree(v, { x, y }, margin)) return false;
  }
  return labFree(v, b, margin);
}
function labWaypoint(v, a, b) {
  if (!b || labSight(v, a, b, 17)) return b;
  const path = labPath(v, a, b);
  for (let k = Math.min(path.length - 1, 3); k >= 1; k--) {
    const point = labCoord(path[k]);
    if (labSight(v, a, point, 17)) return point;
  }
  return labCoord(labGrid(a));
}
function labAdvance(v, a, b, speed, dt, free = false) {
  if (!b) return;
  const way = free ? b : labWaypoint(v, a, b);
  const length = distance(a, way);
  if (length < 1) return;
  const k = Math.min(1, (dt * speed) / length);
  let x = a.x + (way.x - a.x) * k,
    y = a.y + (way.y - a.y) * k;
  if (labFree(v, { x, y }, 14)) {
    a.x = x;
    a.y = y;
  } else if (labFree(v, { x, y: a.y }, 14)) a.x = x;
  else if (labFree(v, { x: a.x, y }, 14)) a.y = y;
  else return;
  a.face = way.x > a.x ? 1 : way.x === a.x ? a.face : -1;
  a.walk = true;
}
function labBuild(seed, i, room, route = 0, tier = 0, tide = 0) {
  const rand = labRand(seed + room * 19713 + i * 131 + route * 7181);
  const v = {
    seed,
    i,
    room,
    route,
    tier,
    tide,
    task: labPlan(seed, i, room, route),
    blocks: new Uint8Array(135),
    fields: new Map(),
    points: [],
    items: [],
    traps: [],
    spawns: [],
    gates: [],
    secret: -1,
    crack: 0,
    player: 16,
    exit: 118,
    rank: 0,
  };
  const starts = [16, 28, 106, 118];
  v.player = room === 5 ? 64 : starts[Math.floor(rand(4))];
  const pickCell = (list) => list[Math.floor(rand(list.length))];
  if (room === 5) {
    // The unbroken ring around the central dais allows every boss attack to be dodged.
    for (let j = 0; j < 135; j++) if (!labInside(j)) v.blocks[j] = 1;
    for (const z of [
      [32, 42, 92, 102],
      [47, 87],
      [57, 77],
      [33, 41, 93, 101],
      [32, 102],
      [42, 92],
      [31, 43, 91, 103],
      [33, 92],
      [42, 93],
      [46, 58, 76, 88],
      [31, 103],
      [43, 91],
    ][i])
      v.blocks[z] = 1;
    v.exit = 71;
    v.spawns = [71];
    return v;
  }
  // Depth-first carving on a seven-by-four grid, followed by several loops.
  // Loops are useful in combat and make shortcuts through weak walls optional.
  v.blocks.fill(1);
  v.blocks[v.player] = 0;
  const stack = [v.player];
  while (stack.length) {
    const a = stack.at(-1);
    const options = [a - 2, a + 2, a - 30, a + 30].filter(
      (z) => labInside(z) && v.blocks[z] && Math.abs((z % 15) - (a % 15)) <= 2,
    );
    if (!options.length) {
      stack.pop();
      continue;
    }
    const b = pickCell(options);
    v.blocks[(a + b) / 2] = v.blocks[b] = 0;
    stack.push(b);
  }
  const inside = Array.from({ length: 135 }, (_, i) => i).filter(labInside);
  let extra = labDeal(
    inside.filter(
      (n) =>
        v.blocks[n] &&
        ((!v.blocks[n - 1] && !v.blocks[n + 1]) ||
          (!v.blocks[n + 15] && !v.blocks[n - 15])),
    ),
    rand,
  );
  for (const a of extra.slice(0, 7 + Math.floor(rand(6)))) v.blocks[a] = 0;
  const costs = labCost(v, v.player),
    reachable = inside.filter((n) => costs[n] > 0);
  v.exit = labDeal(reachable, rand).sort((a, b) => costs[b] - costs[a])[0];
  const occupied = new Set([v.player, v.exit]);
  const anchors = [v.player, v.exit];
  function spread(R = 1) {
    let list = labDeal(
      reachable.filter((n) => !occupied.has(n) && costs[n] >= R),
      rand,
    );
    let high = -1,
      chosen;
    for (let n of list) {
      let score = Math.min(...anchors.map((z) => labCost(v, z)[n])) + rand(1.8);
      if (score > high) {
        high = score;
        chosen = n;
      }
    }
    if (chosen === undefined) throw Error("地宮位置不足");
    occupied.add(chosen);
    anchors.push(chosen);
    return chosen;
  }
  const needed = [3, 3, 4, 1, 3, 2, 3, 4, 3][v.task];
  for (let k = 0; k < needed; k++) {
    let pos = spread(3);
    v.points.push({ ...labCoord(pos), id: k, done: false, t: 0 });
  }
  // An unoccupied, dead-end niche is always hidden behind one breakable block.
  let niches = labDeal(
    inside.filter(
      (n) => v.blocks[n] && labAdjacent(n).some((k) => costs[k] >= 3),
    ),
    rand,
  );
  v.secret = niches[0] ?? -1;
  if (v.secret >= 0) v.blocks[v.secret] = 2;
  for (let k = 0; k < 2 + route; k++)
    v.items.push({ ...labCoord(spread(2)), type: 0, done: false });
  if (v.secret >= 0)
    v.items.push({ ...labCoord(v.secret), type: 1, done: false });
  v.items.push({ ...labCoord(spread(2)), type: 2, done: false });
  const cells = labDeal(
    reachable.filter((n) => !occupied.has(n) && costs[n] > 1),
    rand,
  );
  const tcount = 3 + route * 2 + tier;
  for (let k = 0; k < tcount; k++)
    v.traps.push({
      ...labCoord(cells[k]),
      phase: rand(4.4),
      h: 0,
      kind: (i + k) % 3,
    });
  const mc = 8 + 2 * route + room + tier;
  const foes = labDeal(
    reachable.filter(
      (n) => costs[n] > 2 && n !== v.exit && !v.points.some((p) => p.n === n),
    ),
    rand,
  );
  v.spawns = foes.slice(0, mc);
  v.crack = v.secret;
  return v;
}
function labAimWall(v, n, automatic = false) {
  if (!labInside(n) || !v.blocks[n]) return null;
  const h = W.hero;
  const edges = labAdjacent(n).filter((q) => !v.blocks[q]);
  let nearest = edges.sort(
    (a, b) => labCost(v, labGrid(h))[a] - labCost(v, labGrid(h))[b],
  )[0];
  if (nearest === undefined) return null;
  return { ...labCoord(nearest), wall: n, automatic };
}
function labSmash(v, n) {
  if (
    !labInside(n) ||
    !v.blocks[n] ||
    v.cd[0] > 0 ||
    !labAdjacent(n).includes(labGrid(W.hero))
  )
    return false;
  const q = labCoord(n);
  v.blocks[n] = 0;
  v.fields.clear();
  v.cd[0] = Math.max(2, 7 - 1.05 * v.perks[2]);
  v.mark = null;
  if (n === v.secret) v.reveal = 999;
  fxW("halo", q.x, q.y, { r: 155, c: "#ffc766" }, 0.54);
  for (const m of W.mobs)
    if (m.alive && distance(m, q) < 204) {
      m.stun = 1.55;
      deal(m, 4 * W.stats.atk);
    }
  pop(q, n === v.secret ? "暗格！" : "破壁", "#ffda91", 23);
  tone(125, 42, 0.21);
  return true;
}
