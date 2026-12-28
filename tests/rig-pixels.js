async function compareRig() {
  const cv = document.createElement("canvas");
  cv.width = 296;
  cv.height = 216;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const collage = document.createElement("canvas");
  collage.width = cv.width * 3;
  collage.height = cv.height * 4;
  const proof = collage.getContext("2d");
  proof.fillStyle = "#152332";
  proof.fillRect(0, 0, collage.width, collage.height);
  const jobs = [],
    tiers = [],
    classes = [],
    bounds = [];
  function pixels(job, tier, ride = false) {
    g.clearRect(0, 0, cv.width, cv.height);
    g.save();
    g.translate(115, 185);
    p.gear[0].g = [0, 2, 3, 4, 5, 7, 12, 18][tier];
    rigDraw(g, { face: 1 }, 166, 0, 1, false, {
      n: ride ? 1 : 0,
      ride,
      preview: true,
    });
    g.restore();
    if (!tier || ride)
      proof.drawImage(
        cv,
        (job % 3) * cv.width,
        Math.floor(job / 3) * cv.height + (ride ? cv.height * 2 : 0),
      );
    return g.getImageData(0, 0, cv.width, cv.height).data;
  }
  // Use union of the visible body+weapon masks; no HUD or aura.
  function diff(x, y) {
    let total = 0,
      delta = 0;
    for (let i = 0; i < x.length; i += 4) {
      if (Math.max(x[i + 3], y[i + 3]) < 45) continue;
      total++;
      if (
        Math.max(...[0, 1, 2, 3].map((k) => Math.abs(x[i + k] - y[i + k]))) > 22
      )
        delta++;
    }
    return Math.round((10000 * delta) / total) / 100;
  }
  p.r.bGleam = 0;
  for (let j = 0; j < 6; j++) {
    p.r.job = j;
    const record = rigSheet(j);
    await record.ready;
    if (!record.img) throw Error("fallback in class " + j);
    let prev = pixels(j, 0);
    for (const other of jobs) classes.push(diff(prev, other));
    jobs.push(prev);
    for (let k = 1; k < 8; k++) {
      const next = pixels(j, k);
      tiers.push(diff(prev, next));
      prev = next;
    }
    const a = rigJoints(record.meta, { pose: rigSample("run", 0) }, false);
    const b = rigJoints(record.meta, { pose: rigSample("run", 0.5) }, false);
    bounds.push([
      Math.sign(a.legF.r - a.legB.r),
      Math.sign(b.legF.r - b.legB.r),
    ]);
    pixels(j, 7, true);
  }
  return { classes, tiers, bounds, proof: collage.toDataURL() };
}
module.exports = compareRig;
