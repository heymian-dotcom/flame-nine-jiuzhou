const { chromium } = require("playwright"),
  { simulation, ready } = require("../helpers");
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await ready(page, process.env.SIM_URL || "http://127.0.0.1:3867/");
    await simulation(page);
    await page.addScriptTag({ path: __dirname + "/city.js" });
    const [
      cities = "0,10,20",
      lanes = "0,0,1,1,2,2,3,4,5",
      trials = "1",
      profile = "{}",
    ] = process.argv.slice(2);
    for (const i of cities.split(",").map(Number))
      for (let x = 0; x < +trials; x++) {
        let ls = lanes.split(",").map(Number);
        const row = await page.evaluate(
          ({ ls, i, x, profile }) =>
            ls.map((l, j) =>
              fight80({
                i,
                l,
                x,
                n: +(ls[j - 1] === l),
                seed: 33841 + Math.imul(157897, x * 11 + j),
                ...profile,
              }),
            ),
          { ls, i, x, profile: JSON.parse(profile) },
        );
        console.log(JSON.stringify(row));
      }
  } finally {
    await browser.close();
  }
})();
