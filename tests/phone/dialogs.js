"use strict";
const { run } = require("./run"),
  assert = require("node:assert/strict");
// Each navigation starts in town. Pin the real shortcut in the test save,
// then use its actual control. No interaction is replaced with a game call.
const routes = {
  batchForge: ["鍛造", "batchForge("],
  loadCharacter: ["@遊戲設定", "import"],
  restoreSnapshot: [
    "@遊戲設定",
    "vaultPanel(",
    "newSnapshot(",
    "restoreSnapshot(",
  ],
  chooseAffix: ["@背包", "inspectGear(-6", "chooseAffix("],
  confirmSmith: ["裝備淬鍊", "confirmSmith("],
  smeltOne: ["裝備淬鍊", "smeltPanel(", "smeltOne("],
  depotMany: ["藏兵閣", "depotMany("],
  commitPiece: ["十國寄賣行", "tradeHouse(1", "offerPiece(", "commitPiece("],
  orderForge: ["百鍊坊", "orderView(", "orderForge("],
  improve: ["角色天賦", "improve('rebirth'"],
  startExam: ["科舉文試", "startExam("],
  endBond: ["江湖情緣", "endBond("],
  oathLeave: ["同袍結拜", "oathLeave("],
  oathDrop: ["同袍結拜", "oathTasks(", "oathDrop("],
  joinClan: ["幫會", "joinClan(2"],
  quitClan: ["幫會", "quitClan("],
  issueDecree: ["國家大事", "issueDecree(1"],
  migrate: ["天下圖", "nationInfo(5)", "migrate("],
  treaty: ["天下圖", "nationInfo(5)", "treaty("],
  challenge: ["江湖恩怨", "rivalPanel(1)", "challenge(1,false"],
  cupWear: ["家族聯賽", "cupWardrobe(", "cupWear("],
  quitCup: ["家族聯賽", "startCup(", "#cupPause", "quitCup("],
  nightNew: ["長歌續篇", "nightNew("],
  abandonSea: ["星海開拓", "abandonSea("],
  quitMaze: ["霧門迷陣", "quitMaze("],
  easeMarch: ["山河遠征", "easeMarch("],
  redrawPatrol: ["天下巡戰", "redrawPatrol("],
  dungeon: ["秘境副本", "dungeon(1)"],
  startSeries: ["秘境副本", "seriesPanel('dungeon',0)", "startSeries("],
  resetPalace: ["十二行宮", "palaceDetail(0", "resetPalace("],
  newSeason: ["九州爭霸", "newSeason("],
  theaterStart: ["十國戰圖", "warChoice(", "theaterStart("],
  warRaze: ["十國戰圖", "warGovernor(", "warRaze("],
};
function prepare([label, name]) {
  const r = p.r;
  p.cash = 1e9;
  p.lv = 1800;
  p.gear[0] = { g: 5, l: 100, i: 0, mod: 0 };
  p.bag = [{ ...p.gear[0], g: 4 }];
  let id = 1;
  for (const ch of label) id = (id * 31 + ch.codePointAt(0)) % 2147483647;
  r.quickList = [id, 0, 0, 0, 0, 0];
  Object.assign(r, {
    shards: 300,
    universalSteel: 600,
    orderMoney: 2000,
    pkRule: 5,
    expRoute: 1,
    expTier: 1,
    capitalStart: 1,
    abyssGate: 1,
    abyssSeed: 23,
    partner: 1,
    examSeed: 257,
    examDay: 20200101,
    examStep: 1,
    policy: 1,
    policyEnd: 1e7,
    sagaIndex: 24,
    sagaLast: 0,
    oathQuest: 1,
    silk: 9999,
    clan: name === "joinClan" ? 0 : 1,
    formerClan: 1,
    allyCountry: 10,
    eastNew80: false,
  });
  r.exchequer.fill(500);
  r.nationalRep.fill(220);
  r.treaties.fill(100);
  r.sagaEnds[0] = 1;
  r.sworn[0] = 1;
  r.depot = [{ ...p.gear[0] }, { ...p.gear[0] }];
  r.friendly[0] = 18;
  r.guild = 2;
  r.nationPower[5] = 1;
  if (name === "quitMaze") {
    r.routeSeed = 123;
    r.routeWild = 0;
  }
  if (name === "resetPalace") {
    r.palaceSeed[0] = 10;
    r.palaceTime[0] = 1;
  }
  if (name === "startSeries" || name === "dungeon") {
    r.firstRooms80.fill(7);
    r.run = {
      id: name === "dungeon" ? 0 : 1,
      hard: 0,
      room: 0,
      perks: [0, 0, 0],
    };
  }
  if (name === "newSeason") r.eastOwner.fill(r.origin + 1);
  r.eastSelected = r.eastCap[r.eastOrigin];
  r.eastKeep[r.eastSelected] = 1;
}

