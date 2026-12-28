"use strict";
// The inventory owns the actual item. This ephemeral view never awards loot.
let findTime80 = 0,
  reveal80 = null;
function lootDone80(clear = false) {
  if (clear) {
    findTime80 = 0;
    $("find80").hidden = true;
  }
  reveal80 = null;
  $("showGear80").hidden = true;
  $("showGear80").dataset.phase = "none";
}
function lootLine80(item, reason = "拾取") {
  const el = $("find80");
  el.textContent = reason + "　" + gearTitle(item) + " · Lv." + item.l;
  el.style.color = colors[item.g] || "#ffe4a7";
  el.hidden = false;
  findTime80 = 1.55;
}
function lootIn80(item) {
  const r = p.r,
    i = item.i;
  if (!r?.lootHigh80 || !p.bag.includes(item)) return;
  const high = r.lootHigh80[i],
    first = item.g > high;
  r.lootHigh80[i] = Math.max(item.g, high);
  // Crafting, shop, offline and non-field result sheets have their own receipts.
  if (!W.dropping80 || $("realm").hidden || menu) return;
  const delta = first ? gain(item) : 0;
  const now = Date.now(),
    shown = r.lootShown80;
  // One per ten minutes. Keep the cap over reloads and clock rollback.
  if (
    !first ||
    delta <= 0 ||
    r.afk ||
    W.training ||
    series ||
    reveal80 ||
    (shown[0] && now - shown[0] < 600000) ||
    shown.every((t) => t && now - t < 3600000)
  ) {
    lootLine80(item);
    return;
  }
  shown.unshift(now);
  shown.pop();
  const lite = r.ecoMode || reduceMotion.matches;
  const source = W.dropping80;
  const view = (reveal80 = {
    item,
    delta,
    age: 0,
    lite,
    job: r.job,
    x: source.x,
    y: source.y,
    source: W.hero,
    quiet: quietSession || !p.sound,
  });
  const stage = $("showGear80");
  stage.dataset.phase = "fall";
  stage.classList.toggle("lite80", lite);
  stage.classList.toggle("quiet80", view.quiet);
  stage.style.setProperty("--edge80", colors[item.g] || "#ffdb75");
  $("slot80").innerHTML = gearIcon(item);
  $("lootName80").textContent = gearTitle(item);
  $("delta80").textContent = "Lv." + item.l + "　戰力 +" + num(delta);
  $("wear80").disabled = false;
  $("wear80").textContent = "即刻換上";
  stage.hidden = false;
  weapon80(view);
  paintReveal80(view);
}
function weapon80(view) {
  const data = rigSheet(view.job);
  const el = $("weapon80"),
    g = el.getContext("2d");
  g.clearRect(0, 0, el.width, el.height);
  if (!data.meta) {
    el.hidden = true;
    data.ready.then(() => {
      if (reveal80 === view && data.meta) weapon80(view);
    });
    return;
  }
  el.hidden = false;
  const weapon = view.item.i === 0 ? view.item : p.gear[0];
  el.setAttribute("aria-label", jobs[view.job][0] + " · " + gearTitle(weapon));
  const {
    frame: [x, y],
    bounds: [a, b, w, h],
  } = data.meta.cells[data.meta.bones.weapon.cell + rigTier(weapon.g)];
  const s = Math.min(388 / w, 144 / h);
  g.drawImage(
    data.img,
    x + a,
    y + b,
    w,
    h,
    (420 - w * s) / 2,
    (160 - h * s) / 2,
    w * s,
    h * s,
  );
}
function lootWear80() {
  if (!reveal80) return;
  const { item } = reveal80,
    at = p.bag.indexOf(item);
  if (
    at < 0 ||
    p.gear[item.i].keep ||
    item.keep ||
    !better(item) ||
    lockedGear80()
  )
    return;
  swap(at);
  saveWorld();
  W.dirty = true;
  lootDone80();
  lootLine80(item, "已換上");
}
function paintReveal80(v) {
  const stage = $("showGear80"),
    age = v.age,
    lite = v.lite;
  const phase =
    age < 0.38 ? "fall" : age < 0.86 ? "beam" : age < 1.18 ? "fly" : "show";
  if (stage.dataset.phase !== phase) {
    stage.dataset.phase = phase;
    if (phase === "beam") {
      if (!v.quiet) tone(870, 1670, 0.3, 0.045);
      else if (
        !lite &&
        p.r.touchBuzz &&
        navigator.vibrate &&
        navigator.userActivation?.hasBeenActive
      )
        navigator.vibrate([20, 28, 32]);
    }
  }
  if (!lite && age < 1.43 && W.cam) {
    const cam = W.cam,
      q = clamp((age - 0.86) / 0.32, 0, 1);
    const x = clamp((v.x - cam.x) / cam.vw, 0.08, 0.92),
      y = clamp((v.y - cam.y) / cam.vh, 0.15, 0.83);
    stage.style.setProperty("--groundX", x * 100 + "vw");
    stage.style.setProperty("--groundY", y * 100 + "dvh");
    const flight = (1 - q) ** 2;
    stage.style.setProperty("--dx", (x - 0.5) * flight * 100 + "vw");
    stage.style.setProperty(
      "--dy",
      ((y - 0.5) * flight - 0.08 * Math.sin(q * Math.PI)) * 100 + "dvh",
    );
    stage.style.setProperty("--grow", Math.min(1, 0.18 + q * 0.82));
    stage.style.setProperty(
      "--beamHeight",
      Math.min(1, Math.max(0, (age - 0.38) / 0.38)),
    );
    stage.style.setProperty("--beamAlpha", clamp((1.42 - age) / 0.4, 0, 1));
  }
  if (phase === "show") {
    const auto = p.gear[v.item.i] === v.item,
      locked = lockedGear80(false),
      protectedSlot = p.gear[v.item.i].keep || v.item.keep;
    const text = auto
      ? "已經換上"
      : protectedSlot
        ? "裝備已鎖"
        : locked
          ? "結算後可換裝"
          : !p.bag.includes(v.item)
            ? "已移離行囊"
            : "即刻換上";
    const key = $("wear80");
    if (key.textContent !== text) {
      key.textContent = text;
      key.disabled = text !== "即刻換上";
    }
  }
}
// Real presentation time, independent of slow-motion world time. Only
// the part of a frame within the first 250 ms is slowed.
function lootFrame80(dt) {
  if (findTime80 > 0 && (findTime80 -= dt) <= 0) $("find80").hidden = true;
  const v = reveal80;
  if (!v) return dt;
  if (!v.lite && (p.r.ecoMode || reduceMotion.matches)) {
    v.lite = true;
    $("showGear80").classList.add("lite80");
  }
  if (
    v.source !== W.hero ||
    p.r.afk ||
    W.training ||
    series ||
    $("realm").hidden
  ) {
    lootDone80();
    return dt;
  }
  const slow = v.lite ? 0 : clamp(0.25 - v.age, 0, dt);
  v.age += dt;
  if (v.age + 1e-8 >= 2.38) lootDone80();
  else paintReveal80(v);
  return dt - slow * 0.72;
}
