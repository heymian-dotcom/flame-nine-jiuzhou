"use strict";
const glorySets = [
  ["本來造型", "原有坐騎", "#ffd988", "#f0b259"],
  ["赤焰鳳皇", "獄火烏騅", "#ff641f", "#ffe084"],
  ["霜龍天將", "雪魄白虎", "#39caff", "#c7faff"],
  ["紫霆帝君", "翡翠天麟", "#c46aff", "#62ffeb"],
];
function gloryOpen(n, r = p.r) {
  return (
    n === 0 ||
    (n === 1 && r.bPhoenix) ||
    (n === 2 && r.bridgeRuns > 0) ||
    (n === 3 && (r.bridgeVictories >= 3 || r.bridgeRuns >= 5))
  );
}
function gloryTitle(n = p.r.bRegalia) {
  return glorySets[n][0];
}
function glorySprite(n, ride) {
  return atlasSprite(
    "celestial",
    n - 1 + (ride ? 3 : 0),
    "glorySprite" + (ride && n === 1 ? " horseClip" : ""),
  );
}
function glowTier7() {
  const pts =
    p.forge.reduce((a, b) => a + b, 0) +
    p.gear.reduce((a, x) => a + Math.min(8, x.g), 0);
  return pts >= 50 ? 3 : pts >= 18 ? 2 : 1;
}
function gearLine7() {
  return `<button class="gloryEntry" onclick="gloryHall()">
 ${glorySprite(p.r.bRegalia || 1, p.r.mounted)}
 <span><b>神裝 · 坐騎</b><small>${gloryTitle()}　${["", "流金", "星環", "天曜"][glowTier7()]}光效</small></span>
 <strong>試身 ›</strong></button>`;
}
function gloriaStar(c, x, y, r, a, color) {
  c.fillStyle = color;
  c.globalAlpha = a;
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + 0.16 * r, y - 0.14 * r);
  c.lineTo(x + 0.74 * r, y);
  c.lineTo(x + 0.16 * r, y + 0.14 * r);
  c.lineTo(x, y + r);
  c.lineTo(x - 0.16 * r, y + 0.14 * r);
  c.lineTo(x - 0.74 * r, y);
  c.lineTo(x - 0.16 * r, y - 0.14 * r);
  c.closePath();
  c.fill();
}
// Tightly bounded atlas cells. All scenes share the same aura and attack trail.
function armorFX(
  c,
  w,
  t,
  face,
  active = 0,
  move = false,
  n = p.r.bRegalia,
  front = false,
  gleam = p.r.bGleam,
) {
  if (!gleam) return;
  const [, , col, edge] = glorySets[n],
    rank = glowTier7(),
    full = gleam === 2 && !p.r.ecoMode && !reduceMotion.matches;
  c.save();
  c.scale(w * (face < 0 ? -1 : 1), w);
  if (!front) {
    const g = c.createRadialGradient(0, -0.39, 0.03, 0, -0.39, 0.66);
    g.addColorStop(0, edge + "95");
    g.addColorStop(0.56, col + "62");
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(-0.7, -1.12, 1.4, 1.4);
    c.save();
    c.scale(1, 0.32);
    c.lineWidth = 0.011;
    for (let j = 0; j < (full ? 3 : 1); j++) {
      c.strokeStyle = j === 1 ? edge : col;
      c.globalAlpha = j === 0 ? 0.88 : 0.65;
      c.beginPath();
      c.ellipse(
        0,
        -0.045,
        0.43 + j * 0.053,
        0.43 + j * 0.053,
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    if (full) {
      c.rotate(t * 0.65);
      for (let i = 0; i < 8 + rank * 4; i++) {
        c.rotate((Math.PI * 2) / (8 + rank * 4));
        c.globalAlpha = 0.85;
        c.fillStyle = i % 2 ? edge : "#fff5c4";
        c.beginPath();
        c.moveTo(0.409, 0);
        c.lineTo(0.483, -0.035);
        c.lineTo(0.56, 0);
        c.lineTo(0.48, 0.035);
        c.closePath();
        c.fill();
      }
    }
    c.restore();
    if (move && full) {
      for (let i = 0; i < 17; i++) {
        const f = (i / 17 + t * 1.62) % 1;
        c.globalAlpha = (1 - f) * 0.96;
        c.strokeStyle = i % 3 ? edge : col;
        c.lineWidth = 0.016 * (1 - f) + 0.006;
        c.beginPath();
        c.moveTo(-0.1 - 0.77 * f, -0.01 - 0.22 * f - 0.08 * Math.sin(i * 3));
        c.lineTo(-0.26 - 0.92 * f, -0.04 - 0.21 * f - 0.08 * Math.sin(i * 3));
        c.stroke();
      }
    }
  } else {
    if (active > 0) {
      c.save();
      c.rotate(-0.22);
      c.globalAlpha = 0.78;
      c.strokeStyle = col;
      c.lineWidth = 0.08;
      c.beginPath();
      c.arc(0.02, -0.43, 0.64, -1.45, 0.54);
      c.stroke();
      c.strokeStyle = "#fff6cb";
      c.lineWidth = 0.018;
      c.stroke();
      c.restore();
    }
    const sparks = full ? 16 + rank * 6 : 7;
    for (let j = 0; j < sparks; j++) {
      const a = (t * (0.47 + 0.011 * (j % 7)) + j * 0.61803) % 1,
        x = 0.52 * Math.sin(j * 12.312 + t * 0.81),
        y = -0.07 - a * 0.96;
      const pulse = Math.pow(Math.abs(Math.sin(t * 2.9 + j * 7.3)), 4);
      gloriaStar(
        c,
        x,
        y,
        (0.017 + 0.028 * pulse) * (j % 4 === 0 ? 1.6 : 1),
        Math.sin(a * 3.14159) * (0.5 + 0.5 * pulse),
        j % 3 ? edge : "#ffffff",
      );
    }
  }
  c.restore();
}
function paintRegalia(
  c,
  size,
  t,
  face,
  swing,
  move,
  n = p.r.bRegalia,
  ride = p.r.mounted,
  img = worldArt("celestial"),
  gleam = p.r.bGleam,
) {
  if (!n || !img.naturalWidth) return false;
  armorFX(c, size, t, face, swing, move, n, false, gleam);
  c.save();
  if (face < 0) c.scale(-1, 1);
  const s = img.naturalWidth / 3,
    v = img.naturalHeight / 2,
    sy = ride ? v - 8 : 1,
    ht = ride ? v + 6 : v - 15;
  // The tiger tail projects slightly beyond its grid cell into the preceding gutter.
  const [from, to] = ride
    ? [
        [0, 490],
        [497, 1023],
        [1023, 1536],
      ][n - 1]
    : [(n - 1) * 512, 512 * n];
  c.drawImage(
    img,
    (from * s) / 512,
    sy,
    ((to - from) * s) / 512,
    ht,
    -0.5 * size,
    -size,
    size,
    size,
  );
  c.restore();
  armorFX(c, size, t, face, swing, move, n, true, gleam);
  return true;
}
function drawBridgeHero(c, u, x, y, t, img) {
  const r = p.r,
    f = u.flip ? -1 : 1,
    w = Math.min(r.mounted ? 129 : 114, Math.max(100, y - 108));
  c.save();
  c.translate(x, y);
  if(rigDraw(c,u,w,t,f,u.marching,{flash:u.flash>.06})){c.restore();return true}
  fighterPose(c,u,t,w,u.marching);
  if (u.flash > 0) c.globalAlpha = 0.87;
  let ok = true;
  if (r.bRegalia && !inAir())
    ok = paintRegalia(
      c,
      w,
      t,
      f,
      u.swing,
      !!u.marching,
      r.bRegalia,
      r.mounted,
      img,
    );
  else {
    armorFX(c, w, t, f, u.swing, !!u.marching, 0);
    if (echoHero()) paintEcho(c, r.job, f, w);
    else if (activeLook() && !inAir()) drawLook(c, activeLook(), f, w);
    else {
      const [sheet, n, flip] = inAir()
        ? ["flyer0", r.airMount, f < 0]
        : activeSteed()
          ? ["steeds0", r.stable + 2, f < 0]
          : r.mounted
            ? ["party", 3, f > 0]
            : [
                ["army", 0, f < 0],
                ["people", 3, f > 0],
                ["party", 0, f > 0],
                ["party", 1, f > 0],
                ["party", 2, f > 0],
                ["people", 1, f > 0],
              ][r.job];
      const pic = worldArt(sheet);
      if (pic.naturalWidth) {
        let sw = pic.naturalWidth / 3,
          sh = pic.naturalHeight / 2;
        if (flip) c.scale(-1, 1);
        c.drawImage(
          pic,
          (n % 3) * sw + 1,
          Math.floor(n / 3) * sh + 1,
          sw - 2,
          sh - 2,
          -w / 2,
          -w,
          w,
          w,
        );
      } else ok = false;
    }
    armorFX(c, w, t, f, u.swing, !!u.marching, 0, true);
  }
  c.restore();
  return ok;
}
function gloryHall(
  n = p.r.bRegalia || 1,
  ride = p.r.bRegalia ? p.r.mounted : true,
) {
  const r = p.r,
    unlock = gloryOpen(n),
    a = glorySets[n],
    on = r.bRegalia === n && r.mounted === ride && !inAir() && !echoHero();
  const left =
    n === 1 ? '升到 Lv.180 就送赤焰鳳皇同獄火烏騅' : n === 2
      ? "完成一場三橋國戰就解鎖"
      : "三橋贏三場或打足五場 · 已贏 " +
        r.bridgeVictories +
        "／已打 " +
        r.bridgeRuns;
  const item7 = (x) =>
    `<button onclick="inspectGear(${x - 6})" title="${gearTitle(p.gear[x])}"><i class="sigilGear g${n}" style="background-image:${artURL("heroicgear")};background-position:${(x % 3) * 50}% ${x >= 3 ? 100 : 0}%"></i><small>${slots[x]} +${p.forge[x]}</small></button>`;
  let body =
    `<div class="regalTabs">${[1, 2, 3].map((i) => btn((gloryOpen(i) ? "" : "◇ ") + gloryTitle(i), "gloryHall(" + i + "," + ride + ")", n === i)).join("")}</div>
 <div class="regalStage" style="--tint:${a[2]};--royalBG:${artURL(n === 1 ? "court0" : "dragonAltar0")}">
 <div>${[0, 1, 2].map(item7).join("")}</div><div class="regalPreview">
 <b>${p.name}　·　${country()} ${office()}</b>
 <canvas width="620" height="550" id="costume7"></canvas>
 <strong>${ride ? a[1] : a[0]}　<span>戰力 ${num(attrs().power)}</span></strong>
 </div><div>${[3, 4, 5].map(item7).join("")}</div></div>
 <div class="regalTabs">${btn("步戰", "gloryHall(" + n + ",false)", !ride) + btn("神騎", "gloryHall(" + n + ",true)", ride) + btn("光效 · " + ["關", "微光", "璀璨"][r.bGleam], "gloryLight(" + n + "," + ride + ")")}</div>
 <div class="regalTabs">${btn("封魔台翼 · "+(r.bPlume?"顯示":"隱藏"),"rigAccessory('bPlume',"+n+","+ride+")",r.bPlume)}${btn("巡獵披風 · "+(r.bCloak?"顯示":"隱藏"),"rigAccessory('bCloak',"+n+","+ride+")",r.bCloak)}</div>
 <div class="tryMove"><span>${hotbarNames(r.job)[2]}　·　<b style="color:${steelArts[steelIndex()][2]}">${steelArts[steelIndex()][0]}</b>　·　${["","鳳翼","冰晶","雷光"][n]}</span><button id="testCast9">試招</button></div>
 <div class="stdHint">${!unlock ? left : on ? "已穿戴　·　按 T 落馬或上馬" : "試身中　·　換外觀保留裝備、強化同騎術"}</div>` +
    row(
      "光階　" +
        ["", "流金", "星環", "天曜"][glowTier7()] +
        "<br><small>六件裝備品階同鍛造越高，星芒越多。</small>",
      btn("原本造型", "wearGlory(0,false)", false, !r.bRegalia) +
        btn("裝備", "panel('bag')"),
    );
  modal(
    "glory7",
    "神裝殿",
    body,
    btn("三橋國戰", "standardHub()") +
      btn("保存戰照", "souvenir7(" + n + "," + ride + ")", false, !unlock) +
      btn(
        on ? "穿戴中" : unlock ? "即刻穿戴" : "未解鎖",
        "wearGlory(" + n + "," + ride + ")",
        true,
        on || !unlock,
      ),
  );
  const cv = $("costume7"),
    cx = cv.getContext("2d");
  let last = 0, startAt = -Infinity;
  const dummy = {x: 282, y: 369, face: 1};
  $("testCast9").onclick = cv.onclick = () => {
    beginStroke(dummy, 0, {x: 474, y: 331}, 2, null, n);
    blows.get(dummy).marks.push({x:474, y:302, angle:-.2, crit:true});
    startAt = performance.now();
  };
  const loop = (t) => {
    if (!cv.isConnected) return;
    if (t - last > 32) {
      cx.clearRect(0, 0, 620, 550);
      cx.save();
      const phase = (t - startAt) / 2150;
      const active = phase >= 0 && phase < .52;
      cx.translate(310, 482);
      if (!rigDraw(cx,dummy,390,active?phase:t/1000,1,false,{n,ride,preview:true})){
        if(active)fighterPose(cx,dummy,phase,340);
        paintRegalia(cx,452,t/1000,1,active?.2:0,false,n,ride);
      }
      cx.restore();
      if (active) drawStroke(cx, dummy, phase, 1.36);
      last = t;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function gloryLight(n, ride) {
  p.r.bGleam = (p.r.bGleam + 1) % 3;
  save();
  gloryHall(n, ride);
}
function wearGlory(n, ride) {
  if (!gloryOpen(n)) return;
  const r = p.r;
  if (n) {
    r.airEnabled = false;
    r.echoShown = false;
    r.mounted = !!ride;
  } else if (r.bRegalia)
    r.mounted = !!(r.horse || r.skinMount || r.stable) && r.mounted;
  r.bRegalia = n;
  W.dirty = true;
  save();
  render();
  gloryHall(n || 1, ride);
  tone(470, 1150, 0.29);
  toast(
    n
      ? "穿戴成功 · " + gloryTitle(n) + (ride ? "　" + glorySets[n][1] : "")
      : "已換返原有造型",
  );
}
async function souvenir7(n, ride) {
  if (!gloryOpen(n)) return;
  const img = worldArt("celestial"),
    bg = worldArt(n === 1 ? "court0" : "dragonAltar0");
  try {
    await Promise.all([img.decode(), bg.decode(), document.fonts.ready]);
    const cv = document.createElement("canvas");
    cv.width = 1080;
    cv.height = 1350;
    const z = cv.getContext("2d"),
      [, , col, edge] = glorySets[n];
    z.drawImage(bg, -660, 0, 2400, 1350);
    let g = z.createLinearGradient(0, 0, 0, 1350);
    g.addColorStop(0, "#100804f5");
    g.addColorStop(0.5, "#130e1488");
    g.addColorStop(0.83, "#1b0b07ef");
    g.addColorStop(1, "#130b08");
    z.fillStyle = g;
    z.fillRect(0, 0, 1080, 1350);
    z.strokeStyle = edge;
    z.lineWidth = 3;
    z.strokeRect(26, 26, 1028, 1298);
    z.strokeRect(33, 33, 1014, 1284);
    function line7(str, y, font, c) {
      z.fillStyle = c;
      z.textAlign = "center";
      z.font = font;
      z.fillText(str, 540, y, 950);
    }
    line7("烽 火 九 州　◆　三 橋 烽 火", 108, "bold 38px serif", edge);
    line7(
      ride ? glorySets[n][1] : gloryTitle(n),
      230,
      "112px brush,serif",
      "#fff3c8",
    );
    z.save();
    z.translate(540, 964);
    if(!rigDraw(z,{face:1},630,1.39,1,false,{n,ride,preview:true}))
      paintRegalia(z,706,1.39,1,0,false,n,ride,img,2);
    z.restore();
    line7(
      country() + "　" + office() + "　·　" + p.name,
      1115,
      "bold 66px serif",
      edge,
    );
    line7(
      "Lv." +
        p.lv +
        "　戰力 " +
        num(attrs().power) +
        "　國戰 " +
        p.r.bridgeVictories +
        " 勝",
      1201,
      "bold 41px serif",
      "#fff2cf",
    );
    line7(
      "三橋軍功 " + num(p.r.bridgeScore) + "　　" + gloryTitle(n),
      1274,
      "bold 32px serif",
      col,
    );
    const a = document.createElement("a");
    a.href = cv.toDataURL("image/jpeg", 0.94);
    a.download = "烽火九州-" + p.name + "-" + gloryTitle(n) + ".jpg";
    a.click();
  } catch {
    toast("戰照未能儲存，請重試。");
  }
}
