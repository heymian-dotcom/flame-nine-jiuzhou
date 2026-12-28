"use strict";
const omens = [
  ["七星連珠", "幻境內所有技能冷卻減半。首領由雙將守護。", "sky", "tower", 4],
  ["毒霧迷林", "每四秒毒霧扣血，採集靈草可淨化並回血。", "marsh", "herb", 8],
  ["虎賁出山", "獸群移速加倍。近戰擊殺回復氣血。", "meadow", "elite", 8],
  ["天火燎原", "連環落石追蹤你企過嘅位置，保持移動。", "ruins", "raid", 1],
  ["冰封古城", "冰霜令你移動減慢，擊殺敵人可短暫解除。", "ice", "cart", 2],
  ["帝陵再臨", "精英倒下後分裂成兩隻骷髏兵。", "crypt", "dungeon", 2],
  ["龍影同行", "靈龍助戰。敵方召喚師會不斷派出援軍。", "sky", "guild", 1],
];
const rites = [
  "疾行虎群",
  "亡魂分裂",
  "隕石追擊",
  "劇毒瘴氣",
  "霜凍緩速",
  "鳳凰復燃",
];
const sign = () => new Date().getDay();
function openOmen() {
  today();
  let r = p.r,
    i = sign(),
    [title, desc, , task, n] = omens[i],
    done = r.omenDay === r.day;
  modal(
    "omen",
    "七曜試煉",
    "<h3>今日 · " +
      title +
      "</h3><p>" +
      desc +
      "<br>擊破三波敵軍，再迎戰首領。</p>" +
      row(
        "額外目標 · " +
          objectives[task] +
          " " +
          Math.min(n, r.today[task] || 0) +
          " / " +
          n,
        btn("前往", "seek('" + task + "')"),
      ) +
      "<p>每日首次通關獲得星印 ×3。完成額外目標再領星印 ×2。</p>" +
      row(
        "星印　" + r.tokens + "　·　累計通關 " + r.omenWins,
        btn(
          "領目標獎勵",
          "bonusOmen()",
          true,
          !done || !(r.today[task] >= n) || r.bonusDay === r.day,
        ),
      ) +
      "<h3>星印商店</h3>" +
      row(
        "自選部位天命裝 · 20 星印",
        btn("選擇", "omenStore()", false, r.tokens < 20),
      ) +
      row(
        "全身攻血 +2% · 4 星印　已升 " + r.bless + " 級",
        btn("祈福", "bless()", false, r.tokens < 4),
      ) +
      "<h3>一週輪替</h3>" +
      omens
        .map(
          ([name], j) =>
            "週" +
            "日一二三四五六"[j] +
            "　" +
            name +
            (i === j ? "　◆ 今日" : ""),
        )
        .join("<br>"),
    btn("每日行程", "worldPanel('day')") +
      btn(done ? "再次挑戰" : "進入幻境", "startOmen()", true),
  );
}
function startOmen() {
  let i = sign();
  newMap("omen", omens[i][0], omens[i][2], 72+12*i);
  W.sign = i;
  W.round = 0;
  p.r.afk = true;
  W.ritual = [-1, 3, 0, 2, 4, 1, 6][i];
  if (W.ritual === 3)
    for (let j = 0; j < 6; j++)
      node("herb", rand(500, 1800), rand(410, 880), "解毒草");
  omenWave();
}
function omenWave() {
  W.round++;
  let final = W.round === 4;
  announce(final ? "星君降臨" : "星陣 · 第 " + W.round + " 波");
  let count = final ? 4 : 12 + W.round * 3;
  for (let i = 0; i < count; i++) packEnemy(i, count, i % 4 === 0);
  if (final) {
    spawn(1500, 510, W.sign % 6, true, true, 2.6);
    if (!W.sign) spawn(810, 720, 4, true, true, 1.35);
  }
}
function bonusOmen() {
  let r = p.r,
    [, , , k, n] = omens[sign()];
  if (r.omenDay !== r.day || r.bonusDay === r.day || !(r.today[k] >= n)) return;
  r.bonusDay = r.day;
  r.tokens += 2;
  save();
  openOmen();
}
function omenStore() {
  modal(
    "store",
    "天命裝 · 20 星印",
    '<div class="many">' +
      slots.map((name, i) => btn(name, "omenPurchase(" + i + ")")).join("") +
      "</div>",
    btn("返回", "openOmen()"),
  );
}
function omenPurchase(i) {
  if (p.r.tokens < 20) return;
  p.r.tokens -= 20;
  let item = drop(5);
  item.i = i;
  addLoot(item);
  save();
  panel("bag");
}
function bless() {
  if(p.r.bless>=30)return toast('祈福加成已達六成');
  if (p.r.tokens < 4) return;
  p.r.tokens -= 4;
  p.r.bless++;
  save();
  openOmen();
}
function rituals(dt) {
  if (W.ritual === undefined) return;
  W.chillFree -= dt;
  if (W.elapsed < W.ritualNext) return;
  let h = W.hero;
  if (W.ritual === 2) {
    W.ritualNext = W.elapsed + 4.8;
    for (let i = 0; i < 3; i++)
      W.warnings.push({
        x: h.x + (i - 1) * 180,
        y: h.y + (i - 1) * 90,
        t: 1.6 + i * 0.52,
        r: 124,
        shape: 0,
        source: { alive: true, atk:region80(W.lv).hp*.042 },
      });
  }
  if (W.ritual === 3) {
    W.ritualNext = W.elapsed + 4;
    if (W.chillFree <= 0) hurt(W.stats.hp * 0.081);
  }
  if (W.ritual === 6) {
    W.ritualNext = W.elapsed + 7;
    for (let i = 0; i < 3; i++) packEnemy(i, 3);
  }
}
function ritualDeath(m) {
  if (W.ritual === 0 && distance(W.hero, m) < 155)
    W.hero.hp = Math.min(W.stats.hp, W.hero.hp + W.stats.hp * 0.075);
  if (W.ritual === 1 && m.elite && !m.boss) {
    for (let i = 0; i < 2; i++)
      spawn(m.x + rand(-40, 40), m.y + rand(-50, 50), 3, false, false, 0.74);
  }
  if (W.ritual === 4) W.chillFree = 3;
  if (W.ritual === 5 && m.boss && !W.rekindled) {
    W.rekindled = true;
    let a = spawn(1152, 520, 5, true, true, 1.25);
    a.name = "浴火鳳凰";
    note("鳳凰復燃！");
  }
}
function dailyReady(i) {
  let r = p.r;
  if (r.claimed.includes(i)) return false;
  if (i < 16) {
    let [k, n] = dailyList[i];
    return r.today[k] >= n;
  }
  if (i < 19)
    return r.claimed.filter((t) => t < 16).length >= [4, 8, 12][i - 16];
  return r.dailyMinutes >= [30, 60, 120, 180][i - 19];
}
function collectAll() {
  today();
  let gained = 0;
  for (let i = 0; i <= 22; i++)
    if (dailyReady(i)) {
      claimDay(i, true);
      gained++;
    }
  toast(gained ? "已領取 " + gained + " 份每日獎勵" : "暫時未有可領取獎勵");
  worldPanel("day");
}
function checkpointCount() {
  const r = p.r;
  return [
    r.run,
    r.expRoute || r.expPick || r.expStage,
    r.siegePart,
    r.freight,
    tradeDue(),
    r.labSeed,
    r.eastSeed && !r.eastNew80 && !r.eastCleared,
    r.huntNext,
    ...r.outCamps,
    r.sagaTrail[r.sagaIndex],
    r.oathQuest,
    r.drillType,
    mailBalance(),
    voyageHeld(),
    examHeld(),
    r.mandateActive,
    r.capitalStart,
    r.routeSeed,
    ...r.palaceSeed,
    r.decision,
    r.client,
  ].filter(Boolean).length;
}
function journal() {
  today();
  const r = p.r,
    story = currentStory(),
    letter = readLetter();
  const todayTime = Math.floor(r.dailyMinutes);
  const next = [30, 60, 120, 180].find((t) => todayTime < t);
  let body =
    '<div class="marchScene" style="--scene:var(--' +
    zones[r.zone][2] +
    ",url(" +
    zones[r.zone][2] +
    '.webp))"><small>' +
    p.name +
    " · Lv." +
    p.lv +
    "　｜　累計 " +
    Math.floor(r.minutes / 60) +
    " 小時 " +
    Math.floor(r.minutes % 60) +
    " 分鐘</small><b>今日遊玩 " +
    num(todayTime) +
    " 分鐘</b><span>" +
    (next
      ? "再玩 " + (next - todayTime) + " 分鐘就可以領下一個時間寶箱。"
      : "今日時間寶箱已經全部開放。") +
    "</span></div>";
  body += planStrip();
  if (checkpointCount()) {
    body += "<h3>繼續上次進度</h3>" + otherProgress();
    if (r.run)
      body += row(
        dungeonNames[r.run.id] + " · 第 " + (r.run.room + 1) + " 室",
        btn("繼續副本", "dungeon(0,0,true)", true),
      );
    if (r.expRoute || r.expPick || r.expStage)
      body += row(
        "山河遠征 · 第 " +
          (r.expStage + 1) +
          " 關" +
          (r.expPick ? "　待揀戰策" : "　第 " + (r.expWave + 1) + " 波"),
        btn("繼續遠征", "marchPanel()"),
      );
    if (r.siegePart)
      body += row(
        siegeName() +
          " · 第 " +
          (r.siegePart + 1) +
          " 段 " +
          siegeParts[r.siegePart][0],
        btn("繼續會戰", "siegePanel()"),
      );
    if (r.freight)
      body += row(
        goods[r.freight - 1] + " · 送到" + buyers[r.freight - 1],
        btn("繼續跑商", "market()"),
      );
    if (r.decision)
      body += row(
        "家書 · " + letter.name + " · 第 " + (r.paperTask + 1) + " 步",
        btn("睇信", "paperPanel()"),
      );
    if (r.client)
      body += row(
        "村民 · " + townsfolk[r.client - 1][0] + "嘅委託",
        btn("追蹤", "followErrand()"),
      );
  }
  body += "<h3>今日可以做啲乜</h3>" + currentNotices();
  function suggest(title, desc, action, fn) {
    body += row(
      "<b>" + title + "</b><br><small>" + desc + "</small>",
      btn(action, fn),
    );
  }
  if (estateReady() || !r.handwork.every(Boolean))
    suggest(
      "桃溪別院",
      estateReady()
        ? "有差事可以交，返去睇吓。"
        : "搵村民幫手採集，你可以繼續做任務。",
      "返別院",
      "estatePanel()",
    );
  if (r.sagaPinned && nightOn()) body += nightLink();
  else if (p.lv < story.lv)
    suggest(
      "練到 Lv." + story.lv + " 開下一章",
      "目前推薦 · " + zones[levelZone()][0],
      "去練功",
      "trainingPanel()",
    );
  else
    suggest(
      "主線 · " + story.title,
      objectives[story.kind] +
        " " +
        r.progress +
        " / " +
        story.goal +
        "　·　每步有橙裝或以上",
      r.progress === story.goal ? "領賞" : "追蹤",
      "claimStory()",
    );
  if (!r.decision && p.lv >= letter.lv)
    suggest(
      "家書 · " + letter.name,
      "幫" + townsfolk[letter.npc][0] + "作個選擇，揀今次嘅故事分支。",
      "拆信",
      "paperPanel()",
    );
  const boss = zones.findLastIndex(
    (z, i) => i > 0 && canReach(i) && r.bossTime[i] <= Date.now(),
  );
  if (boss > 0)
    suggest(
      "追捕 · " + worldBoss(boss),
      zones[boss][0] +
        "　·　" +
        (boss >= 15
          ? (boss >= 45
              ? "山海珍器 · "
              : boss >= 21
                ? "探索四域 · "
                : "收集界印打造") + horizonSource(boss)
          : "掉橙裝、赤晶同藏寶圖"),
      "出發",
      "seek('boss'," + boss + ")",
    );
  const trial = demonBook.findLastIndex(
    (entry, i) => p.lv >= entry[1] && r.trialDay[i] !== r.day,
  );
  if (trial >= 0)
    suggest(
      "封魔 · " + demonBook[trial][0],
      "今日未過關，首勝額外兩根翎羽。",
      "討伐",
      "sanctumDetail(" + trial + ")",
    );
  if (r.omenDay !== r.day || r.bonusDay !== r.day)
    suggest(
      omens[sign()][0],
      r.omenDay !== r.day ? "今日首勝有三個星印。" : "額外目標再領兩個星印。",
      "七曜試煉",
      "openOmen()",
    );
  if (!r.today.cup || r.leagueMonday !== leagueDate().monday)
    suggest(
      "家族奪璽",
      "同隊友搶玉璽，今日首場送戰綢。",
      "睇聯賽",
      "familyPanel()",
    );
  if (!r.today.cart && !r.freight)
    suggest("護送皇鏢", "入貨賺差價，押鏢交貨。", "睇商路", "market()");
  if (!r.today.war)
    suggest(
      "九州國戰",
      "帶兵去" + cities[(p.stage - 1) % 9] + "，升級同賺軍功。",
      "練兵場",
      "camp(0)",
    );
  body += "<h3>最近七個遊玩日</h3>";
  let days = [...dayRecord(), ...r.recentDays];
  for (let i = 0; i < 56; i += 8) {
    const [d, m, lv, k, b, run, war, cart] = days.slice(i, i + 8);
    if (!d) continue;
    body += row(
      "<b>" +
        (Math.floor(d / 100) % 100) +
        " 月 " +
        (d % 100) +
        " 日　" +
        m +
        " 分鐘</b>　Lv." +
        lv +
        "<br><small>野怪 " +
        num(k) +
        " · 首領 " +
        b +
        " · 副本 " +
        run +
        "</small>",
      "國戰 " + war + "<br>運鏢 " + cart,
    );
  }
  body +=
    "<p>時間寶箱喺每日行程領取。每晚本地午夜更新，未交嘅主線任務、家書同未完成嘅副本進度會保留。</p>";
  modal(
    "journal",
    "九州行紀",
    body,
    btn("每日行程", "worldPanel('day')") +
      btn("連續練功", "trainingPanel()") +
      btn("一鍵領賞", "collectAll()", true),
  );
}
