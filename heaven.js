"use strict";
// The 12 campaigns share the field's movement, collision and telegraph rules.
// Their patterns and the three-piece techniques are separate from voyage loot.
const heavenCourts = [
  [
    "甘霖古關",
    "雨師青獬",
    "碧霖",
    "踏雨尋泉",
    "跟住泉眼移動，兩邊會降落急雨。",
    "春回",
    "回復 18% 氣血，泉水轟擊最近三敵。",
    "#6cfade",
  ],
  [
    "千帆燈港",
    "鯨燈船長",
    "滄帆",
    "孤燈引航",
    "由船尾去船頭，順序點燈避開錨鏈。",
    "領航",
    "修復鏢車、軍旗同附近友軍 12% 耐久，炮擊五敵。",
    "#ffc780",
  ],
  [
    "赤銅劍塢",
    "百刃劍傀",
    "千鑄",
    "封爐劍陣",
    "穿過交叉劍光，搵無劍嘅一格。",
    "百煉",
    "六劍連斬氣血最高嘅敵人。",
    "#ff9857",
  ],
  [
    "歲寒梅嶺",
    "吹雪琴姬",
    "寒梅",
    "踏雪聽琴",
    "順序踩宮、商、角，琴弦會封住後路。",
    "凝霜",
    "冰封身邊八名小怪兩秒，附帶傷害。",
    "#ffc3ed",
  ],
  [
    "火山鳳臺",
    "炎羽鳳祖",
    "燼羽",
    "浴火重生",
    "火浪向外擴散，走入鳳眼企穩。",
    "涅槃",
    "半血以下即回三成氣血，否則灼燒八敵。",
    "#ff6b43",
  ],
  [
    "隕玉棋坪",
    "玉甲弈仙",
    "弈天",
    "黑白劫",
    "跟提示揀活眼，避開落子嘅交叉位。",
    "先手",
    "最長冷卻嘅一招減 8 秒，重擊最近敵人。",
    "#f3f8cf",
  ],
  [
    "黃泉橋",
    "還魂傘鬼",
    "渡魂",
    "借傘還魂",
    "記低招魂燈次序，燈熄前過橋。",
    "引渡",
    "斬向最虛弱嘅敵人，對殘血敵人傷害加倍兼回氣血。",
    "#cd97ff",
  ],
  [
    "虹晶窟",
    "六翼虹蛾",
    "幻彩",
    "折光幻蝶",
    "先追光繭，再跟住佢沿弧線轉彎。",
    "虹光",
    "打出十二道折射光，分散攻擊附近所有目標。",
    "#e7aaff",
  ],
  [
    "黑潮沉殿",
    "深潮螺王",
    "玄淵",
    "潮汐內旋",
    "踏入螺心，到潮水退卻前留喺結界內。",
    "鎮海",
    "護體三秒，潮水沖擊最近敵人。",
    "#67dbff",
  ],
  [
    "雷鼓雲城",
    "震天鼓神",
    "鳴雷",
    "奔雷擊鼓",
    "踩鼓點引雷，落雷前離開原地。",
    "驚雷",
    "震暈附近小怪一秒，雷擊十敵，四招冷卻各減一秒。",
    "#ffe176",
  ],
  [
    "白夜月宮",
    "抱月玉狐",
    "望舒",
    "月缺月圓",
    "走入月牙避開暗面，月光會左右擺動。",
    "盈月",
    "回復 10% 氣血，四招冷卻各減三秒。",
    "#dee1ff",
  ],
  [
    "曦輪天闕",
    "雙曜天尊",
    "日冕",
    "日月同天",
    "先踏兩極，再守住日心，最後逆序封住三輪。",
    "合璧",
    "日輪轟擊六敵，月輪再連斬強敵三次，護體一秒。",
    "#ffdb71",
  ],
].map(([name, boss, set, move, hint, skill, benefit, color], i) => ({
  i,
  j: i % 6,
  c: Math.floor(i / 6),
  lv: 200 * (i + 1),
  art: "heavenLand" + Math.floor(i / 2),
  name,
  boss,
  set,
  move,
  hint,
  skill,
  benefit,
  color,
}));
const courtPieces = ["冠", "護腕", "腰帶"];
function courtOpen(i) {
  const q = heavenCourts[i],
    r = p.r;
  return (
    !!q &&
    (!!r.heavenWins[i] ||
      (p.lv >= q.lv && (i !== 11 || r.heavenWins.slice(0, 11).every(Boolean))))
  );
}
function courtNext() {
  return heavenCourts.find((q) => !p.r.heavenWins[q.i]) || heavenCourts[11];
}
function courtBonus(i) {
  return i < 0
    ? 0
    : stamps(p.r.heavenLoot[i]) * 4 + stamps(p.r.heavenStars[i]) * 2;
}
function courtAmp() {
  const r = p.r;
  return !r
    ? 1
    : 1 +
        (courtBonus(r.heavenActive - 1) +
          Math.min(12, Math.floor(r.outFame / 500))) /
          100;
}
function courtSet(i) {
  if (i < 0 || !p.r.heavenLoot[i]) return;
  const life = W.hero && W.stats ? W.hero.hp / W.stats.hp : 1;
  p.r.heavenActive = i + 1;
  save();
  if (W.hero && W.stats && !game) {
    W.stats = worldStats();
    W.hero.hp = Math.min(W.stats.hp, Math.round(W.stats.hp * life));
  }
  courtDetail(i);
  toast("換上「" + heavenCourts[i].set + "」");
}
function courtPiece(i) {
  const r = p.r,
    q = heavenCourts[i],
    k = stamps(r.heavenLoot[i]);
  if (k >= 3) return "";
  r.heavenLoot[i] |= 1 << k;
  if (!r.heavenActive) r.heavenActive = i + 1;
  if (k === 2) {
    r.heavenTrack = 0;
    note("集齊「" + q.set + "」 · " + q.skill + " 解鎖", q.color);
  } else r.heavenTrack = i + 1;
  const name = q.set + courtPieces[k];
  note("天關掉落 · " + name + "　" + (k + 1) + "/3", q.color);
  return name;
}
function courtCredit(k) {
  const r = p.r,
    i = r.heavenTrack - 1;
  if (i < 0 || r.heavenLoot[i] === 7) return;
  const group = stampKinds.findIndex((t) => t[1].includes(k));
  if (group < 0 || r.heavenExtra[i] & (1 << group)) return;
  r.heavenExtra[i] |= 1 << group;
  const item = courtPiece(i);
  if (item)
    toast(
      "旅程獲得 " +
        item +
        (r.heavenLoot[i] === 7 ? "　·　已集齊一套" : "　·　再完成另一類活動"),
    );
}
function courtTrack(i) {
  const r = p.r;
  if (!r.heavenWins[i] || r.heavenLoot[i] === 7) return;
  r.heavenTrack = i + 1;
  save();
  courtRoutes();
}
function courtEnd(v, win) {
  const i = v.i,
    t = v.t,
    r = p.r,
    q = heavenCourts[i],
    first = !r.heavenWins[i];
  let body =
    courtBanner(q) +
    row(
      horizonTier[t] + "　破招 " + v.passes + "/3",
      Math.ceil(W.elapsed) + " 秒",
    );
  if(win&&gateDue80()&&i===r.gate80&&!v.personal){
    win=false;body+=row("天關突破要親手出招","歷練已存起");
  }
  if (win) {
    r.heavenWins[i]++;
    gateWin80(v);
    r.heavenStars[i] |= 1 << t;
    r.heavenTime[i] = Math.min(r.heavenTime[i] || 999, Math.ceil(W.elapsed));
    const piece = courtPiece(i);
    const steel = first ? 8 : 2 + t * 2,
      coins = first ? 360 : 60 + 60 * t;
    r.universalSteel += steel;
    p.gold += coins;
    addLoot(drop(p.lv >= 220 ? 6 : 5));
    if (r.autoEquip) wearBest();
    if (first && p.lv < summitLevel)
      grantLevels(Math.min(summitLevel - p.lv, 5));
    else experience(roomXP80(t, q.lv));
    body += row(
      piece
        ? courtArt(i, stamps(r.heavenLoot[i]) - 1) +
            " " +
            piece +
            "　" +
            stamps(r.heavenLoot[i]) +
            "/3"
        : "套裝已齊 · " + q.skill,
      "萬用鋼 +" + steel + "　元寶 +" + coins,
    );
    if (first && i === 11)
      body +=
        "<p>日月重新分開，十二座關城同時燃起烽火。你已經打通十二天關。仲有地宮、三階破招同配飾可以收集，滿級經驗繼續換到百鍊令。</p>";
    else if (r.heavenLoot[i] !== 7)
      body +=
        "<p>已追蹤「" +
        q.set +
        "」。再贏一次補一件，或者完成唔同類別嘅旅程活動，每類補一件。</p>";
    else
      body +=
        "<p>裝備「" +
        q.set +
        "」後，戰鬥時會自動使出" +
        q.skill +
        "。" +
        q.benefit +
        "</p>";
    save();
    tone(460, 1500, 0.5);
  } else
    body += "<p>" + q.hint + " 用 Q 輕功去目標位置，探路難度會幫你行。</p>";
  modal(
    "courtResult",
    win ? (first ? "天關初破" : "天關大捷") : "暫時撤退",
    body,
    btn("返程", "leaveVoyage()") +
      btn("再戰", "beginVoyage(" + i + "," + t + ",false,null,true)") +
      btn(win ? "睇套裝" : "睇攻略", "leaveVoyage(true)", true),
    false,
  );
}
function courtPattern(d, pt, danger, spot, order, hold, safe) {
  const s = d.s,
    i = d.i - 30,
    center = pt(0, 0),
    tone = heavenCourts[i].color;
  d.duration += s * 0.25;
  const ring = (x, y, r, label) => spot(pt(x, y), r, label, tone);
  const line = (y, t, label) => danger(pt(0, y), 42, t, 1, label, "lane");
  const wave = (t, r) =>
    danger(center, r, t, 1, "火浪", "wave", { thickness: 38 });
  const track = (start) =>
    danger(pt(0, 0), 90, start, start + 0.2, "落雷", "trace", {
      capture: start - 0.26,
      marked: false,
    });
  switch (i) {
    case 0:
      ring(-130, 145, 133, "泉眼");
      hold("跟泉眼接雨", 0.35 + s * 0.04);
      for (let j = -1; j <= 1; j += 2)
        danger(pt(318 * j, 20), 100, 0.36, 0.97, "急雨");
      break;
    case 1:
      ring(-213, 165, 98, "尾燈");
      if (s > 0) ring(0, 75, 90, "舷燈");
      ring(200, 136, 90, "帆燈");
      line(-14, 0.48, "錨鏈");
      order("沿住燈光出港");
      break;
    case 2: {
      const a = s === 1 ? pt(0, -228) : pt(317, 0);
      for (let j of [-1, 1])
        danger(center, 60, 0.47, 0.98, "劍光", "slash", {
          dx: 0.8,
          dy: j * 0.6,
        });
      danger(s === 1 ? pt(317, 0) : pt(0, -228), 131, 0.39, 1, "封爐");
      safe(a, "去交叉劍光嘅空位");
      break;
    }
    case 3:
      ring(-230, 172, 91, "宮");
      ring(-15, 76, 84, "商");
      if (s !== 0) ring(211, -79, 92, "角");
      line(248, 0.42, "斷弦");
      if (s > 0) line(153, 0.82, "斷弦");
      order("踏梅彈琴");
      break;
    case 4:
      ring(0, 0, 76, "鳳眼");
      wave(0.27, 485);
      if (s) wave(0.57, 369);
      hold("入火浪中心", 0.32 + s * 0.04);
      break;
    case 5: {
      const target = [1, 3, 0][s],
        cells = [
          [-224, -103],
          [215, -110],
          [-211, 136],
          [226, 142],
        ];
      cells.forEach(([x, y], j) =>
        j === target
          ? ring(x, y, 109, "活眼")
          : danger(pt(x, y), 140, 0.45, 1, "落子"),
      );
      hold("守住唯一活眼", 0.39);
      break;
    }
    case 6:
      ring(-230, 89, 87, "引魂");
      ring(0, -26, 85, "過橋");
      ring(233, 87, 90, "歸去");
      order("依次點三盞魂燈");
      danger(pt(-230, 89), 100, 0.66, 0.97, "追魂");
      if (s === 2) danger(pt(0, -26), 92, 0.79, 0.96, "追魂");
      break;
    case 7:
      ring(-214, 89, 127, "光繭");
      hold("跟光繭轉彎", 0.37);
      danger(center, 92, 0.42, 1, "虹刃");
      break;
    case 8: {
      const a = pt(s === 1 ? -165 : 140, 138);
      spot(a, 106, "螺心", tone);
      danger(a, 144, 0.53, 1, "黑潮", "outside");
      hold("入螺心避潮", 0.41);
      break;
    }
    case 9:
      ring(-218, 149, 97, "初鼓");
      ring(20, 0, 97, "二鼓");
      ring(239, 138, 101, "收鼓");
      track(0.48);
      if (s > 0) track(0.75);
      order("擊鼓後即走");
      break;
    case 10:
      ring(0, -129, 122, "月光");
      hold("跟住月牙行", 0.41);
      danger(pt(0, 157), 77, 0.33, 1, "月影", "lane");
      break;
    case 11:
      if (s === 0) {
        ring(-201, 131, 96, "日");
        ring(201, -91, 96, "月");
        order("先日後月");
        line(230, 0.47, "蝕");
      } else if (s === 1) {
        ring(0, 0, 74, "日心");
        wave(0.31, 520);
        wave(0.59, 450);
        hold("守住日心", 0.4);
      } else {
        ring(234, 120, 88, "月");
        ring(0, -60, 88, "星");
        ring(-216, 122, 88, "日");
        track(0.62);
        order("月、星、日逆轉三輪");
      }
  }
}
function courtMotion(d, f) {
  const a = d.spots[0],
    o = d.o;
  switch (d.i - 30) {
    case 0:
      a.x = o.x + d.mirror * (-130 + 312 * f);
      a.y = o.y + 145 - 58 * Math.sin(f * 5);
      break;
    case 7:
      a.x = o.x - d.mirror * 212 * Math.cos(f * 3.5);
      a.y = o.y + 191 * Math.sin(f * 3.5);
      break;
    case 10:
      a.x = o.x + d.mirror * 209 * Math.sin(f * 5.45);
      a.y = o.y - 82 - 57 * Math.cos(f * 5.45);
      break;
  }
}

