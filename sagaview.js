"use strict";
function nightPicture(i, title = "", small = "") {
  return (
    '<div class="nightPicture" style="--scene:' +
    artURL("nightArt" + Math.floor(i / 2)) +
    ";--side:" +
    (i % 2 ? "100%" : "0%") +
    '">' +
    (title
      ? "<div><small>" + small + "</small><b>" + title + "</b></div>"
      : "") +
    "</div>"
  );
}
function nightPin() {
  const r = p.r,
    h = nightBook[r.sagaIndex];
  if (!h)
    return '<button onclick="nightPanel()"><b>◆ 長歌 · 終章</b><span>回顧結局　›</span></button>';
  const t = nightTask(),
    chosen = r.sagaTrail[h.i];
  return (
    '<button onclick="' +
    (!chosen || r.sagaCredit >= t[1] ? "nightPanel()" : "nightLead()") +
    '"><b>◆ 長歌 · ' +
    h.name +
    "</b><span>" +
    (!chosen
      ? "選擇行動"
      : r.sagaCredit >= t[1]
        ? "完成 · 領取獎勵"
        : nightTaskName(t, false) + "　" + r.sagaCredit + "/" + t[1]) +
    "　›</span></button>"
  );
}
function nightLink() {
  const r = p.r,
    h = nightBook[r.sagaIndex];
  return row(
    "<b>長歌 · " +
      (h ? "第 " + (h.i + 1) + " 章　" + h.name : nightEnds[r.sagaLast][0]) +
      "</b><br><small>" +
      (!nightOn()
        ? "完成十二章或升到 180 級開放續篇"
        : "十二盞燈 · " +
          r.lanternPower +
          " / 12　　已結局 " +
          r.sagaRuns +
          " 次") +
      "</small>",
    btn("長歌", "nightPanel()", !!nightOn()),
  );
}
function nightGo() {
  return p.r.sagaPinned && nightOn() ? nightPanel() : worldPanel("story");
}
function nightPanel() {
  const r = p.r,
    h = nightBook[r.sagaIndex];
  if (!h) return nightFinale(r.sagaLast);
  let name = "長歌 · 第 " + (h.i + 1) + " 章";
  let s =
    nightPicture(
      h.stage,
      h.name,
      h.speaker + "　·　" + watchStages[h.stage].name,
    ) +
    '<p class="nightStory">' +
    h.intro +
    "</p>";
  if (!nightOn()) {
    s += row(
      "完成《竹林失鏢》至《鳳火歸元》十二章，或者升到 180 級即可開啟。",
      btn("去練功", "trainingPanel()"),
    );
    modal(
      "nightLock",
      "續篇 · 長歌",
      s,
      btn("主線", "worldPanel('story')", true),
    );
    return;
  }
  let q = r.sagaTrail[h.i] - 1;
  if (q < 0) {
    s +=
      '<div class="nightChoice">' +
      h.choices
        .map((v, j) => {
          const [txt, c, k, n] = v;
          return (
            '<button style="--ink:' +
            nightPaths[c][3] +
            '" onclick="nightChoose(' +
            h.i +
            "," +
            j +
            ')"><small>' +
            nightPaths[c][0] +
            "</small><b>" +
            txt +
            "</b><span>" +
            nightTaskName(v.slice(2, -1)) +
            " × " +
            n +
            "</span></button>"
          );
        })
        .join("") +
      "</div><p>揀一條路就會接低呢一章嘅四步任務。第三步同章末對白會跟住你嘅選擇改變，二十四章嘅決定會影響結局。</p>" +
      row(
        "<b>今章足跡</b>　" +
          [h.a, h.b, h.d].map((t) => nightTaskName(t, false)).join(" → "),
        btn("路燈", "lanternPanel()"),
      );
    modal(
      "night",
      name,
      s,
      btn("第一部", "nightTrack(false)") +
        btn("紀事", "nightArchive()") +
        btn("守關", "watchPanel(" + h.stage + ",0)"),
    );
    return;
  }
  const choice = h.choices[q];
  const list = [h.a, h.b, choice.slice(2, -1), h.d],
    m = r.sagaStep,
    cur = list[m],
    done = r.sagaCredit >= cur[1],
    lv = taskThreshold(cur[0], cur[2]),
    a = nightReward(h.i, m);
  let rows = list
    .map((t, j) => {
      let t1 = j === m ? r.sagaCredit : j < m ? t[1] : 0;
      return (
        '<div class="nightTask ' +
        (j === m ? "current" : "") +
        '"><small>' +
        (j < m ? "✓" : j + 1) +
        "</small><span>" +
        nightTaskName(t) +
        "</span><b>" +
        t1 +
        " / " +
        t[1] +
        "</b></div>"
      );
    })
    .join("");
  s +=
    row(
      '<span style="color:' +
        nightPaths[choice[1]][3] +
        '">' +
        nightPaths[choice[1]][0] +
        "　·　" +
        choice[0] +
        "</span>",
      btn(
        r.sagaPinned ? "換返第一部" : "追蹤長歌",
        "nightTrack(" + !r.sagaPinned + ")",
      ),
    ) +
    rows +
    "<p>呢一步升 " +
    a.lv +
    " 級、元寶 " +
    a.gold +
    "、百鍊令 " +
    a.money +
    "、精鐵 " +
    a.ingot +
    "。</p>";
  if (!done && lv > p.lv)
    s += row(
      "Lv." + num(lv) + " 開放，仲差 " + num(lv - p.lv) + " 級。",
      btn("練功", "trainingPanel()"),
    );
  if (!done && cur[0] === "guildwar" && !r.clan)
    s += "<p>先加入家族同幫會，再揀一座城進攻或者演練。</p>";
  if (!done && cur[0] === "answer")
    s += "<p>正式卷同練習卷都計，每題答啱一次就加一。</p>";
  if (!done && cur[0] === "farmOrder")
    s += "<p>喺田莊種植同收割，到穀倉交貨。亦可以交五份金穗米補給鏢隊。</p>";
  if (!done && cur[0] === "watch")
    s += "<p>守關任揀難度。點軍師佈防可以自動，普通關亦計。</p>";
  if (!done && ["cart", "duel"].includes(cur[0]))
    s += "<p>去練兵場撳「出征」，可以揀自動迎戰。</p>";
  modal(
    "night",
    name,
    s,
    btn("紀事", "nightArchive()") +
      btn("路燈", "lanternPanel()") +
      btn(
        done
          ? m === 3
            ? "完成今章"
            : "領取獎勵"
          : lv > p.lv
            ? "開放條件"
            : "去做任務",
        done ? "nightSettle(" + h.i + "," + m + ")" : "nightLead()",
        true,
      ),
  );
}
function lanternPanel() {
  const r = p.r,
    n = r.lanternPower,
    points = nightVotes();
  const intro = nightPicture(
    n ? Math.min(11, n - 1) : 0,
    n + " / 12　路燈",
    "長歌　·　" + num(r.sagaRuns) + " 次結局",
  );
  let s =
    intro +
    "<p>每兩章點亮一盞路燈。揀一種燈火用，換燈免費。已經點著嘅燈會保留，轉生同重讀都唔會熄。</p>" +
    nightPaths
      .map(([path, name, tip, c], j) =>
        row(
          '<b style="color:' +
            c +
            '">' +
            name +
            "　·　" +
            path +
            " " +
            points[j] +
            " 次</b><br><small>" +
            tip +
            "</small>",
          btn(
            j + 1 === r.lantern ? "已燃亮" : "點燈",
            "chooseLantern(" + (j + 1) + ")",
            false,
            j + 1 === r.lantern || !n,
          ),
        ),
      )
      .join("") +
    "<p>結局跟今次二十四章選得最多嘅路。兩邊一樣就睇最後一次揀邊邊，三邊各揀八次就會開第四個結局。換燈火唔影響選擇紀錄。</p>";
  modal(
    "lantern",
    "十二盞燈",
    s,
    btn("紀事", "nightArchive()") + btn("長歌", "nightPanel()", true),
  );
}
function chooseLantern(id) {
  const r = p.r;
  if (!nightPaths[id - 1] || !r.lanternPower) return;
  let v = W.hero ? W.hero.hp / worldStats().hp : 1;
  r.lantern = id;
  if (W.hero && mirrorAllowed()) {
    W.stats = worldStats();
    W.hero.hp = W.stats.hp * clamp(v, 0, 1);
  }
  save();
  lanternPanel();
}
function nightArchive(tab = 0) {
  const r = p.r,
    a = nightVotes();
  let s =
    '<div class="atlasIntro">完成 ' +
    r.sagaIndex +
    " / 24 章　·　護鄉 " +
    a[0] +
    "　出陣 " +
    a[1] +
    "　查證 " +
    a[2] +
    "</div>" +
    atlasTabs(["渡口", "破陣", "追燈", "結局"], tab, "nightArchive");
  if (tab < 3) {
    s += nightBook
      .slice(tab * 8, tab * 8 + 8)
      .map((h) => {
        const n = r.sagaLegend[h.i],
          open = !!n,
          now = r.sagaIndex === h.i;
        return row(
          h.i +
            1 +
            "　<b>" +
            h.name +
            "</b><br><small>" +
            h.speaker +
            "　·　分支 " +
            (Number(!!(n & 1)) + Number(!!(n & 2))) +
            " / 2</small>",
          (now ? btn("當前", "nightPanel()", true) : "") +
            (open
              ? btn("回顧", "nightRecall(" + h.i + ")")
              : !now
                ? "未到達"
                : ""),
        );
      })
      .join("");
  } else
    s += nightEnds
      .map(([name, desc, reward], i) =>
        row(
          r.sagaEnds[i]
            ? name + "　·　" + reward
            : "未開放　·　" + (nightPaths[i]?.[0] || "平衡"),
          btn(
            r.sagaEnds[i] ? "重溫" : "未解鎖",
            "nightFinale(" + i + ")",
            false,
            !r.sagaEnds[i],
          ),
        ),
      )
      .join("");
  modal(
    "nightArchive",
    "長歌紀事",
    s,
    btn("第一部", "nightTrack(false)") +
      btn("路燈", "lanternPanel()") +
      btn("長歌", "nightPanel()", true),
  );
}
function nightRecall(i) {
  const h = nightBook[i],
    r = p.r;
  if (!h || !r.sagaLegend[i]) return;
  const s =
    nightPicture(h.stage, h.name, h.speaker) +
    '<p class="nightStory">' +
    h.intro +
    "</p>" +
    h.choices
      .map(
        (v, j) =>
          "<h3>" +
          v[0] +
          "</h3><p>" +
          (r.sagaLegend[i] & (1 << j)
            ? v.at(-1)
            : "另一條路 · 再讀時可以選擇。") +
          "</p>",
      )
      .join("") +
    "<p>" +
    h.end +
    "</p>";
  modal(
    "recall",
    h.name,
    s,
    btn("紀事", "nightArchive(" + Math.floor(i / 8) + ")") +
      btn("長歌", "nightPanel()", true),
  );
}
function nightFinale(i) {
  const r = p.r;
  if (!r.sagaEnds[i]) return;
  const [name, txt, reward] = nightEnds[i];
  const s =
    nightPicture(12 + i, name, "長歌結局 · " + (i + 1) + " / 4") +
    '<p class="nightStory">' +
    txt +
    "</p>" +
    row("紀念稱號 · " + reward, "達成 " + r.sagaEnds[i] + " 次") +
    "<p>每次新結局自動收好寶石 80 粒、軍餉 100、月華 12。之後可以繼續去星海、十國王都、山海獵場探索。重新出發可以揀另一條路，路燈同曾經睇過嘅結局會留喺紀事。</p>";
  modal(
    "finale",
    name,
    s,
    btn("紀事", "nightArchive(3)") +
      (r.sagaIndex === 24 ? btn("重新出發", "nightNew()") : "") +
      btn("睇新地圖", "roadmap()", true),
  );
}
async function nightNew() {
  const r = p.r;
  if (
    menu !== "finale" ||
    r.sagaIndex !== 24 ||
    !await ask80("保留戰利品、路燈同紀事，由長歌第一章再出發？")
  )
    return;
  r.sagaIndex = r.sagaStep = r.sagaCredit = 0;
  r.sagaTrail.fill(0);
  r.sagaPinned = true;
  save();
  nightPanel();
}
