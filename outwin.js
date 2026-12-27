"use strict";
function outFinish(ok) {
  const v = W.out;
  if (!v || v.over) return;
  const r = p.r,
    i = v.i,
    q = v.q,
    k = v.tier,
    win = v.stage === 2;
  v.over = true;
  W.clear = true;
  W.enemy = W.to = W.target = null;
  keys.clear();
  $("counter").hidden = true;
  let data =
    outFace(q) +
    (win && ok ? "<p>" + q.story + "</p>" : "") +
    row(
      "用時 " + Math.ceil(v.at) + " 秒",
      "擊殺 " + v.kills + "　受招 " + v.hit + "　天災 " + v.exposure,
    );
  if (v.trial) {
    modal(
      "outTrial",
      ok ? "試戰告捷" : "試戰失利",
      outFace(q) +
        "<p>" +
        q.move +
        "　" +
        q.hint +
        "</p>" +
        row("試戰唔派獎勵，唔消耗藥品", "用時 " + Math.ceil(v.at) + " 秒"),
      btn("返回", "outExit(true)") +
        btn("再試", "outStart(" + i + "," + k + ",0,true)", true),
      false,
    );
    return;
  }
  if (!ok) {
    const t =
      v.at >= v.time
        ? "行軍超時"
        : v.missed >= 3
          ? "三隊運糧兵走甩咗"
          : v.cart && v.cart.hp <= 0
            ? "輜重車被毀"
            : "主將倒下";
    modal(
      "outFailed",
      t,
      outFace(q) +
        "<p>" +
        (win ? q.hint : outMissions[v.task][1]) +
        "</p><p>已完成嘅路段會保留。戰前可以喺開疆地圖重新揀路。</p>",
      btn("回營", "outExit(true)") + btn("再戰", "outStart(" + i + ")", true),
      false,
    );
    return;
  }
  const first = !r.outAward[i];
  const elite = k + Number(v.extra >= 0);
  const coins = Math.round(p.lv * (win ? 1800 : 360) * (1 + 0.47 * elite));
  const gold = win ? 78 + elite * 32 : 12 + 6 * k;
  const fame =
    (win ? 26 + elite * 9 + (v.branch === 3 ? 15 : 0) : 6 + k * 2) +
    (win && first ? 54 : 0);
  const seals = win ? (first ? 9 : 2) + elite * 2 + Number(!v.hit) : 1;
  const levels = win ? 3.25 + 0.9 * elite + (first ? 4 : 0) : 1.1 + 0.38 * k;
  const extra = v.branch === 2 && win ? 32 : win ? 10 : 2;
  p.kills += v.kills + Number(win);
  r.mastery[r.job] += v.kills + Number(win);
  p.cash += coins;
  p.gold += gold;
  r.warCash += extra;
  r.outStamp += seals;
  r.outFame += fame;
  experience(need() * levels);
  data +=
    row("拓土功 +" + fame + "　·　開疆印 +" + seals, "軍餉 +" + extra) +
    row(
      "銅錢 +" + num(coins) + "　元寶 +" + gold,
      "經驗約 " + +(levels * (p.r.quickCampaign ? 2 : 1)).toFixed(2) + " 級",
    );
  if (!win) {
    r.outCamps[i]++;
    if (v.stage === 1) r.outParts[i]++;
    save();
    tone(636, 1450, 0.3);
    const actions =
      btn("暫離", "outExit()") +
      btn(
        v.stage ? "決戰" : "選擇路線",
        v.stage ? "outStart(" + i + ")" : "outExit(true)",
        true,
      );
    return modal(
      "outCamp",
      "已紮營 · " + ["前哨", "深入"][v.stage],
      data +
        "<p>進度已保留。" +
        (v.stage
          ? "前面係" + q.boss + "，記住避開" + q.move + "。"
          : "行到岔路。選擇毀糧、救兵或者拓碑，改變下場遭遇同決戰效果。") +
        "</p>",
      actions,
      false,
    );
  }
  const marks = 1 | (!v.hit ? 2 : 0) | (v.at < 66 ? 4 : 0);
  const before = outStarsCount(i),
    supply = 3 + elite * 2 + (v.branch === 3 ? 4 : 0);
  r.outAward[i]++;
  r.outPeak[i] |= 1 << k;
  r.outStars[i] |= marks;
  r.outCamps[i] = 0;
  r.outSides[i] = 0;
  r.outSigil[i] = 0;
  r.outParts[i] += supply;
  r.outRun++;
  r.outTotal += Number(first);
  if (v.extra >= 0) r.outSeason++;
  if (v.branch === 3) r.outExtra[i] = Math.min(12, r.outExtra[i] + 1);
  r.outClearTime += Math.ceil(v.at);
  r.outTimes[i] = Math.min(r.outTimes[i] || 9999, Math.ceil(v.at));
  const bonus = outStarsCount(i) - before;
  r.outStamp += bonus * 3;
  let bundle = [outItem(i)];
  if (v.branch === 3) bundle.push(outItem(i));
  if (v.extra >= 0) bundle.push(outItem(v.extra));
  for (let a of bundle) {
    a.l = p.lv;
    addLoot(a, 400 + i);
  }
  if (r.autoEquip) wearBest();
  data +=
    '<div class="grid">' +
    bundle.map((a) => item(a, "", gearTitle(a))).join("") +
    "</div>" +
    row("鑄材 +" + supply, "已收入武庫") +
    row(
      "凱旋 " +
        (marks & 1 ? "★" : "☆") +
        "　全避首領招 " +
        (marks & 2 ? "★" : "☆") +
        "　66 秒內 " +
        (marks & 4 ? "★" : "☆"),
      bonus ? "開疆印 +" + bonus * 3 : "最快 " + r.outTimes[i] + " 秒",
    );
  const next = i < 23 ? outlands[i + 1] : null;
  if (next)
    data += row(
      "下一站　" + next.name,
      outOpen(i + 1) ? "可以進軍" : "Lv." + num(next.lv) + " 可進軍",
    );
  else
    data +=
      "<p>漫長一夜過去，十國失去嘅日子終於返嚟。可以開啟異地合戰，試下兩位首領嘅招式配搭。</p>";
  save();
  tone(480, 1700, 0.6);
  modal(
    "outWon",
    first ? "開疆 · " + q.name : "凱旋 · " + q.name,
    data,
    btn("回營", "outExit(true)") +
      btn("戰利品", "outExit();outArm(" + i + ")") +
      btn(
        next && outOpen(i + 1) ? "下一站" : "再出發",
        "outExit();outDetail(" + (next && outOpen(i + 1) ? i + 1 : i) + ")",
        true,
      ),
    false,
  );
}
function outExit(detail = false) {
  const r = p.r,
    v = W.out;
  if (!v) return;
  const l = v.last;
  Object.assign(r, l);
  travel(canReach(l.zone) ? l.zone : 0, true);
  r.afk = !!(r.zone && l.afk);
  saveWorld();
  if (detail) outDetail(v.i);
}
function outPulse(g, targets) {
  const r = p.r,
    s = g || W,
    a = s.stats,
    h = s.hero;
  if (!a.sets) return;
  for (let j = 0; j < 4; j++) {
    const n = a.sets[j + 11];
    if (n < 4 && r.outLegacy !== j + 1) continue;
    const col = outChapters[j][5],
      name = outChapters[j][3],
      mult = (n === 6 ? 1.52 : 1) * (1 + 0.062 * r.outSolo[j]);
    const live = targets.filter((u) => u.hp > 0);
    const ice = (u, t) => {
      if (
        !u.boss &&
        !u.structure &&
        u.kind !== 3 &&
        !u.apex &&
        !u.demon &&
        !u.voyager &&
        !u.inHall
      ) {
        if (g) u.stunT = t;
        else u.stun = t;
      }
    };
    const strike = (m, k) => {
      if (!m || m.hp <= 0) return;
      if (g) {
        hit(m, k * a.atk * mult);
        fx("ring", m, { r: 70, c: col }, 0.47);
      } else {
        deal(m, k * a.atk * mult, false);
        fxW("bolt", m.x, m.y, { c: col }, 0.41);
      }
    };
    if (g) {
      fx("ring", h, { r: 257, c: col }, 0.59);
      label(h, name, col, 20);
    } else {
      fxW("halo", h.x, h.y, { r: 263, c: col }, 0.63);
      pop(h, name, col, 23);
    }
    if (j === 0) {
      for (let u of live.slice(0, 9)) {
        ice(u, 2.2);
        strike(u, 1.76);
      }
      h.hp = Math.min(a.hp, h.hp + a.hp * (h.hp < a.hp * 0.35 ? 0.4 : 0.17));
      const allies = g
        ? g.units.filter((u) => !u.side && u !== h)
        : [W.flag, W.passenger, W.out?.cart];
      for (let u of allies.slice(0, 9))
        if (u?.hp > 0 && u.max) u.hp = Math.min(u.max, u.hp + u.max * 0.15);
    } else if (j === 1) {
      live.sort((x, y) => distance(y, h) - distance(x, h));
      for (let u of live.slice(0, 3)) {
        strike(u, 4.5);
        for (let m of live
          .filter((q) => q !== u && distance(q, u) < 140)
          .slice(0, 4))
          strike(m, 2);
      }
    } else if (j === 2) {
      for (let u of live.slice(0, 8)) {
        ice(u, 3.4);
        strike(u, 1.73);
        if ((g ? u.stunT : u.stun) > 0) strike(u, 1.65);
      }
      let b = live.find((u) => u.boss || u.apex || u.kind === 3);
      for (let i = 0; i < 4 && b; i++) strike(b, 1.86);
    } else {
      let cd = g ? g.cd : W.cool;
      cd[cd.indexOf(Math.max(...cd))] = 0;
      if (g) g.soulGuard = Math.max(g.soulGuard || 0, 3);
      else W.shield = Math.max(W.shield, 3);
      live.sort((x, y) => y.hp - x.hp);
      for (let k = 0; k < 4; k++)
        strike(
          live.find((u) => u.hp > 0),
          3.56,
        );
    }
  }
}
