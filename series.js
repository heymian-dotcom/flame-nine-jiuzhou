"use strict";
// Chain only actions the player explicitly selected. Each ordinary battle or
// room saves its own rewards. Closing the game does not restart a chain.
let series = null;
const limits = [3, 9, 30, 0];
function seriesPanel(kind = "army", id = mode, numRounds = 9, pick = 1) {
  const army = kind === "army",
    r = p.r;
  if (!army && p.lv < dungeonLevel[id]) id = 0;
  let body =
    '<div class="many">' +
    (army ? modes : dungeonNames)
      .map((n, i) =>
        btn(
          n,
          "seriesPanel('" +
            kind +
            "'," +
            i +
            "," +
            numRounds +
            "," +
            pick +
            ")",
          i === id,
          !army && p.lv < dungeonLevel[i],
        ),
      )
      .join("") +
    "</div>";
  body +=
    "<h3>連續挑戰次數</h3><div class='prizes'>" +
    limits
      .map((n) =>
        btn(
          n ? n + " 次" : "不限",
          "seriesPanel('" + kind + "'," + id + "," + n + "," + pick + ")",
          n === numRounds,
        ),
      )
      .join("") +
    "</div>";
  if (army)body+="<p>今日連戰 "+r.chain80+" 場。第 10 場起，每場經驗少一成，最少一成，換日重置。下一場有 "+Math.max(10,100-10*Math.max(0,r.chain80-8))+"% 經驗。</p>";
  if (!army)
    body +=
      '<h3>每間房完成後選擇</h3><div class="rank">' +
      ["猛攻", "減傷", "吸血"]
        .map((name, i) =>
          btn(
            name,
            "seriesPanel('dungeon'," +
              id +
              "," +
              numRounds +
              "," +
              (i + 1) +
              ")",
            pick === i + 1,
          ),
        )
        .join("") +
      "</div>";
  body +=
    "<p>" +
    ranks[army ? p.rank : r.hard] +
    " · " +
    (army ? perks[id] : "每五間房計一次，逐間記低進度。") +
    "</p><p>自動施招、拾取、換裝，每次結算會存檔。敗陣、離開或關閉遊戲會停止，切到背景會暫停。戰鬥中點「停止」可以打完今場先停。</p>";
  if (army && !p.rank)
    body +=
      "<p>每場重溫最後打贏嘅關卡。新關卡要單場出征。</p>";
  if (army && id === 1 && r.freight)
    body += "<p>首趟送貨，之後繼續運送普通官銀鏢。</p>";
  if(army&&playedArmy80(id))body+="<p>已親手通關 · 第 "+playedArmy80(id)+" 關</p>";
  if(army?!playedArmy80(id):!clearedRoom80(id))body+="<p>要先親手打贏呢個難度。連戰只重溫已過關卡。</p>";
  modal(
    "series",
    army ? "練兵場連戰" : "連刷副本",
    body,
    btn("返回", army ? "closePanel()" : "worldPanel('dungeons')") +
      btn(
        "開始" + (army ? "連戰" : "連刷"),
        "startSeries('" + kind + "'," + id + "," + numRounds + "," + pick + ")",
        true,
      ),
  );
}
async function startSeries(kind, id, total, bonus) {
  if(kind==="army"?!playedArmy80(id):!clearedRoom80(id))return toast("先親手打贏呢個難度，再返嚟連刷");
  if (kind === "dungeon") {
    if(p.r.run&&p.r.run.id===id&&p.r.run.hard!==p.r.hard)return toast("請先完成之前難度嘅副本");
    if (p.lv < dungeonLevel[id]) return;
    if (
      p.r.run &&
      p.r.run.id !== id &&
      !await ask80("連刷新副本會取代目前嘅房間進度。繼續？")
    )
      return;
    if (p.r.run?.id !== id) p.r.run = null;
  } else selectMode(id);
  series = {
    kind,
    id,
    total,
    bonus,
    count: 0,
    stop: false,
    initial: p.lv,
    initialKills: p.kills,
    cash: p.cash,
    gold: p.gold,
    gear: Array(grades.length - 3).fill(0),
    waiting: false,
    hard: p.r.hard,
  };
  advanceSeries();
}
function advanceSeries() {
  const s = series;
  if (!s) return;
  s.waiting = false;
  if (s.kind === "army") start();
  else dungeon(s.id, s.hard, !!p.r.run, true);
}
function terminateSeries() {
  series = null;
  $("seriesStop").hidden = true;
}
function haltSeries() {
  if (!series) return;
  series.stop = true;
  showSeries();
  toast("今場結算後會停止");
}
function showSeries() {
  $("seriesStop").hidden = series?.kind !== "army";
  if (series?.kind === "army")
    $("seriesStop").textContent = series.stop
      ? "今場後停"
      : "停止 " + (series.count + 1) + (series.total ? "/" + series.total : "");
}
function seriesComplete(win) {
  const s = series;
  if (!s) return;
  if (win) s.count++;
  wearBest();
  save();
  const army = s.kind === "army";
  s.waiting = win && !s.stop && (!s.total || s.count < s.total);
  const title = (army ? modes : dungeonNames)[s.id];
  let summary =
    "<center>" +
    title +
    " · 勝出 " +
    s.count +
    (s.total ? " / " + s.total : "") +
    " 場</center>" +
    row(
      "Lv." + s.initial + " → Lv." + p.lv,
      "斬敵 " + num(p.kills - s.initialKills),
    ) +
    row("銅錢 +" + num(p.cash - s.cash), "元寶 +" + num(p.gold - s.gold)) +
    row(
      "橙裝 " + s.gear[0] + "　赤裝 " + s.gear[1],
      "天命 " + s.gear[2] + "　聖曜 " + s.gear[3],
    ) +
    '<p id="seriesState">' +
    (s.waiting
      ? "兩秒後繼續，按下方按鈕可以停止"
      : win
        ? "已自動換裝及保存進度"
        : "挑戰失敗，已取得嘅戰利品全部保留") +
    "</p>";
  modal(
    army ? "end" : "pass",
    s.waiting ? "乘勝追擊" : win ? "連戰結算" : "重整旗鼓",
    summary,
    btn(army ? "回營" : "返村", army ? "home()" : "travel(0)") +
      (s.waiting
        ? btn("立即繼續", "advanceSeries()", true)
        : btn(
            "再來一輪",
            "startSeries('" +
              s.kind +
              "'," +
              s.id +
              "," +
              s.total +
              "," +
              s.bonus +
              ")",
            true,
          )),
    false,
  );
  if (!s.waiting) {
    terminateSeries();
    return;
  }
  const marker = $("seriesState");
  let remaining = 2,
    previous = performance.now();
  function count(now) {
    if (series !== s || !s.waiting || $("seriesState") !== marker) return;
    if (!document.hidden&&!window.fishing80)
      remaining -= Math.max(0, Math.min(0.15, (now - previous) / 1000));
    previous = now;
    if (remaining <= 0) return advanceSeries();
    marker.textContent =
      Math.ceil(remaining) +
      " 秒後繼續 · " +
      (army ? "回營" : "返村") +
      "即可停止";
    requestAnimationFrame(count);
  }
  requestAnimationFrame(count);
}
