const { test: base, expect } = require("@playwright/test");
const sizes = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
];

// In addition to Playwright's fresh test context, support a second isolated
// save. Multiple pages within ONE context are used for competing writers.
async function isolated(browser, options = {}) {
  return browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    deviceScaleFactor: 3,
    isMobile: true,
    timezoneId: "Asia/Hong_Kong",
    ...options,
  });
}
function observe(page, errors) {
  page.on("pageerror", (e) => errors.push(e.stack || e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("dialog", (d) => d.dismiss());
}
async function ready(page, url = "/") {
  await page.goto(url);
  await page.waitForFunction(
    () =>
      window.document.querySelector("#land") &&
      typeof W !== "undefined" &&
      W.cam &&
      W.back?.naturalWidth > 0,
    null,
    { timeout: 20000 },
  );
  await page.evaluate(() => document.fonts.ready);
}
async function fingers(page) {
  const cdp = await page.context().newCDPSession(page);
  async function point(selector, id, dx = 0, dy = 0, frame = page) {
    const r = await frame.locator(selector).first().boundingBox();
    if (!r) throw Error("Not visible " + selector);
    return { id, x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 + dy };
  }
  const send = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  return {
    point,
    start: (...p) => send("touchStart", ...p),
    move: (...p) => send("touchMove", ...p),
    // CDP lists the released fingers here, not the ones still held.
    end: (...released) => send("touchEnd", ...released),
    cancel: () => send("touchCancel"),
  };
}
// Pause the render loop and keep Date, new Date() and performance.now in
// sync with each simulation step. The page is discarded after the test.
async function simulation(page) {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const RealDate = Date,
          started = RealDate.now(),
          origin = performance.now();
        let ms = 0;
        window.requestAnimationFrame(() => resolve());
        window.requestAnimationFrame = () => 0;
        window.Date = class extends RealDate {
          constructor(...args) {
            super(...(args.length ? args : [started + ms]));
          }
          static now() {
            return started + ms;
          }
        };
        Object.defineProperty(performance, "now", {
          value: () => origin + ms,
          configurable: true,
        });
        window.fastForward = (sec) => {
          const end = ms + Math.round(sec * 1000);
          while (ms < end) {
            const step = Math.min(end - ms, 50);
            ms += step;
            worldStep(step / 1000);
          }
          W.last = performance.now();
          return W.time;
        };
      }),
  );
  return (sec) => page.evaluate((t) => window.fastForward(t), sec);
}
const test = base.extend({
  // Red console output and uncaught browser errors must fail the run, even
  // if a later navigation recovers and all the DOM assertions succeed.
  errors: [
    async ({ context }, use) => {
      const errors = [];
      for (const page of context.pages()) observe(page, errors);
      context.on("page", (page) => observe(page, errors));
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
  fastForward: async ({ page }, use) => {
    await ready(page);
    await use(await simulation(page));
  },
});
module.exports = {
  test,
  expect,
  sizes,
  isolated,
  observe,
  ready,
  fingers,
  simulation,
};

// CDP contacts share one session. Keep the attack contact down while tapping
// another button. The driver never calls game event handlers directly.
async function touchUI(page, mouse = false) {
  const f = await fingers(page);
  let held;
  async function target(el) {
    await el.waitFor({ state: "visible", timeout: 3500 });
    await el.evaluate((b) =>
      b.scrollIntoView({
        block: "center",
        inline: "center",
        behavior: "instant",
      }),
    );
    const r = await el.boundingBox();
    return { id: 2, x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  async function tap(el) {
    if (typeof el === "string") el = page.locator(el).first();
    // Wait for the actual button to be stable and hit-testable before the mouse down.
    if (mouse) return el.click();
    const q = await target(el);
    if (held) await f.start(held, q);
    else await f.start(q);
    await f.end(q);
  }
  async function tapText(text) {
    const el = page.locator("dialog[open]").first();
    const scope = (await el.count())
      ? el
      : (await page.locator("#overlay:visible").count())
        ? page.locator("#overlay")
        : page;
    await tap(
      scope
        .getByRole("button", { name: text, exact: typeof text === "string" })
        .first(),
    );
  }
  async function holdAttackAnd(fn, selector = "#realm .strikeKey") {
    held = await f.point(selector, 1);
    await f.start(held);
    try {
      return await fn();
    } finally {
      await f.end(held);
      held = null;
    }
  }
  return { tap, tapText, holdAttackAnd, f };
}
module.exports.touchUI = touchUI;
