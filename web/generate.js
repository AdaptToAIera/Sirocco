import {pylons,inLane} from './convoy.js';

export function generate(g,config){
 const seed=Number.isFinite(Number(config.seed))?Math.max(1,Math.min(999999,Math.floor(Number(config.seed)))):1,size=Number.isFinite(Number(config.size))?Math.max(0,Math.min(2,Math.floor(Number(config.size)))):0,terrain=Math.max(0,Math.min(2,Math.floor(Number(config.terrain)||0))),bonus=config.single===true?(Number.isFinite(Number(config.bonus))?Math.max(0,Math.min(2,Math.floor(Number(config.bonus)))):0):0;
 let s=(seed^(g.level*7919)^(g.north?104729:0)^(size*15485863)^(terrain*32452843))>>>0;
 const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 const range=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const W=[216,288,396][size],H=[156,208,286][size],level=g.level;
 g.campaign={seed,size,...(terrain?{terrain}:{}),...(config.single===true?{single:true,bonus}:{})};g.W=W;g.H=H;g.foe={x:W-32+range(-4,4),z:config.war&&size>=1?H-55+range(0,24):clamp(range(28,H*.27),29,H*.27)};
 const home={x:30,z:65},foe=g.foe,dx=foe.x-184,dz=foe.z-35;
 const units=g.list,main=units.filter(u=>u.team===1&&u.x>=165);
 for(const u of main){u.x+=dx;u.z+=dz}
 const near=(a,b,r)=>Math.hypot(a.x-b.x,a.z-b.z)<r;
 const inBounds=(p,r=0)=>p.x>r&&p.z>r&&p.x<W-r&&p.z<H-r;
 const clear=(p,r,list,pad=0)=>list.every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=r+(q.r||0)+pad);
 const lane=(p,r)=>inLane(p,r,g.gates,g.origin);
 const homeClear=p=>Math.hypot(p.x-home.x,p.z-home.z)>27;
 const foeClear=p=>Math.hypot(p.x-foe.x,p.z-foe.z)>22;
 const baseClear=p=>homeClear(p)&&foeClear(p)&&inBounds(p,3);
 const shift=(u,x,z)=>{u.x=x;u.z=z};
 const relays=units.filter(u=>u.team===2);
 if(level===2){
  const originals=[{x:64,z:31},{x:96,z:118},{x:149,z:75}];
  const targets=[{x:W*.29+range(-W*.035,W*.035),z:H*.20+range(-H*.035,H*.035)},{x:W*.52+range(-W*.04,W*.04),z:H*.76+range(-H*.035,H*.035)},{x:W*.76+range(-W*.035,W*.035),z:H*.43+range(-H*.04,H*.04)}];
  for(let i=0;i<3;i++){
   const a=originals[i],b=targets[i],sx=b.x-a.x,sz=b.z-a.z;
   shift(relays[i],b.x,b.z);
   for(const u of units)if(u.team===1&&Math.hypot(u.x-a.x,u.z-a.z)<18){u.x+=sx;u.z+=sz}
  }
 }
 if(level===4){
  const jams=units.filter(u=>u.team===1&&u.jammer),old=[{x:96,z:46},{x:134,z:112}];
  const targets=[{x:W*.30+range(-4,4),z:H*.25+range(-4,4)},{x:W*.73+range(-4,4),z:H*.72+range(-4,4)}];
  for(let i=0;i<jams.length;i++){
   const a=old[i],b=targets[i],sx=b.x-a.x,sz=b.z-a.z;
   for(const u of units)if(u.team===1&&Math.hypot(u.x-a.x,u.z-a.z)<12){u.x+=sx;u.z+=sz}
   shift(jams[i],b.x,b.z);
  }
 }
 if(level===5){
  const north=!!g.north,origin={x:31,z:north?51:75};
  g.origin=origin;
  const gates=[],count=6;
  for(let i=0;i<count;i++){
   const t=i/(count-1),x=60+(W-16-60)*t;
   const zs=north?[.20,.23,.38,.62,.7,.79]:[.68,.73,.68,.83,.76,.82];let z=H*zs[i];
   z+=Math.sin(t*Math.PI*2+(north?0:1.4))*H*.075+range(-H*.025,H*.025);
   if(i===count-1)z=H*.88;
   gates.push({x:clamp(x,45,W-12),z:clamp(z,18,H-18)});
  }
  g.gates=gates;
  g.posts=pylons(gates,origin);
  g.ambush=[];
  for(let i=0;i<5;i++){
   const a=gates[i],b=gates[i+1],vx=b.x-a.x,vz=b.z-a.z,len=Math.hypot(vx,vz)||1;
   const side=(i%2?1:-1)*(north?1:-1),d=range(14,19);
   g.ambush.push([clamp(a.x-vz/len*d*side+range(-2,2),8,W-8),clamp(a.z+vx/len*d*side+range(-2,2),8,H-8)]);
  }
 }
 const rocks=[],fields=[],sites=[],blockers=[];
 const siteRadius=2.5,siteGap=12;
 const siteRegions=config.war&&size>=1?[{x:W*.45,z:H*.53},{x:W*.70,z:H*.70}]:[{x:W*.48,z:H*.48},{x:W*.72,z:H*.58}];
 const siteValid=(p,nearHome)=>{
  if(!inBounds(p,siteRadius+1)||!homeClear(p)||!foeClear(p))return false;
  if(nearHome){const d=Math.hypot(p.x-home.x,p.z-home.z);if(d<28||d>45)return false}
  if(!clear(p,siteRadius,blockers,2)||!clear(p,siteRadius,units,2)||!clear(p,siteRadius,fields,2)||!clear(p,siteRadius,sites,siteGap-siteRadius*2)||!clear(p,siteRadius,relays,2))return false;
  if(g.gates&&(lane(p,siteRadius+7+2)||g.gates.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<siteRadius+7+2)))return false;
  if(g.ambush&&g.ambush.some(a=>Math.hypot(p.x-a[0],p.z-a[1])<siteRadius+5+2))return false;
  return true;
 };
 const siteFallback=(i)=>{
  const nearHome=i<2;
  const region=nearHome?{x:home.x+36,z:home.z}:siteRegions[i-2];
  const candidates=[];
  for(let ring=0;ring<7;ring++){
   const radius=nearHome?28+ring*2.5:8+ring*9;
   const count=nearHome?16:12;
   for(let j=0;j<count;j++){
    const a=j/count*Math.PI*2+(i*.73+ring*.19);
    candidates.push({x:clamp(region.x+Math.cos(a)*radius,12,W-12),z:clamp(region.z+Math.sin(a)*radius,12,H-12)});
   }
  }
  for(const p of candidates)if(siteValid(p,nearHome))return p;
  for(let k=0;k<240;k++){
   const p=nearHome?{x:range(12,W-12),z:range(12,H-12)}:{x:clamp(region.x+range(-W*.18,W*.18),12,W-12),z:clamp(region.z+range(-H*.18,H*.18),12,H-12)};
   if(siteValid(p,nearHome))return p;
  }
  return null;
 };
 for(let i=0;i<4;i++){
  let p=null;
  for(let k=0;k<240&&!p;k++){
   let q;
   if(i<2){
    const a=range(0,Math.PI*2),d=range(28,45);
    q={x:home.x+Math.cos(a)*d,z:home.z+Math.sin(a)*d};
   }else{
    const r=siteRegions[i-2];
    q={x:r.x+range(-W*.09,W*.09),z:r.z+range(-H*.09,H*.09)};
   }
   q.x=clamp(q.x,12,W-12);q.z=clamp(q.z,12,H-12);
   if(siteValid(q,i<2))p=q;
  }
  if(!p)p=siteFallback(i);
  if(!p){
   const grid=[];
   for(let z=12;z<=H-12;z+=8)for(let x=12;x<=W-12;x+=8)grid.push({x,z});
   for(const q of grid)if(siteValid(q,i<2)){p=q;break}
  }
  if(!p){
   const a=i*Math.PI*.5+.35,d=i<2?36:Math.min(W,H)*.22;
   const r=i<2?home:siteRegions[i-2];
   p={x:clamp(r.x+Math.cos(a)*d,12,W-12),z:clamp(r.z+Math.sin(a)*d,12,H-12)};
  }
  sites.push({x:p.x,z:p.z,kind:(i+level)%2?'spring':'salvage',progress:0,claimed:false,contested:false});
 }
 const fieldCount=[11,16,23][size]+(terrain===1?4:0);
 const fixed=[{x:48,z:67},{x:20,z:50}];
 const fieldValid=(p)=>{
  if(!inBounds(p,3.2)||!homeClear(p)||!foeClear(p))return false;
  if(!clear(p,2.2,blockers,1.2)||!clear(p,2.2,units,1.2)||!clear(p,2.2,fields,1.2)||!clear(p,2.2,sites,1.2))return false;
  if(g.gates&&(lane(p,2.2+7+1.2)||g.gates.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<2.2+7+1.2)))return false;
  if(g.ambush&&g.ambush.some(a=>Math.hypot(p.x-a[0],p.z-a[1])<2.2+5+1.2))return false;
  return true;
 };
 for(let i=0;i<fieldCount;i++){
  let p=i<2?fixed[i]:null;
  if(!p){
   for(let k=0;k<180&&!p;k++){
    const q={x:range(10,W-10),z:range(10,H-10)};
    if(fieldValid(q))p=q;
   }
   if(!p){
    const grid=[];
    for(let z=10;z<=H-10;z+=9)for(let x=10;x<=W-10;x+=9)grid.push({x,z});
    for(const q of grid)if(fieldValid(q)){p=q;break}
   }
  }
  if(!p)p={x:clamp(12+(i*37)%Math.max(20,W-24),10,W-10),z:clamp(12+(i*53)%Math.max(20,H-24),10,H-10)};
  fields.push({id:i,x:p.x,z:p.z,ore:terrain===1?7200:5400});
 }
 const rockCount=Math.round([26,48,77][size]*(terrain===1?0.65:terrain===2?1.28:1)),rockR=()=>range(2.4,terrain===1?4.4:5.5);
 const rockValid=(p,r,pad=5.2)=>{
  if(!inBounds(p,r+1))return false;
  if(Math.hypot(p.x-home.x,p.z-home.z)<r+27||Math.hypot(p.x-foe.x,p.z-foe.z)<r+22)return false;
  if(!clear(p,r,blockers,pad)||!clear(p,r,units,4)||!clear(p,r,fields,6)||!clear(p,r,sites,7))return false;
  if(g.gates&&(lane(p,r+7)||g.gates.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<r+7)))return false;
  if(g.ambush&&g.ambush.some(a=>Math.hypot(p.x-a[0],p.z-a[1])<r+5+1.2))return false;
  return true;
 };
 const addRock=(p,r)=>{
  const q={x:p.x,z:p.z,r};
  rocks.push(q);blockers.push(q);return true;
 };
 const ridgeRock=(cx,cz,a,d,r)=>{
  const p={x:clamp(cx+Math.cos(a)*d,8,W-8),z:clamp(cz+Math.sin(a)*d,8,H-8)};
  return rockValid(p,r)&&addRock(p,r);
 };
 const ridgeCount=(level===3?7:level===4?5:4)+(terrain===2?3:0);
 for(let i=0;i<ridgeCount;i++){
  const cx=range(W*.2,W*.8),cz=range(H*.2,H*.8);
  const turns=level===3?Math.PI*1.35:level===4?Math.PI*.8:Math.PI*1.1;
  const start=range(0,Math.PI*2),steps=level===3?9:level===4?7:8;
  for(let j=0;j<steps;j++){
   const t=j/(steps-1),a=start+t*turns+i*.37;
   const d=(level===4?10+t*24:12+Math.sin(t*Math.PI)*18)+range(-2,2);
   const r=rockR();
   if(rnd()>(level===3?.18:.08))ridgeRock(cx,cz,a,d,r);
   if(terrain===2&&i>=ridgeCount-3&&j%2===0){const rr=rockR();ridgeRock(cx,cz,a+Math.PI*.5,d+range(5,9),rr)}
  }
 }
 let guard=0;
 while(rocks.length<rockCount&&guard++<rockCount*180){
  const r=rockR(),p={x:range(r+2,W-r-2),z:range(r+2,H-r-2)};
  if(rockValid(p,r))addRock(p,r);
 }

 g.rocks=rocks;g.fields=fields;g.sites=sites;
 if(level===1&&g.diff<=1){
  const tank=units.find(u=>u.team===0&&u.x===29&&u.z===57),scout=units.find(u=>u.team===0&&u.x===33&&u.z===56);
  if(tank){const p={x:48,z:74};if(clear(p,tank.r,units.filter(u=>u!==tank),.7)&&clear(p,tank.r,rocks,.7)&&clear(p,tank.r,fields,3)&&clear(p,tank.r,sites,2))shift(tank,p.x,p.z)}
  if(scout){const p={x:51,z:71};if(clear(p,scout.r,units.filter(u=>u!==scout),.7)&&clear(p,scout.r,rocks,.7)&&clear(p,scout.r,fields,3)&&clear(p,scout.r,sites,2))shift(scout,p.x,p.z)}
 }
 return g;
}
