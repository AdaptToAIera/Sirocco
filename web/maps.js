import {routeV,northV} from './convoy.js'
export function terrain(level,north=false){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const ridge=(knots,step=7)=>{
    const out=[];
    for(let i=0;i<knots.length-1;i++){
      const a=knots[i],b=knots[i+1],d=dist(a,b),n=Math.max(1,Math.ceil(d/step));
      for(let j=0;j<n;j++){
        const t=j/n,w=Math.sin((i+t)*1.37)*1.8;
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
        out.push([a[0]+dx*t-dz/len*w,a[1]+dz*t+dx/len*w]);
      }
    }
    const p=knots[knots.length-1];out.push([p[0],p[1]]);
    return out;
  };
  const layouts=[
    {
      ridges:[
        [[8,12],[25,17],[43,13],[61,20],[76,15],[94,22]],
        [[82,42],[91,55],[105,62],[113,78],[108,94],[119,108]],
        [[8,91],[24,84],[39,91],[54,82],[67,91],[79,86]],
        [[126,18],[139,29],[151,24],[166,35],[181,29],[202,39]],
        [[132,91],[145,101],[160,94],[174,105],[190,98],[207,108]]
      ],
      fields:[[20,50],[48,67],[99,43],[46,39],[65,76],[18,31],[100,84],[137,57],[174,72],[193,119],[28,119],[151,132]]
    },
    {
      ridges:[
        [[7,25],[22,34],[38,28],[52,36],[68,29],[82,37]],
        [[76,70],[88,62],[101,70],[114,61],[128,69]],
        [[8,105],[25,96],[42,105],[58,96],[72,108]],
        [[119,112],[134,103],[149,113],[164,104],[181,113],[202,103]],
        [[126,25],[140,35],[154,28],[169,39],[184,31],[204,42]],
        [[91,137],[108,128],[124,137],[140,128]]
      ],
      fields:[[20,50],[48,67],[99,43],[46,39],[65,76],[18,31],[100,84],[137,57],[174,72],[193,119],[28,119],[151,132],[202,72]]
    },
    {
      ridges:[[[62,62],[70,55],[80,52]],[[91,54],[101,58],[108,66]],[[111,77],[106,88],[96,95]],[[83,101],[72,98],[64,90]],[[58,79],[60,70],[62,62]],[[70,42],[82,39],[94,43]],[[112,55],[121,63],[125,74]],[[116,91],[107,101],[95,106]],[[79,112],[67,109],[57,101]],[[48,88],[45,76],[48,64]],[[65,34],[77,31],[89,34]],[[130,82],[137,91],[135,103]]],
      fields:[[20,50],[48,67],[99,43],[46,39],[65,76],[18,31],[100,84],[137,57],[174,72],[193,119],[28,119],[151,132],[202,72],[112,112]]
    },
    {
      ridges:[[[18,18],[18,32],[18,46]],[[42,12],[42,26],[42,40]],[[69,20],[69,34],[69,48]],[[187,14],[187,28],[187,42]],[[207,54],[207,68],[207,82]],[[174,88],[174,102],[174,116]],[[92,38],[102,44],[112,50]],[[82,54],[92,60],[102,66]],[[128,104],[138,110],[148,116]],[[118,120],[128,126],[138,132]],[[151,62],[161,70],[171,78]],[[54,96],[64,102],[74,108]]],
      fields:[[20,50],[48,67],[99,43],[46,39],[65,76],[18,31],[100,84],[137,57],[174,72],[193,119],[28,119],[151,132],[202,72],[112,112]]
    }
  ];
  let rocks=[],fields,relays=[];
  if(level===5){
    const v=north?northV:routeV;
    rocks=(v.rocks||[]).map(p=>Array.isArray(p)?{x:p[0],z:p[1],r:p[2]||4}:{x:p.x,z:p.z,r:p.r||4});
    const extra=north?
      [[[5,18],[20,25],[35,18],[50,26]],[[75,18],[90,25],[105,18],[120,26]],[[130,18],[145,25],[160,18],[175,26],[190,34]],[[5,112],[20,105],[35,113],[50,106]],[[75,112],[90,105],[105,113],[120,106]],[[130,112],[145,105],[160,113],[175,106],[190,114]]]:
      [[[5,18],[20,25],[35,18],[50,26]],[[75,18],[90,25],[105,18],[120,26]],[[130,18],[145,25],[160,18],[175,26],[190,34]],[[5,112],[20,105],[35,113],[50,106]],[[75,112],[90,105],[105,113],[120,106]],[[130,112],[145,105],[160,113],[175,106],[190,114]]];
    extra.forEach(k=>ridge(k,9).forEach(p=>rocks.push({x:p[0],z:p[1],r:3.5})));
    fields=(north?[[20,50],[47,68],[99,43],[46,39],[18,31],[100,86]]:[[20,50],[48,67],[99,43],[46,39],[18,31],[100,91]]).map(([x,z],id)=>({x,z,id,ore:(level===1&&id===1?5400:4200)}));
  }else{
    const L=layouts[level-1];
    L.ridges.forEach((k,i)=>ridge(k,7).forEach((p,j)=>rocks.push({x:p[0],z:p[1],r:2.5+((i*7+j*3)%8)*0.5})));
    fields=L.fields.map(([x,z],id)=>({x,z,id,ore:(level===1&&id===1?5400:4200)}));
    if(level===2)relays=[{x:64,z:31},{x:96,z:118},{x:149,z:75}];
  }
  const home=[[30,65],[20,50],[48,67],[46,39],[18,31]];
  const enemy=[[184,35]];
  const objectives=level===2?[[64,31],[96,118],[149,75]]:level===4?[[96,46],[134,112]]:[];
  const special=level===5?(north?northV:routeV):{gates:[],ambush:[]};
  const gates=special.gates||[],ambush=special.ambush||[];
  const clear=(x,z,r)=>{
if(level===5){const path=[[31,north?51:75],...(gates)];for(let i=0;i<path.length-1;i++){const a=path[i],b=path[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/len2));if(Math.hypot(x-(a[0]+dx*t),z-(a[1]+dz*t))<r+9)return false;}}
    if(x<3+r||x>213-r||z<3+r||z>153-r)return false;
    if(Math.hypot(x-30,z-65)<25+r)return false;
    if(Math.hypot(x-184,z-35)<22+r)return false;
    for(const p of home)if(Math.hypot(x-p[0],z-p[1])<r+5)return false;
    for(const p of enemy)if(Math.hypot(x-p[0],z-p[1])<r+5)return false;
    for(const f of fields)if(Math.hypot(x-f.x,z-f.z)<r+5)return false;
    for(const p of objectives)if(Math.hypot(x-p[0],z-p[1])<r+11)return false;
    for(const p of gates)if(Math.hypot(x-p[0],z-p[1])<r+11)return false;
    for(const p of ambush)if(Math.hypot(x-p[0],z-p[1])<r+6)return false;
    return true;
  };
  const kept=[];
  for(const p of rocks){
    p.x=clamp(p.x,3+p.r,213-p.r);p.z=clamp(p.z,3+p.r,153-p.r);
    if(!clear(p.x,p.z,p.r))continue;
    if(kept.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<p.r+q.r+2))continue;
    kept.push(p);
  }
  rocks=kept;
  return {rocks,fields,relays};
}
// Adapted and tested from PI, jobs 07 and 08.
export function arrange(units, goal, shape = 'wedge', W = 216, H = 156) {
  const n = units.length;
  if (!n) return [];
  let rMax = 0;
  for (const u of units) rMax = Math.max(rMax, u.r || 0);
  if (rMax > 1.4) rMax = 1.4;                 // spec: radius <= 1.4
  const sp = Math.max(rMax, 0.001)*2 + 0.65;     // non-overlapping slot spacing

  // Heading: squad centroid -> goal
  let cx = 0, cz = 0;
  for (const u of units) { cx += u.x; cz += u.z; }
  cx /= n; cz /= n;
  let dx = goal.x - cx, dz = goal.z - cz;
  let L = Math.hypot(dx, dz);
  let fx, fz;                                  // forward
  if (L < 1e-6) { fx = 1; fz = 0; } else { fx = dx / L; fz = dz / L; }
  const rx = -fz, rz = fx;                     // right

  // Local slots (fwd, right), then centered on their own mean
  const slots = [];
  const push = (f, r) => slots.push({ f, r });

  if (shape === 'line') {
    const across = Math.min(7, n);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / across), col = i % across;
      const cnt = Math.min(across, n - row * across);
      push(-row * sp, (col - (cnt - 1) / 2) * sp);
    }
  } else if (shape === 'box') {
    const cols = Math.max(1, Math.min(7, Math.ceil(Math.sqrt(n))));
    const rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), col = i % cols;
      const cnt = Math.min(cols, n - row * cols);
      push((row - (rows - 1) / 2) * sp, (col - (cnt - 1) / 2) * sp);
    }
  } else { // wedge: point forward, consecutive nested Vs
    for(let i=0;i<n;i++){
      const rowsize=Math.min(7,n-7*Math.floor(i/7))
      const q=i%7-(rowsize-1)/2
      push(-(Math.floor(i/7)*1.6+Math.abs(q)*.65)*sp,q*sp)
    }
  }
  let mf = 0, mr = 0;
  for (const s of slots) { mf += s.f; mr += s.r; }
  mf /= slots.length; mr /= slots.length;
  for (const s of slots) { s.f -= mf; s.r -= mr; }

  // World positions, shifted as a group to stay in bounds
  let pts = slots.map(s => ({ x: goal.x + s.f * fx + s.r * rx,
                              z: goal.z + s.f * fz + s.r * rz }));
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
  }
  let ox = 0, oz = 0;
  if (maxX > W - 2) ox = W - 2 - maxX; else if (minX < 2) ox = 2 - minX;
  if (maxZ > H - 2) oz = H - 2 - maxZ; else if (minZ < 2) oz = 2 - minZ;
  if (ox) for (const p of pts) p.x += ox;
  if (oz) for (const p of pts) p.z += oz;

  // Greedy closest-slot assignment (units nearest goal pick first)
  const free = slots.map((_, i) => i);
  const order = units.map((u, i) => i)
    .sort((a, b) => (Math.hypot(units[a].x - goal.x, units[a].z - goal.z) -
                     Math.hypot(units[b].x - goal.x, units[b].z - goal.z)) || (a - b));
  const out = new Array(n);
  for (const i of order) {
    const u = units[i];
    let best = 0, bd = Infinity;
    for (const j of free) {
      const d = (pts[j].x - u.x) ** 2 + (pts[j].z - u.z) ** 2;
      if (d < bd) { bd = d; best = j; }
    }
    free.splice(free.indexOf(best), 1);
    out[i] = { x: pts[best].x, z: pts[best].z };
  }
  return out;
}
// ---- raid composition -------------------------------------------------
export function raid(level, wave, difficulty) {
  const d = Math.max(0, Math.min(2, difficulty | 0));
  const w = Math.max(1, wave | 0);
  let enemies;

  if (level === 1) {
    const count = Math.min(3, 1 + w);
    enemies = Array(count).fill("scout");
  } else if (level === 2) {
    if (w <= 2) {
      enemies = Array(Math.min(2, w)).fill("scout");
    } else {
      const count = Math.min(4, w);
      enemies = Array(count).fill("scout");
      if (w >= 3) enemies[enemies.length - 1] = "rifle";
      if (w >= 5) enemies[0] = "tank";
    }
  } else if (level === 3) {
    const count = Math.min(7, w + 1);
    enemies = Array(count).fill("scout");
    if (w >= 2) enemies[enemies.length - 1] = "rifle";
    if (w >= 3) enemies[0] = "tank";
    if (w >= 4) enemies[enemies.length - 1] = "mortar";
    if (w >= 5) enemies[1] = "lancer";
  } else if (level === 4) {
    const count = Math.min(6, w + 2);
    enemies = Array(count).fill("scout");
    if (w >= 2) enemies[enemies.length - 1] = "rifle";
    if (w >= 3) enemies[0] = "tank";
    if (w >= 4) enemies[1] = "lancer";
    if (w >= 5) enemies[enemies.length - 1] = "mortar";
  } else {
    enemies = Array(Math.min(2, 1 + Math.floor(w / 3))).fill("scout");
  }

  if (d === 0) {
    if (enemies.length > 1) enemies.pop();
    if (level >= 3 && w >= 4) {
      enemies = enemies.filter(unit => unit !== "mortar");
    }
  } else if (d === 2) {
    const extra = w >= 4 ? 2 : 1;
    for (let i = 0; i < extra && enemies.length < 9; i++) {
      enemies.push(level >= 4 && w >= 5 ? "tank" : "scout");
    }
    if (level >= 3 && w >= 4 && !enemies.includes("mortar")) {
      enemies[enemies.length - 1] = "mortar";
    }
    if (level >= 4 && w >= 6 && !enemies.includes("lancer")) {
      enemies[0] = "lancer";
    }
  }

  enemies = enemies.slice(0, 9);
  return enemies.length ? enemies : ["scout"];
}
// ---- target selection -------------------------------------------------
const VALUE = { hq: 100, refinery: 85, power: 75, factory: 70, miner: 50,
                tower: 40, mortar: 35, tank: 30, scout: 20, rifle: 20, lancer: 30 };
