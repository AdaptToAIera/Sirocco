import { siteMeshes, siteOverlay } from './site-art.js';
import {finish,coat} from './surface.js'
import * as T from 'three'
import {design} from './models.js'
import {height,landscape,rocks,minerals,randomSeed} from './desert.js'
import {limit,D,dist} from './sim.js'
import {visible,known} from './fog.js'
import {fogWorld} from './fog-layer.js'
const V=T.Vector3,pi=Math.PI
const geomCache=new Map(),flat=coat('armor')
function asset(type,team){
 const key=type+team
 if(!geomCache.has(key))geomCache.set(key,design(type,team))
 const obj=new T.Group()
 for(const [name,geo] of Object.entries(geomCache.get(key))){
  const m=new T.Mesh(finish(geo,'armor'),flat);m.castShadow=true;m.receiveShadow=true;m.name=name
  obj.add(m)
 }
 return obj
}
function lights(scene){const fill=new T.HemisphereLight(0xfff6e8,0xe49d73,1.18);const sun=new T.DirectionalLight(0xffd2a1,2.35);sun.position.set(-46,36,-27);sun.castShadow=true;scene.add(fill,sun,sun.target);const rim=new T.DirectionalLight(0x9fc8ff,0.32);rim.position.set(1,0.65,1);scene.add(rim);return sun}
function disc(){
 const c=document.createElement('canvas');c.width=c.height=64
 const p=c.getContext('2d'),g=p.createRadialGradient(32,32,1,32,32,32)
 for(const [i,n] of [[0,.78],[.52,.62],[1,0]])g.addColorStop(i,'rgba(49,20,7,'+n+')')
 p.fillStyle=g;p.fillRect(0,0,64,64)
 const map=new T.CanvasTexture(c)
 return new T.MeshBasicMaterial({map,opacity:.77,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
}
export class View{
 constructor(canvas,overlay){
  this.canvas=canvas;this.hud=overlay.getContext('2d');this.focus={x:32,z:62};this.yaw=.43;this.size=34;this.pitch=.83
  this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  if(this.r.debug)this.r.debug.onShaderError=(gl,program,vs,fs)=>{
    this.safeSand=true
    console.warn('Sirocco shader',gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs))
  }
  this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFShadowMap
  this.cam=new T.OrthographicCamera(-1,1,1,-1,.1,290)
  this.shadow=disc();this.plane=new T.PlaneGeometry(1,1).rotateX(-pi/2)
this.ore=Array.from({length:5},(_,i)=>minerals(744+i*137));this.cMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .18, flatShading: true });
this.cMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.19;'); };
  this.thumbs=this.icons()
  this.previewMat=new T.MeshBasicMaterial({transparent:true,opacity:.54,depthWrite:false})
  this.resize()
 }
 icons(){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,100),imgs={}
  const r=this.r;r.setSize(230,156,false);r.setClearColor(0,0)
  const l=lights(scene);l.intensity=3
const iconMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.15,roughness:.71,flatShading:true});
  for(const key of Object.keys(D)){
    const o=asset(key,0);scene.add(o)
o.children.forEach(m=>{if(m.isMesh)m.material=iconMat;});
    const box=new T.Box3().setFromObject(o),center=box.getCenter(new V()),s=box.getSize(new V())
    const h=Math.max(s.x,s.z,s.y)*.65
    cam.left=-h*1.48;cam.right=h*1.48;cam.top=h;cam.bottom=-h
    cam.position.copy(center).add(new V(8,6,9));cam.lookAt(center);cam.updateProjectionMatrix()
    r.render(scene,cam);imgs[key]=r.domElement.toDataURL('image/png');scene.remove(o)
  }
