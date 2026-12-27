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
const probe=fs.readFileSync(root+"/qa/selection.inc","utf8")
const tmp=path.resolve('qa/.event-check.cjs')
const test=require('node:module').createRequire(tmp)
const run=new Function('require','__dirname',fixture+probe)
run(test,path.dirname(tmp))
