// Original layered artwork. Run node tools/rig-art.js at the repository root.
// This authoring tool needs Playwright. Generated files are plain WebP/JSON.
const { chromium } = require("playwright");
const fs = require("node:fs");

function illustrate(job) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 2048;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const [ink, lo, mid, hi, ice, hair] = [
      ["#300f22", "#731423", "#d53021", "#ff9441", "#fff7a2", "#43242a"],
      ["#111e38", "#13425b", "#0a949f", "#5ce4e2", "#edffe2", "#633220"],
      ["#240f38", "#572068", "#af3477", "#ff7058", "#ffe1ac", "#441858"],
      ["#17102d", "#302052", "#7052a6", "#cf83ff", "#b4fdff", "#14122d"],
      ["#192542", "#285183", "#5a9cdc", "#cbf3ff", "#fefffb", "#e9eefb"],
      ["#132e33", "#116842", "#61bf68", "#beef89", "#fff9db", "#192835"],
    ][job],
    gold = "#ffc15b",
    ivory = "#fff7c6",
    bronze = "#81402c";
  const d = (s, f, o = ink, w = 1.12) => {
    const q = typeof s === "string" ? new Path2D(s) : s;
    if (f) {
      g.fillStyle = f;
      g.fill(q);
    }
    if (o) {
      g.strokeStyle = o;
      g.lineWidth = w;
      g.stroke(q);
    }
  };
  const line = (s, f, w = 0.85) => d(s, null, f, w);
  const circle = (x, y, r, f, o = ink, w = 1) => {
    let p = new Path2D();
    p.arc(x, y, r, 0, Math.PI * 2);
    d(p, f, o, w);
  };
  const grad = (a, b, c, x = -17, y = -18, x2 = 15, y2 = 9) => {
    const m = g.createLinearGradient(x, y, x2, y2);
    [a, b, c].forEach((v, i) => m.addColorStop(i / 2, v));
    return m;
  };
  const mirror = (fn) => {
    for (const k of [1, -1]) {
      g.save();
      g.scale(k, 1);
      fn();
      g.restore();
    }
  };
  const gem = (x, y, r, a = hi, b = lo) => {
    g.save();
    g.translate(x, y);
    g.scale(r, r);
    d("M0 -1.4L1 0 0 1.4 -1 0Z", b, gold, 0.35);
    d("M0 -1.28L.76 0 0 .5 -.72 0Z", a, null);
    d("M0 -.92L.3 -.34 -.28 0 -.54 -.16Z", ivory, null);
    g.restore();
  };
  const cells = [],
    bones = {};
  function cell(name, parent, anchor, art, pivot = [256, 256]) {
    let i = cells.length,
      x = (i % 4) * 512,
      y = Math.floor(i / 4) * 512;
    g.save();
    g.translate(x + pivot[0], y + pivot[1]);
    g.scale(3.5, 3.5);
    g.lineCap = g.lineJoin = "round";
    art();
    g.restore();
    const a = g.getImageData(x, y, 512, 512).data;
    let l = 512,
      r = 0,
      t = 512,
      b = 0;
    for (let j = 0; j < a.length; j += 4)
      if (a[j + 3] > 12) {
        const u = (j / 4) % 512,
          v = j >> 11;
        if (u < l) l = u;
        if (u > r) r = u;
        if (v < t) t = v;
        if (v > b) b = v;
      }
    if (l < 1 || r >= 511 || t < 1 || b >= 511 || l > r)
      throw Error(job + " " + i + " " + name + " outside cell " + [l, t, r, b]);
    cells.push({
      frame: [x, y, 512, 512],
      bounds: [l - 1, t - 1, r - l + 3, b - t + 3],
      pivot,
    });
    if (name) bones[name] = { parent, anchor, cell: i };
  }
  cell("back", "torso", [-4, -19], () => {
    // Split mantles, quiver, twin tails and long fan ribbons.
    if (job === 1) {
      d("M-16 -14L-5 -6 -13 24 -25 18Z", lo);
      for (let k = 0; k < 3; k++) {
        g.save();
        g.translate(-20 + k * 4, -9);
        g.rotate(0.3);
        d("M-1 0L-1 -20 -4 -24 0 -22 4 -24 1 -19 1 0Z", hi);
        g.restore();
      }
    }
    if (job === 4) {
      for (let k = 0; k < 4; k++) {
        g.save();
        g.translate(-2, 5 * k - 4);
        g.rotate(-0.28 * k);
        d(
          "M0 0Q-12 -15 -33 -7Q-49 0 -57 -9Q-52 11 -32 11Q-17 11 0 4Z",
          grad(ice, hi, mid, -42, -8, -13, 14),
        );
        line("M-55 -7Q-44 9 -21 3", ice, 1.3);
        g.restore();
      }
    }
    const len = [54, 33, 59, 35, 40, 56][job];
    for (let k = 0; k < 3; k++) {
      g.save();
      g.rotate(0.32 * k - 0.28);
      g.scale(1, len / 55);
      d(
        "M1 -4Q-24 -8 -28 20Q-32 36 -49 35Q-37 51 -18 40L-28 50Q-9 48 4 24Z",
        grad(hi, mid, lo, -44, 24, 3, 23),
      );
      d("M-47 36Q-26 40 -18 9L-25 31 -14 19Q-22 44 -47 36Z", lo, null);
      line("M-42 39Q-19 51 -7 13", job === 3 ? hi : gold, 1.35);
      gem(-22, 38, 2.3, ice, mid);
      g.restore();
    }
    if (job === 3)
      for (let k = 0; k < 2; k++) {
        g.save();
        g.rotate(k * 0.29);
        d("M0 -4C-22 -10 -32 -29 -63 -18L-51 -16 -60 -11Q-39 -23 -6 4Z", hi);
        g.restore();
      }
  });
  function leg(front) {
    d(
      "M-7 -2Q-10 10 -6 16L-5 27 -2 31 5 29 8 13 7 1Z",
      front ? grad(mid, lo, ink, -9, 3, 5, 23) : ink,
    );
    d(
      "M-6 14L0 11 7 13 4 26Q15 27 12 33L0 33 -7 32Z",
      grad(mid, ink, lo, -5, 13, 1, 32),
    );
    line("M-5 16L1 19 6 16M-5 26L4 28M-5 31L11 31", gold, 1.4);
    gem(1, 16, 2.4);
  }
  cell("legB", null, [7, -33], () => leg(false));
  cell("legF", null, [-7, -33], () => leg(true));
  cell("torso", null, [0, -34], () => {
    // Brocade tunic, layered lamellar plates and belt.
    mirror(() => {
      g.save();
      if (job === 3 || job === 1) g.scale(1, 0.72);
      d(
        "M1 -8L12 -6Q17 8 25 16L15 21 2 14 0 0Z",
        grad(hi, mid, lo, 21, -6, 6, 17),
      );
      d("M3 -2L11 -3 18 14 14 16 8 9Z", lo, gold, 0.85);
      line("M14 18L22 15", ivory, 1.5);
      g.restore();
    });
    d("M-16 -22L-5 -30 8 -29 17 -21 11 2 -11 2Z", grad(hi, mid, lo));
    d("M-13 -24L-7 -28 10 -9 5 -7Z", ice, bronze);
    d("M12 -27L17 -23 -6 -1 -11 -7Z", job === 5 ? ivory : ink, gold);
    if (job === 0 || job === 3)
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(0, i * 4);
        d(
          "M-12 -19L1 -16 13 -20 11 -15 1 -10 -12 -15Z",
          grad(hi, ink, mid),
          gold,
          0.75,
        );
        g.restore();
      }
    d("M-12 -4L12 -6 13 1 -12 3Z", ink, gold);
    d("M-5 2L6 1 8 16 2 22 -5 17Z", grad(hi, mid, lo, -6, 0, 4, 19), gold);
    gem(2, -2, 5, ice, lo);
    gem(2, 13, 2.4);
    line("M-12 1Q-21 13 -28 12L-24 9", gold, 1.2);
  });
  function arm(front) {
    d(
      "M-7 -3Q-2 -6 7 -3L5 19 3 24 -3 23 -7 13Z",
      grad(ice, mid, lo, -7, -3, 4, 16),
    );
    if (job >= 2 && job !== 3) {
      d(
        "M-7 1Q-20 13 -24 23L-12 16 -9 20 2 14Z",
        grad(hi, mid, lo, -17, 13, -4, 3),
        gold,
      );
    }
    d("M-6 14L6 12 5 22 -4 24Z", grad(gold, bronze, ink, -4, 13, 4, 23));
    line("M-5 15L5 15M-4 22L4 21", ivory);
    circle(0, 26, 4.5, front ? "#ffbd86" : bronze);
    d(
      "M-12 3L-16 -7 -7 -6Q-2 -13 6 -6L9 2 2 9 -7 8Z",
      grad(ice, mid, lo, -4, -8, 4, 7),
      ink,
      1.5,
    );
    d("M-13 -5Q-3 -1 5 -4L2 4 -6 5Z", front ? lo : ink, gold);
    gem(-4, 0.4, 3);
  }
  cell("armB", "torso", [job === 1 ? -11 : 11, -20], () => arm(false));
  cell("head", "torso", [1, -42], () => {
    const black = "#1c1221",
      silk = grad(
        job === 4 ? ivory : "#926475",
        hair,
        job === 4 ? "#536493" : black,
      );
    d("M-10 -12Q-29 -13 -29 12L-36 29Q-22 27 -16 18L-18 29Q-6 18 -5 2Z", silk);
    if (job === 1 || job === 5 || job === 0) {
      d(
        "M-7 -17C-26 -42 -46 -13 -56 -23Q-51 -8 -34 -11L-45 -4Q-27 0 -20 -12L-8 -10Z",
        silk,
      );
      line("M-50 -18 Q-45 -12 -31 -19T-9 -15", job === 5 ? hi : gold, 1.3);
    }
    circle(-9, -16, 8, silk);
    d(
      "M-15 -12C-2 -23 18 -18 18 -5L17 7Q16 16 6 19Q-10 17 -13 7Z",
      grad("#fcc28d", "#ffe5ba", "#d57d5a", -14, 12, 13, 1),
      black,
      1.4,
    );
    circle(-12, 6, 4, "#ffbf8c");
    for (let x of [1, 13]) {
      g.save();
      g.translate(x, 4);
      if (x > 4) g.scale(-0.68, 1);
      d("M-5 -3Q-4 7 5 3L5 0Z", "#fff8dc", black, 1);
      circle(1, 1.4, 2.55, black, black);
      circle(1.7, 0.25, 0.82, "white", null);
      line("M-6 -6L5 -2", black, 1.85);
      g.restore();
    }
    line("M7 12L11 11", "#944638", 1.06);
    if (job === 3) d("M-9 6L8 9 17 6 17 12 7 20 -7 15Z", lo, black);
    d(
      "M-15 15Q-23 2 -20 -8C-15 -27 9 -26 18 -16L24 -8 19 -9 21 -3Q12 -4 8 -11Q5 -3 -3 1L0 -7Q-9 0 -12 14L-13 5Z",
      silk,
      black,
      1.4,
    );
    for (let j = 0; j < 3; j++) {
      g.save();
      g.translate(3 * j, 3 * j - 2);
      line("M-18 -3Q-15 -14 -5 -15", job === 4 ? ivory : "#b27c79", 0.68);
      g.restore();
    }
    if (job === 0 || job === 3) {
      d(
        "M-22 4L-23 -15 -8 -23 3 -20 18 -17 21 -7 3 -9 -10 2 -8 11 -18 7Z",
        grad(mid, ink, lo),
        gold,
      );
      line("M-20 -16L-11 -5 5 -13 17 -10", hi, 2);
    }
    if (job === 2 || job === 4)
      mirror(() => {
        d(
          job === 2
            ? "M9 -16Q24 -26 18 -35Q30 -23 18 -9Z"
            : "M11 -11L18 -35Q28 -27 19 -10Z",
          grad(ice, hi, mid, 15, -30, 21, -12),
          gold,
          1.2,
        );
      });
    if (job === 5)
      for (let i = 0; i < 5; i++) {
        g.save();
        g.translate(-14, -14);
        g.rotate(1.26 * i);
        d("M0 1Q-9 -7 0 -13Q8 -6 0 1Z", ice, gold);
        g.restore();
      }
    d(
      "M-18 -17L-5 -13 3 -24 11 -14 18 -16 11 -10 3 -6Z",
      grad(ivory, gold, bronze, 2, -22, 2, -7),
      bronze,
    );
    gem(3, -13, 4);
    gem(-14, 5, 2.8, ice, mid);
    line("M-14 9L-14 17", gold, 1.25);
    circle(-14, 17, 2, hi, gold);
  });
  cell("armF", "torso", [job === 1 ? 4 : -11, -20], () => arm(true));
  for (let i = 0; i < 8; i++)
    cell(
      i === 0 ? "weapon" : null,
      "armF",
      [0, 26],
      () => {
        const [edge, core, shadow] = [
          ["#ffe497", "#ba7e3a", "#42263c"],
          ["#f4dbff", "#a259ff", "#3b126e"],
          ["#baffff", "#00cfc0", "#10456f"],
          ["#ffec9c", "#e94221", "#750b32"],
          ["#fffbd2", "#ffc532", "#a14a16"],
          ["#b3fbff", "#328aff", "#1e2372"],
          ["#ffeffc", "#f635b7", "#391173"],
          ["#faffc1", "#20feb2", "#075463"],
        ][i];
        const glow = grad(edge, core, shadow, 30, -8, 29, 9),
          cap = grad(ivory, gold, bronze, 7, -8, 7, 9);
        const blade = (path) => {
          if (i) {
            g.save();
            g.shadowColor = core;
            g.shadowBlur = 7 + 3 * i;
            d(path, core, core, 2 + i * 0.45);
            g.restore();
          }
          d(path, glow, shadow, 1.9);
          line(path, edge, 0.85);
        };
        const length = 0.85 + i * 0.056;
        g.scale(length, length * (job === 1 ? 0.89 : 1));
        if (job === 1) {
          for (const s of [-1, 1]) {
            g.save();
            g.scale(1, s);
            blade(
              "M-2 2L1 -13Q16 -29 -4 -41L-12 -53 -14 -43Q0 -29 -9 -14L-6 1Z",
            );
            d("M-5 -2Q-2 -13 13 -21L6 -13 9 -11 -1 -6Z", cap);
            for (let k = 0; k < (i % 4) + 1; k++) {
              g.save();
              g.translate(-1, -20 - k * 6);
              d("M0 4L11 -10 8 2 3 6Z", glow, edge);
              g.restore();
            }
            gem(-5, -14, 4, edge, core);
            line("M-11 -50L-17 0", edge, 1.2);
            g.restore();
          }
          d("M-21 -1L34 -1 31 -5 45 0 30 5 34 1 -21 1Z", edge, core);
        } else {
          let wand = job === 2 || job === 4 || job === 5;
          d("M-19 -3L49 -2 51 2 -19 3Z", shadow, gold);
          for (let k = -4; k < 4; k++) line("M" + k * 4 + " -2l3 4", edge);
          gem(-17, 0, 3, core, shadow);
          if (wand) {
            d("M9 -4L53 -4 53 4 9 4Z", glow, edge);
            g.save();
            g.translate(51, 0);
            g.rotate(0.22 * i);
            if (job === 4) {
              for (let k = 0; k < 7; k++) {
                g.rotate(0.47);
                blade("M-7 -2Q16 -17 26 0L17 6 20 13 1 7Z");
              }
            } else if (job === 2) {
              blade(
                "M-20 0L-4 -13 -7 -23Q15 -17 24 -3L13 -7 28 0 13 6 21 10Q4 24 -8 19L-3 11Z",
              );
            } else {
              for (let k = 0; k < 8; k++) {
                g.rotate(Math.PI / 4);
                blade("M0 0Q14 -16 21 0Q14 14 0 0Z");
              }
            }
            for (let k = 0; k < 3 + i; k++) {
              g.rotate((Math.PI * 2) / (3 + i));
              gem(20, 0, 2.6, edge, core);
            }
            circle(0, 0, 13, shadow, gold, 2);
            circle(0, 0, 9, glow, edge);
            gem(0, 0, 6, ivory, core);
            g.restore();
          } else {
            if (job === 3) {
              g.scale(0.78, 0.8);
              g.save();
              g.rotate(-0.58);
              blade("M6 -6L24 -7 42 -17 68 -12Q51 7 11 6Z");
              d("M12 1L24 -6 21 -1 56 -11 39 -2Z", edge, null);
              g.restore();
            }
            const top =
              i % 3 === 0
                ? "L35 -10 58 -7 80 -19 73 1"
                : i % 3 === 1
                  ? "L32 -7 31 -13 53 -6 69 -11 82 0"
                  : "L25 -14 38 -11 51 -16 56 -7 79 -5 85 1";
            blade("M7 -8" + top + "Q54 14 10 9Z");
            d("M12 4L39 -3 30 3 66 -2Q44 8 15 7Z", edge, null);
            for (let k = 0; k <= i % 4; k++) {
              g.save();
              g.translate(11 + k * 8, 0);
              d("M0 2L15 -18 9 -5Z", cap);
              g.restore();
            }
          }
          for (const s of [-1, 1]) {
            g.save();
            g.scale(1, s);
            d("M4 1L5 -8 0 -17 12 -11 22 -15 14 -2Z", cap);
            g.restore();
          }
          gem(11, 0, 6, edge, core);
        }
        if (i > 0)
          for (const s of [1, -1]) {
            g.save();
            g.scale(1, s);
            const special =
              job === 1
                ? "M-4 -14Q29 -29 13 -44L22 -35 37 -49Q30 -17 1 -9Z"
                : "M9 -4Q35 -27 64 -21L48 -17 54 -15Q36 -18 13 0Z";
            g.globalAlpha = 0.48 + i * 0.05;
            g.translate(i % 2 ? 0 : 4, -2 * (i % 3));
            d(special, core, edge, 1.15);
            g.restore();
          }
      },
      [104, 256],
    );
  // Light cavalry silhouette, with an independent rider on the saddle.
  cell("mount", null, [10, 0], () => {
    const coat = grad("#efc58f", "#773c32", "#36182c", -30, -46, 30, -7);
    for (const x of [-29, -18, 16, 26]) {
      g.save();
      g.translate(x, 0);
      g.scale(x % 2 ? 1 : -1, 1);
      d("M-8 -34L8 -30 -1 -17 4 -6 9 -4 8 0 -3 0 -11 -18Z", coat);
      line("M-4 -6L5 -7", gold, 2.5);
      g.restore();
    }
    d(
      "M-22 -43Q-48 -56 -54 -32L-67 -12 -52 -18 -55 -10Q-32 -18 -40 -31L-26 -36Z",
      grad(hi, mid, lo),
    );
    d(
      "M-35 -21Q-50 -57 -3 -45L17 -44 38 -60 53 -62 65 -39 56 -35 46 -40Q32 -11 14 -17L-14 -19Z",
      coat,
    );
    g.save();
    g.translate(10, 0);
    d(
      "M11 -43Q2 -64 27 -63L38 -69 46 -56 24 -46 40 -42 22 -31Z",
      grad(ice, mid, lo),
      gold,
    );
    d("M28 -61L43 -60 56 -43 53 -35 44 -34 36 -44 24 -43Z", coat);
    d("M24 -61L36 -69 52 -62 46 -57 51 -51 42 -54 31 -48Z", lo, gold);
    line("M36 -51L43 -50", ivory, 2);
    line("M44 -42Q23 -29 -9 -56", gold);
    g.restore();
    d(
      "M-30 -46L15 -44 9 -22 -7 -14 -27 -26Z",
      grad(ice, mid, lo, -30, -44, 2, -25),
      gold,
      1.6,
    );
    gem(-7, -29, 7);
    gem(23, -27, 5);
  });
  return {
    url: cv.toDataURL("image/webp", 0.965),
    meta: { job, unit: 3.5, cells, bones },
  };
}
(async () => {
  const b = await chromium.launch();
  try {
    const page = await b.newPage();
    for (let job = 0; job < 6; job++) {
      const { url, meta } = await page.evaluate(illustrate, job);
      if (!url.startsWith("data:image/webp"))
        throw Error("WebP encoder required");
      fs.writeFileSync(
        "rig_" + job + ".webp",
        Buffer.from(url.split(",")[1], "base64"),
      );
      fs.writeFileSync(
        "rig_" + job + ".json",
        JSON.stringify(meta, null, 2) + "\n",
      );
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
