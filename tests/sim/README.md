# 8.0.1 F5 成長覆核

F5 用下面嘅新測試。舊版模擬保留喺下方，方便重現 8.0 首次驗收。每個角色用獨立嘅 Chromium 瀏覽器環境。測試期間唔會掂到玩家嘅存檔。

* 先執行 `npm run build`。遊戲輸入用 CDP 模擬手指撳掣，戰鬥以每步最多 50 毫秒推進。每日關閉分頁，第二日用同一份瀏覽器儲存重新入場，計足離線結算。
* 普通組六職各五個種子，每日 9,000 秒。勤力組同純掛機組每職各一個種子，分別每日 10,800 同 9,000 秒。普通組同勤力組會配點、強化、清理行囊、手動過天關同領每日獎勵。純掛機組只開掛機，唔過關。
* 每日記錄天關、經驗、歷練池、可挑戰目標、天賦同裝備。升級所需經驗逐級計，唔會將用咗嚟升級嘅經驗再算入歷練池。
* `entry-levels.js` 會檢查五個受開放等級限制嘅入口。未開放時會實際撳掣再檢查有冇留喺村。入場限制同一小時收益分開記錄。
* `hours.js` 現時覆蓋 16 個入口。每場包含首次旅程賞、升級消耗、經驗餘額同歷練池。只有 3,600 秒嘅完整數據先可以用嚟驗收。其他玩法同未達開放等級嘅情況仲未完成驗收。

由 repo 根目錄重跑個別測試

```sh
export BUILT=1
node tests/phone/pacing.js
node tests/phone/economy.js
node tests/phone/field.js
RATES=1 node tests/phone/field.js 53
node tests/phone/entry-levels.js
node tests/phone/hours.js 450
node tests/phone/season.js 0 1461 normal 21 > 0-1461-normal.jsonl
```

完整 42 份日誌由 `.github/workflows/season-qa.yml` 分開跑，收齊後用 `node tests/sim/season-check.js summaries` 逐職核對五個指定日子。單份日誌成功唔代表六職全部通過。

# 8.0 成長驗收（舊版）

用獨立 Chromium context，唔讀玩家存檔。由新角去翠竹林，固定亂數，用遊戲現有節能、自動換裝，依次執行 worldStep，每步最多 50ms。每日其餘時間推進日期，唔代領任務，唔加離線收益。戰鬥中冇改敵我屬性、戰果或者經驗。

* 普通組每日 9,000 秒，三個種子。每 15 秒檢查最遠已開地區，遇首領按住普攻，精銳或者首領埋身時親手撳第三招。天關每 100ms 按畫面目標推方向，低血按回春。勤力組每日 10,800 秒，平時亦按住普攻。
* 純掛機一樣每日 9,000 秒。入翠竹林開自動後再冇輸入，唔會打天關。歷練池另記，未換成等級。另有測試一次派 255 級經驗，檢查跨關、陪練同手動取回。
* 一小時試驗係獨立對照。相同 Lv.450、霸刀、裝備、任務狀態，分別打野外、通天塔、刺探、搬磚、劫糧、擂台、家族討伐、副本、七曜。副本首次打首領會按住普攻，親手打贏先連刷。各推進 3,600 秒，獎勵窗同復活亦計時間。統計升級消耗、餘額同歷練池。九項各自同另外八項嘅中位數比較。唔代表所有職業、等級、支線或者一次性獎勵。
* 日誌有模擬日數、等級、天關、歷練池、擊殺、死亡秒數、裝備階、地區、戰力同跑測試耗時。GitHub Actions 會上載六份 JSONL 到 sim-* artifacts，pacing 會獨立驗算。

本機安裝開發依賴同 Chromium 後喺 repo 執行

```sh
mkdir -p test-results-sim
node tests/server.js 3867 &
server=$!
trap 'kill "$server"' EXIT
for seed in 1461 3881 7403
do
  node tests/sim/run.js normal "$seed" 21 > "test-results-sim/normal-$seed.jsonl"
done
node tests/sim/run.js active 1461 21 > test-results-sim/active-1461.jsonl
node tests/sim/run.js idle 1461 21 > test-results-sim/idle-1461.jsonl
node tests/sim/compare.js > test-results-sim/hours.jsonl
node tests/sim/verify.js test-results-sim
```

## 三橋國戰

每組用同一批 72 個種子，合共 216 場。第三戰區，裝備 +5%，無糧車、國令或者外交加成。六個職業各十二場，三張圖各廿四場，攻守對半。每步用正式版 advance 跑 1/24 秒，命中判定用 Chromium Canvas 路徑同正式版職業資料。唔畫畫面，獨立效能測試會量度全圖 216 人、四倍 CPU 降速下實際 rAF 次數同主角繪圖位置。

* orders 每十二秒按據點決定路線，發求援，接同路元帥令，近身自動普攻。
* full 同樣落令，另按住普攻，每半秒根據敵人距離同血量檢查三招。
* auto 交畀遊戲內副將，唔再輸入。

```sh
for policy in orders full auto
do
  node tests/sim/bridge.js "$policy" 72 > "test-results-sim/$policy.jsonl"
  node tests/sim/verify-bridge.js "$policy" "test-results-sim/$policy.jsonl"
done
```

每組獨立驗收。勝率目標係所有職業、地形、攻守加埋計，唔表示每個單獨組合都有同一個勝率。

## 廿一城

啟動上面嘅本機測試伺服器，再執行 `bash tests/sim/cities.sh`。每次建立新 Chromium context，控制器每秒推進三十步，讀取場上位置、移動到目標、揀敵人同出招，結算跟正式版。冇改敵軍血量或者勝負。時間只計戰鬥，唔包括讀取、睇劇情同揀掣。

* 首清取廿一日普通組第 1、3、7、14、21 日等級，其餘線性插值。穿同級當段裝備，帶之前城池嘅永久加成，六職業逐個試，玄武陣、救援軍策，按住普攻、會開護陣同城技。由護糧、奪旗、破陣各兩戰，打到城主、皇旗同奇襲。每城九戰都要過，合計要 25 至 40 分鐘。
* 難度比較固定 Lv.450、同級裝備、霸刀、鋒矢陣、救援軍策。靠近普攻，唔按住，唔用地區秘技。每城九場各跑同一組二十個反應時間同亂數種子，用 180 場嘅勝仗比例比較，唔係用連贏九場嘅機率。以同一套測試調整地形掩護，平衡弓手、鏡影、劍雨等地點壓力。其他操作習慣、職業同玩家反應都可能改變結果。
* 測試同時檢查每種戰事嘅敵軍基礎傷害倍率隨城序上升。每次 CI 將兩組逐場資料放入 city-replays，方便覆核失敗場次同地形。
