"use strict";
// All caches hold decoded pixels only. Map state and inventory never live here.
const labels80 = new Map(),
  glows80 = new Map(),
  scaled80 = new Map(),
  nodes80 = new Map();
let sourceId80 = 0;
const ids80 = new WeakMap();
function retain80(cache, key, limit, create) {
  const hit = cache.get(key);
  if (hit) {
    if (cache.size >= limit) {
      cache.delete(key);
      cache.set(key, hit);
    }
    return hit;
  }
  const value = create();
  if (cache.size >= limit) cache.delete(cache.keys().next().value);
  cache.set(key, value);
  return value;
}
function surface80(w, h) {
  if (
    typeof OffscreenCanvas !== "undefined" &&
    OffscreenCanvas.prototype.transferToImageBitmap
  ) {
    const ctx = new OffscreenCanvas(Math.ceil(w), Math.ceil(h)).getContext(
      "2d",
    );
    if (ctx) return ctx;
  }
  const el = document.createElement("canvas");
  el.width = Math.ceil(w);
  el.height = Math.ceil(h);
  return el.getContext("2d", { willReadFrequently: true });
}
function seal80(ctx) {
  // No further mutations. Re-use the same bitmap without a mutable canvas dependency.
  const v = ctx.canvas;
  return v.transferToImageBitmap ? v.transferToImageBitmap() : v;
}
// A decoded header alone is not enough. Canvas and bitmap sources have no
// naturalWidth and come from both the game and the same-origin war frame.
function drawable80(img) {
  if (!img) return false;
  if ("naturalWidth" in img) return img.complete !== false && img.naturalWidth > 0;
  return img.width > 0 && img.height > 0;
}
let warming80 = false;
function warmFirstField80() {
  if (warming80 || W.type !== "town" || !drawable80(W.back)) return;
  warming80 = true;
  requestAnimationFrame(() => {
    const start = () => {
      if (W.type !== "town") return;
      performance.mark("field-preload");
      for (const name of ["beast", "bandits0", "lords", zones[1][2]]) worldArt(name);
    };
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1800 });
    else setTimeout(start, 100);
  });
}
function atlasPixel80(context, img, x, y, w, h, dx, dy, dw, dh) {
  if (!drawable80(img)) return;
  // World sprites have a uniform projected scale. Keep the full transform for
  // articulated rig parts, previews and battle scenes with local transforms.
  const m =
    context === c && dw === dh && dw > 50 ? null : context.getTransform();
  const zoom = m
    ? Math.max(0.5, Math.hypot(m.a, m.b))
    : land.width / (W.cam?.vw || land.width);
  const max = Math.max(Math.abs(dw), Math.abs(dh));
  const px = clamp(
    Math.ceil((max * zoom) / 8) * 8,
    8,
    Math.min(512, Math.max(w, h)),
  );
  if (!max || px > 500) {
    context.drawImage(img, x, y, w, h, dx, dy, dw, dh);
    return;
  }
  let id = ids80.get(img);
  if (!id) ids80.set(img, (id = ++sourceId80));
  const key = [id, x, y, w, h, px].join("/");
  const sprite = retain80(scaled80, key, 160, () => {
    const o = surface80(
      Math.max(1, (px * Math.abs(dw)) / max),
      Math.max(1, (px * Math.abs(dh)) / max),
    );
    o.imageSmoothingQuality = "high";
    o.drawImage(img, x, y, w, h, 0, 0, o.canvas.width, o.canvas.height);
    return seal80(o);
  });
  context.drawImage(sprite, dx, dy, dw, dh);
}
const measure80 = surface80(1, 1);
function caption80(context, s, x, y, size, col, font) {
  const type = "bold " + size + "px " + font;
  const density = context === c && land.width <= (W.cam?.vw || 0) ? 1 : 2;
  const key = type + "|" + col + "|" + s + "|" + density;
  const cached = retain80(labels80, key, 240, () => {
    measure80.font = type;
    const w = Math.ceil(measure80.measureText(s).width) + 14,
      h = Math.ceil(size * 1.6) + 10;
    const g = surface80(w * density, h * density);
    g.scale(density, density);
    g.font = type;
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 4;
    g.strokeStyle = "#130c08e8";
    g.strokeText(s, w / 2, h * 0.7);
    g.fillStyle = col;
    g.fillText(s, w / 2, h * 0.7);
    return { image: seal80(g), w, h };
  });
  context.drawImage(
    cached.image,
    x - cached.w / 2,
    y - cached.h * 0.7,
    cached.w,
    cached.h,
  );
}
document.fonts?.addEventListener("loadingdone", () => labels80.clear());
function aura80(context, color, x, y, w, h, ring = false) {
  if (p.r.ecoMode || reduceMotion.matches || w <= 0 || h <= 0) return;
  const image = retain80(glows80, color + (ring ? "/ring" : ""), 32, () => {
    const g = surface80(128, 128);
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, ring ? "transparent" : color);
    if (ring) {
      grad.addColorStop(0.62, "transparent");
      grad.addColorStop(0.82, color);
    }
    grad.addColorStop(1, "transparent");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    return seal80(g);
  });
  context.save();
  context.globalAlpha *= 0.38;
  context.drawImage(image, x - w, y - h, 2 * w, 2 * h);
  context.restore();
}
function nodePlate80(id, size) {
  const img = worldArt("emblems");
  if (!drawable80(img) || !Number.isInteger(id)) return null;
  return retain80(nodes80, id + "/" + size, 48, () => {
    const span = size + 36,
      w = img.naturalWidth / 4,
      h = img.naturalHeight / 4;
    const t = surface80(span * 2, span * 2);
    t.scale(2, 2);
    t.translate(span / 2, span / 2);
    const shade = t.createRadialGradient(0, 0, 0, 0, 0, span / 2);
    shade.addColorStop(0, "#200904c0");
    shade.addColorStop(0.52, "#210d0770");
    shade.addColorStop(1, "#280b0000");
    t.fillStyle = shade;
    t.fillRect(-span / 2, -span / 2, span, span);
    // The emblem atlas is opaque on black. Convert its dark matte to alpha
    // once per icon, before compositing onto the translucent shadow.
    const cell = surface80(size * 2, size * 2);
    cell.drawImage(
      img,
      (id % 4) * w + 2,
      Math.floor(id / 4) * h + 1,
      w - 4,
      h - 2,
      0,
      0,
      size * 2,
      size * 2,
    );
    const color = cell.getImageData(0, 0, size * 2, size * 2),
      data = color.data;
    for (let k = 0; k < data.length; k += 4) {
      const light = Math.max(data[k], data[k + 1], data[k + 2]);
      data[k + 3] *= clamp((light - 26) / 142, 0, 1);
    }
    cell.putImageData(color, 0, 0);
    t.drawImage(cell.canvas, -size / 2, -size / 2, size, size);
    return seal80(t);
  });
}
function warmNodes80() {
  const atlas = worldArt("emblems");
  if (!drawable80(atlas)) {
    atlas.addEventListener("load", warmNodes80, { once: true });
    return;
  }
  for (const node of W.nodes) {
    if (node.kind !== "npc") nodePlate80(...nodeCell80(node));
  }
}
function nodeCell80(a) {
  return a.kind === "portal"
    ? [a.idx ? 2 : 0, 64]
    : [nodeArt[a.kind], a.kind === "ore" || a.kind === "herb" ? 42 : 56];
}
function releaseField80() {
  radar80 = baseMap80 = null;
  if (W.map) pics.delete(W.map);
  // Static icon plates are independent of the map. Release map-dependent crops.
  for (const k of pics.keys())
    if (
      ![
        "emblems",
        "items",
        "people",
        "beast",
        "bandits0",
        zones[1][2],
        "lords",
        "party",
        "army",
      ].includes(k)
    )
      pics.delete(k);
  scaled80.clear();
  labels80.clear();
}

