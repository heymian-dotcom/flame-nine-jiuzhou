"use strict";
function huntPattern(m) {
  const i = m.apex - 1,
    h = W.hero,
    angle = Math.atan2(h.y - m.y, h.x - m.x),
    count = m.cycle++,
    t = W.elapsed;
  function add(kind, x, y, a, dt, width = 0, angle = 0, orbit = false) {
    m.hazards.push({
      kind,
      x,
      y,
      a,
      start: t,
      at: t + dt * (1 - 0.07 * p.r.huntTier),
      width,
      angle,
      orbit,
    });
  }
  const blast = (x, y, a, d) => add("blast", x, y, a, d);
  const ray = (x, y, a, d, w = 52, spin = false, l = 1230) =>
    add("blade", x, y, l, d, w, a, spin);
  const s = count % 2 ? 1 : -1;
  if (i === 0) {
    add("bell", m.x, m.y, 465, 1.68, 145);
    blast(m.x, m.y, 168, 2.99);
  } else if (i === 1) {
    for (let u of [-0.58, 0, 0.58]) {
      const a = angle + u;
      ray(
        m.x + 320 * Math.cos(a),
        m.y + 320 * Math.sin(a),
        a,
        1.86,
        44,
        false,
        675,
      );
    }
  } else if (i === 2) {
    for (let a of [0, 1, 2, 3])
      blast(
        h.x + 146 * Math.cos(a * Math.PI * 0.5),
        h.y + 142 * Math.sin(a * Math.PI * 0.5),
        111,
        1.68,
      );
    blast(h.x, h.y, 133, 2.73);
  } else if (i === 3) {
    for (let j = -1; j < 2; j++)
      blast(
        h.x + j * 116 * s,
        h.y + Math.cos(j * 3) * 60,
        143,
        1.57 + 0.65 * (j + 1),
      );
  } else if (i === 4) {
    ray(h.x, h.y, angle, 1.48, 70);
    for (let j of [-1, 1])
      ray(
        h.x + j * 183 * Math.sin(angle),
        h.y - j * 183 * Math.cos(angle),
        angle,
        2.64,
        108,
      );
  } else if (i === 5) {
    const x = clamp(h.x - 136 * s, 125, 2180),
      y = clamp(h.y - 46, 265, 1100);
    add("refuge", x, y, 130, 2.02);
    blast(x, y, 175, 3.27);
  } else if (i === 6) {
    for (let j = -2; j <= 2; j++)
      blast(
        h.x + j * 109,
        h.y + 83 * Math.sin(j * 2),
        117,
        1.38 + 0.42 * (j + 2),
      );
  } else if (i === 7) {
    let y = clamp(h.y + 158 * s, 252, 1010);
    add("gap", h.x, y, 94, 1.99);
    add("gap", h.x, y + (y > 660 ? -210 : 210), 96, 3.42);
  } else if (i === 8) {
    for (let a of [-0.33, 0.33]) ray(m.x, m.y, angle + a, 2.1, 51, true);
    ray(h.x, h.y, angle + Math.PI / 2, 3.38, 71);
  } else if (i === 9) {
    for (let j of [-1, 1]) blast(h.x + j * 155, h.y, 187, 1.7);
    ray(h.x, h.y, (s * Math.PI) / 4, 2.9, 62);
  } else if (i === 10) {
    add("bell", h.x, h.y, 480, 1.64, 88);
    blast(h.x, h.y, 244, 2.75);
  } else {
    for (let j of [0, 1]) {
      ray(h.x, h.y, (j + 0.5) * Math.PI * 0.5, 1.7, 54);
      ray(h.x, h.y, j * Math.PI * 0.5, 2.92, 61);
    }
  }
  m.next = (m.hp < m.max * 0.5 ? 4.21 : 5.25) - 0.28 * p.r.huntTier;
  pop(m, huntBeasts[i].move, huntBeasts[i].color, 24);
}
function huntMove(m, dt) {
  const h = W.hero,
    r = p.r;
  if ((m.next -= dt) <= 0) huntPattern(m);
  const ev = m.hazards;
  if (ev.length && W.manual <= 0 && !W.to && r.afk && r.huntTier < 2) {
    // Multiple telegraphs can overlap. Avoid the first impact, then check again.
    const first = Math.min(...ev.map((e) => e.at));
    const bombs = ev.filter((e) => e.at - first < 0.3);
    const safe = (x) => bombs.every((e) => !strikeInside(e, x, 16));
    if (first - W.elapsed < (r.huntTier ? 1 : 1.46) && !safe(h)) {
      let best,
        dist = Infinity;
      for (let d of [98, 159, 222, 294, 381, 482])
        for (let k = 0; k < 16; k++) {
          const a = (k * tau) / 16,
            u = {
              x: clamp(h.x + Math.cos(a) * d, 124, 2172),
              y: clamp(h.y + Math.sin(a) * d, 216, 1135),
            };
          if (!safe(u)) continue;
          const cost = d + distance(u, m) * 0.38;
          if (cost < dist) {
            best = u;
            dist = cost;
          }
        }
      if (best) {
        W.to = best;
        W.target = null;
      }
    }
  }
  m.hazards = ev.filter((e) => {
    if (e.at > W.elapsed) return true;
    if (strikeInside(e, h)) {
      hurt(W.stats.hp * [0.46, 0.65, 0.88][r.huntTier]);
      fxW("halo", h.x, h.y, { r: 119, c: "#ff593b" }, 0.36);
    } else if (!strikeInside(e, h, 12) && r.huntTier > 0)
      W.shield = Math.max(W.shield, 0.6);
    return false;
  });
}
function paintHunt() {
  const m = W.training?.prey;
  if (!m?.alive) return;
  paintActiveDanger(m.hazards, W.elapsed, c, worldSize[0], worldSize[1]);
  if (m.hazards.length) {
    const h = huntBeasts[m.apex - 1],
      e = m.hazards.reduce((a, b) => (a.at <= b.at ? a : b));
    guardCaption(m.x, m.y - 266, 217, 30);
    textW(
      h.move + " · " + (e.at - W.elapsed).toFixed(1) + " 秒",
      m.x,
      m.y - 243,
      21,
      h.color,
    );
  }
}
function paintCloak(context, size, face) {
  const r = p.r,
    i = r.huntWear - 1;
  if (i < 0 || !r.huntShow) return;
  const img = worldArt("hunterCloak" + Math.floor(i / 6));
  if (!img.naturalWidth) return;
  const w = img.naturalWidth / 3,
    h = img.naturalHeight / 2;
  context.save();
  if (face < 0) context.scale(-1, 1);
  context.translate(-size * 0.17, -size * 0.31);
  context.rotate(0.18);
  context.drawImage(
    img,
    (i % 3) * w + 2,
    Math.floor((i % 6) / 3) * h + 1,
    w - 4,
    h - 2,
    -size * 0.41,
    -size * 0.43,
    size * 0.81,
    size * 0.76,
  );
  context.restore();
}
function cloakPulse(g, targets) {
  const r = p.r,
    i = r.huntWear - 1;
  if (i < 0 || !r.huntRare[i]) return;
  const s = g || W,
    a = s.stats,
    h = s.hero,
    b = huntBeasts[i];
  const near = targets
    .filter((u) => u.hp > 0)
    .sort((u, v) => distance(u, h) - distance(v, h));
  const power = 1 + 0.094 * r.huntRare[i] + r.huntStars[i] * 0.021;
  const shield = (d) => {
    if (g) g.soulGuard = Math.max(g.soulGuard || 0, d);
    else W.shield = Math.max(W.shield, d);
  };
  const heal = (u, f) => {
    if (u?.hp > 0)
      u.hp = Math.min(u.max || a.hp, u.hp + Math.ceil((u.max || a.hp) * f));
  };
  const cool = (j, dt) => {
    const cooldown = g ? g.cd : W.cool;
    cooldown[j] = Math.max(0, (cooldown[j] || 0) - dt);
  };
  const stop = (u, time) => {
    if (
      u.hp <= 0 ||
      u.boss ||
      u.demon ||
      u.voyager ||
      u.structure ||
      u.kind === 3 ||
      u.apex ||
      u.challenger ||
      u.inHall
    )
      return;
    if (g) u.stunT = Math.max(u.stunT || 0, time);
    else u.stun = Math.max(u.stun || 0, time);
  };
  function hurtFoe(u, mult) {
    if (!u || u.hp <= 0) return;
    if (g) {
      fx("ring", u, { r: 59, c: b.color }, 0.33);
      hit(u, mult * power * a.atk);
    } else {
      fxW("bolt", u.x, u.y, { c: b.color }, 0.35);
      deal(u, mult * power * a.atk, false);
    }
  }
  if (g) {
    fx("ring", h, { r: 199, c: b.color }, 0.4);
    label(h, b.power, b.color, 19);
  } else {
    fxW("halo", h.x, h.y, { r: 211, c: b.color }, 0.4);
    pop(h, b.power, b.color, 19);
  }
  if (i === 0) {
    let x = near.filter((u) => Math.sign(u.x - h.x) === h.face).slice(0, 6);
    x.forEach((u) => hurtFoe(u, 2));
    heal(h, 0.03 * x.length);
  } else if (i === 1 || i === 7) {
    let group = g
      ? g.units.filter(
          (x) => !x.side && x !== h && x.hp > 0 && distance(h, x) < 530,
        )
      : [W.flag, W.passenger].filter((x) => x?.hp > 0);
    if (i === 7 && h.hp < a.hp / 2) shield(3.5);
    if (g?.cart) group = [g.cart, ...group.filter((x) => x !== g.cart)];
    if (i === 7) group.sort((x, y) => x.hp / x.max - y.hp / y.max);
    heal(h, i === 1 ? 0.18 : 0.24);
    group
      .slice(0, i === 1 ? 5 : 3)
      .forEach((u) => heal(u, i === 1 ? 0.18 : 0.29));
  } else if (i === 2) {
    for (let k = 0; k < 5 && near.length; k++)
      hurtFoe(
        near[k % near.length],
        1.18 + Math.min(k, near.length - 1) * 0.43,
      );
  } else if (i === 3) {
    near.slice(0, 12).forEach((u) => stop(u, 3));
    cool(1, 4);
    cool(2, 4);
  } else if (i === 4) {
    near.sort((x, y) => x.hp - y.hp);
    for (let k = 0; k < 4; k++) {
      const u = near.find((q) => q.hp > 0);
      if (u) hurtFoe(u, u.hp < u.max * 0.5 ? 3 : 1.5);
    }
  } else if (i === 5) {
    shield(4);
    near
      .filter((u) => distance(u, h) <= 212)
      .slice(0, 9)
      .forEach((u) => hurtFoe(u, 1.34));
  } else if (i === 6) {
    const u = near.sort((x, y) => y.hp - x.hp)[0];
    if (u) hurtFoe(u, 4 + 8 * (1 - u.hp / u.max));
    heal(h, 0.12);
  } else if (i === 8) {
    if (!near.length) return;
    const a = Math.atan2(near[0].y - h.y, near[0].x - h.x);
    for (let u of near
      .filter((u) =>
        strikeInside(
          { x: h.x, y: h.y, a: 1170, angle: a, kind: "blade", width: 99 },
          u,
        ),
      )
      .slice(0, 11)) {
      hurtFoe(u, u.boss || u.kind === 3 || u.apex ? 6 : 2);
      stop(u, 3);
    }
  } else if (i === 9) {
    let special = (u) =>
      u.raider || u.structure || u.gunner || u.kind === 4 || u.wagon;
    for (let u of near
      .sort((x, y) => Number(!!special(y)) - Number(!!special(x)))
      .slice(0, 4))
      hurtFoe(u, special(u) ? 5.4 : 2.7);
  } else if (i === 10) {
    cool(3, 6);
    near.slice(0, 8).forEach((u) => hurtFoe(u, 1.48));
  } else {
    for (let u of near.slice(0, 7)) {
      stop(u, 1.8);
      hurtFoe(u, 1.38);
      hurtFoe(u, 1.38);
      cool(0, 1);
    }
  }
}
