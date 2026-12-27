# 烽火九州 · 逐鹿廿一城

[Netlify 即玩](https://helpful-mermaid-3592ad.netlify.app/)　·　[GitHub Pages 即玩](https://heymian-dotcom.github.io/flame-nine-jiuzhou/)　·　[圖文攻略](https://helpful-mermaid-3592ad.netlify.app/guide.html)

廣東話單人網頁 RPG。首日開煙雨柳津，之後每過本地午夜開一座城，漏玩亦會照開。每城有護糧、奪旗、破陣三條戰線，一路打通首四戰即可挑戰城主。每三城一套兵印。

右邊按「託管」可以預約在線打寶或離線派遣。戰鬥、收入、裝備同進度只存在玩家瀏覽器。每部機自己玩，唔需要帳戶。兩個網址嘅進度分開保存。換網址或裝置前，用右上角齒輪匯出 JSON 存檔，去新網址再匯入。

## 遊玩

- 靜態網站根目錄用本資料夾，入口係 `index.html`。新角色用首頁，中段角色用 `?hero=veteran`。
- 離線睇攻略可以下載及打開 `guide.html`。
- 本機預覽可執行 `python3 -m http.server 8000`，再用瀏覽器開啟 `http://localhost:8000/`。
- GitHub Pages 用 `gh-pages` 分支根目錄，已附 `.nojekyll`。
- Netlify 用靜態網站設定，根目錄包含 `netlify.toml`。部署到其他網域時可以更新 `index.html` 裏面嘅社交封面網址。

![烽火九州](share.jpg)
