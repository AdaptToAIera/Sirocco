import * as T from 'three';
import {photo} from './photos.js';

const bitmaps=new Map(), coats=new Map();
export function bitmap(key){
 if(bitmaps.has(key))return bitmaps.get(key);
 let t;
 if(typeof document==='undefined')t=new T.Texture();
 else{
  t=new T.TextureLoader().load(photo[key]);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
 }
 bitmaps.set(key,t);return t;
}
export function finish(geometry,kind){
if(geometry.attributes.uv)return geometry;
 const p=geometry.attributes.position,n=geometry.attributes.normal;
 const uv=new Float32Array(p.count*2),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),fn=new T.Vector3();
 const scale=kind==='armor'?0.5:0.15;
 for(let i=0;i<p.count;i+=3){
  a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
  ab.subVectors(b,a);ac.subVectors(c,a);fn.crossVectors(ab,ac);
  if(fn.lengthSq()<1e-12&&n)fn.fromBufferAttribute(n,i);
  const x=Math.abs(fn.x),y=Math.abs(fn.y),z=Math.abs(fn.z);
  let u,v;
  if(x>=y&&x>=z){u=a.z;v=a.y;}
  else if(y>=z){u=a.x;v=a.z;}
  else{u=a.x;v=a.y;}
  for(let j=0;j<3;j++){
   const q=j===0?a:j===1?b:c;
   let uu,vv;
   if(x>=y&&x>=z){uu=q.z;vv=q.y;}
   else if(y>=z){uu=q.x;vv=q.z;}
   else{uu=q.x;vv=q.y;}
   uv[(i+j)*2]=uu*scale;uv[(i+j)*2+1]=vv*scale;
  }
 }
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
 return geometry;
}
export function coat(kind){
  if(coats.has(kind)) return coats.get(kind);
  const armor = kind === 'armor';
  const tex = bitmap(kind);
  const mat = new T.MeshStandardMaterial({
    map: tex,
    bumpMap: tex,
    bumpScale: armor ? 0.012 : 0.035,
    roughness: armor ? 0.56 : 0.91,
    metalness: armor ? 0.14 : 0.02,
    vertexColors: true,
    flatShading: true
  });
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `vec3 coatTexel = texture2D(map, vMapUv).rgb;
       float coatLum = dot(coatTexel, vec3(0.2126, 0.7152, 0.0722));
       float coatMul = clamp(${armor ? '(.96+(coatLum-.71)*1.35)' : 'coatLum / 0.28'}, ${armor ? '0.56' : '0.59'}, ${armor ? '1.08' : '1.42'});
       vec3 coatTint = ${armor ? 'vec3(1.0, 0.985, 0.955)' : 'vec3(1.0, 0.975, 0.94)'};
       diffuseColor.rgb *= mix(vec3(1.0), coatTint, (coatMul - 1.0) * 0.12) * coatMul;`
    );
  };
  mat.customProgramCacheKey = () => `coat-${kind}`;
  coats.set(kind, mat);
  return mat;
}
