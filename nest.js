"use strict";
// Parents stay at the ranch. A second generation inherits an affinity and adds its
// own attack to the first parent's skill on every second cast. Only one is deployed.
const cubNames = ["月輪狐", "焚雲豹", "霜角鼉", "櫻角鹿", "曦羽凰", "星岩蠍"];
const cubQuality = ["", "初靈", "秀逸", "珍奇", "天資", "神品"];
const cubTrait = [
  ["霜火", "追打最多三名敵人"],
  ["追獵", "重擊最低血嘅敵人"],
  ["寒甲", "張開護盾"],
  ["花雨", "回復自己同友軍"],
  ["流焰", "周圍最多八名敵人著火"],
  ["晶刺", "震暈附近雜兵"],
];
function cubArt(i, c = "schoolArt") {
  return atlasSprite("hatchling0", i, c);
}
function eggSeconds() {
  const r = p.r;
  if (!r.kennelEgg || r.candidate) return 0;
  return Math.ceil(
    Math.max(
      0,
      r.kennelTime -
        Math.max(0, gardenNow() - r.kennelStart, growthTime() - r.kennelPlay),
    ),
  );
}
function nestSummary() {
  let r = p.r;
  if (r.candidate) return "揀幼獸";
  if (r.kennelEgg)
    return eggSeconds() ? clocks(eggSeconds()) + " 出世" : "可以破殼";
  return "已培育 " + r.hatchCount + " 次";
}
function nestCode(i) {
  const r = p.r;
  return r.kennelGrade[i] ? 6 * (r.kennelGrade[i] - 1) + r.kennelTrait[i] : 0;
}
function decodeCub(n) {
  return { g: Math.ceil(n / 6), k: (n - 1) % 6 };
}
function cubDescription(n) {
  if (!n) return "未有二代";
  const { g, k } = decodeCub(n);
  return (
    '<b style="color:' +
    sealTint[g] +
    '">' +
    cubQuality[g] +
    " · " +
    cubTrait[k][0] +
    "</b><br><small>" +
    cubTrait[k][1] +
    "。本命戰技增幅 " +
    g * 8 +
    "%</small>"
  );
}
function nestPanel() {
  let r = p.r,
    egg = r.kennelEgg - 1,
    sec = eggSeconds();
  let s =
    "<p>御獸糧 " +
    num(r.petFeed) +
    "　靈果 " +
    num(r.rareFruit) +
    "　育獸石 " +
    num(r.trailSoul) +
    "　·　已出世 " +
    r.hatchCount +
    " 隻</p>";
  if (egg >= 0) {
    const mate = r.kennelPartner - 1;
    s += row(
      '<div class="goodRow">' +
        kitchenArt(3) +
        "<div><b>" +
        wildlife[egg][0] +
        " × " +
        wildlife[mate][0] +
        "</b><br><small>" +
        nestSummary() +
        "</small></div></div>",
      btn(sec ? "查看" : "破殼", "hatchPet()", !sec),
    );
    if (sec)
      s += row(
        "用甘霖令孵化完成　·　剩低 " + r.rainDrops,
        btn("催生", "quickEgg()", false, !r.rainDrops),
      );
  }
  s +=
    "<p>揀一隻已捉嘅異獸做主系，再揀配對。父母唔會消失。幼獸保留主系招式，每出兩次招再發動一次副系戰技。可以保留兩種血脈再交換。</p>";
  for (let j = 0; j < 6; j++) {
    const n = r.kennelGrade[j],
      active = r.withBeast === j + 1;
    s += row(
      '<div class="goodRow">' +
        (n ? cubArt(j, "waresIcon") : beastIcon(j)) +
        "<div><b>" +
        (n ? cubNames[j] + " · " + r.kennelLv[j] + " 階" : wildlife[j][0]) +
        (active ? "　同行" : "") +
        "</b><br>" +
        (n
          ? cubDescription(nestCode(j))
          : "<small>" +
            (r.animals[j]
              ? "已捉 " + r.animals[j] + " 隻 · 可配對"
              : "去馴獸場捕捉") +
            "</small>") +
        "</div></div>",
      '<div class="smallLine">' +
        (n ? btn("培養", "raiseCub(" + j + ")") : "") +
        (r.animals[j]
          ? btn("配對", "pairAnimals(" + j + ")", false, egg >= 0)
          : btn("追捕", "beastIntro(" + j + ")")) +
        "</div>",
    );
  }
  modal(
    "nest",
    "育獸院",
    s,
    btn("田莊", "manorPanel()") +
      btn("馴獸場", "pasturePanel()") +
      btn("商城", "mall(6)"),
  );
}
function pairAnimals(i, mate = -1) {
  const r = p.r;
  if (r.kennelEgg || !r.animals[i] || i >= 6) return;
  let s =
    '<div class="schoolLine">' +
    cubArt(i) +
    "<div><b>" +
    wildlife[i][0] +
    "　›　" +
    cubNames[i] +
    "</b><br><small>" +
    wildlife[i][1] +
    " 每次繁育用四份御獸糧同 8,000 銅錢。<br>主系同副系都練高級，後代較易有好資質。</small></div></div>";
  if (mate < 0) {
    s += "<h3>揀副系</h3>";
    for (let j = 0; j < 6; j++) {
      let ok = r.animals[j] > (i === j ? 1 : 0);
      s += row(
        "<b>" +
          wildlife[j][0] +
          " · " +
          cubTrait[j][0] +
          "</b><br><small>" +
          cubTrait[j][1] +
          (i === j ? "，同種要捉兩隻" : "") +
          "</small>",
        btn(
          ok ? "揀佢" : "追捕",
          ok ? "pairAnimals(" + i + "," + j + ")" : "beastIntro(" + j + ")",
          ok,
        ),
      );
    }
  } else {
    if (!r.animals[mate] || (i === mate && r.animals[mate] < 2)) return;
    let ok = r.petFeed >= 4 && p.cash >= 8000;
    s +=
      row(
        "<b>副系 · " +
          wildlife[mate][0] +
          "</b><br><small>" +
          cubTrait[mate][0] +
          "　" +
          cubTrait[mate][1] +
          "</small>",
        btn("更改", "pairAnimals(" + i + ")"),
      ) +
      "<p>御獸糧 " +
      r.petFeed +
      " / 4　·　銅錢 " +
      num(p.cash) +
      "</p>" +
      row(
        "自然孵化 · 12 分鐘",
        btn("配對", "pairBreed(" + i + "," + mate + ",0)", true, !ok),
      ) +
      row(
        "用一份千年桃 · 8 分鐘，至少秀逸",
        btn(
          "配對",
          "pairBreed(" + i + "," + mate + ",1)",
          false,
          !ok || !r.larder[2],
        ),
      ) +
      row(
        "用一粒靈果或者星露果 · 6 分鐘，至少珍奇",
        btn(
          "配對",
          "pairBreed(" + i + "," + mate + ",2)",
          false,
          !ok || !(r.rareFruit || r.larder[5]),
        ),
      );
  }
  modal(
    "pairing",
    "繁育 · " + cubNames[i],
    s,
    btn("育獸院", "nestPanel()") +
      btn("田莊", "manorPanel()") +
      btn("寵糧", "mall(1)"),
  );
}
function pairBreed(i, j, k) {
  const r = p.r;
  if (
    r.kennelEgg ||
    i >= 6 ||
    j >= 6 ||
    !r.animals[i] ||
    !r.animals[j] ||
    (i === j && r.animals[i] < 2) ||
    !Number.isInteger(k) ||
    k < 0 ||
    k > 2 ||
    r.petFeed < 4 ||
    p.cash < 8000
  )
    return;
  if (k === 1 && !useFood([[2, 1]])) return;
  if (k === 2) {
    if (r.rareFruit) r.rareFruit--;
    else if (!useFood([[5, 1]])) return;
  }
  p.cash -= 8000;
  r.petFeed -= 4;
  r.kennelEgg = i + 1;
  r.kennelPartner = j + 1;
  r.kennelBoost = k;
  r.kennelTime = [720, 480, 360][k];
  r.kennelStart = gardenNow();
  r.kennelPlay = growthTime();
  r.candidate = 0;
  save();
  nestPanel();
}
function quickEgg() {
  const r = p.r;
  if (!r.kennelEgg || r.candidate || !r.rainDrops || !eggSeconds()) return;
  r.rainDrops--;
  r.kennelTime = 0;
  save();
  hatchPet();
}
function hatchPet() {
  const r = p.r,
    i = r.kennelEgg - 1,
    j = r.kennelPartner - 1,
    k = r.kennelBoost;
  if (i < 0 || j < 0) return;
  if (eggSeconds())
    return toast("仲有 " + clocks(eggSeconds()) + "，做任務會快啲");
  if (!r.candidate) {
    const bonus =
      (r.beastLevel[i] + r.beastLevel[j]) / 300 +
      Math.min(0.06, r.hatchCount * 0.002);
    const luck = Math.random() + bonus + k * 0.069;
    let q = Math.max(
      1 + k,
      luck > 0.992
        ? 5
        : luck > 0.88
          ? 4
          : luck > 0.62
            ? 3
            : luck > 0.36
              ? 2
              : 1,
    );
    r.candidate = (q - 1) * 6 + j + 1;
    r.hatchCount++;
    record("hatch");
    save();
  }
  let old = nestCode(i),
    alter = r.kennelAlt[i],
    s =
      '<div class="schoolLine">' +
      cubArt(i) +
      "<div><b>" +
      cubNames[i] +
      "</b><br>" +
      cubDescription(r.candidate) +
      "</div></div>";
  if (old)
    s +=
      row(
        "<div>而家血脈<br>" + cubDescription(old) + "</div>",
        btn("換入", "takeCub(0)"),
      ) +
      row(
        "<div>後備血脈<br>" + cubDescription(alter) + "</div>",
        btn(alter ? "換後備" : "留後備", "takeCub(1)", !alter),
      ) +
      "<p>換走嘅血脈或者唔保留嘅幼獸會化成育獸石，用嚟培養二代。已升嘅階數會照舊保留。</p>";
  modal(
    "hatched",
    "破殼 · " + cubNames[i],
    s,
    btn("育獸院", "nestPanel()") +
      (old
        ? btn("化石 +" + decodeCub(r.candidate).g, "takeCub(2)")
        : btn("收養", "takeCub(0)", true)),
  );
}
function adoptCub(i, n) {
  const r = p.r,
    { g, k } = decodeCub(n);
  r.kennelGrade[i] = g;
  r.kennelTrait[i] = k + 1;
}
function takeCub(m) {
  const r = p.r,
    i = r.kennelEgg - 1,
    n = r.candidate;
  if (!n || i < 0) return;
  let old = nestCode(i),
    other = r.kennelAlt[i];
  if (m === 0) {
    if (old && !other) r.kennelAlt[i] = old;
    else if (old) r.trailSoul += decodeCub(old).g;
    adoptCub(i, n);
    r.withBeast = i + 1;
  } else if (m === 1 && old) {
    r.kennelAlt[i] = n;
    if (other) r.trailSoul += decodeCub(other).g;
  } else if (m === 2 && old) r.trailSoul += decodeCub(n).g;
  else return;
  r.kennelEgg =
    r.kennelPartner =
    r.kennelStart =
    r.kennelPlay =
    r.kennelTime =
    r.candidate =
      0;
  save();
  raiseCub(i);
}
function swapCub(i) {
  const r = p.r,
    t = r.kennelAlt[i];
  if (!t || !nestCode(i)) return;
  r.kennelAlt[i] = nestCode(i);
  adoptCub(i, t);
  save();
  raiseCub(i);
}
function cubTrain(i) {
  const r = p.r,
    n = r.kennelLv[i] + 1,
    c = 1 + Math.floor(n / 4);
  if (!nestCode(i) || n > 12 || r.trailSoul < c || r.petFeed < 2 * n) return;
  r.trailSoul -= c;
  r.petFeed -= 2 * n;
  r.kennelLv[i]++;
  save();
  raiseCub(i);
}
function raiseCub(i) {
  const r = p.r,
    n = nestCode(i);
  if (!n) return;
  const rank = r.kennelLv[i],
    c = 1 + Math.floor((rank + 1) / 4);
  let s =
    '<div class="schoolLine">' +
    cubArt(i) +
    "<div><b>" +
    cubNames[i] +
    "　" +
    rank +
    " 階</b><br>" +
    cubDescription(n) +
    "</div></div>" +
    row("本命戰技 · " + wildlife[i][1], btn("升級", "carePanel(" + i + ")")) +
    row(
      "每階副系招式威力加 6%，隨行人物攻血加 0.5%。<br><small>育獸石 " +
        r.trailSoul +
        "/" +
        c +
        "　御獸糧 " +
        r.petFeed +
        "/" +
        2 * (rank + 1) +
        "</small>",
      btn(
        rank >= 12 ? "已滿" : "進階",
        "cubTrain(" + i + ")",
        true,
        rank >= 12 || r.trailSoul < c || r.petFeed < (rank + 1) * 2,
      ),
    );
  if (r.kennelAlt[i])
    s += row(
      "<div>後備血脈<br>" + cubDescription(r.kennelAlt[i]) + "</div>",
      btn("互換", "swapCub(" + i + ")"),
    );
  modal(
    "raise",
    "異獸進階",
    s,
    btn("育獸院", "nestPanel()") +
      btn("田莊", "manorPanel()") +
      btn(
        r.withBeast === i + 1 ? "收起" : "同行",
        "selectAnimal(" + i + ")",
        true,
      ),
  );
}
function cubAmp() {
  const r = p.r;
  return r.withBeast ? 1 + 0.005 * r.kennelLv[r.withBeast - 1] : 1;
}
function cubSkill(g, i, targets) {
  const r = p.r;
  if (!r.kennelGrade[i] || !r.kennelTrait[i]) return;
  if (g.cubSpecies !== i) {
    g.cubSpecies = i;
    g.cubTurns = 0;
  }
  g.cubTurns = (g.cubTurns || 0) + 1;
  if (g.cubTurns % 2) return;
  const k = r.kennelTrait[i] - 1,
    war = g === game,
    h = g.hero,
    a = g.stats;
  const mult = (1 + r.kennelGrade[i] * 0.15) * (1 + 0.06 * r.kennelLv[i]);
  if (k === 2) {
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, 1.4 * mult);
    else W.shield = Math.max(W.shield, 1.4 * mult);
  } else if (k === 3) {
    h.hp = Math.min(a.hp, h.hp + a.hp * 0.102 * mult);
    if (war)
      for (let b of g.units) {
        if (!b.side && b.hp > 0 && b !== h && Number.isFinite(b.max))
          b.hp = Math.min(b.max, b.hp + 0.11 * b.max * mult);
      }
    if (g.hall?.ward) {
      const m = g.hall.ward;
      m.hp = Math.min(m.max, m.hp + m.max * 0.1 * mult);
    }
  } else {
    let foes = targets.filter((m) => m.hp > 0 && (war || m.alive));
    if (k === 1) foes.sort((a, b) => a.hp / a.max - b.hp / b.max);
    for (let m of foes.slice(0, [3, 1, 0, 0, 8, 5][k])) {
      if (k === 5 && !m.boss && !m.structure && m.kind !== 3) {
        if (war) m.stunT = 1.6 * mult;
        else m.stun = 1.6 * mult;
      }
      const power = a.atk * mult * (k === 1 ? 2.7 : k === 5 ? 0.68 : 1.23);
      if (war) {
        fx("bolt", m, { origin: h }, 0.36);
        hit(m, power);
      } else {
        fxW("bolt", m.x, m.y, { c: "#bfbbff" }, 0.3);
        deal(m, power, false);
      }
    }
  }
  if (war) label(h, cubTrait[k][0], "#faddea", 19);
  else pop(h, cubTrait[k][0], "#faddea", 20);
}
