// Use the shipping field, contacts, class kit and real 1/24 s step. No renderer.
const { readFileSync } = require("node:fs");
const read = (file) => readFileSync(file + ".js", "utf8");
const jobs = read("journey")
  .split("  jobs = ")[1]
  .split(",\n  objectives =")[0];
const brief = {
  countries: ["甲", "乙"],
  houses: [0, 1].map(() => Array(6).fill("堂")),
  chiefs: [0, 1].map(() => Array(6).fill("將")),
  mate: Array(6).fill(0),
  kit: { percent: 5, engine: 0, speed: 0, troops: 0 },
  tier80: 3,
};
const script = `
"use strict";
const p={r:{job:0,bRegalia:0,ecoMode:false},gear:[{g:0}]},W={},glorySets=[[]],matchMedia=()=>({matches:false}),jobs=${jobs};
${["bridgebattle", "combat", "strikes", "kits"].map(read).join("\n;\n")}
const distance=dist;
return (i,policy)=>{
 const side=i%2,seed=43607+Math.imul(i+1,1578251);
 brief.map80=Math.floor(i/2)%3;
 p.r.job=Math.floor(i/6)%6;
 const b=field(side,seed);
 Object.assign(b,{stroke:beginStroke,kit:fieldKit(),classAttack:fieldKitAttack,enqueue:queueStrike,resolve:resolveStrikes,buffer:bufferAction,auto:policy==="auto",nextDrive:0,pad:{active:()=>policy==="full",reset(){},swing(){}}});
 b.hero.range=b.kit.range;
 while(b.finish===null){
  if(!b.auto&&!b.hero.dead){
   if(b.frame%288===0){
    const lane=b.phase===2?1:b.fort[0].hold!==side&&b.t<85?0:b.fort[2].hold!==side&&b.t<130?2:1;
    moveOrder(b,lane);
    if(b.call?.lane===lane)answer(b);
    requestAid(b);
   }
   if(policy==="full"&&b.frame%12===0&&b.t>6){
    if(b.hero.aim||dist(b.hero,route(b,1))<162)tactic(b,0);
    if(b.hero.hp<b.hero.max*.8||b.hero.aim)tactic(b,1);
    if(dist(b.hero,route(b,b.chosen))<185)tactic(b,2);
   }
  }
  advance(b,stepS);
 }
 return {policy,i,seed,side,map:brief.map80,job:p.r.job,win:b.finish===side,t:Math.floor(b.t),phase:b.phase,hits:b.takedowns,dead:b.playerFalls,gate:b.gate.hp,guard:b.guard.hp,charge:b.charge};
}`;
(async () => {
  const browser = await require("playwright").chromium.launch();
  try {
    const page = await browser.newPage();
    await page.evaluate(
      ([script, brief]) => (window.run = Function("brief", script)(brief)),
      [script, brief],
    );
    const [policy = "orders", n = 72, start = 0] = process.argv.slice(2);
    for (let i = +start; i < +start + +n; i++)
      console.log(
        JSON.stringify(
          await page.evaluate(
            ([i, policy]) => window.run(i, policy),
            [i, policy],
          ),
        ),
      );
  } finally {
    await browser.close();
  }
})();