function courtPulse(g, visible) {
  const r = p.r,
    i = r.heavenActive - 1,
    s = g || W,
    a = s.stats,
    h = s.hero;
  if (i < 0 || r.heavenLoot[i] !== 7 || h.hp <= 0) return;
  const foes = visible
    .filter((x) => x.hp > 0 && (g || !W.lab || labSight(W.lab, h, x)))
    .sort((x, y) => distance(x, h) - distance(y, h));
  if (!foes.length) return;
  const q = heavenCourts[i],
    c = q.color;
  if (g) {
    fx("ring", h, { r: 211, c }, 0.68);
    label(h, q.skill, c, 22);
  } else {
    fxW("halo", h.x, h.y, { r: 243, c }, 0.74);
    pop(h, q.skill, c, 23);
  }
  function shoot(m, n) {
    if (!m || m.hp <= 0) return;
    if (g) {
      fx("bolt", m, { origin: h }, 0.35);
      hit(m, n * a.atk);
    } else {
      fxW("bolt", m.x, m.y, { c }, 0.34);
      deal(m, n * a.atk, false);
    }
  }
  function heal(n) {
    h.hp = Math.min(a.hp, h.hp + n * a.hp);
  }
  function ward(t) {
    if (g) g.soulGuard = Math.max(g.soulGuard || 0, t);
    else W.shield = Math.max(W.shield || 0, t);
  }
  function spray(n, power, stun = 0) {
    for (let m of foes.slice(0, n)) {
      if (
        stun &&
        !m.boss &&
        !m.voyager &&
        !m.demon &&
        !m.structure &&
        m.kind !== 3
      ) {
        const key = g ? "stunT" : "stun";
        m[key] = Math.max(m[key] || 0, stun);
      }
      shoot(m, power);
    }
  }
  function burst(n, power) {
    const list = foes.slice().sort((a, b) => b.hp - a.hp);
    for (let j = 0; j < n; j++)
      shoot(
        list.find((m) => m.hp > 0),
        power,
      );
  }
  const cd = g ? g.cd : W.cool;
  function haste(n, one = false) {
    let id = 0;
    for (let j = 1; j < 4; j++) if (cd[j] > cd[id]) id = j;
    for (let j = 0; j < 4; j++)
      if (!one || id === j) cd[j] = Math.max(0, cd[j] - n);
  }
  switch (i) {
    case 0:
      heal(0.18);
      spray(3, 1.5);
      break;
    case 1:
      for (const m of (g
        ? g.units.filter((x) => !x.side && x !== h && distance(h, x) < 510)
        : [W.flag, W.passenger, W.out?.cart]
      ).slice(0, 18))
        if (m?.hp > 0 && m.max) m.hp = Math.min(m.max, m.hp + m.max * 0.12);
      spray(5, 2);
      break;
    case 2:
      burst(6, 1.82);
      break;
    case 3:
      spray(8, 1.6, 2);
      break;
    case 4:
      if (h.hp < a.hp * 0.5) heal(0.3);
      else spray(8, 2.3);
      break;
    case 5:
      haste(8, true);
      shoot(foes[0], 4);
      break;
    case 6: {
      const m = foes.slice().sort((a, b) => a.hp - b.hp)[0],
        weak = m.hp < m.max * 0.4;
      shoot(m, weak ? 15 : 7.5);
      if (weak) heal(0.15);
      break;
    }
    case 7:
      for (let j = 0; j < 12; j++) shoot(foes[j % foes.length], 0.91);
      break;
    case 8:
      ward(3);
      shoot(foes[0], 4);
      break;
    case 9:
      spray(10, 1.49, 1);
      haste(1);
      break;
    case 10:
      heal(0.1);
      haste(3);
      break;
    case 11:
      spray(6, 2.5);
      burst(3, 2.4);
      ward(1);
      break;
  }
}
