// Independent QA only. Run the existing controller fixture with a controlled clock, using real local data.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
process.chdir(root)
let fixture=fs.readFileSync('qa/controller.cjs','utf8').split(" assert.equal(d.querySelector('#loading')")[0]
const source=JSON.parse(fs.readFileSync('web/album.js','utf8').split('\n')[0].split('=')[1])
for(const t of JSON.parse(fs.readFileSync(root+'/qa/tracks.json','utf8'))){
  source[t.level-1][t.kind]='data:audio/mpeg;base64,'+fs.readFileSync(t.path).toString('base64')
}
globalThis.__PI_ALBUM__=source
fixture=fixture.replace('loop,issue,pick,clickAt,update','loop,issue,pick,clickAt,update,nowTrack')
const probe=`
 let time=20000
 Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true})
 const title=()=>app.nowTrack()
 const tick=(ms=1)=>{time+=ms;app.loop(time)}
 const traces=[]
 for(let i=1;i<=5;i++){
  const pair=__PI_ALBUM__[i-1]
  assert(pair.rest&&pair.fight)
  if(i!==1){
    click('pause');click('campaign');click('mission-'+i)
  }
  click('start')
  const g=app.state,own=g.team()[0],enemy=g.team(1).find(o=>o.type==='hq')||g.team(1)[0]
  assert(own&&enemy)
  tick()
  assert.equal(title(),pair.restTitle)
  g.emit('shot',enemy)
  tick()
  assert.equal(title(),pair.restTitle,'enemy out of sight, mission '+i)
  g.emit('shot',own)
  tick()
  assert.equal(title(),pair.fightTitle)
  tick(11998)
  assert.equal(title(),pair.fightTitle)
  tick(2)
  assert.equal(title(),pair.restTitle)
  g.emit('missile',own)
  tick(300)
  assert.equal(title(),pair.fightTitle)
  tick(9000)
  g.emit('hit',own)
  tick(3400)
  assert.equal(title(),pair.fightTitle)
  tick(8601)
  assert.equal(title(),pair.restTitle)
  traces.push([i,pair.restTitle,pair.fightTitle])
 }
 console.log('PASS | 5 missions, hidden shot, visible shot, 11.999 s, 12.001 s, missile + hit refresh, return to exploration',traces)
})().catch(err=>{console.error(err);process.exitCode=1})`
const tmp=path.resolve('qa/.event-check.cjs')
const test=require('node:module').createRequire(tmp)
const run=new Function('require','__dirname',fixture+probe)
run(test,path.dirname(tmp))
