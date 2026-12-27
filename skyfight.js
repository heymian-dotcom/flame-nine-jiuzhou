"use strict";
// Fixed world coordinates keep projectile, touch and keyboard movement equal
// across landscape, portrait-rotated screens and high-density displays.
function skyStart(auto = false) {
  const r = p.r,
    i = r.airMap,
    tier = r.airMode,
    h = airRoads[i];
  if (!h || (W.flight && !W.clear)) return;
  saveWorld();
  const last = { zone: r.zone, hpRatio: r.hpRatio, x: r.x, y: r.y, afk: r.afk };
  const trial = !skyOpen(i, tier);
  const a = W.flight;
  if (a?.last) Object.assign(last, a.last);
  newMap("flight", h.name, h.art, p.lv);
  const rider = r.airMount,
    life = 100 + 6 * r.airGear[2];
  W.flight = {
    t: -2.6,
    seed: r.day + (i + 3) * 3517 + (tier + 4) * 19 + (r.airAttempts + 5) * 7291,
    last,
    trial,
    auto,
    i,
    tier,
    rider,
    road: h,
    next: 1,
    nextBand: 2,
    nextAttack: 1,
    period: 31 + 3 * i + 5 * tier,
    end: 86 + 4 * i + 10 * tier,
    x: 253,
    y: 426,
    vx: 0,
    vy: 0,
    goal: null,
    tilt: 0,
    hit: 0,
    shield: 0,
    dash: 0,
    boost: 0,
    fire: 0.1,
    bars: [],
    bolts: [],
    prizes: [],
    aliens: [],
    sparks: [],
    rain: [],
    harvest: 0,
    power: 0,
    chain: 0,
    slain: 0,
    score: 0,
    shots: 0,
    seq: 0,
    swarm: 0,
    cx: 1,
    counter: 0,
    casts: 0,
    warn: "",
    blink: 0,
    cool: [0, 0, 0],
    life,
    max: life,
    guardian: null,
    closed: false,
  };
  $("realm").classList.add("inSky");
  worldArt("airGoods0");
  worldArt("flyer0");
  worldArt("skyBeast0");
  r.airAuto = auto;
  keys.clear();
  skyHud();
  mixScore();
}
function skyExit(back = false) {
  const a = W.flight;
  if (!a) return;
  const r = p.r,
    last = a.last;
  Object.assign(r, last);
  travel(canReach(last.zone) ? last.zone : 0, true);
  r.afk = !!(r.zone && last.afk);
  saveWorld();
  if (back) skyMap();
}
function nextSky(i, tier) {
  skyExit();
  skyMap(i, tier);
}
function skyFinish(won) {
  const a = W.flight,
    r = p.r;
  if (!a || a.closed) return;
  a.closed = true;
  W.clear = true;
  keys.clear();
  const { i, tier, road: h } = a,
    j = tier * 6 + i,
    stars = won
      ? 1 +
        Number(a.harvest >= skyStarGoal(i, tier)) +
        Number(a.life / a.max >= 0.6)
      : 0,
    score =
      a.score +
      Math.floor(a.life * 11 + Math.max(0, a.end - a.t) * 7) +
      1000 * stars;
  let s =
    airCard(h) +
    row(
      "星晶 " + a.harvest + " 粒　·　擊落 " + a.slain + " 隻戰鳶",
      Math.ceil(a.t) + " 秒　·　" + score + " 分",
    ) +
    row(
      "耐久 " + Math.ceil(Math.max(0, a.life)) + " / " + a.max,
      "功勳　" + "★".repeat(stars) + "☆".repeat(3 - stars),
    );
  if (a.trial)
    s +=
      "<p>試飛結束，唔消耗道具，唔會派正式獎勵。正式過關條件喺航道圖可以睇到。</p>";
  else {
    r.airAttempts++;
    if (won) {
      const first = !r.airWins[j],
        up = Math.max(0, stars - r.airStars[j]);
      const xp = 2 + tier + Number(stars === 3) + 2 * Number(first);
      const dust =
        4 +
        2 * tier +
        Math.floor(a.harvest / 5) +
        stars +
        up * 2 +
        Number(first) * 4;
      r.airWins[j]++;
      r.airStars[j] = Math.max(r.airStars[j], stars);
      r.airBest[j] = Math.max(score, r.airBest[j]);
      r.airRides[i] = 1;
      r.airDust += dust;
      r.airPicks += a.harvest;
      r.airRecord[i] += score;
      r.warCash += 3 + tier + stars;
      grantLevels(xp);
      record("sky");
      if (tier > 0) r.fieldNotes += 2 * tier;
      s +=
        row(
          "星砂 " + dust + "　·　軍餉 " + (3 + tier + stars),
          "升 " + xp + " 級",
        ) +
        (first
          ? "<p>" +
            (i !== 0 && !tier ? "新坐騎　" + h.ride : "首次通關") +
            "　·　" +
            airTrials[tier] +
            "</p>"
          : "");
    } else {
      r.airDust += Math.min(3, Math.floor(a.harvest / 5));
      s +=
        "<p>御劍台可以用星砂提升飛劍、速度同耐久。" +
        (a.life <= 0
          ? "耐久耗盡。踩準危險時機撳 Q 或者 E 可以避開。"
          : "守關時間已過。企喺同一水平線，留萬劍訣打守門人。") +
        "保留 " +
        Math.min(3, Math.floor(a.harvest / 5)) +
        " 份星砂。</p>";
    }
  }
  save();
  tone(531, won ? 1152 : 106, 0.5);
  const next = won && !a.trial && i < 5 && skyOpen(i + 1, tier);
  modal(
    "skyEnd",
    won ? "雲開見日" : "闖關失利",
    s,
    btn("返回地面", "skyExit()") +
      btn("航道圖", "skyExit(true)") +
      (next
        ? btn("下一關", "nextSky(" + (i + 1) + "," + tier + ")", true)
        : btn("再飛一次", "skyStart(" + a.auto + ")", true)),
    false,
  );
}
function skyManual(a) {
  if (!a || a.closed || menu) return false;
  a.auto = false;
  a.goal = null;
  return true;
}
function skyTouch(e) {
  const a = W.flight;
  if (!skyManual(a)) return;
  const q = worldPoint(e);
  a.goal = { x: clamp(q.x * 1440, 82, 988), y: clamp(q.y * 840, 110, 723) };
}
function skyKey(e, k) {
  let a = W.flight;
  if (k === "escape") {
    keys.clear();
    skyHelp(true);
    return;
  }
  if (k === " ") {
    e.preventDefault();
    skyUse(3);
    return;
  }
  if (
    [
      "w",
      "s",
      "a",
      "d",
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
    ].includes(k)
  ) {
    e.preventDefault();
    skyManual(a);
    keys.add(k);
  }
  if (k.length === 1 && "qer".includes(k)) skyUse("qer".indexOf(k));
}
function skyFlash(a, x, y, color, large = 1) {
  a.sparks.push({ x, y, color, time: 0.43, large });
}
function airFocus(a, s) {
  a.blink = 1.46;
  a.warn = s;
}
function skyUse(k) {
  const a = W.flight;
  if (!a || menu || a.closed) return;
  if (k === 3) {
    a.auto = !a.auto;
    a.goal = null;
    keys.clear();
    return;
  }
  if (a.t < 0 || a.cool[k] > 0) return;
  if (k === 0) {
    a.shield = 2.1 + Number(a.rider === 2);
    a.cool[0] = 8;
    airFocus(a, "護身");
    tone(360, 712, 0.25);
  }
  if (k === 1) {
    a.dash = 0.63;
    a.cool[1] = 4.3;
    a.hit = 0;
    skyFlash(a, a.x, a.y, "#fff7bb", 1.2);
    tone(412, 790, 0.18);
  }
  if (k === 2) {
    const cost = a.rider === 5 ? 3 : 5;
    if (a.power < cost) return;
    a.power -= cost;
    a.cool[2] = 4.2;
    for (let j = 0; j < 13; j++)
      a.bolts.push({
        x: a.x - 68 + rand(-90, 57),
        y: 99 + j * 53,
        vx: 1180,
        vy: 0,
        skill: true,
        d: 9 + 1.1 * p.r.airGear[0],
      });
    for (const q of a.aliens) skyDamage(a, q, 38);
    for (let orb of a.rain) if (orb.x >= a.x - 60) orb.gone = true;
    airFocus(a, "萬劍訣");
    tone(270, 1300, 0.39);
  }
}
function skyHurt(a, damage) {
  if (a.shield > 0 || a.hit > 0 || a.dash > 0 || a.life <= 0) return;
  a.life -= Math.ceil(damage * (1 + 0.17 * a.tier));
  a.hit = 1.12;
  a.chain = 0;
  skyFlash(a, a.x, a.y, "#ff6d60", 1.4);
  tone(155, 60, 0.25);
}
function skyDamage(a, q, d) {
  if (q.hp <= 0) return;
  if (q === a.guardian && q.gems?.some((g) => g.hp > 0)) d *= 0.2;
  q.hp -= d;
  q.hit = 0.12;
  if (q.hp <= 0) {
    skyFlash(a, q.x, q.y, "#ffde94", q === a.guardian ? 3 : 1);
    if (q.kind === "bird") {
      a.slain++;
      a.score += 75;
    }
  }
}
function skyWind(a) {
  return a.i === 2
    ? Math.sin(a.t * 0.83) * 58
    : a.i === 3
      ? Math.sin(a.t * 1.32) * 112
      : a.i === 5
        ? Math.cos(a.t * 0.66) * 143
        : 0;
}
function skyPickup(a, q) {
  q.gone = true;
  skyFlash(a, q.x, q.y, q.id === 1 ? "#7cefff" : "#ffe58b");
  if (q.id === 0) {
    a.harvest++;
    a.power = Math.min(14, a.power + 1);
    a.chain++;
    a.score += 48 + 4 * Math.min(a.chain, 10);
    if (a.rider === 4 && a.harvest % 5 === 0)
      a.life = Math.min(a.max, a.life + 9);
    tone(643, 970 + Math.min(390, a.chain * 32), 0.086, 0.015);
  }
  if (q.id === 1) {
    a.life = Math.min(a.max, a.life + 24);
    a.score += 46;
  }
  if (q.id === 4) {
    a.boost = 8;
    a.score += 54;
    airFocus(a, "雙劍齊發");
  }
}
function skyWave(a) {
  const n = a.seq++,
    get = (j) => seaRandom(a.seed, 11 * n + j),
    k = a.tier,
    y = 177 + get(1) * 473,
    v = 249 + k * 35 + a.i * 13,
    vec = n % 2 ? 1 : -1;
  const enough = a.guardian;
  if (!enough) {
    for (let j = 0; j < 3; j++) {
      const id = j === 2 && n % 5 === 2 ? 1 : j === 0 && n % 6 === 4 ? 4 : 0;
      a.prizes.push({
        x: 1525 + 84 * j,
        y: y + vec * (j - 1) * 42,
        id,
        vx: -v,
        vy: 0,
        z: n * 3 + j,
        r: id === 0 ? 29 : 35,
      });
    }
    if (n % 2 !== 0 || a.i > 1) {
      const yy = clamp(y + (y > 437 ? -1 : 1) * (141 + get(2) * 111), 125, 694);
      a.prizes.push({
        x: 1500,
        y: yy,
        id: n % 4 === 1 ? 3 : 2,
        vx: -v * (1.07 + 0.25 * get(3)),
        vy: 0,
        r: 46,
        z: n,
      });
      if (k === 2)
        a.prizes.push({
          x: 1810,
          y: 762 - yy,
          id: 3,
          vx: -v,
          vy: 0,
          r: 44,
          z: n + 23,
        });
    }
    if (n % 3 === 1 || (a.i >= 3 && n % 2 === 0)) {
      const sy = get(4) * 460 + 160;
      a.aliens.push({
        kind: "bird",
        x: 1560,
        y: sy,
        home: sy,
        phase: n,
        hp: 37 + 12 * k,
        r: 39,
        cd: 1.32,
        hit: 0,
      });
    }
  } else {
    a.prizes.push({
      x: 1520,
      y,
      id: n % 4 === 0 ? 1 : 0,
      vx: -285,
      vy: 0,
      z: n,
      r: 27,
    });
  }
  a.next += enough ? 2.35 : Math.max(1.08, 2.35 - a.i * 0.09 - k * 0.235);
}
function fireSky(a, x, y, theta, speed = 335, kind = "spark", size = 16) {
  a.rain.push({
    x,
    y,
    vx: Math.cos(theta) * speed,
    vy: Math.sin(theta) * speed,
    r: size,
    t: 0,
    kind,
    gone: false,
  });
}
function skySummon(a) {
  const max = (385 + a.i * 58) * (1 + a.tier * 0.38);
  a.guardian = {
    kind: "lord",
    hp: max,
    max,
    x: 1230,
    y: 431,
    home: 425,
    r: 92,
    hit: 0,
    cd: 1.35,
    turn: 0,
    clock: 0,
  };
  if (a.i === 4)
    a.guardian.gems = [-1, 1].map((sign) => ({
      x: 1125,
      y: 425 + sign * 133,
      sign,
      hp: 84 + a.tier * 20,
      r: 38,
      hit: 0,
    }));
  a.bars.length = 0;
  airFocus(a, a.road.boss + " · " + a.road.hint);
}
function airThreat(a, pos, span, wait, kind) {
  a.bars.push({ y: pos, span, wait, duration: wait, kind, warm: 0.5 });
}
function skyLord(a, dt) {
  const b = a.guardian;
  if (!b || b.hp <= 0) return;
  const k = a.tier,
    i = a.i;
  b.clock += dt;
  b.cd -= dt;
  b.hit -= dt;
  const wave = b.clock * (0.78 + 0.15 * k);
  if (b.dive > 0) {
    const f = 1 - b.dive / 2.55;
    if (f < 0.4) {
      b.x = 1210 - f * 3390;
      b.y = b.lock;
    } else if (f < 0.47) b.x = -140;
    else {
      b.x = -140 + ((f - 0.47) / 0.53) * 1350;
      b.y = clamp(b.lock + (b.lock > 400 ? -223 : 223), 132, 694);
    }
    b.dive -= dt;
    if (b.dive <= 0) b.x = 1210;
  } else b.y = 421 + Math.sin(wave) * 184 + Math.sin(0.48 * wave) * 53;
  if (b.gems)
    for (const g of b.gems) {
      g.hit -= dt;
      g.x = b.x - 109 + Math.sin(wave) * 54;
      g.y = clamp(b.y + g.sign * 154, 116, 703);
    }
  if (b.cd > 0 || b.dive > 0) return;
  let t = b.turn++,
    ang = Math.atan2(a.y - b.y, a.x - b.x),
    speed = 310 + 42 * k;
  if (i === 0 || i === 4) {
    for (let j = -1; j <= 1; j++)
      fireSky(a, b.x - 55, b.y, ang + j * 0.258, speed + i * 21, "spark", 17);
  }
  if (i === 1) {
    for (let j of [-1, 1])
      fireSky(a, b.x - 50, b.y, ang + 0.08 * j, 365 + k * 30, "moon", 26);
  }
  if (i === 2) {
    airThreat(a, a.y, 85, 1.54, "ice");
    if (t % 2 === 0)
      airThreat(a, a.y + (a.y > 421 ? -196 : 196), 52, 1.72, "ice");
  }
  if (i === 3) {
    for (let j = -1; j <= 1; j++)
      fireSky(a, b.x - 71, b.y, ang + j * 0.21, 335 + k * 35, "fire", 21);
  }
  if (i === 5) {
    if (t % 3 === 2) {
      b.lock = a.y;
      airThreat(a, a.y, 95, 1.35, "dive");
    } else
      for (let y = 147 + 163 * (t % 2); y < 730; y += 326)
        airThreat(a, y, 69, 1.6, "thunder");
  }
  b.cd = 2.65 - 0.37 * k - 0.05 * i;
}
function skyDanger(a, y, x = a.x) {
  let danger = 0;
  for (let q of a.bars) {
    if (q.wait < 0.74 && Math.abs(y - q.y) < q.span + 23) danger += 1.78;
  }
  for (let q of a.rain) {
    const flight = clamp((x - q.x) / (q.vx || 1), 0, 0.53);
    if (Math.hypot(x - q.x - q.vx * flight, y - q.y - q.vy * flight) < q.r + 54)
      danger += 1.3;
  }
  for (let q of [...a.prizes, ...a.aliens]) {
    const obstacle = q.id === 2 || q.id === 3 || q.kind === "bird";
    if (
      obstacle &&
      q.x > x - 72 &&
      q.x < x + 193 &&
      Math.abs(y - q.y) < q.r + 52
    )
      danger += 1;
  }
  const b = a.guardian;
  if (b?.dive > 0 && Math.abs(y - b.y) < 109 && b.x < x + 412) danger += 2;
  return danger;
}
function autoSky(a, dt) {
  a.think = (a.think || 0) - dt;
  if (a.think > 0 && a.goal) return;
  a.think = 0.19 + 0.038 * a.tier;
  const b = a.guardian;
  let target = b?.gems?.find((g) => g.hp > 0) || b;
  let out = a.prizes
    .filter(
      (q) => q.x >= a.x - 34 && q.x < a.x + 531 && [0, 1, 4].includes(q.id),
    )
    .sort((v, w) => v.x - w.x);
  let item = out.find((z) => z.id === 1 && a.life < a.max * 0.7) || out[0],
    e = a.aliens.find((q) => q.x > a.x);
  if (item && (!target || (item.id === 1 && a.life < a.max * 0.65)))
    target = item;
  if (!target) target = e;
  let y = target?.y || 403,
    desired = 263 + Math.sin(0.39 * a.t) * 76;
  if (b && target !== item) desired = 555 + Math.sin(a.t * 0.24) * 57;
  let warning = skyDanger(a, a.y);
  if (a.shield <= 0 && a.hit <= 0 && a.dash <= 0 && warning > 0) {
    if (!a.cool[0]) skyUse(0);
    else if (!a.cool[1] && warning >= 1.25) skyUse(1);
  }
  if (a.shield < 0.5 && a.hit < 0.33 && a.dash < 0.32) {
    let best = Infinity,
      ground = y;
    for (let cand of [y, 120, 204, 286, 370, 455, 538, 624, 710]) {
      const cost =
        Math.abs(cand - y) +
        Math.abs(cand - a.y) * 0.22 +
        skyDanger(a, cand) * 299;
      if (cost < best) {
        best = cost;
        ground = cand;
      }
    }
    y = ground;
  }
  if ((b && a.power >= (a.rider === 5 ? 3 : 5)) || (!b && a.power >= 12))
    skyUse(2);
  a.goal = { x: desired, y: clamp(y, 106, 718) };
}
function skyControls(a, dt) {
  if (a.auto) autoSky(a, dt);
  let dx =
      +(keys.has("d") || keys.has("arrowright")) -
      +(keys.has("a") || keys.has("arrowleft")),
    dy =
      +(keys.has("s") || keys.has("arrowdown")) -
      +(keys.has("w") || keys.has("arrowup"));
  const damp = 1 - Math.exp(-dt * 10),
    v = 411 + 5 * p.r.airGear[1] + (a.rider === 1 ? 75 : 0);
  if (!dx && !dy && a.goal) {
    let x = a.goal.x - a.x,
      y = a.goal.y - a.y;
    dx = clamp(x / 53, -1, 1);
    dy = clamp(y / 54, -1, 1);
  }
  const u = a.auto ? 0.94 : 1,
    wind = skyWind(a);
  a.vx += (dx * v * u - a.vx) * damp;
  a.vy += (dy * v * u + wind - a.vy) * damp;
  a.x = clamp(a.x + dt * a.vx + (a.dash > 0 ? 350 * dt : 0), 76, 975);
  a.y = clamp(a.y + dt * a.vy, 105, 722);
  a.tilt = clamp(a.vy / 1550, -0.3, 0.27);
  a.fire -= dt;
  if (a.fire <= 0) {
    const spread = a.boost > 0 || (a.rider === 3 && a.shots % 3 === 2);
    const times = spread ? [-1, 0, 1] : [0];
    for (let q of times)
      a.bolts.push({
        x: a.x + 44,
        y: a.y + 30 * q,
        vx: 904,
        vy: q * 44,
        d:
          (q === 0 ? 9.4 : 5.4) *
          (1 + p.r.airGear[0] * 0.06) *
          (a.rider === 0 ? 1.2 : 1),
      });
    a.shots++;
    a.fire += 0.202;
  }
}
function skyStep(dt) {
  const a = W.flight;
  if (!a || a.closed) return;
  if ((a.t += dt) < 0) return;
  a.shield -= dt;
  a.dash -= dt;
  a.boost -= dt;
  a.hit -= dt;
  a.blink -= dt;
  a.cool = a.cool.map((n) => Math.max(0, n - dt));
  if (!a.guardian && a.t >= a.period) skySummon(a);
  if (a.t >= a.next) skyWave(a);
  skyLord(a, dt);
  skyControls(a, dt);
  const b = a.guardian;
  for (let q of a.aliens) {
    q.hit -= dt;
    q.x -= dt * (184 + 29 * a.tier);
    q.y = q.home + 75 * Math.sin(a.t * 2 + q.phase);
    q.cd -= dt;
    if (q.cd < 0 && q.x > a.x + 170) {
      fireSky(a, q.x, q.y, Math.atan2(a.y - q.y, a.x - q.x), 301 + a.tier * 34);
      q.cd = 2.11;
    }
    if (q.hp > 0 && distance(q, a) < q.r + 23) {
      skyHurt(a, 13);
      q.hp = 0;
    }
  }
  for (let q of a.prizes) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    const good = [0, 1, 4].includes(q.id);
    const d = distance(q, a);
    if (good && a.rider === 1 && d < 153) {
      q.y += (a.y - q.y) * dt * 6;
      q.x += (a.x - q.x) * dt * 4;
    }
    if (d < q.r + (good ? 37 : 20)) {
      if (good) skyPickup(a, q);
      else {
        skyHurt(a, q.id === 2 ? 12 : 16);
        q.gone = true;
      }
    }
  }
  for (let q of a.bars) {
    q.wait -= dt;
    if (q.wait > 0) continue;
    if (q.kind === "dive") {
      if (!q.jumped && b) {
        b.dive = 2.55;
        b.lock = q.y;
        q.jumped = true;
      }
    } else if (Math.abs(a.y - q.y) < q.span + 14)
      skyHurt(a, q.kind === "ice" ? 19 : 22);
    q.warm -= dt;
  }
  if (b && distance(a, b) < 114) skyHurt(a, 22);
  let burst = [];
  for (let q of a.rain) {
    if (q.gone) continue;
    q.t += dt;
    q.x += dt * q.vx;
    q.y += dt * q.vy;
    if (q.kind === "moon" && !q.turned && q.x < 49) {
      q.vx = Math.abs(q.vx);
      q.vy *= -0.75;
      q.turned = true;
    }
    if (q.kind === "fire" && q.t >= 1.55) {
      q.gone = true;
      for (let k = 0; k < 5; k++)
        burst.push([q.x, q.y, (k * tau) / 5 + a.t, 229, "spark", 14]);
    }
    if (distance(q, a) < q.r + 24) {
      q.gone = true;
      skyHurt(a, q.kind === "moon" ? 18 : 13);
    }
  }
  for (let shot of burst) fireSky(a, ...shot);
  const targets = b ? [...a.aliens, ...(b.gems || []), b] : a.aliens;
  for (let q of a.bolts) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    const u = targets.find(
      (t) => t.hp > 0 && distance(t, q) < t.r + (q.skill ? 37 : 13),
    );
    if (!u) continue;
    skyDamage(a, u, q.d);
    q.gone = true;
  }
  a.sparks = a.sparks.filter((q) => (q.time -= dt) > 0);
  a.aliens = a.aliens.filter((q) => q.x > -82 && q.hp > 0);
  a.bolts = a.bolts.filter((q) => !q.gone && q.x < 1570);
  a.prizes = a.prizes.filter((q) => !q.gone && q.x > -130);
  a.bars = a.bars.filter((q) => q.warm > 0);
  a.rain = a.rain.filter(
    (q) =>
      !q.gone && q.t < 7 && q.x > -94 && q.x < 1530 && q.y > -94 && q.y < 942,
  );
  if (a.life <= 0) return skyFinish(false);
  if (b && b.hp <= 0) return skyFinish(true);
  if (a.t >= a.end) return skyFinish(false);
}
