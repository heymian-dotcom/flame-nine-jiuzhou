// Author the three small emergency sprites with the very same hierarchy.
const { chromium } = require("playwright");
const fs = require("node:fs");
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage();
    await p.addScriptTag({ path: "rig.js" });
    await p.evaluate(() => {
      window.clamp = (x, l, h) => Math.max(l, Math.min(x, h));
      window.spriteHitImage = (g, hit, ...args) => g.drawImage(...args);
    });
    for (let job = 0; job < 6; job++) {
      const sheets = await p.evaluate(
        async ({ meta, url }) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          return [0, 0.5, 1].map((f) => {
            const cv = document.createElement("canvas");
            cv.width = cv.height = 512;
            const g = cv.getContext("2d");
            g.translate(210, 437);
            g.scale(2.5, 2.5);
            const pose = rigSample("atk1", f);
            if (meta.job === 1) pose[4] = 0;
            if (meta.job !== 0 && meta.job !== 3 && meta.job !== 1)
              pose[4] = pose[4] * 0.48 - 26;
            rigLayers(g, { img, meta }, { pose }, 0, false, false);
            return cv.toDataURL("image/webp", 0.94);
          });
        },
        {
          meta: JSON.parse(fs.readFileSync("rig_" + job + ".json", "utf8")),
          url:
            "data:image/webp;base64," +
            fs.readFileSync("rig_" + job + ".webp").toString("base64"),
        },
      );
      for (let i = 0; i < 3; i++)
        fs.writeFileSync(
          "pose_" + job + "_" + (i + 1) + ".webp",
          Buffer.from(sheets[i].split(",")[1], "base64"),
        );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
