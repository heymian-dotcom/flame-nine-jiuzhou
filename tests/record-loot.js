// Run with the local server on port 3867. Web gameplay only, no audio.
const { chromium } = require("playwright"),
  { once } = require("node:events"),
  { spawn } = require("node:child_process");
const { ready, simulation } = require("./helpers");
(async () => {
  const before = process.argv.includes("--before"),
    dir = "tests/screenshots/wp10-";
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      baseURL: "http://127.0.0.1:3867/",
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await page.addInitScript(() => {
      let seed = 441;
      Math.random = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    });
    await ready(page);
    await simulation(page);
    await page.evaluate(async () => {
      p.lv = 180;
      p.r.job = 0;
      p.r.autoEquip = false;
      travel(1);
      W.mobs = [];
      W.nodes = [];
      W.hero.x = 1100;
      W.hero.y = 685;
      W.announceTime = 0;
      W.stats = worldStats();
      const m = (W.target = spawn(1195, 655, 1, true, true));
      m.lv = 180;
      m.hp = 1;
      m.stun = 10;
      await Promise.all([
        rigSheet(0).ready,
        worldArt("lords").decode(),
        W.back.decode(),
      ]);
      // Fix only the drop slot to show the class weapon; grade and awards are real.
      const draw = drop;
      drop = (g) => ({ ...draw(g), i: 0 });
      keys.striking = true;
      drawWorld();
      updateWorldUI(true);
    });
    const out = before
      ? null
      : spawn(
          "ffmpeg",
          [
            "-loglevel",
            "error",
            "-y",
            "-f",
            "image2pipe",
            "-framerate",
            "30",
            "-i",
            "-",
            "-an",
            "-pix_fmt",
            "yuv420p",
            "-c:v",
            "libx264",
            "-threads",
            "2",
            "-crf",
            "17",
            "-movflags",
            "+faststart",
            dir + "drop.mp4",
          ],
          { stdio: ["pipe", "ignore", "inherit"] },
        );
    let frames = [];
    for (let i = 0; i < (before ? 55 : 98); i++) {
      const sample = await page.evaluate(() => {
        const dt =
          typeof lootFrame80 === "function" ? lootFrame80(1 / 30) : 1 / 30;
        worldStep(dt);
        if (p.bag.length) keys.striking = false;
        updateWorldUI(true);
        drawWorld();
        return [
          dt,
          !!W.bossFall,
          p.bag.length,
          document.querySelector("#showGear80")?.dataset.phase || "none",
        ];
      });
      frames.push(sample);
      if (i === 54)
        await page.screenshot({
          path: dir + (before ? "before" : "after") + ".png",
        });
      if (out && !out.stdin.write(await page.screenshot()))
        await once(out.stdin, "drain");
    }
    if (out) {
      out.stdin.end();
      const [code] = await once(out, "exit");
      if (code) throw Error("ffmpeg failed");
      console.log(
        frames
          .map((v, i) => i + " " + v)
          .filter((v, i) => !i || String(frames[i]) !== String(frames[i - 1])),
      );
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