let radar80 = null;
function haloPlate80(edge, col, full) {
  return retain80(glows80, edge + col + full, 32, () => {
    const c = surface80(320, 320);
    c.scale(320 / 1.4, 320 / 1.4);
    c.translate(0.7, 1.12);
    const g = c.createRadialGradient(0, -0.39, 0.03, 0, -0.39, 0.66);
    g.addColorStop(0, edge + "95");
    g.addColorStop(0.56, col + "62");
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(-0.7, -1.12, 1.4, 1.4);
    c.scale(1, 0.32);
    c.lineWidth = 0.011;
    for (let j = 0; j < (full ? 3 : 1); j++) {
      c.strokeStyle = j === 1 ? edge : col;
      c.globalAlpha = j === 0 ? 0.88 : 0.65;
      c.beginPath();
      c.arc(0, -0.045, 0.43 + j * 0.053, 0, Math.PI * 2);
      c.stroke();
    }
    return seal80(c);
  });
}

let baseMap80 = null;
function ground80() {
  if (!drawable80(W.back)) return;
  const m = c.getTransform(),
    w = Math.ceil(2304 * m.a),
    h = Math.ceil(1296 * m.d);
  // Keep a single backing map, never more than 16 MiB. Crop at 1:1
  // without resampling the full landscape every frame on small screens.
  if ((W.type !== "wild" && W.type !== "town") || w * h > 4194304) {
    baseMap80 = null;
    fieldTexture(c, 2304, 1296);
    return;
  }
  if (
    baseMap80?.w !== w ||
    baseMap80?.h !== h ||
    baseMap80?.source !== W.back
  ) {
    const map = surface80(w, h);
    fieldTexture(map, w, h);
    baseMap80 = { w, h, source: W.back, image: seal80(map) };
  }
  c.save();
  c.resetTransform();
  const x = clamp(Math.round(-m.e), 0, w - land.width),
    y = clamp(Math.round(-m.f), 0, h - land.height);
  c.drawImage(
    baseMap80.image,
    x,
    y,
    land.width,
    land.height,
    0,
    0,
    land.width,
    land.height,
  );
  c.restore();
}
