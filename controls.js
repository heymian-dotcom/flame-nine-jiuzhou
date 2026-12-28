"use strict";
// Touch axes belong to the active battlefield, not the keyboard. The two
// thumbs (and a third finger tapping a spell) have independent captures.
const touchPads = new Set();
let skillAim = null,
  queuedCast = null,
  floating = null;
const padSizes = ["標準", "加大", "細巧"];
const padGains = ["標準", "靈敏", "精準"];
function readDrive(k = keys) {
  if (k.axis) return k.axis;
  const dx =
    +(k.has("d") || k.has("arrowright")) - +(k.has("a") || k.has("arrowleft"));
  const dy =
    +(k.has("s") || k.has("arrowdown")) - +(k.has("w") || k.has("arrowup"));
  return { dx, dy, speed: 1 };
}
function setAxis(k, knob, x, y, span) {
  const len = Math.hypot(x, y),
    r = Math.min(span, len) / (len || 1);
  knob.style.transform = "translate3d(" + x * r + "px," + y * r + "px,0)";
  const dead = Math.max(3, span * 0.1);
  const gain = [1, 1.65, 0.8][p.r.padGain] ?? 1;
  k.axis =
    len < dead
      ? null
      : {
          dx: x / len,
          dy: y / len,
          speed: Math.min(
            1,
            0.23 + ((len - dead) / (span - dead)) * 0.77 * gain,
          ),
        };
}
function striking(k = keys) {
  return k.striking || performance.now() < (k.strikeUntil || 0);
}
function clearHands() {
  releaseStick();
  skillAim = queuedCast = null;
  $("cancel80").hidden=true;
  for (const pad of touchPads) pad.reset();
}
function mountPad(root, k, takeOver = null) {
  const doc = root.ownerDocument;
  const box = doc.createElement("div");
  box.className = "handControls";
  box.innerHTML =
    '<div class="direction" role="group" aria-label="方向搖桿" aria-description="拖動控制移動方向同速度"><i></i><i></i><i></i><i></i><b></b></div>' +
    '<button class="strikeKey" aria-label="普攻，按住連擊"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 42 44 9 59 4 54 20 22 48Z" fill="#fff9ce" stroke="#ffc968"/><path d="M19 45 56 8 52 19 22 48Z" fill="#ffa02d"/><path d="M16 48 6 58" stroke-width="6" stroke="#ffd58c"/><path d="m9 30 10 6 8 9 7 11-14-6-8-9Z" fill="#ffe396"/><path d="M7 34Q21 5 45 4Q23 0 7 34M26 58Q56 49 59 22Q64 49 26 58" fill="#ffe6a7"/></svg><span>普攻</span></button>';
  root.append(box);
  const dir = box.firstElementChild,
    knob = dir.lastElementChild,
    attack = box.lastElementChild;
  let left = null,
    right = null;
  function steer(e) {
    if (!left || e.pointerId !== left.id) return;
    const x = e.clientX - left.x,
      y = e.clientY - left.y;
    const prev=k.axis;
    setAxis(k, knob, x * left.scale, y * left.scale, left.span);
    boardMove80(k,prev);
    dir.style.setProperty("--angle", Math.atan2(y, x) + "rad");
    dir.classList.toggle("moving", !!k.axis);
  }
  function endLeft(e) {
    if (!left || (e && left.id !== e.pointerId)) return;
    left = k.axis = null;
    knob.style.transform = "";
    dir.classList.remove("moving");
  }
  function endRight(e) {
    if (!right || (e && right.id !== e.pointerId)) return;
    right = null;
    attack.classList.remove("held");
    k.striking = false;
    if (e?.type !== "pointerup") k.strikeUntil = 0;
  }
  function reset() {
    endLeft();
    endRight();
    k.strikeUntil = 0;
    for (const el of root.querySelectorAll(".pressed9,.cancel9"))
      el.classList.remove("pressed9", "cancel9");
  }
  const pad = {
    reset,
    box,
    swing: (h, t) => freeSwing(h, t, k),
    active: () => striking(k),
    dispose() {
      reset();
      touchPads.delete(pad);
      box.remove();
    },
  };
  touchPads.add(pad);
  setPadSize(box);
  if(root.id!=='realm'&&root.id!=='war')board80(root);
  dir.onpointerdown = (e) => {
    if (left || e.button !== 0) return;
    e.preventDefault();
    releaseStick();
    takeOver?.();
    const r = dir.getBoundingClientRect();
    left = {
      id: e.pointerId,
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      scale: dir.offsetWidth / r.width,
      span: dir.offsetWidth * 0.34,
    };
    dir.setPointerCapture(e.pointerId);
    steer(e);
  };
  dir.onpointermove = steer;
  attack.onpointerdown = (e) => {
    if (right || e.button !== 0) return;
    e.preventDefault();
    takeOver?.();
    right = { id: e.pointerId };
    attack.setPointerCapture(e.pointerId);
    k.striking = true;
    k.heldAt80=performance.now();boardStrike80(k);
    k.strikeUntil = performance.now() + attackBuffer*1000;
    attack.classList.add("held");
  };
  // Keyboard and assistive technology activation.
  attack.onclick = (e) => {
    if (!e.detail) k.strikeUntil = performance.now() + attackBuffer*1000;
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    dir.addEventListener(type, endLeft);
    attack.addEventListener(type, endRight);
  }
  box.oncontextmenu = (e) => e.preventDefault();
  return pad;
}
function setPadSize(box) {
  size80(box.ownerDocument);
  box.dataset.size = p.r.padSize;
  box.style.setProperty("--ring-scale", [1, 1.12, 0.85][p.r.padSize]);
}
// The field still accepts both point-and-walk and a floating joystick.
// Delay a tap until release so starting a drag on an NPC never opens a menu.
function startStick(e) {
  if (
    !upright.matches ||
    e.pointerType === "mouse" ||
    W.boat ||
    W.herd ||
    W.clear ||
    W.type === "cup"
  )
    return false;
  if (keys.axis || floating) return true;
  floating = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    active: false,
    hero: W.hero,
  };
  e.currentTarget.setPointerCapture(e.pointerId);
  return true;
}
function moveStick(e) {
  if (!floating || floating.id !== e.pointerId) return;
  const dx = e.clientX - floating.x,
    dy = e.clientY - floating.y;
  if (!floating.active && Math.hypot(dx, dy) < 9) return;
  if (menu || W.clear) return releaseStick();
  const el = $("stick");
  if (!floating.active) {
    W.lastLeap = null;
    floating.active = true;
    el.hidden = false;
    el.style.left = floating.x + "px";
    el.style.top = floating.y + "px";
  }
  setAxis(keys, el.firstElementChild, dx, dy, 29);
}
function releaseStick(e) {
  if (!floating || (e?.pointerId != null && e.pointerId !== floating.id))
    return;
  const tap =
    !floating.active && e?.type === "pointerup" && W.hero === floating.hero;
  if (floating.active) keys.axis = null;
  floating = null;
  $("stick").hidden = true;
  if (tap && !menu) pointWorld(e);
}
function rejectCast80(reason) {
  if (p.r.touchBuzz && navigator.vibrate && navigator.userActivation?.hasBeenActive)
    navigator.vibrate(16);
  tone(290, 140, 0.065, 0.025, "triangle");
  toast(reason);
}
function cooling80(remaining) {
  if (remaining <= attackBuffer) return false;
  rejectCast80("回氣中 · " + remaining.toFixed(1) + " 秒");
  return true;
}
function castByHand(i, aim) {
  if (menu || W.clear || W.citadel || $("realm").hidden)
    return rejectCast80("呢度暫時唔可以出招");
  if (W.dead) return rejectCast80("重整旗鼓後先可以出招");
  const delay = recoveryLeft();
  if (cooling80(W.cool[i])) return;
  if (delay > attackBuffer)
    return rejectCast80("收招中 · " + delay.toFixed(1) + " 秒");
  if (queuedCast && queuedCast.i !== i)
    rejectCast80("已改用最新一招");
  if (W.cool[i] > 0 || delay > 1e-6) {
    queuedCast = { i, aim, hero: W.hero, until: W.time + attackBuffer };
    return;
  }
  queuedCast = null;
  cancelRecovery();
  worldCast(i, false, aim);
}
function bufferedCast() {
  const q = queuedCast;
  if (!q) return;
  if (W.dead || W.hero !== q.hero || W.time > q.until + 0.05) {
    queuedCast = null;
    rejectCast80("出招中斷，請再撳一次");
  } else if (W.cool[q.i] <= 0 && recoveryLeft() <= 1e-6) {
    castByHand(q.i, q.aim);
  }
}
// WebKit can synthesize a MouseEvent (no pointerId). Match the
// release position as a fallback, even if the button has been replaced.
const touchReceipts = new WeakMap();
function receiptList(doc) {
  if (touchReceipts.has(doc)) return touchReceipts.get(doc);
  const receipts = [];
  touchReceipts.set(doc, receipts);
  // WebKit re-labels the compatibility click as a mouse with id 1.
  // Only a real *new pointerdown* at the same position starts another tap.
  doc.addEventListener("pointerdown", e => {
    for (let i = receipts.length - 1; i >= 0; i--)
      if (performance.now() - receipts[i].at > 700 ||
          Math.hypot(e.clientX - receipts[i].x,e.clientY - receipts[i].y) <= 24)
        receipts.splice(i,1);
  }, true);
  doc.addEventListener("click", e => {
    if (!e.detail) return;
    const now = performance.now();
    const index = receipts.findIndex(q => now - q.at <= 700 &&
      (e.pointerType === "mouse" || !(e.pointerId > 0) || q.id === e.pointerId) &&
      Math.hypot(e.clientX - q.x, e.clientY - q.y) <= 24);
    if (index < 0) return;
    receipts.splice(index, 1);
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  return receipts;
}
function bindActions(root, selector, aimable = false) {
  const presses = new Map();
  const receipts = receiptList(root.ownerDocument);
  root.addEventListener("pointerdown", (e) => {
    const el = e.target.closest(selector);
    if (!el || el.disabled || e.button !== 0 || (e.pointerType === "mouse" && !(aimable&&el.matches("#hotbar .skill")))) return;
    e.preventDefault();
    const receipt = {id:e.pointerId, x:e.clientX, y:e.clientY, at:performance.now()};
    receipts.unshift(receipt);
    if (receipts.length > 32) receipts.pop();
    const i =
      aimable && el.matches("#hotbar .skill") ? Number(el.dataset.slot) : -1;
    const aim = i >= 0 && i < 3 && !p.r.tapOnly && !skillAim;
    const entry = { el, i, id: e.pointerId, x: e.clientX, y: e.clientY, aim, receipt, start:performance.now() };
    presses.set(e.pointerId, entry);
    el.setPointerCapture(e.pointerId);
    el.classList.add("pressed9");
    if (aim) {
      skillAim = entry;
      $("cancel80").hidden=false;
      $("cancel80").classList.remove("escape");
    }
    else if (i >= 0) castByHand(i, null);
    else el.click();
  });
  root.addEventListener("pointermove", (e) => {
    const q = presses.get(e.pointerId);
    if (!q || q !== skillAim) return;
    const x = e.clientX - q.x,
      y = e.clientY - q.y,
      d = Math.hypot(x, y);
    const box=$("cancel80").getBoundingClientRect();
    q.cancel=e.clientY<=box.bottom&&e.clientX>=box.left&&e.clientX<=box.right;
    $("cancel80").classList.toggle("escape",q.cancel);
    q.vector = d > 11 ? { x: x / d, y: y / d, power:Math.min(1,d/96) } : null;
    q.el.classList.toggle("cancel9", q.cancel);
  });
  function finish(e) {
    const q = presses.get(e.pointerId);
    if (!q) return;
    presses.delete(e.pointerId);
    if (e.type === "pointerup")
      Object.assign(q.receipt, {x:e.clientX,y:e.clientY,at:performance.now()});
    q.el.classList.remove("pressed9", "cancel9");
    if (q === skillAim) {
      skillAim = null;
      $("cancel80").hidden=true;
      if (e.type === "pointerup" && !q.cancel) {
        const charge=jobKits[p.r.job].skills[q.i].charge;
        const aim=charge?{...q.vector,charge:clamp((performance.now()-q.start)/1000/charge,0,1)}:q.vector;
        if(q.vector)lesson80(4);
        castByHand(q.i,aim);
      }
    }
  }
  for (const evt of ["pointerup", "pointercancel", "lostpointercapture"])
    root.addEventListener(evt, finish);
  root.addEventListener("contextmenu", (e) => {
    if (e.target.closest(selector)) e.preventDefault();
  });
}
function padSetting(id) {
  const r = p.r;
  if (["padSize","padGain","padX80","padY80"].includes(id)) r[id] = (r[id] + 1) % 3;
  else if (["tapOnly", "shakeOff", "touchBuzz","padLeft80"].includes(id)) r[id] = !r[id];
  for (const { box } of touchPads) setPadSize(box);
  save();
  controlsPanel();
}
function controlsPanel() {
  const r = p.r,
    option = (name, field, value) =>
      row(name, btn(value, "padSetting('" + field + "')"));
  modal(
    "controls",
    "雙手操控",
    "<p>一手推圓盤走位，推得越遠行得越快。另一手按住普攻追擊，第三下重斬。行宮、四域、遠航、地宮同封魔台按住普攻打首領，自己出招傷害加 35%。推搖桿時由你話事，唔會強行追怪。</p>" +
      option("慣用手", "padLeft80", r.padLeft80?"左手出招":"右手出招") +
      option("操作掣大小", "padSize", padSizes[r.padSize]) +
      option("左右位置", "padX80", ["近邊","內移一格","內移兩格"][r.padX80]) +
      option("上下位置", "padY80", ["靠下","升一格","升兩格"][r.padY80]) +
      option("搖桿靈敏度", "padGain", padGains[r.padGain]) +
      option("江湖出招", "tapOnly", r.tapOnly ? "按下即放" : "拖動瞄準") +
      "<p>輕點自動揀敵。拖招揀方向同距離，拖遠咗會用最遠距離。拖入頂部紅區再放手取消。輕功跟搖桿方向。</p>" +
      option("命中震屏", "shakeOff", r.shakeOff ? "關" : "開") +
      (navigator.vibrate
        ? option("手機震動", "touchBuzz", r.touchBuzz ? "開" : "關")
        : "") +
      "<p>撳裝備查看武器招式。神裝殿可以預覽三套神裝嘅戰鬥光效。</p>",
    btn("遊戲設定", "panel('settings')") + btn("完成", "closePanel()", true),
  );
}
function setupHands() {
  mountPad($("realm"), keys);
  mountPad($("war"), keys);
  bindActions(
    $("realm"),
    "#hotbar .skill,#leapNow,#counter button,#cupSpells button,#cupOrders button,#echoSwitch button,.tameChoices button",
    true,
  );
  bindActions($("war"), "#skills .skill,#rally,#siegeOrders button");
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    $("land").addEventListener(type, releaseStick);
  window.addEventListener("blur", clearHands);
  document.addEventListener("visibilitychange", clearHands);
  upright.addEventListener("change", () => {
    clearHands();
    W.dirty = true;
  });
}
