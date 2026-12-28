"use strict";
// A transferable, role-specific investment. Skill ranks persist through a
// rebirth, while talent allocations are deliberately refundable.
function talentUnits(amount) {
  return Math.min(amount, 80) + Math.max(0, amount - 80) / 10;
}
function talentStep(i) {
  const t = p.r.talent[i];
  if (t < 80) return Math.max(0, Math.min(points(), 5, 80 - t));
  return i < 2 ? Math.max(0, Math.min(points(), 50)) : 0;
}
function currentSkill(i, job = p.r?.job || 0) {
  return p.r?.tech?.[job * 4 + i] || 0;
}
function skillScale(i, job = p.r?.job || 0) {
  return 1 + currentSkill(i, job) * (i === 3 ? 0.02 : 0.035);
}
function techPrice(n) {
  return [2 + n * 2, 500 * (n + 1) * (n + 1)];
}
function study(i) {
  let r = p.r,
    lv = currentSkill(i),
    [books, cash] = techPrice(lv);
  if (lv >= 20 || r.book < books || p.cash < cash) return;
  r.book -= books;
  p.cash -= cash;
  r.tech[r.job * 4 + i]++;
  save();
  skillPanel();
}
function skillPanel() {
  const r = p.r,
    title = jobs[r.job][0];
  let top =
    "<center>秘笈 " +
    num(r.book) +
    "　本　銅錢 " +
    num(p.cash) +
    "</center><p>轉職同轉生保留等級。每級傷害 +3.5% 或治療 +2%，升到十級可以悟出額外招式。</p>";
  top += "<p>"+jobKits[r.job].passive+"</p>";
  let body = jobs[r.job][2]
    .map((name, i) => {
      const lv = currentSkill(i),
        [books, cash] = techPrice(lv);
      const effect = [
        "攻擊命中時回復 3% 氣血",
        "施招後有 2 秒護盾",
        "敵人氣血低於三成時傷害加倍",
        "額外縮短三項攻擊技能冷卻 3 秒",
      ][i];
      return (
        '<div class="study">' +
        icon(12 + i) +
        "<div><b>" +
        name +
        "　Lv." +
        lv +
        "　" +
        (i === 3 ? "治療" : "傷害") +
        " +" +
        Math.round(1000 * (skillScale(i) - 1)) / 10 +
        '%</b><br><small class="' +
        (lv >= 10 ? "learned" : "") +
        '">' +
        jobKits[r.job].tips[i]+"<br>"+(lv >= 10 ? "已領悟" : "十級") +
        " · " +
        effect +
        "</small><br><small>" +
        (lv === 20 ? "修煉圓滿" : books + " 本秘笈　" + num(cash) + " 錢") +
        "</small></div>" +
        btn(
          lv === 20 ? "已滿" : "研習",
          "study(" + i + ")",
          false,
          lv >= 20 || p.cash < cash || r.book < books,
        ) +
        "</div>"
      );
    })
    .join("");
  modal(
    "tech",
    title + " · 武學",
    top + '<p class="artHint">'+artLabel()+'</p>' +
      row(
        "主修 " +
          (mainSchool()?.branch || "未選") +
          "　副修 " +
          (schools[r.auxiliary[r.job] - 1]?.branch || "未選"),
        btn("武學流派", "schoolPanel()", true),
      ) +
      body,
    btn("天賦", "worldPanel('character')") +
      btn("職業", "worldPanel('jobs')") +
      btn("返回", "closePanel()"),
  );
}
function afterSkill(i, scene) {
  const military = scene === game,
    hero = scene.hero;
  triggerBranch(i, scene);
  if (currentSkill(i, military ? scene.job : p.r.job) < 10) return;
  if (i === 0)
    hero.hp = Math.min(scene.stats.hp, hero.hp + 0.03 * scene.stats.hp);
  if (i === 1) {
    if (military) scene.soulGuard = Math.max(2, scene.soulGuard || 0);
    else W.shield = Math.max(2, W.shield);
  }
  if (i === 3) {
    let cds = military ? scene.cd : scene.cool;
    for (let j = 0; j < 3; j++) cds[j] = Math.max(0, cds[j] - 3);
  }
}
function skillDamage(index, enemy, job) {
  return (
    skillScale(index, job) *
    (index === 2 && currentSkill(index, job) >= 10 && enemy.hp < enemy.max * 0.3
      ? 2
      : 1)
  );
}
function allyMove(a, dt, enemy) {
  let h = W.hero,
    id = a.id;
  if (id < 6 || id > 8) return;
  a.aid = (a.aid ?? 2) - dt;
  if (a.aid > 0) return;
  const friendship =
    Math.min(1, p.r.favor[[3, 4, 1][id - 6]] * 0.05 + p.r.ties[id - 6] * 0.04) +
    (id - 5 === p.r.partner ? 0.55 : 0);
  if (id === 8 && h.hp < W.stats.hp * 0.82) {
    a.aid = 7;
    h.hp = Math.min(W.stats.hp, h.hp + W.stats.hp * (0.17 + friendship * 0.1));
    fxW("halo", h.x, h.y, { r: 110, c: "#66ffa8" });
    pop(h, "青蘿 · 療傷", "#85ffb5");
  } else if (id === 7 && enemy?.alive && distance(enemy, h) < 270) {
    a.aid = 9;
    W.shield = Math.max(W.shield, 2 + friendship);
    pop(h, "岳騰 · 守護", "#b4deff");
    fxW("halo", h.x, h.y, { r: 136, c: "#87ccff" });
  } else if (id === 6 && enemy?.alive) {
    a.aid = 4.5;
    for (const m of W.mobs
      .filter((m) => m.alive && distance(a, m) < 525)
      .sort((b, d) => distance(a, b) - distance(a, d))
      .slice(0, 4)) {
      fxW("shot", a.x, a.y - 31, { tx: m.x, ty: m.y - 32, c: "#ffcb87" }, 0.3);
      deal(m, W.stats.atk * (1.15 + friendship), false);
    }
  }
}
