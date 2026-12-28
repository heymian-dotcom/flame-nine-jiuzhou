"use strict";
const canvas = $("field"),
  ctx = canvas.getContext("2d"),
  sheet = new Image(),
  art = new Image(),
  skills = ["烈斬", "雷龍", "焚天", "回春"],
  cool = [3.2, 6, 13, 15],
  keys = new Set(),
  rand = (a, b) => a + Math.random() * (b - a),
  distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function asset(name) {
  return window.offlineArt?.[name] || name + ".webp";
}
sheet.src = asset("army");
art.src = asset("items");
const rects = [
  [0, 0, 566, 470],
  [570, 5, 498, 468],
  [1080, 7, 456, 465],
  [0, 501, 558, 485],
  [516, 516, 514, 465],
  [1058, 509, 478, 472],
];
let last = 0,
  frame = 0,
  noise;
function impact(volume, duration, high) {
  if (quietSession || !p.sound || !audioCtx) return;
  const c = audioCtx;
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    let data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const n = c.createBufferSource(),
    f = c.createBiquadFilter(),
    v = c.createGain(),
    t = c.currentTime;
  n.buffer = noise;
  f.type = "bandpass";
  f.frequency.setValueAtTime(high, t);
  f.frequency.exponentialRampToValueAtTime(120, t + duration);
  v.gain.setValueAtTime(volume, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  n.connect(f).connect(v).connect(c.destination);
  n.start(t);
  n.stop(t + duration);
}
function soldier(side, kind, x, y, hp, atk, v) {
  const u = {
    side,
    kind,
    x,
    y,
    hp,
    max: hp,
    atk,
    v,
    face: side ? -1 : 1,
    cd: rand(0, 0.7),
    phase: rand(0, 7),
    hit: 0,
    swing: 0,
    walk: false,
    range: [88, 35, 226, 91, 0][kind],
  };
  if (game.grand) game.grand.total++;
  game.units.push(u);
  return u;
}
function army(side, count, edge) {
  const g = game,
    f = side ? g.f : g.friend;
  for (let i = 0; i < count; i++) {
    const bow = i >= count * 0.72,
      r = i % 12,
      col = Math.floor(i / 12);
    let x = edge + (side ? 1 : -1) * col * 48 + rand(-12, 12),
      y = 166 + r * 37 + rand(-10, 10);
    if (!mode && g.wave === 2 && side && target() % 3 === 2 && i < 24) {
      x = rand(38, 159);
      y = rand(158, 566);
    }
    if (mode === 1 && side) {
      x = clamp(g.cart.x + rand(100, 360), 200, 1235);
      y = i % 2 ? rand(150, 224) : rand(510, 583);
    }
    let recruit = soldier(
      side,
      bow ? 2 : 1,
      clamp(x, 38, 1240),
      y,
      Math.round((bow ? 124 : 178) * f),
      (bow ? 18 : 22) * f,
      rand(61, 98),
    );
    if (!side) {
      recruit.max = recruit.hp = Math.round(
        recruit.hp * (p.r.origin === 8 ? 1.15 : 1) * (edict(3) ? 1.1 : 1),
      );
      recruit.atk *= edict(2) ? 1.2 : edict(3) ? 1.1 : 1;
    }
    if (mode === 1 && side && i % 4 === 0) {
      recruit.raider = true;
      recruit.x = clamp(g.cart.x - rand(125, 255), 40, 1200);
      recruit.v = 155;
      recruit.atk *= 2.1;
    }
  }
}
function spawnBoss() {
  const g = game;
  let b = (g.boss = soldier(
    1,
    3,
    1070,
    365,
    (mode === 2 ? 6400 : 3550) *
      g.f *
      (1 + Math.min(2.8, (target() - 1) * 0.19)) *
      (mode === 0 && target() % 3 === 0 ? 1.5 : 1),
    112 * g.f,
    84,
  ));
  b.cast = mode === 2 ? 2 : 1;
  shout(mode === 2 ? bosses[(target() - 1) % 5] : "守將出陣！");
}
function shout(msg) {
  game.msg = msg;
  game.msgT = 1.65;
}
function start(siege = false, plan = null) {
  clearHands();
  $("siegeOrders").hidden = true;
  $("hint").textContent = "點地面移動 · 點敵軍鎖定 · 靠近自動揮刀";
  $("hint").style.display = "";
  closePanel();
  cancelAnimationFrame(frame);
  keys.clear();
  $("realm").hidden = true;
  $("home").hidden = true;
  $("war").hidden = false;
  const scene = plan
    ? plan.scene
    : mode === 1
      ? "road"
      : mode === 2
        ? "ice"
        : [
            "field",
            "road",
            "fire",
            "road",
            "field",
            "ice",
            "ice",
            "fire",
            "fire",
          ][(target() - 1) % 9];
  canvas.style.backgroundImage = artURL(scene);
  canvas.style.backgroundSize = plan?.kind === 5 ? "100% 200%" : "100% 100%";
  canvas.style.backgroundPosition =
    plan?.kind === 5
      ? "center " + (plan.lord % 2 ? "bottom" : "top")
      : "center";
  let a = p.r ? worldStats(true) : attrs(),
    n = target() - 1,
    g = (game = {
      enemy:
        plan?.enemy ??
        (siege && p.r.siegeAgainst ? p.r.siegeAgainst - 1 : p.r.enemies),
      stateCargo: edict(0),
      goldPass: tonicOn(2),
      job: p.r?.job || 0,
      morale: 0,
      rage: 0,
      t: 0,
      units: [],
      fx: [],
      cd: [0, 0, 0, 0],
      wave: 1,
      kills: 0,
      paused: false,
      auto: series?.kind === "army" ? true : p.auto,
      speed: p.speed,
      f:
        Math.max(
          1 + 0.32 * n + 0.018 * n * n,
          1 + Math.max(0, p.lv - 7) * 0.1,
        ) *
        mult[p.rank] *
        (mode === 1 ? [1, 1.55, 2.35][p.r?.convoy || 0] : 1),
      friend: Math.max(1 + 0.19 * n, 1 + Math.max(0, p.lv - 7) * 0.079),
      stats: a,
      shake: 0,
      combo: 0,
      best: 0,
      manual: 0,
      flash: 0,
      alive: 0,
    });
  // Keep normal battles approachable even after a long chain. High ranks
  // retain their escalating difficulty.
  if (!p.rank && !siege) {
    const limit =
      mode === 1
        ? g.friend * (1.9 + 1.4 * (p.r?.convoy || 0))
        : mode === 2
          ? 1 + 0.34 * p.lv
          : 1 + 1.18 * p.lv;
    g.f = Math.min(g.f, limit * (series?.kind === "army" ? 1 : 1.1));
  }
  g.hero = soldier(
    0,
    0,
    mode === 1 ? 280 : mode === 0 ? 508 : 383,
    376,
    a.hp,
    a.atk,
    a.speed,
  );
  g.hero.range = a.range || 88;
  if (g.job === 4 && !siege && !plan) army(0, 8, 236);
  if (plan) {
    prepareGrand(g, plan);
    if (g.job === 4) grandArmy(0, 8, 236);
  } else if (siege) prepareSiege(g);
  else if (!mode) {
    army(0, 60, 453);
    army(1, 72, 804);
    if (edict(2) || p.r.allyCountry)
      army(0, (edict(2) ? 12 : 0) + (p.r.allyCountry ? 16 : 0), 178);
    shout(myArmy() + "出擊 · " + foe());
  }
  if (!plan && mode === 1) {
    g.cart = soldier(0, 4, 115, 378, 3650 * g.friend, 0, 55);
    g.wave = 0;
    army(0, 12, 170);
    preparePost(g);
    shout("護送" + ["官銀鏢", "珠寶鏢", "御賜龍鏢"][p.r?.convoy || 0]);
  }
  if (mode === 2) {
    army(0, 8, 290);
    army(1, 14, 915);
    spawnBoss();
  }
  recruitCompany(g);
  $("skills").innerHTML = (p.r ? hotbarNames(g.job) : skills)
    .map(
      (s, i) =>
        '<button class="skill" onclick="cast(' +
        i +
        ')">' +
        icon(i + 12) +
        '<em id="cd' +
        i +
        '"></em><small>' +
        (i + 1) +
        "</small><span>" +
        s +
        "</span></button>",
    )
    .join("");
  g.alive = g.units.filter((u) => u.side).length;
  $("hint").style.opacity = 1;
  orders();
  showSeries();
  tone(115, 35, 0.65, 0.22, "triangle");
  last = performance.now();
  draw();
  frame = requestAnimationFrame(loop);
}
function orders() {
  $("auto").className = game.auto ? "on" : "";
  $("auto").textContent = game.auto ? "自動中" : "手動中";
  $("speed").textContent = "× " + game.speed;
}
function speedUp() {
  game.speed = (game.speed % 3) + 1;
  orders();
}
function toggleAuto() {
  game.auto = !game.auto;
  game.to = game.lock = null;
  game.manual = 0;
  orders();
  toast(game.auto ? "自動追擊及施招" : "手動走位 · 近身自動普攻");
}
function pauseGame() {
  clearHands();
  if (!game || game.ended) return;
  game.paused = true;
  mixScore();
  keys.clear();
  modal(
    "pause",
    "暫停交戰",
    "<center>" +
      (game.grand?.title ??
        (game.siege ? game.siege.title : modes[mode] + " · " + place())) +
      "<p>撤退將放棄今場獎勵</p>點地移動，點敵追擊，數字 1 至 4 施招。<br>空白鍵切換自動戰鬥。</center>",
    (game.grand?.kind === 5
      ? btn("返回戰圖", "resumeMap(true)")
      : btn("撤退回營", "home()")) +
      (swornList().length
        ? btn(
            "求援 Y",
            "oathCall(game,true);closePanel()",
            false,
            !p.r.tokenOath || oathWait() > 0,
          )
        : "") +
      btn("繼續作戰", "closePanel()", true),
    false,
  );
}
function home() {
  clearHands();
  terminateSeries();
  cancelAnimationFrame(frame);
  game = null;
  closePanel();
  $("war").hidden = true;
  $("home").hidden = false;
  render();
}
function nearest(u, list) {
  let near,
    d = Infinity;
  for (const a of list) {
    if (a.hp <= 0) continue;
    let z = (u.x - a.x) ** 2 + (u.y - a.y) ** 2;
    if (z < d) {
      near = a;
      d = z;
    }
  }
  return near;
}
function move(u, x, y, dt) {
  let d = Math.hypot(x - u.x, y - u.y);
  if (d < 2) return;
  let k = Math.min(1, (u.v * dt) / d);
  if (Math.abs(x - u.x) > 2) u.face = Math.sign(x - u.x);
  u.x += (x - u.x) * k;
  u.y += (y - u.y) * k;
  u.walk = true;
}
function fx(type, u, data = {}, life = 0.4) {
  game.fx.push({ type, x: u.x, y: u.y, t: life, life, ...data });
}
function label(u, str, color, size = 24) {
  fx(
    "label",
    u,
    {
      str,
      color,
      size,
      y: u.y - (u.kind === 0 || u.kind === 3 ? 92 : 45),
      x: u.x + rand(-16, 16),
    },
    0.8,
  );
}
function hit(u, power, hero = false) {
  const g = game;
  if (u.hp <= 0) return;
  if (g.rage > 0 && u.side) power *= 1.65;
  if (g.waybill?.defense > 0 && u === g.cart) power *= 0.58;
  let crit =
      hero && Math.random() < (g.stats.crit ?? 0.2 + g.stats.mods[0] / 100),
    damage = Math.max(
      1,
      Math.round(power * rand(0.9, 1.1) * (crit ? 1.85 : 1)),
    );
  if (g.waybill?.heavy && u.side)
    damage = Math.min(
      damage,
      Math.ceil(u.max * (u.gunner ? 0.16 : u.raider ? 0.49 : 0.7)),
    );
  if (g.grand && u.side && u.kind === 3)
    damage = Math.min(damage, Math.ceil(u.max * (u.lieutenant ? 0.23 : 0.1)));
  if (g.grand?.kind === 5) damage = theaterDamage(g, u, damage);
  if (g.siege) {
    damage = siegeDamage(u, damage);
    if (!damage) return;
  } else if (u === g.hero && (g.grand || g.waybill?.heavy)) {
    const d = g.grand || g.waybill;
    damage = Math.ceil(
      (((damage / d.unit) *
        g.hero.max *
        [0.0095, 0.013, 0.018][g.grand ? d.tier : p.rank]) /
        (1 + Math.min(0.72, g.stats.def / (g.hero.max * 0.28)))) *
        (p.r.origin === 4 ? 0.95 : 1) *
        (g.soulGuard > 0 ? 0.28 : 1),
    );
  } else if (u === g.hero)
    damage = Math.ceil(
      ((damage * 60) / (60 + g.stats.def)) *
        (p.r.origin === 4 ? 0.95 : 1) *
        (g.soulGuard > 0 ? 0.28 : 1),
    );
  if (hero && (g.stats.mods[1] || g.job === 5))
    g.hero.hp = Math.min(
      g.hero.max,
      g.hero.hp +
        Math.round(
          (Math.min(damage, u.hp) * (g.stats.mods[1] + (g.job === 5 ? 3 : 0))) /
            100,
        ),
    );
  u.hp -= damage;
  if(u===g.hero && damage>0)u.guardFlash=g.t;
  if (hero && damage>0) registerContact(g.hero,u,g.t,crit,u.hp<=0);
  u.hit = 0.105;
  if (
    hero ||
    (u === g.hero && damage > 34) ||
    (u.kind === 3 && Math.random() < 0.2)
  )
    floatingHit(
      u,
      damage,
      crit,
      u.side ? (crit ? "#ffbb27" : "#fff5ca") : "#ff7253",
      crit ? 28 : 19,
      true,
      !u.side,
    );
  if (u.hp <= 0) {
    fx("fall", u, { unit: u }, 0.42);
    if (u.side) {
      g.kills++;
      if (g.rage <= 0) g.morale = Math.min(100, g.morale + 1.6);
      g.combo = g.t - g.lastKill < 2.3 ? g.combo + 1 : 1;
      g.lastKill = g.t;
      g.best = Math.max(g.best, g.combo);
      if (g.kills === 100 && !mode) {
        g.prize = drop(3);
        fx("prize", u, { slot: g.prize.i }, 2.2);
        tone(950, 1650, 0.45, 0.06);
      }
      if (g.kills % 20 === 0) label(g.hero, "斬敵 " + g.kills, "#ffcd5b", 30);
    }
  }
}
function slash(h, r, c) {
  fx("slash", h, { r, c, face: h.face }, 0.33);
}
function cast(i, auto = false) {
  let g = game;
  if (!g || g.ended || g.paused) return;
  if(!auto && bufferAction(g,g.cd[i],()=>cast(i)))return;
  if(g.cd[i]>0)return;
  let h = g.hero,
    foes = g.units.filter((u) => u.side && u.hp > 0),
    near = nearest(h, foes),
    d = near ? distance(h, near) : Infinity;
  if (i === 3) {
    if (h.hp >= h.max && (!g.cart || g.cart.hp >= g.cart.max)) {
      if (!auto) toast("氣血已滿");
      return;
    }
    beginStroke(h,g.t,null,3);
    for (let u of [h, g.cart].filter(Boolean)) {
      let v = Math.min(
        u.max - u.hp,
        Math.round(u.max * 0.42 * skillScale(i, g.job)),
      );
      u.hp += v;
      fx("ring", u, { r: 116, c: "#69ff99" }, 0.65);
      label(u, "+" + v, "#84ff83");
    }
    if (g.grand?.kind === 5) fieldMedic(g);
    tone(340, 950, 0.4);
  } else {
    if (d > [184, 470, 380][i]) {
      if (!auto) toast("附近未有敵軍");
      return;
    }
    queueStrike({state:g,src:h,foe:near,slot:i,manual:!auto,resolve(){
      let targets=g.units.filter(u=>u.side && u.hp>0 && distance(u,h)<=[184,470,380][i]);
      if(i===1)targets=targets.sort((a,b)=>distance(a,h)-distance(b,h)).slice(0,15);
      for(const u of targets)
        hit(u,h.atk*[2.7,3.5,5.6][i]*skillDamage(i,u,g.job),true);
      if(game===g&&!g.ended)afterSkill(i,g);
    }});
    let targets = foes.filter((u) => distance(u, h) <= [184, 470, 380][i]);
    if (i === 0) {
      slash(h, 189, "#ffb12e");
      fx("ring", h, { r: 188, c: "#ffbd3e" });
      tone(360, 42, 0.26, 0.12, "sawtooth");
    }
    if (i === 1) {
      targets.sort((a, b) => distance(a, h) - distance(b, h));
      targets = targets.slice(0, 15);
      for (let u of targets) fx("bolt", u, { origin: h }, 0.42);
      tone(620, 60, 0.35, 0.07, "sawtooth");
    }
    if (i === 2) {
      fx("ring", h, { r: 385, c: "#ff5429" }, 0.65);
      for (let j = 0; j < 22; j++) {
        let a = (j * 2 * Math.PI) / 22;
        fx("flame", h, { dx: Math.cos(a) * 365, dy: Math.sin(a) * 365 }, 0.67);
      }
      g.flash = 0.25;
      tone(155, 26, 0.65, 0.25, "triangle");
    }
    impact(0.34, 0.5, 3100);
    g.shake = [4, 6, 11][i];
  }
  if(i===3)afterSkill(i,g);
  g.cd[i] = cool[i] * (g.stats.cd ?? 1 - g.stats.mods[2] / 100);
}
function rally() {
  let g = game;
  if (!g || g.ended || g.paused) return;
  if (g.morale < 100) return toast("斬敵可累積士氣，儲滿即可擂鼓");
  g.morale = 0;
  g.rage = 6;
  g.cd.fill(0, 0, 3);
  if (g.siege) siegeSpawn(0, 12, Math.max(80, g.hero.x - 130));
  else if (g.grand) grandArmy(0, 12, Math.max(80, g.hero.x - 130));
  else army(0, 12, Math.max(80, g.hero.x - 130));
  shout("擂鼓 · 全軍狂攻");
  tone(165, 38, 0.7, 0.3, "triangle");
  fx("ring", g.hero, { r: 350, c: "#ffb423" }, 0.65);
}
function control(g, enemies, dt) {
  const h = g.hero, {dx,dy,speed} = readDrive();
  if (g.lock?.hp <= 0) g.lock = null;
  let target =
    g.lock ||
    (g.waybill?.gunner?.hp > 0 && g.auto && g.waybill.gunner.fuse < 3.65
      ? g.waybill.gunner
      : g.grand && g.auto
        ? grandTarget(g, enemies)
        : g.siege && g.auto
          ? siegeTarget(g, enemies)
          : nearest(h, enemies));
  if (dx || dy) {
    g.to = g.lock = null;
    g.manual = 1;
    move(h, h.x + dx * 60, h.y + dy * 60, dt * speed);
  } else if (g.to) {
    move(h, g.to.x, g.to.y, dt);
    if (distance(h, g.to) < 4) g.to = null;
  } else if (target && (striking() || g.lock || (g.auto && g.manual <= 0))) {
    if (distance(h, target) > (target.goal ? 12 : h.range - 12))
      move(h, target.x, target.y, dt);
  } else if (!target && g.cart && g.auto && g.manual <= 0)
    move(h, g.cart.x + 85, g.cart.y, dt);
  if (target && target.hp > 0 && distance(h, target) <= h.range && h.cd <= 0) {
    h.face = target.x > h.x ? 1 : -1;
    queueStrike({state:g,src:h,foe:target,manual:!g.auto||striking(),resolve(){
      const live=g.units.filter(e=>e.side && e.hp>0);
      const focus=target.hp>0&&distance(h,target)<=h.range?target:nearest(h,live);
      if(!focus||distance(h,focus)>h.range)return;
      if(h.range>110){
        const amount=g.job===1?3:8;
        let n=0;
        for(const u of [focus,...live.filter(e=>e!==focus)])
          if(distance(u,focus)<(g.job===2?108:60)&&n++<amount)hit(u,h.atk,true);
      }else for(const u of live)if(distance(h,u)<99)hit(u,h.atk,true);
    }});
    if (h.range > 110) fx("arrow", h, { tx: target.x, ty: target.y }, 0.19);
    else slash(h, 99, "#ffe08e");
    h.swing = 0.2;
    h.cd = striking() ? (g.job===1 ? .24 : .31) : g.job === 1 ? 0.33 : 0.46;
    tone(135, 48, 0.12, 0.062, "triangle");
    impact(0.13, 0.24, 2100);
  }
  if (h.cd<=0) freeSwing(h,g.t,keys);
  if (g.auto && !skillAim) {
    if (h.hp < h.max * 0.59 || (g.cart && g.cart.hp < g.cart.max * 0.6))
      cast(3, true);
    if (target && target.hp > 0) {
      let d = distance(h, target);
      if (d < 150 && !g.cd[0]) cast(0, true);
      else if (d < 300 && !g.cd[2] && g.t > 3) cast(2, true);
      else if (d < 345 && !g.cd[1]) cast(1, true);
    }
  }
}
function inZone(a, q) {
  const dx = Math.abs(a.x - q.x),
    dy = Math.abs(a.y - q.y);
  return [
    distance(a, q) < 140,
    dy < 82,
    dx < 87 || dy < 62,
    distance(a, q) < 210,
    dx < 114,
  ][q.shape];
}
function step(dt) {
  let g = game,
    h = g.hero,
    b = g.boss;
  if (g.ended) return;
  if (h.hp <= 0 || g.cart?.hp <= 0) return finish(false);
  g.t += dt;
  if (g.waybill?.defense > 0) g.waybill.defense -= dt;
  if (p.r) {
    p.r.minutes += dt / (60 * g.speed);
    p.r.dailyMinutes += dt / (60 * g.speed);
    if (p.r.minutes >= 4 * (p.r.stateClock + 1)) stepPolitics();
  }
  g.rage -= dt;
  if (g.rage <= 0) g.morale = Math.min(100, g.morale + dt * 9);
  g.manual -= dt;
  g.msgT -= dt;
  g.shake = Math.max(0, g.shake - dt * 32);
  g.flash = Math.max(0, g.flash - dt);
  g.cd = g.cd.map((t) => Math.max(0, t - dt));
  resolveStrikes(dt,g);
  g.fx = g.fx.filter((e) => (e.t -= dt) > 0);
  let red = [],
    blue = [];
  for (let u of g.units) {
    (u.side ? blue : red).push(u);
    u.walk = false;
    u.cd -= dt;
    u.hit -= dt;
    u.swing -= dt;
  }
  if ((g.grand || series?.kind === "army") && g.auto && g.morale === 100)
    rally();
  control(g, blue, dt);
  g.soulGuard = (g.soulGuard || 0) - dt;
  spiritPulse(dt, g);
  echoTick(g, dt);
  relicPulse(dt, g);
  charmPulse(g, dt);
  regaliaTick(g, dt);
  schoolTick(g, dt);
  formationStep(g, dt);
  beastSpell(g, dt);
  if (b && b.hp > 0 && g.grand?.kind !== 5) {
    if (!b.enraged && b.hp < b.max * 0.55 && target() > 1) {
      b.enraged = true;
      b.atk *= 1.5;
      b.cast = 0.35;
      if (g.siege) siegeSpawn(1, 27, 1010);
      else army(1, mode === 2 ? 8 : 18, 1000);
      shout("敵將狂暴 · 小心重擊");
    }
    if (g.danger) {
      if ((g.danger.t -= dt) <= 0) {
        let q = g.danger;
        fx("ring", q, { r: 140, c: "#d42616" }, 0.45);
        for (let a of red) if (inZone(a, q)) hit(a, b.atk * 5);
        g.shake = 9;
        impact(0.55, 0.65, 1250);
        tone(104, 29, 0.45, 0.16);
        g.danger = null;
      }
    } else if ((b.cast -= dt) <= 0) {
      g.danger = {
        x: h.x,
        y: h.y,
        t: 1.55,
        shape: mode === 2 ? (target() - 1) % 5 : (target() - 1) % 3,
      };
      b.cast = 4;
    }
  }
  for (let u of g.units) {
    if (u.hp <= 0 || u === h || u === g.cart) continue;
    if (u.officer !== undefined) {
      officerTurn(g, u, blue, dt);
      continue;
    }
    if (u.stunT > 0) {
      u.stunT -= dt;
      continue;
    }
    if (g.grand && grandAI(u, dt)) continue;
    if (u.gunner && u.fuse > 0) {
      u.fuse -= dt;
      if (u.fuse <= 0) {
        const cart = g.cart;
        const blast =
          [0.16, 0.235, 0.32][p.rank] + (g.waybill.burden ? 0.12 : 0);
        hit(cart, cart.max * blast);
        label(cart, "炮擊！", "#ff8d51");
        fx("ring", cart, { r: 164, c: "#ff5632" }, 0.64);
        g.shake = 12;
      }
      continue;
    }
    if (g.siege && siegeAI(u, red, blue, dt)) continue;
    let t = u === b ? h : u.raider ? g.cart : nearest(u, u.side ? red : blue);
    if (!t) {
      if (g.cart && !u.side) move(u, g.cart.x + rand(26, 55), u.y, dt);
      continue;
    }
    let d = distance(u, t);
    u.face = t.x > u.x ? 1 : -1;
    if (d > u.range) move(u, t.x, t.y, dt);
    else if (u.cd <= 0) {
      u.cd = u.kind === 2 ? 1.6 : u === b ? 1.08 : rand(0.85, 1.35);
      u.swing = 0.19;
      if (u.kind === 2) fx("arrow", u, { tx: t.x, ty: t.y }, 0.24);
      else fx("spark", t, {}, 0.14);
      hit(t, u.atk);
    }
  }
  // Keep adjacent ranks distinct even when they converge on one target.
  for (let i = 0; i < g.units.length; i++) {
    let u = g.units[i];
    for (let j = 0; j < i; j++) {
      let v = g.units[j],
        dx = u.x - v.x,
        dy = u.y - v.y;
      if (Math.abs(dx) > 30 || Math.abs(dy) > 24) continue;
      let r = u === h || v === h || u === b || v === b ? 30 : 22,
        d = Math.hypot(dx, dy) || 0.1;
      if (d >= r) continue;
      let s = (Math.min(0.44, dt * 11) * (r - d)) / d;
      if (u !== h && u !== g.cart && !u.structure) {
        u.x += dx * s;
        u.y += dy * s;
      }
      if (v !== h && v !== g.cart && !v.structure) {
        v.x -= dx * s;
        v.y -= dy * s;
      }
    }
  }
  if (!g.grand?.practice) oathCheck(g, dt);
  g.units = g.units.filter((u) => u.hp > 0);
  for (let u of g.units) {
    u.x = clamp(u.x, 36, 1244);
    u.y = clamp(u.y, 148, 593);
  }
  g.alive = g.units.filter((u) => u.side).length;
  if (h.hp <= 0 || g.cart?.hp <= 0) return finish(false);
  if (g.grand) return grandStep(dt);
  if (g.siege) return siegeStep(dt);
  if (!mode) {
    if (g.wave === 1 && g.alive < 12) {
      g.wave++;
      army(1, 54, 970);
      army(0, 24, 248);
      shout(target() % 3 === 2 ? "後方奇襲！" : "第二波 · 敵軍增援");
    } else if (g.wave === 2 && g.alive < 10) {
      g.wave++;
      spawnBoss();
      army(1, 18, 1080);
    }
  }
  if (mode === 1 && !g.alive) {
    let c = g.cart;
    c.x += c.v * dt;
    c.walk = true;
    if (g.wave < 3 && c.x > [255, 620, 955][g.wave]) {
      g.wave++;
      const more = passPost(g);
      army(1, 14 + g.wave * 4 + (p.r?.convoy || 0) * 5, 0);
      raidPost(g, more);
      shout(
        (more
          ? "加貨 · " + sealNames[g.waybill.color] + "鏢"
          : postNames[g.wave - 1] + " · 伏兵") +
          "　" +
          g.wave +
          "/3",
      );
    }
    if (c.x >= 1170) return finish(true);
  }
  if (b && b.hp <= 0) return finish(true);
}
function finish(win) {
  let g = game;
  if (g.ended) return;
  if (g.grand) return grandResult(win);
  if (g.siege) return siegeResult(win);
  g.ended = true;
  let stage = place(),
    lv = p.lv,
    n = target(),
    xp = Math.floor(
      (g.kills * 9 + (win ? [800, 460, 680][mode] : 0)) * (1 + 0.08 * n),
    ),
    cash = g.kills * 16 + (win ? [2600, 12500, 3200][mode] * n : 0),
    gold = win ? [35, 25, 55][mode] : 0;
  xp = Math.round(xp * bonus[p.rank]);
  if (win && p.lv >= 180)
    xp = Math.max(
      xp,
      Math.round(
        need() *
          ([1.85, 1.12, 1.68][mode] + Math.min(1.3, g.kills * 0.004)) *
          (1 + 0.25 * p.rank),
      ),
    );
  cash = Math.round(
    cash *
      bonus[p.rank] *
      (mode === 1 && win
        ? [1, 1.8, 3][p.r?.convoy || 0] *
          (1 +
            (g.goldPass ? 0.5 : 0) +
            (g.stateCargo ? 0.5 : 0) +
            (p.r.origin === 3 ? 0.2 : 0))
        : 1),
  );
  if (g.waybill) [xp, cash] = wayPay(g, win, xp, cash);
  gold = Math.round(gold * bonus[p.rank]);
  xp = paceXP(
    win ? Math.max(xp, Math.round(need() * [2.5, 1.5, 1.7][mode])) : xp,
  );
  tallyXP(xp);
  p.kills += g.kills;
  if (p.r) {
    p.r.mastery[g.job] += Math.round(g.kills / 4);
    record("battle", g.kills);
    if (win) {
      record(["war", "cart", "duel"][mode]);
      p.r.souls[mode]++;
    }
  }
  const deal = win && mode === 1 ? sellCargo() : null;
  if (deal) {
    cash += deal.value;
    gold += deal.gold;
  }
  p.cash += cash;
  p.gold += gold;

  let loot = [];
  if (win) {
    p.wins[mode]++;
    p.stage = p.wins[0] + 1;
    loot = [
      drop(
        (!mode && n % 9 === 0) || Math.random() < [0.12, 0.38, 0.75][p.rank]
          ? 4
          : 3,
      ),
      drop(mode === 2 ? 3 : Math.random() < 0.3 ? 3 : 2),
      drop(pick([1, 2, 2, 3])),
    ];
    if (
      p.lv >= 180 &&
      (n % 9 === 0 || Math.random() < [0.06, 0.12, 0.28][p.rank])
    )
      loot[1] = drop(5);
  } else if (g.kills) loot = [drop(2)];
  if (g.prize) {
    g.prize.l = p.lv;
    loot.push(g.prize);
  }
  if (win && mode === 1 && g.cart.hp / g.cart.max >= 0.8) {
    p.cash += 3000;
    cash += 3000;
  }
  let available = [0, 1, 2, 3, 4, 5];
  if (g.prize) available.splice(g.prize.i, 1);
  for (const a of loot) {
    if (a !== g.prize) {
      a.i = pick(available);
      available.splice(available.indexOf(a.i), 1);
    }
    addLoot(a);
  }
  if (p.r.autoEquip) wearBest();
  save();
  render();
  tone(win ? 330 : 160, win ? 850 : 55, 0.6, 0.12);
  if (series?.kind === "army") return seriesComplete(win);
  modal(
    "end",
    win
      ? !mode && n % 9 === 0
        ? "一統九州"
        : "大獲全勝"
      : g.cart?.hp <= 0
        ? "鏢車被毀"
        : "兵敗沙場",
    "<center>" +
      (g.waybill
        ? wayColorName(g.waybill.color) +
          (g.waybill.heavy ? " · 重鏢" : "") +
          "　"
        : "") +
      stage +
      (win && p.r
        ? "　" +
          soulCards[mode][0] +
          "魂玉 +1" +
          (mode === 2
            ? ""
            : "　軍餉 +" +
              (mode === 1
                ? 2 + g.waybill.color + (g.waybill.heavy ? 4 : 0)
                : 4))
        : "") +
      "　·　斬敵 " +
      g.kills +
      "　·　最高 " +
      g.best +
      " 連斬<h3>Lv." +
      lv +
      " → Lv." +
      p.lv +
      "　經驗 +" +
      num(xp) +
      '</h3><div class="note">' +
      icon(7) +
      " +" +
      num(cash) +
      "　" +
      icon(6) +
      " +" +
      gold +
      '</div></center><div class="grid">' +
      loot.map((a) => item(a, "", better(a) ? "↑ 可提升" : "已入袋")).join("") +
      '</div><p id="summary">' +
      (deal
        ? "跑商交貨 · " +
          deal.name +
          " 淨賺 " +
          num(deal.profit) +
          " 銅錢及 " +
          deal.gold +
          " 元寶"
        : win
          ? g.prize
            ? "百人斬 · 額外獲得一件橙裝"
            : mode === 1 && g.cart.hp / g.cart.max >= 0.8
              ? "鏢車完好 · 已加賞 3,000 銅錢"
              : "戰利品已收入行囊"
          : "試下鍛造裝備，或者走出魔將紅圈避開重擊") +
      "</p>",
    btn("回營", "home()") +
      btn("一鍵換裝", "battleEquip()", false, optimal() === p.gear) +
      btn(
        win ? ["下一關", "再運一鏢", "下一層"][mode] : "再戰",
        "start()",
        true,
      ),
    false,
  );
}
function battleEquip() {
  let old = attrs().power;
  wearBest();
  save();
  render();
  $("summary").textContent =
    "換裝成功 · 戰力 " +
    num(attrs().power) +
    "（+" +
    num(attrs().power - old) +
    "）";
  document.querySelectorAll(".actions button")[1].disabled = true;
  document.querySelectorAll(".item span").forEach((e) => (e.textContent = ""));
}
const cartImage = new Image();
cartImage.src = asset("cart");
const tau = Math.PI * 2;
function ellipse(x, y, w, h, fill, line, width = 2) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, tau);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function word(t, x, y, size, c = "#ffe5a2", font = "serif") {
  ctx.textAlign = "center";
  ctx.font = "bold " + size + "px " + font;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#220f06d9";
  ctx.lineJoin = "round";
  ctx.strokeText(t, x, y);
  ctx.fillStyle = c;
  ctx.fillText(t, x, y);
}
function unit(u, dead = false) {
  const g = game,
    hero = u === g.hero,
    boss = u.kind === 3,
    cart = u.kind === 4;
  let w =
      u.officer !== undefined ? 72 : hero ? 103 : boss ? 130 : cart ? 143 : 46,
    drift = u.walk ? Math.sin(g.t * 14 + u.phase) : 0,
    lunge = Math.max(0, u.swing * 5),
    y = u.y - (hero?0:Math.abs(drift)*1.5);
  ctx.save();
  ctx.translate(u.x, y);
  if (!dead) {
    ellipse(0, 0, w * 0.37, w * 0.093, "#200e055e");
    if (hero || g.lock === u || cart)
      ellipse(
        0,
        0,
        w * 0.54,
        w * 0.17,
        hero ? "#ffd56244" : "#ff5e2344",
        hero ? "#ffe570" : "#f73926",
        3,
      );
  }
  ctx.save();
  const rigged=hero&&rigDraw(ctx,u,w,g.t,u.face,u.walk,{flash:u.hit>.03});
  if(hero&&!rigged) fighterPose(ctx,u,g.t,w,u.walk);
  else if(!hero) {
    recoilPose(ctx,u,g.t);
    ctx.translate(u.face * lunge * 11, 0);
    ctx.rotate(u.face * (lunge * 0.16 + drift * 0.05));
  }
  if(hero&&!rigged&&!p.r.bRegalia)armorFX(ctx,w,g.t,u.face,u.swing,u.walk,0);
  if(hero&&!rigged){
    if(p.r.bPlume)paintPlume(ctx,w,g.t);
    if(p.r.bCloak)paintCloak(ctx,w,u.face);
  }
  if(rigged){}
  else if (hero && echoHero()) paintEcho(ctx, g.job, u.face, w);
  else if(hero&&p.r.bRegalia&&paintRegalia(ctx,p.r.mounted?w*1.38:w*1.19,g.t,u.face,u.swing,u.walk)){}
  else if (hero && activeLook())
    drawLook(
      ctx,
      activeLook(),
      u.face,
      isRidingGarb(activeLook()) ? w * 1.21 : w,
    );
  else if (hero && activeSteed()) drawSteedArmy(u, w * 1.23);
  else if (u.officer !== undefined) paintOfficer(u, w);
  else if (u.fieldLord !== undefined) paintFieldLord(u, w);
  else if (u.engine !== undefined) {
    enginePic(u.engine, 0, 0, u.engine === 3 ? 186 : 132);
  } else if (cart) {
    if (cartImage.naturalWidth) ctx.drawImage(cartImage, -w * 0.5, -92, w, 95);
  } else if (hero && g.job) {
    let [key, id] = [
      ["army", 0],
      ["people", 3],
      ["party", 0],
      ["party", 1],
      ["party", 2],
      ["people", 1],
    ][g.job];
    let pic = worldArt(key);
    if (u.face > 0) ctx.scale(-1, 1);
    if (pic.naturalWidth)
      ctx.drawImage(
        pic,
        (id % 3) * 512,
        Math.floor(id / 3) * 512,
        512,
        512,
        -w / 2,
        -w,
        w,
        w,
      );
  } else if (sheet.naturalWidth) {
    let r = rects[u.side ? (boss ? 3 : u.kind + 3) : u.kind],
      height = (w * r[3]) / r[2];
    if ((u.side ? -1 : 1) !== u.face) ctx.scale(-1, 1);
    spriteHitImage(ctx,u.hit>.03,sheet, ...r, -w * 0.5, -height*(1-rigFoot(sheet,...r)), w, height);
  }
  ctx.restore();
  if (!dead && u.officer !== undefined)
    word(officers[u.officer][0], 0, -76, 15, "#9cfae6");
  if (!dead && (hero || boss || cart || u.hp < u.max)) {
    let len = hero || boss || cart ? 84 : 32,
      top =
        u.engine === 3
          ? -168
          : u.engine !== undefined
            ? -122
            : hero
              ? -92
              : boss
                ? -116
                : cart
                  ? -101
                  : u.officer !== undefined
                    ? -70
                    : -45;
    ctx.fillStyle = "#20170e";
    ctx.fillRect(-len / 2 - 1, top - 1, len + 2, len === 84 ? 8 : 5);
    ctx.fillStyle = u.side ? "#4ac6ff" : hero || cart ? "#8ff754" : "#ff4731";
    ctx.fillRect(-len / 2, top, (len * u.hp) / u.max, len === 84 ? 6 : 3);
    if (len === 84)
      word(
        hero
          ? p.name
          : cart
            ? u.forager
              ? "敵糧車"
              : u.truck
                ? "家族戰車"
                : u.engine === 0
                  ? "衝車"
                  : u.engine === 3
                    ? "城門"
                    : u.engine === 4
                      ? "箭樓"
                      : g.grand
                        ? "家族鏢"
                        : g.waybill
                          ? sealNames[g.waybill.color] + "鏢"
                          : "皇鏢"
            : u.fieldLord !== undefined
              ? u.illusion
                ? "幻影"
                : marchBookData[u.fieldLord].boss
              : g.waybill
                ? "火炮手"
                : u.lieutenant
                  ? "護軍都尉"
                  : g.siege
                    ? country(g.enemy) + "主帥"
                    : mode === 2
                      ? bosses[(target() - 1) % 5]
                      : "守關大將",
        0,
        top - 7,
        18,
      );
  }
  ctx.restore();
}
function effect(e) {
  let t = 1 - e.t / e.life;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = Math.min(1, (1 - t) * 2);
  ctx.lineCap = "round";
  switch (e.type) {
    case "fall":
      ctx.translate(0, -16 * Math.sin(t * Math.PI));
      ctx.rotate(-e.unit.face * t * 1.3);
      unit({ ...e.unit, x: 0, y: 0, hit: 0 }, true);
      break;
    case "prize": {
      if (!art.naturalWidth) break;
      ctx.translate(
        clamp(e.x, 115, 1165) - e.x,
        -62 - Math.sin(Math.min(1, t * 3) * Math.PI) * 54,
      );
      const aura = ctx.createLinearGradient(0, 0, 0, -175);
      aura.addColorStop(0, "#fff893");
      aura.addColorStop(0.3, "#ff9421a8");
      aura.addColorStop(1, "#ffbe1c00");
      ctx.fillStyle = aura;
      ctx.fillRect(-26, -175, 52, 175);
      ellipse(0, 0, 44, 10, "#ffb20ab3", "#fff6b2");
      ctx.globalCompositeOperation = "screen";
      const z = art.naturalWidth / 4;
      ctx.drawImage(
        art,
        (e.slot % 4) * z,
        Math.floor(e.slot / 4) * z,
        z,
        z,
        -29,
        -58 + Math.cos(t * 9) * 6,
        58,
        58,
      );
      ctx.globalCompositeOperation = "source-over";
      word("百人斬 · 龍魂" + slots[e.slot], 0, -72, 23, "#ffc251");
      break;
    }
    case "label":
      word(e.str, 0, -62 * t, e.size, e.color);
      break;
    case "ring":
      ctx.shadowBlur = 18;
      ctx.shadowColor = e.c;
      ellipse(
        0,
        -18,
        e.r * (0.25 + 0.75 * t),
        e.r * (0.25 + 0.75 * t) * 0.8,
        e.c + "22",
        e.c,
        8 * (1 - t),
      );
      break;
    case "slash":
      ctx.translate(0, -34);
      ctx.scale(e.face, 0.64);
      ctx.rotate(-1.85 + t * 3.9);
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#ff5a16";
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc(0, 0, e.r * (0.8 + 0.22 * t) - j * 6, -2.5, 0);
        ctx.strokeStyle = j === 0 ? "#fffbd7" : e.c;
        ctx.lineWidth = 6 - j;
        ctx.stroke();
      }
      break;
    case "arrow": {
      let x = e.tx - e.x,
        y = e.ty - e.y;
      ctx.translate(x * t, y * t - 50 - 52 * Math.sin(t * Math.PI));
      ctx.rotate(Math.atan2(y - 160 * Math.cos(t * Math.PI), x));
      ctx.strokeStyle = "#211206";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-19, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = "#fff0c4";
      ctx.fillRect(-20, -1, 6, 2);
      break;
    }
    case "bolt":
      ctx.beginPath();
      ctx.moveTo(0, -24);
      for (let j = 1; j <= 8; j++) ctx.lineTo(rand(-19, 19), -j * 42);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#44bfff";
      ctx.shadowBlur = 14;
      ctx.shadowColor = "#1687ff";
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "white";
      ctx.stroke();
      break;
    case "spark":
      ctx.translate(0, -21);
      ctx.rotate(t);
      ctx.fillStyle = "#ffee8c";
      ctx.fillRect(-10, -1, 20, 2);
      ctx.fillRect(-1, -10, 2, 20);
      break;
    case "flame":
      ctx.rotate(Math.atan2(e.dy, e.dx) + t * 0.45);
      ctx.globalCompositeOperation = "lighter";
      let z = t * 365;
      let grad = ctx.createRadialGradient(z, 0, 2, z, 0, 68);
      grad.addColorStop(0, "#fff6bb");
      grad.addColorStop(0.28, "#ff681a");
      grad.addColorStop(1, "#f3350000");
      ellipse(z, 0, 68, 56, grad);
      break;
  }
  ctx.restore();
}
function draw() {
  const g = game,
    h = g.hero;
  const mid = followField(canvas, h.x, 1280);
  ctx.clearRect(0, 0, 1280, 720);
  ctx.save();
  contactShake(ctx,g.hero,g.t);
  if (!p.r.shakeOff && !reduceMotion.matches)
    ctx.translate(rand(-g.shake, g.shake), rand(-g.shake, g.shake));
  if (g.grand) paintGrand();
  if (g.waybill) paintPost(g);
  if (g.siege) siegePaint();
  if (g.danger) {
    let q = g.danger;
    let r = q.shape === 3 ? 210 : 140,
      k = 1 - q.t / 1.55;
    if (q.shape === 0 || q.shape === 3) {
      ellipse(q.x, q.y, r, r, "#ff201b42", "#d40808", 4);
      ellipse(q.x, q.y, r * k, r * k, "#ff1a1640");
    } else {
      ctx.fillStyle = "rgba(255,35,18," + (0.2 + k * 0.32) + ")";
      ctx.strokeStyle = "#d40808";
      ctx.lineWidth = 3;
      function zone(x, y, w, h) {
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
      }
      if (q.shape === 1) zone(0, q.y - 82, 1280, 164);
      if (q.shape === 2) {
        zone(q.x - 87, 0, 174, 720);
        zone(0, q.y - 62, 1280, 124);
      }
      if (q.shape === 4) zone(q.x - 114, 0, 228, 720);
    }
    word("快閃！", q.x, q.y + 55, 25, "#ffb57a");
  }
  if (g.to) ellipse(g.to.x, g.to.y, 20, 10, null, "#fffa95");
  for (let e of g.fx) if (e.type === "fall") effect(e);
  let top = [];
  for (let u of g.units.slice().sort((a, b) => a.y - b.y)) {
    if ([0, 3, 4].includes(u.kind)) top.push(u);
    else unit(u);
  }
  top.reverse().forEach((u) => unit(u));
  drawStroke(ctx,h,g.t,.85);
  showEcho(g, ctx);
  drawArmyDragon(g, ctx);
  for (let e of g.fx) if (e.type !== "fall" && e.type !== "label") effect(e);
  if (g.flash > 0) {
    ctx.fillStyle = "rgba(255,207,91," + g.flash + ")";
    ctx.fillRect(0, 0, 1280, 720);
  }
  for (const e of g.fx) if(e.type==="label") effect(e);
  ctx.restore();
  if (g.msgT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, g.msgT * 2);
    word(g.msg, mid, 147, upright.matches ? Math.min(38, 340 / g.msg.length) : 44, "#ffdf85", "brush");
    ctx.restore();
  }
  if (g.prize) word("百人斬 · 橙裝入袋", upright.matches ? mid : 157, 105, 22, "#ffc866");
  if (g.combo > 2 && g.t - g.lastKill < 2.3) {
    word(g.combo + " 連斬", upright.matches ? mid : 1110, 212, upright.matches ? 34 : 46, "#ffcd4c", "brush");
  }
  if (g.ended) return;
  const f = g.cart || g.boss || g.siege?.gate;
  let progress =
    mode === 1
      ? "護送 " + Math.min(100, Math.round((g.cart.x - 115) / 10.55)) + "%"
      : mode === 2
        ? "擊敗魔將"
        : g.wave === 3
          ? "斬殺守將"
          : "第 " + g.wave + " / 3 波";
  if (g.grand) progress = grandProgress();
  if (g.waybill) progress = sealNames[g.waybill.color] + "鏢 " + progress;
  if (g.siege) progress = siegeProgress();
  const bar = (u, blue = "") =>
    '<div class="bar ' +
    blue +
    '"><i style="width:' +
    clamp((100 * u.hp) / u.max, 0, 100) +
    '%"></i></div>';
  const hud =
    '<div class="hudbox">' +
    p.name +
    "　Lv." +
    p.lv +
    "<strong>" +
    num(h.hp) +
    " / " +
    num(h.max) +
    "</strong>" +
    bar(h) +
    "</div><center><b>" +
    (g.grand?.title ?? (g.siege ? g.siege.title : place())) +
    "</b><br>" +
    progress +
    "　·　斬敵 " +
    g.kills +
    '</center><div class="hudbox">' +
    (f
      ? (g.siege?.gate
          ? "城門耐久"
          : g.cart
            ? g.siege
              ? "衝車耐久"
              : g.grand?.kind === 5
                ? "衝車耐久"
                : g.grand
                  ? "家族鏢耐久"
                  : "皇鏢耐久"
            : "敵將氣血") +
        "　" +
        num(f.hp) +
        " / " +
        num(f.max) +
        bar(f, "blue")
      : myArmy() +
        " " +
        (g.units.length - g.alive) +
        "　⚔　" +
        states[g.enemy].name +
        "軍 " +
        g.alive +
        bar({ hp: g.alive, max: 72 }, "blue")) +
    "</div>";
  if (hud !== g.hud) {
    $("hud").innerHTML = hud;
    g.hud = hud;
  }
  g.cd.forEach((v, i) => {
    let s = Math.ceil(v) || "";
    if ($("cd" + i).textContent !== String(s)) $("cd" + i).textContent = s;
  });
  let drum = $("rally"),
    s =
      g.rage > 0
        ? "狂攻 " + Math.ceil(g.rage)
        : g.morale >= 100
          ? "擂鼓 R"
          : "士氣 " + Math.floor(g.morale);
  if (drum.textContent !== s) {
    drum.textContent = s;
    drum.className = g.morale >= 100 || g.rage > 0 ? "charged" : "";
    drum.style.setProperty("--fill", g.morale + "%");
  }
  if (g.t > 6) $("hint").style.opacity = 0;
}
function loop(now) {
  let g = game;
  if (!g || g.ended) return;
  let dt = Math.min((now - last) / 1000, 0.12) * g.speed;
  last = now;
  if (!g.paused) {
    if(spendStop(g,dt,now))dt=0;
    while (dt > 0 && !g.ended && !stopRemaining(g,now)) {
      let s = Math.min(dt, 1 / 32);
      step(s);
      dt -= s;
    }
    if (!p.r.ecoMode || !g.paint || now - g.paint >= 32 || g.ended) {
      draw();
      g.paint = now;
    }
  }
  if (!g.ended) frame = requestAnimationFrame(loop);
}
canvas.onpointerdown = (e) => {
  let g = game;
  if (!g || g.paused || g.ended) return;
  let r = canvas.getBoundingClientRect(),
    a = (e.clientX - r.left) / r.width,
    b = (e.clientY - r.top) / r.height;
  let to = {
      x: clamp(a * 1280, 36, 1244),
      y: clamp(b * 720, 148, 593),
    },
    u = nearest(
      { ...to, y: to.y + 25 },
      g.units.filter((u) => u.side),
    );
  g.manual = 2;
  g.lock = null;
  g.to = null;
  if (
    u &&
    distance({ ...to, y: to.y + (u.kind === 3 ? 50 : 20) }, u) <
      (u.kind === 3 ? 72 : 34)
  )
    g.lock = u;
  else g.to = to;
};
window.addEventListener("keydown", (e) => {
  if(bridgeSession)return;
  let k = e.key.toLowerCase();
  if (k === "escape" && !e.repeat) {
    if (menu === "cupHelp" && W.type === "cup") {
      e.stopImmediatePropagation();
      closePanel();
      return;
    }
    if (!$("realm").hidden && !menu) return;
    if (
      ["pass", "failed"].includes(menu) ||
      (menu && menu !== "pause" && $("content").dataset.closable === "no")
    )
      return;
    if (menu) e.stopImmediatePropagation();
    if (menu === "pause") closePanel();
    else if (menu && menu !== "end") closePanel();
    else if (game && !menu) pauseGame();
    return;
  }
  if (!game || game.paused || game.ended) return;
  if (
    (game.siege || game.grand || game.waybill) &&
    !e.repeat &&
    ["q", "e"].includes(k)
  )
    siegeCommand(k === "q" ? 0 : 1);
  if (k === "r" && !e.repeat) rally();
  if (k === "y" && !e.repeat) oathCall(game, true);
  if (k === " ") {
    e.preventDefault();
    if (!e.repeat) toggleAuto();
  }
  if ("1234".includes(k) && !e.repeat) cast(+k - 1);
  keys.add(k);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.onblur = () => keys.clear();
document.onvisibilitychange = () => {
  if (document.hidden && game && !game.ended && !game.paused) pauseGame();
};
