import { initSites, tickSites } from './sites.js';
import {scan,visible} from './fog.js';
import {generate} from './generate.js';
import {choose} from './intercept.js'
import {updateConvoy,routeV,northV,point,pylons,inLane} from './convoy.js'
import {route} from './route.js'
import {terrain,arrange,raid,raidGoal} from './maps.js'
export const D={
 hq:{r:4.15,hp:2450,power:25},
 barracks:{r:3.4,hp:1200,cost:520,power:-12,time:11},
 academy:{r:3.3,hp:1050,cost:560,power:-16,time:12},
 bunker:{r:2.35,hp:900,cost:380,power:-16,time:8,range:13,damage:28,reload:1.4},
 wall:{r:1.35,hp:800,cost:120,time:4},
 saboteur:{r:.94,speed:5.1,hp:150,cost:300,time:7,range:5,damage:24,reload:.8,demolition:true},
 factory:{r:4,hp:1260,cost:600,power:-22,time:12},
 refinery:{r:3.55,hp:1150,cost:480,power:-14,time:10},
 tower:{r:1.75,hp:675,cost:320,power:-15,time:6,range:15.5,damage:34,reload:1.22},
 power:{r:2.1,hp:650,cost:240,power:48,time:6},
 relay:{r:2,hp:1},
 rig:{r:1.38,speed:3.9,hp:500,cost:650,time:14},
 outpost:{r:3.1,hp:1350,power:24,time:8},
 rifle:{r:1,speed:5.2,hp:215,cost:160,time:5,range:9.5,damage:17,reload:.7},
 lancer:{r:1.15,speed:3.8,hp:230,cost:360,time:9,range:13.5,damage:72,reload:2.8},
 scout:{r:.89,speed:6.7,hp:140,cost:180,time:5,range:8.8,damage:13,reload:.66},
 tank:{r:1.15,speed:4.15,hp:395,cost:360,time:9,range:11.2,damage:47,reload:1.74},
 mortar:{r:1.22,speed:3.3,hp:182,cost:470,time:13,range:19.2,damage:80,reload:3.45},
 service:{r:1.28,speed:4.7,hp:245,cost:390,time:11},
 miner:{r:1.37,speed:4.3,hp:410,cost:420,time:10},
 tanker:{r:1.89,speed:2.22,hp:1120}
}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), limit=(n,a,b)=>Math.max(a,Math.min(b,n))
export const nearest=(u,list)=>list.reduce((q,p)=>!q||dist(u,q)>dist(u,p)?p:q,null)
export const home={x:30,z:65},foe={x:184,z:35}
const inside=(p,r,W=216,H=156)=>p.x>r&&p.z>r&&p.x<W-r&&p.z<H-r
export class Game{
 constructor(level=1,diff=1,north=false,config=null){
  const map=terrain(level,north)
  Object.assign(this,{level,diff,rocks:map.rocks,fields:map.fields,list:[],bullets:[],id:0,
   time:0,credits:1900+(1-diff)*400,ore:0,kills:0,lost:0,wave:0,next:[0,120,132,65,112,175][level]+(diff===0?18:diff===2?-18:0),
   cooldown:0,shape:'wedge',storm:false,over:'',started:false,warn:false})
  for(const [type,x,z] of [['hq',30,65],['power',21,66],['factory',39,59],['refinery',39,70],['miner',44,70],['tank',29,57],['scout',25,58],['scout',33,56],['rifle',31,54]]){
    this.spawn(type,0,x,z)
  }
  for(const [type,x,z] of [['hq',184,35],['factory',175,31],['power',192,32],['refinery',192,42],['tower',178,42],['tank',172,40],['scout',186,45]]){
    this.spawn(type,1,x,z)
  }
  if(level>1)this.spawn('tower',1,168,33)
  if(level>=3){this.spawn('tower',1,184,47);this.spawn('tank',0,33,60);this.spawn('lancer',0,37,52)}
  for(const p of map.relays){
    this.spawn('relay',2,p.x,p.z)
  }
  if(level===2){
    this.spawn('tank',0,33,60)
    this.spawn('scout',1,68,31)
    this.spawn('rifle',1,96,122)
    this.spawn('tank',1,153,75)
    if(this.diff===2)this.spawn('scout',1,60,35)
  }
  if(level===4){
    for(const [x,z] of [[96,46],[134,112]]){
      const jammer=this.spawn('tower',1,x,z)
      jammer.jammer=true
      this.spawn('rifle',1,x-5,z)
      this.spawn('scout',1,x+5,z)
    }
  }
  if(level===5)this.spawn('rifle',0,28,53)
  if(level===5){
    this.north=north
    this.origin={x:31,z:north?51:75}
    const car=this.spawn('tanker',0,this.origin.x,this.origin.z)
    car.yaw=1.38
    this.spawn('service',0,25,north?51:74)
    this.spawn('tank',0,26,north?46:79)
    this.spawn('mortar',0,23,north?47:78)
    Object.assign(this,{tanker:car.id,gates:(north?northV:routeV).gates.map(point),gate:0,defending:false,guarded:true,hold:false,formationTick:0,secure:0})
    this.posts=pylons(this.gates,this.origin)
  }
this.W=216;this.H=156;this.foe=foe;
  if(config)generate(this,config);else initSites(this);
  if(config?.war)this.initWar(config);
  scan(this,true);
  this.updateSupply()
 }
 intercept(){
   const car=this.get(this.tanker)
   if(!car||!this.defending)return []
   const hostiles=this.team(1).filter(u=>u.squad===this.gate)
   const target=hostiles.find(u=>u.type==='mortar')||hostiles.find(u=>u.tag===car.id)||nearest(car,hostiles)
   if(!target)return []
   // A local strike group with a capped vehicle value. No extra production or debit.
   const pool=this.team().filter(u=>u.mobile&&D[u.type].range).map(u=>({...u,cost:D[u.type].cost}))
   const units=choose(pool,car,1200).map(id=>this.get(id))
   if(units.length){
     this.command(units,target,'focus',target)
     for(const u of units)u.rejoin=true
   }
   return units
 }
 escort(units){
   if(!this.get(this.tanker))return false
   const guards=units.filter(u=>u.mobile&&!u.team&&u.hp>0&&!['miner','tanker','rig'].includes(u.type))
   if(!guards.length)return false
   this.stop(guards)
   for(const u of guards)u.order='escort'
   this.started=true;this.hold=false;this.formationTick=0
   return true
 }
 emit(){}
 get(id){return this.list.find(u=>u.id===id&&u.hp>0)}
 team(team=0){return this.list.filter(u=>u.team===team&&u.hp>0)}
 own(type){return this.list.filter(u=>u.team===0&&u.type===type&&!u.build&&u.hp>0)}
 bonusMet(){if(!this.campaign?.single)return true;if(this.campaign.bonus===1)return this.sites.filter(s=>s.claimed).length>=3;if(this.campaign.bonus===2)return this.own('outpost').length>0;return true}
initWar(config){this.war=true;this.campaign={...this.campaign,war:true,single:true,bonus:config.bonus||0};const size=this.campaign.size;this.list=[];this.id=0;for(let side=0;side<2;side++){const base=side?this.foe:{x:30,z:65},sign=side?-1:1;for(const [type,dx,dz] of [['hq',0,0],['power',-9,1],['refinery',9,5],['miner',14,5],['scout',-5,-7],['tank',-1,-8]])this.spawn(type,side,base.x+sign*dx,base.z+dz);}

this.rocks = this.rocks.filter(r => dist(r, home) >= 24 + r.r && dist(r, this.foe) >= 24 + r.r);
this.fields = this.fields.filter(f => dist(f, home) >= 24 && dist(f, this.foe) >= 24);
[home, this.foe].forEach(base => {
  [(base===home?1:-1)].forEach(sign=>{
    this.fields.push({x: base.x + sign * 18, z: base.z + 2, ore: [11000, 19000, 32000][size]});
    this.fields.push({x: base.x + sign * -10, z: base.z - 15, ore: [11000, 19000, 32000][size]});
  });
});
this.fields.forEach((field, id) => field.id = id);
this.credits = 1700;
this.enemyCredits = 1700;
this.ore = 0;
this.enemyOre = 0;
this.quota = [8000, 16000, 28000][size];
}
winWar(){return this.war&&!this.over&&this.team(1).length===0&&this.bonusMet()}
sustain(side,dt){const g=this,units=g.team(side),has=t=>units.some(u=>u.type===t),queued=t=>units.some(u=>u.queue?.some(q=>q.type===t)),credits=side?g.enemyCredits:g.credits,key=side?'enemyCredits':'credits',hq=has('hq');if(!hq)return;const miner=has('miner')||queued('miner'),factory=has('factory')||queued('factory'),refinery=has('refinery')||queued('refinery'),missing=[];if(!miner)missing.push('miner');if(!factory&&!miner)missing.push('factory');if(!refinery)missing.push('refinery');if(miner&&refinery)return;const cost=missing.reduce((n,t)=>n+(D[t].cost||0),0);if(!cost)return;const recovery=Math.min(cost,dt*4),amount=Math.min(recovery,Math.max(0,cost-credits));if(amount<=0)return;if(side)g.enemyCredits=credits+amount;else g.credits=credits+amount;return true}
funds(side){return side===0?this.credits:this.enemyCredits}
pay(side,n){if(side===0){if(this.credits<n)return false;this.credits-=n}else{if(this.enemyCredits<n)return false;this.enemyCredits-=n}return true}
pool(side,type){return this.team(side).filter(u=>u.type===type&&!u.build&&u.hp>0)}
hall(type){return type==='rifle'||type==='lancer'?'barracks':type==='saboteur'?'academy':'factory'}
capacity(side){return this.team(side).filter(u=>u.mobile).length+this.team(side).filter(u=>!u.mobile&&!u.build).reduce((n,u)=>n+u.queue.length,0)}
enlist(side,type,id=null){const d=D[type];if(!d?.speed||!d.cost)return false;const hs=this.pool(side,this.hall(type)).filter(u=>u.queue.length<6);const h=id===null?hs.sort((a,b)=>a.queue.length-b.queue.length)[0]:hs.find(u=>u.id===id);if(!h||this.capacity(side)>=60||!this.pay(side,d.cost))return false;if(side===0)this.started=true;h.queue.push({type,left:d.time});return true}
canPlace(side,type,p){const d=D[type];if(!d?.cost||d.speed||!inside(p,d.r+.2,this.W,this.H))return false;if(side===0&&!visible(this,p))return false;const own=this.pool(side,'hq'),out=this.pool(side,'outpost'),claimed=this.sites&&this.sites.some(s=>s.claimed&&dist(s,p)<=16);if(!(side===0&&claimed)&&!own.some(u=>dist(u,p)<=25)&&!out.some(u=>dist(u,p)<=22))return false;const r=d.r;return !inLane(p,r,this.gates,this.origin)&&!this.list.concat(this.rocks,this.posts||[]).some(v=>dist(v,p)<r+v.r+.7)&&!this.fields.some(v=>dist(v,p)<r+3)&&!(this.sites||[]).some(s=>dist(s,p)<r+2)}
construct(side,type,p){const d=D[type];if(!this.canPlace(side,type,p)||!this.pay(side,d.cost))return false;this.started=true;const u=this.spawn(type,side,p.x,p.z,d.time);for(const v of this.list)if(v.path.length)this.navigate(v,v.path.at(-1));this.updateSupply();if(side===0)this.emit('build',u);return u}
upgradeCost(u){if(!u||u.mobile||u.build||u.hp<=0||u.upLeft||(u.tier||1)>=3)return 0;const base=u.type==='outpost'?D.rig.cost:u.type==='hq'?1200:D[u.type].cost;return Math.round(base*((u.tier||1)===1?.5:.85))}
upgrade(u,side=0){if(!this.war||!u||u.team!==side||!this.list.includes(u))return false;const cost=this.upgradeCost(u);if(!cost||!this.pay(side,cost))return false;u.upLeft=20*(u.tier||1);if(side===0)this.started=true;return true}
advanceTech(u,dt){if(!(u.upLeft>0))return;if((u.upLeft-=dt)>0)return;u.upLeft=0;const tier=(u.tier||1)+1;if(tier>3)return;u.tier=tier;const hp=D[u.type].hp*.4;u.max+=hp;u.hp+=hp;if(u.team===0)this.emit('ready',u)}
energyOf(side){let plus=0,use=0,units=0;for(const u of this.team(side)){const d=D[u.type],n=d.power||0,t=u.tier||1;if(!u.build&&n>0)plus+=n*(t===1?1:t===2?1.5:2);if(n<0)use-=n;if(u.mobile)units++}return{plus,use,units,low:plus<use}}
expand(){const g=this,team=g.team(1),size=g.campaign.size,outposts=g.pool(1,'outpost'),rigs=g.pool(1,'rig'),foe=g.foe;if(!foe)return false;const count=t=>team.filter(u=>u.type===t).length+team.reduce((n,u)=>n+(u.queue||[]).filter(q=>q.type===t).length,0),queuedRig=team.some(u=>(u.queue||[]).some(q=>q.type==='rig')),cap=[25,38,53][g.diff]||25,free=(x,z,r=3.1)=>{if(x<r+.2||z<r+.2||x>g.W-r-.2||z>g.H-r-.2)return false;const p={x,z};if(g.barriers().some(b=>dist(b,p)<r+(b.r||0)+.7)||g.fields.some(f=>dist(f,p)<r+3)||(g.sites||[]).some(s=>dist(s,p)<r+2))return false;return !team.some(u=>!u.mobile&&!u.build&&u.hp>0&&dist(u,p)<r+(u.r||0)+.7)},place=(type,center)=>{for(let r=9;r<=16;r+=3.5)for(let i=0;i<16;i++){const a=i*Math.PI/8,p={x:center.x+Math.cos(a)*r,z:center.z+Math.sin(a)*r};if(g.construct(1,type,p))return true}return false},finished=outposts.filter(o=>!o.build&&o.hp>0);for(const o of finished){if(g.enemyCredits<500)break;if(!count('tower')||!team.some(u=>u.type==='tower'&&dist(u,o)<=22)){if(place('tower',o))return true}if(!team.some(u=>u.type==='bunker'&&dist(u,o)<=22)){if(place('bunker',o))return true}if(g.enemyCredits>=1100&&!team.some(u=>u.type==='factory'&&dist(u,o)<=22)){if(place('factory',o))return true}}if(size<1||size>2||g.aiOrder<9)return false;const target=size===2?2:1;if(count('outpost')>=target)return false;let rig=rigs[0];if(!rig){if(queuedRig||count('rig')>=1||g.capacity(1)>=cap||g.enemyCredits<1100)return false;const factory=g.pool(1,'factory')[0];if(!factory)return false;if(g.enlist(1,'rig',factory.id))return true;if(!g.enlist(1,'rig'))return false;return true}if(rig.path.length)return false;const trip=outposts.length,near=64,far=121,range=trip===0?near:far,facing=Math.atan2(home.z-foe.z,home.x-foe.x);let destination=null;for(let step=0;step<3&&!destination;step++){const offset=step*7;for(let i=0;i<25;i++){const a=facing+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/24,p={x:foe.x+Math.cos(a)*(range+offset),z:foe.z+Math.sin(a)*(range+offset)};if(free(p.x,p.z)) {destination=p;break}}}if(!destination)return false;const d=dist(rig,destination);if(dist(rig,foe)>=(outposts.length?98:45)&&g.canDeploy(rig,1)){if(g.deployBase(rig,1))return true}if(d>5){g.navigate(rig,destination);return false}for(let i=0;i<12;i++){const a=i*Math.PI/6,p={x:destination.x+Math.cos(a)*(4+i%3*2),z:destination.z+Math.sin(a)*(4+i%3*2)};if(free(p.x,p.z,1.38)){g.navigate(rig,p);return false}}return false}
govern(){const g=this,side=1,hq=g.pool(1,'hq')[0];if(!hq){if(g.capacity(1)>=[25,38,53][g.diff])return;for(const t of['rifle','lancer','saboteur','tank','mortar'])if(g.pool(1,g.hall(t)).length&&g.enlist(1,t))return;return}const team=g.team(1),cap=[25,38,53][g.diff]||25,count=t=>team.filter(u=>u.type===t).length+team.reduce((n,u)=>n+(u.queue||[]).filter(q=>q.type===t).length,0),build=t=>{for(let r=8;r<=24;r+=4)for(let a=0;a<16;a++){const x=hq.x+Math.cos(a*Math.PI/8)*r,z=hq.z+Math.sin(a*Math.PI/8)*r;if(x<0||z<0||x>g.W||z>g.H||(Math.abs(z-hq.z)<8&&x<hq.x))continue;if(g.construct(1,t,{x,z}))return true}return false},has=t=>team.some(u=>u.type===t),queued=t=>team.some(u=>(u.queue||[]).some(q=>q.type===t)),power=()=>team.filter(u=>u.type==='power').length+team.reduce((n,u)=>n+(u.queue||[]).filter(q=>q.type==='power').length,0),spare=()=>g.energyOf(1).plus-g.energyOf(1).use,upgrade=t=>{const u=team.find(u=>u.type===t&&(u.tier||1)<3&&!u.build&&!u.upLeft);if(u&&g.upgrade(u,1))return true;return false},train=t=>{const f=g.pool(1,'factory')[0];if(!f)return false;const before=g.capacity(1);if(g.enlist(1,t)&&g.capacity(1)>before){g.aiOrder=(g.aiOrder||0)+1;return true}return false},order=()=>{const n=g.aiOrder||0;return['tank','rifle','lancer','tank','mortar','rifle','tank','saboteur'][n%8]||'rifle'};if(!count('refinery')){build('refinery');return}if(!count('factory')){build('factory');return}if(!count('miner')){g.enlist(1,'miner');return}if(spare()<16&&!team.some(u=>u.type==='power'&&u.build)){build('power');return}if(count('miner')<2){g.enlist(1,'miner');return}if(!count('barracks')){build('barracks');return}if(!count('tower')){build('tower');return}if(count('miner')<3){g.enlist(1,'miner');return}
const n=g.aiOrder||0;if(n>=6&&!has('academy')){build('academy');return}if(n>=9&&g.expand())return;if(g.campaign.size>0&&n>=10&&g.enemyCredits<1100&&g.capacity(1)<cap&&count('rig')===0&&count('outpost')<(g.campaign.size===2&&n>=19?2:1))return;if(n>=6&&count('tower')<2){if(build('tower'))return;}if(n>=8&&!count('bunker')){if(build('bunker'))return;}if(n>=13&&count('factory')<2){if(build('factory'))return;}if(n>=15&&count('miner')<4){if(g.enlist(1,'miner'))return;}if(g.capacity(1)<cap){let t=order();if(t==='saboteur'&&!g.pool(1,'academy').length)t='rifle';if(train(t))return;}
if(g.enemyCredits>=240){if(upgrade('power'))return}if(g.enemyCredits>=600){if(upgrade('factory'))return}if(g.enemyCredits>=320){if(upgrade('tower'))return}if(g.enemyCredits>=480){if(upgrade('refinery'))return}if(upgrade('barracks'))return}
thinkRival(dt){
 const g=this,now=g.time;if(now<(g.aiNext||0))return;g.aiNext=now+[6,4,2.7][g.diff];g.govern();const ai=g.team(1),foes=g.team(0),base=g.foe;
 const military=ai.filter(u=>D[u.type]?.range&&u.mobile!==false&&u.hp>D[u.type].hp*.35);
 const threats=foes.filter(u=>u.mobile!==false&&dist(u,base)<24);
 for(const u of military){
  const near=threats.filter(v=>dist(u,v)<30).sort((a,b)=>dist(u,a)-dist(u,b))[0];
  if(near){u.order='attack';if(dist(u,near)>D[u.type].range*(g.storm?.84:1)+near.r&&(!u.path.length||dist(u.path.at(-1),near)>5))g.navigate(u,near);continue}
  const local=foes.filter(v=>dist(v,base)<30&&dist(u,v)<24).sort((a,b)=>dist(u,a)-dist(u,b))[0];
  if(local&&dist(u,base)<28){u.order='attack';if(dist(u,local)>D[u.type].range*(g.storm?.84:1)+local.r&&(!u.path.length||dist(u.path.at(-1),local)>5))g.navigate(u,local)}
 }
 const first=[230,360,480][g.campaign.size]+[85,30,0][g.diff];
 if(now<first)return;
 if(!g.nextPush)g.nextPush=first;
 if(now<g.nextPush)return;
 const cap=Math.min(20,[5,8,12][g.diff]+2*(g.aiWave||0));
 const sorted=military.filter(u=>dist(u,base)<45||g.pool(1,'outpost').some(o=>dist(o,u)<=24)).sort((a,b)=>dist(a,base)-dist(b,base));
 const reserve=sorted.slice(0,3+Math.min(3,g.diff));
 const wave=sorted.filter(u=>!reserve.includes(u)).slice(0,cap);
 if(wave.length<4||threats.length)return;
 g.nextPush=now+[180,145,120][g.diff];
 g.aiWave=(g.aiWave||0)+1;
for(const u of wave){
 u.order='attack';
 const i=wave.indexOf(u),a=(i/wave.length)*Math.PI*2,r=2+(i%3)*2;
 const p={x:home.x+Math.cos(a)*r,z:home.z+Math.sin(a)*r};
 const secondAttack=g.aiWave%2===0&&g.diff>0;
 const pincer=secondAttack&&i%3===0;
 if(pincer){
  const side=(i%2?1:-1),away=25+(i%4)*2.3;
  const q={x:home.x+(i%4-1.5)*3,z:home.z+side*24};
  const d=Math.hypot(q.x-home.x,q.z-home.z)||1;
  p.x=home.x+(q.x-home.x)/d*away;
  p.z=home.z+(q.z-home.z)/d*away;
 }
 g.navigate(u,p);
 if(pincer&&u.path.length){
  const start=u.path.at(-1);
  const goal=pincer?{x:home.x,z:home.z+Math.sign(p.z-home.z)*8}:p;
  const leg=route(start,goal,g.barriers(),u.r+.1,g.W,g.H);
  if(leg&&leg.length)u.path.push(...leg);
 }
}
 g.emit('alarm',g.foe);
}
 spawn(type,team,x,z,build=0){
  const d=D[type],hp=d.hp*(team===1&&!this.war?[.78,1,1.065][this.diff]:1)
  const u={id:++this.id,type,team,x,z,r:d.r,hp,max:hp,mobile:!!d.speed,yaw:team?2.45:-2.85,aim:team?2.45:-2.85,
   tier:1,path:[],queue:[],build,load:0,cargo:0,progress:0,wait:0,tag:null,role:'',order:'idle',timer:0}
  this.list.push(u);return u
 }
 updateSupply(){
  if(this.war){
   const {plus,use,units,low}=this.energyOf(0)
   this.energy=plus;this.used=use;this.units=units;this.low=low;this.enemyLow=this.energyOf(1).low
   return
  }
  let plus=0,use=0,units=0
  for(const u of this.team()){
    const n=D[u.type].power||0
    if(!u.build&&n>0)plus+=n
    if(n<0)use-=n
    if(u.mobile)units++
  }
  this.energy=plus;this.used=use;this.low=plus<use;this.units=units
 }
 barriers(){return this.rocks.concat(this.posts||[],this.list.filter(v=>!v.mobile&&v.hp>0))}
 allowed(type,p){
 if(this.war)return this.canPlace(0,type,p)
 const r=D[type].r
 const claimed=this.sites&&this.sites.some(s=>s.claimed&&dist(s,p)<=16)
 return inside(p,r+.2,this.W,this.H)&&!inLane(p,r,this.gates,this.origin)&&
  (this.own('hq').some(v=>dist(v,p)<=25)||claimed||this.own('outpost').some(v=>dist(v,p)<=22))&&
  !this.list.concat(this.rocks,this.posts||[]).some(v=>dist(v,p)<r+v.r+.7)&&
  !this.fields.some(v=>dist(v,p)<r+3)&&
  !(this.sites||[]).some(s=>dist(s,p)<r+2)&&
  visible(this,p)
 }
canDeploy(u,side=0){if(side===1&&!this.war)return false;if(!u||u.type!=='rig'||u.team!==side||u.hp<=0||u.build||!u.mobile||!this.list.includes(u))return false;const p={x:u.x,z:u.z},r=D.outpost.r;return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=r+.2&&p.z>=r+.2&&p.x<=this.W-r-.2&&p.z<=this.H-r-.2&&(!u.path||!u.path.length)&&!u.follow&&!u.target&&u.order!=='harvest'&&!inLane(p,r,this.gates,this.origin)&&!this.list.concat(this.rocks,this.posts||[]).some(v=>v!==u&&dist(v,p)<r+v.r+.7)&&!this.fields.some(v=>dist(v,p)<r+3)&&!(this.sites||[]).some(s=>dist(s,p)<r+2)&&!this.list.some(v=>v!==u&&v.team===1-side&&v.hp>0&&dist(v,p)<10)&&!this.list.some(v=>v!==u&&v.team===side&&v.hp>0&&(v.type==='hq'||v.type==='outpost')&&dist(v,p)<15)}
deployBase(u,side=0){if(!this.canDeploy(u,side))return false;const i=this.list.indexOf(u);if(i<0)return false;this.list.splice(i,1);const b=this.spawn('outpost',side,u.x,u.z,D.outpost.time);for(const v of this.list)if(v.path.length)this.navigate(v,v.path.at(-1));this.updateSupply();this.started=true;if(side===0)this.emit('build',b);return b}
 build(type,p){
  if(this.war)return this.construct(0,type,p)
  const d=D[type]
  if(!this.allowed(type,p)||this.credits<d.cost||d.speed||!d.cost||type==='outpost')return false
  this.started=true;this.credits-=d.cost
  const site=this.spawn(type,0,p.x,p.z,d.time)
  for(const u of this.list)if(u.path.length)this.navigate(u,u.path.at(-1))
  this.updateSupply();this.emit('build',site)
  return site
 }
 produce(type,factoryId=null){
  if(this.war)return this.enlist(0,type,factoryId)
  const d=D[type]
  const factories=this.own('factory').filter(v=>v.hp>0)
  let f=factoryId===null?factories.sort((a,b)=>a.queue.length-b.queue.length)[0]:factories.find(v=>v.id===factoryId)
  if(!d.speed||!d.cost||!f||f.queue.length>=6||this.credits<d.cost||this.units+this.own('factory').reduce((s,v)=>s+v.queue.length,0)>=36)return false
  this.started=true;this.credits-=d.cost;f.queue.push({type,left:d.time});return true
 }
 cancel(f,i){
  const q=f.queue.splice(i,1)[0]
  if(q)this.credits+=D[q.type].cost
 }
 navigate(u,p){
  u.path=route(u,p,this.barriers(),u.r+.1,this.W,this.H)
  u.wait=1.6
 }
 command(units,p,mode='move',target=null){
  if(mode==='focus'&&target?.team===1&&!visible(this,target)&&target.mobile){mode='attack';target=null}
  if(!units.some(u=>u.type!=='tanker'&&!u.team&&u.hp>0))return
  this.started=true
  const mobiles=units.filter(u=>u.mobile&&!u.team&&u.hp>0&&u.type!=='tanker')
  const slots=arrange(mobiles,p,this.shape,this.W,this.H)
  mobiles.forEach((u,i)=>{
   if(u.rejoin)delete u.rejoin
   u.tag=target?.id??null;u.wait=0;u.marker=null;u.stall=0;u.order=mode;u.path=[]
   if(u.type==='miner'){
    if(mode==='harvest'){u.order='idle';u.field=target.id;u.timer=0}
    else if(target?.type==='refinery'||mode==='return'){u.order='idle';u.timer=0;u.returning=u.cargo>0}
    else{u.order='move';u.field=null;this.navigate(u,slots[i])}
   }else if(mode!=='focus'){u.order=mode==='harvest'?'attack':mode;this.navigate(u,slots[i])}
  })
  for(const f of units.filter(v=>v.type==='factory'))f.rally={x:p.x,z:p.z}
  this.emit('order',p)
 }
 stop(units){for(const u of units){if(u.type==='tanker')continue;delete u.rejoin;u.order='guard';u.path=[];u.moving=false;u.tag=null;u.role='';u.wait=0}}
 repair(u){
  const n=Math.min(u.max-u.hp,Math.floor(this.credits)*3,450)
  if(n<=0||u.team||u.build||u.type==='tanker')return false
  this.credits-=Math.ceil(n/3);u.hp+=n;this.emit('build',u);return true
 }
 pulse(p){
  if(this.cooldown>0||this.low||!this.team().some(u=>dist(u,p)<24))return false
  this.started=true;this.cooldown=55;this.emit('pulse',p)
  for(const v of this.team(1))if(dist(v,p)<8+v.r){v.hp-=v.mobile?175:110;v.load+=3.5}
  return true
 }
 walk(u,dt){
  u.moving=false
  if(!u.path.length)return
  const p=u.path[0],ds=dist(p,u),step=Math.min(ds,D[u.type].speed*dt*(this.storm?.79:1))
  if(ds>.001){
    u.yaw=Math.atan2(p.x-u.x,p.z-u.z)
    u.x+=Math.sin(u.yaw)*step;u.z+=Math.cos(u.yaw)*step;u.moving=true
  }
  if(ds<=step+.02)u.path.shift()
 }
 mine(u,dt){
  if(u.order==='guard'){u.moving=false;return}
  if(u.order==='move'){
    this.walk(u,dt)
    if(!u.path.length)u.order='idle'
    return
  }
  let f=this.fields.find(v=>v.id===u.field&&v.ore>0)
  if(!f){f=nearest(u,this.fields.filter(v=>v.ore>0));u.field=f?.id}
  const unload=u.cargo>=160||(!f&&u.cargo>0)||(u.returning&&u.cargo>0)
  const v=unload?nearest(u,this.team(u.team).filter(b=>b.type==='refinery'&&!b.build)):f
  if(!v){u.moving=false;return}
  if(dist(v,u)<(unload?v.r+u.r+1.35:3.55)){
    u.path=[];u.moving=false;u.yaw=Math.atan2(v.x-u.x,v.z-u.z)
    if(unload){
      const payout=u.cargo*(1+.2*((v.tier||1)-1))
      if(u.team===0){this.credits+=payout;this.ore+=u.cargo;this.emit('mined',{...u,amount:u.cargo})}else{this.enemyCredits+=payout;this.enemyOre+=u.cargo}
      u.cargo=0;u.returning=false
    }else{
      const n=Math.min(f.ore,160-u.cargo,dt*22*((u.team===1?this.enemyLow:this.low)?.55:1))
      f.ore-=n;u.cargo+=n
      if(f.ore<=0)u.cargo=Math.ceil(u.cargo)
    }
  }else{
    if(!u.path.length&&u.wait<=0)this.navigate(u,v)
    this.walk(u,dt)
  }
 }
 deploy(f,type){
  for(let n=0;n<40;n++){
    const a=2.4+n*2.4,r=f.r+D[type].r+1+Math.floor(n/10)*1.6
    const p={x:f.x+Math.sin(a)*r,z:f.z+Math.cos(a)*r}
    if(inside(p,2,this.W,this.H)&&!this.list.concat(this.rocks,this.posts||[]).some(u=>dist(u,p)<D[type].r+u.r+.1)){
      const u=this.spawn(type,f.team,p.x,p.z)
      if(f.rally&&type!=='miner')this.command([u],f.rally,'attack')
      return u
    }
  }
 }
 sendRaid(){
  const f=this.team(1).find(v=>v.type==='factory')||this.team(1).find(v=>v.type==='hq')
  if(!f)return
  const wave=++this.wave
  let types=raid(this.level,wave,this.diff)
  if(f.type!=='factory')types=types.slice(0,2)
  for(const type of types){
    const u=this.deploy(f,type)
    if(u)u.role=type==='mortar'?'siege':wave%2?'rush':'flank'
  }
  this.emit('alarm',f)
 }

