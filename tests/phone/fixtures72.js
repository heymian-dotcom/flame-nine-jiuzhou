// Run with LEGACY pointing at an unmodified 7.2 export (be67f01).
const { run } = require("./run");
const { simulation } = require("../helpers");
const fs = require("node:fs");
if (!process.env.LEGACY || process.env.BUILT)
  throw Error(
    "Use LEGACY=/path/to/7.2 node tests/phone/fixtures72.js on raw source",
  );
const out = __dirname + "/../fixtures";
process.chdir(process.env.LEGACY);
run(
  async ({ page, ui }) => {
    await page.waitForTimeout(800);
    console.log(
      await page.evaluate(() => [
        menu,
        W.type,
        document.querySelector("#hunt")?.getBoundingClientRect().width,
      ]),
    );
    await ui.tap("#hunt");
    await page.waitForTimeout(650);
    await ui.tapText("開始練功");
    await page.waitForFunction(() => W.training);
    await simulation(page);
    for (const goal of [150, 450, 1200]) {
      for (let i = 0; i < 120; i++) {
        const report = await page.evaluate((goal) => {
          let n = 0;
          while (p.lv < goal && W.training && !menu && n++ < 6000)
            fastForward(1);
          return {
            lv: p.lv,
            bag: p.bag.length,
            gear: p.gear.map((a) => a.g),
            boss: p.r.counts.boss,
            z: p.r.zone,
            t: W.training?.t,
            menu,
          };
        }, goal);
        console.log(report);
        if (report.lv >= goal) {
          if (report.lv !== goal || report.bag !== 90)
            throw Error("unexpected 7.2 progression");
          const json = await page.evaluate(() => JSON.stringify(p));
          fs.writeFileSync(out + "/natural" + goal + ".json", json);
          break;
        }
        if (!report.t || report.menu) throw Error("stopped");
      }
    }
  },
  {
    profile: [50, 30],
    init: () => {
      let seed = 673;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    },
  },
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
