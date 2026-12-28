"use strict";
// Each discipline augments a specific cast. A second job can lend one separate
// technique to the third hotkey. Learning a branch never consumes mastery.
const schools = [
  ["狂刀", "血戰", "氣血愈低，斬六個敵人嘅追加傷害愈高。"],
  ["鐵衛", "不破", "兩秒護盾，震暈附近普通敵兵。"],
  ["戰將", "破陣", "清走一群近身敵人，同時激勵全軍或縮短招式冷卻。"],
  ["長弓", "逐日", "射程內搵血量最少嘅對手補三箭。"],
  ["獵鷹", "鷹爪", "狙擊最遠五人，震暈普通目標。"],
  ["機關", "天羅", "張網四秒，每秒掃射八個敵人。"],
  ["焚火", "燎原", "引燃身旁敵人，三秒內持續燒傷。"],
  ["玄冰", "凍川", "冰封普通敵人，凍傷後再引爆。"],
  ["天雷", "九霄", "連環落雷，身邊敵人少會集中落喺同一個目標。"],
  ["刺客", "鎖喉", "埋身補一刀，低過四成血嘅對手會受三倍傷害。"],
  ["遁影", "霧隱", "短暫護盾兼加快第一招冷卻。"],
  ["血煞", "血祭", "消耗目前氣血一成半，按剩餘氣血比例追加範圍傷害。"],
  ["御獸", "虎嘯", "靈獸連擊，戰寵等級令威力上升。"],
  ["幽魂", "鬼縛", "拘魂減速，打傷敵人後回復自身氣血。"],
  ["星召", "招魂", "召出三輪靈獸衝擊，戰場額外叫出親衛。"],
  ["濟世", "甘霖", "補血同施加短暫護盾，練兵場內會治療隊友同鏢車。"],
  ["毒醫", "百蠱", "落毒四秒，目標愈少，每一擊愈痛。"],
  ["天師", "仙符", "天罰落雷，重整首兩式，隨即回復氣血。"],
].map(([branch, spell, info], i) => ({
  branch,
  spell,
  info,
  i,
  slot: i % 3,
  job: Math.floor(i / 3),
}));
const schoolGate = [0, 60, 180];
function disciplineDefaults() {
  return {
    pathway: Array(6).fill(0),
    auxiliary: Array(6).fill(0),
    studyRank: Array(18).fill(0),
  };
}
function readDiscipline(r) {
  r.pathway = r.pathway
    .slice(0, 6)
    .map((n, i) => (n < 4 && n && r.mastery[i] >= schoolGate[n - 1] ? n : 0));
  r.auxiliary = r.auxiliary
    .slice(0, 6)
    .map((n, i) =>
      n &&
      n <= 18 &&
      schools[n - 1].job !== i &&
      r.mastery[schools[n - 1].job] >= 500
        ? n
        : 0,
    );
  r.studyRank = r.studyRank.slice(0, 18).map((t) => Math.min(t, 10));
}
function mainSchool(job = p.r.job) {
  return p.r.pathway[job] ? schools[job * 3 + p.r.pathway[job] - 1] : null;
}
function hotbarNames(j) {
  const tech = mainSchool(j);
  return jobs[j][2].map((n, i) => (tech?.slot === i ? tech.spell : n));
}
function changePath(index, aux = false) {
  const r = p.r,
    j = r.job,
    s = schools[index];
  if (index < 0) (aux ? r.auxiliary : r.pathway)[j] = 0;
  else if (!s) return;
  else if (aux) {
    if (s.job === j || r.mastery[s.job] < 500)
      return toast("副修需要另一職業 500 熟練度");
    r.auxiliary[j] = index + 1;
  } else {
    if (s.job !== j || r.mastery[j] < schoolGate[s.slot])
      return toast("職業熟練度不足");
    r.pathway[j] = s.slot + 1;
  }
  W.dirty = true;
  $("hotbar").dataset.job = "";
  save();
  aux ? minorPanel() : schoolPanel();
}
function studyBranch(i, aux = false) {
  const r = p.r,
    price = r.studyRank[i] + 1;
  if (i < 0 || i >= 18 || price > 10) return;
  if (r.book < 3 * price || p.cash < price * 10000)
    return toast(
      "需要 " + price * 3 + " 本秘笈同 " + num(price * 10000) + " 銅錢",
    );
  r.book -= 3 * price;
  p.cash -= price * 10000;
  r.studyRank[i]++;
  save();
  aux ? minorPanel() : schoolPanel();
}
function skillHeader() {
  const r = p.r,
    j = r.job,
    s = mainSchool(),
    a = schools[r.auxiliary[j] - 1];
  return (
    '<div class="schoolLine">' +
    atlasSprite("guards0", j, "schoolArt") +
    "<div><b>" +
    jobs[j][0] +
    " · " +
    (s ? s.branch : "未選流派") +
    "</b><br><small>熟練 " +
    num(r.mastery[j]) +
    "　副修 " +
    (a ? a.branch + " · " + a.spell : "未選") +
    "</small></div></div>"
  );
}
function schoolDetail(s, aux) {
  const r = p.r,
    l = r.studyRank[s.i],
    need = aux ? 500 : schoolGate[s.slot],
    locked = r.mastery[s.job] < need,
    on = aux ? r.auxiliary[r.job] === s.i + 1 : r.pathway[r.job] === s.slot + 1;
  return (
    '<div class="discipline' +
    (on ? " picked" : "") +
    '">' +
    row(
      "<b>" +
        s.branch +
        " · " +
        s.spell +
        "　" +
        l +
        " 階</b><br><small>" +
        (locked
          ? "需要 " + jobs[s.job][0] + " 熟練 " + need
          : aux
            ? "第三招追加"
            : "第 " +
              (s.slot + 1) +
              " 招 " +
              jobs[s.job][2][s.slot] +
              " 追加") +
        "</small>",
      btn(
        on ? "卸下" : locked ? "未解鎖" : "修習",
        "changePath(" + (on ? -1 : s.i) + "," + aux + ")",
        !locked && !on,
        locked,
      ),
    ) +
    "<p>" +
    s.info +
    "</p>" +
    (on
      ? row(
          l === 10
            ? "已經圓滿"
            : "進階用 " +
                (l + 1) * 3 +
                " 本秘笈，" +
                num((l + 1) * 1e4) +
                " 銅錢",
          btn(
            l === 10 ? "已滿" : "進階",
            "studyBranch(" + s.i + "," + aux + ")",
            false,
            l === 10,
          ),
        )
      : "") +
    "</div>"
  );
}
function schoolPanel() {
  const r = p.r,
    j = r.job;
  modal(
    "school",
    "武學流派",
    skillHeader() +
      "<p>修習後，相應招式會多一重效果，原招威力照舊。進階每級增強追加傷害、治療或護盾時間 6%。隨時可以免費轉派。<br>秘笈 " +
      num(r.book) +
      "  ·  銅錢 " +
      num(p.cash) +
      "</p>" +
      schools
        .filter((s) => s.job === j)
        .map((s) => schoolDetail(s, false))
        .join(""),
    btn("轉職", "worldPanel('jobs')") +
      btn("技能", "skillPanel()") +
      btn("副修", "minorPanel()", true),
  );
}
function minorPanel() {
  const r = p.r;
  modal(
    "minor",
    "兼修武學",
    skillHeader() +
      "<p>其他職業熟練度到 500，可以借一式，威力為主修六成。放第三招時會同步施放。原職業保留熟練、技能同流派。</p>" +
      jobs
        .map(([n], j) =>
          j === r.job
            ? ""
            : "<h3>" +
              n +
              "　" +
              num(r.mastery[j]) +
              " 熟練</h3>" +
              (r.mastery[j] < 500
                ? row(
                    "三本秘笈可以加 180 熟練。",
                    btn("轉職", "worldPanel('jobs')"),
                  )
                : schools
                    .slice(j * 3, j * 3 + 3)
                    .map((s) => schoolDetail(s, true))
                    .join("")),
        )
        .join(""),
    btn("主修流派", "schoolPanel()") + btn("技能", "skillPanel()"),
  );
}
function triggerBranch(i, scene) {
  const j = scene === game ? scene.job : p.r.job,
    r = p.r,
    s = mainSchool(j),
    a = schools[r.auxiliary[j] - 1];
  if (s?.slot === i) branchMove(s, scene, 1 + r.studyRank[s.i] * 0.06);
  if (a && i === 2) branchMove(a, scene, 0.6 * (1 + r.studyRank[a.i] * 0.06));
}
function branchMove(s, scene, gain) {
  const g = scene,
    war = g === game,
    h = g.hero,
    mx = g.stats.hp,
    atk = g.stats.atk * gain,
    cd = war ? g.cd : g.cool;
  const shield = (n) => {
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, n * gain);
    else g.shield = Math.max(g.shield, n * gain);
  };
  const heal = (n) => (h.hp = Math.min(mx, h.hp + mx * n * gain));
  const hurry = (j, n) => (cd[j] = Math.max(0, cd[j] - n * gain));
  const foes = (
    war
      ? g.units.filter((m) => m.side && m.hp > 0)
      : g.mobs.filter((m) => m.alive)
  )
    .filter((m) => distance(h, m) < 539 && (!resolvingStrike?.area || resolvingStrike.area.contains(m)))
    .sort((a, b) => distance(a, h) - distance(b, h));
  const colour = ["#ffb873", "#88e5ff", "#dc9eff"][s.slot];
  const harm = (u, n, stun = 0) => {
    if (!u || u.hp <= 0) return;
    if (stun && u.kind !== 3 && !u.boss && !u.structure) {
      if (war) u.stunT = Math.max(u.stunT || 0, stun * gain);
      else u.stun = Math.max(u.stun || 0, stun * gain);
    }
    if (war) {
      fx("arrow", h, { tx: u.x, ty: u.y }, 0.25);
      hit(u, atk * n);
    } else {
      fxW("shot", h.x, h.y - 58, { tx: u.x, ty: u.y - 26, c: colour }, 0.3);
      deal(u, atk * n, false);
    }
  };
  const fan = (n, p, stun = 0) =>
    foes.slice(0, n).forEach((u) => harm(u, p, stun));
  const pulse = (n, scale, spread, gap = 1) => {
    const list = (g.schoolAuras ??= []);
    list.push({ left: n, t: gap, gap, scale: gain * scale, spread, c: colour, area:resolvingStrike?.area });
    if (list.length > 10) list.shift();
  };
  if (war) {
    label(h, s.spell, colour);
    fx("ring", h, { r: 173, c: colour }, 0.38);
  } else {
    pop(h, s.spell, colour, 22);
    fxW("halo", h.x, h.y, { r: 163, c: colour });
  }
  switch (s.i) {
    case 0:
      fan(6, 1.3 + 3 * (1 - h.hp / mx));
      break;
    case 1:
      shield(2);
      fan(12, 0.36, 1.55);
      break;
    case 2:
      fan(16, 2.65);
      if (war) g.morale = Math.min(100, g.morale + 22 * gain);
      else {
        hurry(0, 3);
        hurry(1, 3);
      }
      break;
    case 3: {
      let aim = foes.sort((a, b) => a.hp - b.hp)[0];
      for (let k = 0; k < 3; k++) harm(aim, 0.98);
      break;
    }
    case 4:
      foes.reverse();
      fan(5, 1.26, 2);
      break;
    case 5:
      pulse(4, 1.01, 8);
      break;
    case 6:
      pulse(3, 0.54, 5);
      break;
    case 7:
      fan(9, 0.89, 2.7);
      pulse(1, 1.13, 9, 1.8);
      break;
    case 8:
      if (foes.length)
        for (let k = 0; k < 9; k++) harm(foes[k % foes.length], 0.94);
      break;
    case 9: {
      const m = foes[0];
      if (m) harm(m, m.hp < m.max * 0.4 ? 5.4 : 1.8);
      break;
    }
    case 10:
      shield(2.4);
      hurry(0, 4.5);
      break;
    case 11:
      h.hp *= 0.85;
      fan(12, 2.25 + (3.25 * h.hp) / mx);
      break;
    case 12:
      fan(4, 1 + Math.min(0.86, p.r.petLevel * 0.055));
      break;
    case 13:
      fan(4, 1, 1.25);
      if (foes.length) heal(0.112);
      break;
    case 14:
      pulse(3, 1.44, 6, 0.72);
      if (war) {
        if (g.grand) grandArmy(0, 6, h.x);
        else if (g.siege) siegeSpawn(0, 6, h.x);
        else army(0, 6, h.x);
      }
      break;
    case 15:
      heal(0.078);
      shield(0.72);
      if (war)
        for (const m of g.units)
          if (!m.side && m !== h && m.hp > 0 && distance(m, h) < 372)
            m.hp = Math.min(m.max, m.hp + m.max * 0.096 * gain);
      break;
    case 16:
      pulse(4, foes.length <= 2 ? 1.1 : 0.54, 7);
      break;
    case 17:
      fan(8, 1.6);
      hurry(0, 4);
      hurry(1, 4);
      heal(0.13);
      break;
  }
}
function schoolTick(g, dt) {
  if (!g.schoolAuras?.length) return;
  let war = g === game,
    h = g.hero;
  for (let a of g.schoolAuras) {
    if ((a.t -= dt) > 0) continue;
    a.t = a.gap;
    a.left--;
    let list = (
      war
        ? g.units.filter((m) => m.side && m.hp > 0)
        : g.mobs.filter((m) => m.alive)
    ).filter((m) => distance(h,m)<463 && (!a.area || a.area.contains(m)));
    for (let m of list.slice(0, a.spread)) {
      const dmg = g.stats.atk * a.scale;
      if (war) {
        fx("bolt", m, { origin: h }, 0.25);
        hit(m, dmg);
      } else {
        fxW("bolt", m.x, m.y, { c: a.c }, 0.38);
        deal(m, dmg, false);
      }
    }
  }
  g.schoolAuras = g.schoolAuras.filter((a) => a.left);
}
