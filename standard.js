"use strict";
// Single-player state belongs to the same save slot as the character.
// Each country keeps its own roster, votes, rivalries and three border posts.
const houses7 = [
  "赤鯉堂 雁翎騎 天火營 破軍盟 長風會 燎原軍",
  "寒江盟 飛雪堂 白狼騎 銀槍營 藏劍閣 朔風軍",
  "松風堂 渡雲騎 飛鳶營 青崖盟 穿林會 逐嵐軍",
  "碧潮盟 鎮海堂 黑帆騎 斷濤營 聽泉閣 江龍軍",
  "磐石堂 蒼岳騎 金剛營 五峰盟 劈山會 玄甲軍",
  "玲瓏盟 玉蘭堂 明月騎 流螢營 藥香閣 錦繡軍",
  "大漠堂 赤沙騎 風雷營 飲馬盟 銀鞍會 追日軍",
  "白鷺盟 碧波堂 逐浪騎 渡河營 荷香閣 魚鱗軍",
  "古琴堂 飛鶴騎 穿楊營 摘星盟 折柳會 金羽軍",
  "驚雷盟 紫電堂 掠影騎 玄霆營 太一閣 星辰軍",
].map((s) => s.split(" "));
const leaders7 = [
  "阿九 聽雨 十三叔 石頭仔 枕戈 蕭靖川",
  "小滿 白鴉 一壺雪 凌峰 劍無塵 衛清河",
  "江湛 溫茶 白石 秋風 夜影 林岱",
  "盧青 棠梨 白帆 渡鴉 阿海 陸長潮",
  "阿嶽 松柏 木匠 山茶 鐵牛 徐定山",
  "阿璃 青黛 蘇葉 紅綾 春草 明心",
  "十五 孤煙 狼牙 海東 雁聲 唐朔",
  "江舟 秋荻 筏子 觀潮 夏荷 楚平",
  "長音 鳴弦 晚歌 月牙 司樂 梁七",
  "驚蟄 白芒 流光 雪豹 紫蘇 趙衡",
].map((s) => s.split(" "));
const posts7 = ["北驛", "南寨", "京畿"];
const serial7 = () => restSerial(dayKey());
function standardDefaults() {
  const ten = () => Array(10).fill(0);
  return {
    bMap80: 0,
    bTier80: 3,
    bForm80: 2,
    bOrders80: 7,
    bLoss80: 0,
    bEnemy80: 0,
    bAlert80: 0,
    bPay80: 0,
    bSoulPay80: 0,
    bridgeRuns: 0,
    bridgeVictories: 0,
    bridgeEngines: 0,
    bridgePack: true,
    bridgeScore: 0,
    bridgeBest: 0,
    bLands: Array.from({ length: 30 }, (_, i) => Math.floor(i / 3)),
    bFame: ten(),
    bVendetta: ten(),
    bAfter: ten(),
    bThreat: ten(),
    bThreatDay: ten(),
    bTrust: Array(60).fill(0),
    bHelp: Array(60).fill(0),
    bVeterans: Array(60).fill(0),
    bVisits: Array(60).fill(0),
    bVotes: ten(),
    bPollDay: ten(),
    bBallot: Array(60).fill(0),
    bIncome: 0,
    bCrates: 0,
    bRoad: 0,
    bRoadDay: 0,
    bTrips: 0,
    bMail: Array(60).fill(0),
    bRegalia: 0,
    bPhoenix: false,
    bPlume: true,
    bCloak: true,
    bGleam: 2,
    bBadges: 0,
  };
}
function readStandard(r, old) {
  const defs = standardDefaults();
  for (const [k, d] of Object.entries(defs)) {
    if (Array.isArray(d))
      r[k] = r[k].slice(0, d.length).map((n, i) => {
        if (k === "bLands") return n < 10 ? n : d[i];
        if (k === "bVendetta" || k === "bThreat") return n <= 10 ? n : 0;
        if (k === "bFame" || k === "bTrust") return Math.min(n, 100);
        return Math.min(n, 1e9);
      });
  }
  // The Phoenix was free to every existing account, including players
  // who had switched back to their class costume before upgrading.
  if (!Object.hasOwn(old, "bPhoenix") || old.bRegalia === 1) r.bPhoenix = true;
  r.bTier80 = clamp(r.bTier80, 1, 5);
  r.bMap80 = clamp(r.bMap80, 0, 2);
  r.bForm80 = clamp(r.bForm80, 1, 3);
  r.bLoss80 = clamp(r.bLoss80, 0, 30);
  r.bSoulPay80 %= 5;
  r.bPay80 %= 5;
  r.bOrders80 &= 7;
  r.bGleam = Math.min(2, r.bGleam);
  r.bBadges =
    (r.bridgeRuns > 0 ? 1 : 0) +
    (r.bridgeVictories >= 3 || r.bridgeRuns >= 5 ? 2 : 0);
  if (
    !Object.hasOwn(old, "bRegalia") &&
    (old.mounted ||
      old.outfit ||
      old.airEnabled ||
      old.echoShown ||
      old.wing ||
      old.huntWear)
  )
    r.bRegalia = 0;
  if (r.bRegalia > 3 || !gloryOpen(r.bRegalia, r)) r.bRegalia = 0;
  if (r.bRoad > 2) {
    r.bRoad = 0;
    r.bCrates = 0;
  }
  r.bCrates = Math.min(8, r.bCrates);
}
function backupStandard() {
  try {
    const raw = localStorage.getItem(key);
    if (
      raw &&
      !Object.hasOwn(JSON.parse(raw)?.r || {}, "bRegalia") &&
      !localStorage.getItem(key + "-pre7")
    )
      localStorage.setItem(key + "-pre7", raw);
  } catch {}
}
function downloadPre7() {
  let raw;
  try {
    raw = localStorage.getItem(key + "-pre7");
  } catch {}
  if (!raw) return toast("呢個角色未有更新前嘅備份");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
  a.download = "烽火九州-更新前-" + (veteranMode ? "中段" : "主角") + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function land7(i = p.r.origin, r = p.r) {
  return r.bLands.filter((k) => k === i).length;
}
function fortune7(i = p.r.origin, r = p.r) {
  const land = land7(i, r),
    fame = r.bFame[i];
  return {
    land,
    fame,
    discount: Math.min(18, Math.floor(fame / 5) + Math.max(0, land - 3)),
    boost: Math.min(10, Math.floor(fame / 10) + Math.max(0, land - 3)),
    pay: 3500 + land * 1900 + fame * 150,
    gold: 8 + land * 2 + Math.floor(fame / 3),
  };
}
function nationPrice(a) {
  const discount = fortune7().discount;
  return a.price
    ? Math.max(1, Math.ceil((a.price * (100 - discount)) / 100))
    : 0;
}
function grantWelfare() {
  today();
  const r = p.r;
  if (r.bIncome >= serial7()) return;
  const f = fortune7();
  r.bIncome = serial7();
  p.cash += f.pay;
  p.gold += f.gold;
  r.warSupplies += 2;
  save();
  render();
  standardAfter();
  toast("領取國民俸祿 · 軍糧 +2");
}
function movePost(winner, loser) {
  const a = p.r.bLands,
    eligible = a
      .map((owner, j) => (owner === loser ? j : -1))
      .filter((j) => j >= 0);
  const spot =
    eligible.find((j) => j === p.r.bLoss80 - 1 && winner === p.r.origin) ??
    eligible.find((j) => Math.floor(j / 3) === winner) ??
    eligible.find((j) => Math.floor(j / 3) === loser) ??
    eligible[0];
  if (spot == null) return 0;
  setFlag80(p.r,"bLands",spot,winner);
  return spot + 1;
}
function place7(id) {
  return states[Math.floor((id - 1) / 3)].city + "·" + posts7[(id - 1) % 3];
}
function standardDawn(r = p.r) {
  const i = r.origin,
    t = serial7();
  if (r.invasion && r.bEnemy80 !== r.invasion) alert80(r);
  if (r.invasion && r.bAlert80 && t > r.bAlert80 && !bridgeSession) {
    const foe = r.invasion - 1;
    if (foe !== i && r.invasion !== r.allyCountry) {
      const post = movePost(foe, i);
      if (post) {
        r.bLoss80 = post;
        r.bVendetta[i] = foe + 1;
        r.bAfter[i] = t;
        note("王城無人應戰，失守 " + place7(post) + "。即刻可以反攻！");
      }
    }
    r.invasion = r.bEnemy80 = r.bAlert80 = 0;
  }
  if (r.bThreat[i] && r.bThreatDay[i] <= t && !r.invasion) {
    const rival = r.bThreat[i];
    r.bThreat[i] = 0;
    if (rival !== i + 1 && rival !== r.allyCountry) {
      r.invasion = rival;
      alert80(r);
      worldNews(4, rival - 1, i);
      note(country(rival - 1) + "回師反攻，去「國戰」守城！");
    }
  }
  if (r.bRoadDay < t) {
    r.bRoadDay = t;
    r.bTrips = 0;
  }
}
function vengeance7(r = p.r, i = r.origin) {
  const n = r.bVendetta[i];
  return !!n && n !== r.allyCountry && n !== i + 1 && serial7() >= r.bAfter[i];
}
function warSeat() {
  const r = p.r,
    i = r.origin;
  return r.crowned[i] ? p.name : leaders7[i][5];
}
function alert80(r) {
  r.bEnemy80 = r.invasion;
  r.bAlert80 = serial7();
}
const fronts80 = [
  ["三橋烽火", "moat", "三橋分兵，南炮每十六秒轟中路"],
  ["平原會戰", "field", "跨線馳援，騎兵加速，南營重炮廿一秒一發"],
  ["山城巷戰", "road", "窄巷結陣，南崖每十三秒落石"],
];
function plan80(map, bit = 0) {
  const r = p.r;
  if (bit) r.bOrders80 ^= bit;
  else r.bMap80 = map;
  save();
  standardHub();
}
function armyColors80(h, side) {
  const me = states[h].color,
    foe = [0, 5, 6, 8].includes(h) ? "#64beff" : "#ff7654";
  return side ? [foe, me] : [me, foe];
}
function promote80(r, won) {
  r.bForm80 += won ? 1 : -1;
  if (r.bForm80 === 4 || r.bForm80 === 0) {
    r.bTier80 = clamp(r.bTier80 + (won ? 1 : -1), 1, 5);
    r.bForm80 = 2;
  }
}
function standardHub() {
  if (game) return toast("先返回練兵場，再開三橋國戰。");
  today();
  standardDawn();
  const r = p.r,
    h = r.origin,
    i = r.enemies,
    d = r.invasion ? r.invasion - 1 : i,
    f = fortune7(),
    v = r.bVendetta[h],
    ready = vengeance7(),
    ally = r.allyCountry,
    prep = kit7(),
    front = fronts80[r.bMap80];
  let html = `<div class="stdHero" style="--field:${artURL(front[1])}">
 <div><small>${country()}　✦　${office()} · ${houses7[h][0]}</small><b>${front[0]} · 戰區 ${r.bTier80}/5</b>
 <div>十二家族　216 人　六分鐘爭旗</div></div>
 <div class="stdAvatar">${glorySprite(p.r.bRegalia || 1, p.r.bRegalia ? p.r.mounted : true)}</div></div>
 <div class="stdNews">${r.invasion ? country(d) + "大軍壓境，" + states[h].city + "告急！過午夜冇應戰會失去一個據點。" : r.bThreat[h] ? country(r.bThreat[h] - 1) + "喺邊境集結，準備反攻。" : leaders7[h][1] + "帶隊候命，等你一齊搶北橋。"}　${ally ? "盟友 " + country(ally - 1) + "會派醫隊。" : ""}</div>
 <div class="stdNote">${fronts80.map(([label], j) => btn(label, "plan80(" + j + ")", j === r.bMap80)).join("")}<br>${front[2]}。淨勝兩場升區，淨負兩場降區。開過代戰只收六成獎勵。裝備每仗累積 3/5，勝仗魂玉另計，滿一件即派。</div>
 <div class="stdNote">${[
   ["王令", "登基", !!r.crowned[h]],
   ["盟醫", "結盟", !!ally],
   ["復仇", "反攻", ready],
 ]
   .map(([label, why, ok], j) =>
     btn(
       (ok && r.bOrders80 & (1 << j) ? "✓ " : "") +
         label +
         (ok ? "" : " · " + why),
       "plan80(0," + (1 << j) + ")",
       !!(ok && r.bOrders80 & (1 << j)),
       !ok,
     ),
   )
   .join(
     "",
   )}<br>王令開局結陣，盟醫提早到，復仇反攻先合圍。各有一次軍令可以喺戰場用。</div>
 <div class="stdPick">
 <button class="red7" onclick="enterBridge(0)"><small>攻打${country(i)} · ${states[i].city}</small><b>領軍攻城</b><small>護車破門　斬將奪旗</small></button>
 <button class="blue7" onclick="enterBridge(1)"><small>迎擊${country(d)} · ${states[h].city}</small><b>誓守王城</b><small>截車救將　反攻奪旗</small></button></div>`;
  if (r.bLoss80 && r.bLands[r.bLoss80 - 1] !== h)
    html += row("待收復 · " + place7(r.bLoss80), "打贏持有國可奪回");
  if (v)
    html += row(
      "<b>舊怨 · " +
        country(v - 1) +
        "</b><br><small>" +
        (v === ally
          ? "盟約生效，暫停反攻。"
          : ready
            ? "打贏反攻戰，額外軍餉 20、元寶 100。"
            : "下個本地午夜開放復仇。") +
        "</small>",
      btn("舉國反攻", "enterBridge(0,true)", ready, !ready),
    );
  html +=
    `<div class="stdPills">
 ${btn("運糧備戰", "supplyHall7()") + btn("家族選王", "familyCouncil7()") + btn("外交轉國", "nationPanel()") + btn("神裝坐騎", "gloryHall()", true)}
 </div>` +
    row(
      "<b>" +
        (r.bridgePack ? "出征攜帶" : "輕裝出征") +
        "</b>　軍糧 " +
        prep.food +
        "　器械 " +
        prep.engine +
        "<br><small>自身攻血 +" +
        prep.percent +
        "%　·　" +
        (r.crowned[h] ? "國王令可用" : "國君 " + warSeat()) +
        "</small>",
      btn("調配", "supplyHall7()"),
    ) +
    row(
      "據點 " +
        f.land +
        "　國力 " +
        r.nationPower[h] +
        "　商城減 " +
        f.discount +
        "%<br><small>" +
        (r.bIncome < serial7() ? "今日俸祿未領" : "今日俸祿已領") +
        "　·　三橋 " +
        r.bridgeVictories +
        " 勝</small>",
      btn("戰報俸祿", "standardAfter()", r.bIncome < serial7()),
    ) +
    "<p>撳路線帶隊，近身自動打。北營縮短復活路程，南炮支援中路。破門斬將後要入圈奪旗。你倒低嗰陣，其他家族會繼續打。</p>";
  modal(
    "standard",
    "九州國戰",
    html,
    btn("練兵場", "camp(0)") +
      btn("十國戰事", "warCouncil()") +
      btn("戰前兵書", "brief7()"),
  );
}
function brief7() {
  modal(
    "manual7",
    "三橋兵書",
    row("北橋驛營", "攻方佔領後可喺城內復活。") +
      row("南橋炮台", "每 16 秒轟中路，打車或攻城。") +
      row("中路日輪旗", "破門、斬將、入圈，以人數同將領爭旗。") +
      "<p>攻方持旗會消耗旗勢，扣到零即贏。守方搶返就回升。限時六分鐘，鳴金時持旗一方勝。開戰前決定帶唔帶軍糧同器械。開打先扣，撤退會耗用物資，唔計輸贏。</p>" +
      "<p>1／2／3 帶隊。點地面或 WASD 自己走位。Q 烈斬，E 救援，R 召回同族，F 向其他家族求援。空格應元帥令，國君可以按 G 拉大軍。兩次原地再起，亦可以等十秒回營。戰況掣可以暫停。</p>" +
      "<p>升級、強化、騎術、家族交情同國令會帶入戰場。國戰用比例加成，最高級仍要靠分兵奪旗。開「代戰」會自動揀路同施招，隨時可以接手。</p>",
    btn("返回國戰", "standardHub()", true),
  );
}
function standardAfter() {
  today();
  const r = p.r,
    h = r.origin,
    f = fortune7();
  let body =
    row(
      "<b>" +
        country() +
        "持有 " +
        f.land +
        " 道邊關</b>　國威 " +
        f.fame +
        "<br><small>全國攻血 +" +
        f.boost +
        "%　商城平 " +
        f.discount +
        "%</small>",
      btn("九州商城", "mall()"),
    ) +
    row(
      "每日俸祿　" + num(f.pay) + " 銅錢、" + f.gold + " 元寶、軍糧 2",
      btn(
        r.bIncome >= serial7() ? "已領取" : "領取",
        "grantWelfare()",
        true,
        r.bIncome >= serial7(),
      ),
    ) +
    "<h3>十國邊疆 · 據點旗主</h3>" +
    states
      .map((s, i) =>
        row(
          s.city + "　" + country(i),
          posts7
            .map(
              (t, j) =>
                t +
                "<strong style='color:" +
                (states[r.bLands[i * 3 + j]]?.color||"#d1bc96") +
                "'> " +
                (states[r.bLands[i * 3 + j]]?.name||"無主") +
                "</strong>",
            )
            .join("　"),
        ),
      )
      .join("") +
    "<h3>近六場戰報</h3>";
  for (let j = 0; j < 60; j += 10) {
    const [day, home, opp, win, def, id, slain, ret, points, revenge] =
      r.bMail.slice(j, j + 10);
    if (!day || home > 9 || opp > 9 || id > 30) continue;
    body += row(
      "<b>" +
        day +
        "　" +
        country(home) +
        (def ? "守城" : revenge ? "反攻" : "出征") +
        " · " +
        country(opp) +
        "</b><br><small>斬敵 " +
        slain +
        "　北營復活 " +
        ret +
        " 人次　軍功 " +
        points +
        "</small>",
      (win ? "勝" : "敗") + " · " + (id ? place7(id) + "易手" : "守住疆界"),
    );
  }
  if (!r.bridgeRuns) body += "<p>首場三橋國戰後就會有戰報。</p>";
  modal(
    "standardAfter",
    "國庫與邊疆",
    body,
    btn("領地簿","warDiary()")+btn("十國戰圖", "warAtlas()") + btn("國戰", "standardHub()", true),
  );
}

// 108 ballots. Trust grows from serving together and saving other houses.
// The ordinary path to the crown stays open for existing characters.
function votes7(h = p.r.origin) {
  const r = p.r;
  return houses7[h].map((_, i) =>
    clamp(
      (i === 0 ? 14 : i === 5 ? 2 : 5) +
        Math.floor(r.bTrust[h * 6 + i] / 7) +
        Math.floor(r.nationalRep[h] / 18) +
        Math.min(2, Math.floor(r.bVeterans[h * 6 + i] / 2)),
      0,
      18,
    ),
  );
}
function familyCouncil7() {
  today();
  const r = p.r,
    h = r.origin,
    day = serial7(),
    v = votes7(),
    sum = v.reduce((a, b) => a + b, 0),
    king = r.crowned[h],
    voted = r.bPollDay[h] === day,
    service = canCrown();
  const votes = (king && r.bVotes[h]) || voted ? r.bVotes[h] : sum;
  let body =
    `<div class="stdNote"><b>${country()} · ${king ? "國君 " + p.name : "候選人 " + p.name + " 對 " + leaders7[h][5]}</b><br>${king ? "在位 · 每場可額外發一次國王令" : voted ? "今日點票完畢" : "六族推算票數"}${!king || r.bVotes[h] ? "　" + votes + " / 108 票" : ""}</div>` +
    row(
      "<b>元帥戰功或六族過半</b><br><small>聲望 "+r.nationalRep[h]+" / 150，另需遠征、會戰或佔城勝績。符合就直接登基。亦可以每日開票一次，55 票當選。國庫 +40，軍餉 +18。</small>",
      btn(
        king ? "已登基" : service?"戰功登基": voted ? "今日已投票" : "開票選王",
        "poll7()",
        !king && (service||!voted),
        king || (!service&&voted),
      ),
    ) +
    houses7[h]
      .map((name, i) => {
        const j = h * 6 + i,
          n = r.bVeterans[j],
          who = i === 0 ? p.name : leaders7[h][i],
          past = voted || (king && r.bVotes[h]);
        return row(
          `<div class="stdMate">${atlasSprite("faces", (i + h) % 6, "standardFace")}<div><b>${name} · ${who}</b>　${past ? r.bBallot[j] : v[i]} 票<br><small>同袍 ${r.bTrust[j]}　同行 ${n} 仗　救治 ${r.bHelp[j]} 人次</small></div></div>`,
          btn(
            r.bVisits[j] >= day ? "已探望" : "訪營",
            "visit7(" + i + ")",
            false,
            r.bVisits[j] >= day,
          ),
        );
      })
      .join("") +
    "<p>訪營、救人或一齊作戰可以提升交情。交情每 10 點，該族戰士氣血加 1%。已登基嘅角色保留王位。</p>";
  modal(
    "family7",
    "家族選王",
    body,
    btn("國戰", "standardHub()") +
      btn("外交", "nationPanel()") +
      btn("國家大事", "courtPanel()", true),
  );
}
function visit7(i) {
  const r = p.r,
    h = r.origin,
    j = h * 6 + i;
  if (!Number.isInteger(i) || i < 0 || i > 5 || r.bVisits[j] >= serial7())
    return;
  r.bVisits[j] = serial7();
  r.bTrust[j] = Math.min(100, r.bTrust[j] + 5);
  const line = [
    "堂主，今日先打邊條橋？我哋等你落令。",
    "北橋交畀我。拎到驛營，弟兄唔使再由城外跑返嚟。",
    "你見到中路落炮，就知我哋搶到南橋。",
    "我喺中間頂住，你幫我睇實個側翼。",
    "叫一聲就得，我帶人去接防。",
    "記住等大家一齊入旗圈，唔好追散兵。",
  ][i];
  const past = r.bHelp[j]
    ? "上次你幫過我哋，合共救治 " + r.bHelp[j] + " 人次。我都記得。"
    : r.bVeterans[j]
      ? "並肩打咗 " + r.bVeterans[j] + " 仗，合作愈嚟愈好。"
      : "";
  if (i === 3) r.warSupplies++;
  save();
  familyCouncil7();
  toast(
    leaders7[h][i] +
      "　" +
      (past || line) +
      (i === 3 ? "　軍糧 +1" : "　交情 +5"),
  );
}
function poll7() {
  const r = p.r,
    h = r.origin,
    t = serial7();
  if(r.crowned[h])return;
  if(canCrown()){
    raiseCrown80(r,h);save();render();familyCouncil7();
    return toast("元帥登基 · 國庫 +40 · 軍餉 +18");
  }
  if(r.bPollDay[h]>=t)return;
  const v = votes7(h),
    n = v.reduce((a, b) => a + b);
  r.bPollDay[h] = t;
  r.bVotes[h] = n;
  r.bBallot.splice(h * 6, 6, ...v);
  if(n>=55)raiseCrown80(r,h);
  save();
  render();
  familyCouncil7();
  toast(
    n +
      " 票支持，" +
      (108 - n) +
      " 票反對。" +
      (n >= 55 ? "登基成功！國王令已開放。" : "未夠票，多啲同各族並肩作戰。"),
  );
}
function betray7(i, confirmed = false) {
  const r = p.r,
    h = r.origin;
  if (!states[i] || h === i) return;
  if (
    !["town", "wild"].includes(W.type) ||
    game ||
    r.siegePart ||
    bridgeSession
  )
    return toast("返村或獵場，完成會戰先可轉國。");
  if (!confirmed)
    return modal(
      "defector7",
      "叛國投奔" + country(i),
      "<p>離開" +
        country(h) +
        "，即時投奔" +
        country(i) +
        "。原國會出兵追擊。舊國嘅王位、盟約同國令會解除，喺舊國嘅聲望減半，兩國交情歸零。等級、裝備、家族同坐騎會保留。</p>",
      btn("留低", "nationInfo(" + i + ")") +
        btn("確定叛國", "betray7(" + i + ",true)", true),
    );
  r.crowned[h] = 0;
  if (r.palaceMaster === h + 1) setFlag80(r,"palaceMaster",0,0);
  r.nationalRep[h] = Math.floor(r.nationalRep[h] / 2);
  r.allyCountry = r.policy = r.policyEnd = 0;
  r.treaties[h] = r.treaties[i] = 0;
  r.enemies = h;
  r.origin = i;
  r.invasion = h + 1;
  alert80(r);
  r.countryMoves++;
  r.passport = true;
  r.joinedDay = dayKey();
  worldNews(3, h, i);
  worldNews(4, h, i);
  save();
  render();
  standardHub();
  toast("已投奔" + country(i) + "！" + country(h) + "追兵殺到。");
}
function kit7() {
  const r = p.r,
    s = attrs(),
    active = r.bridgePack;
  const food = active ? Math.min(3, r.warSupplies) : 0,
    engine = +(active && r.bridgeEngines > 0);
  const gear = Math.min(
    32,
    Math.floor(Math.log2(1 + s.power / 880) * 1.7) +
      s.set +
      Math.min(5, Math.floor(p.forge.reduce((a, b) => a + b, 0) / 10)),
  );
  return {
    food,
    engine,
    percent: gear + Math.floor(fortune7().boost / 2) + (edict(3) ? 10 : 0),
    speed:riding80(r).bridge,
    troops: (edict(2) ? 5 : 0) + food * 2,
  };
}
function supplyHall7() {
  today();
  standardDawn();
  const r = p.r,
    a = kit7();
  let body =
    `<div class="stdNote">軍糧 ${num(r.warSupplies)}　器械 ${r.bridgeEngines}　晶礦 ${r.ore}　銅錢 ${num(p.cash)}</div>` +
    row(
      "下一仗　" +
        (r.bridgePack ? "糧 " + a.food + " · 器械 " + a.engine : "保留物資") +
        "<br><small>每份軍糧全軍氣血 +2%。器械令攻方衝車耐久及撞擊 +45%，或守方正門耐久 +25%。</small>",
      btn(r.bridgePack ? "保留物資" : "帶上陣", "supplyToggle7()"),
    ) +
    row(
      "<b>運糧到前線</b>　今日 " +
        r.bTrips +
        "/3<br><small>" +
        (r.bRoad
          ? "已過 " + r.bRoad + " 站　車上 " + r.bCrates + " 份糧"
          : "三個路口，跟住軍情揀路線。") +
        "</small>",
      btn(
        r.bRoad ? "繼續運送" : "即刻運糧",
        "supplyRoute7()",
        true,
        r.bTrips >= 3,
      ),
    ) +
    row(
      "<b>皇鏢護送</b><br><small>實戰護車，勝出可得 1 至 3 份軍糧同銅錢。不限次數。</small>",
      btn("押鏢", "camp(1)"),
    ) +
    row(
      "<b>工坊 · 製造一部器械</b><br><small>軍械可以攻城，亦可以加固城門。開戰先用，每仗限一部。</small>",
      btn("晶礦 ×2", "makeEngine7(0)", false, r.ore < 2) +
        btn("銅錢 5,000", "makeEngine7(1)", false, p.cash < 5000),
    ) +
    "<p>裝備、等級同政令令你攻血 +" +
    a.percent +
    "%，騎術移速 +" +
    a.speed +
    "%，軍糧同徵兵令全軍氣血 +" +
    a.troops +
    "%。撤離唔會退回已用嘅軍備。</p>";
  modal(
    "supply7",
    "整軍備戰",
    body,
    btn("天下圖", "nationPanel()") + btn("返回國戰", "standardHub()", true),
  );
}
function supplyToggle7() {
  p.r.bridgePack = !p.r.bridgePack;
  save();
  supplyHall7();
}
function makeEngine7(mode) {
  const r = p.r;
  if (mode === 0 && r.ore >= 2) r.ore -= 2;
  else if (mode === 1 && p.cash >= 5000) p.cash -= 5000;
  else return;
  r.bridgeEngines++;
  record("craft");
  save();
  render();
  supplyHall7();
  tone(490, 1300, 0.2);
}
const supplyCases7 = [
  ["雁翎騎發現山口有伏弩。", "穿過山口", "改走河灘", 1],
  ["斥候報信，渡頭守將肯借船。", "乘船渡河", "摸黑過林", 0],
  ["馬蹄聲由西面逼近。", "直奔西門", "繞路去東門", 1],
  ["東岸水漲，糧車過唔到。", "走西邊棧道", "涉水過河", 0],
  ["前鋒點起兩堆烽火，暗號係走北路。", "過南溪", "行北橋", 1],
  ["前面騎兵正等你入谷。", "上高地", "穿峽谷", 0],
];
function supplyRoute7(choice = -1) {
  today();
  standardDawn();
  const r = p.r;
  if (r.bTrips >= 3) return supplyHall7();
  const current = () =>
    supplyCases7[
      (serial7() + r.bTrips * 2 + r.bRoad * 5) % supplyCases7.length
    ];
  let msg = "";
  if (choice === 0 || choice === 1) {
    if (menu !== "supplyRun7") return;
    const ok = current()[3] === choice;
    r.bCrates = clamp((r.bRoad ? r.bCrates : 2) + (ok ? 2 : -1), 1, 8);
    r.bRoad++;
    msg = ok ? "糧車平安通過，友軍補給 +2" : "遭埋伏，損失一份軍糧";
    if (r.bRoad >= 3) {
      let n = r.bCrates;
      r.warSupplies += n;
      r.bTrips++;
      r.bRoad = r.bCrates = 0;
      r.nationalRep[r.origin] += 2;
      r.bTrust[r.origin * 6 + 3] = Math.min(
        100,
        r.bTrust[r.origin * 6 + 3] + 3,
      );
      save();
      supplyHall7();
      return toast(msg + " · 已運抵 " + n + " 份！");
    }
    save();
  }
  const [hint, x, y] = current();
  modal(
    "supplyRun7",
    "運糧 · 第 " + (r.bRoad + 1) + " 站",
    `<div class="stdNote">${msg || "護住糧車，沿路收集各族補給。"}<br>車上糧草 ${r.bRoad ? r.bCrates : 2} / 8</div><p>${hint}</p>`,
    btn("稍後再運", "supplyHall7()") +
      btn(x, "supplyRoute7(0)") +
      btn(y, "supplyRoute7(1)"),
  );
}

// The isolated renderer uses the host's current character, world and save system.
// It can spend a kit once, and settle a battle once. An unloaded battlefield cannot pay out.
let bridgeSession = null;
function enterBridge(side, counter = false) {
  if (bridgeSession || game || ![0, 1].includes(side)) return;
  today();
  standardDawn();
  const r = p.r,
    h = r.origin;
  if (counter && (!vengeance7() || side)) return;
  if (aidActive()) return aidPanel();
  if (series) terminateSeries();
  stopTraining(true);
  const foe = counter
    ? r.bVendetta[h] - 1
    : side && r.invasion
      ? r.invasion - 1
      : r.enemies;
  if (!states[foe] || h === foe || foe === r.allyCountry - 1)
    return toast("請先揀另一個敵國。");
  const pair = side ? [foe, h] : [h, foe],
    frame = document.createElement("iframe"),
    q = {
      side,
      foe,
      home: h,
      pair,
      counter,
      frame,
      r,
      started: false,
      finished: false,
      overworld: !$("realm").hidden,
      kit: kit7(),
    };
  bridgeSession = q;
  saveWorld();
  closePanel();
  keys.clear();
  $("realm").hidden = $("home").hidden = true;
  menu = "field7";
  mixScore();
  frame.id = "threeFront";
  frame.title = "三橋烽火 · " + country(h) + "出戰";
  const loading = document.createElement("div");
  loading.id = "stdLoader";
  loading.innerHTML =
    `<b>${fronts80[r.bMap80][0]} · 戰區 ${r.bTier80}/5</b><span>十二家族集結中…</span>` +
    btn("返回國戰", "exitBridge()");
  document.body.append(loading);
  if (window.inlineThree) frame.srcdoc = window.inlineThree;
  else frame.src = "three.html?v=8.0";
  document.body.append(frame);
  q.timer = setTimeout(() => {
    if (bridgeSession === q && !q.started)
      loading.querySelector("span").textContent =
        "戰場未能載入，未扣任何物資。請返回重試。";
  }, 16000);
}
function enlist7(source, begin = false) {
  const q = bridgeSession;
  if (!q || q.frame.contentWindow !== source || q.r !== p.r || q.started)
    return;
  const r = p.r,
    h = q.home;
  if (begin) {
    q.started = true;
    clearTimeout(q.timer);
    r.warSupplies -= q.kit.food;
    r.bridgeEngines -= q.kit.engine;
    $("stdLoader")?.remove();
    q.frame.focus();
    save();
    return true;
  }
  const home = h * 6;
  return {
    side: q.side,
    city: states[q.pair[1]].city,
    map80: r.bMap80,
    tier80: r.bTier80,
    orders80: r.bOrders80,
    colors: armyColors80(h, q.side),
    eco80: r.ecoMode || reduceMotion.matches,
    king: !!r.crowned[h],
    kit: q.kit,
    seed: 48731 + 53 * r.bridgeRuns + 11 * h + q.foe - 1,
    hero: p.name,
    countries: q.pair.map((i) => states[i].name),
    houses: q.pair.map((i) => houses7[i]),
    chiefs: q.pair.map((i) => leaders7[i]),
    ally: r.allyCountry ? country(r.allyCountry - 1) : "",
    mate: r.bTrust.slice(home, home + 6),
    help: r.bHelp.slice(home, home + 6),
    old: r.bVeterans[home],
    counter: q.counter,
    portrait: r.chosenFace % 6,
    music: quietSession ? 0 : r.music,
    art: Object.fromEntries(
      [
        fronts80[r.bMap80][1],
        "army",
        "engines",
        "items",
        "soldiers0",
        "soldiers1",
        "faces",
        "fortUnit0",
        "guards0",
        "celestial",
      ].map((k) => [k, asset(k)]),
    ),
  };
}
function exitBridge(after = 0) {
  const q = bridgeSession;
  if (!q) return;
  bridgeSession = null;
  window.fieldQuiet7 = false;
  clearTimeout(q.timer);
  for (const pad of touchPads)
    if (pad.box.ownerDocument === q.frame.contentDocument) pad.dispose();
  q.frame.remove();
  $("stdLoader")?.remove();
  keys.clear();
  $("realm").hidden = !q.overworld;
  $("home").hidden = q.overworld;
  menu = "";
  W.last = performance.now();
  W.dirty = true;
  mixScore();
  if (q.overworld) {
    W.stats = worldStats();
    updateWorldUI(true);
  } else render();
  if (after === 1) return standardAfter();
  if (after === 2) return gloryHall();
  standardHub();
}
function settle7(source, b) {
  const q = bridgeSession;
  if (
    !q ||
    source !== q.frame.contentWindow ||
    !q.started ||
    q.finished ||
    q.r !== p.r ||
    b.side !== q.side ||
    ![0, 1].includes(b.finish)
  )
    return "";
  q.finished = true;
  today();
  const win = b.finish === b.side,
    r = p.r,
    h = q.home,
    d = q.foe,
    winner = win ? h : d,
    loser = win ? d : h,
    score = Math.min(99999, Math.round(b.score)),
    former = fortune7(h),
    cash0 = r.warCash,
    flags = r.bBadges,
    day = serial7();
  const delegated = !!(b.delegated || b.auto);
  const pay = (n) => (delegated ? Math.round(n * 0.6) : n);
  const oldTier = r.bTier80;
  promote80(r, win);
  r.bridgeRuns++;
  r.bridgeScore += score;
  r.bridgeBest = Math.max(r.bridgeBest, score);
  r.minutes += b.t / 60;
  r.dailyMinutes += b.t / 60;
  for (let i = 0; i < 6; i++) {
    const j = h * 6 + i;
    r.bVeterans[j]++;
    r.bHelp[j] += b.relief[i];
    r.bTrust[j] = Math.min(
      100,
      r.bTrust[j] +
        (win ? 5 : 3) +
        Math.min(9, b.relief[i]) +
        (i === 5 ? b.rescues : 0) +
        (i === 0 ? b.flips * 2 : 0),
    );
  }
  const moved = movePost(winner, loser);
  r.bFame[winner] = Math.min(100, r.bFame[winner] + 15);
  r.bFame[loser] = Math.max(0, r.bFame[loser] - 10);
  if (moved === r.bLoss80 && win) r.bLoss80 = 0;
  if (b.side && r.invasion === d + 1) r.invasion = r.bEnemy80 = r.bAlert80 = 0;
  if (!win || b.side) {
    if (
      !r.bVendetta[h] ||
      !r.bAfter[h] ||
      (!vengeance7() && r.bVendetta[h] !== d + 1)
    ) {
      r.bVendetta[h] = d + 1;
      r.bAfter[h] = day + 1;
    }
  } else if (q.counter) {
    r.bVendetta[h] = r.bAfter[h] = 0;
  }
  if (win && !b.side && !q.counter && !r.bThreat[h]) {
    r.bThreat[h] = d + 1;
    r.bThreatDay[h] = day + 1;
  }
  const before = p.lv,
    extra = win && q.counter,
    money = pay(win ? 36000 + Math.min(50000, 10 * score) : 8000),
    ingots = pay(win ? 88 + (extra ? 100 : 0) : 12);
  p.cash += money;
  p.gold += ingots;
  p.kills += b.takedowns;
  r.mastery[r.job] += pay(Math.floor(b.takedowns / 4));
  r.merit += pay(win ? 25 : 5);
  r.warCash += pay((win ? 10 : 3) + (extra ? 20 : 0));
  r.bMail = [
    dayKey(),
    h,
    d,
    +win,
    q.side,
    moved,
    b.takedowns,
    b.northReturns,
    score,
    +q.counter,
    ...r.bMail.slice(0, 50),
  ];
  if (b.takedowns) record("battle", b.takedowns);
  if (win) {
    r.bridgeVictories++;
    if (delegated) r.bSoulPay80 += 3;
    if (!delegated || r.bSoulPay80 >= 5) r.souls[0]++;
    r.bSoulPay80 %= 5;
    record("war", 1, !!b.side);
    if (b.side) record("defence");
    r.contribution += pay(20);
    if (b.side && r.invasion && r.invasion !== d + 1)
      note(country(r.invasion - 1) + "再犯邊境！");
  } else {
    r.nationalRep[h] += 3;
    shiftPower(d, h, 15);
    worldNews(2, d, h, 15);
  }
  experience(
    pay(Math.round(need() * (win ? 5 + Math.min(3, score / 1500) : 1.2))),
  );
  if (delegated) r.bPay80 += 3;
  const reward =
    (!delegated || r.bPay80 >= 5) &&
    drop(
      win ? Math.min(6, Math.max(4, Math.max(...p.gear.map((x) => x.g)))) : 3,
    );
  if (delegated) r.bPay80 %= 5;
  if (reward) addLoot(reward);
  if (reward && r.autoEquip) wearBest();
  if (r.bridgeRuns >= 1) r.bBadges |= 1;
  if (r.bridgeVictories >= 3 || r.bridgeRuns >= 5) r.bBadges |= 2;
  const newSkin =
    r.bBadges !== flags ? (r.bBadges & 2 ? "紫霆麒麟" : "霜龍白虎") : "";
  const f = fortune7(h);
  const outcome =
    (moved
      ? (win
          ? Math.floor((moved - 1) / 3) === h
            ? "收復 "
            : "奪得 "
          : "失守 ") +
        place7(moved) +
        "　"
      : "") +
    "商城減 " +
    former.discount +
    "% → " +
    f.discount +
    "%";
  saveWorld();
  render();
  note("三橋" + (win ? "大捷" : "惜敗") + " · " + outcome);
  return (
    fronts80[r.bMap80][0] +
    " · 等級 " +
    before +
    " → " +
    p.lv +
    "　軍餉 +" +
    (r.warCash - cash0) +
    "　元寶 +" +
    ingots +
    "　銅錢 +" +
    num(money) +
    "\n" +
    outcome +
    "　" +
    (reward ? gearTitle(reward) : "裝備進度 " + r.bPay80 + "/5") +
    (delegated ? " · 代戰六成" : "") +
    (oldTier !== r.bTier80 ? " · 戰區 " + oldTier + " → " + r.bTier80 : "") +
    (newSkin ? "　解鎖 " + newSkin : "")
  );
}

function preSevenLink() {
  try {
    if (localStorage.getItem(key + "-pre7"))
      return row(
        "首次載入三橋版本前嘅原存檔",
        btn("下載舊檔", "downloadPre7()"),
      );
  } catch {}
  return "";
}
function fieldSound7(muted, manual = false) {
  if (manual && !muted && quietSession) toggleQuiet(false);
  if (manual && !muted && !p.r.music) {
    p.r.music = 1;
    save();
  }
  if (!muted) scoreGesture();
  window.fieldQuiet7 = muted;
  mixScore();
}
