"use strict";
// The sanctum uses the same attacks, pets and drops as the overworld.
// Stage thresholds apply to every source of damage, including followers.
const demonBook = [
  [
    "萬枝鹿君",
    18,
    "青篁",
    "翠竹林嘅老鹿飲過魔泉，蔓藤沿住鏢路纏住整隊人。",
    "離開綠色荊棘圈",
    "暴擊 +10%",
  ],
  [
    "玄冰蟹將",
    60,
    "冰川",
    "蟹將拖走最後一艘糧船。潮水嚟之前，要將佢逼返上岸。",
    "離開橫向冰潮",
    "急速 +10%",
  ],
  [
    "焚嶺牛魔",
    160,
    "赤燼",
    "赤甲軍敗退，火牛鑿穿山脊，熔岩就嚟淹到城樓。",
    "走避三道追蹤落火",
    "猛攻 +12%",
  ],
  [
    "蝕月蛇姬",
    300,
    "幻蝶",
    "舊王陵下藏住一面月鏡，軍中斥候照過之後就認唔出自己人。",
    "走近陣心避毒霧",
    "吸血 +2%",
  ],
  [
    "千機天尊",
    800,
    "銅羽",
    "機城停工百年，今朝銅鐘忽然自鳴。守城巨像認定你係入侵者。",
    "向斜角避開十字光刃",
    "氣血 +18%",
  ],
  [
    "墜日天王",
    1600,
    "天煌",
    "皇城上空出現第二個太陽。扭轉星環先可以封住天門。",
    "離開光扇同星爆",
    "攻擊氣血 +8%",
  ],
];
const trialModes = ["同行", "親征", "天劫"],
  sigilActs = ["破甲", "結盾", "救援"],
  sigilThreat = ["鐵甲回天", "滅世重擊", "困魂鎖鏈"];
