"use strict";
const upright = matchMedia("(orientation: portrait)");

// Pan fixed-size battlefields without changing their hit-test coordinates.
// Return the world-space centre of the visible portion for combat callouts.
function followField(el, heroX, fieldWidth) {
  if (!upright.matches) return fieldWidth / 2;
  const scale = el.clientWidth / fieldWidth;
  if (!scale) return fieldWidth / 2;
  const span = Math.min(fieldWidth, el.parentElement.clientWidth / scale);
  const left = clamp(heroX - span / 2, 0, fieldWidth - span);
  el.style.setProperty("--slide", (-left * scale).toFixed(1) + "px");
  return left + span / 2;
}

function paintQuiet() {
  const button = $("pocketSound");
  button.setAttribute("aria-label", quietSession ? "解除靜音" : "全部靜音");
  button.setAttribute("aria-pressed", String(quietSession));
}
function toggleQuiet(notify = true) {
  quietSession = !quietSession;
  paintQuiet();
  if (!quietSession) scoreGesture();
  mixScore();
  if (menu === "settings") panel(menu);
  if (notify) toast(quietSession ? "已靜音" : "已恢復原有聲音設定");
}
paintQuiet();

// The same live task buttons as the wide layout, including event-specific orders.
// The sheet is a regular paused menu, so claims cannot run behind a moving target.
function pocketTasks() {
  if (menu || W.lab) return;
  updateWorldUI(true);
  const tasks = $("tracking").cloneNode(true);
  tasks.removeAttribute("id");
  tasks.className = "journeyList";
  for (const action of tasks.querySelectorAll("button[onclick]"))
    action.setAttribute("onclick", "closePanel();" + action.getAttribute("onclick"));
  const routes = Array.from($("newRoads").children)
    .filter(el => el.tagName === "BUTTON")
    .map(el => btn(el.textContent.trim(), el.getAttribute("onclick")))
    .join("");
  modal(
    "pocket",
    "今日行程",
    tasks.outerHTML +
      (aidInTown()
        ? '<h3>九州遊歷</h3><div class="grid">' + routes +
          btn("廿一城", "m21Panel()") + btn("世界地圖", "worldPanel('travel')") +
          "</div>"
        : "") +
      '<p>輕觸地面移動，拖住搖桿走位。<br>打開行程會暫停，關閉後繼續。</p>',
    btn("遊戲設定", "panel('settings')") +
      (aidInTown() ? btn("打寶託管", "aidPanel()") : "") +
      btn("繼續", "closePanel()", true),
  );
}

// Tap commands still target exact world coordinates. A drag on the field
// turns into an eight-way floating stick, using existing movement rules.
let thumb = null;
const stickKeys = ["arrowleft", "arrowright", "arrowup", "arrowdown"];
function startStick(e) {
  if (!upright.matches || thumb || menu || !e.isPrimary ||
      e.pointerType === "mouse" || W.boat || W.jump || W.herd || W.clear) return;
  thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
  e.currentTarget.setPointerCapture(e.pointerId);
}
function moveStick(e) {
  if (!thumb || thumb.id !== e.pointerId) return;
  if (menu || !upright.matches || W.clear) return releaseStick();
  const x = e.clientX - thumb.x, y = e.clientY - thumb.y;
  const distance = Math.hypot(x, y);
  if (!thumb.active && distance < 10) return;
  const stick = $("stick");
  if (!thumb.active) {
    thumb.active = true;
    stick.hidden = false;
    stick.style.left = thumb.x + "px";
    stick.style.top = thumb.y + "px";
    W.lastLeap = null;
  }
  const r = Math.min(1, 29 / (distance || 1));
  stick.firstElementChild.style.transform = "translate(" + x*r + "px," + y*r + "px)";
  const threshold = Math.max(6, distance * 0.38);
  for (const [i, delta] of [-x, x, -y, y].entries()) {
    if (delta > threshold) keys.add(stickKeys[i]);
    else keys.delete(stickKeys[i]);
  }
}
function releaseStick(e) {
  if (!thumb || (e?.pointerId != null && e.pointerId !== thumb.id)) return;
  if (thumb.active) for (const key of stickKeys) keys.delete(key);
  $("stick").hidden = true;
  thumb = null;
}
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  $("land").addEventListener(type, releaseStick);
window.addEventListener("blur", releaseStick);
document.addEventListener("visibilitychange", releaseStick);
upright.addEventListener("change", () => {
  releaseStick();
  W.dirty = true;
});
