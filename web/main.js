import {photo} from './photos.js'
import {choosePair,nowTrack} from './audio.js'
import {Game,dist,limit,D,home,foe,nearest} from './sim.js'
import {View} from './view.js'
import {sound,audioEnabled,scoreState,mix,radio,quietRadio} from './audio.js'
import {translate,langs} from './text.js'
import {visible,known} from './fog.js'
import {fogMap} from './fog-layer.js'
import {drawPreview} from './preview.js'
import {planner} from './planner.js'
const $=id=>document.getElementById(id)
const raw=(k,f=null)=>{try{return localStorage.getItem('sirocco1.'+(k==='slot'||k==='checkpoint'?'v2.':'')+k)??f}catch{return f}}
const store=(k,v)=>{try{localStorage.setItem('sirocco1.'+(k==='slot'||k==='checkpoint'?'v2.':'')+k,v);return true}catch{return false}}
const paths={
 credit:'M3 6l9-4 9 4-9 4z M3 11l9 4 9-4 M3 16l9 4 9-4',
 energy:'M14 2L5 14h6l-1 8 9-13h-6z',
 armycount:'M12 2l9 6v8l-9 6-9-6V8z M3 8l9 6 9-6 M12 14v8 M8 5l9 6',
 pause:'M7 5h3v14H7z M15 5h3v14h-3z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2l-2 2v1 M12 17v.3',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M16 15l6-6',
 up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',close:'M5 5l14 14 M5 19L19 5',
 home:'M2 12h5m10 0h5M12 2v5m0 10v5 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 11v2',
 lang:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2c5 4 5 16 0 20-5-4-5-16 0-20',
 move:'M4 20L19 5 M7 5h12v12 M3 14v7h7',
 attack:'M12 2v5M12 17v5M2 12h5M17 12h5 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M11 12h2',
 army:'M4 11l8-6 8 6 M4 17l8-6 8 6 M10 19h4',
 stop:'M5 5h14v14H5z M9 9h6v6H9z',
 repair:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',deploy:'M4 20h16v-3H4z M6 17V9l6-5 6 5v8 M9 17v-5h6v5',
 build:'M2 21V10l7-4v6l7-4V3h4l2 18z M7 16h1m4 0h1m4 0h1',
 units:'M5 13l2-6h9l2 6M5 13h14a4 4 0 1 1 0 8H5a4 4 0 1 1 0-8 M15 7l7-4M7 17h1m4 0h1m4 0h1',
 start:'M6 3l14 9-14 9z',pulse:'M2 12h4l3-7 5 14 3-7h5 M5 5a10 10 0 0 1 14 0 M5 19a10 10 0 0 0 14 0',
 formation:'M10 3h4v4h-4z M3 15h4v4H3z M17 15h4v4h-4z M5 12l7-2 7 2',
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 6v6l4 2',tuner:'M12 9v3 M8 21h8 M9 21l3-9 3 9 M7 7a7 7 0 0 1 10 0 M4 4a11 11 0 0 1 16 0 M12 12v2'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="ico"><path d="'+paths[k]+'"/></svg>'
let lang=raw('lang','sk');if(!langs.includes(lang))lang='sk'
const t=k=>translate(lang,k)
const pad=n=>String(Math.floor(n)).padStart(2,'0'),clock=n=>pad(n/60)+':'+pad(n%60)
const num=n=>Math.floor(n).toLocaleString(lang==='en'?'en-US':'sk-SK')
const button=(act,body,title='',cls='',disabled=false)=>'<button data-cmd="'+act+'" class="'+cls+'" '+(disabled?'disabled ':'')+'title="'+title+'" aria-label="'+title+'">'+body+'</button>'
const bar=(n,color='')=>'<div class="bar"><i style="width:'+limit(n*100,0,100)+'%;background-color:'+color+'"></i></div>'
const pic=key=>'<img alt="" draggable="false" src="'+view.thumbs[key]+'">'
const cache={}
function set(id,html){
 if(cache[id]!==html){$(id).innerHTML=html;cache[id]=html}
}
let rainfall=0,tracking=false,view,g,selected=[],tab='build',mode='',menu='',collapsed=false,difficulty=1,muted=raw('mute')==='1',radioLang=raw('radioLang','en')==='off'?'off':'en'
let point=null,speed=1,lastText=0,groups={},key={},touches=new Map(),drag=null,gesture=false,pointer={x:0,y:0},elapsed=0
let seed=Math.floor(Math.random()*999999)+1,genSize=1,genLevel=6,genDiff=1,genNorth=false,genTerrain=0,genBonus=0
const genSizes=[[216,156],[288,208],[396,286]]
function validLevel(k,fallback){let v=+raw(k,fallback);return Number.isFinite(v)&&v>=0&&v<=1?v:fallback}
let audioMusicLevel=validLevel('musicLevel',.5),audioFxLevel=validLevel('fxLevel',.75),audioLastPlaying=null,audioLastCombat=null,audioCombatUntil=0,audioAutoIndex=0,musicPref=+raw('musicPref',-1);if(!Number.isInteger(musicPref)||musicPref<-1||musicPref>5)musicPref=-1;mix(audioMusicLevel,audioFxLevel)
let gameSignal=(name,p)=>{if(visible(g,p)&&['shot','rifle','hit','missile'].includes(name))audioCombatUntil=performance.now()+12000;
 if(name==='checkpoint'){
   const ok=store('checkpoint',JSON.stringify({state:g.snapshot(),groups,run:g.run}))
   if(!ok)notify(t('failed'))
   return
 }
 if(name==='ambush')notify(t('ambush'))
 if(name==='gate')notify(t('gate'+g.gate))
 if(name==="salvage"||name==="spring")notify(t(name));
 if(!['shot','missile','hit','explosion','rifle'].includes(name)||visible(g,p))view.effect(name,p)
 const pos=.7*(p.x-view.focus.x)/36
 if(['ready','capture','storm','clear','alarm','warn'].includes(name))notify(name==='ready'&&p.type==='service'?t('serviceTip'):t(name)+(name==='ready'?' · '+t(p.type):''))
 if(!['shot','missile','hit','explosion','rifle'].includes(name)||visible(g,p)){
  if(!['shot','hit','missile','rifle'].includes(name)||dist(p,view.focus)<42)sound(name,pos)
 }
 if(g.over){
   if(g.over==='victory'&&g.tanker){rainfall=0;sound('rain')}
   if(g.over==='victory'&&!g.campaign)store('won'+g.level,1);update();show('result')}
}
function notify(text){$('toast').textContent=text;lastText=performance.now()+3600}
function fail(k){notify(t(k));sound('reject');return false}
function reset(level,save=null,north=false,config=null){
 quietRadio()
 audioAutoIndex=0
 g=save?Game.restore(save.state):new Game(level,difficulty,north,config)
 $('modal').classList.remove('rainfall')
 tracking=g.level===5
 scoreState(false,false)
 choosePair(musicPref===-1?(g.war?Math.floor(g.time/240)%5+1:g.level):musicPref)
 if(g.level===5&&!save)g.run=String(Date.now())
 g.emit=gameSignal;difficulty=g.diff;mode='';menu='';collapsed=false;speed=1;tab='build';groups=save?.groups||{}
groupSet = false;
audioCombatUntil=0;audioLastPlaying=null;audioLastCombat=null
 selected=(g.tanker?army():g.own('tank')).map(u=>u.id);key={};point=null;elapsed=0
 view.reset(g);$('modal').hidden=true;$('toast').textContent='';lastText=0;update()
}
function army(){return g.team().filter(v=>v.mobile&&!['miner','tanker','rig'].includes(v.type))}
function checkpoint(){
 try{
   if(!g.run)return null
   const c=JSON.parse(raw('checkpoint'))
   return c?.run===g.run&&c.state?.level===5&&c.state.gate<=g.gate?c:null
 }catch{return null}
}
function squad(){return selected.map(id=>g.get(id)).filter(Boolean)}
function pick(list,shift=false){
 const ids=list.map(u=>u.id)
 selected=shift?[...new Set(selected.concat(ids))]:ids
 if(list.length===1&&list[0].type==='factory'&&!list[0].build&&!list[0].team){g.factoryId=list[0].id;tab='units'}
 if(list.length===1&&list[0].type==='hq')tab='build'
 if(list.length===1&&['barracks','academy'].includes(list[0].type))tab='troops'
 if(list.length===1&&list[0].type==='bunker')tab='build'
 mode='';sound('click');update()
}
let groupSet=false
const groupIds=()=>[...new Set(selected.filter(id=>g.get(id)))]
const groupClean=n=>{const ids=(groups[n]||[]).filter(id=>g.get(id));groups[n]=ids;return ids}
const groupStore=n=>{const ids=groupIds();if(!ids.length){notify(t('groupPick'));sound('reject');return}groups[n]=ids;groupSet=false;notify(t('groupSaved')+' '+n);sound('click');update()}
const groupRecall=n=>{const ids=groupClean(n);if(!ids.length){notify(t('groupPick'));sound('reject');return}pick(ids.map(id=>g.get(id)))}
const groupClick=n=>{if(groupSet)groupStore(n);else if(groups[n]&&groups[n].length)groupRecall(n);else groupStore(n)}
const groupButton=n=>{const ids=groupClean(n),count=ids.length,current=count>0&&selected.length===count&&ids.every(id=>selected.includes(id));return button('group-'+n,'<span>'+n+'</span>'+(count?'<small>'+count+'</small>':''),t('group')+' '+n+(count?' · '+count:''),'group-slot'+(count?' saved':'')+(groupSet?' assigning':'')+(current?' active':''))}
function mission(){
 const line=(k,yes=false)=>'<div class="row"><i class="dot '+(yes?'done':'')+'"></i>'+t(k)+'</div>'
 const relays=g.team(2),hq=g.team(1).find(u=>u.type==='hq')
 let a=''
 if(g.war){const enemies=g.team(1),buildings=enemies.filter(u=>!u.mobile).length;a=line('warHQ',!hq)+line('warFactories',!hq&&!enemies.some(u=>['factory','barracks','academy'].includes(u.type)))+line('warAll',!enemies.length)+'<div class="sm gold" style="margin-left:19px">'+t('warRemain')+' '+buildings+' / '+(enemies.length-buildings)+'</div><div class="sm gold" style="margin-left:19px">'+t('warOre')+' '+num(g.ore)+' / '+num(g.quota)+'</div>'+bar(Math.min(1,g.ore/g.quota))}else if(g.level===1){
  a=line('az',g.ore>=4800)+'<div class="sm gold" style="margin-left:19px">'+num(g.ore)+' / '+num(4800)+'</div>'+bar(g.ore/4800)+line('guard',g.own('tower').length>=2)+'<div class="sm gold" style="margin-left:19px">'+Math.min(2,g.own('tower').length)+' / 2</div>'+bar(Math.min(1,g.own('tower').length/2))
 }else if(g.level===2){
  a=line('beacon',relays.length===3&&relays.every(u=>u.progress>=1))+relays.map((u,i)=>'<div class="split"><span class="sm">'+'ABC'[i]+'</span><div style="width:100%">'+bar(u.progress)+'</div><b class="sm">'+Math.floor(100*u.progress)+'%</b></div>').join('')
if(!(g.campaign?.single&&g.campaign.bonus===1))a+=line('link',g.sites.filter(s=>s.claimed===true).length>=2)
 }else if(g.level===3)a=line('survive',g.time>=360)+'<b class="gold">'+clock(Math.max(0,360-g.time))+'</b>'+bar(g.time/360)
 else if(g.level===5){
  const u=g.get(g.tanker),hp=u?u.hp/u.max:0
  const targets=g.team(1).filter(v=>v.squad===g.gate).length
  const finished=g.gate>=g.gates.length
  const status=!u?'tankerLost':g.defending&&targets?'ambush':!g.guarded?'stalled':g.defending?'cover':g.hold?'waiting':'escorting'
  const detail=status==='ambush'?' ×'+targets:status==='cover'?' · '+Math.ceil(g.secure)+' s':''
  a='<div class="split sm"><b>'+t('tanker')+' '+Math.ceil(hp*100)+'%</b><b class="gold">'+t('gates')+' '+g.gate+' / '+g.gates.length+'</b></div>'+bar(hp,hp<.35?'#ff785f':'#65e6da')+
   (!g.started?'<div class="sm">'+t('dispatch5')+'</div>':finished?line('gates',true):'<div class="convoyState '+(targets||!g.guarded?'gold':'teal')+'">'+t(status)+detail+'</div>')+
   (!g.started?'<div class="carControls">'+['south','north'].map((k,i)=>button('route-'+i,t(k),t(k),+g.north===i?'active':'')).join('')+'</div>':'')+
   '<div class="carControls">'+button('escort','C · '+t('escort'),t('escortHelp'),'guard')+
   button('halt','J · '+t(g.hold?'release':'holdCar'),t(g.hold?'release':'holdCar'),g.hold?'active':'')+button('track',icon('home')+' T',t('track'),tracking?'active':'')+'</div>'+
   (targets?button('intercept','Z · '+t('intercept'),t('interceptTip'),'quickStrike'):'')
 }else {
  const remaining=g.team(1).filter(u=>u.jammer).length
  a=line('jammers',remaining===0)+'<div class="sm gold" style="margin-left:19px">'+(2-remaining)+' / 2</div>'+bar((2-remaining)/2)+line('destroy',!hq)+bar(hq?1-hq.hp/hq.max:1)
 }
if(g.campaign?.single&&g.campaign.bonus===1)a+=line('needSites',g.bonusMet())
if(g.campaign?.single&&g.campaign.bonus===2)a+=line('needBase',g.bonusMet())
a+=`<small>${t("outposts")}: ${(g.sites||[]).filter(s=>s.claimed).length} / 4</small>`;
 return '<div class="split"><span class="kicker">'+(g.war?t('war'):t('mission')+' '+pad(g.level))+(g.campaign?' <span style="opacity:.58"> · '+genSizes[g.campaign.size][0]+' × '+genSizes[g.campaign.size][1]+' · #'+g.campaign.seed+'</span>':' <span style="opacity:.58"> / 05</span>')+'</span>'+
 button('collapse',icon(collapsed?'down':'up'),t('brief'),'collapse')+'</div><h2>'+(g.war?t('warTitle'):t('story'+g.level))+'</h2>'+
 (collapsed?'':a+(!g.started||g.time<12&&g.level!==1?'<p>'+t(g.war?'warHint':'hint'+g.level)+'</p>':''))+
  (!g.started?button('start',icon('start')+t('start'),t('start'),'cta')+'<div class="planLinks">'+button('campaign',t('campaign'),t('campaign'),'campaignLink')+button('generator',t('planLink'),t('planLink'))+'</div>':'' )
}
function map(){
 const c=$('map').getContext('2d'),mw=$('map').width,mh=$('map').height,sx=mw/g.W,sy=mh/g.H
 c.setTransform(sx,0,0,sy,0,0)
 c.fillStyle='#594337';c.fillRect(0,0,g.W,g.H)
 const glow=c.createLinearGradient(0,0,g.W,g.H);glow.addColorStop(0,'#855537');glow.addColorStop(.58,'#af7645');glow.addColorStop(1,'#765033')
 c.fillStyle=glow;c.fillRect(0,0,g.W,g.H)
 for(let i=0;i<90;i++){
  c.beginPath();c.moveTo(i*g.W/54-g.W/2,0);c.bezierCurveTo(i*g.W/54-g.W*.384,68*g.H/156,i*g.W/54-g.W*.25,61*g.H/156+Math.cos(i)*12*g.H/156,i*g.W/54-g.W*.093,g.H)
  c.strokeStyle='#ffce9120';c.lineWidth=1.6/sx;c.stroke()
 }
 for(let i=0;i<g.W;i+=20*g.W/216){c.fillStyle='#30201850';c.fillRect(i,0,.4*g.W/216,g.H)}
 for(let i=0;i<g.H;i+=20*g.H/156)c.fillRect(0,i,g.W,.4*g.H/156)
 for(const r of g.rocks){
  c.fillStyle='#563d30';c.beginPath();for(let i=0;i<7;i++)c.lineTo(r.x+Math.cos(i)*r.r*1.16,r.z+Math.sin(i)*r.r)
  c.fill();c.fillStyle='#7d5338';c.beginPath();c.arc(r.x-1,r.z-1,r.r*.64,0,Math.PI*2);c.fill()
 }
 for(const v of g.fields)if(v.ore>0&&known(g,v)){c.fillStyle='#63dad1';c.beginPath();c.arc(v.x,v.z,2.4,0,Math.PI*2);c.fill()}
 fogMap(g,c)
 for(const s of(g.sites||[])){
  c.save();c.translate(s.x,s.z);c.rotate(Math.PI/4);c.beginPath();c.rect(-2.45,-2.45,4.9,4.9);c.lineWidth=.7
  c.strokeStyle=s.claimed?'#20d5c7':s.kind==='salvage'?'#ffd166':'#70c7ff';c.stroke()
  c.fillStyle=s.claimed?'#20d5c7':s.kind==='salvage'?'#ffd166':'#70c7ff';c.beginPath();c.arc(0,0,.85,0,Math.PI*2);c.fill();c.restore()
 }
 if(g.tanker){
  const car=g.get(g.tanker)
  c.strokeStyle='#ffe391';c.lineWidth=.85;c.beginPath();c.setLineDash([2,1.3])
  if(car)c.moveTo(car.x,car.z)
  for(const p of g.gates.slice(g.gate))c.lineTo(p.x,p.z)
  c.stroke();c.setLineDash([])
  g.gates.forEach((v,i)=>{c.strokeStyle=i<g.gate?'#86f9ce':'#ffce66';c.beginPath();c.arc(v.x,v.z,3.8,0,Math.PI*2);c.stroke()})
 }
 for(const u of g.list){
  if(u.team===1&&!visible(g,u)){
   if(g.level===4&&(u.jammer||u.type==='hq')){
    c.save();c.translate(u.x,u.z);c.rotate(Math.PI/4);c.strokeStyle='#ffd166';c.lineWidth=.7;c.beginPath();c.rect(-2.45,-2.45,4.9,4.9);c.stroke();c.restore()
   }
   continue
  }
  const r=u.type==='hq'||u.team===2||u.type==='tanker'?3.4:u.mobile?1.58:u.type==='rifle'?1.35:2.07
  c.fillStyle='#131b1c';c.fillRect(u.x-r-.48,u.z-r-.48,2*r+.96,2*r+.96)
  c.fillStyle=u.type==='tanker'?'#ffce60':u.team===2?(u.progress>=1?'#70fff5':'#ffce60'):u.team?'#ff533f':selected.includes(u.id)?'#fff':'#3cffeb'
  c.fillRect(u.x-r,u.z-r,r*2,r*2)
  if(u.jammer||u.type==='hq'&&u.team===1||u.team===2){
   if(u.team===2){
    const i=g.team(2).indexOf(u)
    c.strokeStyle='#ffd166';c.lineWidth=1;c.beginPath();c.arc(u.x,u.z,r+1.5,0,Math.PI*2);c.stroke()
    c.fillStyle='#171b18';c.font='bold 5px monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('ABC'[i],u.x,u.z+.2)
   }
   if(u.jammer){
    c.strokeStyle='#ff5b45';c.lineWidth=1;c.beginPath();c.arc(u.x,u.z,r+1.5,0,Math.PI*2);c.stroke()
    c.beginPath();c.moveTo(u.x-r-1,u.z-r-1);c.lineTo(u.x+r+1,u.z+r+1);c.moveTo(u.x+r+1,u.z-r-1);c.lineTo(u.x-r-1,u.z+r+1);c.stroke()
   }
   if(u.type==='hq'&&u.team===1){c.strokeStyle='#ff533f';c.lineWidth=1.2;c.beginPath();c.arc(u.x,u.z,r+1.5,0,Math.PI*2);c.stroke()}
  }
 }
 c.beginPath()
 for(const [x,y] of [[0,0],[innerWidth,0],[innerWidth,innerHeight],[0,innerHeight]]){
  const p=view.ground(x,y);c.lineTo(p.x,p.z)
 }
 c.closePath();c.fillStyle='#fff9dc19';c.fill();c.lineWidth=1.2;c.strokeStyle='#fff8e6';c.stroke()
}
function techTip(u){const tier=u.tier||1;if(tier>=3)return t('improve')+' · '+tier+'/3';let s=t('improve')+' · '+tier+'/3'+' · +40% '+t('armor');if(['power','hq','outpost'].includes(u.type))s+=' · +50% '+t('powerBonus');if(['factory','barracks','academy'].includes(u.type))s+=' · +20% '+t('warSpeed');if(['tower','bunker'].includes(u.type))s+=' · +30% '+t('warAtk');if(u.type==='refinery')s+=' · +20% '+t('warIncome');return s+' · '+g.upgradeCost(u);}
function update(){if(!g.own('factory').some(f=>f.id===g.factoryId))g.factoryId=null;
 const list=squad(),u=list[0],on=mode
 selected=list.map(v=>v.id)
set('groups',button('groupset',groupSet?'✓':'＋',t('groupSet'),'group-set'+(groupSet?' active':''))+Array.from({length:9},(_,i)=>groupButton(String(i+1))).join(''))
 document.documentElement.lang=lang
 const stat=(k,v,cls='')=>'<div class="stat '+cls+'" title="'+t(k)+'">'+icon(k)+v+'</div>'
 set('res',stat('credit',num(g.credits))+stat('energy',g.used+'<small>/ '+g.energy+'</small>',g.low?'red':'')+stat('armycount',g.units+'<small>/ '+(g.war?60:36)+'</small>','count')+
 '<div id="timer" class="stat sm">'+clock(g.time)+'</div>')
 set('options',button('tune',icon('tuner')+(musicPref===-1?' AUTO':musicPref===0?' Irid':' '+musicPref),t('music')+' · '+(musicPref===-1?'AUTO':musicPref===0?'Irid':musicPref)+' · '+nowTrack()+' · '+t('nextPair'),'tuner')+button('speed',speed+'×',t('speed'))+button('lang',icon('lang')+(lang==='cs'?'CZ':lang.toUpperCase()),t('lang'))+
 button('audio',icon(muted?'mute':'sound'),t('sound'),'audio')+button('help',icon('help'),t('help'))+button('pause',icon('pause'),t('pause')+' (P)'))
 set('mission',mission())
 set('maptitle',t('map')+button('home',icon('home'),t('home')))
 set('pulse',button('pulse',icon('pulse')+'<small>'+(g.cooldown?Math.ceil(g.cooldown)+'s':'EMP')+'</small>',t('pulse')+' · '+t('tip5'),mode==='pulse'?'active':'',!!g.cooldown||g.low))
 const factories=g.own('factory'),pinned=factories.find(f=>f.id===g.factoryId),selectedProducer=g.war&&list.length===1&&['academy','barracks'].includes(list[0].type)&&list[0].team===0?list[0]:null,plants=factories.length>1&&(tab==='units'||(tab==='troops'&&!selectedProducer))?'<div class="plants">'+button('plant-auto',t('autoPlant'),t('autoPlant'),g.factoryId===null?'active':'')+factories.map((f,i)=>button('plant-'+f.id,t('factory')+' '+(i+1)+' · '+f.queue.length+'/6',t('factory')+' '+(i+1),f.id===g.factoryId?'active':'')).join('')+'</div>':''
 const offers=tab==='build'?(g.war?['power','refinery','factory','barracks','tower','bunker','wall','academy']:['tower','power','factory','refinery']):tab==='troops'?(g.war?['rifle','lancer','saboteur','rig'].filter(k=>!selectedProducer||g.hall(k)===selectedProducer.type):['rifle','lancer','rig']):['scout','tank','mortar','miner','service']
 const tabs=['build','units','troops'].map(k=>button(k,icon(k==='troops'?'army':k)+t(k),t(k),tab===k?'active':'')).join('')
 set('shop','<div class="tabs">'+tabs+'</div>'+plants+'<div id="offers">'+offers.map(k=>{
    const d=D[k],info=[t(k),k==='service'?t('serviceTip'):tab==='troops'?t(k+'Tip'):g.war&&['academy','barracks','bunker','factory','mortar','tower','wall'].includes(k)?t(k+'Tip'):'',d.time+' s',d.power!=null?(d.power>0?'+':'')+d.power+' ⚡':'',d.range?t('range')+' '+d.range:'',d.speed&&g.war?t('requires')+' '+t(g.hall(k)):'' ].filter(Boolean).join(' · ')
    return button('buy-'+k,pic(k)+'<b>'+t(k)+'</b><span class="price '+(d.cost>g.credits?'red':'')+'">'+icon('credit')+d.cost+'</span>',info,'item '+(on===k?'active':''))
 }).join('')+'</div>')
 const action=(k,h)=>button(k,icon(k)+'<small>'+h+'</small>',t(k)+(k==='formation'?' · '+t(g.shape):'')+' ('+h+')',on===k?'active':'')
 const producers=g.war?[...g.own('factory'),...g.own('barracks'),...g.own('academy')]:(pinned?[pinned]:g.own('factory'))
 const orderedProducers=g.war&&list.length===1&&u.team===0&&!u.mobile?[u]:producers
 const q=orderedProducers.flatMap(f=>f.queue.map((v,i)=>button('cancel-'+f.id+'-'+i,pic(v.type)+(i?'':Math.ceil(v.left)+'s')+' ×',g.war?t('cancel')+' · '+t(f.type)+' · '+t(v.type):t('cancel')+' · '+t(v.type))))
 const upTech = g.war && u && !u.mobile && !u.build && u.team === 0 && list.length === 1 ? 'upgrade' : '';
const upCost = upTech ? g.upgradeCost(u) : 0;
const upDisabled = !upCost || g.credits < upCost;
let upHtml = '';
if (upTech) {
  if (u.upLeft) upHtml = Math.ceil(u.upLeft) + 's';
  else if (u.tier === 3) upHtml = 'III';
  else upHtml = t('improve') + '<br>' + ['I', 'II', 'III'][u.tier-1] + ' → ' + ['I', 'II', 'III'][u.tier] + ' · ' + num(upCost);
}
const tech = upTech ? button('upgrade', upHtml, techTip(u), 'upgrade', upDisabled) : '';
 const orders=u?.type==='tanker'&&list.length===1?button('track',icon('home')+' T',t('track'))+button('halt',icon(g.hold?'start':'pause')+' J',t(g.hold?'release':'holdCar')):u?(u.mobile?action('move','M')+(list.some(v=>D[v.type].range)?action('attack','F'):'')+action('stop','H')+(list.length>1?action('formation','G'):u.type==='rig'&&list.length===1?action('deploy','D'):action('repair','R')):action('repair','R')):action('army','X')
 const hp=list.reduce((s,v)=>s+v.hp,0),max=list.reduce((s,v)=>s+v.max,0)
 const portrait=u?pic(u.type)+'<div><div class="sm">'+(u.build?Math.ceil(u.build)+' s':u.type==='miner'?t('cargo')+' '+Math.floor(u.cargo):Math.ceil(hp)+' / '+Math.ceil(max))+'</div><strong>'+ (list.length===1?u.type==='factory'&&!u.build?t('factory')+' '+(g.own('factory').findIndex(f=>f.id===u.id)+1):t(u.type):t('roster')+' ×'+list.length)+'</strong>'+bar(hp/max,hp<max*.3?'#ff845f':'')+(g.war&&list.length===1&&['academy','bunker','barracks','mortar','factory'].includes(u.type)?'<div class="purpose">'+t(u.type+'Tip')+'</div>':'')+'</div>':'<div>'+t('select')+'</div>'
 set('selection','<div id="portrait">'+portrait+'</div><div class="commands">'+orders+tech+'</div><div class="queue'+(g.war&&q.length>6?' scroll':'')+'">'+q.slice(0,g.war?60:6).join('')+'</div>')
 $('hint').textContent=mode?t(D[mode]?'place':mode==='pulse'?'target':'dest'):g.low?t('low'):g.storm?t('storm'):''
 $('overlay').classList.toggle('aim',!!mode);map()
}
function show(which=''){
 menu=which;key={};drag=null;$('selectbox').hidden=true
 $('dialog').classList.toggle('planner',which==='generator')
 $('modal').classList.toggle('rainfall',which==='result'&&g.level===5&&g.over==='victory')
 $('modal').hidden=!which
 if(!which)return
 let h='',label=which==='result'?g.over:which
 const simple=k=>button(k,t(k),t(k)),main=k=>button(k,t(k),t(k),'cta')
 const retry=()=>checkpoint()?button('checkpoint',t('checkpoint')+' · '+checkpoint().state.gate,t('checkpoint'),'cta'):''
 if(which==='result'){
   const tankerLost=g.level===5&&!g.get(g.tanker)
   if(tankerLost)label='retry5'
   h+='<p>'+t(g.over==='defeat'?tankerLost?'tankerLost':'defeatMsg':g.war&&g.over==='victory'?'warWin':'win'+g.level)+'</p>'
   if(g.over==='defeat')h+=retry()
   h+='<div class="row">'+t('time')+' <b>'+clock(g.time)+'</b> · '+t('killed')+' <b>'+g.kills+'</b> · '+t('lost')+' <b>'+g.lost+'</b></div>'
   if(g.over==='victory'&&!g.campaign?.single){
    if(g.level===5)h+='<h3 class="teal">'+t('finish')+'</h3>'
    if(g.level<5)h+=main('next')
   }
   h+='<div class="grid">'+simple('again')+simple('campaign')+button('generator',t('planLink'),t('planLink'))+'</div>'
 }else if(which==='pause'){
   h='<p>'+t('scene')+'</p><div class="grid">'+simple('save')+button('load',t('load'),t('load'),'',!raw('slot'))+simple('campaign')+simple('help')+simple('lang')+simple('again')+button('generator',t('planLink'),t('planLink'))+'</div>'+button('perf','FPS  ·  F3 / I','FPS','perf')+retry()+main('resume')
h+='<div class=\"split\">'+button('music',t('music')+' · '+Math.round(audioMusicLevel*100)+'%',t('music'))+button('fx',t('fx')+' · '+Math.round(audioFxLevel*100)+'%',t('fx'))+'</div>'+button('radio',t('radio')+' · '+t('radioLang'+radioLang),t('radio'))+button('radioTest',t('radioTest'),t('radioTest'),'',!(!muted&&audioFxLevel>0&&radioLang!=='off'))+button('audio',t(muted?'soundOff':'soundOn'),t('soundOn'))
 h+=button('musicPref',t('album')+' · '+(musicPref===-1?'AUTO':musicPref===0?t('originalMusic'):musicPref)+' · '+nowTrack(),t('nextPair')+' · '+nowTrack(),'musicChoice');
 }else if(which==='help'){
h+='<p>'+t('siteHelp')+'</p>';
   if(g.tanker)h+='<p>'+t('escortHelp')+' '+t('interceptTip')+'</p>'
   if(g.war)h+='<p>'+t('warGuide')+'</p><p>'+t('defenseNote')+'</p><p>'+t('warEconomy')+'</p><p>'+t('warRanks')+'</p><p>'+t('warEnemy')+'</p><p>'+t('tuneHelp')+'</p>'
   h+='<p>'+t('baseHelp')+'</p><p>'+t('fogHelp')+'</p>'
   h+=['selectKey','orderKey','WASD','Shift / Ctrl + 1–9','EMP','touchKey','service'].map((k,i)=>'<div class="row"><b>'+t(k)+'</b><span>'+t(i===6?'serviceTip':'tip'+(i+1))+'</span></div>').join('')+main('resume')
 }else if(which==='campaign'){
   h+='<p>'+t('scene')+'</p><div class="caps">'+t('difficulty')+'</div><div class="split">'+['easy','normal','hard'].map((k,i)=>button('diff-'+i,t(k),t(k),difficulty===i?'active':'')).join('')+'</div>'
h+=button('generator',t('generator'),t('generator'),'campaignLink')
h+=`<div class="grid sectors">${[1,2,3,4,5].map(n=>button('mission-'+n,`<img alt="" src="${photo['level'+n]}"><i>${pad(n)}</i><b>${t('story'+n)}</b><small>${t('hint'+n)}</small>${raw('won'+n)?' ✓':''}`,t('hint'+n),'choice sector')).join('')}</div><p>${t('confirm')}</p>`
 }else if(which==='generator'){
h+=planner({seed,size:genSize,level:genLevel,diff:genDiff,north:genNorth,terrain:genTerrain,bonus:genBonus},t,button)
 }else if(which==='lang'){
   h+='<div class="split">'+langs.map((k,i)=>button('lang-'+k,['Slovenčina','Čeština','English'][i],k,k===lang?'active':'')).join('')+'</div>'
 }
 $('dialog').innerHTML='<div class="kicker">SIROCCO &nbsp; / &nbsp; IRID</div><div class="split"><h2>'+t(label)+'</h2>'+(which==='result'?'':button('resume',icon('close'),t('close')))+'</div>'+h
 if(which==='generator'){
const input=$('seedInput')
const draw=()=>{const previewGame=new Game(genLevel===6?1:genLevel||1,genDiff,genLevel===5&&genNorth,{seed:limit(Math.floor(Number(input.value)||seed),1,999999),size:genSize,terrain:genTerrain,single:genLevel>0,bonus:genLevel?genBonus:0,war:genLevel===6});drawPreview($('scanMap'),previewGame);$('scanInfo').textContent=previewGame.W+' × '+previewGame.H+' · '+t('oreMark')+': '+previewGame.fields.length}
input.addEventListener('input',()=>{seed=Math.max(1,Math.min(999999,Math.floor(Number(input.value)||1)));draw()})
input.addEventListener('blur',()=>{input.value=limit(Math.floor(Number(input.value)||seed),1,999999);draw()})
input.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')close();if(e.key==='Enter')issue('generate')})
draw()

 }
}
function close(){show(g.over?'result':'')}
function issue(act){
 if(!act)return
 const [k,v,i]=act.split('-'),list=squad()
if(k==='music'||k==='fx'){const audioKey=k==='music'?'musicLevel':'fxLevel',audioNext=(Math.round((k==='music'?audioMusicLevel:audioFxLevel)*4)+1)%5/4;if(k==='music')audioMusicLevel=audioNext;else audioFxLevel=audioNext;store(audioKey,audioNext);mix(audioMusicLevel,audioFxLevel);show('pause');return}
if(k==='radio'){quietRadio();radioLang=radioLang==='off'?'en':'off';store('radioLang',radioLang);show('pause');return}
if(k==='radioTest'){if(!muted&&audioFxLevel>0&&radioLang!=='off')quietRadio(),radio('move',radioLang,true,squad());show('pause');return}
if(k==='tune'){musicPref=musicPref===-1?0:musicPref===0?1:musicPref>=5?-1:musicPref+1;store('musicPref',musicPref);choosePair(musicPref===-1?(g.war?Math.floor(g.time/240)%5+1:g.level):musicPref);notify((musicPref===-1?'AUTO':musicPref===0?'Irid':musicPref)+' · '+nowTrack());update();return}if(k==='musicPref'){musicPref=musicPref===-1?0:musicPref===0?1:musicPref>=5?-1:musicPref+1;store('musicPref',musicPref);audioAutoIndex=0;choosePair(musicPref===-1?(g.war?Math.floor(g.time/240)%5+1:g.level):musicPref);show('pause');return}if(k==='group'){groupClick(v);return}
 if(k==='groupset'){groupSet=!groupSet;notify(t(groupSet?'groupSet':'group'));sound('click');update();return}
 sound('click')
 if(k==='perf'){frames=[];$('fps').hidden=!$('fps').hidden;close()}
 if(k==='route'&&g.tanker&&!g.started)reset(5,null,+v===1,g.campaign)
 if(k==='start'){if(!g.started&&g.tanker)g.escort(army());g.started=true;mode=''}
 if(k==='collapse')collapsed=!collapsed
 if(k==='checkpoint'&&checkpoint())reset(5,checkpoint())
 if(k==='track'&&g.tanker)tracking=!tracking
 if(k==='intercept'&&g.tanker){
   const units=g.intercept()
   if(units.length){notify(t('intercept')+' ×'+units.length+' · '+t(g.get(units[0].tag).type));if(!muted)radio('attack',radioLang,false,units)}
   else notify(t('noTarget'))
 }
 if(k==='halt'&&g.tanker)g.hold=!g.hold
 if(k==='escort'&&g.tanker){
   if(g.escort(list)||g.escort(army())){
     notify(t('escortAck'));tracking=true;mode='';if(!muted)radio('escort',radioLang,false,g.team().filter(u=>u.order==='escort'))
   }
 }
 if(k==='home'){tracking=false;view.focus={x:32,z:62};view.camera()}
 if(k==='audio'){muted=!muted;audioEnabled(!muted);store('mute',muted?'1':'0');if(muted)quietRadio();if(menu==='pause')show('pause')}
 if(k==='speed')speed=speed===1?1.5:speed===1.5?2:1
 if(k==='build'||k==='units'||k==='troops'){tab=k;mode=''}
 if(k==='plant'){
   if(v==='auto'){g.factoryId=null;if(g.war)selected=[]}
   else{const f=g.get(+v);if(f?.type==='factory'&&!f.team&&!f.build){g.factoryId=f.id;selected=[f.id];tab=tab==='build'?'units':tab;tracking=false;view.focus={x:f.x,z:f.z};view.camera()}}
   mode='';sound('click');update();return
 }
 if(!g.own('factory').some(x=>x.id===g.factoryId))g.factoryId=null;if(k==='buy'){
   if(g.credits<D[v].cost)return fail('funds')
   if(D[v].speed){
     const hall=g.war?g.hall(v):'factory'
     if(!g.own(hall).length||(g.war && list.length===1 && list[0].team===0 && list[0].type===hall && list[0].build>0))return notify(t('requires')+' · '+t(hall))
     if(!g.produce(v,hall==='factory'?g.factoryId:g.war&&list.length===1&&list[0].type===hall&&!list[0].build&&list[0].team===0?list[0].id:null))return fail('full')
     notify(t('queued')+' · '+t(v))
   }else mode=mode===v?'':v
 }
 if(k==='cancel'){const f=g.get(+v);if(f)g.cancel(f,+i)}
 if(k==='upgrade'&&list.length===1&&g.upgrade(list[0])){notify(t('improved'));update();return}
 if(k==='army')pick(army())
 if(k==='stop'){const accepted=list.filter(u=>u.mobile&&u.team===0&&u.type!=='tanker');if(accepted.length){g.stop(accepted);mode='';if(!muted)radio('stop',radioLang,false,accepted)}}
 if(k==='repair'){if(!list.some(u=>g.repair(u)))sound('reject');else if(list.length===1&&list[0].mobile&&list[0].type==='service'&&!muted)radio('repair',radioLang,false,[list[0]])}
 if(k==='deploy'){if(list.length!==1||list[0].type!=='rig')return fail('baseBad');const outpost=g.deployBase(list[0]);if(outpost){pick([outpost]);notify(t('baseOK'));if(!muted)radio('deploy',radioLang,false,list)}else fail('baseBad')}
 if(k==='formation'){
  g.shape=({wedge:'line',line:'box',box:'wedge'})[g.shape];notify(t('formation')+' · '+t(g.shape))
 }
 if(['attack','move','pulse'].includes(k))mode=mode===k?'':k
 if(k==='lang'&&v){lang=v;store('lang',lang);close()}
 if(k==='resume')close()
 if(['campaign','help','pause'].includes(k)||k==='lang'&&!v)show(k)
 if(k==='save'){
  const ok=store('slot',JSON.stringify({state:g.snapshot(),groups}))
  close();notify(t(ok?'saved':'failed'))
 }
 if(k==='load'){
  const validSave=()=>{const state=JSON.parse(raw('slot')).state;if(!state||!Array.isArray(state.list)||!Number.isInteger(state.level)||state.level<1||state.level>5)throw new Error('invalid save')}
  try{validSave();reset(1,JSON.parse(raw('slot')))}catch{close();notify(t('failed'))}
 }
 if(k==='diff'){difficulty=+v;show('campaign')}
if(k==='generator'){if(g.campaign){seed=g.campaign.seed;genSize=g.campaign.size;genTerrain=g.campaign.terrain||0;if(g.campaign.single){genLevel=g.war?6:g.level;genBonus=g.campaign.bonus}else{genLevel=0;genBonus=0}genNorth=!!g.north;genDiff=g.diff}else genDiff=difficulty;show('generator');return}
if(k==='shuffle'){seed=Math.floor(Math.random()*999999)+1;show('generator');return}
if(k==='size'){genSize=limit(+v||0,0,2);show('generator');return}
if(k==='classic'){show('campaign');return}
if(k==='level'){genLevel=limit(+v||0,0,6);show('generator');return}
if(k==='layout'){genTerrain=limit(+v||0,0,2);show('generator');return}
if(k==='depth'){genDiff=limit(+v||0,0,2);show('generator');return}
if(k==='goal'){genBonus=limit(+v||0,0,2);show('generator');return}
if(k==='way'){genNorth=v==='1';show('generator');return}
if(k==='generate'){
 const input=$('seedInput'),config={seed:limit(Math.floor(Number(input?.value)||seed),1,999999),size:genSize,terrain:genTerrain,single:genLevel>0,bonus:genLevel?genBonus:0,war:genLevel===6}
 seed=config.seed;difficulty=genDiff;reset(genLevel===6?1:genLevel||1,null,genLevel===5&&genNorth,config);return
}
 if((k==='next'||k==='again'||k==='mission')&&!(k==='next'&&g.campaign?.single))reset(k==='mission'?+v:g.level+Number(k==='next'),null,k==='again'&&g.north===true,k==='mission'?null:g.campaign)
 update()
}
function waypoint(p,v=null){
 const list=squad()
 if(!list.length)return
 const field=nearest(p,g.fields.filter(o=>o.ore>0&&known(g,o)))
 let command='move'
 let acknowledgment=null
 let valid=false
 if(v?.type==='tanker'&&g.escort(list)){
  notify(t('escortAck'))
  tracking=true
  command='escort'
  acknowledgment='escort'
  valid=true
 }else if(v?.team===1){
  g.command(list,p,'focus',v)
  command='attack'
  acknowledgment='attack'
  valid=true
 }else if(v?.type==='refinery'&&list.some(u=>u.type==='miner')){
  g.command(list,p,'return',v)
  command='return'
  acknowledgment='return'
  valid=true
 }else if(field&&dist(p,field)<4&&list.some(u=>u.type==='miner')){
  g.command(list,field,'harvest',field)
  command='mine'
  acknowledgment='mine'
  valid=true
 }else{
  const attack=mode==='attack'||v?.team===2
  g.command(list,p,attack?'attack':'move')
  command=attack?'attack':'move'
  acknowledgment=command
  valid=true
 }
 if(valid&&acknowledgment){
  const mobiles=list.filter(u=>u.mobile&&u.team===0&&u.type!=='tanker')
  if(mobiles.length)radio(acknowledgment,radioLang,false,mobiles)
 }
 mode='';update()
}
function clickAt(e){
 const p=view.ground(e.clientX,e.clientY),u=view.hit(e.clientX,e.clientY)
 if(u&&u.team===1&&!visible(g,u))return
 if(e.button===2&&mode){mode='';update();return}
 if(D[mode]){
   if(!g.build(mode,p))return fail(g.credits<D[mode].cost?'funds':'place')
   mode='';update();return
 }
 if(mode==='pulse'){
   if(!g.pulse(p))return fail('target')
   mode='';update();return
 }
 if(e.button===2||mode==='move'||mode==='attack'||(u&&u.team!==0)||(e.pointerType==='touch'&&!u))waypoint(p,u)
 else if(u&&!u.team){
  if(e.shiftKey&&selected.includes(u.id)){selected=selected.filter(id=>id!==u.id);update()}
  else{pick([u],e.shiftKey);if(!e.shiftKey&&u.mobile&&u.team===0)radio('ready',radioLang,false,[u])}
 }else pick([])
}
const screen=$('overlay')
screen.onpointerdown=e=>{
 if(menu)return
 try{screen.setPointerCapture(e.pointerId)}catch{}
 touches.set(e.pointerId,e)
 if(touches.size>1){drag=null;gesture=true;$('selectbox').hidden=true;return}
 drag={x:e.clientX,y:e.clientY,last:e,button:e.button,pan:false,canPan:e.button===0&&e.pointerType==='mouse'&&!mode&&!e.shiftKey&&!selected.length&&!view.hit(e.clientX,e.clientY)}
}
function separation(){const [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
screen.onpointermove=e=>{
 const x=e.clientX,y=e.clientY;point=view.ground(x,y);pointer={x,y}
 if(gesture&&touches.size===2){
   const initial=separation(),p=touches.get(e.pointerId)
   if(!p)return
   touches.set(e.pointerId,e)
   view.size=limit(view.size*initial/(separation()||1),18,94)
   view.pan((p.clientX-x)*view.size/innerHeight*.5,(p.clientY-y)*view.size/innerHeight*.67);return
 }
 if(!drag||menu||gesture)return
 if(drag.pan){
   view.pan((drag.last.clientX-x)*view.size/innerHeight,(drag.last.clientY-y)*view.size/innerHeight/Math.sin(view.pitch))
   drag.last=e;return
 }
 if(drag.button===1||drag.mid){
   tracking=false;drag.mid=true;view.pan((drag.last.clientX-x)*view.size/innerHeight,(drag.last.clientY-y)*view.size/innerHeight/Math.sin(view.pitch))
   drag.last=e;return
 }
 if(drag.button!==0||mode)return
 if(!drag.pan&&Math.hypot(drag.x-x,drag.y-y)>6){
   if(drag.canPan){
     drag.pan=true;tracking=false;$('selectbox').hidden=true
     view.pan((drag.last.clientX-x)*view.size/innerHeight,(drag.last.clientY-y)*view.size/innerHeight/Math.sin(view.pitch))
     drag.last=e;return
   }
   $('selectbox').hidden=false
   Object.assign($('selectbox').style,{left:Math.min(drag.x,x)+'px',top:Math.min(drag.y,y)+'px',width:Math.abs(drag.x-x)+'px',height:Math.abs(drag.y-y)+'px'})
 }
}
screen.onpointerup=e=>{
 touches.delete(e.pointerId)
 if(gesture){if(!touches.size)gesture=false;return}
 const a=drag;drag=null
 if(!a||menu)return
 if(!$('selectbox').hidden){
   $('selectbox').hidden=true
   pick(g.team().filter(u=>{
     if(!u.mobile||u.type==='tanker')return false
     const {x,y}=view.project(u,.75)
     return (x-a.x)*(x-e.clientX)<=0&&(y-a.y)*(y-e.clientY)<=0
   }),e.shiftKey)
 }else if(!a.mid&&!a.pan&&e.button!==1)clickAt(e)
}
screen.onpointercancel=()=>{touches.clear();gesture=false;drag=null;$('selectbox').hidden=true}
screen.onlostpointercapture=e=>{if(touches.has(e.pointerId))screen.onpointercancel()}
screen.ondblclick=e=>{
 const u=view.hit(e.clientX,e.clientY)
 if(u?.mobile&&!u.team)pick(g.own(u.type))
}
screen.onwheel=e=>{
 e.preventDefault();const before=view.ground(e.clientX,e.clientY)
 view.size=limit(view.size*Math.exp(limit(e.deltaY*.0012,-.25,.25)),18,Math.max(18,g.W*.435))
 const after=view.ground(e.clientX,e.clientY)
 view.focus.x=limit(view.focus.x+before.x-after.x,1,g.W-1);view.focus.z=limit(view.focus.z+before.z-after.z,1,g.H-1)
 view.camera()
}
$('map').onpointerdown=e=>{
 const b=$('map').getBoundingClientRect()
 const p={x:(e.clientX-b.x)/b.width*g.W,z:(e.clientY-b.y)/b.height*g.H}
 if(e.button===2||mode==='move'||mode==='attack')waypoint(p)
 else {tracking=false;view.focus=p;view.camera()}
}
$('map').onpointermove=e=>{if(e.buttons===1&&!mode)$('map').onpointerdown(e)}
document.oncontextmenu=e=>{if(!e.target.closest('input,textarea,[contenteditable=true]'))e.preventDefault()}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(b){b.blur();issue(b.dataset.cmd)}
 else if(e.target===$('modal'))close()
}
window.onkeydown=e=>{
 if(typeof e.key!=='string')return
 if(e.target?.id==='seedInput'&&['w','a','s','d','enter'].includes(e.key.toLowerCase())){e.preventDefault();e.stopPropagation();return}
 const k=e.key.toLowerCase()
 if(e.repeat)return
 if(k==='f3'||k==='i'){e.preventDefault();issue('perf');return}
 if(k==='escape'||k==='p'){
   if(menu)close()
   else if(mode){mode='';update()}
   else show('pause')
   return
 }
 if(menu)return
 if(!e.altKey&&!e.metaKey&&!e.repeat&&!e.isComposing){
 const t=e.target
 const editable=t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
 if(!editable){
   let n=''
   const m=e.code&&e.code.match(/^(?:Digit|Numpad)([1-9])$/)
   if(m)n=m[1]
   else if(/^[1-9]$/.test(k))n=k
   else{
     const digitIndex = Math.max('+ľščťžýáí'.indexOf(k), '+ěščřžýáí'.indexOf(k));
if (digitIndex >= 0) n = String(digitIndex + 1);
   }
   if(n){
     if(e.shiftKey||e.ctrlKey){e.preventDefault();groupStore(n)}
     else{e.preventDefault();groupRecall(n)}
     return
   }
 }
}
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(k==='d'&&!e.shiftKey&&squad().length===1&&squad()[0].type==='rig'){e.preventDefault();issue('deploy');return}
 key[k]=true
 if(k===' ')e.preventDefault()
 const cmd=({z:'intercept',c:'escort',t:'track',j:'halt',x:'army',m:'move',f:'attack',h:'stop',g:'formation',r:'repair',b:'build',v:'units',' ':'home','?':'help',enter:'start'})[k]
 if(cmd)issue(cmd)
}
window.onkeyup=e=>{if(typeof e.key==='string')delete key[e.key.toLowerCase()]}
window.onblur=()=>{key={};screen.onpointercancel()}
document.onvisibilitychange=()=>{if(document.hidden&&g?.started&&!g.over&&!menu)show('pause')}
let last=0,frame=0,lastUi=0
let frames=[]
function loop(now){
const audioPlaying=g.started&&!menu&&!g.over,audioCombatNow=!!(g.bullets.some(b=>visible(g,b)||visible(g,{x:b.tx,z:b.tz})));if(audioCombatNow)audioCombatUntil=performance.now()+12000;const audioCombat=audioCombatNow||performance.now()<audioCombatUntil;if(audioPlaying!==audioLastPlaying||audioCombat!==audioLastCombat){audioLastPlaying=audioPlaying;audioLastCombat=audioCombat;scoreState(audioPlaying,audioCombat)}if(musicPref===-1&&g.war&&audioPlaying&&!audioCombat){const audioNextIndex=Math.floor(g.time/240)%5;if(audioNextIndex!==audioAutoIndex){audioAutoIndex=audioNextIndex;choosePair(audioNextIndex+1)}}
 if(!$('fps').hidden&&!menu){
    if(last&&now>last&&now-last<500)frames.push(now-last)
    if(frames.length>120)frames.shift()
    if(now-lastUi>160&&frames.length){
       const avg=frames.reduce((a,b)=>a+b)/frames.length,p95=frames.slice().sort((a,b)=>a-b)[Math.floor(frames.length*.95)]
       const stats=view.r.info?.render
       $('fps').textContent=(1000/avg).toFixed(1)+' FPS   ·   P95 '+p95.toFixed(1)+' ms\n'+view.canvas.width+' × '+view.canvas.height+'   ·   '+(stats?.calls||0)+' draw\n'+num(stats?.triangles||0)+' △'
    }
 }
 const dt=limit((now-last)/1000,0,.1)
 last=now
 if(!menu){
   frame+=dt
   const x=Number(!!(key.d||key.arrowright))-Number(!!(key.a||key.arrowleft)),z=Number(!!(key.s||key.arrowdown))-Number(!!(key.w||key.arrowup))
   view.yaw+=dt*1.6*(Number(!!key.e)-Number(!!key.q))
   if(x||z)tracking=false
   if(x||z)view.pan(x*dt*.69*view.size,z*dt*.85*view.size)
   if(mode)point=view.ground(pointer.x,pointer.y)
   elapsed+=dt*speed
   while(elapsed>=.05){g.step(.05);elapsed-=.05}
   if(tracking&&g.tanker){
     const u=g.get(g.tanker),v=g.gates[g.gate]
     if(u&&v){
       const w=1-Math.exp(-7*dt)
       for(const axis of ['x','z'])view.focus[axis]+=(u[axis]+limit((v[axis]-u[axis])*.22,-4,4)-view.focus[axis])*w
     }
   }
   view.render(frame,dt,selected,mode,point)
   if(now-lastUi>160){update();lastUi=now}
   if(lastText&&now>lastText){$('toast').textContent='';lastText=0}
 }else if(menu==='result'&&g.level===5&&g.over==='victory'&&rainfall<14&&!document.hidden){
   rainfall+=dt;view.rainfall(rainfall)
 }
 requestAnimationFrame(loop)
}
try{
 view=new View($('world'),screen);audioEnabled(!muted);reset(1)
 window.onresize=()=>{view.resize();view.render(frame,0,selected,mode,point);update()}
 view.render(0,.1,selected,mode,point);$('loading').hidden=true
 requestAnimationFrame(loop)
}catch(e){
 $('loading').textContent=t('webgl');console.error(e)
}
