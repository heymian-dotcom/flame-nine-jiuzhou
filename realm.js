"use strict";
const land = $("land"),
  c = land.getContext("2d",{alpha:false}),
  mini = $("mini").getContext("2d"),
  pics = new Map();
function worldArt(key) {
  return retain80(pics,key,40,()=>{
    const im=new Image();
    im.src=asset(["people","emblems","items"].includes(key) && !window.offlineArt ? "thumb-"+key:key);
    return im;
  });
}
function emblem(i) {
  return (
    '<i class="icon emblem" style="background-position:' +
    ((i % 4) * 100) / 3 +
    "% " +
    (Math.floor(i / 4) * 100) / 3 +
    '%"></i>'
  );
}
function textW(s, x, y, size = 18, col = "#fff0bc", font = "serif") {
  caption80(c,s,x,y,size,col,font);
}
function oval(x, y, w, h, fill, stroke, width = 2) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
let tileFlash=false,alignUnitFeet=false;
function tile(key, id, x, y, size, flip = false, flash=tileFlash) {
  let img = worldArt(key);
  if (!img.naturalWidth) return;
  let icons = key === "emblems" || key === "items",
    cols = icons ? 4 : 3,
    w = img.naturalWidth / cols,
    height = img.naturalHeight / (icons ? 4 : 2);
  let box =
    key === "army"
      ? rects[id]
      : [
          Math.floor((id % cols) * w) + 2,
          Math.floor(id / cols) * height + 1,
          w - 4,
          height - 2,
        ];
  if (key === "heavenKing0") {
    box[1] = id < 3 ? 1 : 478;
    box[3] = id < 3 ? 474 : 544;
  }
  c.save();
  c.translate(x, y);
  if (flip) c.scale(-1, 1);
  if (icons) c.globalCompositeOperation = "screen";
  const pad=alignUnitFeet&&!icons?rigFoot(img,...box):0;
  spriteHitImage(c,flash,img,...box,-size/2,-size*(1-pad),size,size);
  c.restore();
}
function meter(x, y, v, w, color) {
  c.fillStyle = "#1e1714";
  c.fillRect(x - w * 0.5 - 1, y - 1, w + 2, 7);
  c.fillStyle = color;
  c.fillRect(x - w * 0.5, y, w * clamp(v, 0, 1), 5);
}
function paintUnit(u) {
  let hero = u === W.hero,
    npc = u.kind === "npc",
    follower = W.companions.includes(u),
    r = p.r;
  let size = u.labUnit
    ? u.boss
      ? 207
      : u.elite
        ? 106
        : 80
    : u.frontier
      ? u.boss
        ? 207
        : u.elite
          ? 119
          : 86
      : u.apex
        ? 188
        : u.herd
          ? u.herd > 6
            ? 148
            : 109
          : u.demon
            ? 238
            : hero
              ? r.bRegalia&&!inAir()&&!echoHero() ? (r.mounted?182:150) : inAir()
                ? 146
                : r.mounted
                  ? 141
                  : 132
              : npc
                ? 95
                : follower
                  ? 74
                  : u.boss
                    ? u.voyager
                      ? 201
                      : 151
                    : u.elite
                      ? 92
                      : 72;
  // Include transparent cell margins at phone resolution.
  const screenScale=W.cam.scale||land.clientWidth / W.cam.vw;
  if(hero)size=Math.max(size,148/screenScale);
  else if(!npc&&!follower&&!u.boss)size=Math.max(size,84/screenScale);
  let name =
      u.demon || u.court
        ? ""
        : hero
          ? (r.crowned[r.origin]?"♛ ":"")+p.name
          : npc
            ? u.label
            : follower
              ? u.id >= 21
                ? ""
                : u.id >= 15
                  ? officers[u.id - 15]?.[0] || ""
                  : u.id >= 9
                    ? pupils[u.id - 9]
                    : ""
              : (u.apex ? "異獸 · " : u.elite && !u.boss ? "精英 · " : "") +
                u.name,
    color = hero
      ? criminalColour()
      : npc
        ? "#b8ffb4"
        : u.boss
          ? "#ffcc61"
          : u.elite
            ? "#f8b9ff"
            : "#ffead2";
  let x = u.x,
    y = u.y,
    bob = u.walk ? Math.sin(W.time * 16) * 4 : Math.sin(W.time * 2 + x) * 1.5;
  if(u.liftUntil>W.time&&!reduceMotion.matches&&!r.ecoMode)
    y-=Math.sin(Math.PI*(u.liftUntil-W.time)/.43)*64;
  if (u.guard) oval(x, y, 135, 115, "#fa40131a", "#ffe3ae66");
  oval(x, y, size * 0.37, size * 0.105, "#27140461");
  if (!u.falling && (hero || W.target === u || u.elite))
    oval(
      x,
      y,
      size * 0.48,
      size * 0.14,
      null,
      hero ? "#ffe785" : u.elite ? "#ffa336" : "#ef5537",
      2.7,
    );
  c.save();
  c.translate(
    x + (hero ? 0 : Math.max(0, u.swing || 0) * 40 * (u.face || 1)),
    y -
      (u.walk&&!hero&&!reduceMotion.matches&&!r.ecoMode?Math.abs(bob)*.5:0) -
      (hero
        ? (W.jump?.lift || 0) + (inAir() ? 14 + Math.sin(W.time * 3) * 5 : 0)
        : 0),
  );
  if (!hero) {
    recoilPose(c,u,W.time);
    if (u.swing > 0) c.rotate(u.face * 0.13);
  }
  tileFlash=u.hit>0 && (u.flashUntil==null || (W.time<u.flashUntil && performance.now()-u.flashFrame<75));
  alignUnitFeet=true;
  const rigged=hero&&rigDraw(c,u,size,W.time,u.face,u.walk,{flash:tileFlash});
  if(hero&&!rigged)fighterPose(c,u,W.time,size,u.walk);
  const wearingGlory=hero&&!inAir()&&!echoHero()&&r.bRegalia;
  if(hero&&!rigged&&!wearingGlory&&!inAir())armorFX(c,size,W.time,u.face,u.swing,u.walk,0);
  if (hero && !rigged) {
    if(r.bPlume)paintPlume(c,size,W.time);
    if (r.bCloak&&!inAir()) paintCloak(c, size, u.face);
  }
  if(rigged){}
  else if (hero && inAir()) tile("flyer0", r.airMount, 0, 0, size, u.face < 0);
  else if (hero && echoHero()) paintEcho(c, r.job, u.face, size);
  else if (wearingGlory && paintRegalia(c,size,W.time,u.face,u.swing,u.walk)){}
  else if (hero && activeLook()) drawLook(c, activeLook(), u.face, size);
  else if (u.labUnit && u.boss && W.lab.spiral && W.lab.aspect != null)
    tile(
      "labKing" + Math.floor(W.lab.aspect / 6),
      W.lab.aspect % 6,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.labUnit)
    tile(
      u.role === "seal"
        ? "labWall" + W.lab.q.c
        : (u.boss ? "labKing" : "labFoe") + W.lab.q.c,
      u.id,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.frontier) outUnit(u, size);
  else if (u.apex)
    tile(
      "wildHunter" + Math.floor((u.apex - 1) / 6),
      (u.apex - 1) % 6,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.inHall) drawHallEnemy(u, size);
  else if (u.challenger) tile("bandits0", u.id, 0, 0, 120, u.face > 0);
  else if (hero && activeSteed())
    tile("steeds0", r.stable + 2, 0, 0, size, u.face < 0);
  else if (u.herd || (follower && u.id >= 21)) beastArt(u);
  else if (u.rift)
    tile(
      (u.boss ? "riftLord" : "riftFoe") + u.rift.c,
      u.id,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.court) tile("heavenKing" + u.far.c, u.id, 0, 0, 205, u.face > 0);
  else if (u.far)
    tile(
      (u.boss ? "regent" : "sentry") + u.far.c,
      u.id,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.demon) tile("demons", u.id, 0, 0, size, u.face > 0);
  else if(hero && rigAtlases.get(r.job)?.loading){ /* Wait for the actual hero sheet before trying the generic fallback. */ }
  else if (hero || u.rival) {
    let j = hero ? r.job : u.id;
    let [key, id] =
      hero && r.mounted
        ? ["party", 3]
        : [
            ["army", 0],
            ["people", 3],
            ["party", 0],
            ["party", 1],
            ["party", 2],
            ["people", 1],
          ][j];
    tile(key, id, 0, 0, size, key === "army" ? u.face === -1 : u.face === 1);
  } else if (u.wagon) {
    if (cartImage.naturalWidth) c.drawImage(cartImage, -88, -105, 176, 112);
  } else if (npc) tile("people", u.idx, 0, 0, size, u.x < 1150);
  else if (follower && u.id >= 15)
    tile("guards0", u.id - 15, 0, 0, size, u.face < 0);
  else if (follower && u.id >= 9)
    tile("cadets", u.id - 9, 0, 0, size, u.face > 0);
  else if (follower)
    tile(
      u.id >= 6 ? "people" : "party",
      u.id >= 6 ? [3, 4, 1][u.id - 6] : u.id,
      0,
      0,
      size,
      u.face > 0,
    );
  else if (u.guard || u.soldier)
    tile("army", u.archer ? 5 : 4, 0, 0, size, u.face > 0);
  else
    tile(
      u.high ? (u.boss ? "monarchs" : "bestiary") : u.boss ? "lords" : "beast",
      u.id,
      0,
      0,
      size,
      u.face > 0,
    );
  if(hero&&!rigged&&!wearingGlory&&!inAir())armorFX(c,size,W.time,u.face,u.swing,u.walk,0,true);
  c.restore();
  tileFlash=alignUnitFeet=false;
  if (u.falling) return;
  if(u.burn)textW("灼燒 "+u.burn,x,y-size-35,17,"#ffae76");
  if(hero&&kitHint())textW(kitHint(),x,y+29,17,jobKits[r.job].color);
  if (W.standard === u) tile("emblems", 3, x + size * 0.46, y - size * 0.4, 56);
  const label =
    y - size - 7 - (hero ? (W.jump?.lift || 0) + (inAir() ? 14 : 0) : 0);
  if (hero || u.boss || u.apex || u === W.enemy) {
    const top = label - (hero && r.banner ? 50 : 26);
    guardCaption(
      x,
      top,
      Math.max(1.06 * size, name?.length * 23 || 0),
      y - top,
    );
  } else if (name && (!r.fieldLabel || u.elite || npc))
    guardCaption(x, label - 19, name.length * 17, 31);
  if (hero && r.banner) {
    const [title, col] = cupFlag[r.banner - 1];
    textW("✦ " + title + " ✦", x, label - 29, 19, col);
  }
  if (
    name &&
    (W.type !== "wild" ||
      !r.fieldLabel ||
      hero ||
      npc ||
      u.boss ||
      u.elite ||
      follower ||
      u.rival ||
      W.enemy === u ||
      (r.fieldLabel === 1 && distance(W.hero, u) < 250))
  )
    textW(name, x, label, hero ? 24 : npc ? 19 : u.boss ? 22 : 16, color);
  let q = npc ? errand() : null;
  if (
    npc &&
    u !== W.passenger &&
    (!q ||
      q.id === u.idx ||
      (q.task === "letter" && !r.credit && q.to === u.idx))
  ) {
    textW(
      q && q.id === u.idx ? (r.credit >= q.goal ? "！" : "…") : q ? "？" : "！",
      x,
      label - 25 + Math.sin(W.time * 3) * 5,
      q ? 35 : 26,
      q && q.id === u.idx && r.credit >= q.goal ? "#95ffcc" : "#ffda52",
    );
  }
  if (
    !npc &&
    !follower &&
    !u.demon &&
    !u.court &&
    (hero || u.boss || u.hp < u.max)
  )
    meter(
      x,
      label + 5,
      u.hp / (hero ? W.stats.hp : u.max),
      hero ? 92 : 70,
      hero ? "#6fed7d" : "#ff5547",
    );
}
const nodeArt = {
  house: 7,
  survey: 5,
  exit: 3,
  herb: 8,
  ore: 9,
  treasure: 5,
  seal: 14,
  spy: 1,
  brick: 13,
  escape: 3,
  fish: 0,
};
function paintNode(a) {
  if (a.timer) return;
  if (a.kind === "npc") return paintUnit(a);
  let portal = a.kind === "portal",
    x = a.x,
    y = a.y;
  if (portal || W.target === a || a.kind === "escape") {
    const col = a.kind === "escape" ? "#97ffb7" : a.idx ? "#ffd859" : "#9bffff";
    oval(x, y, 54, 18, "#37ddfc44", col, 3);
    oval(x, y - 8 - Math.sin(W.time * 3) * 6, 46, 16, null, col, 2);
  }
  const [id,size]=nodeCell80(a),plate=nodePlate80(id,size);
  if(plate){
    const offset=reduceMotion.matches||p.r.ecoMode?0:Math.sin(W.time*2)*3;
    c.drawImage(plate,x-size/2-18,y-size-24+offset,size+36,size+36);
  }
  textW(
    a.label,
    x,
    y - size - 13,
    portal ? 21 : 16,
    portal ? "#ffffa9" : "#fff6c9",
  );
}
function drawFX(e) {
  let v = 1 - e.t / e.life;
  c.save();
  c.translate(e.x, e.y);
  c.globalAlpha = Math.min(1, 2 * (1 - v));
  if (e.type === "dragon") tile("trueDragon0", e.id, 0, -v * 50, 152);
  if (e.type === "labEcho") paintEcho(c, e.job, e.f, 128);
  if (e.type === "soul") {
    c.globalAlpha = 0.82 * Math.sin(v * Math.PI);
    aura80(c,e.c,0,-100,120,150);
    tile("lords", e.id, 0, -45 * v, 185 + v * 64);
  }
  if (e.type === "word") {
    if (fieldTypeset.draw)
      fieldTypeset.moving.push({
        e,
        v,
        rank: (e.portrait ? 2 : 0) + (/^[−0-9]|^暴擊 /.test(e.s) ? 0 : 1),
      });
    else textW(e.s, 0, -v * 66, e.size, e.c);
  }
  if (e.type === "halo") {
    aura80(c,e.c,0,-8,e.r*v*1.2,e.r*v,true);
    oval(0, -8, e.r * v, e.r * v * 0.85, e.c + "22", e.c, 9 * (1 - v));
  }
  if (e.type === "shot") {
    c.translate((e.tx - e.x) * v, (e.ty - e.y) * v);
    aura80(c,e.c,0,0,19,19);
    oval(0, 0, 7, 7, e.c);
  }
  if (e.type === "bolt") {
    c.beginPath();
    c.moveTo(0, -20);
    for (let i = 0; i < 7; i++)
      c.lineTo(Math.sin(W.time * 75 + i * 2) * 12, -i * 45 - 20);
    c.strokeStyle = e.c;
    c.lineWidth = 5;
    aura80(c,e.c,0,-160,20,162);
    c.stroke();
  }
  if (e.type === "slash") {
    c.scale(e.f, 0.63);
    c.rotate(-1.8 + v * 3.5);
    c.beginPath();
    c.arc(0, 0, 82, -2.2, 0);
    c.strokeStyle = "#ffffb0";
    c.lineWidth = 9 * (1 - v);
    aura80(c,"#ff5a0a",0,0,95,95,true);
    c.stroke();
  }
  if (e.type === "loot") {
    let col = colors[e.g];
    let gr = c.createLinearGradient(0, -140, 0, 0);
    gr.addColorStop(0, col + "00");
    gr.addColorStop(1, col);
    c.fillStyle = gr;
    c.fillRect(-18, -140, 36, 140);
    tile(
      e.g >= 22
        ? "labLoot" + (e.g - 22)
        : e.g >= 18
          ? "odysseyGear" + (e.g - 18)
          : e.g >= 14
            ? "riftLoot" + (e.g - 14)
            : e.g >= 12
              ? "relicCity" + (e.g - 12)
              : e.g >= 7
                ? "relic" + (e.g - 7)
                : "items",
      e.slot,
      0,
      -Math.sin(v * Math.PI) * 42,
      48,
    );
  }
  c.restore();
}
function drawWorld() {
  const h = W.hero,
    r = p.r,
    portrait = upright.matches;
  // Fixed-board games have their own canvas aspect. Use its real displayed
  // size, including browser bars, safe areas and any portrait controls.
  const width = Math.max(1, land.clientWidth),
    height = Math.max(1, land.clientHeight),
    ratio = Math.min(window.devicePixelRatio || 1, p.r.ecoMode ? 1 : portrait ? 2 : 1.6);
  if (
    land.width !== Math.round(width * ratio) ||
    land.height !== Math.round(height * ratio)
  ) {
    land.width = Math.round(width * ratio);
    land.height = Math.round(height * ratio);
  }
  if (W.watch) return drawWatch();
  if (W.flight) return drawSky();
  if (W.boat) return paintBoat();
  if (W.type === "cup") return paintCup();
  const arena = W.hall || W.citadel || W.out || W.lab;
  const scale = Math.max(0.93,portrait
    ? Math.max(height / 1296, width / (arena ? 1120 : 855))
    : arena
    ? Math.max(
        width / 2210,
        height / 1240,
        Math.min(width / 1980, height / 1120),
      )
    : Math.max(
        width / 1820,
        height / 1090,
        Math.min(height / 888, width / 1460),
      ));
  let vw = width / scale,
    vh = height / scale;
  const focusX = arena
      ? 1152 + (h.x - 1152) * (W.citadel ? 0.76 : W.lab ? 0.64 : 0.32)
      : W.voyage
        ? 1152 + (h.x - 1152) * 0.44
        : h.x,
    focusY = arena
      ? 659 + (h.y - 659) * (W.citadel ? 0.72 : W.lab ? 0.78 : 0.39)
      : W.voyage
        ? 676 + (h.y - 676) * 0.52
        : h.y;
  // A narrow viewport must track the hero all the way to either map edge.
  const x = clamp((portrait || vw<1400 ? h.x : focusX) - vw / 2, 0, 2304 - vw),
    y = clamp(portrait || vh<780 ? h.y - vh * 0.53 : focusY - vh * 0.54, 0, 1296 - vh);
  W.cam = { x, y, vw, vh,scale };
  beginCaptions(scale);
  c.setTransform(land.width / vw, 0, 0, land.height / vh, 0, 0);
  if(!W.back?.naturalWidth)c.clearRect(0, 0, vw, vh);
  c.translate(-x, -y);
  contactShake(c,h,W.time);
  ground80();
  practiceRing80();
  if (W.jump) drawLeap();
  if (arena && !W.out && !W.lab) palaceScenery();
  if (W.lab) labDraw(W.lab);
  if (W.out) drawOutField(W.out);
  if (W.rift) drawRift();
  if (W.training?.patrol) paintHunt();
  for (let q of W.warnings) {
    c.fillStyle = "#f623265e";
    c.strokeStyle = "#ff301b";
    c.lineWidth = 4;
    if(q.shape===3)c.fillRect(q.x-83,0,166,1296);
    else if (q.shape === 0) oval(q.x, q.y, q.r, q.r, c.fillStyle, c.strokeStyle, 4);
    else {
      c.fillRect(
        0,
        q.y - (q.shape === 1 ? 82 : 62),
        2304,
        q.shape === 1 ? 164 : 124,
      );
      if (q.shape === 2) c.fillRect(q.x - 87, 0, 174, 1296);
    }
    textW("閃避", q.x, q.y + 46, 23, "#ffcf83");
  }
  if (W.type === "survey" && !W.nodes.length) {
    c.save();
    c.translate(h.x, h.y);
    c.rotate(Math.atan2(W.cache.y - h.y, W.cache.x - h.x));
    c.beginPath();
    c.moveTo(145, 0);
    c.lineTo(109, -16);
    c.lineTo(115, 0);
    c.lineTo(109, 16);
    c.closePath();
    c.fillStyle = "#ffdb62";
    c.strokeStyle = "#793e0b";
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    c.restore();
  }
  if (W.to) oval(W.to.x, W.to.y, 24, 11, null, "#fff7ad", 3);
  if (W.hall) hallDraw();
  if (W.citadel) paintStreet();
  drawDuel();
  showVisitors();
  herdCircle();
  drawTrial();
  if (W.deep) paintSea();
  if (W.dangers) drawVoyage();
  drawFront();
  if (W.passenger && W.type === "escort") {
    paintUnit(W.passenger);
    meter(W.flag.x, W.flag.y - 95, W.flag.hp / W.flag.max, 84, "#74f796");
  } else if (W.flag) {
    tile("emblems", 3, W.flag.x, W.flag.y, 80);
    meter(W.flag.x, W.flag.y - 91, W.flag.hp / W.flag.max, 84, "#74f796");
  }
  for (const a of W.nodes) if (a.kind !== "npc" && a.x>x-120 && a.x<x+vw+120 && a.y>y-30 && a.y<y+vh+115) paintNode(a);
  floorWake(c,h,W.time);
  kitPaint(c);
  drawAim(c);
  drawFalls();
  let units = [
    ...W.mobs.filter((m) => m.alive),
    ...W.nodes.filter((a) => a.kind === "npc"),
    ...W.companions,
    h,
  ];
  for (let u of units.sort((a, b) => a.y - b.y))
    if (
      u.x > x - 100 &&
      u.y > y - 40 &&
      u.x < x + vw + 100 &&
      u.y < y + vh + 200
    )
      paintUnit(u);
  if (W.gather) meter(h.x, h.y + 26, W.gather.t / W.gather.max, 126, "#fdd573");
  showEcho(W, c);
  for (let e of W.effects) if(e.type!=="word")drawFX(e);
  drawStroke(c,h,W.time);
  for (let e of W.effects) if(e.type==="word")drawFX(e);
  renderCaptions();
  if (arena) courtParticles();
  if (
    W.map === "village" ||
    W.map === "meadow" ||
    W.map === "ice" ||
    W.map === "fire"
  ) {
    c.fillStyle = {
      village: "#ffc7dbcd",
      meadow: "#fff5acad",
      ice: "#fff9",
      fire: "#ffad55ba",
    }[W.map];
    c.beginPath();
    const calm=r.ecoMode || reduceMotion.matches;
    for(let i=0;i<(calm?8:32);i++){
      const t=i*813+(calm?0:W.time);
      const px=x+((t*22+40*Math.sin(t))%vw),py=y+((t*38)%vh);
      c.moveTo(px+4*Math.cos(t),py+4*Math.sin(t));
      c.ellipse(px,py,4,2,t,0,tau);
    }
    c.fill();
  }
}
function worldPoint(e) {
  let b = land.getBoundingClientRect(),
    x = (e.clientX - b.left) / b.width,
    y = (e.clientY - b.top) / b.height;
  return { x, y };
}
function command(to, map = false) {
  if (W.watch || W.boat || W.flight || W.jump) return;
  if (W.herd) return huntPoint(to);
  if (W.type === "cup") return cupTarget(to);
  if (W.clear || W.dead > 0 || menu) return;
  if (W.lab) return labInput(to, map);
  if (meetVisitor(to)) return;
  W.guide = null;
  W.to = W.target = W.gather = null;
  if (
    W.hall?.warning ||
    (W.out && (W.out.cage || W.out.hazards.length)) ||
    W.training?.prey?.hazards?.length
  ) {
    W.to = { x: clamp(to.x, 180, 2115), y: clamp(to.y, 280, 1080) };
    W.manual = 1;
    return;
  }
  let near = [
    ...W.nodes.filter((a) => !a.timer),
    ...W.mobs.filter((a) => a.alive),
  ]
    .map((a) => ({
      a,
      d: distance(to, {
        x: a.x,
        y:
          a.y -
          (map ? 0 : a.kind === "npc" ? 56 : a.apex ? 90 : a.boss ? 72 : 36),
      }),
    }))
    .sort((a, b) => a.d - b.d)[0];
  if (
    near &&
    near.d <
      (map
        ? 86
        : near.a.apex
          ? 98
          : near.a.boss
            ? 85
            : near.a.kind === "npc"
              ? 65
              : 49)
  ) {
    if (near.a.kind) stopTraining(true);
    W.target = near.a;
    W.manual = 0;
    return;
  }
  W.to = { x: clamp(to.x, 180, 2115), y: clamp(to.y, 280, 1080) };
  W.manual = 1;
}
land.onpointermove = (e) => {
  if (e.buttons && W.flight) skyTouch(e);
  else moveStick(e);
};
land.onpointerdown = (e) => {
  if (W.watch) return watchTouch(e);
  if (W.flight) {
    land.setPointerCapture?.(e.pointerId);
    return skyTouch(e);
  }
  if (!startStick(e)) pointWorld(e);
};
function pointWorld(e) {
  let { x, y } = worldPoint(e),
    m = W.cam;
  if (m) {
    const to = { x: m.x + x * m.vw, y: m.y + y * m.vh };
    command(to);
    if (W.to && !W.jump && breezeReady()) {
      if (
        W.lastLeap &&
        W.time - W.lastLeap.t < 0.32 &&
        distance(to, W.lastLeap) < 75
      ) {
        leapTo(to);
        W.lastLeap = null;
      } else W.lastLeap = { ...to, t: W.time };
    } else W.lastLeap = null;
  }
}
function mapDraw() {
  let m = mini;
  m.clearRect(0, 0, 180, 180);
  if(W.back?.naturalWidth){
    if(radar80?.back!==W.back || radar80?.nodes!==W.nodes){
      const map=surface80(180,180);
      fieldTexture(map,180,180);
      map.fillStyle="#120c0866";
      map.fillRect(0,0,180,180);
      radar80={back:W.back,nodes:W.nodes,canvas:seal80(map)};
    }
    m.drawImage(radar80.canvas,0,0);
  }
  let dot = (a, col, r) => {
    m.beginPath();
    m.arc((a.x / 2304) * 180, (a.y / 1296) * 180, r, 0, tau);
    m.fillStyle = col;
    m.fill();
    m.strokeStyle = "#39200c";
    m.stroke();
  };
  if (W.lab) labRadar(dot);
  for (let a of W.nodes)
    if (!a.timer) dot(a, a.kind === "npc" ? "#8cffab" : "#ffe067", 4);
  for (let a of W.mobs)
    if (a.alive)
      dot(
        a,
        a.boss ? "#ffaf28" : a.elite ? "#fb9aff" : "#ee6350",
        a.boss ? 8 : 2.9,
      );
  for (let q of W.standards || []) dot(q, q.t >= 1 ? "#ffbd3e" : "#47ccee", 6);
  if (W.out) outDot(dot);
  if (W.citadel) streetDots(dot);
  dot(W.hero, "#fff", 6);
}
function worldPanel(which) {
  const r = p.r,
    a = worldStats(),
    s = currentStory(),
    b = bountySet[r.bounty];
  const open = (label, k, main = false) =>
      btn(label, "worldPanel('" + k + "')", main),
    homeBtn = btn("返村", "travel(0)"),
    back = open("更多", "more");
  const stat = (k, n) => Math.min(r.today[k] || 0, n) + " / " + n;
  const box = (title, body, foot = "") => modal(which, title, body, foot);
  const action = (label, k, i = 0, off = false) =>
    btn(label, "improve('" + k + "'," + i + ")", false, off);
  let body = "";
  switch (which) {
    case "travel":
      body =
        courtLink() +
        atlasLink() +
        cityLink() +
        wildLink() +
        outLink() +
        labLink() +
        huntLink() +
        '<div class="atlas">' +
        zones
          .map(
            ([name, lv, key, ids, lord], i) =>
              '<button class="destination ' +
              (i === r.zone ? "current" : "") +
              '" style="--scene:var(--' +
              key +
              ",url(" +
              key +
              ".webp))" +
              (i >= 21
                ? ";background-size:auto, 100% 200%;background-position:center,center " +
                  ((i - 21) % 2 ? "bottom" : "top")
                : "") +
              '" onclick="travel(' +
              i +
              ')" ' +
              (!canReach(i) ? "disabled" : "") +
              "><b>" +
              name +
              "</b><small>Lv." +
              lv +
              " · " +
              (i ? worldBoss(i) : "安全區") +
              "</small></button>",
          )
          .join("") +
        "</div>";
      box(
        "九州輿圖",
        body,
        homeBtn + btn("推薦練功", "seek('kill')", true) + open("首領", "boss"),
      );
      break;
    case "story":
      box(
        "第 " + s.z + " 章 · " + s.title,
        poolLine80()+nightLink() +
          "<h3>" +
          zones[s.z][0] +
          " · Lv." +
          s.lv +
          "</h3><p>" +
          zones[s.z][5] +
          "</p>" +
          Array.from({ length: 4 }, (_, i) => {
            let line = chapters[s.z - 1];
            return row(
              i +
                1 +
                "　" +
                objectives[line[i * 2 + 1]] +
                " × " +
                line[i * 2 + 2],
              i < s.index
                ? "已完成"
                : i === s.index
                  ? "<b>" + r.progress + " / " + s.goal + "</b>"
                  : "未接取",
            );
          }).join("") +
          "<p>完成每步獲得一級經驗、秘笈同裝備。</p>"+storyList80(),
        open("懸賞", "bounty") +
          btn("烽火家書", "paperPanel()") +
          open("軍令", "military") +
          btn(
            r.progress === s.goal ? "領取獎勵" : "追蹤任務",
            "claimStory()",
            true,
          ),
      );
      break;
    case "military":
      panel("quests");
      break;
    case "bounty":
      box(
        "江湖懸賞",
        "<center>第 " +
          (r.bounties + 1) +
          " 環 · 無限接取</center><h3>" +
          objectives[b[0]] +
          "　" +
          r.done +
          " / " +
          b[1] +
          "</h3><p>經驗 35% · 4,200 銅錢 · 18 元寶 · 寶石 ×2<br>每環送一張藏寶圖。帶住地圖到野外尋寶。</p>" +
          row(
            "藏寶圖　" + r.clue,
            btn("立即尋寶", "huntChest()", false, !r.clue),
          ),
        open("主線", "story") +
          btn(
            "換一張",
            "p.r.bounty=(p.r.bounty+1)%8;p.r.done=0;save();worldPanel('bounty')",
          ) +
          btn(r.done === b[1] ? "領取" : "出發", "claimBounty()", true),
      );
      break;
    case "omen":
      openOmen();
      break;
    case "day": {
      today();
      let claimed = r.claimed.filter((n) => n < 16).length;
      body =
        "<center>本地午夜更新 · 已領 " +
        claimed +
        "/16　今日遊玩 " +
        Math.floor(r.dailyMinutes) +
        " 分鐘</center>" +
        row(
          "<b>逐鹿廿一城</b>　" + marchCities[m21Day() - 1][0],
          btn("出戰", "m21Panel()") + btn("掛機", "aidPanel()"),
        ) +
        row(
          checkpointCount()
            ? "有 " + checkpointCount() + " 項上次進度可以繼續"
            : "睇今日推介同最近七日紀錄",
          btn("九州行紀", "journal()", true),
        ) +
        planStrip() +
        restTag() +
        (countGift()
          ? row(
              "已達標 · " + countGift() + " 份成長禮",
              btn("成長禮", "levelHall()", true),
            )
          : "");
      body +=
        '<h3>每日寶箱 · 每箱有赤裝</h3><div class="prizes">' +
        [4, 8, 12, 30, 60, 120, 180]
          .map((n, i) =>
            btn(
              r.claimed.includes(16 + i)
                ? "已領取"
                : n + (i < 3 ? " 項" : " 分鐘"),
              "claimDay(" + (16 + i) + ")",
              true,
              r.claimed.includes(16 + i) ||
                (i < 3 ? claimed : r.dailyMinutes) < n,
            ),
          )
          .join("") +
        "</div>";
      body += row(
        "三隊奪璽 · " + (r.today.cup ? "今日已參戰" : "首場額外 5 戰綢"),
        btn("家族聯賽", "familyPanel()"),
      );
      body += row(
        "書院 · " +
          (r.examPaid === r.day
            ? "已交卷"
            : examHeld()
              ? "繼續第 " + (r.examStep + 1) + " 題"
              : "十五題考文才"),
        btn("科舉文試", "examDesk()"),
      );
      body += "<h3>每日委託 · 每項送經驗、元寶、寶石同赤晶</h3>";
      body += dailyList
        .map(([k, n], i) =>
          row(
            objectives[k] + "　" + stat(k, n),
            btn(
              r.claimed.includes(i)
                ? "已領取"
                : r.today[k] >= n
                  ? "領賞"
                  : "前往",
              "claimDay(" + i + ")",
              r.today[k] >= n,
              r.claimed.includes(i),
            ),
          ),
        )
        .join("");
      box(
        "每日行程",
        body,
        btn("七曜試煉", "openOmen()") +
          btn("山河遠征", "marchPanel()") +
          btn("一鍵領賞", "collectAll()", true),
      );
      break;
    }
    case "boss":
      box(
        "野外首領",
        '<div class="trialAccess">' +
          btn("封魔台 · 六大魔王", "sanctumPanel()", true) +
          btn("天羽閣", "wingsPanel()") +
          "</div>" +
          atlasLink() +
          cityLink() +
          wildLink() +
          outLink() +
          labLink() +
          huntLink() +
          zones
            .slice(1)
            .map(([name, lv, , ids, id], i) => {
              let t = Math.max(
                0,
                Math.ceil((r.bossTime[i + 1] - Date.now()) / 1000),
              );
              return row(
                "<b>" +
                  worldBoss(i + 1) +
                  "</b>　" +
                  name +
                  " · Lv." +
                  lv +
                  (i >= 14
                    ? "<br><small>" +
                      horizonSource(i + 1) +
                      " · " +
                      zones[i + 1][5] +
                      "</small>"
                    : ""),
                btn(
                  t ? t + " 秒" : "追蹤",
                  "seek('boss'," + (i + 1) + ")",
                  !t,
                  !canReach(i + 1),
                ),
              );
            })
            .join("") +
          "<p>首領每 65 秒重生。掉落按獵場同角色等級當中較低嗰個決定，另送赤晶、魂玉同藏寶圖。打高階裝備可以去副本或者通天塔。</p>",
        open("圖鑑", "codex") +
          btn("戰魂殿", "soulPanel()") +
          open("副本", "dungeons"),
      );
      break;
    case "dungeons":
      body =
        palaceLink() +
        '<div class="rank">' +
        ranks
          .map((s, i) =>
            btn(
              s,
              "p.r.hard=" + i + ";save();worldPanel('dungeons')",
              r.hard === i,
            ),
          )
          .join("") +
        "</div><p>每個副本五室，可重刷。每三次必出指定部位赤裝，煉獄每次必出。普通首領按通關次數強化，最多加強 15 次。</p>";
      if (r.run)
        body += row(
          "上次 · " +
            dungeonNames[r.run.id] +
            " 第 " +
            (r.run.room + 1) +
            " 室",
          btn("繼續", "dungeon(0,0,true)", true),
        );
      body += dungeonNames
        .map((name, i) =>
          row(
            "<b>" +
              name +
              "</b>　Lv." +
              dungeonLevel[i] +
              "<br><small>" +
              rites[i] +
              " · " +
              slots[i] +
              " · 已通關 " +
              r.depth[i] +
              " 次</small>",
            btn("挑戰", "dungeon(" + i + ")", false, p.lv < dungeonLevel[i]),
          ),
        )
        .join("");
      body += row("封魔台 · 三段首領戰", btn("挑戰", "sanctumPanel()"));
      box(
        "秘境副本",
        body,
        btn("連刷副本", "seriesPanel('dungeon',0)") +
          btn("山河遠征", "marchPanel()", true) +
          btn("通天塔 " + (r.tower + 1) + " 層", "enterEvent('tower')"),
      );
      break;
    case "character":
      box(
        p.name + " · " + jobs[r.job][0],
        "<center>Lv." +
          p.lv +
          "　戰力 " +
          num(a.power) +
          "　轉生 " +
          r.rebirth +
          " 次<br>經驗 " +
          num(p.xp) +
          " / " +
          num(need()) +
          "</center>" +
          row("攻擊 " + num(a.atk), "氣血 " + num(a.hp)) +
          row(
            country() +
              "　·　" +
              (freshSoldier() ? "揀選出身" : "換頭像、名號同職業"),
            btn(freshSoldier() ? "入伍" : "主將名帖", "musterHero()"),
          ) +
          row(
            "成長禮　·　可領 " + countGift() + " 份",
            btn("成長禮", "levelHall()", countGift() > 0),
          ) +
          row(
            "暴擊 " + Math.round(a.crit * 100) + "%",
            "吸血 " + a.mods[1] + "%",
          ) +
          row("防禦 " + num(a.def), "移速 " + num(a.speed)) +
          row(
            r.wing
              ? demonBook[r.wing - 1][2] + "翼 · " + r.plume[r.wing - 1] + " 階"
              : "封魔台收集翎羽",
            btn("天羽閣", "wingsPanel()"),
          ) +
          row(
            r.mirrorOpen
              ? mirrorNames[r.mirrorSide] +
                  "出戰 · " +
                  mirrorNames[1 - r.mirrorSide] +
                  "合擊"
              : mirrorReady()
                ? "元神可喚醒"
                : "Lv.75 可喚醒另一個自己",
            btn("元神雙修", "mirrorPanel()", mirrorReady() && !r.mirrorOpen),
          ) +
          row(
            "配點　" + talentStyles[r.talentMode][0],
            btn("一鍵配點", "spreadPanel()", points() > 0),
          ) +
          "<h3>天賦 · 可用 " +
          points() +
          " 點</h3><p>手動投入會停止自動分配。攻擊同氣血可以繼續投入，超過八十點後每點加成為原來一成。</p>" +
          ["攻擊 +1.8%", "氣血 +2.5%", "暴擊 +0.8%", "冷卻 −0.6%"]
            .map((name, i) =>
              row(
                (i < 2 && r.talent[i] >= 80
                  ? ["攻擊 +0.18%", "氣血 +0.25%"][i]
                  : name) +
                  " / 點　" +
                  r.talent[i] +
                  (i < 2 ? "" : "/80"),
                action(
                  "投入 " + talentStep(i) + " 點",
                  "talent",
                  i,
                  talentStep(i) === 0,
                ),
              ),
            )
            .join("") +
          row(
            "Lv.180 轉生 · 攻血永久 +15%<br><small>重置等級，天賦重新分配，額外 25 點</small>",
            action("轉生", "rebirth", 0, p.lv < 180),
          ),
        btn("改名", "panel('hero')") +
          action("洗點", "reset") +
          open("轉職", "jobs", true),
      );
      break;
    case "jobs":
      box(
        "職業修煉",
        row(
          "另一個自己 · 獨立職業、裝備同天賦",
          btn("元神雙修", "mirrorPanel()"),
        ) +
          row(
            "主修 " +
              (mainSchool()?.branch || "未選") +
              "　副修 " +
              (schools[r.auxiliary[r.job] - 1]?.branch || "未選"),
            btn("武學流派", "schoolPanel()", true),
          ) +
          "<p>可自由轉職，熟練度獨立保留。每次擊殺 +1，三本秘笈 +180。</p>" +
          jobs
            .map(([name, desc], i) =>
              row(
                "<b>" +
                  name +
                  " · " +
                  r.mastery[i] +
                  "</b><br><small>" +
                  desc +
                  "</small>",
                action(i === r.job ? "使用中" : "轉職", "job", i, i === r.job),
              ),
            )
            .join("") +
          row(
            "秘笈 " +
              r.book +
              "　" +
              jobs[r.job][0] +
              " 修煉增傷 " +
              Math.min(60, r.mastery[r.job] * 0.012).toFixed(1) +
              "%",
            action("研讀", "teach", 0, r.mastery[r.job] >= 5000),
          ),
        open("天賦", "character") +
          btn("技能研習", "skillPanel()", true) +
          back,
      );
      break;
    case "team":
      box(
        "坐騎與夥伴",
        gearLine7()+row("御劍坐騎、輕功同空戰", btn("御劍台", "swordHall()")) +
          row(
            "江湖恩怨 · " + duelRules[r.pkRule][0] + "模式",
            btn("江湖", "duelPanel()"),
          ) +
          row(
            "捕捉異獸、良駒 · 打造馬具",
            btn("馴獸場", "pasturePanel()", true),
          ) +
          row(
            "小隊 " +
              companySize() +
              "/4　·　" +
              (companySize() >= 2 ? formations[r.cohort][0] : "可組隊結陣"),
            btn("組隊好友", "companyPanel()", true),
          ) +
          row(
            "戰馬 Lv." + r.horse + "　" + num(5000 * (r.horse + 1)) + " 銅錢",
            action(r.horse ? "養馬" : "買馬", "horse", 0, r.horse >= 10),
          ) +
          row(
            "騎乘加快移速 · 快捷鍵 T",
            action(
              r.mounted ? "落馬" : "騎乘",
              "mount",
              0,
              !r.horse && !r.skinMount && !r.bRegalia,
            ),
          ) +
          "<h3>戰寵 Lv." +
          r.petLevel +
          '</h3><div class="rank">' +
          ["收起", "赤狐", "玉龍"]
            .map((v, i) => action(v, "pet", i, r.pet === i))
            .join("") +
          "</div>" +
          row(
            "餵養 · 魚 " + r.fish + "/1　靈草 " + r.herb + "/2",
            action("餵養", "feed"),
          ) +
          "<h3>家族同行 · 等級 " +
          r.guild +
          '</h3><div class="rank">' +
          ["獨行", "紅袖", "岳騰", "青蘿"]
            .map((v, i) => action(v, "ally", i, i === r.ally || i > r.guild))
            .join("") +
          "</div><p>紅袖連射四敵，岳騰提供護盾，青蘿定時回血。完成對應村民委託可以加強同行招式。</p>",
        open("家族", "guild") +
          btn("桃溪別院", "estatePanel()") +
          open("採集", "work") +
          back,
      );
      break;
    case "guild":
      box(
        "炎武堂 · 家族 Lv." + r.guild,
        "<p>每級提升攻擊及氣血 2%，首三級依次招募紅袖、岳騰、青蘿。<br>採集、釣魚、刺探及家族討伐可累積貢獻。</p>" +
          row(
            "家族貢獻 " + r.contribution + "　銅錢 " + num(p.cash),
            action(r.guild ? "建設" : "創立", "guild", 0, r.guild >= 30),
          ) +
          "<p>下級需要 " +
          r.guild * 5 +
          " 貢獻及 " +
          num(2500 * (r.guild + 1)) +
          " 銅錢</p>" +
          row(
            "與三位族人合力討伐首領",
            btn("挑戰", "enterEvent('guild')", true),
          ) +
          kinPayroll() +
          row("家族首領 · " + kinSummary(), btn("召集", "kinPanel()", true)) +
          row("帶家族入幫 · 奪城同收稅", btn("幫會", "clanPanel()")) +
          row(
            "出動戰車護送家族鏢隊",
            btn("戰車", "workshopPanel()") +
              btn("護鏢", "launchGrand(4)", true, !r.guild),
          ) +
          row("六隊爭標，贏戰綢、木料同軍餉", btn("龍舟競渡", "boatPanel()")) +
          row("三隊奪璽 · 每週戰綢同戰旗", btn("家族聯賽", "familyPanel()")),
        open("夥伴", "team") +
          btn("桃溪別院", "estatePanel()") +
          open("敵境", "border") +
          back,
      );
      break;
    case "front":
      frontierPanel();
      break;
    case "border":
      box(
        "敵境行動",
        row(
          "行動目標　" + foe() + "　·　金磚 " + r.temple[r.enemies],
          btn("十國天下", "nationPanel()"),
        ) +
          "<p>點目標自動接近並互動，避開巡邏圈，收集後返回左方接應點。</p>" +
          row(
            "刺探軍情<br><small>取得右上密函及右下兵符。</small>",
            btn("潛入", "enterEvent('spy')", true),
          ) +
          row(
            "太廟搬磚<br><small>取走金磚，負重會減速並引來追兵。</small>",
            btn("奪磚", "enterEvent('brick')", true),
          ) +
          cityLink() +
          row("截擊敵鏢", btn("追擊", "beginFront('raid')")) +
          row(
            "逐鹿洲 · 三國搶台、奪寶、三人論劍",
            btn("上島", "shoalPanel()"),
          ) +
          row("烽火奪旗", btn("出戰", "beginFront('fort')")) +
          row("九州爭霸 · 攻城領軍餉", btn("戰況圖", "frontierPanel()", true)) +
          row("練兵、運鏢、魔將討伐", btn("練兵場", "camp()")),
        open("家族", "guild") + back,
      );
      break;
    case "work":
      box(
        "工坊 · 採集製作",
        (p.lv >= 220
          ? row(
              "六界首領 · 聖曜裝、升階同重煉",
              btn("六界神鑄", "sigilPanel()", true),
            )
          : "") +
          (p.lv >= 180
            ? "<h3>天命熔爐 · 星塵 " +
              r.stardust +
              '/18</h3><p>凌霄仙境同焚星煉獄嘅精英同首領掉落星塵。每件天命裝消耗 18 粒。</p><div class="many">' +
              slots
                .map((v, i) => action(v, "celestial", i, r.stardust < 18))
                .join("") +
              "</div>"
            : "") +
          row(
            "靈草 " + r.herb + "　晶礦 " + r.ore + "　魚 " + r.fish,
            "藥水 " + r.pots,
          ) +
          '<div class="rank">' +
          ["herb", "ore", "fish"]
            .map((k) => btn(objectives[k], "seek('" + k + "')"))
            .join("") +
          "</div>" +
          row("3 塊晶礦 → 2 顆寶石", action("合成", "craft")) +
          row("2 株靈草 → 5 瓶金瘡藥", action("煉製", "brew")) +
          "<h3>鑲嵌 · 寶石 " +
          r.gem +
          "　赤晶 " +
          r.shards +
          "</h3><p>每級鑲嵌全身攻血 +1.2% · 八塊赤晶打造指定赤裝</p>" +
          slots
            .map((v, i) =>
              row(
                v + "　+" + r.jewels[i],
                "<div>" +
                  action("鑲嵌 " + (r.jewels[i] + 1), "jewel", i) +
                  " " +
                  action("鑄造", "red", i) +
                  "</div>",
              ),
            )
            .join(""),
        btn("鍛造", "panel('forge')") + open("商店", "shop") + back,
      );
      break;
    case "shop":
      box(
        "桃溪商號",
        exchangeLink() +
          "<p>銅錢 " +
          num(p.cash) +
          "　元寶 " +
          num(p.gold) +
          "</p>" +
          ["金瘡藥 ×10", "秘笈 ×3", "晶礦 ×6", "寶石 ×5", "藏寶圖 ×1"]
            .map((t, i) =>
              row(
                t,
                btn(
                  [2500, 8000, 6000, 12000, 15000][i] + " 銅錢",
                  "buy(" + i + ")",
                ),
              ),
            )
            .join("") +
          "<p>金瘡藥喺自動練功時氣血低於 23% 自動使用。</p>",
        open("工坊", "work") +
          btn("商城", "mall()") +
          btn("市集跑商", "market()", true),
      );
      break;
    case "codex":
      box(
        "山海圖鑑",
        atlasLink() +
          '<center>野外及秘境累計擊殺</center><div class="collection">' +
          [...beastNames, ...lordNames, ...highBeasts, ...highLords]
            .map(
              (name, i) =>
                '<div style="opacity:' +
                (r.codex[i] ? 1 : 0.55) +
                '"><i style="background-image:' +
                [
                  "var(--beast,url(beast.webp))",
                  "var(--lords,url(lords.webp))",
                  "var(--bestiary,url(bestiary.webp))",
                  "var(--monarchs,url(monarchs.webp))",
                ][Math.floor(i / 6)] +
                ";background-position:" +
                (i % 3) * 50 +
                "% " +
                (i % 6 > 2 ? 100 : 0) +
                '%"></i>' +
                name +
                " × " +
                num(r.codex[i]) +
                "</div>",
            )
            .join("") +
          "</div>",
        open("首領", "boss") + back,
      );
      break;
    case "training":
      trainingPanel();
      break;
    case "villagers":
      villagersPanel();
      break;
    case "more":
      activityIndex();
      break;
    case "manual":
      box(
        "江湖指南",
        manualLinks() +
          "<h3>由桃溪村出發</h3>點左側主線即可自動出發打怪。村內撳右下角掛機，可以一路自動換區同換裝。點地面或 WASD 移動，點村民、怪物或資源走近互動。點右上小地圖傳送。村民各有三段委託，點村民交談，完成後點支線追蹤返去交差。<h3>烽火家書</h3>點左上「任務 → 烽火家書」睇村民來信，每封信兩條路，逐項出發交差。第一條路永久增加氣血，第二條路永久增加攻擊。<h3>戰鬥</h3>空白鍵切換自動練功。1 至 4 施招，紅圈要走避，B 開裝備，M 地圖，T 騎馬，J 任務。點頭像分配天賦，職業可隨時轉換。<h3>賺裝備</h3>野怪會重生，首領按地區等級掉落裝備。18 級後由「首領 → 封魔台」參加三段首領戰，用 Q 破甲、E 結盾、R 救援，收集翎羽。六個副本各有專屬部位，通過每間房後可以暫離。採藥採礦可以造藥和鑲嵌寶石。<h3>別院</h3>「夥伴 → 桃溪別院」收徒、修繕、派人搵材料。約同伴解心願，默契滿三可以結義或者成親。<h3>家族聯賽</h3>「每日 → 家族聯賽」同兩隊電腦家族鬥搶玉璽。每週結算排位，戰綢可以換戰旗同稱號。<h3>每日行程</h3>每日委託按裝置本地午夜重置。由「每日」或「副本」入山河遠征，可分段打完三十六關。每波存檔，收集魂玉去「更多 → 戰魂殿」叫戰魂出戰。主線、懸賞、野外、副本同國戰都冇體力上限。視窗移到背景時遊戲暫停。進度自動保存在本機，轉裝置先去設定匯出。",
        back + btn("明白", "closePanel()", true),
      );
      break;
  }
}
function buy(i) {
  let price = [2500, 8000, 6000, 12000, 15000][i];
  if (p.cash < price) return toast("銅錢不足");
  p.cash -= price;
  p.r[["pots", "book", "ore", "gem", "clue"][i]] += [10, 3, 6, 5, 1][i];
  save();
  worldPanel("shop");
  toast("已購入");
}
function realmToolbar(list) {
  return list
    .map(
      ([t, i, fn]) =>
        '<button onclick="' +
        (fn.includes("(") ? fn : "worldPanel('" + fn + "')") +
        '">' +
        (i >= 0 ? emblem(i) : icon(-i)) +
        "<span>" +
        t +
        "</span></button>",
    )
    .join("");
}
$("events").innerHTML = realmToolbar([
  ["每日", 5, "day"],
  ["副本", 2, "dungeons"],
  ["首領", 4, "boss"],
  ["敵境", 6, "border"],
  ["國戰", 3, "standardHub()"],
  ["爭霸", 7, "front"],
]);
$("dock").innerHTML = realmToolbar([
  ["裝備", -8, "panel('bag')"],
  ["鍛造", -9, "panel('forge')"],
  ["轉職", 11, "jobs"],
  ["夥伴", 12, "team"],
  ["工坊", 9, "work"],
  ["更多", 13, "more"],
]);
function autoHunt() {
  if (aidActive()) return upright.matches ? aidFinish() : aidPanel();
  if (W.training) return trainingPanel();
  if (W.type === "town") {
    trainingPanel();
    return;
  }
  p.r.afk = !p.r.afk;
  if (W.lab) {
    W.lab.selected = W.lab.mark = null;
    p.r.labAuto = p.r.afk;
  }
  W.target = W.gather = W.guide = W.to = null;
  W.manual = 0;
  saveWorld();
  updateWorldUI(true);
}
// Keep the original button, focus and pointer capture across HUD ticks.
// Only replace a subtree if the encounter changes its structure.
function patchCounter(node, next) {
  if (node.nodeType === 3) {
    if (node.nodeValue !== next.nodeValue) node.nodeValue = next.nodeValue;
    return;
  }
  if (node.nodeType === 1 && next.nodeType === 1) {
    const pressed = node.classList.contains("pressed9");
    for (const {name} of [...node.attributes])
      if (!next.hasAttribute(name) && !(pressed && name === "class"))
        node.removeAttribute(name);
    for (const {name,value} of next.attributes)
      if (node.getAttribute(name) !== value) node.setAttribute(name,value);
    if (pressed) node.classList.add("pressed9");
  }
  for (let i = 0; i < next.childNodes.length; i++) {
    const child = node.childNodes[i], fresh = next.childNodes[i];
    if (!child) node.append(fresh.cloneNode(true));
    else if (child.nodeName !== fresh.nodeName) child.replaceWith(fresh.cloneNode(true));
    else patchCounter(child,fresh);
  }
  while (node.childNodes.length > next.childNodes.length) node.lastChild.remove();
}
function setWorld(id, s) {
  if ($(id)._html !== s) {
    if (id === "counter") {
      const next = document.createElement("template");
      next.innerHTML = s;
      patchCounter($(id), next.content);
    } else $(id).innerHTML = s;
    $(id)._html = s;
  }
}
function eventTip() {
  if (W.lab) return labStatus();
  if (W.out) return outStatus();
  if (W.hall) return hallStatus();
  if (W.citadel) return streetInstruction();
  if (W.pvp) return duelMode();
  if (W.voyage) return voyageTip();
  if (W.type === "sanctum")
    return (
      "第 " +
      (W.trial.phase + 1) +
      " 段　" +
      Math.max(0, Math.ceil(240 - W.elapsed)) +
      " 秒"
    );
  if (W.type === "march")
    return (
      waves[W.round - 1][0] +
      " " +
      W.round +
      "/6 · " +
      (W.flag
        ? "烽臺 " + Math.max(0, Math.ceil((100 * W.flag.hp) / W.flag.max)) + "%"
        : "餘 " + W.mobs.filter((m) => m.alive).length + " 敵")
    );
  if (W.type === "escort")
    return "護送到渡口 " + Math.floor((W.passenger.x - 275) / 16.75) + "%";
  if (W.type === "survey") return W.nodes.length ? "點擊附近失物" : W.compass;
  if (W.type === "assassin") return "斬殺右上方軍師";
  if (W.type === "omen")
    return "第 " + W.round + " / 4 波　" + omens[W.sign][0];
  if (W.type === "fort")
    return (
      "積分 " +
      Math.floor(W.score) +
      "/90 · " +
      Math.ceil(165 - W.elapsed) +
      " 秒"
    );
  if (W.type === "raid")
    return (
      "糧車 " +
      Math.ceil((W.wagon.hp / W.wagon.max) * 100) +
      "%　" +
      Math.ceil((2025 - W.wagon.x) / 39) +
      " 秒"
    );
  if (W.type === "dungeon")
    return (
      roomNames[W.room] +
      (W.flag
        ? " · " +
          Math.ceil((W.flag.hp / W.flag.max) * 100) +
          "%　" +
          W.spawned +
          "/4 波"
        : W.room === 2
          ? "　" + W.tally + "/3"
          : "　餘 " + W.mobs.filter((a) => a.alive).length)
    );
  if (W.type === "spy" || W.type === "brick")
    return W.carry >= (W.type === "spy" ? 2 : 1)
      ? "返回左方接應點"
      : W.type === "spy"
        ? "收集密函、兵符　" + W.carry + "/2"
        : "取走右方金磚";
  return "擊敗所有敵人";
}
function trackEvent() {
  if (W.lab) return labHelp();
  if (W.out) return outGuide();
  if (W.hall) return hallGuide();
  if (W.citadel) return streetHelp();
  if (W.pvp) return duelOptions();
  if (W.voyage) return voyageOptions();
  if (W.type === "sanctum") return sanctumDetail(W.trial.i);
  if (W.type === "march") return marchPanel();
  if (W.type === "survey" && !W.nodes.length) {
    W.target = W.gather = null;
    W.to = coords(W.cache.x, W.cache.y);
    W.guide = "survey";
    W.manual = 1.2;
    note("跟住羅盤搵失物");
    return;
  }
  if (W.type === "escort") {
    if (!p.r.afk) autoHunt();
    return;
  }
  let a =
    W.nodes.find((a) => !a.timer && a.kind !== "escape") ||
    W.nodes.find((a) => a.kind === "escape");
  if (a) {
    W.target = a;
    W.to = W.gather = null;
    p.r.afk = false;
  } else if (!p.r.afk) autoHunt();
}
function updateWorldUI(force = false) {
  worldControls80(force);
  if (W.watch) return watchHud();
  if (W.flight) return skyHud();
  if (W.boat) return updateBoat();
  if (W.herd) return updateHerd();
  if (W.type === "cup") return updateCup();
  let r = p.r,
    a = (W.stats = worldStats()),
    s = currentStory(),
    b = bountySet[r.bounty],
    h = W.hero;
  let special = !["wild", "town"].includes(W.type);
  m21Notice(special);
  setWorld(
    "identity",
    portraitTag() +
      p.lv +
      '</small></div><div class="plate"><div><b>' +
      p.name +
      "</b>　" +
      jobs[r.job][0] +
      '</div><div class="blood"><i style="width:' +
      clamp((h.hp / a.hp) * 100, 0, 100) +
      '%"></i><span>' +
      num(Math.max(0, h.hp)) +
      " / " +
      num(a.hp) +
      "</span></div><small>戰力　" +
      num(a.power) +
      "</small></div>",
  );
  $("wallet").classList.toggle(
    "dot",
    [0, 3, 6].some((i) => r.stalls[i] && r.stalls[i + 1] <= r.minutes),
  );
  setWorld("wallet", icon(7) + num(p.cash) + "　" + icon(6) + num(p.gold));
  setWorld("region", (W.type==="wild"&&a.power>=2*region80(W.lv).power?"碾壓 · ":"")+W.name+" ﹀");
  const activeTonic = bonusHud();
  $("booster").hidden = !activeTonic || !!W.voyage;
  setWorld("booster", activeTonic);
  setWorld(
    "tracking",
    '<div class="trackTitle"><button onclick="nightGo()">任務</button><button onclick="worldPanel(\'bounty\')">懸賞</button></div>' +
      (special
        ? '<button onclick="trackEvent()"><b>◆ ' +
          W.name +
          "</b><span>" +
          eventTip() +
          "</span></button>"
        : (storyHud80() || (r.sagaPinned && nightOn()
            ? nightPin()
            : '<button onclick="claimStory()"><b>◆ 主線 · ' +
              s.title +
              "</b><span>" +
              (r.progress === s.goal
                ? "完成 · 領取獎勵"
                : objectives[s.kind] + "　" + r.progress + "/" + s.goal) +
              "　›</span></button>")) +
          (r.pinPaper
            ? trackLetter()
            : '<button onclick="claimBounty()"><b>◇ 懸賞 · ' +
              objectives[b[0]] +
              "</b><span>" +
              (r.done === b[1]
                ? "完成 · 領取獎勵"
                : "第 " + (r.bounties + 1) + " 環　" + r.done + "/" + b[1]) +
              "　›</span></button>")) +
      (W.type === "dungeon" && series?.kind === "dungeon"
        ? '<button class="errand" onclick="haltSeries()">' +
          (series.stop
            ? "今場後停"
            : "停止連刷 · 第 " + (series.count + 1) + " 次") +
          "</button>"
        : "") +
      (W.type === "march"
        ? '<button class="errand" onclick="marchStrike()" ' +
          (W.charge < 30 ? "disabled" : "") +
          ">" +
          (W.charge < 30 ? "萬箭齊發 " + W.charge + "/30" : "◆ 施放萬箭齊發") +
          "</button>"
        : "") +
      (!special && r.client
        ? '<button class="errand" onclick="followErrand()">' +
          errand().owner +
          " · " +
          errand().title +
          "　" +
          r.credit +
          "/" +
          errand().goal +
          " ›</button>"
        : "") +
      (freshSoldier()
        ? '<button class="errand enlist" onclick="musterHero()">初入九州 · 揀職業同國家 ›</button>'
        : W.type === "town" && countGift()
          ? '<button class="errand enlist" onclick="levelHall()">成長禮 · 可領 ' +
            countGift() +
            " 份 ›</button>"
          : "") +
      (W.type === "town"
        ? '<button class="trackGo" onclick="seek(\'kill\')">前往練功　›</button>'
        : '<button class="trackGo" onclick="travel(0)">返回桃溪村</button>'),
  );
  if (W.lab) labHud();
  if (W.out) outHud();
  if (W.hall) hallHud();
  if (W.pvp) duelHud();
  if (W.voyage) voyageHud();
  let m =
    W.lab?.boss ||
    W.out?.boss ||
    (W.voyage ? W.voyage.b : W.type === "sanctum" ? W.trial.b : W.enemy);
  setWorld(
    "objective",
    m?.alive && m.boss
      ? "<b>" +
          m.name +
          "　Lv." +
          m.lv +
          '</b><div class="blood"><i style="width:' +
          (m.hp / m.max) * 100 +
          '%"></i><span>' +
          num(m.hp) +
          " / " +
          num(m.max) +
          "</span></div>"
      : "",
  );
  if (W.citadel) streetHud();
  if (!W.training)
    setWorld(
      "feed",
      W.log
        .slice(-3)
        .map((a) => '<div style="color:' + a.c + '">' + a.s + "</div>")
        .join(""),
    );
  if ($("hotbar").dataset.job !== hotbarNames(r.job).join()) {
    $("hotbar").dataset.job = hotbarNames(r.job).join();
    $("hotbar").innerHTML =
      '<button id="hunt" onclick="idleButton80()"></button>' +
      hotbarNames(r.job)
        .map(
          (n, i) =>
            '<button class="skill" data-slot="' + i + '" onclick="castByHand(' +
            i +
            ')">' +
            icon(12 + i) +
            '<em id="wait' +
            i +
            '"></em><span>' +
            n +
            "</span><small>" +
            (i + 1) +
            "</small></button>",
        )
        .join("") +
      '<button id="leapNow" onclick="leapTo()" title="方向 + Shift 或 V">輕功</button><span id="echoSwitch" title="X 切換元神"></span>';
  }
  if(!$('hunt').dataset.k80)board80($('realm'));
  setWorld(
    "echoSwitch",
    r.mirrorOpen && ["town", "wild"].includes(W.type) ? mirrorShortcut() : "",
  );
  $("leapNow").hidden = !windAllowed() || (p.lv < 8 && !teaching80());
  $("leapNow").disabled = !breezeReady();
  setWorld("leapNow", W.stepLeft > 0 ? W.stepLeft.toFixed(1) : "輕功");
  for (let i = 0; i < 4; i++)
    setWorld("wait" + i, W.cool[i] > 0 ? "" + Math.ceil(W.cool[i]) : "");
  $("realm").style.setProperty("--steel",steelArts[steelIndex()][1]);
  $("realm").classList.toggle("assisted", aidActive());
  $("realm").classList.toggle("huntActive", !!W.training?.patrol);
  $("hunt").classList.toggle("hunting",!!r.afk);
  setWorld("hunt",idleStatus80());
  $("hunt").classList.toggle("recover80",!!(r.afk&&W.manual>0));
  if (W.training)
    setWorld(
      "feed",
      (aidActive() && upright.matches
        ? "<b>託管 · "
        : W.training.patrol
        ? "<b>巡獵 " + ((r.huntRuns % 6) + 1) + "/6 · "
        : "<b>連續練功 · ") +
        W.name +
        "　Lv." +
        W.training.lv +
        " → " +
        p.lv +
        "</b><div>擊殺 " +
        num(W.training.kills) +
        (aidActive() && upright.matches ? "　拾裝 " + W.training.picked : "") +
        "　橙裝 " +
        W.training.gear[0] +
        "　赤裝 " +
        W.training.gear[1] +
        "</div>" +
        (W.training?.patrol
          ? "<div>" + huntBattleLabel() + "</div>"
          : W.log.length
            ? "<div>" + W.log.at(-1).s + "</div>"
            : ""),
    );
  setWorld(
    "announcement",
    W.dead > 0
      ? "復活倒數 " + Math.ceil(W.dead)
      : W.announceTime > 0
        ? W.announce
        : "",
  );
  let xp = $("worldXP");
  xp.firstChild.style.width = (100 * p.xp) / need() + "%";
  const xpLine80 =
    (p.lv >= summitLevel ? "歷練　" : "經驗　") +
    num(p.xp) +
    " / " +
    num(need()) +
    "　" +
    Math.floor((p.xp / need()) * 100) +
    "%";
  if(xp.lastChild.textContent!==xpLine80)xp.lastChild.textContent=xpLine80;
  if (W.dirty || force || !W.uiCheck || W.time > W.uiCheck) {
    W.uiCheck = W.time + 1;
    courtNotice();
    W.dirty = false;
    let gain = attrs(optimal()).power - attrs().power;
    $("lootHint").hidden = bossFalling() || gain <= 0;
    setWorld("lootHint", icon(8) + "換裝　↑ " + num(gain));
    $("dock").lastChild.classList.toggle("dot", !!estateReady());
    $("events").firstChild.classList.toggle(
      "dot",
      Array.from({ length: 23 }, (_, i) => i).some(dailyReady),
    );
  }
  $("rareLoot").hidden = true;
  if(force||!W.radarAt80||W.time>=W.radarAt80){
    mapDraw(); W.radarAt80=W.time+.19;
  }
  line80();
}
function worldFrame(now) {
  fishButton80();
  if(window.fishing80||$("ask80").open){W.last=now;requestAnimationFrame(worldFrame);return}
  showOffline80();
  refundNotice80();
  let dt = Math.min(0.18, (now - W.last) / 1000);
  W.last = now;
  if(!document.hidden)dt=lootFrame80(dt);
  if (!$("realm").hidden && !menu && !document.hidden) {
    if(spendStop(W,dt,now))dt=0;
    while (dt > 0.000001 && !stopRemaining(W,now)) {
      let step = Math.min(dt, 0.05);
      worldStep(step);
      dt -= step;
    }
    if (now - W.paint >= (p.r.ecoMode ? 32 : 14) || !W.cam) {
      drawWorld();
      W.paint = now;
    }
    if (!W.ui || now > W.ui || W.dirty) {
      W.ui = now + 145;
      updateWorldUI();
    }
    if (!W.saved || W.time >= W.saved) {
      W.saved = W.time + 3;
      today();
      saveWorld();
    }
  }
  requestAnimationFrame(worldFrame);
}
window.addEventListener("keydown", (e) => {
  if ($("realm").hidden || menu || e.repeat) return;
  let k = e.key.toLowerCase();
  if (W.lab) {
    if (k.length === 1 && "qer".includes(k)) return labKey("qer".indexOf(k));
    if (k === "escape" || k === "m") return labHelp();
    if (["o", "x", "y", "v", "shift", "j", "t", "b"].includes(k)) return;
  }
  if (W.watch) return watchKey(e, k);
  if (W.flight) return skyKey(e, k);
  if (k === "x") return mirrorChange();
  if (k === "y") return oathCall(W, true);
  if (k === "shift" || k === "v") return leapTo();
  if (W.boat) return boatKey(e, k);
  if (W.herd) return tameKey(e, k);
  if (W.type === "cup") return cupKey(e, k);
  if (W.out && k.length === 1 && "qer".includes(k)) outKey("qer".indexOf(k));
  if (W.out && k === "escape") outGuide();
  if (W.hall && k.length === 1 && "qer".includes(k))
    hallAction("qer".indexOf(k));
  if (W.hall && k === "escape") hallGuide();
  if (W.citadel && k.length === 1 && "qer".includes(k))
    streetKey("qer".indexOf(k));
  if (W.citadel && k === "escape") streetHelp();
  if (W.pvp && k.length === 1 && "qer".includes(k))
    duelAction("qer".indexOf(k));
  if (W.pvp && k === "escape") duelOptions();
  if (k === "o") duelPanel();
  if (W.voyage && k === "q") voyageDash();
  if (k === " ") {
    e.preventDefault();
    autoHunt();
  }
  if (
    [
      "w",
      "a",
      "s",
      "d",
      "arrowleft",
      "arrowright",
      "arrowup",
      "arrowdown",
    ].includes(k)
  ) {
    e.preventDefault();
    keys.add(k);
  }
  if (["1", "2", "3", "4"].includes(k)) castByHand(+k-1,null);
  if (W.type === "sanctum" && ["q", "e", "r"].includes(k))
    counterSpell(["q", "e", "r"].indexOf(k));
  if (k === "r" && W.type === "march") marchStrike();
  if (k === "m") worldPanel("travel");
  if (k === "j") nightGo();
  if (k === "b") panel("bag");
  if (k === "t") improve("mount");
});
window.addEventListener("pagehide", saveWorld);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    keys.clear();
    saveWorld();
  } else today();
});
render();
restartWorld();
updateWorldUI(true);
W.last = performance.now();
requestAnimationFrame(worldFrame);

// A switch to another character can paint the HUD while the scripts are
// still in flight. Unlock it only when all handlers and game state exist.
document.body.removeAttribute("inert");
saves80.start();
if (saves80.blocked) { /* The rescue dialog owns startup. */ }
else if (p.r.aidStart) aidAwayPanel();
else if (veteranMode) veteranWelcome();
else if (!menu && new URLSearchParams(location.search).has("war"))standardHub();
else if (!menu && new URLSearchParams(location.search).has("glory"))gloryHall();
else if (!menu && new URLSearchParams(location.search).get("city")) m21Panel();
