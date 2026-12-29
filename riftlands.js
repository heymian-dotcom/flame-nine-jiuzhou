"use strict";
// Named hunting grounds, each with a local expedition and a rotating battlefield hazard.
const reaches = ["百川", "離火", "霄漢", "歸墟"],
  reachColor = ["#65ffe2", "#ff9279", "#9bd7ff", "#f5c3ff"];
const wilds = [
  [
    "渡鶴洲",
    860,
    "鎏金鶴使",
    "葦弓手",
    "照水鶴鋒",
    "飛羽扇陣",
    "避開前面扇形羽箭。",
    "夜渡嘅鏢船俾亂箭釘死喺蘆葦邊，船戶想你先探清河道。",
    "spy",
    3,
  ],
  [
    "赤蚌灣",
    900,
    "珊瑚女君",
    "赤殼刀螯",
    "赤蚌軟甲",
    "珠潮回湧",
    "三粒赤珠會由外向內滾，睇兩邊空隙。",
    "海灣收到一張空白漁網。女君要見到你釣上嚟嘅魚，先肯放漁夫返屋企。",
    "fish",
    18,
  ],
  [
    "竹影書院",
    940,
    "青篁山長",
    "墨葉劍士",
    "青簡鳳冠",
    "墨池藏劍",
    "兩條交錯墨線會隨時間轉向。",
    "書院門生帶住真跡入咗古墓，打穿副本搵返劍譜下半部。",
    "dungeon",
    5,
  ],
  [
    "龍尾渡",
    980,
    "舟底夜叉",
    "盜水鰭兵",
    "蹈浪短履",
    "逆流拖網",
    "遠離網心，拖網會拉你返中間。",
    "夜叉掛起鐵網收過路錢，押住鏢隊闖過佢嘅水關。",
    "cart",
    4,
  ],
  [
    "白玉渠",
    1020,
    "機巧司天",
    "銅簧童子",
    "玉樞輪佩",
    "轉閘水刃",
    "水刃沿兩條水渠掃過，兩邊都要睇。",
    "開閘要換一盒銅簧，幫水工搵礦補修水車。",
    "ore",
    25,
  ],
  [
    "零雨宮",
    1060,
    "霖雨龍姑",
    "霧靈侍者",
    "煙雨玉環",
    "浮燈夜雨",
    "紅燈引雷，藍燈補血。",
    "雨宮解咒要十二宮嘅月華，同夥伴再行一次行宮。",
    "palace",
    2,
  ],
  [
    "燈船塢",
    1100,
    "紅燈判客",
    "火摺劍僕",
    "燭龍燼刃",
    "燈船連環",
    "燈火沿四個角輪流爆開。",
    "城入面嘅細作講緊一段暗號。潛入王都搵出佢哋嘅聯絡人。",
    "capital",
    6,
  ],
  [
    "琉璃礦脈",
    1140,
    "千面鑄師",
    "琉璃甲蟲",
    "熔彩龍鎧",
    "晶柱折光",
    "光由左右鏡面反射，走到鏡後面。",
    "鑄師每晚都要吞噬晶石。搬走太廟嘅寶磚，封實佢條礦脈。",
    "brick",
    5,
  ],
  [
    "雷鼓峽",
    1180,
    "天鼓虎侯",
    "震岩鼓兵",
    "吞雷虎盔",
    "三音震谷",
    "離開一重重向外擴散嘅鼓波。",
    "北面戰鼓響個不停，響應朝廷出征先可以止戰。",
    "war",
    5,
  ],
  [
    "夜梟城",
    1220,
    "暗羽侯",
    "夜行兵",
    "隼影長靴",
    "影衛換位",
    "夜梟換位，尾隨舊位置會中伏。",
    "一班夜行兵混入武館，搵幾個挑戰者問清楚夜梟身份。",
    "rivalWin",
    8,
  ],
  [
    "藥王窟",
    1260,
    "九爐毒叟",
    "丹蛙藥童",
    "百草香囊",
    "丹爐同燃",
    "藥爐會分出毒氣圈，站入綠色藥圈可以回血。",
    "毒叟唔記得咗自己寫嘅解方，山間草藥可以幫佢恢復記憶。",
    "herb",
    32,
  ],
  [
    "吞日台",
    1300,
    "金烏重明",
    "煉日衛",
    "逐日金戒",
    "雙日交蝕",
    "兩個日輪相向而行，要避開重疊位置。",
    "日輪封死天路。收集四域嘅寶物引出下一次日蝕。",
    "voyage",
    6,
  ],
  [
    "雪鯨背",
    1340,
    "北溟巨靈",
    "冰浪戟士",
    "北辰長槍",
    "雪崩斷岸",
    "左右交替落冰。睇準閃光行去另一邊。",
    "巨鯨身上有個漁村。海上遇難嘅隊伍失去航向，去星海替佢哋開路。",
    "abyss",
    2,
  ],
  [
    "萬象繡坊",
    1380,
    "織星天女",
    "絲繭刺客",
    "雲錦星裳",
    "紅線交結",
    "星絲順住四方牽引，離開紅線。",
    "家族嘅神卵藏住天絲，天女想用佢補返織機上面嘅星空。",
    "clanLord",
    3,
  ],
  [
    "懸空棧城",
    1420,
    "天工鵬王",
    "銅翼飛衛",
    "金翅翎冠",
    "破棧俯衝",
    "影落地之前，行開俯衝直線。",
    "鵬王搶走押鏢路線圖，帶家族鏢隊闖過埋伏。",
    "familyCart",
    4,
  ],
  [
    "鏡湖倒塔",
    1460,
    "幻心道人",
    "水鏡靈",
    "琉光步雲靴",
    "鏡門折返",
    "真身同倒影一齊爆發，攻擊前會顯形。",
    "水面出現一座倒轉咗嘅王都。出手幫各國子民，再搵佢哋問路。",
    "capital",
    8,
  ],
  [
    "風箏谷",
    1500,
    "裂風紙鳶",
    "飛索伶人",
    "乘風燕玉",
    "斷索橫風",
    "風向隨斷線轉，留意箭嘴同落腳點。",
    "風箏送來求救信。一隊龍舟擱淺，幫佢哋划過急流。",
    "boat",
    4,
  ],
  [
    "星盤天井",
    1540,
    "太初星官",
    "量天兵",
    "斗宿星環",
    "七曜連方",
    "七粒星沿圓周落雷，最後一粒打正中心。",
    "星官出咗一份天文試卷。完成文試，換一個入天井嘅名額。",
    "exam",
    3,
  ],
  [
    "骨舟古海",
    1580,
    "白骨漁翁",
    "礁石刀卒",
    "斷潮月鉤",
    "荒海捕魂",
    "一對骨鉤拉你入潮水，兩邊啲鉤唔同時落。",
    "漁翁要集齊幾國嘅王印。去王都列傳斬將，查出白骨舟嘅來歷。",
    "general",
    6,
  ],
  [
    "螢火帝陵",
    1620,
    "冥河墓將",
    "守夜火魂",
    "長夜幽甲",
    "百螢還魂",
    "螢火聚成光圈，幽魂會喺圈內吸血。",
    "墓將識得叫醒地下兵團。去前線破陣，阻止亡兵再起。",
    "siege",
    3,
  ],
  [
    "泣血梅林",
    1660,
    "丹梅劍主",
    "赤葉巫",
    "映雪梅冠",
    "梅陣逆開",
    "花瓣結成五星，爆發後紅圈同安全位會對調。",
    "紅梅劍派只肯同正面打擂嘅人講嘢。上逐鹿洲試劍。",
    "shoal",
    5,
  ],
  [
    "流沙天關",
    1700,
    "鎖時沙皇",
    "黃砂縛靈",
    "無盡沙履",
    "逆沙時漏",
    "沙漏反轉嗰刻會令你返回數秒前嘅位置。",
    "沙皇叫人重複行同一段路，入天下巡戰行完十二站破局。",
    "patrol",
    1,
  ],
  [
    "孤峰劍塚",
    1740,
    "無名藏鋒",
    "殘劍妖",
    "太虛劍膽",
    "萬劍尋主",
    "一輪劍雨會追住你每一步，唔好企定。",
    "藏鋒一生冇收徒弟，四處留低劍印。去軍中清理邊境敵兵。",
    "battle",
    1300,
  ],
  [
    "天地歸墟",
    1780,
    "開天燭靈",
    "初生星獸",
    "混元無極戒",
    "天地輪轉",
    "黑白輪交錯，行入金泉避最後一擊。",
    "天地要合返一體。帶住一路上嘅戰友，守住十國最後一支旗。",
    "war",
    9,
  ],
].map(([name, lv, boss, mob, relic, move, hint, story, task, qty], i) => ({
  name,
  lv,
  boss,
  mob,
  relic,
  move,
  hint,
  story,
  task,
  qty,
  i,
  c: Math.floor(i / 6),
  j: i % 6,
  z: 45 + i,
  g: 14 + Math.floor(i / 6),
  art: "riftMap" + Math.floor(i / 2),
}));
const riftZones = wilds.map((h) => [
  h.name,
  h.lv,
  h.art,
  [h.j, h.j, (h.j + 1) % 6, (h.j + 5) % 6],
  h.j,
  h.hint,
]);
function riftDefaults() {
  return {
    riftHunt: Array(24).fill(0),
    riftBoss: Array(24).fill(0),
    riftMaze: Array(24).fill(0),
    riftTrials: Array(24).fill(0),
    riftPass: Array(24).fill(0),
    riftProgress: Array(24).fill(0),
    riftSigned: Array(24).fill(0),
    riftPity: Array(24).fill(0),
    riftAlbum: Array(24).fill(0),
    riftForge: Array(24).fill(0),
    riftParts: Array(24).fill(0),
    riftBest: Array(24).fill(0),
    riftEcho: 0,
    riftAura: 0,
    riftSeals: 0,
    riftCrown: 0,
    riftClaimed: 0,
    riftFever: 0,
    riftStride: 0,
    riftChosen: 0,
    riftBless: [0, 0, 0, 0],
    routeSeed: 0,
    routeWild: 0,
    routeGrid: Array(49).fill(0),
    routeSeen: Array(49).fill(0),
    routeScout: [0, 0, 0, 0, 0, 0],
    routeLoot: 0,
    routeHP: 0,
    routeKey: 0,
    routeCamp: 0,
    routeWard: 0,
    routeStrike: 0,
    routeMoves: 0,
    routeMs80: 0,
    routeBoss: 0,
    routeStep: 0,
    routePos: 0,
    routeLimit: 0,
    routePlan: 0,
    routeFreeze: 0,
    routeGoal: 0,
    routeBest: 0,
  };
}
function readRift(r) {
  r.riftChosen = Math.min(23, r.riftChosen);
  r.riftAura = Math.min(4, r.riftAura);
  r.riftBless = r.riftBless.slice(0, 4).map((n) => Math.min(5, n));
  r.riftPity = r.riftPity.slice(0, 24).map((n) => Math.min(n, 3));
  r.riftForge = r.riftForge.slice(0, 24).map((n) => Math.min(12, n));
  r.riftPass = r.riftPass.slice(0, 24).map((n) => (n ? 1 : 0));
  r.riftSeals = r.riftPass.reduce((s, n) => s + n, 0);
  if (
    r.routeSeed &&
    (r.routeWild > 23 ||
      r.routePos > 48 ||
      !r.routeHP ||
      !r.routeLimit ||
      r.routeMoves >= r.routeLimit ||
      r.routeGrid.length !== 49 ||
      r.routeSeen.length !== 49 ||
      r.routeGrid.some((n) => n > 13) ||
      r.routeKey > 3 ||
      r.routeHP > 100 ||
      r.routePlan > 1 ||
      r.routeGrid.filter((n) => n === 2).length + r.routeKey !== 3 ||
      r.routeGrid[6] !== 3 ||
      r.routeGrid[r.routePos] === 1)
  )
    r.routeSeed = 0;
}
function wildOpen(i) {
  const r = p.r,
    h = wilds[i];
  return !!h && (p.lv >= h.lv || !!r.riftPass[i] || !!r.riftBoss[i]);
}
function canReach(z) {
  return (
    Number.isInteger(z) &&
    !!zones[z] &&
    (z >= 45 ? wildOpen(z - 45) : p.lv >= zones[z][1])
  );
}
function currentWild() {
  return Math.max(
    0,
    wilds.findLastIndex((h) => wildOpen(h.i)),
  );
}
function riftItemId(a) {
  return (a.g - 14) * 6 + a.i;
}
function riftArtifact(i) {
  let h = wilds[i];
  return { ...drop(h.g), i: h.j };
}
function riftIcon(i, key = "riftLoot", style = "icon") {
  let h = wilds[i];
  return atlasSprite(key + h.c, h.j, style);
}
function wildScene(h) {
  return (
    "--land:" +
    artURL(h.art) +
    ";--side:" +
    (h.i % 2 ? "100%" : "0%") +
    ";--light:" +
    reachColor[h.c]
  );
}
function wildPortrait(h, enemies = false) {
  return (
    '<div class="farBattle" style="' +
    wildScene(h) +
    '"><div class="farBackdrop"></div>' +
    riftIcon(h.i, enemies ? "riftFoe" : "riftLord", "farSprite") +
    '<div class="farTitle"><small>' +
    reaches[h.c] +
    "　·　Lv." +
    num(h.lv) +
    "</small><b>" +
    h.name +
    "</b><span>" +
    (enemies ? h.mob : h.boss) +
    "</span></div></div>"
  );
}
function wildLink() {
  let i = currentWild(),
    h = wilds[i];
  return row(
    "<b>山海行　·　二十四座獵場</b><br><small>" +
      (wildOpen(i)
        ? h.name + "　" + h.boss + " · " + h.relic
        : "Lv.860 起行，到級可以試霧門迷陣。") +
      "</small>",
    btn("山海行", "riftPanel()", true),
  );
}
function wildHunts(i) {
  return 95 + (i % 6) * 17 + Math.floor(i / 6) * 44;
}
function riftCredit(k, n) {
  const r = p.r;
  if (k === "kill" && W.rift) r.riftHunt[W.rift.i] += n;
  if (!r.riftSigned.includes(1)) return;
  for (let q of wilds)
    if (k === q.task && r.riftSigned[q.i] && !r.riftPass[q.i])
      r.riftProgress[q.i] = Math.min(q.qty, r.riftProgress[q.i] + n);
}
function riftReady(i) {
  let h = wilds[i],
    r = p.r;
  return (
    wildOpen(i) &&
    r.riftSigned[i] &&
    r.riftBoss[i] &&
    r.riftMaze[i] &&
    r.riftHunt[i] >= wildHunts(i) &&
    r.riftProgress[i] >= h.qty &&
    !r.riftPass[i]
  );
}
function joinSurvey(i) {
  if (!wildOpen(i) || p.r.riftPass[i]) return;
  const r = p.r;
  if (!r.riftSigned[i]) {
    r.riftSigned[i] = 1;
    r.riftChosen = i;
    save();
    return riftInfo(i);
  }
  if (!riftReady(i)) return;
  r.riftPass[i] = 1;
  r.riftSeals++;
  r.riftSigned[i] = 0;
  r.riftParts[i] += 6;
  r.riftEcho += 12;
  r.warCash += 18;
  p.gold += 380;
  grantLevels(18);
  addLoot(riftArtifact(i));
  if (r.autoEquip) wearBest();
  record("charted");
  save();
  tone(413, 1200, 0.44);
  const h = wilds[i],
    next = wilds[i + 1];
  modal(
    "charted",
    "山海開路",
    wildPortrait(next || h) +
      "<p>已取得" +
      h.name +
      "通行印同" +
      h.relic +
      "，另有 6 枚圖芯、12 份山海精氣、軍餉 18、元寶 380，額外升 18 級。</p>" +
      (next
        ? "<p>下一處係" +
          next.name +
          "，開放等級 Lv." +
          num(next.lv) +
          "。去接新委託再出發。</p>"
        : "<p>你已經去到歸墟嘅盡頭。其他通行印同珍器可以繼續收集。</p>"),
    btn("珍器譜", "riftTreasury(" + h.c + ")") +
      btn(
        next ? "下一站" : "開路圖",
        next ? "riftInfo(" + (i + 1) + ")" : "riftPanel(3)",
        true,
      ),
  );
}
function riftPanel(c = Math.floor(currentWild() / 6)) {
  if (c !== riftPanel.page) menu = "switch";
  riftPanel.page = c;
  let r = p.r,
    head =
      atlasTabs(reaches, c, "riftPanel") +
      "<p>Lv.860 開渡鶴洲，之後每 40 級開一站。通行印記低你嘅足跡，同時獲得珍器碎片同山海精氣。</p>";
  head +=
    '<div class="atlasCards">' +
    wilds
      .slice(c * 6, c * 6 + 6)
      .map((h) => {
        let i = h.i,
          open = wildOpen(i);
        return (
          '<button class="farCard ' +
          (open && !r.riftPass[i] && i === currentWild() ? "preferred" : "") +
          '" style="' +
          wildScene(h) +
          '" onclick="riftInfo(' +
          i +
          ')"><div class="farBackdrop"></div>' +
          riftIcon(i, "riftLord", "farSprite") +
          '<span class="farStamp">' +
          (r.riftPass[i]
            ? "已開路"
            : riftReady(i)
              ? "交令"
              : !open
                ? "預覽"
                : r.riftSigned[i]
                  ? "查探中"
                  : "開放") +
          "</span>" +
          '<div class="farTitle"><small>Lv.' +
          num(h.lv) +
          "</small><b>" +
          h.name +
          "</b><span>" +
          h.boss +
          "</span></div>" +
          '<div class="farDrop">' +
          riftIcon(i) +
          h.relic +
          " ›</div></button>"
        );
      })
      .join("") +
    "</div>" +
    row(
      "通行印　" +
        r.riftSeals +
        " / 24　·　珍器 " +
        r.riftAlbum.filter(Boolean).length +
        " / 24",
      btn("珍器譜", "riftTreasury(" + c + ")"),
    );
  if (r.routeSeed)
    head += row(
      "霧門迷陣 · " + wilds[r.routeWild].name,
      btn("繼續", "mazePanel()", true),
    );
  modal(
    "riftPanel",
    "山海行",
    head,
    btn("山河圖", "roadmap()") +
      btn("王都", "capitalPanel()") +
      btn("推薦", "riftInfo(" + currentWild() + ")", true),
  );
}
function riftInfo(i) {
  const r = p.r,
    h = wilds[i],
    open = wildOpen(i),
    n = wildHunts(i),
    ready = riftReady(i);
  if (!h) return;
  let body =
    wildPortrait(h) +
    "<h3>" +
    h.move +
    "</h3><p>" +
    h.hint +
    "</p>" +
    row(
      '<div class="goodRow">' +
        riftIcon(i, "riftLoot", "waresIcon") +
        "<div><b>" +
        h.relic +
        "</b><br><small>野王最多 " +
        (4 - r.riftPity[i]) +
        " 次再出一件　·　圖芯 " +
        r.riftParts[i] +
        "</small></div></div>",
      btn("珍器", "reachedLoot(" + i + ")"),
    ) +
    "<p>" +
    h.story +
    "</p>";
  if (!open)
    body += row(
      i
        ? "升到 Lv." + num(wilds[i].lv) + " 就可以出發。"
        : "到 Lv.860 就可以出發。",
      btn(
        i ? "前一站" : "練功",
        i ? "riftInfo(" + (i - 1) + ")" : "trainingPanel()",
      ),
    );
  else {
    body +=
      row(
        "<b>" +
          (r.riftPass[i]
            ? "已取通行印"
            : r.riftSigned[i]
              ? "已接委託"
              : "山海委託") +
          "</b><br><small>開路必得珍器同 18 級經驗。獵場同迷陣整體紀錄有效，地方委託要接咗先計。</small>",
        btn(
          r.riftPass[i] ? "已完成" : r.riftSigned[i] ? "交令" : "接委託",
          "joinSurvey(" + i + ")",
          !r.riftSigned[i] || !!ready,
          !!r.riftPass[i] || (r.riftSigned[i] && !ready),
        ),
      ) +
      row(
        "除妖 " +
          num(r.riftHunt[i]) +
          " / " +
          n +
          "　" +
          h.boss +
          " " +
          r.riftBoss[i] +
          " / 1",
        btn("追蹤野王", "seek('boss'," + h.z + ")"),
      ) +
      row(
        "迷陣 " +
          r.riftMaze[i] +
          " / 1　·　" +
          objectives[h.task] +
          " " +
          r.riftProgress[i] +
          " / " +
          h.qty,
        btn("地方委託", pathAction(h.task)),
      );
  }
  modal(
    "riftInfo",
    h.name,
    body,
    btn("山海行", "riftPanel(" + h.c + ")") +
      btn(open ? "霧門迷陣" : "迷陣預覽", "openMaze(" + i + ")", !open) +
      btn("去獵場", "travel(" + h.z + ")", true, !open),
  );
}
