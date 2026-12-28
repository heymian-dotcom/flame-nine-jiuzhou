// Optional evidence capture. Requires ffmpeg on PATH, never used by the game.
// node tests/record-kits.js http://127.0.0.1:3867/
const { chromium } = require("playwright");
const { simulation } = require("./helpers");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:3867/");
    await p.waitForFunction(() => W.cam);
    await simulation(p);
    const out = spawn(
      "ffmpeg",
      [
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        "20",
        "-i",
        "-",
        "-an",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-crf",
        "17",
        "-movflags",
        "+faststart",
        "tests/screenshots/wp3-six.mp4",
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const exit = once(out, "exit");
    try {
      await p.evaluate(async () => {
        let seed = 34721;
        Math.random = () =>
          (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        p.lv = 120;
        p.sound = false;
        p.r.bRegalia = 0;
        const original = JSON.stringify(p);
        c.fillText = c.strokeText = () => {};
        meter = () => {};
        window.take80 = async (job) => {
          Object.assign(p, JSON.parse(original));
          p.r.job = job;
          travel(1);
          p.r.afk = false;
          W.mobs = [];
          W.nodes = [];
          W.time = 0;
          W.hero.x = 1090;
          W.hero.y = 669;
          W.stats = worldStats();
          for (const [x, y] of [
            [80, -16],
            [132, -35],
            [219, -48],
            [150, 62],
            [-110, -30],
            [-12, -118],
          ]) {
            const m = spawn(1090 + x, 669 + y, 1, true, false);
            Object.assign(m, { hp: 1e10, max: 1e10, stun: 30, atk: 0 });
          }
          W.target = W.mobs[0];
          W.announceTime = 0;
          keys.striking = true;
          drawWorld();
          await Promise.all(
            [
              W.back,
              ...["celestial", "beast", "party", "people", "army"].map(
                worldArt,
              ),
            ].map((a) => a.decode()),
          );
        };
        const canvas = document.createElement("canvas");
        canvas.width = 354;
        canvas.height = 300;
        const g = canvas.getContext("2d");
        window.shot80 = (i) => {
          const slot = { 8: 0, 40: 1, 57: 2 }[i];
          if (slot != null)
            worldCast(slot, false, {
              x: 0.981,
              y: -0.19,
              power: 0.42,
              charge: 0.94,
            });
          fastForward(0.05);
          drawWorld();
          const w = Math.min(land.width, land.height * 1.18) * 0.93;
          const height = w / 1.18;
          g.drawImage(
            land,
            land.width / 2 - w / 2,
            land.height * 0.565 - height / 2,
            w,
            height,
            0,
            0,
            354,
            300,
          );
          return canvas.toDataURL("image/png");
        };
      });
      // Compose panels from the actual gameplay canvas, in job order.
      for (let j = 0; j < 6; j++) {
        await p.evaluate((j) => take80(j), j);
        await p.evaluate(async (j) => {
          window.panels80 ??= [];
          for (let i = 0; i < 100; i++) {
            const v = (panels80[i] ??= document.createElement("canvas"));
            if (j === 0) {
              v.width = 1068;
              v.height = 604;
            }
            const clip = new Image();
            clip.src = shot80(i);
            await clip.decode();
            const g = v.getContext("2d");
            g.drawImage(clip, (j % 3) * 357, Math.floor(j / 3) * 304);
          }
        }, j);
      }
      for (let i = 0; i < 100; i++) {
        const src = await p.evaluate(
          (i) => panels80[i].toDataURL("image/png"),
          i,
        );
        if (!out.stdin.write(Buffer.from(src.split(",")[1], "base64")))
          await once(out.stdin, "drain");
      }
    } finally {
      out.stdin.end();
    }
    if ((await exit)[0]) throw Error("ffmpeg failed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
