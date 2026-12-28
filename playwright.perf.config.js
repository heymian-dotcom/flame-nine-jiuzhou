// Longer, Chromium-only CDP measurements run in their own required CI job.
const base = require("./playwright.config");
module.exports = {
  ...base,
  testDir: "./tests/perf",
  testIgnore: [],
  projects: base.projects.filter((p) => p.name === "chromium"),
  globalTimeout: 600000,
  workers: 1,
};
