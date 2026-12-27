import {Game,dist} from '../web/sim.js'
export function play(level,diff=1,watch=()=>{},variant=0){
 const g=new Game(level,diff);g.started=true
 let phase=0,produced=0
 const place=(type,x,z)=>g.build(type,{x,z})
 if(level!==4)place('tower',43,53)
 place('tower',35,52)
if(level===1&&diff===2){
  place('power',24,70);
  place('tower',52,66);
  const units=g.team().filter(u=>u.mobile&&u.type!=='miner');
  g.command(units,{x:49,z:63},'attack');
}
 if(level===3){place('power',24,70);place('tower',45,60)}
 if(level>1)g.produce('miner')
 for(let i=0;i<12000&&!g.over;i++){
  if(i%40===0){
   const army=g.team().filter(u=>u.mobile&&u.type!=='miner')
   if(level>1&&g.produce((level===3?produced%2===0:produced%4===3)?'mortar':'tank'))produced++
   if(level===2){
    const relays=g.list.filter(u=>u.type==='relay')
    const sites=g.sites||[]
    const claimed=sites.filter(s=>s.claimed).length
    if(relays[0].progress===1)phase=1
    if(claimed<2){
     const s=sites.find(s=>!s.claimed)
     if(army.length>=5&&s)g.command(army.filter(u=>dist(u,s)>4),s,'attack')
    }else{
     const r=relays.find(u=>u.progress<1)
     if(army.length>=5&&r)g.command(army.filter(u=>dist(u,r)>6),r,'attack')
    }
   }
   if(level===4&&army.length>=9){
    const h=g.team(1).find(v=>v.jammer)||g.team(1).find(v=>v.type==='hq')
    g.command(army,h,'attack')
   }
   if(level===3&&i%[160,120,80,40,120,80][variant]===0){
     if(variant>0){
      const h=g.own('hq')[0]
      if(h&&h.hp<h.max*.72)g.repair(h)
      const injured=army.filter(v=>v.type==='tank'&&v.hp<.48*v.max)
      if(injured.length)g.repair(injured[0])
      if(g.time>95&&variant>=4)place('tower',43,56)
     }
     const missiles=g.team(1).filter(u=>u.type==='mortar'&&dist(u,{x:40,z:55})<23)
     if(missiles.length)g.command(army.filter(v=>v.type==='tank'),missiles[0],'focus',missiles[0])
     else g.command(army.filter(v=>dist(v,{x:38,z:52})>8),{x:38,z:52},'attack')
     if(g.time>50&&!g.own('tower').length)place('tower',43,53)
     const x=g.team(1).find(p=>p.mobile&&g.team().some(u=>dist(p,u)<14))
     if(x)g.pulse(x)
     for(const t of g.own('tower'))if(t.hp<t.max*.6)g.repair(t)
   }
   watch(g)
  }
  g.step(.05)
 }
 return g
}
if(process.argv[1]?.endsWith('/play.js'))for(let i=1;i<=4;i++){
 let g=play(i)
 console.log(i,g.over,Math.round(g.time),g.ore,g.kills,g.lost,g.own('tower').length,g.team(2).map(u=>u.progress))
}