function wingMod() {
  const w = p.r?.wing || 0;
  return (
    1 +
    0.02 * (p.r?.plume?.reduce((s, n) => s + n, 0) || 0) +
    (w === 6 ? 0.08 : 0)
  );
}
function wingPrice(n) {
  return 3 + 2 * n + Math.floor((n * n) / 3);
}
function wingView(i, banner = false) {
  return (
    '<i class="demonArt ' +
    (banner ? "feather" : "") +
    '" style="background-position:' +
    (i % 3) * 50 +
    "% " +
    (i > 2 ? 100 : 0) +
    '%"></i>'
  );
}
function wingsPanel() {
  const r = p.r;
  let body =
    "<center>全部羽翼永久加成 · 攻擊及氣血 +" +
    2 * r.plume.reduce((s, n) => s + n, 0) +
    "%</center>" +
    "<p>每級永久增加 2% 攻擊同氣血。另有一項穿戴效果，收起羽翼會取消穿戴效果。轉生保留。</p>";
  for (let i = 0; i < 6; i++) {
    const d = demonBook[i],
      rank = r.plume[i],
      cost = wingPrice(rank);
    body +=
      '<div class="demonRow">' +
      wingView(i, true) +
      "<div><b>" +
      d[2] +
      "翼 · " +
      rank +
      " 階</b><br>" +
      d[5] +
      "<br><small>" +
      d[0] +
      "　翎羽 " +
      r.feathers[i] +
      "/" +
      cost +
      "</small></div><div>" +
      btn(
        rank ? "升階" : "合成",
        "infusePlume(" + i + ")",
        false,
        r.feathers[i] < cost,
      ) +
      (rank
        ? btn(
            r.wing === i + 1 ? "收起" : "穿戴",
            "wearPlume(" + (r.wing === i + 1 ? 0 : i + 1) + ")",
            r.wing === i + 1,
          )
        : btn("前往", "sanctumDetail(" + i + ")")) +
      "</div></div>";
  }
  modal(
    "wings",
    "天羽閣",
    body,
    btn("角色", "worldPanel('character')") +
      btn("封魔台", "sanctumPanel()", true),
  );
}
function infusePlume(i) {
  const r = p.r,
    cost = wingPrice(r.plume[i]);
  if (r.feathers[i] < cost) return;
  r.feathers[i] -= cost;
  r.plume[i]++;
  if (!r.wing) r.wing = i + 1;
  save();
  wingsPanel();
  toast(demonBook[i][2] + "翼 · " + r.plume[i] + " 階");
}
function wearPlume(n) {
  if (n && !p.r.plume[n - 1]) return;
  p.r.wing = n;
  save();
  wingsPanel();
}
function paintPlume(context, scale, t) {
  const w = p.r?.wing;
  if (!w) return;
  const pic = worldArt("regalia");
  if (!pic.naturalWidth) return;
  const i = w - 1,
    width = pic.naturalWidth / 3,
    height = pic.naturalHeight / 2;
  context.save();
  context.translate(0, -scale * 0.44 + Math.sin(2.5 * t) * 2);
  context.drawImage(
    pic,
    width * (i % 3) + 2,
    Math.floor(i / 3) * height + 2,
    width - 4,
    height - 4,
    -scale * 0.99,
    -scale * 1.03,
    scale * 1.98,
    scale * 1.56,
  );
  context.restore();
}
function sanctumPanel(tier = p.r.trialTier) {
  today();
  let r = p.r;
  r.trialTier = tier;
  let body =
    '<div class="rank">' +
    trialModes
      .map((n, i) => btn(n, "sanctumPanel(" + i + ")", i === tier))
      .join("") +
    "</div><p>帶紅袖、岳騰同青蘿出戰。" +
    [
      "隊友會幫手破招，自己出手有額外獎賞。",
      "親自破招，失手三次就會敗陣。",
      "親自破招，失手兩次就會敗陣。",
    ][tier] +
    " 每尊魔王每日首勝多兩根翎羽。</p>";
  for (let i = 0; i < 6; i++) {
    const [name, lv, wing] = demonBook[i];
    body +=
      '<div class="demonRow">' +
      wingView(i) +
      "<div><b>" +
      name +
      "　Lv." +
      lv +
      "</b><br><small>" +
      slots[i] +
      " · " +
      wing +
      "翼　" +
      (r.trialDay[i] !== r.day
        ? '<span class="gold">首勝 +2</span>'
        : "已首勝") +
      "<br>" +
      trialModes[tier] +
      " · " +
      r.trialWins[i + tier * 6] +
      " 勝</small></div>" +
      btn("詳情", "sanctumDetail(" + i + ")", p.lv >= lv) +
      "</div>";
  }
  modal(
    "sanctum",
    "封魔台",
    body,
    btn("野外首領", "worldPanel('boss')") + btn("天羽閣", "wingsPanel()", true),
  );
}
function sanctumDetail(i) {
  const d = demonBook[i],
    r = p.r,
    t = r.trialTier;
  let body =
    '<div class="trialIntro">' +
    wingView(i) +
    "<div><b>" +
    trialModes[t] +
    " · Lv." +
    d[1] +
    "</b><p>" +
    d[3] +
    "</p><b>" +
    d[4] +
    "</b></div></div>" +
    "<h3>三段交戰</h3>魔王殘血到七成、三成半會封印一位隊友。先擊殺鎖魂獸救人，再攻擊魔王。見到蓄力提示，點畫面左邊相應嘅戰術，或者用鍵盤。" +
    '<div class="many trialLegend">' +
    sigilActs
      .map(
        (s, j) =>
          "<span>" +
          sigilThreat[j] +
          "<br><b>" +
          "QER"[j] +
          "　" +
          s +
          "</b></span>",
      )
      .join("") +
    "</div>" +
    "<p>" +
    [
      "四秒內冇落令，隊友會幫手。",
      "限時 3.5 秒。失手三次就輸。",
      "限時 2.4 秒。失手兩次就輸。",
    ][t] +
    " 限時四分鐘，手動成功破招三次多一根翎羽。</p>" +
    "<h3>指定部位 · " +
    slots[i] +
    "</h3>必得赤裝或以上。180 級起有天命裝，220 級起有聖曜裝。另有" +
    d[2] +
    "翎羽 ×" +
    [1, 3, 5][t] +
    "。";
  modal(
    "trialIntro",
    d[0],
    body,
    btn("返回", "sanctumPanel()") +
      btn("羽翼", "wingsPanel()") +
      btn(
        p.lv < d[1] ? "Lv." + d[1] + " 開放" : "挑戰",
        "startSanctum(" + i + ")",
        true,
        p.lv < d[1],
      ),
  );
}
function startSanctum(i, tier = p.r.trialTier) {
  let [name, lv] = demonBook[i];
  if (p.lv < lv) return;
  newMap("sanctum", name, "temple", p.lv, 845, 692);
  const a = (W.stats = worldStats()),
    t = tier,
    b = spawn(1270, 639, i, true, true);
  // A geared hero shortens the fight. Cap how far an undergeared
  // character falls behind without erasing their equipment advantage.
  const weighted =
    0.68 * a.atk +
    0.32 *
      clamp(
        (340 + p.lv * 40) * (1 + Math.log2(1 + p.lv / 25)),
        a.atk * 0.24,
        a.atk * 2,
      );
  b.hp = b.max = Math.round(weighted * [218, 330, 485][t] * (1 + i * 0.055));
  b.atk = a.hp * [0.03, 0.048, 0.062][t];
  b.demon = true;
  b.name = name;
  b.next = 2;
  b.cd = 1.2;
  W.trial = {
    i,
    t,
    b,
    power: weighted,
    phase: 0,
    guards: [],
    pattern: 0,
    act: null,
    runes: [],
    nextAct: 3,
    bind: -1,
    freeze: 0,
    miss: 0,
    good: 0,
    aid: 0,
  };
  worldArt("demons");
  W.target = b;
  W.enemy = b;
  p.r.afk = true;
  W.sanctumHUD = "";
  $("counter").hidden = false;
  announce(name + " · 破封");
  save();
  updateTrialUI();
}
function hitLimit(m, d) {
  const t = W.trial;
  if (!m.demon) return d;
  if (t.guards.some((g) => g.alive)) return 0;
  const floor = Math.ceil(m.max * [0.7, 0.35, 0][t.phase]);
  return Math.max(0, Math.min(d, m.hp - floor, Math.ceil(m.max * 0.042)));
}
function summonWard(t) {
  const b = t.b;
  t.phase++;
  t.bind = (t.phase + t.i) % 3;
  t.act = null;
  t.freeze = 0;
  t.runes = [];
  t.guards = [];
  t.nextAct = W.elapsed + 4;
  const n = 2 + t.phase;
  for (let j = 0; j < n; j++) {
    let a = (Math.PI * 2 * j) / n + 1.07;
    const m = spawn(
      b.x + 235 * Math.cos(a),
      b.y + 192 * Math.sin(a),
      t.i,
      true,
      false,
    );
    m.high = true;
    m.name = "鎖魂獸";
    m.sealGuard = true;
    m.hp = m.max = Math.round(t.power * (6 + t.t * 2));
    m.atk = W.stats.hp * 0.029;
    t.guards.push(m);
  }
  const name = ["紅袖", "岳騰", "青蘿"][t.bind];
  W.target = W.enemy = null;
  announce(name + " 被困 · 擊敗鎖魂獸");
  note("斬殺全部鎖魂獸救出" + name);
}
function prepareAct(t) {
  const id = (t.i + Math.floor(rand(0, 3))) % 3;
  const time = [4, 3.5, 2.4][t.t];
  t.act = { id, total: time, left: time };
  note(sigilThreat[id] + " · 用「" + sigilActs[id] + "」破招", "#fff086");
  tone(260, 555, 0.36);
  updateTrialUI();
}
function counterSpell(action, byAlly = false) {
  const t = W.trial;
  if (W.type !== "sanctum" || menu || W.clear || !t?.act) return;
  const { id } = t.act,
    b = t.b,
    h = W.hero;
  t.act = null;
  t.nextAct = W.elapsed + [7.2, 6, 5][t.t];
  if (action === id) {
    if (!byAlly) t.good++;
    t.freeze = byAlly ? 1.25 : 2.8;
    if (id === 0) deal(b, W.stats.atk * (byAlly ? 3 : 10), false);
    if (id === 1) W.shield = Math.max(W.shield, byAlly ? 1 : 5);
    if (id === 2)
      h.hp = Math.min(h.hp + W.stats.hp * (byAlly ? 0.1 : 0.5), W.stats.hp);
    fxW("halo", b.x, b.y, { r: 270, c: "#ffda72" }, 0.6);
    announce((byAlly ? "隊友協助" : "破招成功") + " · " + sigilActs[id]);
    tone(410, 1330, 0.45);
  } else {
    t.miss++;
    hurt(W.stats.hp * [0.23, 0.43, 0.58][t.t]);
    t.runes = [];
    impact(0.4, 0.6, 680);
    if (t.t && t.miss >= [0, 3, 2][t.t])
      return finishSanctum(false, "破招失手 · 魔王反擊");
    announce(
      "未能破招 · " +
        (t.t ? "失手 " + t.miss + "/" + [0, 3, 2][t.t] : "小心重擊"),
    );
  }
  updateTrialUI();
}
function updateTrialUI() {
  const t = W.trial,
    box = $("counter");
  if (!t || W.type !== "sanctum") return;
  const a = t.act;
  // Update the count without rebuilding focused controls on every frame.
  const stamp = a ? "act" + a.id : "idle" + (t.bind + 1);
  if (stamp !== W.sanctumHUD) {
    W.sanctumHUD = stamp;
    setWorld("counter",
      '<span id="callName"></span><div class="chargeTrack"><i></i></div><div class="counterChoices">' +
      sigilActs
        .map(
          (s, j) =>
            "<button " +
            (!a ? "disabled" : "") +
            ' class="' +
            (j === a?.id && t.t < 2 ? "answer" : "") +
            '" onclick="counterSpell(' +
            j +
            ')"><small>' +
            "QER"[j] +
            "</small>" +
            s +
            "</button>",
        )
        .join("") +
      "</div>");
  }
  $("callName").textContent = a
    ? sigilThreat[a.id] +
      "　" +
      (Math.ceil(a.left * 10) / 10).toFixed(1) +
      " 秒"
    : t.bind >= 0
      ? "救出" +
        ["紅袖", "岳騰", "青蘿"][t.bind] +
        " · 鎖魂獸 " +
        t.guards.filter((g) => g.alive).length
      : "成功破招 " + t.good + "　失手 " + t.miss;
  box.querySelector("i").style.width = (a ? (100 * a.left) / a.total : 0) + "%";
  box.classList.toggle("castNow", !!a);
}
function trialPattern(t) {
  const h = W.hero,
    b = t.b;
  let put = (type, x, y, size, delay = 2, angle = 0) =>
    t.runes.push({ type, x, y, size, life: delay, left: delay, angle });
  const angle = Math.atan2(h.y - b.y, h.x - b.x);
  switch (t.i) {
    case 0:
      for (let i = 0; i < 4; i++) {
        let a = t.pattern * 0.7 + Math.PI * i * 0.5;
        put("circle", h.x + Math.cos(a) * 137, h.y + Math.sin(a) * 137, 177);
      }
      break;
    case 1:
      for (let i = -1; i <= 1; i++)
        put("row", h.x, h.y + 252 * i, 71, 2.7 - 0.45 * i);
      break;
    case 2:
      for (let i = -1; i <= 1; i++)
        put("circle", h.x + 157 * i, h.y + 117 * i, 156, 2.6 + i * 0.54);
      break;
    case 3:
      put("ring", b.x, b.y, 242, 2.35);
      break;
    case 4:
      put("cross", h.x, h.y, 74, 2.6);
      break;
    case 5:
      put("fan", b.x, b.y, 610, 2.6, angle);
      put(
        "circle",
        h.x - 180 * Math.sin(angle),
        h.y + 180 * Math.cos(angle),
        128,
        2,
      );
      put(
        "circle",
        h.x + 180 * Math.sin(angle),
        h.y - 180 * Math.cos(angle),
        128,
        2,
      );
      break;
  }
  t.pattern++;
}
function onSigil(r, h) {
  let d = distance(r, h);
  if (r.type === "ring") return d > r.size;
  if (r.type === "row") return Math.abs(r.y - h.y) < r.size;
  if (r.type === "cross")
    return Math.min(Math.abs(r.y - h.y), Math.abs(r.x - h.x)) < r.size;
  if (r.type === "fan")
    return (
      d < r.size &&
      Math.cos(Math.atan2(h.y - r.y, h.x - r.x) - r.angle) > Math.cos(0.8)
    );
  return d < r.size;
}
function drawTrial() {
  if (W.type !== "sanctum") return;
  const t = W.trial,
    b = t.b;
  c.save();
  if (t.guards.some((g) => g.alive)) {
    for (const g of t.guards)
      if (g.alive) {
        c.beginPath();
        c.moveTo(b.x, b.y - 64);
        c.lineTo(g.x, g.y - 34);
        c.lineWidth = 4;
        c.strokeStyle = "#dfa3ff";
        c.stroke();
      }
    oval(b.x, b.y - 61, 124, 123, "#8f50ff50", "#edcfff", 3);
    textW("封印", b.x, b.y + 49, 24, "#f5bbff");
  }
  for (const r of t.runes) {
    const { x, y, size } = r;
    c.fillStyle =
      (t.i === 0 ? "#7cae21" : t.i === 1 ? "#2bbbff" : "#fb3a24") + "55";
    c.strokeStyle = t.i === 1 ? "#85efff" : "#ff9c62";
    c.lineWidth = 3;
    c.beginPath();
    switch (r.type) {
      case "ring":
        c.rect(0, 0, 2304, 1296);
        c.moveTo(x + size, y);
        c.arc(x, y, size, 0, tau);
        break;
      case "fan":
        c.moveTo(x, y);
        c.arc(x, y, size, r.angle - 0.8, r.angle + 0.8);
        c.closePath();
        break;
      case "cross":
        c.rect(x - size, 0, size * 2, 1296);
        c.rect(0, y - size, 2304, size * 2);
        break;
      case "row":
        c.rect(0, y - size, 2304, size * 2);
        break;
      default:
        c.arc(x, y, size, 0, tau);
    }
    c.fill(r.type === "ring" ? "evenodd" : "nonzero");
    c.stroke();
    c.beginPath();
    c.arc(x, y, 26, -Math.PI / 2, -Math.PI / 2 + (tau * r.left) / r.life);
    c.strokeStyle = "#fff1a7";
    c.lineWidth = 5;
    c.stroke();
  }
  c.restore();
}
function demonThink(b, dt) {
  const t = W.trial,
    h = W.hero;
  b.walk = false;
  b.hit = Math.max(0, (b.hit || 0) - dt);
  b.swing -= dt;
  b.face = h.x > b.x ? 1 : -1;
  if (t.bind >= 0 || t.act || t.freeze > 0) return;
  if ((b.cd -= dt) <= 0) {
    b.cd = 1.48;
    b.swing = 0.2;
    fxW("shot", b.x, b.y - 113, { tx: h.x, ty: h.y - 24, c: "#fd8546" }, 0.32);
    hurt(b.atk);
  }
  if ((b.next -= dt) <= 0) {
    trialPattern(t);
    b.next = 5.7 - t.phase * 0.38;
  }
}
function trialTick(dt) {
  const t = W.trial,
    b = t.b;
  if (!b.alive) return finishSanctum(true);
  if (W.elapsed >= 240) return finishSanctum(false, "封魔時間已到");
  if (t.phase < 2 && b.hp <= Math.ceil(b.max * [0.7, 0.35][t.phase]))
    summonWard(t);
  if (t.bind >= 0) {
    if (!t.guards.some((g) => g.alive)) {
      announce(
        ["紅袖", "岳騰", "青蘿"][t.bind] +
          " 歸隊 · 第 " +
          (t.phase + 1) +
          " 段",
      );
      t.guards = [];
      t.bind = -1;
      t.nextAct = W.elapsed + 1.85;
      W.shield = 2;
      if (p.r.afk) W.target = b;
    } else if (
      p.r.afk &&
      (W.target === b || !W.target?.alive) &&
      !W.to &&
      W.manual <= 0
    )
      W.target = nearest(
        W.hero,
        t.guards.filter((m) => m.alive),
      );
  }
  if (t.bind < 0) {
    t.freeze -= dt;
    if (t.act) {
      if ((t.act.left -= dt) <= 0) counterSpell(t.t ? -1 : t.act.id, !t.t);
      if (W.clear) return;
    } else if (W.elapsed >= t.nextAct) prepareAct(t);
  }
  t.runes = t.runes.filter((r) => {
    r.left -= dt;
    if (r.left > 0) return true;
    if (onSigil(r, W.hero) && W.elapsed > t.aid) {
      t.aid = W.elapsed + 0.7;
      hurt(W.stats.hp * [0.18, 0.32, 0.45][t.t]);
      impact(0.22, 0.35, 1100);
    }
    fxW("halo", r.x, r.y, { r: Math.min(250, r.size), c: "#ef693b" }, 0.48);
    return false;
  });
  updateTrialUI();
}
function finishSanctum(win, reason) {
  if (W.clear) return;
  const t = W.trial,
    r = p.r,
    i = t.i,
    mode = t.t;
  const again = btn("再戰", "startSanctum(" + i + "," + mode + ")", true),
    back = btn("封魔台", "travel(0);sanctumPanel(" + mode + ")");
  W.clear = true;
  $("counter").hidden = true;
  if (!win) {
    save();
    modal(
      "failed",
      reason || "退守封魔台",
      "<center>戰至第 " +
        (t.phase + 1) +
        " 段　破招 " +
        t.good +
        " 次</center><p>可以揀「同行」由隊友幫手。見到鐵甲就破甲，重擊就結盾，鎖鏈就救援。</p>",
      back + btn("返村", "travel(0)") + again,
      false,
    );
    return;
  }
  const index = i + mode * 6;
  today();
  const first = r.trialDay[i] !== r.day;
  const extra = Number(t.good >= 3);
  const feathers = [1, 3, 5][mode] + 2 * first + extra;
  r.feathers[i] += feathers;
  r.trialDay[i] = r.day;
  r.trialWins[index]++;
  const time = Math.ceil(W.elapsed);
  r.trialBest[index] = Math.min(time, r.trialBest[index] || time);
  const g =
    p.lv >= 220 && Math.random() < [0.12, 0.36, 0.75][mode]
      ? 6
      : p.lv >= 180
        ? 5
        : 4;
  const equipment = drop(g);
  equipment.i = i;
  addLoot(equipment);
  r.stardust += mode + 1;
  r.shards += mode + 2;
  record("sanctum");
  grant(12000 * (1 + mode), 40 * (1 + mode), 6 * (1 + mode), 1 + mode * 0.5);
  const name = demonBook[i][2];
  const text =
    "<center>" +
    trialModes[mode] +
    " · " +
    time +
    " 秒　最佳 " +
    r.trialBest[index] +
    " 秒　破招 " +
    t.good +
    " 次</center>" +
    '<div class="demonRow">' +
    wingView(i, true) +
    "<div><b>" +
    name +
    "翎羽 ×" +
    feathers +
    "</b><br><small>基本獎賞 ×" +
    [1, 3, 5][mode] +
    (first ? "　首勝 +2" : "") +
    (extra ? "　破招 +1" : "") +
    "<br>合成進度 " +
    r.feathers[i] +
    "/" +
    wingPrice(r.plume[i]) +
    "</small></div></div>" +
    '<div class="grid">' +
    item(equipment, "", "指定部位") +
    "</div><p>星塵 ×" +
    (1 + mode) +
    "　赤晶 ×" +
    (mode + 2) +
    "　另有經驗、銅錢、元寶同秘笈。</p>";
  modal(
    "pass",
    "鎮壓" + demonBook[i][0],
    text,
    back +
      btn("天羽閣", "travel(0);wingsPanel()") +
      btn("換裝", "equipWorld()") +
      again,
    false,
  );
}
