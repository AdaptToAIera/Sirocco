import assert from 'node:assert/strict';
import {Game,dist} from '../web/sim.js';
import {scan,visible,known} from '../web/fog.js';
import {route} from '../web/route.js';
const counts={maps:0,spawn:0,overlap:0,sites:0,reach:0,vision:0,restore:0}, fails=[];
const fail=(level,size,seed,msg,a,b)=>{if(fails.length<8)fails.push({level,size,seed,msg,a,b});};
const check=(ok,level,size,seed,msg,a,b)=>{if(!ok)fail(level,size,seed,msg,a,b);};
const near=(a,b)=>a&&dist(a,b)<=(b.r||0)+4;
for(let size=0;size<3;size++)for(let seed=1;seed<=8;seed++)for(let level=1;level<=6;level++){
 const northLevel=level===6, L=northLevel?5:level, g=new Game(L,1,northLevel,{seed,size});
 const again=new Game(L,1,northLevel,{seed,size});
 check(JSON.stringify(g.list)===JSON.stringify(again.list)&&JSON.stringify(g.rocks)===JSON.stringify(again.rocks)&&JSON.stringify(g.posts)===JSON.stringify(again.posts),L,size,seed,'map',g.list,again.list); counts.maps++;
 for(const p of g.list)check(p.x>=0&&p.x<=g.W&&p.z>=0&&p.z<=g.H,L,size,seed,'spawn',p); counts.spawn++;
 const all=[...g.list,...g.rocks,...(g.posts||[])];
 for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)check(dist(all[i],all[j])>=all[i].r+all[j].r,L,size,seed,'overlap',all[i],all[j]); counts.overlap++;
 check(g.sites.length===4,L,size,seed,'sites',g.sites); counts.sites++;
 const tank=g.own('tank')[0], targets=[...g.sites,...g.fields,...g.team(2),...g.team(1).filter(o=>o.type==='hq'||o.jammer)];
 for(const t of targets){const p=route(tank,t,g.barriers(),1.15,g.W,g.H);check(p&&near(p.at(-1),t),L,size,seed,'reach',tank,t,p?.at(-1));} counts.reach++;
}
for(let seed=1;seed<=8;seed++){
 let g=new Game(1,1,false,{seed,size:1}), enemy=g.team(1).find(o=>o.type==='hq'), scout=g.own('scout')[0];
 check(!visible(g,enemy),1,1,seed,'initial vision',scout,enemy);
 scout.x=enemy.x+enemy.r+scout.r+1;scout.z=enemy.z;scan(g,true);
 check(visible(g,enemy)&&known(g,enemy),1,1,seed,'adjacent vision',scout,enemy);counts.vision++;
 scout.x=0;scout.z=0;scan(g,true);
 check(known(g,enemy)&&!visible(g,enemy),1,1,seed,'retreat vision',scout,enemy);counts.vision++;
 const snap=g.snapshot(), restored=Game.restore(snap);
 check(JSON.stringify(restored.snapshot())===JSON.stringify(snap)&&JSON.stringify(restored.list)===JSON.stringify(g.list)&&JSON.stringify(restored.rocks)===JSON.stringify(g.rocks)&&JSON.stringify(restored.posts)===JSON.stringify(g.posts)&&JSON.stringify(restored.sites)===JSON.stringify(g.sites),1,1,seed,'restore',snap,restored.snapshot());counts.restore++;
}
assert.equal(fails.length,0,JSON.stringify(fails,null,2));
console.log('OK',JSON.stringify(counts));
