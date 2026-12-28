# 8.0 成長驗收

用獨立 Chromium context，唔讀玩家存檔。由新角去翠竹林，固定亂數，用遊戲現有節能、自動換裝，依次執行 worldStep，每步最多 50ms。每日其餘時間推進日期，唔代領任務，唔加離線收益。戰鬥中冇改敵我屬性、戰果或者經驗。

* 普通組每日 9,000 秒，三個種子。每 15 秒檢查最遠已開地區，遇首領按住普攻，精銳或者首領埋身時親手撳第三招。天關每 100ms 按畫面目標推方向，低血按回春。勤力組每日 10,800 秒，平時亦按住普攻。
* 純掛機一樣每日 9,000 秒。入翠竹林開自動後再冇輸入，唔會打天關。歷練池另記，未換成等級。另有測試一次派 255 級經驗，檢查跨關、陪練同手動取回。
* 一小時試驗係獨立對照。相同 Lv.450、霸刀、裝備、任務狀態，分別打野外、通天塔、刺探、搬磚、擂台、家族討伐、副本、七曜。副本首次打首領會按住普攻，親手打贏先連刷。各推進 3,600 秒，獎勵窗同復活亦計時間。統計升級消耗、餘額同歷練池。全部八項各自同另外七項中位數比較。唔代表所有職業、等級、支線或者一次性獎勵。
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