iconMat.dispose();
  return imgs
 }
 resize(){
  this.w=innerWidth;this.h=innerHeight;const d=Math.min(devicePixelRatio||1,1.65)
  this.r.setPixelRatio(d);this.r.setSize(this.w,this.h,false)
  const c=this.hud.canvas;c.width=this.w*d;c.height=this.h*d;this.hud.setTransform(d,0,0,d,0,0)
  this.camera()
 }
 reset(game){
  this.sun?.shadow.dispose();this.terrain?.geometry.dispose();this.terrain?.material.dispose();this.cliffs?.geometry.dispose()
  this.g=game;this.scene=new T.Scene();this.scene.background=new T.Color(0xffca8a)
  this.scene.fog=new T.FogExp2(0xf6c694,.00165)
  this.sun=lights(this.scene);this.sun.castShadow=true
const L=game.level,C=[[0xffd2a1,0xf6c694,0xffca8a],[0xffd2a1,0xf6c694,0xffca8a],[0xf5ebdf,0xdbd6c6,0xcbd8e2],[0xffdcb6,0xeab26f,0xd9a45f],[0xffb594,0xea886b,0x3b2730],[0xffded0,0xeccba9,0xf2b6a0]][L],H=this.scene.children.find(x=>x.isHemisphereLight),R=this.scene.children.find(x=>x.isDirectionalLight&&!x.castShadow);this.sun.color.set(C[0]);this.scene.fog.color.set(C[1]);this.scene.background.set(C[2]);if(H){H.color.set([0xfff6e8,0xfff6e8,0xdcecff,0xffc49a,0xbecfff,0xffe0c2][L]);H.groundColor.set([0xe49d73,0xe49d73,0x8295a8,0x9b5538,0x596579,0xc98578][L]);H.intensity=[1.18,1.18,1.08,0.9,1.36,1.12][L]}if(R){R.color.set([0x9fc8ff,0x9fc8ff,0x9fcfff,0x8fc8ff,0xd8efff,0xffc4b0][L]);R.intensity=[0.55,0.55,0.28,0.43,1.15,0.28][L]}
  this.sun.shadow.mapSize.set(2048,2048)
  Object.assign(this.sun.shadow.camera,{left:-43,right:43,top:43,bottom:-43,near:.1,far:155})
  this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.bias=-.00032;this.sun.shadow.normalBias=.044;this.sun.shadow.radius=2
  this.terrain=landscape(game);this.cliffs=new T.Mesh(finish(rocks(game),'stone'),coat('stone'))
  this.cliffs.castShadow=true;this.cliffs.receiveShadow=true
  this.scene.add(this.terrain,this.cliffs)
  this.objs=new Map();this.fx=[];this.dust=[];this.preview=null;this.fields=[]
  for(const a of game.rocks)this.ao(a.x,a.z,a.r*3.1)
  for(const a of game.fields){
const o=new T.Mesh(this.ore[a.id%this.ore.length],this.cMat);o.rotation.y=(a.id*1.618)%(Math.PI*2);o.scale.x=.88+((a.id*37)%19)/100;o.scale.z=.88+((a.id*53)%19)/100
   o.position.set(a.x,height(a.x,a.z),a.z);o.castShadow=true
this.scene.add(o);this.fields.push(o);
  }
siteMeshes(this, game);
  this.posts=[]
  for(const [i,p] of (game.gates||[]).entries()){
    const post=asset('gate',2),a=game.gates[i-1]||game.origin
    post.rotation.y=Math.atan2(p.x-a.x,p.z-a.z)
    post.position.set(p.x,height(p.x,p.z),p.z)
    this.scene.add(post);this.posts.push(post)
  }
  this.focus=game.tanker?{x:33,z:game.north?55:71}:{x:32,z:62};this.size=game.tanker?39:34;this.yaw=.43;this.camera()
 }
 ao(x,z,size){
  const m=new T.Mesh(this.plane,this.shadow)
  m.position.set(x,height(x,z)+.078,z);m.scale.set(size,1,size);this.scene.add(m);return m
 }
 camera(){
  const c=this.cam,{x,z}=this.focus
  const w=this.size*this.w/this.h/2
  c.left=-w;c.right=w;c.top=this.size/2;c.bottom=-c.top
  c.position.set(x+Math.sin(this.yaw)*Math.cos(this.pitch)*90,Math.sin(this.pitch)*90,z+Math.cos(this.yaw)*Math.cos(this.pitch)*90)
  c.lookAt(x,0,z);c.updateProjectionMatrix();c.updateMatrixWorld()
  if(this.sun){
    this.sun.position.set(x-46,36,z-27);this.sun.target.position.set(x,0,z)
  }
 }
 pan(x,z){
   const a=this.yaw
   this.focus.x=limit(this.focus.x+x*Math.cos(a)+z*Math.sin(a),1,this.g.W-1)
   this.focus.z=limit(this.focus.z-x*Math.sin(a)+z*Math.cos(a),1,this.g.H-1)
   this.camera()
 }
 project(p,dy=0){
  const v=new V(p.x,height(p.x,p.z)+dy,p.z).project(this.cam)
  return {x:(1+v.x)*this.w/2,y:(1-v.y)*this.h/2}
 }
 ground(x,y){
  const sx=(x-this.w/2)*this.size/this.h,sy=(y-this.h/2)*this.size/this.h,a=this.yaw
  let p=this.focus
  for(let i=0;i<4;i++){
    const z=(sy+height(p.x,p.z)*Math.cos(this.pitch))/Math.sin(this.pitch)
    p={x:this.focus.x+sx*Math.cos(a)+z*Math.sin(a),z:this.focus.z-sx*Math.sin(a)+z*Math.cos(a)}
  }
  return p
 }
 hit(x,y){
  let best,score=Infinity
  for(const u of this.g.list){
   if(u.team===1&&!visible(this.g,u))continue
   const p=this.project(u,u.mobile?.73:u.type==='power'||u.type==='relay'?2.4:1.55)
   const d=Math.hypot(x-p.x,(y-p.y)*1.06)/Math.max(14,(u.r+.42)*this.h/this.size)
   if(d<1.09&&d<score){score=d;best=u}
  }
  return best
 }
 rainfall(seconds){
  // Project wind-blown drops and ground impacts using the current camera and terrain.
  const c=this.hud,w=this.w,h=this.h,span=this.size
  c.save();c.clearRect(0,0,w,h)
  const random=randomSeed(195734),n=Math.min(450,Math.ceil(w*h/3700))
  const fade=Math.min(1,seconds*.58)
  c.fillStyle='rgba(33,103,127,'+.21*fade+')';c.fillRect(0,0,w,h)
  c.lineWidth=1.08;c.strokeStyle='rgba(208,246,255,'+.63*fade+')';c.beginPath()
  for(let i=0;i<n;i++){
   const k=(random()+seconds*(.84+random()*.32))%1
   const x=this.focus.x+(random()-.5)*span*(1+w/h),z=this.focus.z+(random()-.5)*span*2.35
   const p={x,z}
   if(k>.87){
     const u=this.project(p,.07),r=(k-.87)*2.1*h/span
     c.moveTo(u.x+r,u.y);c.ellipse(u.x,u.y,r,r*Math.sin(this.pitch),0,0,Math.PI*2)
   }else{
     const y=(.87-k)*14,top=this.project({x:x-.12*y,z},y),end=this.project({x:x-.12*y-.065,z},y+.53)
     c.moveTo(top.x,top.y);c.lineTo(end.x,end.y)
   }
  }
  c.stroke();c.restore()
 }
 effect(type,p){
   if(['order','mined','pulse','explosion','hit','build','ready','capture'].includes(type)){
     this.fx.push({type,x:p.x,z:p.z,n:p.amount,t:0,ttl:type==='mined'?1.5:type==='hit'?.32:.93})
   }
 }
 render(t,dt,selected,mode,point){
  const g=this.g,s=this.h/this.size
  this.camera()
  const scene=this.scene
this.sun.intensity=g.storm?1.42:[2.35,2.35,2.08,1.76,1.94,2.12][g.level];scene.fog.density=g.storm?.006:[.00165,.00165,.0021,.0026,.0035,.0019][g.level]
  for(const [id,p] of this.objs){
    if(!g.get(id)){scene.remove(p.o,p.shadow);this.objs.delete(id)}
  }
  for(const u of g.list){
    if(!this.objs.has(u.id)){
       const o=asset(u.type,u.team);scene.add(o)
       this.objs.set(u.id,{o,gun:o.getObjectByName('gun'),bootL:u.type==='rifle'?o.getObjectByName('bootL'):null,bootR:u.type==='rifle'?o.getObjectByName('bootR'):null,rotor:o.getObjectByName('rotor'),shadow:this.ao(u.x,u.z,u.r*2.85)})
    }
    const {o,gun,bootL,bootR,rotor,shadow}=this.objs.get(u.id)
    const seen=u.team!==1||visible(g,u)
    o.visible=seen;shadow.visible=seen
    o.position.set(u.x,height(u.x,u.z),u.z)
    shadow.position.copy(o.position);shadow.position.y+=.078
    if(u.mobile)o.rotation.y+=Math.atan2(Math.sin(u.yaw-o.rotation.y),Math.cos(u.yaw-o.rotation.y))*Math.min(dt*12,1)
if(u.mobile){const y=o.rotation.y,s=Math.sin(y),c=Math.cos(y),f=height(u.x+s*1.15,u.z+c*1.15),b=height(u.x-s*1.15,u.z-c*1.15),r=height(u.x+c*.72,u.z-s*.72),l=height(u.x-c*.72,u.z+s*.72),k=Math.atan2((f-b)*.5,2.3),m=Math.atan2((r-l)*.5,1.44),a=Math.max(-.157,Math.min(.157,k)),d=Math.max(-.157,Math.min(.157,m));o.rotation.order='YXZ';o.rotation.x += (-a - o.rotation.x) * Math.min(dt * 10, 1);
o.rotation.z += (d - o.rotation.z) * Math.min(dt * 10, 1);}
    if(gun)gun.rotation.y=u.aim-o.rotation.y
if(bootL&&bootR){const d=u.moving?Math.sin(11*t+u.id):0;if(!u.moving)o.rotation.y=u.aim;
bootL.position.set(0,Math.max(0,d)*0.07,d*.11);bootR.position.set(0,Math.max(0,-d)*0.07,-d*.11);}
    if(rotor)rotor.rotation.y=t*(u.type==='power'?(g.storm?3.5:1.44):.58)
    if(seen&&(u.type==='miner'||u.type==='tanker')&&u.moving&&this.dust.length<80&&Math.random()<dt*7)this.dust.push({x:u.x+Math.cos(u.yaw),z:u.z-Math.sin(u.yaw),t:0})
    o.scale.y=u.build?.15+.85*(1-u.build/D[u.type].time):1
    if(seen&&u.type!=='rifle'&&u.moving&&Math.random()<dt*12)this.dust.push({x:u.x-Math.sin(u.yaw)*1.28,z:u.z-Math.cos(u.yaw)*1.28,t:0})
  }
  this.fields.forEach((v,i)=>{v.visible=g.fields[i].ore>0&&known(g,g.fields[i]);v.scale.y=.57+.43*Math.min(1,g.fields[i].ore/3100)})
  if(this.preview&&this.preview.key!==mode){scene.remove(this.preview);this.preview=null}
  if(mode&&D[mode]&&point){
   if(!this.preview){
     this.preview=asset(mode,0);this.preview.key=mode
     this.preview.children.forEach(v=>{v.material=this.previewMat;v.castShadow=false});scene.add(this.preview)
   }
   this.previewMat.color.set(g.allowed(mode,point)?0x21ffbb:0xff4728)
   this.preview.position.set(point.x,height(point.x,point.z),point.z)
  }
  this.r.render(scene,this.cam)
  if(this.safeSand&&!this.terrain.userData.simple){
    const geometry=this.terrain.geometry,pos=geometry.attributes.position,col=[]
    for(let i=0;i<pos.count;i++){
      const v=.96+pos.getY(i)*.055+.054*Math.sin(pos.getX(i)*.7+pos.getZ(i)*1.3)
      col.push(.69*v,.315*v,.104*v)
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
    this.terrain.material.dispose()
    this.terrain.material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
    this.terrain.userData.simple=true
    this.r.render(scene,this.cam)
  }
  const c=this.hud;c.clearRect(0,0,this.w,this.h)
{
  if (!this._trails || this._trails.game !== g) this._trails = { game: g, prev: new Map(), list: [] };
  const tr = this._trails, now = t, alive = new Set();
  for (const u of g.list) {
    if (u.team===1&&!visible(g,u)) continue;
    if (!u.mobile || !u.moving || u.type==='rifle') continue;
    alive.add(u.id);
    const p = { x: u.x, z: u.z }, old = tr.prev.get(u.id);
    if (!old) { tr.prev.set(u.id, p); continue; }
    const dx = p.x - old.x, dz = p.z - old.z, d = Math.hypot(dx, dz);
    if (d < .6 && d <= 3) continue;
    tr.prev.set(u.id, p);
    if (d > 3) continue;
    const nx = dx / d, nz = dz / d, r = u.r || 0;
    tr.list.push({
      ax: old.x - nx * r * 1.2, az: old.z - nz * r * 1.2,
      bx: p.x - nx * r * 1.2, bz: p.z - nz * r * 1.2,
      px: -nz, pz: nx, r, born: now
    });
  }
  for (const id of tr.prev.keys()) if (!alive.has(id)) tr.prev.delete(id);
  tr.list = tr.list.filter(q => now - q.born <= 11);
  if (tr.list.length > 240) tr.list.splice(0, tr.list.length - 240);
  c.save();
  c.lineCap = 'round';
  for (const q of tr.list) {
    const age = now - q.born, a = .23 * Math.max(0, 1 - age / 11);
    if (!a) continue;
    const w = q.r * .5, pts = [];
    for (const side of [-1, 1]) {
      const ox = q.px * w * side, oz = q.pz * w * side;
      const A = this.project({ x: q.ax + ox, z: q.az + oz }, .045);
      const B = this.project({ x: q.bx + ox, z: q.bz + oz }, .045);
      if (!A || !B) { pts.length = 0; break; }
      if (Math.max(A.x, B.x) < 0 || Math.min(A.x, B.x) > this.w ||
          Math.max(A.y, B.y) < 0 || Math.min(A.y, B.y) > this.h) { pts.length = 0; break; }
      pts.push(A, B);
    }
    if (!pts.length) continue;
    c.strokeStyle = `rgba(58,42,28,${a})`;
    c.lineWidth = Math.max(.35, .18 * s);
    c.beginPath();
    c.moveTo(pts[0].x, pts[0].y); c.lineTo(pts[1].x, pts[1].y);
    c.moveTo(pts[2].x, pts[2].y); c.lineTo(pts[3].x, pts[3].y);
    c.stroke();
  }
  c.restore();
}
{
  c.save();
  for (const u of g.list) {
    if (u.team===1&&!visible(g,u)) continue;
    if (u.type !== 'refinery' || u.build || u.hp <= 0) continue;
    const wind = g.storm ? 1.65 : 1;
    for (let side = 0; side < 2; side++) {
      const offsetX = side === 0 ? -1.67 : 1.67;
      const base = this.project({ x: u.x + offsetX, z: u.z - 2.19 }, 5.34);
      if (base.x < -2 * s || base.x > this.w + 2 * s || base.y < -2 * s || base.y > this.h + 2 * s) continue;
      const phase = Number(u.id) * 0.731 + side * 1.913;
      for (let i = 0; i < 7; i++) {
        const age = ((t * 0.19 + i / 7 + phase) % 1 + 1) % 1;
        const rise = age * 2.35;
        const drift = age * age * 2 * wind;
        const curl = Math.sin(age * 5.2 + phase) * 0.16 * age;
        const p = this.project({ x: u.x + offsetX - drift + curl, z: u.z - 2.19 }, 5.34 + rise);
        const radius = (0.24 + age * 0.91) * s;
        if (p.x < -radius || p.x > this.w + radius || p.y < -radius || p.y > this.h + radius) continue;
        const alpha = 0.30 * Math.sin(Math.PI * age) * (0.82 + 0.18 * Math.sin(t * 2.1 + i + phase));
        const gradient = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        gradient.addColorStop(0, `rgba(238,242,247,${alpha})`);
        gradient.addColorStop(0.38, `rgba(220,227,235,${alpha * 0.58})`);
        gradient.addColorStop(1, 'rgba(205,215,225,0)');
        c.fillStyle = gradient;
        c.beginPath();
        c.arc(p.x, p.y, radius, 0, Math.PI * 2);
        c.fill();
      }
    }
    const beacon = this.project({ x: u.x - 1.67, z: u.z - 0.64 }, 7.29);
    const blink = Math.pow(Math.max(0, Math.sin(t * 3.2 + Number(u.id) * 0.47)), 12);
    if (blink > 0.015 && beacon.x >= -s && beacon.x <= this.w + s && beacon.y >= -s && beacon.y <= this.h + s) {
      const radius = 0.18 * s;
      const glow = c.createRadialGradient(beacon.x, beacon.y, 0, beacon.x, beacon.y, radius);
      glow.addColorStop(0, `rgba(255,190,82,${0.9 * blink})`);
      glow.addColorStop(0.25, `rgba(255,145,35,${0.5 * blink})`);
      glow.addColorStop(1, 'rgba(255,120,20,0)');
      c.fillStyle = glow;
      c.beginPath();
      c.arc(beacon.x, beacon.y, radius, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}
  fogWorld(this,g,c)
  const ring=(p,r,color,lw=1.6)=>{
   const q=this.project(p,.08);c.beginPath();c.ellipse(q.x,q.y,r*s,r*s*Math.sin(this.pitch),0,0,2*pi)
   c.strokeStyle=color;c.lineWidth=lw;c.stroke()
  }
  if(mode&&D[mode])ring({x:30,z:65},25,'#9bfff1ac')
  if(mode==='pulse'&&point)ring(point,8,'#ffb73b')
  c.textAlign='center';c.font='bold 12px system-ui'
for(const s of g.sites)if(s.claimed&&mode&&D[mode])ring(s,16,'#9bfff1ac')
siteOverlay(this, g, c, ring, t);
  if(g.tanker){
    const car=g.get(g.tanker)
    if(car){
      ring(car,12,g.guarded?'#78edc370':'#ffb355be',1)
      ring(car,car.r+.5,'#ffde84',2)
      const route=[car,...g.gates.slice(g.gate)]
      c.save();c.beginPath();c.setLineDash([6,8]);c.lineDashOffset=-t*11
      for(const v of route){const p=this.project(v,.24);c.lineTo(p.x,p.y)}
      c.strokeStyle='#ffedafc9';c.lineWidth=2;c.stroke();c.restore()
      for(const [i,v] of g.gates.entries()){
        const next=i===g.gate
        const hue=i<g.gate?'#79f8c8':next?'#ffcf68':'#ffefcc99'
        ring(v,next?2.7+.17*Math.sin(5*t):2.4,hue,next?2.3:1.2)
        const p=this.project(v,4.4)
        c.fillStyle='#13262d';c.beginPath();c.arc(p.x,p.y,11,0,2*pi);c.fill()
        c.strokeStyle=hue;c.lineWidth=1.6;c.stroke();c.fillStyle=hue;c.fillText(i<g.gate?'✓':i+1,p.x,p.y+4)
      }
    }
  }
  for(const u of g.list){
   const seen=u.team!==1||visible(g,u)
   if(!seen)continue
   const sel=selected.includes(u.id)
   const ink=u.team===2?'#ffcf68':u.team?'#ff6e50':'#62ffee'
if(u.jammer&&u.team!==2)ring(u,u.r+.55,'#ffd54a',2)
   if(sel)ring(u,u.r+.45,'#86fff3',2.2)
   if(sel&&(u.type==='tower'||u.type==='bunker'))ring(u,D[u.type].range,'#9afef073',1.2)
   if(u.type==='outpost'&&!u.build)ring(u,22,'#9afef073',1.2)
   if(sel&&u.type==='rig')ring(u,22,g.canDeploy(u)?'#62ffee':'#ffcf68',1.6)
   if(sel&&u.rally){
     const a=this.project(u,.6),b=this.project(u.rally,.15)
     c.beginPath();c.setLineDash([6,7]);c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle='#cffaff';c.lineWidth=1.5;c.stroke();c.setLineDash([])
     ring(u.rally,.7,'#8effed')
   }
   if(sel&&u.path.length){
     c.beginPath();c.setLineDash([6,7])
     for(const v of [u,...u.path]){const p=this.project(v,.22);c.lineTo(p.x,p.y)}
     c.strokeStyle='#e2ffffa0';c.lineWidth=1.6;c.stroke();c.setLineDash([])
   }
   if(sel&&u.type==='service')ring(u,6.4,'#83ffb592',1.25)
   const client=u.repairing?g.get(u.repairing):null
   if(client){
    const from=this.project(u,2.4),to=this.project(client,1.13)
    c.beginPath();c.moveTo(from.x,from.y);c.lineTo(to.x,to.y)
    c.strokeStyle='#9bffd5';c.lineWidth=1.5+Math.sin(23*t);c.shadowBlur=6;c.shadowColor='#00ffff';c.stroke();c.shadowBlur=0
    c.fillStyle='#ccffcc';c.fillRect(to.x-5,to.y-1,10,2);c.fillRect(to.x-1,to.y-5,2,10)
   }
   if(u.type==='miner'&&u.cargo>0){
     const p=this.project(u,2.63)
     c.fillStyle='#19252ee8';c.fillRect(p.x-17,p.y-2,34,6)
     c.fillStyle='#65ffff';c.fillRect(p.x-16,p.y-1,u.cargo/5,4)
   }
   if(u.team===2)ring(u,7.8,u.progress>=1?'#70fff2':'#ffce78')
   if(u.role==='hunter'){
     ring(u,u.r+.35,'#ff5738',2)
     const p=this.project(u,3.25)
     c.fillStyle='#41150f';c.fillRect(p.x-6,p.y-11,12,14)
     c.fillStyle='#ffc473';c.fillText('!',p.x,p.y)
   }
   if(g.war&&!u.mobile&&(u.tier>1||u.upLeft)){
 const p=this.project(u,u.type==='tanker'?3.76:u.type==='relay'||u.type==='power'?6.62:u.type==='hq'?6.8:4.7)
 const color=u.team===1?'#ffd9d2':'#fff4d6'
 const tier=Math.min(3,u.tier||1)
 c.save()
 c.strokeStyle=color;c.lineWidth=1.4;c.lineCap='round';c.lineJoin='round'
 if(tier>=2)for(let i=0;i<tier;i++){
  const y=p.y-10-i*3
  c.beginPath();c.moveTo(p.x-3,y+2);c.lineTo(p.x,y-1);c.lineTo(p.x+3,y+2);c.stroke()
 }
 if(u.upLeft){
  const w=34,ratio=Math.max(0,Math.min(1,1-u.upLeft/(20*tier)))
  c.fillStyle='#19252ee8';c.fillRect(p.x-w/2-1,p.y+5,w+2,4)
  c.fillStyle='#ffcf68';c.fillRect(p.x-w/2,p.y+6,w*ratio,2)
 }
 c.restore()
}
   if(sel||u.team||u.hp<u.max||u.build||u.type==='tanker'){
    const p=this.project(u,u.type==='tanker'?3.76:u.mobile?2.45:u.type==='relay'||u.type==='power'?6.62:u.type==='hq'?6.8:4.7)
    const w=limit(s*u.r*1.47,27,64)
    const ratio=u.team===2?u.progress:u.build?1-u.build/D[u.type].time:u.hp/u.max
    c.fillStyle='#19252ee8';c.fillRect(p.x-w/2-2,p.y-2,w+4,7)
    c.fillStyle=ink;c.fillRect(p.x-w/2,p.y,w*ratio,3)
    if(u.team===2)c.fillText((u.type==='relay'?['A','B','C'][g.team(2).indexOf(u)]||'':'')+Math.floor(100*ratio)+'%',p.x,p.y-5)
   }
  }
  this.dust=this.dust.filter(d=>{
    if(!visible(g,d))return false
    d.t+=dt;const p=this.project(d,.23+d.t*.54)
    c.fillStyle='rgba(255,215,155,'+Math.max(0,.27*(1-d.t))+')'
    c.beginPath();c.arc(p.x+d.t*9,p.y,s*(.18+d.t*.54),0,2*pi);c.fill();return d.t<1
  })
  for(const b of g.bullets){
    if(!visible(g,pos(1)))continue
    const a=1-b.life/b.duration
    function pos(f){return {x:b.x+(b.tx-b.x)*f,z:b.z+(b.tz-b.z)*f}}
    const arc=f=>(b.type==='mortar'?7*Math.sin(pi*f):0)+1.55-f*.72
    const l=Math.max(0,a-.18),u=this.project(pos(l),arc(l)),v=this.project(pos(a),arc(a))
    c.beginPath();c.moveTo(u.x,u.y);c.lineTo(v.x,v.y);c.strokeStyle=b.team?'#ff9b35':'#c3ffff';c.lineWidth=b.type==='rifle'?1.4:3
    c.shadowBlur=11;c.shadowColor=c.strokeStyle;c.stroke();c.shadowBlur=0
  }
  this.fx=this.fx.filter(f=>{
    if(!visible(g,f))return false
    f.t+=dt;const a=limit(f.t/f.ttl,0,1),p=this.project(f,.6)
    c.globalAlpha=1-a
    if(f.type==='mined'){c.fillStyle='#ccfff1';c.font='bold 19px system-ui';c.fillText('+'+Math.round(f.n),p.x,p.y-38-48*a)}
    else if(f.type==='explosion'||f.type==='hit'){
  const R=(n)=>{const v=Math.sin(f.x*127.1+f.z*311.7+n*74.7)*43758.5453;return v-Math.floor(v);};
  const hit=f.type==='hit', m=hit?.8:3.1, q=m*s, e=1-Math.pow(1-a,2), fade=Math.pow(1-a,1.4);
  c.save();
  c.globalCompositeOperation='lighter';
  const flash=q*(hit?.32:.55)*(1-a)*2.2;
  let g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,Math.max(.1,flash));
  g.addColorStop(0,`rgba(255,255,245,${.95*fade})`);
  g.addColorStop(.18,`rgba(255,225,145,${.8*fade})`);
  g.addColorStop(1,'rgba(255,120,20,0)');
  c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,Math.max(.1,flash),0,Math.PI*2);c.fill();
  c.globalCompositeOperation='source-over';
  const smokeY=p.y-q*(hit?.18:.42)*e;
  g=c.createRadialGradient(p.x-q*.12,smokeY,0,p.x-q*.12,smokeY,Math.max(.1,q*(.35+.65*e)));
  g.addColorStop(0,`rgba(45,38,32,${.62*fade})`);
  g.addColorStop(.55,`rgba(105,82,58,${.38*fade})`);
  g.addColorStop(1,'rgba(190,155,105,0)');
  c.fillStyle=g;c.beginPath();c.arc(p.x-q*.12,smokeY,Math.max(.1,q*(.35+.65*e)),0,Math.PI*2);c.fill();
  const lobes=hit?3:7;
  for(let i=0;i<lobes;i++){
    const ang=R(i)*Math.PI*2, d=q*(.08+R(i+20)*.28)*e, rr=q*(hit?.12:.18+R(i+30)*.16)*(1+.45*e);
    const x=p.x+Math.cos(ang)*d, y=p.y+Math.sin(ang)*d*.55-q*.12*e;
    g=c.createRadialGradient(x-rr*.2,y-rr*.25,0,x,y,Math.max(.1,rr));
    g.addColorStop(0,`rgba(255,244,190,${.9*fade})`);
    g.addColorStop(.25,`rgba(255,174,45,${.82*fade})`);
    g.addColorStop(.65,'rgba(190,60,20,0)');
    g.addColorStop(1,'rgba(80,25,8,0)');
    c.fillStyle=g;c.beginPath();c.arc(x,y,Math.max(.1,rr),0,Math.PI*2);c.fill();
  }
  const skirt=q*(.25+.85*e);
  c.strokeStyle=`rgba(205,170,115,${.42*fade})`;c.lineWidth=Math.max(.5,q*.055*(1-a));
  c.beginPath();c.ellipse(p.x,p.y+q*.08,Math.max(.1,skirt),Math.max(.1,skirt*.28),0,0,Math.PI*2);c.stroke();
  c.globalCompositeOperation='lighter';
  const streaks=hit?3:6;
  for(let i=0;i<streaks;i++){
    const ang=R(i+50)*Math.PI*2, len=q*(.25+R(i+60)*.65)*e, x=p.x+Math.cos(ang)*len, y=p.y+Math.sin(ang)*len*.55-q*.25*e;
    c.strokeStyle=`rgba(255,${170+Math.floor(R(i+70)*70)},70,${.75*fade})`;
    c.lineWidth=Math.max(.5,q*.025);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(x,y);c.stroke();
  }
  c.restore();
}
else ring(f,(.28+.72*a)*(f.type==='pulse'?9:2.1),'#aafff4',3)
    c.globalAlpha=1;return a<1
  })
  if(g.storm){
   c.fillStyle='#c9853e1a';c.fillRect(0,0,this.w,this.h)
   c.strokeStyle='#ffe1a44f';c.lineWidth=1;c.beginPath()
   for(let i=0;i<145;i++){const x=((i*637+t*810)%(this.w+160))-130,y=(i*317+t*84)%this.h;c.moveTo(x,y);c.lineTo(x+95,y+10)}
   c.stroke()
  }
 }
}
