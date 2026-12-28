"use strict";
function m21Notice(special) {
  let d = m21Day(),
    r = p.r;
  $("marchPair").hidden = special;
  $("marchOpen").lastElementChild.textContent = r.m21Wins[d - 1]
    ? "已定"
    : "第 " + d + " 日";
  $("aidOpen").lastElementChild.textContent = "暫停";
  $("aidOpen").classList.toggle("isOn", aidActive());
}
const m21Chapters = ["煙雨初行", "萬里揚帆", "劍指天闕"];
function m21Vale(i) {
  return (
    "background-image:" +
    artURL("marchVale" + Math.floor(i / 3)) +
    ";background-size:100% 300%;background-position:50% " +
    (i % 3) * 50 +
    "%"
  );
}
function m21Medallion(k) {
  return (
    '<i class="m21Seal" style="background-position:' +
    (k % 3) * 50 +
    "% " +
    Math.floor(k / 3) * 50 +
    '%"></i>'
  );
}
function m21Crest(i) {
  return (
    '<div class="m21Art" style="' +
    m21Vale(i) +
    '"><div><small>第 ' +
    (i + 1) +
    " 日　·　" +
    m21Chapters[(i / 7) | 0] +
    "</small><strong>" +
    marchCities[i][0] +
    "</strong><span>" +
    marchCities[i][1] +
    "　·　" +
    m21Gift(i) +
    "</span></div>" +
    atlasSprite("marchLord" + ((i / 6) | 0), i % 6, "m21Lord") +
    "</div>"
  );
}
function m21Panel(page) {
  if (!aidInTown()) return toast("請先返回城鎮或野外");
  today();
  let d = m21Day(),
    r = p.r;
  if (page === undefined) page = ((d - 1) / 7) | 0;
  let active = clamp(d - 1, page * 7, page * 7 + 6);
  save();
  modal(
    "m21Panel",
    "逐鹿廿一城",
    m21Crest(active) +
      m21Weekly80() +
      '<div class="m21Split"><span>已開 ' +
      d +
      " 城　·　已勝 " +
      r.m21Wins.filter(Boolean).length +
      " 位城主</span><span>" +
      (d < 21 ? "午夜解鎖 " + marchCities[d][0] : "廿一城全開") +
      "</span></div>" +
      atlasTabs(m21Chapters, page, "m21Panel") +
      '<div class="m21List">' +
      marchCities
        .slice(page * 7, page * 7 + 7)
        .map(([city, lord], j) => {
          let i = page * 7 + j,
            locked = i >= d,
            n = m21Total(i);
          return (
            '<button class="' +
            (locked ? "m21Lock" : i === d - 1 ? "m21Today" : "") +
            '" onclick="m21Town(' +
            i +
            ')">' +
            m21Medallion((i / 3) | 0) +
            "<div><b>" +
            city +
            "</b><small>" +
            lord +
            "</small></div><span>" +
            (locked
              ? m21Date(i)
              : r.m21Gold & (1 << i)
                ? "皇旗"
                : r.m21Wins[i]
                  ? "已勝"
                  : i === d - 1
                    ? "今日"
                    : "出戰") +
            "<small>" +
            (locked ? "未開" : n + "/9") +
            "</small></span></button>"
          );
        })
        .join("") +
      "</div><p>由首次進入本版起，每過本地午夜開一城。錯過照開，毋須補簽，亦唔使打完上一城。</p>",
    btn("兵印", "m21Album()") +
      btn("分享", "m21Share()") +
      btn("今日出征", "m21Town(" + (d - 1) + ")", true),
  );
}
function m21Town(i = m21Day() - 1) {
  let d = m21Day(),
    r = p.r,
    z = marchCities[i],
    k = r.m21Choice[i],
    open = i < d;
  let back = btn("城圖", "m21Panel(" + ((i / 7) | 0) + ")");
  if (!open)
    return modal(
      "m21Preview",
      "城池預覽",
      m21Crest(i) +
        "<p>" +
        z[2] +
        "</p><center>" +
        m21Date(i) +
        " 開放　·　首勝獲得 " +
        m21Gift(i) +
        "</center>",
      back + btn("去今日城池", "m21Town()", true),
    );
  let s =
    m21Crest(i) + '<p class="m21Lore">' + z[r.m21Wins[i] ? 5 : 2] + "</p>";
  s +=
    '<div class="m21Switch m21Choice">' +
    [1, 2]
      .map((a) =>
        btn(
          (k === a ? "✓ " : "") +
            z[2 + a] +
            "<small>" +
            (a === 1 ? "救援 · 增加生命及治療" : "突襲 · 傷害 +12%") +
            "</small>",
          "m21Pick(" + i + "," + a + ")",
          k === a,
        ),
      )
      .join("") +
    "</div>";
  if (!k)
    return modal(
      "m21Town",
      "選擇軍策",
      s + "<p>揀一道軍策出發，戰前隨時更改。任一路兩戰全勝就可以挑戰城主。</p>",
      back + btn("兵印", "m21Album(" + i + ")"),
    );
  const total = m21Total(i),
    stars = m21Stars(i);
  s +=
    '<div class="m21Split"><span>收復 ' +
    total +
    ' / 9 戰</span><span class="cityStars80">' +
    "★".repeat(stars) +
    "☆".repeat(3 - stars) +
    "　援軍 +" +
    stars * 9 +
    "%</span></div>";
  if (r.m21Old80[i])
    s +=
      "<p>舊版 " +
      r.m21Old80[i] +
      " / 74 戰。三線每十二場換一戰，餘數合計向上取整。已得兵印、皇旗同永久加成保留。全通另送奇襲首清。</p>";
  s +=
    '<p class="cityRule80"><b>' +
    m21TerrainNames80[i][0] +
    "</b>　" +
    m21TerrainNames80[i][1] +
    "。" +
    (m21Cover80[i] ? "　地形掩護減傷 " + m21Cover80[i] + "%" : "") +
    "</p>";
  for (let l = 0; l < 3; l++) {
    const n = r.m21Road80[3 * i + l],
      a = Math.min(1, n);
    s +=
      '<div class="m21Lane"><strong>' +
      m21Names[l] +
      "</strong><div>" +
      (n === 2
        ? "全線收復"
        : m21Orders[l][a * 5] +
          " · 第 " +
          (a + 1) +
          " 戰　" +
          m21Mods[m21Mod(i, l, a)]) +
      '<div class="m21Track">' +
      [1, 2]
        .map((v) => '<i style="--done:' + (v <= n ? 100 : 0) + '%"></i>')
        .join("") +
      "</div></div>" +
      btn(
        n === 2 ? "重溫" : n ? "繼續" : "出兵",
        "m21Ready(" + i + "," + l + ")",
        l === 0 && !n,
      ) +
      "</div>";
  }
  let ready = m21CanFight(i, 3),
    hard = m21CanFight(i, 4);
  s += row(
    "<b>" +
      z[1] +
      "</b><br><small>" +
      (ready
        ? r.m21Wins[i]
          ? "最快 " + r.m21Best[i] + " 秒 · " + m21Gift(i) + " 已入冊"
          : "首勝得 " + m21Gift(i)
        : "任一路兩戰全勝就可挑戰") +
      "</small>",
    btn(
      r.m21Wins[i] ? "再戰" : "挑戰城主",
      "m21Ready(" + i + ",3)",
      ready,
      !ready,
    ),
  );
  s += row(
    "<b>皇旗之戰</b><br><small>" +
      (hard
        ? r.m21Gold & (1 << i)
          ? "已奪皇旗"
          : "精英城主 · 額外兵陣 · 首勝 300 元寶"
        : "擊敗城主並收復三路後開啟") +
      "</small>",
    btn("奪皇旗", "m21Ready(" + i + ",4)", hard, !hard),
  );
  const special = m21CanFight(i, 5);
  s += row(
    "<b>" +
      m21TerrainNames80[i][0] +
      "奇襲</b><br><small>" +
      (special ? "連破十三道急令，留神場地變化" : "奪皇旗後開啟") +
      "</small>",
    btn(
      r.m21Event80 & (1 << i) ? "重溫" : "奇襲",
      "m21Ready(" + i + ",5)",
      special,
      !special,
    ),
  );
  s += row(
    "<b>三星掃蕩</b><br><small>" +
      (stars === 3
        ? "軍糧 " + r.warSupplies + " · 每次一份，獎勵跟等級段"
        : "三路各勝兩戰就開放") +
      "</small>",
    btn("掃蕩", "m21Sweep80(" + i + ")", false, stars < 3 || !r.warSupplies),
  );
  modal(
    "m21Town",
    z[0],
    s,
    back +
      btn("兵印", "m21Album(" + i + ")") +
      btn("戰法", "m21Help(" + i + ")"),
  );
}
function m21Pick(i, a) {
  if (i < m21Day() && [1, 2].includes(a)) {
    p.r.m21Choice[i] = a;
    save();
    m21Town(i);
  }
}
function m21Album(i) {
  const r = p.r;
  modal(
    "m21Album",
    "七方兵印",
    "<center>全境戰力 +" +
      ((empireAmp() - 1) * 100).toFixed(1) +
      "%　·　" +
      r.m21Wins.filter(Boolean).length +
      " / 21 件</center><p>每組三城首勝集齊一套，可裝一套出戰廿一城。集齊時自動佩戴新套。全境加成長駐。</p>" +
      m21Seals
        .map((s, q) =>
          row(
            '<div class="m21Entry">' +
              m21Medallion(q) +
              "<div><b>" +
              s +
              "　" +
              m21Boons[q] +
              "</b><br>" +
              m21Relics
                .map(
                  (n, j) =>
                    '<small class="' +
                    (r.m21Wins[q * 3 + j] ? "isGold" : "") +
                    '">' +
                    (r.m21Wins[q * 3 + j] ? "✓ " : "") +
                    marchCities[q * 3 + j][0] +
                    "</small>",
                )
                .join("　") +
              "</div></div>",
            btn(
              r.m21Seal === q + 1 ? "佩戴中" : "佩戴",
              "p.r.m21Seal=" + (q + 1) + ";save();m21Album(" + i + ")",
              r.m21Seal === q + 1,
              !m21Complete(q),
            ),
          ),
        )
        .join("") +
      "<p>城主首勝加 0.3%，每條戰線全通加 0.1%，每兩戰收復六個據點，再加 0.1%，每面皇旗加 0.2%。</p>",
    btn("返回", i === undefined ? "m21Panel()" : "m21Town(" + i + ")"),
  );
}
function m21Help(i) {
  modal(
    "m21Help",
    "行軍手札",
    "<p>點地面或用 WASD 移動。靠近敵軍會自動攻擊，點敵人可以集火。避開紅色預警，走過青色藥草回復自己同糧車。</p><p>Q、R 用職業招式，E 護陣擋傷兼回血，F 用當地城技。城主換位時要解軍令同擊退伏兵。每戰打完自動存檔，失敗可以即刻再打。</p><p>護糧要跟住糧車。奪旗要清空旗圈再站入去。破陣要拆箭樓。每輪都要清晒敵人。城主召出陣眼時會免傷，先打陣眼。</p><h3>途中軍令</h3>" +
      m21Tasks.map((x) => row(x[0], "<small>" + x[1] + "</small>")).join("") +
      "<p>軍令完成後記得清埋伏兵。碰到鐵鎖要先企喺兩頭嘅金圈，解開統領護盾。</p>",
    btn("返回", "m21Town(" + i + ")"),
  );
}
function m21Ready(i, l) {
  if (!m21CanFight(i, l)) return;
  let r = p.r,
    n = l >= 3 ? 0 : Math.min(1, r.m21Road80[i * 3 + l]),
    v = l === 6 ? m21Affix80(i, m21Round80().week) : m21Mod(i, l, n),
    a = marchCities[i];
  modal(
    "m21Ready",
    l < 3 ? m21Names[l] + " · " + (n + 1) + " / 2" : m21Names[l] + " · " + a[0],
    m21Crest(i) +
      "<p>" +
      [
        "護住糧車，企喺旁邊先會前進。",
        "逐旗進佔，站入金圈並擊退圈內敵人。",
        "攻破每座箭樓，清除全部守軍。",
        "打到城主換位，記得先破金色陣眼。",
        "每次換位都會召來親兵同陣眼，亦會為你補血。",
        "連闖急令，場地每八秒變化一次。",
        "本週輪迴 · " + m21Mods[v] + "，" + m21Traits[v] + "。",
        "免費演練，唔派獎，唔計正式戰績。",
      ][l] +
      "<br>" +
      m21TerrainNames80[i].join(" · ") +
      "。<br>裝備 +" +
      Math.round(100 * m21Boost80(worldStats())) +
      "% · " +
      steelArts[steelIndex()][0] +
      (r.job === 3 ? " · 影刃追擊半血以下敵人增傷 30%" : "") +
      "<br>" +
      (l < 3
        ? "敵情 · " + m21Mods[v] + "　" + m21Traits[v]
        : "起手 · " +
          m21Patterns[i % 7] +
          ["", "　附帶近身震地", "　附帶追擊伏雷"][(i / 7) | 0]) +
      "</p>" +
      '<div class="m21Switch m21Choice">' +
      [
        "鋒矢陣<small>傷害提高 9%</small>",
        "玄武陣<small>減傷兼強化護陣</small>",
        "雁行陣<small>職業招式更快</small>",
      ]
        .map((s, j) =>
          btn(
            s,
            "p.r.m21Formation=" + j + ";save();m21Ready(" + i + "," + l + ")",
            r.m21Formation === j,
          ),
        )
        .join("") +
      "</div><p><b>本城秘技 F　" +
      m21Arts[i].join(" · ") +
      "</b><br>點地面走位，接近自動開打。閃開紅圈，執青色藥草回復。Q、R 職業招式　E 護陣。</p>",
    btn("返回", l === 6 ? "m21Panel()" : "m21Town(" + i + ")") +
      btn("出戰", "m21Start(" + i + "," + l + ")", true),
  );
}
function m21Share() {
  let u =
    location.protocol.startsWith("http") &&
    !location.host.includes("preview.chatgpt.site") &&
    !/^(localhost|127\.)/.test(location.hostname)
      ? location.origin + location.pathname.replace(/index\.html$/, "")
      : "";
  const msg =
    "我喺《烽火九州》收復咗 " +
    p.r.m21Wins.filter(Boolean).length +
    " 城！每日開一座新城，一齊挑戰廿一城。";
  m21Share.data = {
    title: "烽火九州 · 逐鹿廿一城",
    text: msg,
    ...(u ? { url: u } : {}),
  };
  modal(
    "m21Share",
    "邀戰好友",
    '<div class="m21Poster"></div><p>' +
      msg +
      '</p><p id="m21Link"></p><p>每個人各自打單機，分享只帶戰績同公開網址，唔會傳送存檔。' +
      (u ? "" : "呢個版本冇公開網址，可先複製戰績。") +
      "</p>",
    btn("返回", "m21Panel()") +
      btn("複製", "m21Send(false)", true) +
      (navigator.share ? btn("分享", "m21Send(true)") : ""),
  );
  $("m21Link").textContent = u;
}
async function m21Send(native) {
  const data = m21Share.data,
    t = data.text + (data.url ? "\n" + data.url : "");
  try {
    if (native) return await navigator.share(data);
    await navigator.clipboard.writeText(t);
    toast("已複製邀請");
  } catch (e) {
    if (e.name !== "AbortError") window.prompt("複製以下文字", t);
  }
}

