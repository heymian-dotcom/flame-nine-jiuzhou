const { defineConfig } = require("@playwright/test");
const port = Number(process.env.TEST_PORT || 4179);
const baseURL = "http://127.0.0.1:" + port + "/";
module.exports = defineConfig({
  testDir: "./tests",
  testIgnore: ["**/perf/**"],
  timeout: 90000,
  globalTimeout: 340000,
  workers: 2,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    deviceScaleFactor: 3,
    isMobile: true,
    timezoneId: "Asia/Hong_Kong",
    acceptDownloads: false,
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "webkit",
      use: {
        browserName: "webkit",
        launchOptions: { executablePath: process.env.LOCAL_WEBKIT },
      },
    },
  ],
  webServer: {
    command: "node tests/server.js " + port,
    url: baseURL,
    stderr: "ignore",
  },
});
