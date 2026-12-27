// Verification only. Run the long-battle checks with the actual simulation.
import {strict as assert} from 'node:assert'
const {Game,D,home,dist}=await import('../web/sim.js')
const {visible}=await import('../web/fog.js')
const make=(size=2,diff=1,terrain=0,seed=621336,bonus=0)=>new Game(1,diff,false,{size,terrain,seed,single:true,bonus,war:true})
const tick=(g,n)=>{for(let i=0;i<n&&!g.over;i++)g.step(.05)}
let instances=0
for(const size of [0,1,2])for(const diff of [0,1,2])for(const terrain of [0,1,2])for(const seed of [1,37,621336,999999])for(const bonus of [0,1,2]){
 let g=make(size,diff,terrain,seed,bonus)
 assert.equal(g.war,true);assert.equal(g.campaign.war,true)
 assert.equal(g.credits,g.enemyCredits);assert.equal(g.enemyCredits,1700)
 assert.equal(g.W,[216,288,396][size]);assert.equal(g.sites.length,4)
 assert.deepEqual(g.energyOf(0),g.energyOf(1))
 assert.deepEqual(g.team(0).map(u=>[u.type,u.hp]),g.team(1).map(u=>[u.type,u.hp]))
 for(const u of g.list){
  assert(g.rocks.every(v=>dist(u,v)>=u.r+v.r))
  assert(g.list.every(v=>u===v||dist(u,v)>=u.r+v.r))
 }
 g.started=true
 const scout=g.pool(1,'scout')[0];assert(!visible(g,scout));scout.hp=0;tick(g,1)
 assert.equal(g.kills,1);assert.equal(g.over,'')
 g.pool(1,'tank')[0].hp=0;tick(g,1);assert.equal(g.kills,2);assert.equal(g.over,'')
 g.ore=1e5;g.spawn('tower',0,35,52);g.spawn('tower',0,43,53);tick(g,1);assert.equal(g.over,'')
 g=Game.restore(g.snapshot());assert.equal(g.war,true);assert.equal(g.campaign.bonus,bonus)
 let survivor=g.pool(1,'miner')[0]
 for(const u of g.team(1))if(u!==survivor)u.hp=0
 tick(g,6);assert.equal(g.over,'');assert.equal(g.team(1).length,1);assert(visible(g,survivor))
 survivor.hp=0;g.ore=0;tick(g,1);assert.equal(g.over,bonus?'':'victory')
 if(bonus===1){g.sites.slice(0,3).forEach(s=>s.claimed=true);tick(g,1)}
 if(bonus===2){g.spawn('outpost',0,66,57,1);tick(g,10);assert.equal(g.over,'');tick(g,16)}
 assert.equal(g.over,'victory');instances++
}
console.log('PASS | '+instances+' long battle configurations. Symmetric starts, 1st + 2nd kill, quota & old towers cannot win, save/load, final reveal, one survivor, bonus gates, zero ore victory.')
let parity=0
for (const diff of [0,1,2])for(const type of ['miner','tank','scout','mortar','service','rig','lancer','rifle','saboteur'])for(const tier of [1,2,3])for(const low of [false,true]){
 let g=make(2,diff);g.aiNext=1e6;g.started=true;g.enemyCredits=g.credits=1e5
 const a=g.spawn(g.hall(type),0,40,58),b=g.spawn(g.hall(type),1,g.foe.x-10,g.foe.z-7)
 g.list=g.list.filter(u=>u.type!=='miner'&&(!low||u.type!=='power'))
 for(let j=1;j<tier;j++){
   assert(g.upgrade(a));assert(g.upgrade(b,1));assert(!g.upgrade(b,0))
   assert.equal(g.credits,g.enemyCredits);assert.equal(a.upLeft,b.upLeft);assert.equal(a.upLeft,j*20)
   tick(g,j*400+1);assert.equal(a.tier,j+1);assert.equal(b.tier,j+1)
 }
 if(tier===3){assert.equal(g.upgradeCost(a),0);assert(!g.upgrade(a,0))}
 let cash=g.credits
 assert(g.produce(type,a.id));assert(g.enlist(1,type,b.id))
 assert.equal(g.credits,cash-D[type].cost);assert.equal(g.credits,g.enemyCredits);assert.equal(a.queue[0].left,D[type].time);assert.equal(a.queue[0].left,b.queue[0].left)
 let steps=0
 while(a.queue.length&&steps++<1200){tick(g,1);assert.equal(g.low,low);assert.equal(g.enemyLow,low);assert.equal(a.queue.length,b.queue.length);if(a.queue.length)assert.equal(a.queue[0].left,b.queue[0].left)}
 assert(!a.queue.length);assert.equal(g.team(0).filter(u=>u.type===type).length,g.team(1).filter(u=>u.type===type).length)
 assert(Math.abs(steps*.05-D[type].time/((low?.45:1)*(1+.2*(tier-1))))<.06)
 parity++
}
console.log('PASS | '+parity+' paired production checks: 9 unit types × 3 difficulties × 3 tiers × 2 power states. No skipped payment or timer.')
let g=make()
g.started=true;g.aiNext=1e6
assert(!g.produce('rifle'));assert(!g.produce('saboteur'));assert(!g.produce('miner'))
for(const type of ['power','hq','refinery','factory','tower','wall','bunker','outpost','academy','barracks']){
 const b=g.own(type)[0]||g.spawn(type,0,170+g.id*6,180)
 g.updateSupply();const orig=b.max
 g.credits=1e5
 for(const tier of [2,3]){
  let e=g.energy,c=g.credits,cost=g.upgradeCost(b)
  assert(g.upgrade(b));assert.equal(g.credits,c-cost);assert(!g.upgrade(b))
  tick(g,(tier-1)*400+3);assert.equal(b.tier,tier)
  assert(Math.abs(b.max-orig*(1+.4*(tier-1)))<1e-4)
  if(D[type].power>0)assert.equal(g.energy-e,D[type].power*.5)
 }
 assert.equal(g.upgradeCost(b),0);assert(!g.upgrade(b))
}
console.log('PASS | 10 buildings I → II → III, durability, power, timed upgrades, price, no IV, missing production halls.')
