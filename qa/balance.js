import {play} from './play.js'
import {writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const table=[]
for(const diff of [0,1,2])for(const l of [1,2,3,4]){
  for(const variant of l===3&&diff===2?[0,1]:[0]){
    const g=play(l,diff,()=>{},variant)
    const result={l,diff,variant,over:g.over||'timeout',sec:Math.round(g.time),kills:g.kills,lost:g.lost,ore:g.ore,hq:Math.round(g.own('hq')[0]?.hp||0)}
    table.push(result)
    console.log(l,diff,variant,result.over,result.sec,result.hq)
  }
  assert.equal(table.at(-1).over,'victory')
}
writeFileSync('qa/balance.json',JSON.stringify(table))
