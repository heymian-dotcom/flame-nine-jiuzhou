#!/usr/bin/env bash
set -euo pipefail
cities=$(seq -s, 0 20)
lanes="0,0,1,1,2,2,3,4,5"
for job in 0 1 2 3 4 5; do
  node tests/sim/city-run.js "$cities" "$lanes" 1 "{\"level\":\"route\",\"equip\":true,\"job\":$job}"
done > city-clear.jsonl
node tests/sim/city-run.js "$cities" "$lanes" 20 '{"skill":0.46,"hold":false,"formation":0,"reaction":[0.69,1.74],"citySkill":false,"equip":true}' > city-matches.jsonl
node tests/sim/verify-cities.js city-clear.jsonl city-matches.jsonl
