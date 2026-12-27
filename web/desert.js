import {bitmap} from './surface.js'
import * as T from 'three'
import {builder} from './models.js'
export function randomSeed(seed){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
let activeFoe={x:184,z:35}
export function height(x,z){
 const a=Math.sin(x*.31+z*.14+Math.cos(z*.32)*1.32),b=Math.sin(z*.45-x*.08+Math.sin(x*.31))
 const l=Math.min(Math.hypot(x-30,z-65),Math.hypot(x-activeFoe.x,z-activeFoe.z))
 const scale=.05+Math.min(1,Math.max(0,(l-12)/9))*.82
 return scale*(.78*a+.34*b+.29*Math.sin(x*.61+z*.13)+.18*Math.cos(z*.97+x*.17))
}
const sandShader=`
float ds_h12(vec2 p) {
  vec3 q = fract(vec3(p.x, p.y, p.x) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float ds_vn(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = ds_h12(i);
  float b = ds_h12(i + vec2(1.0, 0.0));
  float c = ds_h12(i + vec2(0.0, 1.0));
  float d = ds_h12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 desert(vec2 p, float h, float footprint) {
  float hf   = clamp(h * 0.25, 0.0, 1.0);
  float road = clamp(footprint, 0.0, 1.0);

  vec2 w = vec2(ds_vn(p * 0.031), ds_vn(p * 0.031 + vec2(37.2, 11.9))) - 0.5;
  vec2 q = p + w * 16.0;

  float d1    = ds_vn(q * 0.019);
  float d2    = ds_vn(q * 0.047 + vec2(5.3, 9.1));
  float field = d1 * 0.66 + d2 * 0.34;
  float crest = smoothstep(0.52, 0.94, field);

  float ero  = ds_vn(q * 0.095 + vec2(21.7, 4.3));
  float rock = smoothstep(0.56, 0.88, ero) * (0.35 + 0.65 * (1.-smoothstep(0.08, 0.40, field)));

  float tintPatch = ds_vn(p * 0.013 + vec2(64.1, 27.5));
  float local = ds_vn(p * 0.17 + vec2(48.9, 3.7));

  vec2  rd = vec2(0.9336, 0.3584);
  float u  = dot(p, rd) + w.x * 5.0;
  float v  = dot(p, vec2(-rd.y, rd.x)) + w.y * 3.0;
  float r  = ds_vn(vec2(u * 0.33, v * 1.15));
  float rip = 1.0 - abs(r * 2.0 - 1.0);
  rip *= rip;

  float grain = ds_vn(p * 1.9 + vec2(13.3, 77.1));

  vec3 sand   = vec3(0.65, 0.32, 0.12);
  vec3 pale   = vec3(0.90, 0.74, 0.50);
  vec3 shade  = vec3(0.40, 0.19, 0.085);
  vec3 gravel = vec3(0.36, 0.27, 0.21);

  float tone = clamp(field * 0.62 + hf * 0.5 + (tintPatch - 0.5) * 0.18, 0.0, 1.0);
  vec3 col = mix(shade, sand, smoothstep(0.05, 0.90, tone));
  col = mix(col, pale, crest * (0.28 + 0.46 * hf) * (0.70 + 0.30 * tintPatch));
  col = mix(col, gravel, rock * 0.55 * (1.0 - road));
  col *= 0.93 + 0.14 * local;
  col *= 1.0 + (rip - 0.40) * 0.13 * (1.0 - road) * (0.55 + 0.45 * local);
  col *= 0.97 + 0.06 * grain;
  col *= 1.0 + (ds_h12(floor(p * 6.0) + 3.0) - 0.5) * 0.045 * (0.4 + 0.6 * grain);

  vec3 roadC = mix(vec3(0.49, 0.21, 0.074), vec3(0.63, 0.31, 0.13), grain);
  col = mix(col, roadC * (0.94 + 0.12 * tintPatch), road * 0.88);

  float angle = v*11.0+sin(u*.9+v*.63)+local*4.;
  col *= 1. + (.040*sin(angle)+.016*sin(2.*angle))*(1.-smoothstep(1.,2.,fwidth(angle)));
  col *= 0.96 + .09*ds_h12(floor(p*46.));
  return col;
}
`
export function landscape(game){
 activeFoe=game.foe||{x:184,z:35}
 const g=new T.PlaneGeometry(game.W+80,game.H+80,Math.round((game.W+80)*1.28),Math.round((game.H+80)*1.28));g.rotateX(-Math.PI/2);g.translate(game.W/2,0,game.H/2)
 const pos=g.attributes.position
 for(let i=0;i<pos.count;i++)pos.setY(i,height(pos.getX(i),pos.getZ(i)))
 g.computeVertexNormals()
const palette=["vec3(1.04,.96,.82)", "vec3(1.04,.96,.82)", "vec3(.84,1.42,2.1)", "vec3(1.35,.72,.32)", "vec3(.37,.45,.57)", "vec3(1.16,.94,.82)"][game.level]
 const mat=new T.MeshStandardMaterial({roughness:1})
 mat.onBeforeCompile=shader=>{shader.uniforms=shader.uniforms||{};
   shader.uniforms.uSand= {value:bitmap('sand')}
   shader.uniforms.uStone={value:bitmap('stone')}
   shader.vertexShader='varying vec3 vSand;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSand=position;')
   shader.fragmentShader='varying vec3 vSand;\nuniform sampler2D uSand;\nuniform sampler2D uStone;\n'+sandShader+shader.fragmentShader.replace('#include <color_fragment>',`
vec2 q=vSand.xz;
vec2 loc=q-vec2(30.,65.);
float road=(1.-smoothstep(1.35,2.72,abs(loc.y+.53*loc.x)))*(1.-smoothstep(8.,18.,length(loc)));
vec3 base=desert(q,vSand.y,road)*${palette};
float n0=ds_vn(q*.19);
float n1=ds_vn(q*.071+vec2(17.3,9.1));
vec2 warp=vec2(ds_vn(q*.043+vec2(3.7,8.2)),ds_vn(q*.043+vec2(19.1,2.6)))-.5;
mat2 rot=mat2(.9510565,-.3090170,.3090170,.9510565);
vec2 uvFine=q/12.0+warp*.11;
vec2 uvCoarse=rot*(q/29.0+warp*.23)+vec2(.37,.61);
vec3 sandFine=texture2D(uSand,uvFine).rgb;
vec3 sandCoarse=texture2D(uSand,uvCoarse).rgb;
float lf=dot(sandFine,vec3(.2126,.7152,.0722));
float lc=dot(sandCoarse,vec3(.2126,.7152,.0722));
float sf=clamp(lf/.37,.35,2.2);
float sc=clamp(lc/.37,.35,2.2);
float grain=clamp((sf-1.)*.62+(sc-1.)*.38,-.28,.28);
vec2 windDir=normalize(vec2(.91,.41));
vec2 windSide=vec2(-windDir.y,windDir.x);
float dune=ds_vn(q*.031+warp*1.7);
float phase=dot(q,windDir)*.88+dot(q,windSide)*.13+warp.x*3.4+dune*5.0+(ds_vn(q*.37+warp*.21)-.5)*2.6+n0*.7;
float ridge=sin(phase);
float ridge2=sin(phase*2.07+ds_vn(q*.23)*4.0);
float ripple=(ridge*.72+ridge2*.28)*.5+.5;
float slope=cos(phase)*.72+cos(phase*2.07+ds_vn(q*.23)*4.0)*.28;
float aa=max(fwidth(phase)*.32,.055);
float rippleAA=1.-smoothstep(.10,.42,aa);
float crest=smoothstep(.48,.94,ripple)*rippleAA;
float trough=smoothstep(.08,.52,1.-ripple)*rippleAA;
float sunEdge=smoothstep(.12,.82,slope)*rippleAA;
float shadeEdge=smoothstep(.12,.82,-slope)*rippleAA;
float powder=smoothstep(.48,.78,n1+sc*.12);
float mineral=smoothstep(.57,.79,n0*.55+n1*.45+warp.y*.18);
vec2 stoneUV=rot*(q/7.5+warp*.08);
vec3 stone=texture2D(uStone,stoneUV).rgb;
float sl=dot(stone,vec3(.2126,.7152,.0722));
float stoneN=clamp(sl/.43,.25,2.0);
float fissure=1.-smoothstep(.018,.075,abs(sl-.43));
fissure*=smoothstep(.42,.72,mineral);
vec3 drySand=base*vec3(1.075,1.035,.955);
vec3 vein=base*vec3(.57,.60,.61);
vec3 col=mix(drySand,vein,mineral*.72);
col*=1.+grain*(.24+.24*n1);
col*=1.+(powder-.5)*.16;
col*=1.+crest*.10*(.55+.45*n1)-sunEdge*.055;
col*=1.-trough*.05-shadeEdge*.08;
col*=mix(1.,stoneN,.10+.20*mineral*mineral);
col*=1.-fissure*.34;
float streakPhase=dot(q,windSide)*2.8+ds_vn(q*.16+vec2(8.1,2.4))*5.0;
float streak=1.-smoothstep(.025,.11,abs(sin(streakPhase)));
streak*=smoothstep(.52,.76,n1)*(1.-smoothstep(1.35,2.72,abs(loc.y+.53*loc.x)));
col*=1.-streak*.13;
col=mix(col,base,road*.88);
diffuseColor.rgb=col;
const int rgLevel = ${game.level};

  float rgFadeMask=smoothstep(7.,17.,min(distance(q,vec2(30.,65.)),distance(q,vec2(${game.foe.x.toFixed(3)},${game.foe.z.toFixed(3)}))));
vec2 rgWarp=vec2(ds_vn(q*.031+vec2(11.7,4.3)),ds_vn(q*.031+vec2(2.9,23.6)))-.5;
  vec2 rgP=q+rgWarp*vec2(34.,27.);
  float rgBank=sin(rgP.x*.105+rgP.y*.047+ds_vn(q*.052+vec2(7.1,3.8))*5.2);
  float rgBankMask=smoothstep(.18,.82,rgBank)*smoothstep(.22,.68,n1);
  float rgLip=smoothstep(.72,.96,rgBank)*smoothstep(.30,.72,n0);
  float rgTrough=smoothstep(.12,.72,-rgBank)*smoothstep(.20,.70,n1);
  float rgDune=sin(rgP.x*.19-rgP.y*.083+ds_vn(q*.067+vec2(5.4,16.2))*4.1);
  float rgDuneMask=smoothstep(.05,.88,rgDune)*smoothstep(.24,.76,n0);
  float rgDust=smoothstep(.58,.94,ds_vn(q*.041+vec2(21.4,8.8)))*smoothstep(.30,.78,n1);
  float rgBasalt=smoothstep(.42,.76,n1)*smoothstep(.28,.68,ds_vn(q*.083+vec2(13.2,6.7)));
  float rgShade=rgBankMask*.12+rgTrough*.16+rgDuneMask*.10+rgDust*.08+rgBasalt*.13;
  float rgLight=rgLip*.20+rgDuneMask*.07-rgTrough*.10-rgBasalt*.08;
float rgMul=clamp(rgLight-rgShade*.65,-.35,.24);
  vec3 rgTint=vec3(1.+rgMul*.72,1.+rgMul*.48,1.+rgMul*.30);
  if(rgLevel==2)rgTint=mix(rgTint,vec3(.82,.91,1.10),rgTrough*.72);
  if(rgLevel==3)rgTint=mix(rgTint,vec3(1.10,.88,.68),rgDust*.62);
  if(rgLevel==4)rgTint=mix(rgTint,vec3(.72,.70,.68),rgBasalt*.78);
  if(rgLevel==5)rgTint=mix(rgTint,vec3(1.10,.91,.80),rgDuneMask*.58);
  diffuseColor.rgb*=mix(vec3(1.),rgTint,rgFadeMask);

{
  vec2 rrA=vec2(30.,65.),rrB=vec2(39.,59.),rrC=vec2(39.,70.),rrD=vec2(48.,67.);
  vec2 rrAB=rrB-rrA,rrCD=rrD-rrC,rrCB=rrB-rrC;
  float rrT=clamp(dot(q-rrC,rrCD)/dot(rrCD,rrCD),0.,1.);
  float rrF=clamp(dot(q-rrC,rrCB)/dot(rrCB,rrCB),0.,1.);
  vec2 rrP=rrC+rrCD*rrT;
  vec2 rrQ=rrC+rrCB*rrF;
  rrP+=vec2(sin(rrT*6.2831)*.42,sin(rrT*9.4248)*.24)*sin(rrT*3.14159);
  rrQ+=vec2(sin(rrF*7.5398)*.34,cos(rrF*6.2831)*.28)*sin(rrF*3.14159);
  float rrD1=length(q-rrP),rrD2=length(q-rrQ);
  float rrW1=mix(.72,1.08,rrT),rrW2=mix(.58,.88,rrF);
  float rrN=ds_vn(q*.37+vec2(11.7,4.3));
  float rrE1=rrW1*(.82+rrN*.38),rrE2=rrW2*(.78+rrN*.42);
  float rrApron=(1.-smoothstep(2.2,5.8,length(q-rrA)))+(1.-smoothstep(2.0,5.2,length(q-rrB)))+(1.-smoothstep(2.4,5.8,length(q-rrC)))+(1.-smoothstep(2.2,5.4,length(q-rrD)));
  float rrDirt=max(1.-smoothstep(rrE1,rrE1+2.5,rrD1),1.-smoothstep(rrE2,rrE2+2.2,rrD2));
  vec2 rrPos=q;
vec2 rrDepot_AB=rrB-rrA;
vec2 rrDepot_AP=rrPos-rrA;
float rrDepot_Len=max(dot(rrDepot_AB,rrDepot_AB),1e-5);
float rrDepot_t=clamp(dot(rrDepot_AP,rrDepot_AB)/rrDepot_Len,0.,1.);
vec2 rrDepot_Closest=rrA+rrDepot_t*rrDepot_AB;
float rrDepot_Dist=length(rrPos-rrDepot_Closest);
float rrDepot_Lane=1.0-smoothstep(.18,.42,rrDepot_Dist);
rrDirt=max(rrDirt,rrDepot_Lane*(.35+.65*rrN));
rrDirt=max(rrDirt,clamp(rrApron,0.,1.)*.72);
  rrDirt*=smoothstep(.12,.72,ds_vn(q*.19+vec2(2.4,8.8))*.55+.45);
vec3 rrDust=vec3(.53,.27,.12);
  float rrL=clamp(lf*.72+lc*.28,0.,1.);
  rrDust*=mix(.82,1.12,rrL);
  diffuseColor.rgb=mix(diffuseColor.rgb,rrDust,rrDirt*.48);
  vec2 rrN1=normalize(rrCD+vec2(-rrCD.y,rrCD.x)*.015);
  vec2 rrN2=normalize(rrCB+vec2(-rrCB.y,rrCB.x)*.015);
  float rrS1=dot(q-rrP,vec2(-rrN1.y,rrN1.x));
  float rrS2=dot(q-rrQ,vec2(-rrN2.y,rrN2.x));
  float rrG1=abs(abs(rrS1)-.43),rrG2=abs(abs(rrS2)-.36);
  float rrT1=(1.-smoothstep(.10,.25+rrN*.12,rrG1))*smoothstep(.04,.20,rrE1-rrD1);
  float rrT2=(1.-smoothstep(.08,.22+rrN*.13,rrG2))*smoothstep(.03,.18,rrE2-rrD2);
rrT1*=smoothstep(.08,.32,rrT)*(1.0-smoothstep(.82,1.,rrT));
rrT2*=smoothstep(.06,.28,rrF)*(1.0-smoothstep(.84,1.,rrF));
  float rrTrack=max(rrT1,rrT2*.72);
  rrTrack*=smoothstep(.18,.62,ds_vn(q*.53+vec2(7.1,1.9))*.6+.4);
  diffuseColor.rgb*=1.-rrTrack*mix(.25,.42,clamp(lc+.18,0.,1.));
  float rrBerm1=(1.-smoothstep(.08,.30,abs(rrG1-.34)))*smoothstep(.02,.18,rrE1-rrD1);
  float rrBerm2=(1.-smoothstep(.07,.27,abs(rrG2-.29)))*smoothstep(.02,.16,rrE2-rrD2);
  float rrBerm=max(rrBerm1,rrBerm2*.7)*rrN;
  diffuseColor.rgb*=1.+rrBerm*.10;
  float rrOil=1.-smoothstep(.05,.19,length(fract(q*.73+vec2(.31,.67))-.5));
  rrOil*=rrTrack*smoothstep(.58,.82,ds_vn(q*.41+vec2(4.6,13.2)));
  diffuseColor.rgb*=1.-rrOil*.24;
}
{
    vec2 yp_c0 = vec2(30.0, 65.0);
    vec2 yp_c1 = vec2(${game.foe.x.toFixed(3)}, ${game.foe.z.toFixed(3)});
    vec2 yp_qc0 = q - yp_c0;
    vec2 yp_qc1 = q - yp_c1;
    vec2 yp_yp = dot(yp_qc0, yp_qc0) < dot(yp_qc1, yp_qc1) ? yp_qc0 : yp_qc1;
    float yp_r = length(yp_yp);
    if (yp_r < 6.6) {
        float yp_a = atan(yp_yp.y, yp_yp.x);
        float yp_oct = 6.3 * cos(3.14159265 / 8.0) / cos(mod(yp_a + 3.14159265 / 8.0, 3.14159265 / 4.0) - 3.14159265 / 8.0);
        float yp_wear = ds_vn(q * 0.7);
        float yp_edge = yp_oct + (yp_wear - 0.5) * 0.34;
        float yp_pad = 1.0 - smoothstep(yp_edge - 0.22, yp_edge, yp_r);
        float yp_ann = smoothstep(4.5, 4.72, yp_r) * yp_pad;
        vec2 yp_cell = abs(fract((yp_yp + 0.65) / 1.3) - 0.5) * 1.3;
        float yp_seam = 1.0 - smoothstep(0.025, 0.075, min(yp_cell.x, yp_cell.y));
        float yp_chip = smoothstep(0.28, 0.72, ds_vn(q * 2.1 + 17.0));
        vec3 yp_concrete = vec3(0.23, 0.18, 0.13) * (0.82 + 0.28 * yp_wear);
        yp_concrete *= 1.0 - yp_seam * (0.24 + 0.18 * yp_chip);
        float yp_haz = smoothstep(yp_edge - 0.62, yp_edge - 0.48, yp_r) * yp_pad;
        float yp_stripe = step(0.5, fract((yp_yp.x + yp_yp.y) * 0.72));
        float yp_broken = smoothstep(0.22, 0.68, ds_vn(q * 3.3 + 41.0));
        vec3 yp_paint = mix(vec3(0.34, 0.19, 0.055), vec3(0.055, 0.05, 0.043), yp_stripe);
        yp_concrete = mix(yp_concrete, yp_paint, yp_haz * yp_broken * 0.72);
        float yp_rail = (1.0 - smoothstep(0.055, 0.12, abs(abs(yp_yp.x) - 1.25))) * smoothstep(4.5, 4.8, yp_yp.y) * (1.0 - smoothstep(6.0, 6.3, yp_yp.y));
        float yp_marker = (1.0 - smoothstep(0.09, 0.18, length(yp_yp - vec2(1.25, 5.15)))) + (1.0 - smoothstep(0.09, 0.18, length(yp_yp - vec2(-1.25, 5.15))));
        yp_concrete = mix(yp_concrete, vec3(0.12, 0.105, 0.085), yp_rail * 0.8);
        yp_concrete = mix(yp_concrete, vec3(0.65, 0.25, 0.035), clamp(yp_marker, 0.0, 1.0) * 0.85);
        float yp_mix = yp_pad * (0.72 + 0.28 * yp_ann);
        diffuseColor.rgb = mix(diffuseColor.rgb, yp_concrete, yp_mix);
    }
}
   vec2 edge=min(q,vec2(${game.W}.0,${game.H}.0)-q);
   float rim=min(edge.x,edge.y);
   diffuseColor.rgb*=mix(vec3(.37,.32,.32),vec3(1.),smoothstep(-2.,.08,rim));
   diffuseColor.rgb+=vec3(.72,.49,.14)*(1.-smoothstep(.03,.095,abs(rim)))*step(.45,fract((q.x+q.y)*.45));
   `)
 }
 mat.customProgramCacheKey=()=>'desert-landscape-'+game.level+'-'+game.W+'x'+game.H+'-'+game.foe.x.toFixed(2)+','+game.foe.z.toFixed(2)
 const land=new T.Mesh(g,mat);land.receiveShadow=true
 return land
}
export function rocks(game){
 const r=randomSeed(84377+game.level+(game.campaign?.seed||0)),{add,box,end}=builder()
 const rnd=(a,b)=>a+(b-a)*r()
const rock=(x,z,rad,h,shade=0)=>{
 const palettes=[
  [0x8f6650,0x6f5144,0xa17b60,0x7d5b49,0x967058,0x654b40,0xb08a6c,0xc09a7b],
  [0xa39b88,0x7d786c,0xb5ad98,0x918a7b,0xa79e89,0x6f6b61,0xc2b9a3,0xcec5af],
  [0x805443,0x593e35,0x956650,0x6d493d,0x875a47,0x503a33,0xa47760,0xb28a70],
  [0x454746,0x303334,0x555653,0x3b3e3d,0x494b48,0x292c2d,0x60615c,0x6d6c64],
  [0x947044,0x685137,0xa58355,0x7d603e,0x8e6d45,0x594733,0xb39564,0xc0a474]
 ];
 const bands=palettes[Math.max(1,Math.min(5,game.level))-1],base=height(x,z)-.39;
 const n=9+Math.floor(r()*5),rot=r()*6.283,leanX=rnd(-.22,.22)*rad,leanY=rnd(-.22,.22)*rad;
 const bins=Array.from({length:4},()=>[]),radii=Array.from({length:n},()=>rnd(.68,1.08));
 const levels=[0,.18,.43,.7,1],caps=[],topScale=rnd(.24,.8),topH=h*rnd(.72,1.12);
 for(let i=0;i<n;i++){
  const a=rot+i/n*6.283+rnd(-.09,.09),rr=radii[i]*rad,ca=Math.cos(a),sa=Math.sin(a);
  const cap=topH*rnd(.82,1.08),pts=[];
  for(let j=0;j<5;j++){
   const t=levels[j],under=j===2?rnd(.72,.94):1,groove=j===1?rnd(.88,1.04):1;
   const taper=j===4?topScale:1-t*.48,spread=rr*taper*under*groove,dx=leanX*t,dz=leanY*t;
const y=cap*t+rnd(-.055,.055)*h-(j===0?.32:.08);
   pts.push([ca*spread+dx,y,sa*spread+dz]);
  }
  caps.push(pts);
 }
 for(let i=0;i<n;i++){
  const next=(i+1)%n;
  for(let j=0;j<4;j++){
   const p=caps[i][j],q=caps[i][j+1],p2=caps[next][j],q2=caps[next][j+1],b=j;
   bins[b].push(...p,...q,...q2,...p,...q2,...p2);
  }
 }
const center=[leanX,topH*rnd(.9,1.04),leanY];
 for(let i=0;i<n;i++)bins[3].push(...caps[i][4],...center,...caps[(i+1)%n][4]);
 for(let b=0;b<4;b++){
  if(!bins[b].length)continue;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(bins[b],3));
  g.computeVertexNormals();
  const col=new T.Color(bands[Math.min(bands.length-1,b+Math.floor(r()*2))]).multiplyScalar(1+shade);
  add(g,col,x,base,z);
 }
}
 const pebble=new T.DodecahedronGeometry(1,0)
 const stones=[0x9c5535,0xb87246,0xca8048,0x87523a,0xd89a5c]
 const gravel=(x,z,size)=>{
    add(pebble.clone().scale(size,size*rnd(.34,.85),size*rnd(.51,1.31)),stones[Math.floor(r()*5)],x,height(x,z),z,r()*.34,r()*6,.22)
 }
 const areas=game.rocks.slice()
 for(let i=0;i<45;i++){
  const side=i%4
  areas.push({x:side===0?-8:side===1?game.W+8:r()*game.W,z:side===2?-9:side===3?game.H+9:r()*game.H,r:3+5*r()})
 }
 for(const a of areas){
   rock(a.x,a.z,a.r*.78,a.r*rnd(.81,1.55))
   for(let j=0;j<6;j++){
    const ang=j*1.04+r()*.35,w=rnd(.23,.45)*a.r
    rock(a.x+Math.sin(ang)*a.r*.58,a.z+Math.cos(ang)*a.r*.56,w,w*rnd(.85,1.7),rnd(-.19,.06))
   }
   for(let j=0;j<40;j++){
     let angle=r()*6.28,d=a.r*(1+r()*.64)
     gravel(a.x+Math.sin(angle)*d,a.z+Math.cos(angle)*d,rnd(.1,.51))
   }
 }
 for(let i=0;i<300;i++){
   const x=r()*game.W,z=r()*game.H
   for(let j=0;j<r()*9;j++)gravel(x+r()*2,z+r()*1.25,rnd(.06,.257))
   if(i%3===0)for(let k=0;k<6;k++){
     box(k%2?0xa66933:0xd19b56,x+r()*.46,height(x,z)+.13,z+r()*.4,.057,rnd(.36,.67),.076,r()-.5,r()*6,r()*2-1)
   }
 }
 pebble.dispose()
 return end().body
}
export function minerals(seed=744){const {cyl,end}=builder(),r=randomSeed(seed),out=[];const yaw=r()*6.283,clusters=[[-1.25,-.55],[.95,-.85],[.15,1.35]];for(let c=0;c<3;c++){const [cx,cz]=clusters[c],n=c===1?7:7;for(let i=0;i<n;i++){const a=r()*6.283,d=Math.sqrt(r())*1.05,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,rad=.115+r()*.155,h=.48+r()*1.48,base=-.12,top=base+h,shaft=h*.72,tip=h-shaft,col=[0x008f83,0x00a89a,0x007f78,0x00b8a6][Math.floor(r()*4)];out.push(cyl(col,x,base+shaft/2,z,rad*.82,rad,shaft,6,0,yaw,0));out.push(cyl(0x8affdf,x,base+shaft+tip/2,z,0,rad*.82,tip,6,0,yaw,0));}}for(let i=0;i<35;i++){const a=r()*6.283,d=Math.sqrt(r())*2.45,x=Math.cos(a)*d,z=Math.sin(a)*d,rad=.035+r()*.055,h=.025+r()*.045;out.push(cyl(0x073f42,x,0,z,rad*1.6,rad*2,h*2));}return end().body}