 service(u,dt){
  this.walk(u,dt)
  if(!u.path.length&&u.order!=='escort')u.order='idle'
  u.repairing=null
  if(u.moving)return
  const nearby=this.team(u.team).filter(v=>v.type!=='service'&&v.hp<v.max&&!v.build&&dist(v,u)<=6.4+v.r)
  const target=nearby.sort((a,b)=>a.hp/a.max-b.hp/b.max)[0]
  if(target){
    u.repairing=target.id
    u.yaw=Math.atan2(u.x-target.x,u.z-target.z)
    target.hp=Math.min(target.max,target.hp+dt*14)
  }
 }
 fight(u,dt,others){
  const d=D[u.type]
  if(!d.range||u.build)return
  u.load=Math.max(0,u.load-dt)
  const reach=d.range*(this.storm?.84:1)
  let focus=u.order==='focus'?this.get(u.tag):null
  if(u.order==='focus'&&focus&&focus.team===1&&focus.mobile&&!visible(this,focus))focus=null
  if(!focus&&u.order==='focus'){
    u.order=u.rejoin?'escort':'idle';u.path=[];u.tag=null
    if(u.rejoin){delete u.rejoin;this.formationTick=0}
  }
  let v=focus||nearest(u,others.filter(v=>v.hp>0&&dist(v,u)<=reach+v.r))
  const canFire=v&&dist(v,u)<=reach+v.r
  if(canFire){
    u.aim=Math.atan2(v.x-u.x,v.z-u.z)
    if(!u.load){
      const seconds=dist(v,u)/(u.type==='mortar'?18:50)+.06
      const bonus=u.type==='rifle'?(v.type==='scout'||v.type==='lancer'?1.35:(v.type==='tank'||v.mobile===false?.35:1)):u.type==='lancer'?(v.type==='tank'?1.65:v.type==='rifle'?.26:1):1
      this.bullets.push({id:++this.id,x:u.x,z:u.z,to:v.id,tx:v.x,tz:v.z,life:seconds,duration:seconds,
        team:u.team,type:u.type,damage:d.damage*bonus*(u.type==='saboteur'?(v.mobile?.65:4):1)*(1+.3*((u.tier||1)-1))})
      u.load=d.reload*(((u.team===1?this.enemyLow:this.low)&&!u.mobile)?2.4:1)
      this.emit(u.type==='mortar'||u.type==='lancer'?'missile':u.type==='rifle'?'rifle':'shot',u)
    }
  }else if(!u.mobile)return
  if(!u.mobile)return
  if(canFire&&u.order!=='move'){
    u.moving=false
    return
  }
  if(!canFire&&(focus||u.role)&&u.wait<=0){
    const t=focus||(u.role==='hunter'?this.get(this.tanker):raidGoal(u,others,u.role))
    if(t&&(!u.path.length||t.id!==u.last||dist(t,u.path.at(-1))>t.r+4)){
      this.navigate(u,t);u.last=t.id
    }
  }
  this.walk(u,dt)
  if(!u.path.length&&u.order==='move')u.order='idle'
  if(!canFire&&u.moving)u.aim=u.yaw
 }
 collisions(){
  const blocks=this.barriers(),units=this.list.filter(u=>u.mobile)
  for(let i=0;i<units.length;i++){
    const u=units[i]
    for(let j=0;j<i;j++){
      const v=units[j],r=(u.r+v.r)*.99,l=dist(u,v)
      if(l>=r)continue
      const x=l?(u.x-v.x)/l:1,z=l?(u.z-v.z)/l:0,depth=(r-l)*.42
      const a=u.type==='tanker'?0:v.type==='tanker'?2:1
      u.x+=x*depth*a;u.z+=z*depth*a;v.x-=x*depth*(2-a);v.z-=z*depth*(2-a)
    }
  }
  for(const u of units){
    for(const v of blocks){
      const r=u.r+v.r,l=dist(u,v)
      if(l<r){
        const a=Math.atan2(u.x-v.x,u.z-v.z)
        u.x=v.x+Math.sin(a)*r;u.z=v.z+Math.cos(a)*r
      }
    }
    u.x=limit(u.x,u.r,this.W-u.r);u.z=limit(u.z,u.r,this.H-u.r)
    if(u.path.length&&u.moving){
      u.stall=(u.stall||0)+1
      if(u.stall>40){
        if(u.marker&&dist(u.marker,u)<.75){
          if(dist(u,u.path.at(-1))<3.6&&!['miner','tanker'].includes(u.type))u.path=[]
          else this.navigate(u,u.path.at(-1))
        }
        u.marker={x:u.x,z:u.z};u.stall=0
      }
    }
  }
 }
 step(dt){
  if(!this.started||this.over)return
  this.time+=dt;this.cooldown=Math.max(0,this.cooldown-dt)
tickSites(this, dt);
  const storm=this.level===3?this.time%72>44:this.time%145>120
  if(storm!==this.storm){this.storm=storm;this.emit(storm?'storm':'clear',home)}
  if(this.war)this.thinkRival(dt)
  else if(this.time>=this.next){
    this.sendRaid();this.next=this.time+[0,94,90,54,78,130][this.level]+(this.diff===0?15:this.diff===2?-14:0);this.warn=false
  }else if(!this.warn&&this.next-this.time<=10){this.warn=true;this.emit('warn',this.foe)}
  this.updateSupply()
  if(this.level===5)updateConvoy(this,dt)
  const teams=[this.team(0),this.team(1)]
  for(const u of this.list.slice()){
    u.wait=Math.max(0,u.wait-dt)
    if(u.team===2){
      if(u.progress<1){
        const friendly=teams[0].filter(v=>v.mobile&&D[v.type].range&&dist(u,v)<7.8)
        const enemy=teams[1].some(v=>v.mobile&&D[v.type].range&&dist(u,v)<7.8)
        if(friendly.length>0&&!enemy){
          const rate=friendly.some(v=>v.type==='rifle')?1/4:1/8
          u.progress=limit(u.progress+dt*rate,0,1)
          if(u.progress===1){this.emit('capture',u);this.credits+=300}
        }
      }
      continue
    }
    if(u.build>0){
      u.build=Math.max(0,u.build-dt)
      if(!u.build&&u.team===0)this.emit('ready',u);
      continue
    }
    if(this.war)this.advanceTech(u,dt)
    if(u.queue.length){
      const q=u.queue[0]
      q.left=Math.max(0,q.left-dt*((1+.20*((u.tier||1)-1)) * ((u.team===1?this.enemyLow:this.low)?.45:1)))
      if(!q.left){
        const v=this.deploy(u,q.type)
        if(v){u.queue.shift();if(u.team===0)this.emit('ready',v)}
      }
    }
    if(u.type==='tanker')continue
    if(u.type==='rig'){this.walk(u,dt);if(!u.path.length)u.order='idle'}
    else if(u.type==='miner')this.mine(u,dt)
    else if(u.type==='service')this.service(u,dt)
    else this.fight(u,dt,teams[1-u.team])
  }
  this.collisions()
  this.bullets=this.bullets.filter(b=>{
    b.life-=dt
    const u=this.get(b.to)
    if(u){b.tx=u.x;b.tz=u.z}
    if(b.life>0)return true
    if(u)u.hp-=b.damage
    if(b.type==='mortar')for(const v of teams[1-b.team])if(v!==u&&dist({x:b.tx,z:b.tz},v)<3.7)v.hp-=b.damage*.48
    this.emit('hit',{x:b.tx,z:b.tz});return false
  })
  this.list=this.list.filter(u=>{
    if(u.hp>0)return true
    if(u.team===1)this.kills++
    else this.lost++
    this.emit('explosion',u);return false
  })
  // Each headquarters supplies emergency funds when no collection route remains.
  if(!this.war&&(!this.own('miner').length||!this.own('refinery').length||this.fields.every(f=>!f.ore))&&this.credits<600)this.credits+=dt*6
if(this.war){this.sustain(0,dt);this.sustain(1,dt)}
  scan(this)
  const won=this.war?this.winWar():this.bonusMet()&&[false,this.ore>=4800&&this.own('tower').length>=2,
    this.team(2).filter(u=>u.progress>=1).length===3&&this.sites.filter(s=>s.claimed).length>=2,this.time>=360,
    this.team(1).filter(u=>u.jammer).length===0&&!this.team(1).some(u=>u.type==='hq'),
    this.gate===this.gates?.length][this.level]
  const lost=!this.own('hq').length||(this.level===5&&!this.get(this.tanker))
  if(lost||won){
    this.over=lost?'defeat':'victory';this.emit(this.over,home)
  }else if(this.checkpointPending){
    this.checkpointPending=false;this.emit('checkpoint',this.get(this.tanker))
  }
 }
 snapshot(){return JSON.parse(JSON.stringify(this))}
 static restore(raw) {
  const g = Object.assign(Object.create(Game.prototype), raw);
  if (g.W===undefined) g.W=216;
  if (g.H===undefined) g.H=156;
  if (!g.foe) g.foe=foe;
  if (!g.sites) initSites(g);
  scan(g,true);
  return g;
}
}
