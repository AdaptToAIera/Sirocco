import{bank}from'./bank.js';
let ctx,master,musicBus,fxBus,enabled=true,music=.44,fx=.7,playing=false,combat=false,hidden=false,unlocked=false;
let musicGain,fxGain,musicSources={},musicWanted={},decodes={},last={};
const aliases={alarm:'ambush',warn:'ambush',capture:'ready',victory:'ready',spring:'ready',salvage:'ready'};
const guns=new Set(['shot','rifle','pulse']);
const now=()=>ctx.currentTime;
function gain(v){let g=ctx.createGain();g.gain.value=v;return g}
function unlock(){
 if(!ctx){
  let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  try{ctx=new AC()}catch{return}
  master=ctx.createDynamicsCompressor();master.threshold.value=-18;master.ratio.value=4;
  musicBus=gain(music);fxBus=gain(fx);musicBus.connect(master);fxBus.connect(master);master.connect(ctx.destination);
 }
 let resume=()=>{if(ctx.state!=='running')return;unlocked=true;scoreState(playing,combat);update()};
 if(ctx.state==='running')resume();
 else if(ctx.state==='suspended'||ctx.state==='interrupted'){
  try{let p=ctx.resume();if(p&&p.then)p.then(resume).catch(()=>{})}catch{}
 }
}
function decode(name){
 if(!bank[name])return Promise.resolve(null);
 if(!decodes[name]){
  let url=bank[name],p;
  if(url.startsWith('data:')){
   let s=atob(url.split(',')[1]),b=new Uint8Array(s.length);
   for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
   p=ctx.decodeAudioData(b.buffer);
  }else if(url.startsWith('assets/')){
   p=fetch(new URL(url,document.baseURI),{mode:'same-origin',redirect:'error'}).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b));
  }else return Promise.resolve(null);
  let failed=p.catch(()=>null);
  decodes[name]=failed;
  failed.then(b=>{if(!b&&decodes[name]===failed)delete decodes[name]});
 }
 return decodes[name];
}
function update(){
 if(!ctx)return;
 let t=now(),audible=enabled&&!hidden;
 musicBus.gain.setTargetAtTime(!audible?0:fx>0&&radioCurrent?music*.42:music,t,radioCurrent?.032:.2);
 fxBus.gain.setTargetAtTime(audible?fx:0,t,.03);
 for(let n of['score','siege']){
  let on=audible&&playing&&(n==='score'?!combat||!musicSources.siege:combat);
  if(musicSources[n])musicSources[n].gain.gain.setTargetAtTime(on?.7:0,t,.18);
 }
}
import{album}from'./album.js';
const originalBank={score:bank.score,siege:bank.siege};
let pairIndex=0,musicToken=0,pendingStarts={score:false,siege:false};
const trackURL=(title,url,fallback)=>url||fallback;
function musicURL(name){
 let a=album[pairIndex-1];
 if(!a)return originalBank[name];
 return name==='score'?trackURL(a.restTitle,a.rest,originalBank.score):trackURL(a.fightTitle,a.fight,originalBank.siege);
}
function clearMusic(){
 musicToken++;
 for(let n of['score','siege']){
  let m=musicSources[n];
  if(m){
   try{m.src.stop()}catch{}
   m.src.disconnect();m.gain.disconnect();
   delete musicSources[n];
  }
  delete decodes[n];
  pendingStarts[n]=false;
  musicWanted[n]=false;
 }
}
function startMusic(name){
 if(!ctx||!unlocked||!playing||musicSources[name]||pendingStarts[name])return;
 let token=musicToken,url=bank[name],a=album[pairIndex-1],loop=a&&(name==='score'?a.restLoop:a.fightLoop);
 if(!url){update();return}
 pendingStarts[name]=true;
 let p=decode(name);
 if(name==='score'&&!decodes.siege)decode('siege');p.then(b=>{
  if(token!==musicToken)return;
  pendingStarts[name]=false;
  if(!playing||musicSources[name])return;
  if(!b&&url!==originalBank[name]){bank[name]=originalBank[name];delete decodes[name];startMusic(name);return}
  if(!b)return;
  if(name==='siege'&&!combat)return;
  let src=ctx.createBufferSource(),g=gain(0);
  src.buffer=b;src.loop=true;if(url!==originalBank[name]&&Array.isArray(loop)&&loop.length===2&&loop.every(Number.isFinite)&&loop[0]>=0&&loop[1]>loop[0]&&loop[0]<b.duration){src.loopStart=loop[0];src.loopEnd=Math.min(loop[1],b.duration)}src.connect(g);g.connect(musicBus);
  musicSources[name]={src,gain:g};
  src.start(0,src.loopStart);
  update();
 });
}
export function choosePair(index){
 index=Math.max(0,Math.min(5,Number(index)|0));
 if(index===pairIndex)return;
 pairIndex=index;
 clearMusic();
 bank.score=musicURL('score');
 bank.siege=musicURL('siege');
 if(playing&&unlocked){
  startMusic('score');
  if(combat)startMusic('siege');
 }
 update();
}
export function nowTrack(){
 let a=album[pairIndex-1];
 if(!a)return'Irid';
 if(combat?bank.siege===originalBank.siege:bank.score===originalBank.score)return'Irid';
 return combat?a.fightTitle:a.restTitle;
}
export function audioEnabled(on){enabled=!!on;update()}
export function mix(musicLevel=.44,fxLevel=.7){music=Math.max(0,Math.min(1,musicLevel));fx=Math.max(0,Math.min(1,fxLevel));update()}
export function scoreState(p,c){
 playing=!!p;combat=!!c;
 if(!ctx||!unlocked)return;
 if(playing){musicWanted.score=true;if(combat)musicWanted.siege=true;startMusic('score');if(combat)startMusic('siege')}
 update();
}
export function sound(name,pan=0){
 name=aliases[name]||name;
 if(!enabled||hidden||!ctx||!unlocked||ctx.state!=='running'||!bank[name])return;
 let t=now(),limit=(name==='hit'||name==='rifle')?.11:.045;if(last[name]&&t-last[name]<limit)return;last[name]=t;
 decode(name).then(b=>{
  if(!b||!enabled||hidden||ctx.state!=='running')return;
  let src=ctx.createBufferSource(),g=gain(guns.has(name)?.16:name==='click'?.1:.35);
  src.buffer=b;src.playbackRate.value=guns.has(name)?.94+Math.random()*.12:1;
  let out=g;
  if(ctx.createStereoPanner){let p=ctx.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,pan));g.connect(p);out=p}
  src.connect(g);out.connect(fxBus);src.start();
 });
}
window.addEventListener('pointerdown',unlock,{passive:true});
window.addEventListener('keydown',unlock);
let unlockRetry=()=>{if(!unlocked||ctx?.state!=='running')unlock()};
window.addEventListener('touchend',unlockRetry,{passive:true});
window.addEventListener('pointerup',unlockRetry,{passive:true});
window.addEventListener('click',unlockRetry);
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;if(hidden){quietRadio();update();return}if(ctx)unlock();update()});
import{voices}from'./voices.js';
Object.assign(bank,voices);
const radioGroups={move:[0,1,2,3,4],stop:[9,10,11],ready:[22,23],attack:[5,6,7,8],mine:[12,13,14],escort:[15,16,17],deploy:[18,19],repair:[20,21],formation:[0,1,2,3,4],return:[24,25]};
const radioTypes={tank:['move','stop','ready','attack','escort'],scout:['move','stop','ready','attack','escort'],mortar:['move','stop','ready','attack','escort'],rifle:['move','stop','ready','attack','escort'],saboteur:['move','stop','ready','attack','escort'],lancer:['move','stop','ready','attack','escort'],miner:['move','stop','ready','mine','return'],service:['move','stop','ready','escort','repair'],rig:['move','stop','ready','deploy']};
let radioToken=0,radioBusy=false,radioLastAt=0,radioLast={},radioPending=null,radioCurrent=null;
let lastKind=null;
export function radio(kind,lang='en',demo=false,units=[]){
 if(lang==='off'||!enabled||hidden||!ctx||!radioGroups[kind])return;
 if(kind==='formation')kind='move';
 if(demo||(lastKind==='ready'&&kind!=='ready'))quietRadio();
 let now=Date.now();
 if(!demo&&(radioBusy||now-radioLastAt<750))return;
 if(!units.length)units=[{type:'tank',id:1}];
 let allowed=units.filter(u=>radioTypes[u.type]?.includes(kind)).sort((a,b)=>a.id-b.id);
 let unit=allowed[0];
 if(!unit){unit=[...units].sort((a,b)=>a.id-b.id)[0];kind='move';}
 if(!unit||!radioTypes[unit.type])unit={type:'tank',id:1};
 let type=unit.type,id=unit.id,key=lang+type+kind+id;
 let variants=radioGroups[kind].filter(i=>bank[lang+type+i]);
 if(!variants.length)return;
 let number=variants[id%variants.length];
 let last=radioLast[key];
 if(last!==undefined)number=variants[(variants.indexOf(last)+1)%variants.length];
 radioLast[key]=number;
 let keys=Object.keys(radioLast);
 if(keys.length>512)delete radioLast[keys[0]];
 lastKind=kind;
 radioLastAt=now;
 let index=type+number;
 let token=++radioToken,pending={token,lang,index,demo};
 radioPending=pending;
 let play=()=>{
  if(radioPending!==pending||token!==radioToken)return;
  radioPending=null;
  if(!enabled||hidden||!ctx)return;
  let name=lang+index;
  if(!bank[name])return;
  radioBusy=true;radioLastAt=Date.now();
  decode(name).then(buffer=>{
   if(radioPending===pending||token!==radioToken)return;
   if(!buffer||!enabled||hidden){radioBusy=false;radioCurrent=null;update();return;}
   let src=ctx.createBufferSource(),g=gain(.75);
   src.buffer=buffer;src.connect(g);g.connect(fxBus);
   radioCurrent=src;
   update();
   src.onended=()=>{
    if(radioCurrent===src){radioCurrent=null;update()}
    if(token===radioToken){radioBusy=false;if(radioPending===pending)radioPending=null}
   };
   src.start();
  }).catch(()=>{
   if(token===radioToken){radioBusy=false;radioCurrent=null;update();if(radioPending===pending)radioPending=null}
  });
 };
 let run=()=>{
  if(token!==radioToken||radioPending!==pending)return;
  if(ctx.state==='suspended')ctx.resume().then(play).catch(()=>{
   if(token===radioToken){radioBusy=false;radioCurrent=null;update();radioPending=null}
  });
  else play();
 };
 run();
}
export function quietRadio(){
 radioToken++;radioPending=null;radioBusy=false;radioLastAt=0;
 if(radioCurrent){
  let src=radioCurrent;
  radioCurrent=null;
  update();
  src.onended=null;
  try{src.stop()}catch{}
  try{src.disconnect()}catch{}
 }
}
