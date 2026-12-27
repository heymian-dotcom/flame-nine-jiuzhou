"use strict";
function hallStatus() {
  const v = W.hall;
  if (!v) return "";
  if (v.kin) return kinStatus(v);
  if (v.warning)
    return v.general ? cityBook[v.warning.i].move : palaces[v.i].cast;
  let alive = W.mobs.filter((m) => m.alive).length;
  return [
    "伏兵 " + v.wave + " / 4　餘 " + alive,
    "鏢程 " +
      Math.floor(100 * clamp(((v.ward?.x || 421) - 421) / 1399, 0, 1)) +
      "%",
    "宮燈 " + v.marks.filter((m) => m.value >= 1).length + " / 4",
    alive === 1
      ? "復生 " + Math.max(0, v.shift).toFixed(1) + " 秒"
      : "雙璧未破",
    "截獲 " + v.saved + " / 3　逃走 " + v.lost,
    "守龕 " + Math.max(0, Math.ceil(36 - v.timer)) + " 秒",
    W.mobs.some((m) => m.alive && m.structure)
      ? "結界碑 " + W.mobs.filter((m) => m.alive && m.structure).length + " 座"
      : "擊殺隊長",
    (v.carry ? "送返中央" : "取寶") + " " + v.saved + " / 3",
    "破招 " + v.success + "　失誤 " + v.stumble,
  ][v.mode];
}
function hallHud() {
  const v = W.hall;
  if (!v || v.closed) return;
  if (v.kin) return kinHud(v);
  let a = v.warning,
    b = a
      ? a.tip
      : v.general
        ? (v.trial ? "試戰 · " : "") +
          cityBook[v.i].boss +
          "　" +
          (v.cycle < 3 ? "留意下一招" : "全力追擊")
        : palaceRooms[v.mode][1],
    c = a
      ? (a.limit - a.t).toFixed(1) + " 秒"
      : Math.max(0, Math.ceil(v.time - v.timer)) + " 秒";
  const keysNow = v.general
    ? generalKeys(a || {})
    : a?.beats
      ? ["Q 左鼓", "E 右鼓", v.i === 4 ? "R 敲鐘" : "R 合擊"]
      : ["Q 輕功", "E 護盾", "R 雷擊"];
  $("counter").classList.toggle("castNow", !!a);
  setWorld(
    "counter",
    "<strong>" +
      b +
      '</strong><div class="chargeTrack"><i style="width:' +
      Math.max(0, Math.floor((a ? 1 - a.f : 1 - v.timer / v.time) * 100)) +
      '%"></i></div><div class="farStatus">' +
      (v.ward
        ? "耐久 " + Math.max(0, Math.ceil((v.ward.hp / v.ward.max) * 100)) + "%"
        : hallStatus()) +
      "　·　" +
      c +
      '</div><div class="counterChoices">' +
      keysNow
        .map((s, k) => {
          let disabled = v.general
            ? !generalUses(a, k) && v.ready[k] > 0
            : a?.beats
              ? v.i === 4 && k !== 2
              : v.ready[k] > 0;
          return (
            '<button class="' +
            (a?.canTry && k === a.need && !(v.general && v.tier && a.i === 8)
              ? "answer"
              : "") +
            '" onclick="hallAction(' +
            k +
            ')" ' +
            (disabled ? "disabled" : "") +
            ">" +
            (disabled && (!a?.beats || v.general)
              ? Math.ceil(v.ready[k]) + " 秒"
              : s) +
            "</button>"
          );
        })
        .join("") +
      "</div>",
  );
}
function hallGuide() {
  const v = W.hall;
  if (!v) return;
  if (v.kin) return kinHelp(v);
  if (v.general) return generalGuide();
  const pdesc = palaceRooms[v.mode];
  modal(
    "hallGuide",
    palaces[v.i].name,
    hallBook(v.i) +
      "<h3>" +
      pdesc[0] +
      "</h3><p>" +
      pdesc[1] +
      "<br>" +
      (v.mode === 8 ? palaces[v.i].hint : "") +
      "</p>" +
      "<p>Q 輕功移去目標。精銳、煉獄遇到真珠、分身同酒盞，要先撳地面揀落腳位。E 盾可以保護自己同修理藥車、神龕。R 雷擊會攻擊附近敵人。聽到鐘聲、鼓令時，按鍵會轉成敲鐘或打鼓。</p>" +
      "<p>普通開自動可以幫你處理機關。精銳同煉獄要自己走位。中途離開會保留上次過關進度，今室由頭再打。</p>",
    btn("暫離", "exitHall(true)") + btn("繼續", "closePanel()", true),
  );
}
function hallDraw() {
  const v = W.hall;
  if (!v) return;
  if (v.kin) return paintKin(v);
  if (v.warning) hallWarnArt(v);
  let a = hallPoint();
  if (!v.warning && a) hallArrow(a);
  if (v.mode === 1 || v.mode === 5) {
    const q = v.ward;
    oval(q.x, q.y, 145, 112, "#47ffd725", "#8cffdc", 2.5);
    if (v.mode === 1) {
      if (cartImage.naturalWidth)
        c.drawImage(cartImage, q.x - 89, q.y - 102, 178, 115);
    } else tile("emblems", 3, q.x, q.y + 13, 122);
    textW(
      (v.mode === 1 ? "藥車" : "神龕") +
        " " +
        Math.max(0, Math.ceil((100 * q.hp) / q.max)) +
        "%",
      q.x,
      q.y - 130,
      20,
      "#94f7ff",
    );
    meter(q.x, q.y - 117, q.hp / q.max, 126, "#8affc4");
  }
  if (v.mode === 2) {
    for (let q of v.marks) {
      hallWordSpot(
        q,
        q.value >= 1
          ? "已亮"
          : q === a
            ? "點燈 " + Math.floor(q.value * 100) + "%"
            : "未開",
        q.value >= 1 ? "#ffe887" : q === a ? "#7cf4da" : "#ecccad",
        109,
        q === a,
      );
      if (q.value >= 1) fxStill(q.x, q.y - 8);
    }
  }
  if (v.mode === 4)
    for (let m of W.mobs)
      if (m.alive) hallWordSpot(m.finish, "出口", "#ff907a", 52);
  if (v.mode === 7) {
    for (let q of v.marks)
      if (q.value < 1) {
        hallWordSpot(q, "寶藏", a === q ? "#94ffe7" : "#e9c993", 92, a === q);
        tile("emblems", 7, q.x, q.y - 7, 69);
      }
    hallWordSpot({ x: 1152, y: 668 }, "金庫", "#ffe694", 96, !!v.carry);
    if (v.carry) tile("emblems", 7, W.hero.x + 51, W.hero.y - 61, 52);
  }
  if (v.boss?.alive && v.stop > 0)
    oval(v.boss.x, v.boss.y, 120, 91, "#ffe85a39", "#ffd65e", 3);
  if (v.mode === 6 && W.mobs.some((m) => m.alive && m.structure)) {
    for (let m of W.mobs)
      if (m.alive && m.structure) {
        c.strokeStyle = "#ffc677b6";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(m.x, m.y - 52);
        c.lineTo(v.boss.x, v.boss.y - 53);
        c.stroke();
      }
  }
}
function drawHallEnemy(m, size) {
  if (W.hall.kin) return paintKinEnemy(m, size);
  if (m.structure) {
    tile("emblems", 3, 0, 0, size);
    return;
  }
  if (W.hall.general) {
    const t = cityBook[W.hall.warning?.i ?? W.hall.i];
    return tile(
      (m.hallType === "master" ? "sovereign" : "soldiers") + t.group,
      t.j,
      0,
      0,
      m.hallType === "master" ? size * 1.31 : size,
      m.face > 0,
    );
  }
  const t = palaces[W.hall.i];
  tile(
    (m.hallType === "master" ? "zlord" : "zguard") + t.page,
    t.j,
    0,
    0,
    m.hallType === "master" ? size * 1.27 : size,
    m.face > 0,
  );
}
function roomClearLoot(v) {
  const r = p.r,
    xp = Math.floor(need() * (0.76 + v.tier * 0.38)),
    cash = 19800 + v.tier * 11500,
    books = 3 + (v.omen === 1 ? 1 : 0);
  experience(xp);
  p.cash += cash;
  r.charmDust += 1 + v.tier;
  r.book += books;
  r.shards += 2;
  r.fieldNotes++;
  r.mastery[r.job] += Math.ceil(v.kill * 0.73);
  if (v.omen === 3) r.herb += 2;
  p.kills += v.kill;
  return (
    row(
      "經驗 +" + num(paceXP(xp)) + " · 銅錢 +" + num(cash),
      "護符砂 +" + (1 + v.tier),
    ) +
    row(
      "秘笈 +" + books + " · 赤晶 +2" + (v.omen === 3 ? " · 草藥 +2" : ""),
      "副將兵書 +1",
    )
  );
}
function rewardPalace(v) {
  const i = v.i,
    t = v.tier,
    r = p.r,
    h = palaces[i],
    k = i * 3 + t,
    time = r.palaceTime[i],
    first = !zodiacRank(i);
  const g = Math.max(
    first ? 3 : 1,
    t === 2 || r.palaceStreak[i] >= 3 ? 4 : 1,
    Math.random() < [0.028, 0.114, 0.279][t]
      ? 5
      : Math.random() < [0.14, 0.39, 0.77][t]
        ? 4
        : t + 1 + Math.floor(Math.random() * 2),
  );
  r.palaceStreak[i] = g >= 4 ? 0 : r.palaceStreak[i] + 1;
  const before = r.palaceGrade[i];
  r.palaceGrade[i] = Math.max(g, before);
  r.charmBook[i]++;
  let free = r.charmWorn.indexOf(0);
  if (!before && free >= 0 && !r.charmWorn.includes(i + 1))
    r.charmWorn[free] = i + 1;
  const powder =
      7 +
      v.tier * 3 +
      (v.buff[7] ? 3 : 0) +
      (v.omen === 2 ? 2 : 0) +
      (g <= before ? g * 2 : 0),
    gold = 88 + v.tier * 43;
  p.gold += gold;
  r.charmDust += powder;
  r.warCash += 3 + t;
  r.coreDust += 2;
  if (first) r.petSeal += 2;
  grantLevels(2 + t + (first ? 3 : 0));
  r.palaceRun[k]++;
  r.palaceBest[k] = Math.min(time, r.palaceBest[k] || 1e9);
  r.palaceLoop++;
  r.palaceWitness[i] = r.day;
  record("dungeon");
  record("palace");
  record("boss");
  const loot =
    p.lv >= 360
      ? farReward(
          Math.min(farIndex(), Math.max(i * 2, farIndex() - 4)),
          t !== 0 || first,
          2 + t,
        )
      : drop(p.lv >= 220 ? 6 : p.lv >= 180 ? 5 : 4);
  addLoot(loot);
  if (r.autoEquip) wearBest();
  let text =
    '<div class="schoolLine">' +
    hallSprite(i, "charm", "schoolArt") +
    '<div><b style="color:' +
    sealTint[g] +
    '">' +
    hallGrade[g] +
    " · " +
    h.treasure +
    "</b><br><small>" +
    (g > before
      ? before
        ? "品質提升"
        : r.charmWorn.includes(i + 1)
          ? "首次入手 · 自動裝備"
          : "首次入手 · 已入護符匣"
      : "同款已化成護符砂") +
    "　·　" +
    (time / 10).toFixed(1) +
    " 秒</small></div></div>" +
    row(
      "元寶 +" + gold + " · 軍餉 +" + (3 + t),
      "護符砂 +" + powder + "　靈砂 +2",
    ) +
    row(
      "額外升 " + (2 + t + (first ? 3 : 0)) + " 級",
      first ? "首勝獸魂契 +2" : "累計 " + zodiacRank(i) + " 勝",
    ) +
    item(loot, "", "戰利品");
  closePalace(i);
  return text;
}
function finishHall(win) {
  if (W.hall?.kin) return finishKin(win);
  if (W.hall?.general) return endGeneral(win);
  const v = W.hall,
    r = p.r;
  if (!v || v.closed) return;
  v.closed = true;
  W.clear = true;
  $("counter").hidden = true;
  keys.clear();
  const i = v.i,
    h = palaces[i],
    last = v.stage === 4;
  if (
    !r.palaceSeed[i] ||
    v.seed !== r.palaceSeed[i] ||
    v.stage !== r.palacePart[i]
  )
    return exitHall(true);
  let body =
    hallScene(i) +
    row(
      "第 " + (v.stage + 1) + " 室 · " + palaceRooms[v.mode][0],
      v.timer.toFixed(1) + " 秒",
    );
  if (!win) {
    let why =
      v.lost >= 2
        ? "太多信差走甩"
        : v.ward?.hp <= 0
          ? "防線被突破"
          : v.stumble >= 2 && v.tier === 2
            ? "破招失誤兩次"
            : v.timer >= v.time
              ? "時間到"
              : "氣血用盡";
    modal(
      "hallFail",
      "暫時撤退",
      body +
        "<p>" +
        why +
        "。已經保留入呢一室之前嘅進度同祝福。" +
        (v.mode === 8 ? h.hint : palaceRooms[v.mode][1]) +
        "</p>",
      btn("暫離", "exitHall(true)") +
        btn("再試", "enterHall(" + i + "," + v.path + ")", true),
      false,
    );
    return;
  }
  r.palaceTime[i] += Math.max(1, Math.round(v.timer * 10));
  body += roomClearLoot(v);
  if (last) body += rewardPalace(v);
  else {
    r.palacePaths[i * 4 + v.stage] = v.path;
    r.palacePart[i]++;
    let [n, e] = hallBlessings[v.perk];
    body +=
      "<h3>祝福 · " +
      n +
      "</h3><p>" +
      e +
      "，持續到呢次通關。下一室已儲存。</p>";
  }
  save();
  tone(445, 1080, 0.4);
  modal(
    last ? "hallWin" : "hallRoom",
    last ? "收服" + h.sign : "闖關成功",
    body,
    btn("暫離", "exitHall()") +
      (last
        ? btn("護符", "exitHall();charmDetail(" + i + ")", true) +
          btn("再闖", "exitHall();openPalace(" + i + "," + v.tier + ")")
        : btn("選擇下室", "exitHall(true)", true)),
    false,
  );
}
function exitHall(detail = false) {
  if (W.hall?.kin) return leaveKin(detail);
  if (W.hall?.general) return leaveGeneral(detail);
  let v = W.hall;
  if (!v) return;
  const r = p.r,
    l = v.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) palaceDetail(v.i);
}
