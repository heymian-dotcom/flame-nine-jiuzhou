"use strict";
// Each named companion has their own recruitment, friendship, orders, field
// skill and training. The same people join as units in campaign battles.
const officers = [
  [
    "石勇",
    "虎衛",
    "負責保護主將，每八秒開一面盾。",
    "kill",
    10,
    "前線缺人手，你幫我清咗竹林先。",
    "我擋前面，你放膽出手。",
  ],
  [
    "沈翎",
    "弓手",
    "四秒連射三人，射程特遠。",
    "herb",
    5,
    "我去採藥畀傷兵，你得唔得閒幫手？",
    "望實高處，我幫你壓住側翼。",
  ],
  [
    "玄松",
    "天師",
    "六秒一道寒雷，暈低普通敵人。",
    "boss",
    1,
    "第一次去打野王？我等你凱旋。",
    "我嘅雷印會封住敵人退路。",
  ],
  [
    "夜蝠",
    "影客",
    "突襲殘血敵人，低於三成血加倍。",
    "spy",
    1,
    "拎份敵境情報返嚟，先有得傾。",
    "接應點見，我先探路。",
  ],
  [
    "洛青",
    "靈師",
    "每七秒打擊附近敵人，額外掉一份獸糧嘅機會。",
    "dungeon",
    1,
    "我隻小靈獸困咗喺副本，幫我打通佢吖。",
    "有我喺度，唔使擔心冇糧餵戰寵。",
  ],
  [
    "南絮",
    "醫者",
    "氣血少過七成，治療主將同鏢車。",
    "cart",
    1,
    "護送藥材去前營，傷兵等緊用。",
    "我會喺後面睇住你。",
  ],
];
const formations = [
  ["離火陣", "雙翼合圍", "全隊攻擊", [0.05, 0.015]],
  ["鎮嶽陣", "列盾擋路", "主將氣血", [0.09, 0.024]],
  ["追風陣", "長蛇隨行", "移速同減冷卻", [0.055, 0.01]],
  ["縛影陣", "四角定身", "每八秒纏住普通敵人，對首領造成傷害。"],
  ["八門陣", "環形衝擊", "每六秒引雷劈落最近五個敵人。"],
  ["春水陣", "列陣接應", "每十秒為主將回血同加護盾。"],
];
function companyDefaults() {
  return {
    retainers: [0, 0, 0, 0],
    lettersRead: Array(6).fill(0),
    friendly: Array(6).fill(0),
    officerRank: Array(6).fill(0),
    giftDate: Array(6).fill(0),
    replyDate: Array(6).fill(0),
    cadence: 0,
    cohort: 0,
    teamBooks: Array(6).fill(0),
    teamOrders: 0,
  };
}
function readCompany(r) {
  r.cohort = Math.min(5, r.cohort);
  r.teamOrders = Math.min(2, r.teamOrders);
  const has = new Set();
  r.retainers = r.retainers.slice(0, 4).map((n) => {
    if (!n || n > 6 || has.has(n) || !r.friendly[n - 1]) return 0;
    has.add(n);
    return n;
  });
  r.officerRank = r.officerRank.slice(0, 6).map((n) => Math.min(n, 20));
  r.teamBooks = r.teamBooks.slice(0, 6).map((n) => Math.min(n, 10));
  r.friendly = r.friendly.slice(0, 6).map((n) => Math.min(n, 9999));
}
function companySize() {
  return p.r.retainers.reduce((n, i) => n + (i ? 1 : 0), 0);
}
function companyBoost(i) {
  const r = p.r;
  if (r.cohort !== i || companySize() < 2 || !formations[i]?.[3]) return 0;
  const [base, by] = formations[i][3];
  return base + by * r.teamBooks[i];
}
function officerAmp(i) {
  return (
    1 +
    oathSkillAmp(i) +
    p.r.officerRank[i] * 0.075 +
    0.005 * Math.min(80, p.r.friendly[i])
  );
}
function companyBanner() {
  const r = p.r,
    form = formations[r.cohort],
    n = companySize();
  return (
    '<div class="bannerField" style="--bg:' +
    artURL("field") +
    '"><b>同行 ' +
    n +
    " / 4 · " +
    (n >= 2 ? form[0] : "未結陣") +
    "</b><span>" +
    (n
      ? r.retainers
          .filter(Boolean)
          .map((t) => officers[t - 1][0])
          .join("　")
      : "招募本機模擬嘅戰友，唔使等人組隊") +
    "</span></div>"
  );
}
function companyPanel() {
  today();
  const r = p.r;
  let body =
    companyBanner() +
    '<div class="smallLine">' +
    ["合擊", "斬將", "保護"]
      .map((n, i) =>
        btn(
          n,
          "p.r.teamOrders=" + i + ";save();companyPanel()",
          r.teamOrders === i,
        ),
      )
      .join("") +
    "</div>" +
    "<p>" +
    [
      "集中攻擊你揀中嘅目標。",
      "優先攻擊射程內嘅首領同精英。",
      "保護主將，優先攻擊最近你嘅敵人。",
    ][r.teamOrders] +
    "<br>每位副將多 1.5% 打怪經驗，家族同伴多 1%。兩位或以上副將同行就有陣法。可同家族成員、戰寵一齊出戰。</p>";
  body += oathLink() + mailSide();
  body += officers
    .map(([name, title, skill, k, qty], i) => {
      const f = r.friendly[i],
        on = r.retainers.includes(i + 1),
        c = r.counts[k] || 0;
      return (
        '<div class="friendLine">' +
        atlasSprite("guards0", i, "schoolArt") +
        "<div><b>" +
        name +
        " · " +
        title +
        "</b><br><small>" +
        (f
          ? "交情 " + f + " · " + r.officerRank[i] + " 階"
          : objectives[k] + " " + Math.min(c, qty) + "/" + qty) +
        "</small><br><small>" +
        skill +
        "</small></div><div>" +
        btn(f ? "好友" : "招募", "officerPanel(" + i + ")", !f && c >= qty) +
        (f ? btn(on ? "離隊" : "上陣", "toggleOfficer(" + i + ")", !on) : "") +
        "</div></div>"
      );
    })
    .join("");
  body += row(
    "解散小隊唔會扣交情。",
    btn(
      "解散",
      "p.r.retainers.fill(0);save();companyPanel()",
      false,
      !companySize(),
    ),
  );
  modal(
    "company",
    "組隊與好友",
    body,
    btn("家族", "worldPanel('guild')") +
      btn("幫會軍校", "academy()") +
      btn("陣法", "formationsPanel()", true),
  );
}
function officerPanel(i) {
  const r = p.r,
    [name, title, spell, k, q, quest, chat] = officers[i],
    f = r.friendly[i],
    rank = r.officerRank[i],
    n = r.counts[k] || 0;
  const body =
    '<div class="schoolLine">' +
    atlasSprite("guards0", i, "schoolArt") +
    "<div><b>" +
    name +
    " · " +
    title +
    "</b><br><small>" +
    spell +
    "</small></div></div>" +
    "<blockquote>「" +
    (f ? chat : quest) +
    "」</blockquote>" +
    (f
      ? row(
          "好友交情 " +
            f +
            " · 戰技加成 " +
            Math.round((officerAmp(i) - 1) * 100) +
            "%",
          btn("送茶", "offerTea(" + i + ")", false, r.giftDate[i] === r.day),
        ) +
        "<p>每日送茶要一株草藥，交情加五。組隊一齊打野王、域主、國戰、押鏢同副本，每次加一。每點交情增加半個百分點傷害，八十點見頂。</p>" +
        row(
          "飛鴿傳信 · 寄花增進交情",
          btn("書信", "messageOfficer(" + i + ")"),
        ) +
        row(
          "交情滿 12，每日收好友贈禮",
          btn(
            r.replyDate[i] === r.day ? "已領" : "收禮",
            "officerPresent(" + i + ")",
            true,
            f < 12 || r.replyDate[i] === r.day,
          ),
        ) +
        row(
          "副將 " + rank + " 階　·　每階提升戰技威力 7.5%",
          btn("訓練", "academy()"),
        )
      : row(
          objectives[k] + " " + Math.min(q, n) + "/" + q,
          n >= q
            ? btn("結交", "inviteOfficer(" + i + ")", true)
            : btn("前往", "seek('" + k + "')", true),
        ));
  modal(
    "officer",
    name,
    body,
    btn("組隊", "companyPanel()") +
      (f
        ? btn(
            r.retainers.includes(i + 1) ? "離隊" : "上陣",
            "toggleOfficer(" + i + ")",
            true,
          )
        : ""),
  );
}
function inviteOfficer(i) {
  const r = p.r,
    a = officers[i];
  if (!a || r.friendly[i] || (r.counts[a[3]] || 0) < a[4]) return;
  r.friendly[i] = 1;
  save();
  officerPanel(i);
}
function offerTea(i) {
  today();
  const r = p.r;
  if (!r.friendly[i] || r.giftDate[i] === r.day) return;
  if (!r.herb) return toast("採一株草藥先可以泡茶");
  r.herb--;
  r.friendly[i] = Math.min(9999, r.friendly[i] + 5);
  r.giftDate[i] = r.day;
  save();
  officerPanel(i);
}
function officerPresent(i) {
  today();
  const r = p.r;
  if (r.friendly[i] < 12 || r.replyDate[i] === r.day) return;
  r.replyDate[i] = r.day;
  r.fieldNotes++;
  p.cash += 5000;
  r.petFeed++;
  save();
  officerPanel(i);
  toast("兵書 +1 · 御獸糧 +1 · 銅錢 +5,000");
}
function toggleOfficer(i) {
  const r = p.r,
    slot = r.retainers.indexOf(i + 1),
    free = r.retainers.indexOf(0);
  if (!r.friendly[i]) return;
  if (slot >= 0) r.retainers[slot] = 0;
  else if (free >= 0) r.retainers[free] = i + 1;
  else return toast("隊伍已滿，先請一位離隊");
  save();
  companyPanel();
}
function companyCredit(k, n) {
  if (
    ![
      "boss",
      "voyage",
      "war",
      "dungeon",
      "cart",
      "defence",
      "guildwar",
    ].includes(k)
  )
    return;
  const r = p.r;
  for (const t of r.retainers.filter(Boolean)) {
    r.friendly[t - 1] = Math.min(9999, r.friendly[t - 1] + n);
    if (t === 5 && Math.random() < 0.2) r.petFeed++;
  }
  if (["cart", "war", "dungeon"].includes(k) && (r.counts[k] || 0) % 4 === 0) {
    r.fieldNotes++;
    note("戰利品 · 副將兵書 +1");
  }
}
function academy() {
  const r = p.r;
  modal(
    "academy",
    "幫會軍校",
    companyBanner() +
      "<p>持有兵書 " +
      num(r.fieldNotes) +
      " 本　·　銅錢 " +
      num(p.cash) +
      "<br>押鏢、國戰、副本、好友回禮同商城都可以攞到兵書。副將每階戰技威力加 7.5%。</p>" +
      officers
        .map(([name], i) => {
          const l = r.officerRank[i],
            cost = 1 + Math.floor(l / 3);
          return row(
            "<b>" +
              name +
              " · " +
              l +
              " 階</b><br><small>" +
              (l >= 20
                ? "已經圓滿"
                : cost + " 兵書、" + num(5000 * (l + 1)) + " 銅錢") +
              "</small>",
            r.friendly[i]
              ? btn("訓練", "trainOfficer(" + i + ")", true, l >= 20)
              : btn("招募", "officerPanel(" + i + ")"),
          );
        })
        .join(""),
    btn("組隊", "companyPanel()") +
      btn("幫會", "clanPanel()") +
      btn("商城", "mall(2)"),
  );
}
function trainOfficer(i) {
  const r = p.r,
    l = r.officerRank[i],
    cost = 1 + Math.floor(l / 3);
  if (!r.friendly[i] || l >= 20) return;
  if (r.fieldNotes < cost || p.cash < 5000 * (l + 1))
    return toast("兵書或銅錢不足");
  r.officerRank[i]++;
  r.fieldNotes -= cost;
  p.cash -= 5000 * (l + 1);
  save();
  academy();
}
function formationsPanel() {
  const r = p.r;
  modal(
    "formations",
    "小隊陣法",
    companyBanner() +
      "<p>最少要兩位副將同行先會生效。首三個陣直接加能力，後三個陣會喺交戰時發動。升級陣法要消耗秘笈同兵書。</p>" +
      formations
        .map(([name, style, detail, amount], i) => {
          const s = r.teamBooks[i],
            n = s + 1;
          return (
            '<div class="discipline' +
            (r.cohort === i ? " picked" : "") +
            '">' +
            row(
              "<b>" +
                name +
                " · " +
                s +
                "階</b>　" +
                style +
                "<br><small>" +
                detail +
                (amount
                  ? " +" +
                    (100 * amount[0] + 100 * s * amount[1]).toFixed(1) +
                    "%"
                  : " 威力 " + (100 + s * 10) + "%") +
                "</small>",
              btn(
                r.cohort === i ? "使用中" : "變陣",
                "p.r.cohort=" + i + ";save();formationsPanel()",
                r.cohort !== i,
                r.cohort === i,
              ),
            ) +
            (r.cohort === i
              ? row(
                  s >= 10 ? "已滿" : "兵書 " + n + " 本，秘笈 " + 3 * n + " 本",
                  btn(
                    s >= 10 ? "已滿" : "習陣",
                    "trainForm(" + i + ")",
                    true,
                    s >= 10,
                  ),
                )
              : "") +
            "</div>"
          );
        })
        .join(""),
    btn("組隊", "companyPanel()") +
      btn("幫會軍校", "academy()") +
      btn("商城", "mall(2)"),
  );
}
function trainForm(i) {
  const r = p.r,
    n = r.teamBooks[i] + 1;
  if (n > 11 || n < 1 || n === 11) return;
  if (r.book < 3 * n || r.fieldNotes < n) return toast("秘笈或兵書不足");
  r.book -= 3 * n;
  r.fieldNotes -= n;
  r.teamBooks[i]++;
  save();
  formationsPanel();
}
const companySlots = [
  [
    [-99, 61],
    [99, 61],
    [-190, 118],
    [190, 118],
  ],
  [
    [-154, -91],
    [154, -91],
    [-105, 93],
    [105, 93],
  ],
  [
    [-110, 55],
    [-190, 120],
    [-278, 56],
    [-359, 123],
  ],
  [
    [-126, -106],
    [126, -106],
    [126, 106],
    [-126, 106],
  ],
  [
    [0, -136],
    [132, 12],
    [0, 139],
    [-132, 12],
  ],
  [
    [-77, 98],
    [77, 98],
    [-168, -77],
    [168, -77],
  ],
];
function companySlot(g, i) {
  if (i >= 4) return backupPos(g, i - 4);
  const origin = g.hero,
    [dx, dy] = companySlots[p.r.cohort][i % 4];
  return { x: origin.x + dx * origin.face, y: origin.y + dy };
}
function companyTarget(g, a, enemy, list) {
  const h = g.hero,
    war = g === game;
  if (!war && !enemy) return null;
  const pool = list.filter(
    (m) => (war ? m.hp > 0 : m.alive) && distance(m, a) < 501,
  );
  if (p.r.teamOrders === 1) {
    let e = nearest(
      a,
      pool.filter((m) => m.boss || m.kind === 3 || m.elite || m.sapper),
    );
    if (e) return e;
  }
  if (p.r.teamOrders === 2) return nearest(h, pool);
  return (war ? enemy?.hp > 0 : enemy?.alive) && distance(a, enemy) < 588
    ? enemy
    : nearest(a, pool);
}
function companySpell(g, a, m, dt) {
  a.aid = (a.aid ?? 2) - dt;
  if (a.aid > 0) return;
  const war = g === game,
    h = g.hero,
    r = p.r,
    j = a.officer,
    v = officerAmp(j),
    am = g.stats.atk * v,
    list = war
      ? g.units.filter((t) => t.side && t.hp > 0)
      : W.mobs.filter((t) => t.alive);
  if (j === 5) {
    if (h.hp >= g.stats.hp * 0.7 && (!g.cart || g.cart.hp >= g.cart.max * 0.7))
      return;
    h.hp = Math.min(g.stats.hp, h.hp + g.stats.hp * 0.094 * v);
    if (g.cart)
      g.cart.hp = Math.min(g.cart.max, g.cart.hp + g.cart.max * 0.066 * v);
    a.aid = 8;
  } else {
    if (!m || distance(m, a) > 546) return;
    a.aid = [8, 4, 6, 5, 7][j];
    if (j === 0) {
      if (war) g.soulGuard = Math.max(g.soulGuard || 0, 0.97 * v);
      else g.shield = Math.max(g.shield, 0.97 * v);
    } else {
      const targets = [
        m,
        ...list.filter((u) => u !== m && distance(u, m) < 211),
      ].slice(0, [0, 3, 4, 1, 6][j]);
      for (let t of targets) {
        let dmg =
          am *
          [0, 0.69, 0.75, 1.9, 0.98][j] *
          (j === 3 && t.hp < t.max * 0.3 ? 2 : 1);
        if (j === 2 && !t.boss && t.kind !== 3 && !t.structure) {
          if (war) t.stunT = 1.21;
          else t.stun = 1.21;
        }
        if (war) {
          hit(t, dmg);
          fx("arrow", a, { tx: t.x, ty: t.y }, 0.17);
        } else {
          fxW(
            "shot",
            a.x,
            a.y - 47,
            { tx: t.x, ty: t.y - 33, c: "#9dd5ff" },
            0.25,
          );
          deal(t, dmg, false);
        }
      }
    }
  }
  let phrase = ["護主", "連珠", "寒雷", "破影", "靈咒", "甘泉"][j];
  if (war) label(a, phrase, "#80f2ca", 18);
  else pop(a, phrase, "#98fcff", 16);
}
function formationStep(g, dt) {
  const r = p.r,
    k = r.cohort;
  if (k < 3 || companySize() < 2) return;
  if ((g.cohortT = (g.cohortT ?? 3) - dt) > 0) return;
  const h = g.hero,
    v = 1 + 0.1 * r.teamBooks[k],
    war = g === game;
  const pool = (
    war
      ? g.units.filter((t) => t.side && t.hp > 0)
      : g.mobs.filter((t) => t.alive)
  )
    .filter((m) => distance(m, h) < 435)
    .sort((a, b) => distance(h, a) - distance(h, b));
  if (!pool.length) {
    g.cohortT = 0.65;
    return;
  }
  g.cohortT = [8, 6, 10][k - 3];
  if (k === 5) {
    h.hp = Math.min(g.stats.hp, h.hp + g.stats.hp * 0.12 * v);
    if (war) g.soulGuard = Math.max(g.soulGuard || 0, 1.4 * v);
    else W.shield = Math.max(W.shield, 1.4 * v);
  } else
    for (const m of pool.slice(0, k === 3 ? 15 : 5)) {
      if (k === 3 && m.kind !== 3 && !m.boss && !m.structure) {
        if (war) m.stunT = v * 2;
        else m.stun = v * 2;
      }
      let dmg = g.stats.atk * (k === 3 ? 0.6 : 1.68) * v;
      if (war) {
        hit(m, dmg);
        fx("bolt", m, { origin: h }, 0.41);
      } else {
        deal(m, dmg, false);
        fxW("bolt", m.x, m.y, { c: "#baedff" }, 0.29);
      }
    }
  if (war) {
    label(h, formations[k][0], "#dcffb4", 18);
    fx("ring", h, { r: 332, c: "#71ffe4" }, 0.46);
  } else {
    pop(h, formations[k][0], "#b5ffe8", 20);
    fxW("halo", h.x, h.y, { r: 304, c: "#76ffd3" });
  }
}
function recruitCompany(g) {
  const r = p.r;
  r.retainers.forEach((n, i) => {
    if (!n) return;
    let q = companySlot(g, i),
      j = n - 1,
      v = officerAmp(j);
    let u = soldier(
      0,
      j === 0 || j === 3 ? 1 : 2,
      clamp(q.x, 52, 1082),
      clamp(q.y, 165, 562),
      Math.round(g.stats.hp * v * (j === 0 ? 0.44 : 0.29)),
      g.stats.atk * 0.204 * v,
      196,
    );
    u.officer = j;
    u.station = i;
    u.aid = 1 + i * 0.52;
    u.range = [76, 329, 239, 97, 174, 198][j];
  });
}
function officerTurn(g, u, list, dt) {
  const h = g.hero,
    m = companyTarget(g, u, g.lock || nearest(h, list), list);
  companySpell(g, u, m, dt);
  const pos = companySlot(g, u.station);
  if (!m || distance(u, h) > 405 || !m.side || m.hp <= 0) {
    if (distance(u, pos) > 19) move(u, pos.x, pos.y, dt);
    return;
  }
  if (distance(u, m) > u.range) move(u, m.x, m.y, dt);
  else if (u.cd <= 0) {
    u.face = u.x > m.x ? -1 : 1;
    u.swing = 0.24;
    u.cd = 0.83;
    if (u.kind === 2) fx("arrow", u, { tx: m.x, ty: m.y }, 0.23);
    else fx("spark", m, {}, 0.15);
    hit(m, u.atk);
  }
}
function paintOfficer(u, size) {
  const im = worldArt("guards0");
  if (!im.naturalWidth) return;
  const w = im.naturalWidth / 3,
    h = im.naturalHeight / 2;
  if (u.face < 0) ctx.scale(-1, 1);
  ctx.drawImage(
    im,
    (u.officer % 3) * w + 1,
    Math.floor(u.officer / 3) * h + 2,
    w - 3,
    h - 4,
    -size * 0.5,
    -size,
    size,
    size,
  );
}
