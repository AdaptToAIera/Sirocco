import assert from 'node:assert/strict'
import {Game,dist,D} from '../web/sim.js'
import {strings} from '../web/text.js'
import {play} from './play.js'
import {writeFileSync} from 'node:fs'
const tick=(g,n)=>{for(let i=0;i<20*n;i++)g.step(.05)}
let g=new Game()
tick(g,5);assert.equal(g.time,0)
const money=g.credits,f=g.own('factory')[0]
assert(g.produce('tank'));assert.equal(g.credits,money-360)
g.cancel(f,0);assert.equal(g.credits,money)
assert(!g.build('factory',f));assert(!g.build('tower',{x:102,z:52}))
assert(g.build('tower',{x:43,z:53}))
assert(g.produce('miner'));tick(g,12);assert.equal(g.own('miner').length,2)
assert.equal(g.own('tower').length,1)
let g2=Game.restore(g.snapshot());tick(g,25);tick(g2,25);assert.deepEqual(g2.snapshot(),g.snapshot())
assert(g.ore>0)
const tank=g.own('tank')[0];tank.hp-=75;const prev=g.credits;assert(g.repair(tank));assert.equal(g.credits,prev-25)
assert(!g.pulse({x:1,z:5}));assert(g.pulse(f));assert(!g.pulse(f))
assert(g.build('tower',{x:27,z:50}));assert(g.build('tower',{x:35,z:52}));assert(g.low)
for(const v of Object.values(strings))assert.equal(v.filter(Boolean).length,3)
const support=new Game()
const customer=support.own('tank')[0]
const mechanic=support.spawn('service',0,customer.x+3,customer.z)
customer.hp-=100;support.started=true;tick(support,2)
assert.equal(mechanic.repairing,customer.id);assert(Math.abs(customer.hp-(customer.max-72))<.001)
tick(support,8);assert.equal(customer.hp,customer.max);assert.equal(mechanic.repairing,null)
const outcomes=[]
for(let i=1;i<=4;i++){
 let blank=new Game(i);blank.started=true
 blank.own('hq')[0].hp=0;tick(blank,1);assert.equal(blank.over,'defeat')
 const trace=[]
 const game=play(i,1,g=>{
  if(Math.round(g.time)%10===0)trace.push([Math.round(g.time),g.units,g.team(1).length,g.ore,Math.round(g.credits)])
  for(const u of g.list)assert(Number.isFinite(u.x+u.z+u.hp))
 })
 assert.equal(game.over,'victory')
 outcomes.push({level:i,result:game.over,sec:Math.round(game.time),kills:game.kills,lost:game.lost,ore:game.ore,trace})
}
writeFileSync('qa/results.json',JSON.stringify(outcomes))
console.log('Campaign and systems passed',outcomes.map(q=>q.sec))
