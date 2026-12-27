// Isolated browserless test. Real game app, private jsdom storage and mocked graphics per qa/controller.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
process.chdir(root)
let fixture=fs.readFileSync('qa/controller.cjs','utf8').split(" assert.equal(d.querySelector('#loading')")[0]
const probe=String.raw`
 assert(d.getElementById('loading').hidden)
 const input=()=>d.getElementById('seedInput')
 const dialog=()=>d.getElementById('dialog')
 const active=k=>assert.equal(dialog().querySelector('[data-cmd="'+k+'"]').getAttribute('aria-pressed'),'true',k)
 const choose=k=>{const el=dialog().querySelector('[data-cmd="'+k+'"]');assert(el,k);el.click()}
 const setCode=n=>{input().value=String(n);input().dispatchEvent(new w.Event('input',{bubbles:true}))}
 let cases=0
 for(const lang of ['sk','cs','en']){
  click('lang');click('lang-'+lang)
  for(const n of [0,1,2,3,4,5]){
   click('generator')
   let b=(n===2?1:2),size=n%3,ground=(n+1)%3,diff=(n+2)%3
   const cfg=['level-'+n,'size-'+size,'layout-'+ground,'depth-'+diff,...(n?['goal-'+b]:[]),...(n===5?['way-1']:[])]
   setCode(621336+n)
   for(const k of cfg)choose(k)
   for(const k of cfg)active(k)
   assert.equal(input().value,String(621336+n))
   assert(!dialog().textContent.match(/undefined|op[0-5]|terrain[0-2]|needBase|needSites/))
   const stats=d.querySelector('#scanInfo').textContent
   choose('generate')
   let g=app.state
   assert.equal(g.level,n||1);assert.equal(g.diff,diff)
   assert.equal(g.campaign.terrain||0,ground)
   assert.equal(g.campaign.bonus||0,n?b:0)
   assert.equal(g.campaign.seed,621336+n)
   assert(stats.includes(g.W+' × '+g.H)&&stats.endsWith(' '+g.fields.length))
   if(n===5)assert.equal(g.north,true)
   if(n===2&&lang==='sk'){
    const hud=d.querySelector('#mission').textContent
    assert(hud.includes('tri stanice')&&!hud.includes('dve stanice'))
   }
   const map=JSON.stringify(g.rocks)
   click('pause');choose('save');click('pause');choose('again')
   assert.equal(JSON.stringify(app.state.rocks),map)
   click('generator');setCode(3);choose('layout-2');choose('generate')
   click('pause');choose('load')
   assert.equal(JSON.stringify(app.state.rocks),map)
   click('generator')
   assert.equal(input().value,String(621336+n));for(const k of cfg)active(k)
   choose('resume')
   g=app.state;g.over='victory';g.emit('victory',g.own('hq')[0]);
   assert.equal(!!dialog().querySelector('[data-cmd=next]'),!n)
   if(!n){
     for(let i=2;i<=5;i++){
      choose('next');g=app.state;assert.equal(g.level,i);assert.equal(g.campaign.seed,621336);assert.equal(g.campaign.terrain,ground)
      g.over='victory';g.emit('victory',g.own('hq')[0])
     }
   }
   choose('again')
   cases++
  }
 }
 console.log('PASS | '+cases+' settings profiles · 3 languages · 3 generated campaigns through 5 · change seed · retry · restore · preview counts · de-duplicate level 2')
})().catch(err=>{console.error(err);process.exitCode=1})`
const tmp=path.resolve('qa/.check-plan.cjs')
const test=require('node:module').createRequire(tmp)
new Function('require','__dirname',fixture+probe)(test,path.dirname(tmp))
