"use strict";
// Echoes share the normal hit/death pipeline, including national war scoring.
// Equalised competitions and the expedition trial arenas use their own units.
function echoTick(s, dt) {
  if (s.mirrorFlash && (s.mirrorFlash.t -= dt) <= 0) s.mirrorFlash = null;
  const r = p.r,
    army = s === game;
  if (
    !r.mirrorOpen ||
    !r.mirrorAuto ||
    (!army && (W.hall || W.pvp || W.voyage || W.cup)) ||
    s.hero.hp <= 0
  )
    return;
  s.mirrorWait = (s.mirrorWait ?? 2.35) - dt;
  if (s.mirrorWait > 0) return;
  const h = s.hero,
    a = s.stats,
    j = r.mirrorJob;
  const foes = (
    army
      ? s.units.filter((v) => v.side && v.hp > 0)
      : s.mobs.filter((v) => v.alive && v.hp > 0)
  ).filter((m) => distance(m, h) < (army ? 495 : 570));
  if (!foes.length) {
    s.mirrorWait = 0.48;
    return;
  }
  s.mirrorWait = 16 - r.mirrorOrbs[1] * 0.6;
  r.mirrorMoves++;
  const boost =
    1 + 0.006 * mirrorLevel(1 - r.mirrorSide) + 0.05 * r.mirrorOrbs[0];
  const shade = [
    "#ffd287",
    "#b0ffbc",
    "#ff9861",
    "#e6a9fc",
    "#77e7ff",
    "#ffe8c4",
  ][j];
  let dir = h.face || 1;
  s.mirrorFlash = { t: 1.26, dir, id: j, x: h.x - dir * 70, y: h.y - 18 };
  if (army) {
    fx("ring", h, { r: 185, c: shade }, 0.55);
    label(h, mirrorEcho[j][0], shade, 24);
  } else {
    fxW("halo", h.x, h.y, { r: 185, c: shade }, 0.6);
    pop(h, mirrorEcho[j][0], shade, 22);
  }
  function strike(m, k) {
    if (!m || m.hp <= 0) return;
    if (army) {
      fx("bolt", m, { origin: h }, 0.29);
      hit(m, k * a.atk * boost, true);
    } else {
      fxW("bolt", m.x, m.y, { c: shade }, 0.33);
      deal(m, k * a.atk * boost, false);
    }
  }
  function stun(m, time) {
    if (
      m.boss ||
      m.voyager ||
      m.demon ||
      m.structure ||
      m.kind === 3 ||
      m.hp <= 0
    )
      return;
    if (army) m.stunT = Math.max(m.stunT || 0, time);
    else m.stun = Math.max(m.stun || 0, time);
  }
  const close = () => foes.sort((a, b) => distance(a, h) - distance(b, h));
  if (j === 0) {
    for (let e of close().slice(0, 8)) strike(e, 1.33);
    if (army) s.soulGuard = Math.max(s.soulGuard || 0, 2);
    else s.shield = Math.max(s.shield || 0, 2);
  }
  if (j === 1) {
    let ranked = close().reverse().slice(0, 4);
    let single = ranked.length === 1;
    for (let n = 0; n < 4; n++) {
      let m = ranked[n % ranked.length];
      if (!(m.hp > 0)) m = foes.find((v) => v.hp > 0);
      strike(m, single ? 0.9 : 1.62);
    }
  }
  if (j === 2) {
    let m = close()[0];
    for (let e of foes.filter((v) => distance(v, m) < 237).slice(0, 12))
      strike(e, e === m ? 2.53 : 1.63);
  }
  if (j === 3) {
    let m = foes.sort((v, w) => v.hp - w.hp)[0];
    strike(m, 2.28);
    if (m.hp > 0 && m.hp < 0.4 * m.max) strike(m, 2.58);
  }
  if (j === 4) {
    for (let m of close().slice(0, 6)) {
      strike(m, 1.11);
      stun(m, 1.83);
    }
    h.hp = Math.min(h.max || a.hp, h.hp + (a.hp - h.hp) * 0.34);
  }
  if (j === 5) {
    const cd = army ? s.cd : s.cool;
    cd[3] = Math.max(0, cd[3] - 6);
    h.hp = Math.min(h.max || a.hp, h.hp + 0.22 * a.hp);
    if (army)
      for (let m of s.units
        .filter((v) => !v.side && v !== h && v.hp > 0 && distance(v, h) < 355)
        .slice(0, 22))
        m.hp = Math.min(m.max, m.hp + 0.25 * m.max);
  }
}
function echoHero() {
  const r = p.r;
  return r?.mirrorOpen && r.mirrorSide && r.echoShown;
}
function paintEcho(ctx2, j, face, size) {
  const im = worldArt("mirrorHero0");
  if (!im.naturalWidth) return;
  const u = im.naturalWidth / 3,
    h = im.naturalHeight / 2;
  ctx2.save();
  ctx2.scale(face < 0 ? -1 : 1, 1);
  ctx2.drawImage(
    im,
    (j % 3) * u + 1,
    Math.floor(j / 3) * h + 1,
    u - 2,
    h - 2,
    -size * 0.5,
    -size,
    size,
    size,
  );
  ctx2.restore();
}
function showEcho(s, ctx2) {
  const b = s.mirrorFlash;
  if (!b) return;
  let f = 1 - b.t / 1.26;
  ctx2.save();
  ctx2.globalAlpha = clamp(Math.min(f * 7, b.t * 2), 0, 0.91);
  ctx2.translate(b.x + b.dir * 83 * f, b.y - Math.sin(f * Math.PI) * 37);
  paintEcho(ctx2, b.id, b.dir, 113 + 24 * f);
  ctx2.restore();
}
function mirrorShortcut() {
  const r = p.r;
  if (!r.mirrorOpen) return;
  const text =
    W.mirrorDelay > 0
      ? Math.ceil(W.mirrorDelay) + "秒"
      : "換" + mirrorNames[1 - r.mirrorSide];
  return btn(
    text,
    "mirrorChange()",
    false,
    !mirrorAllowed() || W.mirrorDelay > 0,
  );
}
