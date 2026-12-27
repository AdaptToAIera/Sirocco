import * as T from 'three';
import {height} from './desert.js';
import {builder} from './models.js';

const cache={};
function make(kind){
 if(cache[kind])return cache[kind];
 const b=builder();
 if(kind==='salvage'){
  b.box(0x292b2c,0,.12,0,1.9,.18,1.25);
  for(let i=-1;i<=1;i++)b.box(0x66594a,0,.25,i*.38,1.75,.12,.28);
  for(const x of[-.82,.82])for(const z of[-.48,.48]){
   b.box(0xf2a51a,x,.34,z,.28,.12,.28);
   b.box(0x17191a,x,.41,z,.12,.13,.29,0,.7,0);
  }
  b.cyl(0x8b3f2c,-.48,.65,-.12,.22,.22,.75,10);
  b.cyl(0x3e6f78,.05,.58,.18,.18,.18,.62,10);
  b.cyl(0xb08a32,.48,.52,-.2,.15,.15,.5,8);
  b.box(0x777b78,-.48,.98,-.12,.34,.08,.34);
  b.box(0x555b5c,0,.48,0,1.65,.1,.1,0,0,.55);
  b.box(0x555b5c,0,.48,0,1.65,.1,.1,0,0,-.55);
 }else{
  b.cyl(0x343b40,0,.12,0,1.12,1.2,.24,20);
  b.cyl(0x59666b,0,.28,0,.82,.9,.18,16);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   b.box(0x20c9e8,Math.cos(a)*.72,.38,Math.sin(a)*.72,.48,.1,.16,0,-a,0);
  }
  b.cyl(0x252d32,0,.72,0,.25,.32,.85,12);
  b.cyl(0x20c9e8,0,1.18,0,.12,.12,.12,10);
  for(let i=0;i<3;i++){
   const a=i*Math.PI*2/3;
   b.cyl(0x71858a,Math.cos(a)*.48,.48,Math.sin(a)*.48,.09,.09,.65,8,0,0,Math.PI/2);
   b.box(0x4b565b,Math.cos(a)*.72,.25,Math.sin(a)*.72,.12,.5,.12,Math.sin(a)*.45,0,-Math.cos(a)*.45);
  }
 }
 const body=b.end().body;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.45,emissive:kind==='spring'?0x063b46:0x241300,emissiveIntensity:kind==='spring'?.65:.25});
 return cache[kind]={body,mat};
}
export function siteMeshes(view,game){
 for(const s of game.sites||[]){
  const k=make(s.kind),m=new T.Mesh(k.body,k.mat);
  m.position.set(s.x,height(s.x,s.z),s.z);
  m.castShadow=m.receiveShadow=true;
  view.scene.add(m);
 }
}
export function siteOverlay(view,g,c,ring,t){
  c.save();
  for(const s of g.sites||[]){
const p=view.project(s,2.4), gold=s.kind==='salvage', col=gold?'#ffd700':'#00ffff';
if(!s.claimed)ring(s,5,col,s.contested?2:1);
    if(s.claimed){
      c.fillStyle='#101820';c.beginPath();c.arc(p.x,p.y,5,0,Math.PI*2);c.fill();
      c.strokeStyle=col;c.lineWidth=1.5;c.beginPath();c.moveTo(p.x-2,p.y);c.lineTo(p.x-.5,p.y+2);c.lineTo(p.x+3,p.y-2);c.stroke();
      continue;
    }
    c.fillStyle='rgba(8,14,20,.88)';c.beginPath();c.arc(p.x,p.y,16,0,Math.PI*2);c.fill();
    c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=1;c.stroke();
    const prog=Math.max(0,Math.min(1,s.progress||0));
    c.strokeStyle=col;c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,16,-Math.PI/2,-Math.PI/2+Math.PI*2*prog);c.stroke();
    if(s.contested){
      c.strokeStyle='#ff7b72';c.lineWidth=1.5;c.beginPath();c.arc(p.x,p.y,19,t*2,t*2+Math.PI);c.stroke();
    }
    c.fillStyle=col;c.font='bold 9px monospace';c.textAlign='center';c.textBaseline='middle';
    c.fillText(gold?'+350':'EMP',p.x,p.y);
  }
  c.restore();
}
