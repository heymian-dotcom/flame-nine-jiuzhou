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
  p.r.quiet80=quietSession;
  save();
  paintQuiet();
  if (!quietSession) scoreGesture();
  mixScore();
  if (menu === "settings") panel(menu);
  if (notify) toast(quietSession ? "已靜音" : "已恢復原有聲音設定");
}
window.addEventListener('DOMContentLoaded',paintQuiet);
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
      '<p>左手推搖桿，右手長按普攻或拖招瞄準。<br>打開行程會暫停，關閉後繼續。</p>',
    btn("操控", "controlsPanel()") +
      (aidInTown() ? btn("打寶託管", "aidPanel()") : "") +
      btn("繼續", "closePanel()", true),
  );
}

setupHands();
