"use strict";
// Each simulation owns its own queue. Nothing here is saved. All clocks
// and durations use seconds, including the 24 Hz bridge simulation.
const attackBuffer = 0.28;
let resolvingStrike = null;
const activeContacts = new WeakMap();
function visibleStroke(src, now) {
  const contact = activeContacts.get(src);
  return contact && now >= contact.impactAt && now - contact.impactAt < 0.04
    ? contact
    : blows.get(src);
}
function contactDelay(job, slot, step, range) {
  if (job === 0) return slot < 0 ? [0.11, 0.1, 0.18][step - 1] : 0.161;
  if (job === 3) return slot < 0 ? [0.07, 0.06, 0.07, 0.11][step - 1] : 0.11;
  return clamp(range / 900, 0.08, 0.26);
}
function strikeTime(state) {
  return state === W ? W.time : state.t;
}
function queueStrike(s) {
  const { src, slot = -1, aim = null, foe = null, state = W } = s;
  if (!src) return;
  const at = strikeTime(state),
    job = s.job ?? p.r.job;
  const step = beginStroke(src, at, foe, slot, aim, p.r.bRegalia, true);
  const pose = blows.get(src);
  const contact = s.contact ?? contactDelay(job, slot, step, pose.length);
  const heavy = slot === 2 || (slot < 0 && step === (job === 3 ? 4 : 3));
  const active = s.active ?? 0.055;
  const recover = s.recover ?? Math.max(0.1, pose.life - contact - active);
  const move = {
    state,
    src,
    job,
    slot,
    step,
    pose,
    at,
    contact,
    active,
    recover,
    heavy,
    dir: { x: Math.cos(pose.angle), y: Math.sin(pose.angle) },
    shape: "circle",
    hits: [],
    mult: 1,
    kb: slot === 2 ? 90 : heavy ? 60 : 14,
    stop: heavy ? 0.08 : 0.035,
    done: false,
    ...s,
  };
  Object.assign(pose, { contact, active, life: contact + active + recover });
  (state.strikes ??= []).push(move);
  state.recovery = move;
  return move;
}
function recoveryLeft(state = W) {
  const s = state.recovery;
  // Recovery belongs to the attacker. Projectiles keep their own contact
  // in state.strikes after launch, even when a different pose takes over.
  if (s?.manual && s.slot < 0) {
    if (s.job !== 0 && s.job !== 3) return 0;
    return Math.max(0, s.at + s.contact - strikeTime(state));
  }
  return s?.manual
    ? Math.max(
        0,
        s.at + s.contact + s.active + 0.6 * s.recover - strikeTime(state),
      )
    : 0;
}
function cancelRecovery(state = W) {
  const s = state.recovery;
  if (!s?.done || recoveryLeft(state) > 1e-6) return false;
  if (blows.get(s.src) === s.pose)
    s.pose.life = Math.min(s.pose.life, strikeTime(state) - s.at);
  state.recovery = null;
  return true;
}
// Camp, city and bridge cooldowns are on their own simulation clocks.
function bufferAction(state, remaining, fire) {
  if (remaining <= 0) return false;
  if (remaining <= attackBuffer)
    state.bufferedAction = { ready: strikeTime(state) + remaining, fire };
  return true;
}
function resolveStrikes(dt, state = W) {
  const now = strikeTime(state);
  if (state === W) {
    advanceFalls(dt);
    for (const m of W.mobs) if (m.alive && (m.kx || m.ky)) applyImpulse(m, dt);
  }
  const input = state.bufferedAction;
  if (input && now + 1e-8 >= input.ready) {
    state.bufferedAction = null;
    input.fire();
  }
  if (!state.strikes?.length) return;
  // Swap queues first. A contact may kill a boss, change maps, or start
  // another attack. A callback must not resolve its own newly queued hits.
  const batch = state.strikes;
  state.strikes = [];
  for (const s of batch) {
    if (
      s.done ||
      s.src.dead ||
      s.src.hp <= 0 ||
      state.clear ||
      state.ended ||
      (state === W && (W.hero !== s.src || W.dead))
    )
      continue;
    if (now + 1e-8 < s.at + s.contact) {
      state.strikes.push(s);
      continue;
    }
    s.done = true;
    s.pose.impactAt = now;
    if(!s.wave) activeContacts.set(s.src, s.pose);
    const old = resolvingStrike;
    resolvingStrike = s;
    try {
      s.resolve(s);
    } finally {
      resolvingStrike = old;
    }
    if (state === W && (W.hero !== s.src || menu || W.clear)) break;
  }
}
function applyImpulse(m, dt) {
  const decay = Math.exp(-dt / 0.15);
  // kx/ky are remaining displacement, integrated exactly at any tick rate.
  const x = clamp(m.x + m.kx * (1 - decay), 180, 2115);
  const y = clamp(m.y + m.ky * (1 - decay), 280, 1080);
  if (!W.lab || labSight(W.lab, m, { x, y })) {
    m.x = x;
    m.y = y;
  }
  m.kx *= decay;
  m.ky *= decay;
  if (Math.hypot(m.kx, m.ky) < 0.05) m.kx = m.ky = 0;
}
function strikeImpact(s, m, critical, killed, now) {
  if (!s || s.hits.includes(m)) return;
  s.hits.push(m);
  const boss = !!(m.boss || m.apex || m === s.state.king || m === s.state.boss);
  const angle = Math.atan2(m.y - s.src.y, m.x - s.src.x);
  if (s.state === W && !W.cup) {
    m.impactDir = angle;
    if (boss) m.staggerUntil = now + 0.09;
    else if (!m.structure && !m.wagon && !killed) {
      const power = s.kb * (m.elite ? 0.4 : 1);
      m.kx = (m.kx || 0) + power * Math.cos(angle);
      m.ky = (m.ky || 0) + power * Math.sin(angle);
    }
  }
  requestHitStop(s, killed ? (boss ? 0.16 : 0.09) : critical ? 0.06 : s.stop);
}
// Use real time here. Pausing the simulation clock must not also pause
// input or the one-second rolling budget. Simultaneous targets overlap.
function requestHitStop(s, seconds) {
  const state = s.state;
  if (
    !s.manual ||
    p.r.ecoMode ||
    reduceMotion.matches ||
    state.auto ||
    state.training ||
    aidActive()
  )
    return;
  const now = performance.now();
  const entries = (state.hitStops = (state.hitStops || []).filter(
    (x) => x.end > now - 1000,
  ));
  const used = entries.reduce(
    (n, x) => n + Math.max(0, x.end - Math.max(x.start, now - 1000)),
    0,
  );
  const start = Math.max(now, entries.at(-1)?.end || 0);
  const end = Math.min(now + seconds * 1000, start + Math.max(0, 180 - used));
  if (end > start) entries.push({ start, end });
}
function stopRemaining(state, now = performance.now()) {
  return (
    !p.r.ecoMode &&
    !reduceMotion.matches &&
    !state.auto &&
    !state.training &&
    (state.hitStops?.at(-1)?.end || 0) > now
  );
}
// Stop the action, not the real-time attack clock. Otherwise 35–80 ms
// of feedback per hit lowers sustained damage by about 13% at 60 Hz.
function spendStop(state, dt, now = performance.now()) {
  if (!stopRemaining(state, now)) return false;
  const actor = state.hero || state.h;
  if (actor) {
    if (Number.isFinite(actor.cd)) actor.cd -= dt;
    if (Number.isFinite(actor.fire)) actor.fire -= dt;
  }
  const cooldowns = state.cool || state.cd;
  if (Array.isArray(cooldowns))
    for (let i = 0; i < cooldowns.length; i++)
      cooldowns[i] = Math.max(0, cooldowns[i] - dt);
  if (state.bufferedAction) state.bufferedAction.ready -= dt;
  return true;
}
function rememberFall(m) {
  const boss = m.boss || m.apex,
    life = boss ? 1.4 : 0.42;
  const angle = m.impactDir ?? Math.atan2(m.y - W.hero.y, m.x - W.hero.x);
  const body = { ...m, falling: true, walk: false, hit: 0, swing: 0 };
  const fall = {
    body,
    life,
    age: 0,
    angle,
    travel: boss ? 0 : 40 + Math.min(70, (resolvingStrike?.kb || 14) * 0.8),
    turn:
      (Math.cos(angle) < 0 ? -1 : 1) *
      (boss ? 1.35 : 1.05 + Math.abs(Math.sin(angle)) * 0.5),
  };
  if (W.corpses.length >= 24) {
    const i = W.corpses.findIndex((q) => !q.body.boss);
    W.corpses.splice(Math.max(0, i), 1);
  }
  W.corpses.push(fall);
  if (boss) W.bossFall = fall;
}
function bossFalling() {
  return W.bossFall && W.bossFall.age < W.bossFall.life;
}
function afterFall(fn) {
  if (bossFalling()) {
    const source = W.dropping80 || W.bossFall.body;
    W.fallRewards.push(() => {
      const previous=W.dropping80;
      W.dropping80=source;
      try{ fn() } finally { W.dropping80=previous }
    });
  }
  else fn();
}
function advanceFalls(dt) {
  if (!W.corpses?.length) return;
  for (const q of W.corpses) q.age += dt;
  if (W.bossFall && !W.corpses.includes(W.bossFall)) W.bossFall.age += dt;
  W.corpses = W.corpses.filter((q) => q.age + 1e-8 < q.life);
  if (W.bossFall && W.bossFall.age + 1e-8 >= W.bossFall.life) {
    W.bossFall = null;
    W.dirty = true;
    for (const fn of W.fallRewards.splice(0)) fn();
  }
}
function drawFalls() {
  for (const f of W.corpses) {
    const m = f.body,
      t = f.age / f.life,
      lite = reduceMotion.matches || p.r.ecoMode;
    const phase = lite ? 0 : 1 - Math.pow(1 - t, 3);
    const x = m.x + Math.cos(f.angle) * f.travel * phase,
      y = m.y + Math.sin(f.angle) * f.travel * phase;
    c.save();
    c.globalAlpha *= Math.min(1, (1 - t) / 0.34);
    if (!lite && t > 0.38) {
      c.fillStyle = "#e2b78466";
      for (let i = -3; i <= 3; i++) {
        c.beginPath();
        c.arc(
          x + i * 26 * (t - 0.38),
          y - 10 * Math.sin(i + t),
          4 + t * 7,
          0,
          2 * Math.PI,
        );
        c.fill();
      }
    }
    c.translate(x, y - (lite ? 0 : Math.sin(t * Math.PI) * f.travel * 0.3));
    c.rotate(f.turn * phase);
    c.translate(-m.x, -m.y);
    paintUnit(m);
    c.restore();
  }
}
// A lazily prepared white alpha mask for each sprite cell. Never read
// pixels from a canvas and never use CSS/canvas filters on the hot path.
const whiteSprites = new WeakMap();
function spriteHitImage(ctx, hit, img, x, y, w, h, dx, dy, dw, dh) {
  if (!drawable80(img)) return;
  atlasPixel80(ctx,img,x,y,w,h,dx,dy,dw,dh);
  if (!hit || p.r.ecoMode || reduceMotion.matches) return;
  let sprites = whiteSprites.get(img);
  if (!sprites) whiteSprites.set(img, (sprites = new Map()));
  const key = [x, y, w, h].join("/");
  let mask = sprites.get(key);
  if (!mask) {
    mask = document.createElement("canvas");
    mask.width = Math.min(320, Math.ceil(w));
    mask.height = Math.min(320, Math.ceil(h));
    const g = mask.getContext("2d");
    g.drawImage(img, x, y, w, h, 0, 0, mask.width, mask.height);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "white";
    g.fillRect(0, 0, mask.width, mask.height);
    sprites.set(key, mask);
  }
  ctx.save();
  ctx.globalAlpha *= 0.62;
  ctx.drawImage(mask, dx, dy, dw, dh);
  ctx.restore();
}
