// Longer, Chromium-only CDP measurements run in their own required CI job.
const base = require("./playwright.config");
module.exports = {
  ...base,
  testDir: "./tests/perf",
  testIgnore: [],
  projects: [2, 3].map((deviceScaleFactor) => ({
    name: "chromium-" + deviceScaleFactor,
    use: { browserName: "chromium", deviceScaleFactor },
  })),
  globalTimeout: 600000,
  workers: 1,
};
