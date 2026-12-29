"use strict";
// Verify that the controls required for an hourly comparison actually
// exist at the requested level. Never alter an unlock or battle handler.
const { run } = require("./run");
const { open, pin } = require("./economy");
const { fixture } = require("./hours");
const { simulation } = require("../helpers");
const assert = require("node:assert/strict");
const checks = [
  [
    "王都列傳",
    840,
    ["capitalPanel(0)", "cityDetails(0)", "generalDetail(0)"],
    "startGeneral(0,0)",
  ],
  ["十二地宮", 1740, ["labDetail(0)"], "labStart(0,0)"],
  [
    "十二天關",
    200,
    ["seasonPanel(0)", "courtDetail(0)"],
    "beginVoyage(0,0,false,null,true)",
  ],
  [
    "萬里開疆",
    1240,
    ["outCampPage(0)", "outDetail(0)"],
    "outStart(0,0,0,true)",
  ],
  ["霧門迷陣", 860, [], "beginMaze("],
];
async function test(lv) {
  const seed = fixture(lv, "wild");
  const ids = checks.map(([label]) => {
    pin(seed.r, label);
    return seed.r.quickList[0];
  });
  seed.r.quickList = [...ids, 0];
  seed.r.heavenWins.fill(0);
  await run(
    async (ctx) => {
      const { page, ui } = ctx;
      await open(ctx, checks[0][0]);
      const tick = await simulation(page);
      const tap = async (v) => {
        await tick(0.65);
        if (v.startsWith("#")) await ui.tap(v);
        else await ui.tapText(v);
        await page.waitForTimeout(90);
      };
      for (const [label, level, path, action] of checks) {
        if (label !== checks[0][0]) {
          for (let i = 0; i < 4 && (await page.evaluate(() => !!menu)); i++)
            await tap("#content .close");
          await tap("#paths80");
          await tap("更多玩法");
          await tap(label);
        }
        try {
          for (const via of path)
            await tap('#content button[onclick="' + via + '"]');
          const button = page
            .locator('#content button[onclick^="' + action + '"]')
            .last();
          await button.waitFor({ state: "visible", timeout: 3500 });
          const locked = await button.isDisabled();
          const name = await button.innerText();
          const row = { lv, label, level, locked, name };
          if (locked) {
            await tick(0.55);
            await ui.tap(button);
            await tick(0.8);
            assert.equal(await page.evaluate(() => W.type), "town");
            if (lv === 150 && process.env.SHOT)
              await page.screenshot({
                scale: "css",
                path: "tests/screenshots/f5-lock-" + level + ".png",
              });
          }
          console.log(JSON.stringify(row));
          assert.equal(locked, lv < level);
        } catch (e) {
          console.error(
            label,
            await page.evaluate(() => [
              menu,
              $("content").innerText.slice(-120),
              Array.from($("content").querySelectorAll("button"))
                .slice(0, 6)
                .map((b) => b.getAttribute("onclick")),
            ]),
          );
          throw e;
        }
      }
    },
    { seed, profile: [50, 30] },
  );
}
(async () => {
  for (const n of process.argv.length > 2
    ? process.argv.slice(2)
    : [150, 450, 1000, 1800])
    await test(+n);
})();
