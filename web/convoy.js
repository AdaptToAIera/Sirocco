export const routeV = {
  gates: [[55,94],[82,112],[111,96],[139,119],[169,103],[201,110]],
  ambush: [[48,109],[95,127],[124,111],[152,134],[184,118]],
  rocks: [[42,88,2.2],[67,101,2.8],[73,121,2.1],[91,91,2.5],[103,119,2.3],[119,108,2.7],[128,132,2.2],[145,101,2.6],[153,127,2.4],[163,91,2.1],[177,116,2.8],[187,96,2.3],[194,126,2.5],[201,91,2.2],[58,132,2.4],[108,137,2.1],[146,139,2.7],[181,137,2.3]]
};
export const northV = {
  gates: [[55,39],[82,25],[111,43],[139,29],[169,55],[201,110]],
  ambush: [[48,24],[95,40],[124,14],[152,44],[185,70]],
  rocks: [[42,32,2.2],[67,18,2.8],[73,48,2.1],[91,20,2.5],[103,52,2.3],[119,34,2.7],[128,58,2.2],[145,18,2.6],[153,48,2.4],[163,24,2.1],[177,62,2.8],[187,82,2.3],[194,96,2.5],[201,78,2.2],[58,62,2.4],[108,66,2.1],[146,68,2.7],[181,88,2.3]]
};
export const point=([x,z])=>({x,z})
// Mistral 5 Nano 95B, PI batch B, escort2-mistral. Keep the requested first eight positions close.
// Rank within the first eight and remaining units independently for mixed, unsorted player selections.
export function escortSlots(units, car, goal) {
  const dx = goal.x - car.x, dz = goal.z - car.z;
  const d = Math.hypot(dx, dz);
  const ux = d > 1e-9 ? dx / d : 1, uz = d > 1e-9 ? dz / d : 0;
  const vx = -uz, vz = ux;
  const rank = u => u.type === "tank" ? 0 : u.type === "scout" ? 1 : 2;
  const order = units.map((u, i) => ({u, i, r: rank(u)})).sort((a, b) =>
    Number(a.i>=8)-Number(b.i>=8) || a.r - b.r || a.i - b.i);
  const slots = [];
  for (let ring = 0, count = 0; count < units.length; ring++) {
    const radius = 4.5 + ring * 3.5;
    const n = Math.max(1, Math.floor(Math.PI / Math.asin(3.25 / (2 * radius))));
    for (let j = 0; j < n && count < units.length; j++, count++) {
      const a = (j + (ring & 1) * 0.5) * 2 * Math.PI / n;
      const forward = Math.cos(a), side = Math.sin(a);
      slots.push({
        x: car.x + radius * (forward * ux + side * vx),
        z: car.z + radius * (forward * uz + side * vz)
      });
    }
  }
  const result = new Array(units.length);
  order.forEach((o, k) => {
    result[o.i] = {id: o.u.id, x: slots[k].x, z: slots[k].z};
  });
  return result;
}
// One obstacle for each post, using the same local X offset as the mesh.
export function pylons(gates,start){
 return gates.flatMap((p,i)=>{
   const a=gates[i-1]||start,theta=Math.atan2(p.x-a.x,p.z-a.z)
   return [-4.8,4.8].map(x=>({x:p.x+x*Math.cos(theta),z:p.z-x*Math.sin(theta),r:1.04}))
 })
}
export function inLane(p,r,gates,start){
 if(!gates)return false
 return gates.some((v,i)=>{
   const a=gates[i-1]||start,dx=v.x-a.x,dz=v.z-a.z
   const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)))
   return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)<r+2.6
 })
}
const separation=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function ambush(g,car,index) {
 const base=g.ambush?{x:g.ambush[index][0],z:g.ambush[index][1]}:point((g.north?northV:routeV).ambush[index])
 const types=[['scout','scout'],['scout','rifle','scout'],['tank','scout','scout'],['lancer','rifle','rifle'],['tank','rifle','scout','scout']][index].slice()
 if(g.diff===0)types.pop()
 if(g.diff===2){
   if(index<2)types.push('rifle')
   if(index>=3)types.push('tank')
 }
 for(const [j,type] of types.entries()){
   for(let i=0;i<50;i++){
     const a=(i+j)*2.4,r=i===0&&j===0?0:3.3+Math.floor(i/6)*2.6
     const p={x:base.x+Math.cos(a)*r,z:base.z+Math.sin(a)*r}
     if(p.x<2||p.x>(g.W||216)-2||p.z<2||p.z>(g.H||156)-2||g.rocks.concat(g.posts||[],g.list).some(u=>separation(u,p)<u.r+1.6))continue
     const v=g.spawn(type,1,p.x,p.z)
     v.role='hunter';v.squad=index
     // A flanker goes straight for the tanker. Its wing targets defending units first.
     if(j===0||type==='mortar'){v.order='focus';v.tag=car.id}
     break
   }
 }
 g.wave++;g.emit('ambush',base)
}
export function updateConvoy(g,dt) {
 const car=g.get(g.tanker),goal=g.gates[g.gate]
 if(!car||!goal)return
 const escort=g.team().filter(u=>u.order==='escort')
 g.guarded=g.team().some(u=>u.mobile&&u.type!=='service'&&u.type!=='miner'&&u.type!=='rig'&&u!==car&&separation(u,car)<=12)
 g.formationTick-=dt
 if(g.formationTick<=0){
   const slots=escortSlots(escort,car,goal)
   escort.forEach((v,i)=>{
     const p=slots[i]
     if(separation(p,v)>1.4)g.navigate(v,p)
     else v.path=[]
   })
   g.formationTick=.75
 }
 car.moving=false
 if(g.defending){
   g.secure=Math.max(0,g.secure-dt)
   if(!g.secure&&g.guarded&&!g.team(1).some(v=>v.squad===g.gate)){
     g.defending=false;g.gate++;g.checkpointPending=true
car.hp=Math.min(car.max,car.hp+140)
     g.emit('gate',car)
   }
 }else if(!g.hold&&g.guarded){
   if(!car.path.length&&car.wait<=0)g.navigate(car,goal)
   g.walk(car,dt)
   if(separation(car,goal)<=1.25){
     car.path=[];car.wait=0;car.moving=false
     if(g.gate===g.gates.length-1)g.gate++
     else{
       g.defending=true;g.secure=10
       ambush(g,car,g.gate)
     }
   }
 }
}