const TOUGH = { tank: 14, tower: 8, hq: 4, factory: 7 };  // costly to crack
const GUARD = { tower: 1.2, tank: 1, mortar: 1, rifle: 1, lancer: 1 }; // defensive pieces
const SOFT  = { scout: 1, miner: 1, mortar: 1, rifle: 1, lancer: 1 }; // raider favourites

export function raidGoal(unit, targets, role) {
  if (!unit || !targets || !targets.length) return null;
  const reach = role === 'rush' ? 25 : role === 'flank' ? 34 : 50;
  const armorW = role === 'rush' ? 2 : role === 'flank' ? 1.2 : 0.5;
  let best = null, bestScore = -1e9;

  for (const t of targets) {
    if (!t || t.hp <= 0) continue;
    const d = Math.hypot(t.x - unit.x, t.z - unit.z) || 1;
    let score = VALUE[t.type] || 15;

    if (role === 'siege') score *= (t.type === 'hq' || t.type === 'refinery' || t.type === 'power') ? 1.35 : (SOFT[t.type] ? 0.55 : 1);
    else if (role === 'flank') score *= SOFT[t.type] ? 1.5 : (t.type === 'power' || t.type === 'miner' ? 1.2 : 0.5);
    else score *= t.type === 'hq' || t.type === 'refinery' ? 1.15 : (SOFT[t.type] ? 1.2 : 0.8);

    // exposed beats distant: divide by how far out of reach it is
    score /= 1 + d / reach;

    // how well defended is this candidate?
    let guard = 0;
    for (const g of targets) {
      if (g === t || g.hp <= 0 || !GUARD[g.type]) continue;
      const gd = Math.hypot(g.x - t.x, g.z - t.z);
      if (gd < 16) guard += g.hp * GUARD[g.type] * (1 - gd / 16);
    }
    score /= 1 + guard / 640;

    score -= (TOUGH[t.type] || 0) * armorW;
    if (t.max > 0 && t.hp < t.max * 0.4) score += role === 'rush' ? 30 : 15;  // finish it off

    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}
