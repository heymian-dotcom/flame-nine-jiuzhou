"use strict";
const backTasks = [
  ["cart", 6],
  ["spy", 4],
  ["brick", 4],
  ["dungeon", 4],
  ["war", 8],
  ["tower", 3],
];
function restDefaults() {
  return {
    restThrough: 0,
    restWild: 0,
    restBudget: Array(6).fill(0),
    restBank: 0,
    restCollected: 0,
    restConsumed: 0,
    restReturn: 0,
    restLearned: 0,
    heroIntro: false,
    chosenFace: 0,
    firstGift: 0,
  };
}
function restSerial(code) {
  if (!Number.isInteger(code) || code < 20000101 || code > 99991231) return 0;
  const y = Math.trunc(code / 10000),
    month = Math.trunc(code / 100) % 100,
    d = code % 100;
  if (!month || month > 12 || !d || d > 31) return 0;
  return Date.UTC(y, month - 1, d) / 86400000;
}
function readRest(r, old) {
  r.restBudget = r.restBudget.slice(0, 6).map((n) => Math.min(7, n));
  r.restWild = Math.min(1680, r.restWild);
  r.restBank = Math.min(4000, r.restBank);
  r.chosenFace = Math.min(6, r.chosenFace);
  r.restThrough = Math.max(r.restThrough, restSerial(r.day));
  if (
    typeof old.heroIntro !== "boolean" &&
    (r.story ||
      r.minutes >= 1 ||
      r.rebirth ||
      r.countryMoves ||
      r.nationalRep.some(Boolean))
  )
    r.heroIntro = true;
}
function restDawn(r) {
  const last = restSerial(r.day),
    now = restSerial(dayKey()),
    start = Math.max(last, r.restThrough);
  if (!start || now <= start) return;
  const full = Math.min(7, now - start - 1),
    skipped = now - start;
  // A day spent playing other activities counts as one missed assignment,
  // while the field bonus only accumulates on complete days away.
  for (let i = 0; i < backTasks.length; i++) {
    const [k] = backTasks[i];
    const missed =
      full +
      Number(
        start === last &&
          !r.today[k] &&
          (r.dailyMinutes >= 1 || Object.keys(r.today).length > 0),
      );
    r.restBudget[i] = Math.min(7, r.restBudget[i] + missed);
  }
  if (full > 0) {
    r.returnUntil80 = Date.now() + 7200000;
    r.restWild = Math.min(7 * 240, r.restWild + full * 240);
    r.restReturn = skipped - 1;
  } else r.restReturn = 0;
  r.restThrough = now;
}
function restField(xp) {
  const r = p.r;
  if (!r.restWild) return xp;
  r.restWild--;
  r.restConsumed++;
  if (!r.restWild) note("休整經驗已用完。", "#ffd983");
  return xp * 2;
}
function restCredit(k, n) {
  const i = backTasks.findIndex((t) => t[0] === k);
  if (i < 0 || n <= 0) return;
  const r = p.r,
    count = Math.min(n, r.restBudget[i]);
  if (!count) return;
  const gain = backTasks[i][1] * count;
  r.restBudget[i] -= count;
  r.restBank += gain;
  note("補領　" + objectives[k] + " · 去每日領 " + gain + " 級", "#ffe092");
}
function restTag() {
  const r = p.r,
    bank = r.restBank,
    n = r.restBudget.reduce((s, j) => s + j, 0);
  if (!bank && !n && !r.restWild) return "";
  return row(
    "<b>休整經驗</b>　·　" +
      (bank ? "可補領 " + num(bank) + " 級" : n + " 次任務加成") +
      "<br><small>野外雙倍經驗餘 " +
      num(r.restWild) +
      " 隻</small>",
    btn(bank ? "補領" : "查看", "restPanel()", !!bank),
  );
}
// Sum the arithmetic progression in one call for a single level-up cue.
function grantLevels(n) {
  if (n > 0) experience(n * need() + (95 * n * (n - 1)) / 2, true);
}
function takeRest() {
  const r = p.r;
  if (!r.restBank || W.cup || W.hall || W.citadel || game) return;
  const levels = r.restBank;
  r.restBank = 0;
  r.restCollected += levels;
  grantLevels(levels);
  save();
  restPanel();
  toast("休整補領 · 升 " + levels + " 級");
}
function restPanel() {
  today();
  const r = p.r;
  let body =
    "<p>成日冇上線，每日累積 240 隻野怪雙倍經驗，最多 1,680 隻。打野王、精英同普通怪都計，自動練功都會用到。<br>有玩但係少做咗以下任務，第二日會儲起未做嗰份。每項最多儲七次。再完成相應任務，就可以喺呢度領額外等級。</p>" +
    row(
      "野外雙倍　" + num(r.restWild) + " 隻",
      btn("去練功", "trainingPanel()"),
    ) +
    backTasks
      .map(([k, n], i) =>
        row(
          objectives[k] +
            "　·　餘 " +
            r.restBudget[i] +
            " 次<br><small>每次額外升 " +
            n +
            " 級</small>",
          btn("去完成", pathAction(k), r.restBudget[i] > 0),
        ),
      )
      .join("") +
    row(
      "已補領 " + num(r.restCollected) + " 級",
      "雙倍擊殺 " + num(r.restConsumed) + " 隻",
    );
  modal(
    "rest",
    "休整經驗",
    body,
    btn("每日", "worldPanel('day')") +
      btn("遊玩路線", "itinerary()") +
      btn(
        r.restBank ? "領 " + num(r.restBank) + " 級" : "未有補領",
        "takeRest()",
        true,
        !r.restBank || !!W.cup || !!W.hall || !!W.citadel || !!game,
      ),
  );
}