async function check(ctx, name, actions) {
  const { ui, page } = ctx;
  const [label, ...steps] = routes[name];
  await page.clock.install();
  await page.evaluate(prepare, [label, name]);
  async function click(action) {
    await page.clock.fastForward(530);
    if (action.startsWith("@")) return ui.tapText(action.slice(1));
    if (action.startsWith("#")) return ui.tap(action);
    if (action === "import") {
      const file = page.waitForEvent("filechooser");
      await ui.tapText("匯入存檔");
      await (await file).setFiles("tests/fixtures/7.2.json");
      return;
    }
    const el = page
      .locator('#content [onclick*="' + action + '"]:not([disabled]):visible')
      .first();
    if (!(await el.count())) throw Error("missing " + action);
    return ui.tap(el);
  }
  try {
    await ui.tap("#paths80");
    if (label.startsWith("@")) await click(label);
    else {
      await click("@更多玩法");
      await click("@" + label);
    }
    for (const s of steps.slice(0, -1)) await click(s);
    for (const answer of actions) {
      await click(steps.at(-1));
      await page.waitForSelector("#ask80[open]", { timeout: 1200 });
      await page.clock.fastForward(550);
      await ui.tapText(answer);
      await page.waitForTimeout(90);
      const state = await page.evaluate(() => [
        document.querySelector("#ask80").open,
        document.querySelector("#ask80").returnValue,
      ]);
      assert.deepEqual(
        state,
        [false, answer === "確定" ? "yes" : "no"],
        name + " " + answer + " " + JSON.stringify(state),
      );
    }
  } catch (e) {
    const details = await page.evaluate(() => [
      menu,
      Array.from(document.querySelectorAll("#content [onclick]"), (v) =>
        v.getAttribute("onclick"),
      )
        .filter(
          (s, i, a) =>
            a.findIndex((x) => x.split("(")[0] === s.split("(")[0]) === i,
        )
        .slice(-16),
    ]);
    throw Error(e.message.slice(0, 100) + " " + JSON.stringify(details));
  }
}
async function main() {
  const fs = require("node:fs");
  const sites = [];
  for (const f of fs.readdirSync(".").filter((k) => k.endsWith(".js"))) {
    const text = fs.readFileSync(f, "utf8");
    for (const m of text.matchAll(/await ask80\(/g))
      sites.push(
        [...text.slice(0, m.index).matchAll(/function (\w+)\(/g)].at(-1)[1],
      );
  }
  // Both the file chooser and the snapshot list reach loadCharacter.
  assert.deepEqual(
    sites.sort(),
    Object.keys(routes)
      .filter((k) => k !== "restoreSnapshot")
      .sort(),
  );
  const args = process.argv.slice(2);
  const list = Object.keys(routes).filter(
    (k) => !args.length || args.includes(k),
  );
  const jobs = [];
  for (const mode of (process.env.MODES || "phone,wide,mouse").split(","))
    for (const name of list) jobs.push({ mode, name });
  let failed = 0,
    total = jobs.length;
  async function worker() {
    while (jobs.length) {
      const { mode, name } = jobs.shift();
      try {
        await run((ctx) => check(ctx, name, ["取消", "確定"]), {
          device: mode === "wide" ? "wide" : "phone",
          mouse: mode === "mouse",
          profile: process.env.FAST ? [0, 0] : [50, 30],
        });
        console.log("PASS", mode, name);
      } catch (e) {
        console.error("FAIL", mode, name, e.message.slice(0, 420));
        failed++;
      }
    }
  }
  await Promise.all(
    Array.from({ length: Number(process.env.WORKERS || 4) }, worker),
  );
  console.log("dialogs", total - failed, "/", total);
  if (!total || failed) process.exitCode = 1;
}
if (require.main === module) main();
