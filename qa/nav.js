import {route} from '../web/route.js'
import {arrange,terrain} from '../web/maps.js'
import assert from 'node:assert/strict'
import {dist} from '../web/sim.js'
let formations=0,trips=0
for(const shape of ['line','box','wedge'])for(let n=1;n<=36;n++)for(const p of [{x:2,z:2},{x:120,z:100},{x:61.5,z:52.77},{x:214,z:154},{x:216,z:156}]){
 const units=Array.from({length:n},(_,i)=>({x:i*2,z:i*.4,r:.87+(.52*(i%3)/2),id:i}))
 const slots=arrange(units,p,shape)
 assert.equal(slots.length,n)
 for(const [i,s] of slots.entries()){
  assert(s.x>1.999&&s.x<214.001&&s.z>1.999&&s.z<154.001)
  for(const [j,t] of slots.entries())if(i!==j)assert(dist(s,t)>units[i].r+units[j].r)
 }
 formations++
}
function trip(a,b,obs,r){
 const path=route(a,b,obs,r)
 assert.deepEqual(path,route(a,b,obs,r))
 assert(path.length)
 for(const p of path){
  assert(Number.isFinite(p.x+p.z))
  for(const c of obs){
   const x=p.x-a.x,z=p.z-a.z
   const t=Math.max(0,Math.min(1,((c.x-a.x)*x+(c.z-a.z)*z)/(x*x+z*z||1)))
   assert(dist(c,{x:a.x+x*t,z:a.z+z*t})>=c.r+r-.0001)
  }
  a=p
 }
 const block=obs.find(v=>dist(v,b)<r+v.r)
 assert(dist(a,b)<(block?block.r+r+.25:.001))
 trips++
}
for(let l=1;l<5;l++)for(const r of [.88,1.15,1.4]){
 const {rocks,fields,relays}=terrain(l)
 for(const p of [...fields,...relays,{x:184.1,z:35.04},{x:92.1,z:25.04}])trip({x:30,z:65},p,rocks,r)
}
trip({x:5,z:30},{x:90,z:30},[{x:23,z:30,r:9},{x:41,z:30,r:9},{x:90,z:30,r:3}],1.25)
trip({x:5,z:30},{x:90,z:30},[{x:30,z:24,r:4.7},{x:30,z:36,r:4.7}],1.25)
console.log({formations,trips})
