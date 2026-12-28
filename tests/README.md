# 瀏覽器驗收

建議用 Node.js 24。測試工具只喺開發同 GitHub Actions 使用，遊戲本身毋須 npm。

```sh
npm ci
npx playwright install --with-deps --only-shell chromium webkit
npm test
```

- `npm run lint` 依 HTML 載入次序合併傳統腳本。主頁同三橋各有獨立嘅全域作用域，錯誤會標返原檔行號。
- 測試只用本機 HTTP、獨立瀏覽器環境同虛構角色。預設用 4179 埠，可以設定 `TEST_PORT`。如 WebKit 已經裝喺其他位置，可指定 `LOCAL_WEBKIT`。
- Chromium 同 WebKit 都會開七種尺寸、測試觸控、隨機操作、存檔往返同遊戲時鐘。Chromium 額外用 CDP 同時按住搖桿同普攻，單獨放開右手後檢查左手仍然生效。WebKit 嘅單指測試唔代表實體 iPhone 多指結果。
- `tests/helpers.js` 提供 `isolated`、`fingers` 同 `fastForward(sec)`。用快轉嘅測試會停用該頁嘅繪圖循環，時鐘跟每個最多 50 毫秒嘅模擬步同步推進。要測試即時繪圖同輸入延遲，請用正常嘅 `page`。
- 截圖用 390 × 844、固定日期同隨機種子。先喺另一個終端執行 `node tests/server.js 3867`，再執行 `node tests/capture.js wp0-after`。測試失敗時，CI 會保存 Playwright 失敗畫面七日。
