import {Game,dist,D} from '../web/sim.js'
import {escortSlots,routeV,northV} from '../web/convoy.js'
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const tick=(g,n)=>{for(let i=0;i<n&&!g.over;i++)g.step(.05)}
const test=new Game(5)
assert.equal(test.time,0)
const car=test.get(test.tanker)
assert(!test.produce('tanker'))
assert(!test.allowed('tower',{x:43,z:84}))
assert.equal(test.posts.length,12)
assert(!test.repair(car))
assert(!test.escort([car]))
assert(!test.escort(test.own('miner')))
test.command([car],{x:100,z:1})
test.stop([car])
tick(test,60)
assert.equal(car.x,31);assert.equal(car.z,75)
test.escort(test.team())
test.hold=true;tick(test,80)
assert.equal(car.x,31);assert.equal(car.z,75)
test.hold=false;tick(test,64);assert(car.x>33)
const a=Game.restore(test.snapshot());tick(test,180);tick(a,180)
assert.deepEqual(a.snapshot(),test.snapshot())
const lone=new Game(5)
lone.started=true
for(const u of lone.team())if(u.mobile&&D[u.type].range)u.hp=0
tick(lone,100);assert.equal(lone.get(lone.tanker).x,31)
assert.equal(lone.guarded,false)
for(const type of ['tanker','hq']){
 const g=new Game(5)
 g.started=true;g.own(type)[0].hp=0;tick(g,1)
 assert.equal(g.over,'defeat')
}
for(let n=0;n<=36;n++)for(const p of [{x:3,z:-2},{x:0,z:0},{x:9,z:11}]){
 const units=Array.from({length:n},(_,i)=>({id:i,type:['service','tank','scout','mortar'][i%4],x:0,z:0}))
 const q=escortSlots(units,{x:0,z:0},p)
 assert.deepEqual(q.map(v=>v.id),units.map(v=>v.id))
 q.forEach((v,i)=>{
   assert(Math.hypot(v.x,v.z)>=4)
   for(let j=0;j<i;j++)assert(dist(v,q[j])>=3.25-1e-8)
 })
}
function mission(diff,mode,north=false){
 const useEMP=['focusEMP','pulse','counter'].includes(mode)
 const focus=mode==='focusEMP'||mode==='focus'
 let g=new Game(5,diff,north),used=0,strikes=0
 const events=[],frames=[]
 g.emit=k=>{if(['gate','ambush','checkpoint','victory','defeat','pulse'].includes(k))
   events.push({t:+g.time.toFixed(2),k,hp:Math.ceil(g.get(g.tanker)?.hp||0),gate:g.gate})}
 g.escort(g.team())
 function frame(){
  const q=g.get(g.tanker)
  frames.push([Math.round(g.time),q?Math.ceil(q.hp):0,g.gate,g.list.filter(u=>u.mobile).map(u=>[Math.round(u.x*10),Math.round(u.z*10),u.id===g.tanker?3:u.team===1?u.role==='hunter'?2:1:0])])
 }
 for(let i=0;i<8800&&!g.over;i++){
   if(i%20===0){
    frame()
    const targets=g.team(1).filter(u=>u.squad===g.gate)
    if(targets.length){
      const t=targets.find(u=>u.type==='mortar')||targets.find(u=>u.order==='focus')||targets[0]
      if(useEMP&&g.pulse(t))used++
      if(mode==='counter'&&!g.team().some(u=>u.rejoin)){
        const before=g.credits, strike=g.intercept()
        assert(strike.length<=3);assert.equal(before,g.credits)
        if(strike.length)strikes++
      }
      if(focus){
        const responding=g.team().filter(v=>v.mobile&&D[v.type].range)
        if(!responding.every(u=>u.tag===t.id))g.command(responding,t,'focus',t)
      }
    }else if(focus&&g.team().some(v=>v.mobile&&D[v.type].range&&v.order!=='escort'))g.escort(g.team())
   }
   tick(g,1)
   const q=g.get(g.tanker)
   for(const u of g.list)assert(Number.isFinite(u.x+u.z+u.hp))
   if(q)for(const o of g.barriers())assert(dist(q,o)>q.r+o.r-.05)
 }
 frame()
 if(g.over==='victory'){
   assert.equal(g.gate,6)
   for(const k of ['ambush','gate','checkpoint'])assert.equal(events.filter(x=>x.k===k).length,5)
 }
 return {diff,mode,north,useEMP,used,strikes,result:g.over||'timeout',sec:Math.round(g.time),hp:Math.ceil(g.get(g.tanker)?.hp||0),kills:g.kills,loss:g.lost,events,...(diff===2&&mode==='focusEMP'?{frames}:{})}
}
const trials=[false,true].flatMap(north=>[0,1,2].flatMap(d=>['auto','pulse','focus','focusEMP','counter'].map(mode=>mission(d,mode,north))))
for(const r of trials)console.log(r.north?'N':'S',r.diff,r.mode,r.result,r.sec,r.hp,r.used)
for(const north of [false,true])for(const d of [0,1,2])assert(trials.find(t=>t.north===north&&t.diff===d&&t.result==='victory'))
writeFileSync('qa/convoy.json',JSON.stringify({routeV,northV,trials,max:car.max}))
console.log('PASS | 3 difficulty levels, hold, no escort, 2 loss conditions, snapshot, 111 formation cases')