function m21Weekly80() {
  const { towns, week } = m21Round80(),
    r = p.r;
  if (!week)
    return '<p class="cityRule80">第廿二日起可以打輪迴征。每週三城，各有變陣，留低最快時間。</p>';
  return (
    "<h3>輪迴征 · 第 " +
    week +
    " 週</h3>" +
    towns
      .map((i) => {
        const mod = m21Affix80(i, week),
          best = r.m21Times80[i * 7 + mod],
          now = r.m21Week80 === week && r.m21WeekBest80[i];
        return row(
          "<b>" +
            marchCities[i][0] +
            " · " +
            m21Mods[mod] +
            "</b><br><small>" +
            (now ? "本週 " + now / 10 + " 秒" : "未出戰") +
            (best ? " · 同詞綴最快 " + best / 10 + " 秒" : "") +
            "</small>",
          btn("出戰", "m21Ready(" + i + ",6)"),
        );
      })
      .join("")
  );
}
function m21Sweep80(i) {
  const r = p.r;
  if (!m21CanFight(i, 0) || m21Stars(i) !== 3 || r.warSupplies < 1 || m21Battle)
    return;
  if (p.bag.length >= 90) return toast("行囊滿咗，騰出一格先掃蕩。");
  r.warSupplies--;
  const reward = drop(grade80());
  addLoot(reward);
  if (r.autoEquip) wearBest();
  p.cash += 3200;
  r.book += 2;
  saveWorld();
  m21Town(i);
  toast("軍糧 −1 · " + gearTitle(reward) + " · 銅錢 +3,200 · 秘笈 +2");
}
function m21Story80() {
  const { week, towns } = m21Round80();
  m21Start(week ? towns[0] : 0, week ? 6 : 7);
}
