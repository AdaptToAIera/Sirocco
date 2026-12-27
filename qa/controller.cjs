// Unit harness for UI state; no browser, GPU or timers. Rendering is tested separately.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {JSDOM}=require('jsdom')
const esbuild=require('esbuild')
const three=path.resolve(__dirname,'../vendor/three/three.module.js')
process.chdir(path.join(__dirname,'..'))
const dom=new JSDOM(fs.readFileSync('web/shell.html','utf8'),{url:'https://test.invalid/'})
const w=dom.window,d=w.document
Object.assign(global,{window:w,document:d,innerWidth:1440,innerHeight:900,localStorage:w.localStorage,devicePixelRatio:1,requestAnimationFrame:()=>{}})
const stub=()=>new Proxy({addColorStop(){},createRadialGradient:stub,createLinearGradient:stub},{get(o,p){return o[p]||(()=>{})}})
w.HTMLCanvasElement.prototype.getContext=stub
w.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,'
class TestRenderer{
 constructor({canvas}){this.domElement=canvas;this.shadowMap={}}
 setPixelRatio(){} setSize(){} setClearColor(){}
 render(scene,cam){
  scene.updateMatrixWorld();cam.updateMatrixWorld()
  scene.traverse(m=>{
   if(!m.geometry)return
   if(m.material?.isMeshStandardMaterial){
     const s={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'}
     m.material.onBeforeCompile(s)
     if(m.geometry.type==='PlaneGeometry')assert(s.fragmentShader.includes('vec3 desert('))
   }
   for(const name in m.geometry.attributes){
    const a=m.geometry.attributes[name].array
    for(let i=0;i<a.length;i+=Math.max(1,Math.floor(a.length/240)))assert(Number.isFinite(a[i]))
   }
  })
 }
}
global.TestRenderer=TestRenderer
;(async()=>{
 const code=(await esbuild.build({entryPoints:['web/main.js'],format:'cjs',platform:'node',write:false,bundle:true,alias:{three},
 plugins:[{name:'unit-dependencies',setup(b){
 b.onLoad({filter:/web\/view\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8').replace('new T.WebGLRenderer','new TestRenderer')}))
b.onLoad({filter:/web\/main\.js$/},args=>({contents:fs.readFileSync(args.path,'utf8')+'\nglobalThis.testGame={get state(){return g},get view(){return view},get mode(){return mode},get selected(){return selected},get groups(){return groups},loop,issue,pick,clickAt,update};'}))
 }}]})).outputFiles[0].text
 localStorage.setItem('sirocco1.radioLang','sk')
 new Function(code)()
 const app=global.testGame, btn=name=>d.querySelector('[data-cmd="'+name+'"]')
 const click=name=>{assert(btn(name),'missing button '+name);btn(name).click()}
 const key=k=>{w.onkeydown({key:k,preventDefault(){}});w.onkeyup({key:k})}
 assert.equal(d.querySelector('#loading').hidden,true)
{
 click('campaign');click('generator');click('level-0');
 const seed=d.querySelector('#seedInput');seed.value='621336';seed.dispatchEvent(new w.Event('input',{bubbles:true}));
 click('size-2');click('generate');
 assert.equal(app.state.W,396);assert.equal(app.state.campaign.seed,621336);
 click('pause');
 assert(btn('radio').textContent.includes('EN'))
 click('radio');assert.equal(btn('radioTest').disabled,true)
 click('radio');assert.equal(btn('radioTest').disabled,false)
 for(let i=0;i<7;i++)click('musicPref');
 click('resume');
 let g=app.state;g.spawn('factory',0,30,85);
 const factory=g.own('factory').at(-1);app.pick([factory]);click('units');
 click('buy-scout');assert.equal(factory.queue.length,1);assert.equal(factory.queue[0].type,'scout');
 click('pause');click('save');click('pause');click('load');
 g=app.state;click('units');
 assert.equal(g.factoryId,factory.id);assert.equal(g.own('factory').find(f=>f.id===factory.id).queue.length,1);
 click('plant-auto');click('plant-'+factory.id);click('troops');click('buy-lancer');
 assert.equal(g.own('factory').find(f=>f.id===factory.id).queue.at(-1).type,'lancer');
 click('cancel-'+factory.id+'-1');assert.equal(g.own('factory').find(f=>f.id===factory.id).queue.length,1);
 const second=g.own('factory').find(f=>f.id!==factory.id);app.pick([second]);click('units');
 assert.equal(g.factoryId,second.id);second.hp=0;app.pick([]);app.update();
 assert.equal(g.factoryId,null);
 app.view.render(0,0,[],'',null);for(const u of g.team(1))assert.equal(app.view.objs.get(u.id).o.visible,false);
 click('pause');click('campaign');click('mission-1');
}
 assert.equal(app.state.started,false);click('start')
{
const rifle=app.state.own('rifle')[0],tank=app.state.own('tank')[0],SK=['+','ľ','š','č','ť','ž','ý','á','í'];
for(const modifier of ['ctrl','shift'])for(let n=1;n<=9;n++){
 app.pick([rifle]);w.onkeydown({code:'Digit'+n,key:SK[n-1],ctrlKey:modifier==='ctrl',shiftKey:modifier==='shift',preventDefault(){}});
 app.pick([tank]);w.onkeydown({code:'Digit'+n,key:SK[n-1],preventDefault(){}});
 assert.deepEqual(app.selected,[rifle.id]);
}
app.pick([rifle]);w.onkeydown({key:'ě',preventDefault(){}});assert.deepEqual(app.selected,[rifle.id]);
app.pick([tank]);click('groupset');click('group-1');app.pick([rifle]);click('group-1');assert.deepEqual(app.selected,[tank.id]);
click('troops');click('buy-rifle');click('cancel-3-0');assert.equal(app.state.credits,1900);
click('troops');click('buy-lancer');click('cancel-3-0');assert.equal(app.state.credits,1900);
app.pick([tank]);
}

{
const rifle=app.state.own('rifle')[0],tank=app.state.own('tank')[0];
app.pick([tank]);
assert.equal(app.groups[2].includes(rifle.id),true);
click('pause');click('save');
app.pick([tank]);w.onkeydown({code:'Digit2',key:'2',ctrlKey:true,preventDefault(){}});assert.deepEqual(app.selected,[tank.id]);
click('pause');click('load');
assert.equal(app.groups[2].includes(rifle.id),true);
app.pick([app.state.own('tank')[0]]);
}
{
const rifle=app.state.own('rifle')[0],tank=app.state.own('tank')[0];
app.pick([tank]);w.onkeydown({code:'Numpad2',key:'2',preventDefault(){}});assert.deepEqual(app.selected,[rifle.id]);
app.pick([tank]);w.onkeydown({key:'ě',preventDefault(){}});assert.deepEqual(app.selected,[rifle.id]);
for(const event of [
 {code:'Numpad2',key:'2',ctrlKey:true,metaKey:true,preventDefault(){}},
 {code:'Numpad2',key:'2',ctrlKey:true,altKey:true,preventDefault(){}},
 {code:'Numpad2',key:'2',ctrlKey:true,target:{tagName:'INPUT'},preventDefault(){}}
]){
 app.pick([tank]);w.onkeydown(event);assert.deepEqual(app.selected,[tank.id]);
}
}
 click('pause');click('save')
 click('units');click('buy-scout');assert.equal(app.state.credits,1720);click('cancel-3-0');assert.equal(app.state.credits,1900)
 click('build');click('buy-tower')
 let p=app.view.project({x:43,z:53})
 app.clickAt({clientX:p.x,clientY:p.y,button:0})
 assert.equal(app.state.credits,1580)
 click('pause');click('load');assert.equal(app.state.credits,1900)
 for(const lang of ['en','cs','sk']){
   click('lang');click('lang-'+lang)
   assert.equal(d.documentElement.lang,lang)
   click('help');assert(d.getElementById('dialog').textContent.length>340);click('resume')
 }
 key('x');key('f');assert.equal(app.mode,'attack')
 app.clickAt({clientX:p.x,clientY:p.y,button:0});assert(app.state.own('tank')[0].path.length)
 key('h');assert(!app.state.own('tank')[0].path.length)
 for(let i=0;i<5;i++)app.loop(i*70)
 for(let j=1;j<=5;j++){
   click('pause');click('campaign');click('mission-'+j);assert.equal(app.state.level,j)
   click('start');app.loop(600+j*70)
   const {view}=app
   const pt=view.project({x:32,z:61}),ground=view.ground(pt.x,pt.y)
   assert(Math.abs(ground.x-32)<.03&&Math.abs(ground.z-61)<.03)
   assert(!d.body.textContent.includes('undefined'))
 }
 key('x');key('c')
 assert(app.state.team().filter(v=>v.mobile&&v.type!=='miner'&&v.type!=='tanker').every(v=>v.order==='escort'))
 key('j');assert(app.state.hold)
 click('halt');assert(!app.state.hold)
 key('t');assert(!btn('track').classList.contains('active'))
 click('track');assert(btn('track').classList.contains('active'))
 for(const lang of ['en','cs','sk']){
    click('lang');click('lang-'+lang)
    for(const cmd of ['escort','halt','track'])assert(btn(cmd).title && btn(cmd).title!==cmd)
    click('help');assert(d.querySelector('#dialog').textContent.includes('C '));click('resume')
 }
 click('pause');click('save')
 const saved=localStorage.getItem('sirocco1.v2.slot')
 for(let n=0;n<1000&&app.state.gate===0;n++)app.state.step(.05)
 assert.equal(app.state.gate,1)
 assert.equal(localStorage.getItem('sirocco1.v2.slot'),saved)
 app.state.get(app.state.tanker).hp=0;app.state.step(.05)
 assert.equal(app.state.over,'defeat');click('checkpoint')
 assert.equal(app.state.gate,1);assert.equal(app.state.over,'')
 assert(app.state.get(app.state.tanker).hp>0)
 app.loop(1450)
 click('pause');click('load');assert.equal(app.state.gate,0)
 click('pause');assert(!btn('checkpoint'));click('resume')
 click('pause');click('campaign');click('mission-1');click('campaign');click('mission-5')
 assert.equal(app.state.started,false);click('route-1');assert(app.state.north)
 app.loop(1560)
 click('escort');assert.equal(app.state.started,true)
 assert(!btn('route-0'))
 for(let i=0;i<700&&!app.state.defending;i++)app.state.step(.05)
 app.update();assert(btn('intercept'));click('intercept')
 assert(app.state.team().some(v=>v.rejoin))
 const victim=app.state.get(app.state.team().find(v=>v.rejoin).tag)
 victim.hp=0;app.state.step(.05)
 assert(!app.state.team().some(v=>v.rejoin))
 app.state.get(app.state.tanker).hp=0;app.state.step(.05)
 click('again');assert.equal(app.state.north,true);assert(!app.state.started)
 click('start');app.state.gate=6;app.state.step(.05);app.loop(1650);app.loop(1770)
 assert.equal(app.state.over,'victory');assert(d.getElementById('modal').classList.contains('rainfall'))
 assert.equal(localStorage.getItem('sirocco1.won5'),'1')
 click('campaign');click('mission-1');assert(!d.getElementById('modal').classList.contains('rainfall'))
 assert(!d.body.textContent.includes('undefined'))
 console.log('PASS | Three geometries, map coordinates, 3 languages, purchase + cancel, build, save/load, combat commands, 5 levels, escort, halt, tracking, checkpoint after loss (WebGL draw calls mocked)')
})().catch(err=>{console.error(err);process.exitCode=1})
