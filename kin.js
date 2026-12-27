"use strict";
const clanGuardians = [
  [
    "秋鐮山君",
    "稻田大軍",
    "一大群穀賊會衝入果園偷米。守到最後，唔好畀佢哋斬低桃樹。",
    "秋收",
    "古金鐮",
  ],
  [
    "參王老樹",
    "回春毒根",
    "打斷三支樹根，阻止參王吸走桃樹靈氣。",
    "新芽",
    "白參杖",
  ],
  [
    "桃花翼虎",
    "鏡花分影",
    "分身同時出現，只有頭上有花嗰隻可以被擊破。",
    "桃夭",
    "醉霞翼",
  ],
  [
    "紫蓮巨蟾",
    "百毒入林",
    "毒霧侵襲，護送藥師返樹下驅毒。按 E 可以保護藥師。",
    "淨心",
    "蓮心冠",
  ],
  [
    "盤天金龍",
    "龍捲偷糧",
    "三個糧賊帶住軍糧逃去東門。攔住至少兩個。",
    "金鱗",
    "龍吟角",
  ],
  [
    "天星孔雀",
    "星火三台",
    "三座星台逐一燃起，站入金圈守住每一座。",
    "天穹",
    "星河扇",
  ],
].map(([boss, move, detail, bless, trophy], i) => ({
  i,
  j: i,
  boss,
  move,
  detail,
  bless,
  trophy,
  mob: "果園妖兵",
}));
const kinTierNames = ["守園", "破邪", "鎮妖"];
function kinDefaults() {
  return {
    kinFed: 0,
    kinSpecies: 0,
    kinTier: 0,
    kinWeek: 0,
    kinWeekWin: 0,
    kinVictories: Array(18).fill(0),
    kinGift: Array(6).fill(0),
    kinBest: Array(18).fill(0),
    kinAura: 0,
    kinBond: 0,
    kinAttempt: 0,
    kinClears: 0,
    kinLoss: 0,
    kinDust: 0,
    kinHold: 0,
    kinSource: 0,
    kinDaily: 0,
    kinActivity: 0,
    kinPlate: Array(6).fill(0),
  };
}
function readKin(r) {
  r.kinFed = Math.min(r.kinFed, 120);
  r.kinSpecies = Math.min(5, r.kinSpecies);
  r.kinTier = Math.min(2, r.kinTier);
  r.kinPlate = r.kinPlate.slice(0, 6).map((q) => Math.min(10, q));
  r.kinAura = Math.min(6, r.kinAura);
}
function kinCredit(k, n) {
  let r = p.r;
  if (!r.guild) return;
  let add = {
    guild: 12,
    war: 7,
    cart: 5,
    boat: 10,
    feast: 15,
    cup: 12,
    familyCart: 16,
    guildwar: 14,
    fort: 6,
    farm: 2,
  }[k];
  if (!add) return;
  r.kinFed = Math.min(120, r.kinFed + n * add);
  r.kinActivity += add * n;
}
function kinSummary() {
  const r = p.r;
  return clanGuardians[r.kinSpecies].boss + " · 靈氣 " + r.kinFed + "/120";
}
function kinRefresh() {
  const r = p.r,
    m = leagueDate().monday;
  if (r.kinWeek !== m) {
    r.kinWeek = m;
    r.kinWeekWin = 0;
  }
}
function kinStepName() {
  let r = p.r;
  return Math.floor(r.kinFed / 30);
}
function kinAmp() {
  return 1 + 0.003 * p.r.kinPlate.reduce((s, n) => s + n, 0);
}
function kinIcon(i, c = "schoolArt") {
  return atlasSprite("clanLords0", i, c);
}
function kinPanel() {
  today();
  kinRefresh();
  const r = p.r,
    j = r.kinSpecies,
    x = clanGuardians[j],
    t = r.kinTier,
    ok = p.lv >= 20 && r.guild >= 1;
  const s = kinStepName();
  let m =
    '<div class="schoolLine">' +
    kinIcon(j) +
    "<div><b>" +
    x.boss +
    " · " +
    x.move +
    "</b><br><small>" +
    x.detail +
    "</small></div></div>" +
    row(
      "<b>神卵靈氣　" +
        r.kinFed +
        " / 120</b><div class='weekBar'><i style='width:" +
        Math.round((100 * r.kinFed) / 120) +
        "%'></i></div><small>每三十點多一階賞金，今次係 " +
        (1 + s) +
        " 階。<br>護鏢、龍舟、家族戰、開席、種田都會加靈氣。</small>",
      btn("培育", "kinMenu()", true),
    ) +
    atlasTabs(kinTierNames, t, "kinPanelTier") +
    "<p>Lv.20 同創立家族之後可以召集六位族人出戰。每場三波機關，守住桃樹再擊敗首領。戰敗保留靈氣，打贏先結算。" +
    (!t
      ? "守園難度可以全自動。"
      : t === 1
        ? "破邪要你揀時機出號令。"
        : "鎮妖失守兩次就會撤退。") +
    "</p>" +
    row(
      "本週已勝 " +
        r.kinWeekWin +
        " 次　·　累計 " +
        r.kinClears +
        " 勝<br><small>每週頭三次額外獲得獸魂契同育獸石。</small>",
      btn("獸魂碑", "kinAlbum()"),
    ) +
    row(
      x.trophy +
        "　存有 " +
        r.kinGift[j] +
        " 件<br><small>估計獸靈砂 " +
        (4 + t * 3 + s * 4) +
        "　·　" +
        (r.kinBest[j * 3 + t]
          ? "最快 " + (r.kinBest[j * 3 + t] / 10).toFixed(1) + " 秒"
          : "未有紀錄") +
        "</small>",
      btn("育獸院", "nestPanel()"),
    );
  if (!ok)
    m += row(
      r.guild ? "未到 Lv.20" : "未創立家族　·　2,500 銅錢",
      r.guild
        ? btn("練功", "trainingPanel()")
        : btn("家族", "worldPanel('guild')"),
    );
  modal(
    "kin",
    "家族神卵",
    m,
    btn("田莊", "manorPanel()") +
      btn("試戰", "startKin(true)") +
      btn("召集族人", "startKin()", true, !ok),
  );
}
function kinPanelTier(t) {
  if (t >= 0 && t < 3) {
    p.r.kinTier = t;
    save();
    kinPanel();
  }
}
function kinMenu() {
  const r = p.r;
  let body =
    row(
      kinSummary(),
      btn(
        "用靈果 +30",
        "feedKin(-1)",
        false,
        r.kinFed >= 120 || r.rareFruit < 1,
      ),
    ) +
    "<p>餵一份作物會轉成對應嘅家族首領，並增加靈氣。冇存貨都可以用 8,000 銅錢轉換首領。選定嘅首領打完可以再打。</p>";
  body += clanGuardians
    .map((q, i) => {
      return row(
        '<div class="goodRow">' +
          kinIcon(i, "waresIcon") +
          "<div><b>" +
          q.boss +
          (r.kinSpecies === i ? " · 當前" : "") +
          "</b><br><small>" +
          plantBook[i][0] +
          " ×" +
          r.larder[i] +
          "　靈氣 +" +
          (8 + i * 4) +
          "</small></div></div>",
        '<div class="smallLine">' +
          btn(
            "餵食",
            "feedKin(" + i + ")",
            false,
            !r.larder[i] || (r.kinFed === 120 && i === r.kinSpecies),
          ) +
          btn(
            "轉換",
            "feedKin(" + i + ",true)",
            false,
            p.cash < 8000 || i === r.kinSpecies,
          ) +
          "</div>",
      );
    })
    .join("");
  modal(
    "kinMenu",
    "神卵培育",
    body,
    btn("田莊", "manorPanel()") + btn("神卵", "kinPanel()", true),
  );
}
function feedKin(i, pay = false) {
  const r = p.r;
  if (i === -1) {
    if (!r.rareFruit || r.kinFed >= 120) return;
    r.rareFruit--;
    r.kinFed = Math.min(120, r.kinFed + 30);
  } else {
    if (!clanGuardians[i]) return;
    if (pay) {
      if (r.kinSpecies === i || p.cash < 8000) return;
      p.cash -= 8000;
    } else {
      if ((r.kinFed >= 120 && r.kinSpecies === i) || !useFood([[i, 1]])) return;
      r.kinFed = Math.min(120, r.kinFed + 8 + i * 4);
    }
    r.kinSpecies = i;
  }
  save();
  kinMenu();
}
function kinAlbum() {
  const r = p.r;
  let body =
    "<p>每隻首領留低一件信物，另得獸靈砂。集齊指定數量可以升一次，人物攻血每階加 0.3%。<br>現有獸靈砂 " +
    num(r.kinDust) +
    "　·　累計攻血加 " +
    ((kinAmp() - 1) * 100).toFixed(1) +
    "%</p>";
  body += clanGuardians
    .map((q, i) => {
      let n = r.kinPlate[i],
        req = 1 + Math.floor(n / 3),
        amt = 4 + 2 * n;
      return row(
        '<div class="goodRow">' +
          kinIcon(i, "waresIcon") +
          "<div><b>" +
          q.bless +
          "　" +
          n +
          " / 10</b><br><small>" +
          q.trophy +
          " " +
          r.kinGift[i] +
          "/" +
          req +
          "　·　獸靈砂 " +
          amt +
          "<br>" +
          q.boss +
          "　" +
          r.kinVictories.slice(3 * i, 3 * i + 3).join(" / ") +
          " 勝</small></div></div>",
        btn(
          n === 10 ? "已滿" : "升階",
          "kinRaise(" + i + ")",
          false,
          n >= 10 || r.kinGift[i] < req || r.kinDust < amt,
        ),
      );
    })
    .join("");
  modal(
    "kinAlbum",
    "獸魂碑",
    body,
    btn("神卵", "kinPanel()", true) + btn("培育", "kinMenu()"),
  );
}
function kinRaise(i) {
  let r = p.r,
    n = r.kinPlate[i],
    req = 1 + Math.floor(n / 3),
    amt = 4 + 2 * n;
  if (!clanGuardians[i] || n >= 10 || r.kinGift[i] < req || r.kinDust < amt)
    return;
  r.kinDust -= amt;
  r.kinGift[i] -= req;
  r.kinPlate[i]++;
  save();
  kinAlbum();
}
