"use strict";
function labFinish(success) {
  const v = W.lab;
  if (!v || v.done) return;
  v.done = true;
  W.clear = true;
  W.enemy = W.target = W.to = null;
  keys.clear();
  const r = p.r,
    q = v.q,
    i = q.i,
    final = v.room === 5,
    t = Math.ceil(v.at);
  $("counter").hidden = true;
  let body =
    labBanner(i) +
    row(
      "第 " + (v.room + 1) + " 室 · " + t + " 秒",
      "擊敗 " + v.kills + "　受招 " + v.hits,
    );
  if (v.trial) {
    return modal(
      "labPractice",
      success ? "試行成功" : "試行失利",
      body +
        row("練習唔扣藥品，亦唔會派獎勵", "寶匣 " + v.loot) +
        "<p>" +
        (final ? q.hint : labScenes[v.task][1]) +
        "</p>",
      btn("返回", "labExit(" + i + ")") +
        btn(
          "再試",
          "labEnter(" + i + "," + v.tier + "," + v.room + ",true)",
          true,
        ),
      false,
    );
  }
  if (!success) {
    r.labDeaths++;
    r.labHP = 1000;
    save();
    return modal(
      "labLost",
      v.at >= v.time ? "燈油耗盡" : "力戰倒下",
      body +
        "<p>已完成嘅房間、之前攞到嘅寶匣同祝福全部保留。呢間房會重置，下一次由滿血開始。</p><p>" +
        (final ? q.hint : labScenes[v.task][1]) +
        "</p>",
      btn("暫離", "labExit(" + i + ")") + btn("再戰", "labContinue()", true),
      false,
    );
  }
  if (r.labSeed !== v.seed || r.labChoice || r.labRoom !== v.room)
    return labExit(i);
  const chests = v.loot + v.route + (v.tide === 3 ? 1 : 0);
  r.labCache += chests;
  r.labTime += t;
  r.labHP = clamp(Math.round((1000 * W.hero.hp) / W.stats.hp), 350, 1000);
  const level = final ? 6 + 1.35 * v.tier : 1.16 + 0.22 * (v.route + v.tier);
  const dust = final ? 12 + 7 * v.tier : 2 + v.route;
  const money = Math.round(
    (final ? 2990 : 420) * p.lv * (1 + 0.33 * v.tier + 0.18 * v.route),
  );
  const gold = final ? 115 + 42 * v.tier : 10 + 5 * v.route;
  const kills = v.kills + Number(final);
  r.labSoul += dust;
  p.kills += kills;
  r.labHunt += kills;
  r.mastery[r.job] += kills;
  p.cash += money;
  p.gold += gold;
  experience(need() * level);
  record("labRoom");
  body +=
    row(
      "銅錢 +" + num(money) + "　元寶 +" + gold,
      "經驗約 " + +(level * (p.r.quickCampaign ? 2 : 1)).toFixed(2) + " 級",
    ) + row("燈髓 +" + dust, "寶匣 +" + chests + "　·　共 " + num(r.labCache));
  if (!final) {
    r.labChoice = true;
    save();
    tone(469, 1290, 0.26);
    return modal(
      "labRest",
      "第 " + (v.room + 1) + " 室 · 平安過關",
      body + "<p>揀下一條路線同祝福。寶匣留到打贏宮主先會一齊開。</p>",
      btn("返村休息", "labExit()") + btn("揀路線", "labFork()", true),
      false,
    );
  }
  const first = !r.labWins[i],
    today = r.labDates[i] !== r.day;
  const loot = r.labCache + r.labBless[7] + (today ? 4 : 0);
  const stamp = 1 + v.tier + (first ? 2 : 0);
  const old = r.labQuick[i];
  const mastery = (!v.hits ? 1 : 0) + (!r.labDeaths ? 1 : 0);
  const souls = loot * 2 + mastery * 3;
  r.labRun++;
  r.labChest += loot;
  r.labSoul += souls;
  r.labMarks += stamp;
  r.labUnique += Number(first);
  r.labWins[i]++;
  r.labGrade[i] |= 1 << v.tier;
  r.labQuick[i] = old ? Math.min(old, r.labTime) : r.labTime;
  r.labDates[i] = r.day;
  if (today) r.labToday++;
  r.orderMoney += loot;
  r.orderLifetime += loot;
  r.warCash += loot;
  const items = [{ ...drop(q.g), i: q.j }];
  if (first || loot >= 18) items.push({ ...drop(q.g), i: q.j });
  if (loot >= 26 || v.tier > 0) items.push({ ...drop(q.g), i: q.j });
  if (v.tier === 2) items.push({ ...drop(q.g), i: q.j });
  if (v.spiral) {
    const alt = underworld[spiralPair(v.spiral)[1]],
      bonus = 60 + 40 * v.tier;
    items.push({ ...drop(alt.g), i: alt.j });
    r.spiralFloor = v.spiral;
    r.spiral = false;
    r.spiralDust += bonus;
    r.spiralBest[v.tier] = Math.max(r.spiralBest[v.tier], v.spiral);
    body += row(
      "幻宮 " + v.spiral + " 層 · " + alt.relic,
      "龍息額外 +" + bonus,
    );
  }
  r.labSeed = 0;
  r.labRoom = 0;
  r.labChoice = false;
  r.labCache = 0;
  record("lab");
  for (let g of items) {
    g.l = p.lv;
    addLoot(g, 450 + i);
  }
  if (r.autoEquip) wearBest();
  body +=
    '<div class="grid">' +
    items.map((g) => item(g, "", gearTitle(g))).join("") +
    "</div>" +
    row(
      "開匣 " + loot + (today ? "　·　包括今日首勝四匣" : ""),
      "燈髓 +" + souls + "　地宮印 +" + stamp,
    ) +
    row(
      "百鍊令 +" + loot + "　軍餉 +" + loot,
      "全程 " + r.labTime + " 秒　最快 " + r.labQuick[i] + " 秒",
    ) +
    "<p>" +
    q.story +
    "</p>";
  let next = underworld[i + 1];
  if (next && first)
    body +=
      "<p>下一宮　Lv." +
      num(next.lv) +
      "　·　" +
      next.name +
      "　" +
      next.boss +
      "　" +
      next.relic +
      "</p>";
  save();
  tone(586, 1810, 0.58);
  modal(
    "labWon",
    first ? "首破 · " + q.name : "地宮凱旋",
    body,
    btn("返村", "labExit()") +
      btn("睇裝備", "labExit();labItemPage(" + i + ")") +
      (r.labUnique === 12 && (v.spiral || first)
        ? btn(
            v.spiral ? "下一層" : "開幻宮",
            "labExit();spiralPage(" + v.tier + ")",
            true,
          )
        : btn(
            next ? "下一宮" : "再闖",
            "labExit(" + (next ? i + 1 : i) + ")",
            true,
          )),
    false,
  );
}
function labFork() {
  const r = p.r;
  if (!r.labSeed || !r.labChoice) return;
  const i = r.labIndex,
    q = underworld[i],
    n = r.labRoom + 1,
    options = labOffers();
  let body =
    labBanner(i) +
    row(
      "下一站 · 第 " + (n + 1) + " 室",
      "寶匣 " + r.labCache + "　氣血 " + Math.round(r.labHP / 10) + "%",
    ) +
    "<p>每次揀一條路，會同時獲得嗰條路嘅祝福。過完呢座地宮先會清空祝福。每隻寶匣開到兩份燈髓、一枚百鍊令同一份軍餉。</p>" +
    options
      .map((a, j) => {
        const next =
          n === 5 ? q.boss : labScenes[labPlan(r.labSeed, i, n, j)][0];
        return (
          '<div class="labChoice"><div><b style="color:' +
          labBoon[a][2] +
          '">' +
          labBoon[a][0] +
          "　·　" +
          next +
          "</b><br>" +
          labBoon[a][1] +
          "<br><small>" +
          labRoutes[j][1] +
          "</small></div>" +
          btn(labRoutes[j][0], "labSelect(" + n + "," + j + ")", j === 0) +
          "</div>"
        );
      })
      .join("") +
    labBoonList(r.labBless);
  modal(
    "labFork",
    "岔路 · 選擇祝福",
    body,
    btn("稍後再揀", "labExit(" + i + ")"),
    false,
  );
}
function labSelect(n, k) {
  const r = p.r;
  if (
    !r.labSeed ||
    !r.labChoice ||
    n !== r.labRoom + 1 ||
    !Number.isInteger(k) ||
    k < 0 ||
    k > 2
  )
    return;
  const a = labOffers()[k];
  r.labBless[a]++;
  r.labPath[n - 1] = k + 1;
  r.labRoom = n;
  r.labChoice = false;
  if (!k) r.labHP = 1000;
  save();
  labContinue();
}
function labExit(i = -1) {
  const v = W.lab,
    r = p.r;
  if (v) {
    const l = v.last;
    Object.assign(r, l);
    travel(canReach(l.zone) ? l.zone : 0, true);
    r.afk = !!(r.zone && l.afk);
    saveWorld();
  } else closePanel();
  if (i >= 0) labDetail(i);
}
function labRestart() {
  const r = p.r;
  if (!r.labSeed || menu !== "labInfo") return;
  modal(
    "labRestart",
    "放棄今次地宮？",
    "<p>已經收到手嘅燈髓、經驗同錢會保留。未開嘅 " +
      r.labCache +
      " 隻寶匣、祝福同今次路線會清空。</p>",
    btn("保留進度", "labDetail(" + r.labIndex + ")", true) +
      btn("確定放棄", "labReset()"),
  );
}
function labReset() {
  const r = p.r;
  if (menu !== "labRestart" || !r.labSeed) return;
  r.spiral = false;
  r.labSeed = r.labCache = r.labRoom = 0;
  r.labChoice = false;
  save();
  labPanel();
}
