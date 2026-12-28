"use strict";
// Animation channels in degrees: torso, head, near arm, far arm,
// weapon (world angle), near leg, far leg, cape, body x and y.
// Each swing is keyed to its *actual* contact event, including flight time.
const rigFrames = {
  idle: [
    [0, 1, -49, 18, 23, 11, -10, -2, 0, 0],
    [1, -2, -53, 12, 18, 11, -10, 4, 0, -1],
    [0, 1, -49, 18, 23, 11, -10, -2, 0, 0],
  ],
  run: [
    [8, -7, -19, -30, 29, 43, -42, -42, 0, 0],
    [12, -4, -52, 6, 19, 0, 3, -31, 0, -4],
    [8, -7, -86, 42, 4, -42, 43, -42, 0, 0],
    [12, -4, -52, 6, 19, 0, 3, -31, 0, -4],
    [8, -7, -19, -30, 29, 43, -42, -42, 0, 0],
  ],
  atk1: [
    [-12, 8, -36, 17, -82, 23, -20, -30, -6, 2],
    [16, -12, -99, 25, 14, 21, -24, -33, 9, 2],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  atk2: [
    [6, -4, -31, -20, 38, 6, -17, -8, -4, 2],
    [12, -11, -117, 46, -45, -9, 13, -21, 6, -1],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  atk3: [
    [-18, 13, -97, -56, -122, 19, -18, 13, -6, -6],
    [23, -16, -85, -25, 31, 30, -34, -58, 13, 3],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  skillA: [
    [-9, 7, -108, -44, -66, 16, -12, 15, -3, -4],
    [11, -12, -110, 33, -7, 32, -35, -32, 5, 2],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  skillB: [
    [-13, 4, -155, -80, -119, 14, -8, -33, 0, -5],
    [17, -13, -104, -42, 8, 23, -24, -50, 8, 0],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  hit: [
    [-17, 10, -36, 46, 57, 18, -4, -35, -6, -4],
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
  ],
  fall: [
    [0, 0, -50, 12, 20, 11, -10, 0, 0, 0],
    [-80, -19, 33, 34, 4, 55, 5, -45, -4, 23],
  ],
  ride: [
    [1, 0, -72, -44, -17, 53, -47, -11, 0, -1],
    [5, -3, -78, -49, -10, 55, -46, -26, 0, 1],
    [1, 0, -72, -44, -17, 53, -47, -11, 0, -1],
  ],
};
const rigAtlases = new Map(),
  rigUsed = new WeakMap(),
  rigBases = new WeakMap();
function rigTier(grade = p.gear[0].g) {
  return [2, 3, 4, 5, 7, 12, 18, Infinity].findIndex((limit) => grade < limit);
}
function rigImage(key) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = asset(key);
  });
}
function rigSheet(job) {
  let record = rigAtlases.get(job);
  if (record) return record;
  record = {loading:true};
  rigAtlases.set(job, record);
  const prefix = "rig_" + job;
  const meta =
    window.offlineRigs?.[job] ?? fetch(prefix + ".json").then((r) => r.json());
  record.ready = Promise.all([meta, rigImage(prefix)])
    .then(([data, img]) => {
      if (
        data.job !== job ||
        img.naturalWidth !== 2048 ||
        img.naturalHeight !== 2048 ||
        !Array.isArray(data.cells) ||
        data.cells.length !== 16 ||
        !data.cells.every(
          (v) =>
            v.frame?.length === 4 &&
            v.bounds?.length === 4 &&
            v.pivot?.length === 2,
        ) ||
        ![
          "back",
          "legB",
          "legF",
          "torso",
          "armB",
          "head",
          "armF",
          "weapon",
          "mount",
        ].every((k) => data.bones?.[k])
      )
        throw Error("Incomplete artwork");
      Object.assign(record, { meta: data, img });
    })
    .catch(async () => {
      // A partial art pack still has the three poses, then the original single sprite.
      record.poses = await Promise.all(
        [1, 2, 3].map((i) =>
          rigImage("pose_" + job + "_" + i).catch(() => null),
        ),
      );
    }).finally(()=>{record.loading=false});
  // Retain the previous class during a swap, not all six decoded 16MB atlases.
  if (rigAtlases.size > 2) rigAtlases.delete(rigAtlases.keys().next().value);
  return record;
}
function rigSample(name, f) {
  const track = rigFrames[name],
    idx = clamp(f, 0, 1) * (track.length - 1),
    i = Math.min(track.length - 2, Math.floor(idx)),
    w = idx - i;
  return track[i].map(
    (a, j) => a + (track[i + 1][j] - a) * w * w * (3 - 2 * w),
  );
}
function rigMotion(u, t, walk, ride, job, lite) {
  let name = ride ? "ride" : walk ? "run" : "idle",
    progress = (t * (ride ? 1.8 : walk ? 2.26 : 0.62)) % 1,
    phase = 2;
  const a = visibleStroke(u, t);
  const active = a && t >= a.at && t - a.at < a.life;
  if (u.dead || u.falling || u.hp === 0) {
    name = "fall";
    progress = lite ? 1 : clamp((t - (u.deathAt ??= t)) / 0.42, 0, 1);
  } else if (active) {
    delete u.deathAt;
    name =
      a.slot >= 0
        ? a.slot === 2
          ? "skillB"
          : "skillA"
        : "atk" + Math.min(3, a.step);
    const age = t - a.at,
      contact = a.contact || a.life * 0.31,
      hold = a.active ?? a.life * 0.1;
    if (age + 1e-8 < contact) {
      progress = 0.5 * Math.pow(age / contact, 1.85);
      phase = 0;
    } else if (age <= contact + hold) {
      progress = 0.5;
      phase = 1;
    } else
      progress =
        0.5 +
        (0.5 * (age - contact - hold)) /
          Math.max(0.001, a.life - contact - hold);
    if (lite) progress = 0.5;
  } else {
    delete u.deathAt;
    if (
      u.guardFlash != null &&
      t - u.guardFlash >= 0 &&
      t - u.guardFlash < 0.16
    ) {
      name = "hit";
      progress = (t - u.guardFlash) / 0.16;
    }
    if (lite) {
      name = ride ? "ride" : "idle";
      progress = 0;
    }
  }
  const pose = rigSample(name, progress);
  if (ride && active) {
    pose[5] = 54;
    pose[6] = -47;
  }
  if (job === 1) {
    pose[4] = active ? Math.sin(a.angle) * 44 : 20;
    pose[2] = active ? -97 : -68;
    pose[3] = active ? 18 - (phase === 1 ? 51 : 0) : -17;
  } else if (job !== 0 && job !== 3 && name !== "fall") {
    pose[4] = active ? pose[4] * 0.48 - 20 : (ride ? -25 : -37) + pose[0];
    pose[2] = active ? pose[2] : -72;
  }
  if (active && phase === 1 && job !== 1) pose[4] += Math.sin(a.angle) * 33;
  return { name, phase, pose, progress };
}
function rigJoints(meta, m, ride) {
  const [torso, head, armF, armB, angle, legF, legB, back, x, y] = m.pose;
  const radians = Math.PI / 180;
  const local = {
    torso,
    head,
    armF,
    armB,
    legF,
    legB,
    back,
    weapon: angle - armF - torso,
    mount: 0,
  };
  const joints = {};
  function joint(k) {
    if (joints[k]) return joints[k];
    const {
        anchor: [a, b],
        parent,
      } = meta.bones[k],
      q = parent ? joint(parent) : { x: 0, y: 0, r: 0 };
    const c = Math.cos(q.r),
      s = Math.sin(q.r);
    const shift = k === "torso";
    return (joints[k] = {
      x: q.x + a * c - b * s + (shift ? x : 0),
      y: q.y + a * s + b * c + (shift ? y : 0),
      r: q.r + local[k] * radians,
    });
  }
  for (const k of Object.keys(meta.bones)) joint(k);
  if (m.name === "run") {
    const step = Math.sin(m.progress * 2 * Math.PI);
    joints.legF.y -= Math.max(0, step) * 8;
    joints.legB.y += Math.min(0, step) * 8;
  }
  const bottom = (k) => {
    const {
        bounds: [a, b, w, h],
        pivot: [ox, oy],
      } = meta.cells[meta.bones[k].cell],
      j = joints[k];
    return (
      j.y +
      ((a + w * 0.5 - ox) * Math.sin(j.r) + (b + h - oy - 1) * Math.cos(j.r)) /
        meta.unit
    );
  };
  const ground = ride
    ? bottom("mount")
    : Math.max(bottom("legB"), bottom("legF"));
  const lift = ride ? 28 : 0;
  for (const [k, j] of Object.entries(joints))
    j.y -= ground + (k === "mount" ? 0 : lift);
  return joints;
}
function rigLayers(g, record, m, tier, ride, flash,n=0) {
  const { meta, img } = record;
  const joints = rigJoints(meta, m, ride);
  for (const key of [
    "back",
    "legB",
    "mount",
    "legF",
    "torso",
    "armB",
    "head",
    "armF",
    "weapon",
  ]) {
    if (key === "mount" && !ride) continue;
    const bone = meta.bones[key];
    const {
      frame: [sx, sy],
      bounds: [x, y, w, h],
      pivot: [px, py],
    } = meta.cells[bone.cell + (key === "weapon" ? tier : 0)];
    const j = joints[key],
      scale = meta.unit;
    g.save();
    g.translate(j.x, j.y);
    g.rotate(j.r);
    if(key==="mount"&&n){
      const sheet=ridePlate80(n);
      spriteHitImage(g,flash,sheet,0,0,sheet.width,sheet.height,-70,-81,140,82);
      g.restore();continue;
    }
    spriteHitImage(
      g,
      flash,
      img,
      sx + x,
      sy + y,
      w,
      h,
      (x - px) / scale,
      (y - py) / scale,
      w / scale,
      h / scale,
    );
    g.restore();
  }
  return joints;
}

// Keep class silhouette and hand-held equipment even with a divine skin.
function rigWings(g, n, t, lite) {
  const [, , base, tip] = glorySets[n];
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    g.translate(0, -53);
    g.rotate(lite ? 0 : Math.sin(t * 3.1) * 0.045);
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate(i * 0.17);
      const length = 71 - 3 * i,
        curve = n === 1 ? 19 : n === 2 ? -9 : 7;
      g.beginPath();
      g.moveTo(0, 2);
      g.bezierCurveTo(23, -29, 29, -11 + curve * 0.2, length, -61 + n * 4);
      g.quadraticCurveTo(length - 9, -18, 29, -9);
      g.lineTo(38, -8);
      g.lineTo(0, 8);
      g.closePath();
      const gradient = g.createLinearGradient(0, 0, length, -37);
      gradient.addColorStop(0, "#491949");
      gradient.addColorStop(0.42, base);
      gradient.addColorStop(0.88, tip);
      gradient.addColorStop(1, "#fffbe6");
      g.fillStyle = gradient;
      g.fill();
      g.strokeStyle = tip;
      g.lineWidth = 0.9;
      g.stroke();
      g.restore();
    }
    g.restore();
  }
}
function rigDraw(g, u, size, t, face, walk, opts = {}) {
  const r = p.r,
    n = opts.n ?? r.bRegalia,
    ride = opts.ride ?? r.mounted,
    job = r.job;
  rigUsed.delete(u);
  if (
    !opts.preview &&
    (inAir() || echoHero() || (!n && (activeLook() || activeSteed())))
  )
    return false;
  const record = rigSheet(job),
    lite = r.ecoMode || reduceMotion.matches;
  const m = rigMotion(u, t, walk, ride, job, lite);
  const still = record.poses?.[m.phase];
  if (!record.img && !still) return false;
  const time = lite ? 0 : t,
    tier = rigTier(),
    scale = size / (ride ? 147 : 115);
  g.save();
  armorFX(g, size, time, face, lite ? 0 : u.swing, walk && !lite, n);
  if (r.bPlume) paintPlume(g, size, time);
  if (r.bCloak) paintCloak(g, size, face);
  g.save();
  g.scale(face < 0 ? -scale : scale, scale);
  if (n) {
    g.save();
    if (ride) g.translate(0, -27);
    rigWings(g, n, time, lite);
    g.restore();
  }
  if (record.img) {
    rigLayers(g, record, m, tier, ride, !!opts.flash,n);
    rigUsed.set(u, { job, tier, n, ride, t, name: m.name, phase: m.phase });
  } else g.drawImage(still, -210 / 2.5, -437 / 2.5, 512 / 2.5, 512 / 2.5);
  g.restore();
  armorFX(g, size, time, face, lite ? 0 : u.swing, walk && !lite, n, true);
  g.restore();
  return true;
}
// Sample once per source crop. Re-use for monster, camp and city frames.
// Disregard isolated compression noise at the edge of transparent cells.
function rigFoot(img, x, y, w, h) {
  if (!img.naturalWidth) return 0;
  let cells = rigBases.get(img);
  if (!cells) rigBases.set(img, (cells = new Map()));
  const id = [x, y, w, h].join("_");
  if (cells.has(id)) return cells.get(id);
  let pad = 0;
  try {
    const cv = document.createElement("canvas");
    cv.width = Math.ceil(w);
    cv.height = Math.ceil(h);
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, x, y, w, h, 0, 0, cv.width, cv.height);
    const data = g.getImageData(0, 0, cv.width, cv.height).data;
    for (let row = cv.height - 1; row > 0; row--) {
      let px = 0;
      for (let col = 0; col < cv.width; col++)
        if (data[(row * cv.width + col) * 4 + 3] > 42) px++;
      if (px >= Math.max(2, cv.width * 0.006)) {
        pad = (cv.height - row - 1) / cv.height;
        break;
      }
    }
  } catch {
    /* A cross-origin, non-readable sprite keeps the authored baseline. */
  }
  cells.set(id, pad);
  return pad;
}
function rigAccessory(key, n, ride) {
  if (!["bPlume", "bCloak"].includes(key)) return;
  p.r[key] = !p.r[key];
  save();
  gloryHall(n, ride);
}
