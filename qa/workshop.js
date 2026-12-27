import assert from 'node:assert/strict'
import {Game,D,dist} from '../web/sim.js'
const step=(g,s)=>{for(let i=0;i<Math.ceil(s/.05);i++)g.step(.05)}
const g=new Game()
const first=g.own('factory')[0]
assert(first)
g.credits=50000
const second=g.build('factory',{x:30,z:84})
assert(second)
step(g,13)
assert.equal(g.produce('tank',second.id),true)
assert.equal(second.queue.length,1)
assert.equal(first.queue.length,0)
assert.equal(g.produce('tank',first.id),true)
assert.equal(first.queue.length,1)
assert.equal(second.queue.length,1)
assert.equal(g.produce('tank',second.id),true)
assert.equal(second.queue.length,2)
const before=g.list.filter(u=>u.type==='tank').length
step(g,D.tank.time+.2)
assert(g.list.filter(u=>u.type==='tank').length>before)
assert(g.list.some(u=>u.type==='tank'&&dist(u,first)<10))
assert(g.list.some(u=>u.type==='tank'&&dist(u,second)<10))
g.factoryId=second.id
const pinned=g.factoryId
const restored=Game.restore(g.snapshot())
assert.equal(restored.factoryId,pinned)
assert.equal(restored.produce('tank',second.id),true)
const credits=restored.credits
assert.equal(restored.produce('tank',-1),false)
assert.equal(restored.credits,credits)
for(let i=0;i<6;i++)assert.equal(restored.produce('tank',second.id),i<4)
assert.equal(restored.get(second.id).queue.length,6)
assert.equal(restored.produce('tank',second.id),false)
const refund=restored.credits
restored.cancel(restored.get(second.id),0)
assert.equal(restored.credits,refund+D.tank.cost)
restored.get(second.id).hp=0
assert.equal(restored.produce('tank',second.id),false)
const h=new Game()
h.credits=50000
const rig=h.produce('rig',null)
assert(rig)
step(h,D.rig.time+.2)
const mobile=h.list.find(u=>u.type==='rig'&&u.mobile)
assert(mobile)
assert.equal(h.deployBase(mobile),false)
const clear={x:70,z:70}
h.command([mobile],clear,'move')
step(h,20)
assert(dist(mobile,clear)<3)
const outpost=h.deployBase(mobile)
assert(outpost)
assert.equal(h.list.includes(mobile),false)
assert.equal(h.list.filter(u=>u.type==='outpost').length,1)
step(h,8.5)
const tower={x:outpost.x+20,z:outpost.z}
assert.equal(h.allowed('tower',tower),true)
assert(h.build('tower',tower))
step(h,7)
assert.equal(h.own('tower').length,1)
console.log('workshop ok')
