// A* on a bounded grid with exact endpoints, circular collision and visibility pruning.
// Reworked from job 02. Grid identity is an integer; fractional destinations are never keys.
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h))
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function route(start,goal,obstacles,clearance=.65,W=216,H=156){
  const bound=p=>({x:clamp(p.x,1,W-1),z:clamp(p.z,1,H-1)})
  let end=bound(goal)
  function clear(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz||1
    for(const o of obstacles){
      const r=o.r+clearance,x=o.x-a.x,z=o.z-a.z
      if(Math.abs(x)>Math.abs(dx)+r||Math.abs(z)>Math.abs(dz)+r)continue
      const t=clamp((x*dx+z*dz)/ll,0,1)
      if((x-t*dx)**2+(z-t*dz)**2<r*r){
        if(a===start && x*x+z*z<r*r && x*dx+z*dz<0)continue
        return false
      }
    }
    return true
  }
  for(let i=0;i<8;i++){
    const o=obstacles.find(c=>d(c,end)<c.r+clearance)
    if(!o)break
    let a=Math.atan2(start.z-o.z,start.x-o.x),best=Infinity,choice
    for(let k=0;k<32;k++){
      const b=a+k*Math.PI/16,r=o.r+clearance+.12
      const p=bound({x:o.x+r*Math.cos(b),z:o.z+r*Math.sin(b)})
      const score=d(p,start)+2*d(p,goal)
      if(score<best&&clear(p,p)){choice=p;best=score}
    }
    if(!choice)break
    end=choice
  }
  if(clear(start,end))return [end]
  const cols=Math.floor((W-2)/1.5)+1,rows=Math.floor((H-2)/1.5)+1,n=cols*rows
  const cost=new Float32Array(n).fill(Infinity),closed=new Uint8Array(n)
  const open=[], index=(i,j)=>j*cols+i
  let best={x:start.x,z:start.z,g:0},near=d(start,end),sequence=0
  const push=(i,j,prev)=>{
    const x=i*1.5+1,z=j*1.5+1
    if(i<0||x>W-1||j<0||z>H-1)return
    const id=index(i,j)
    if(closed[id])return
    const p={x,z,id,i,j,prev},g=prev.g+d(prev,p)
    if(g+.0001>=cost[id]||!clear(prev.prev?prev:start,p))return
    cost[id]=g;p.g=g;p.h=d(p,end);p.f=g+p.h*1.04;p.seq=sequence++;open.push(p)
    let k=open.length-1
    while(k){
      const q=(k-1)>>1,a=open[k],b=open[q]
      if(a.f>b.f||(a.f===b.f&&a.seq>b.seq))break
      open[k]=b;open[q]=a;k=q
    }
  }
  const i=Math.round((start.x-1)/1.5),j=Math.round((start.z-1)/1.5)
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)push(i+a,j+b,best)
  while(open.length){
    const p=open[0],last=open.pop()
    if(open.length){
      open[0]=last
      let k=0
      for(;;){
        const l=k*2+1,r=l+1
        let m=k
        if(l<open.length&&(open[l].f<open[m].f||(open[l].f===open[m].f&&open[l].seq<open[m].seq)))m=l
        if(r<open.length&&(open[r].f<open[m].f||(open[r].f===open[m].f&&open[r].seq<open[m].seq)))m=r
        if(m===k)break
        const q=open[k];open[k]=open[m];open[m]=q;k=m
      }
    }
    if(closed[p.id])continue
    closed[p.id]=1
    if(p.h<near){best=p;near=p.h}
    if(clear(p,end)){best={...end,prev:p};break}
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(a||b)push(p.i+a,p.j+b,p)
  }
  const points=[]
  for(let p=best;p.prev;p=p.prev)points.push({x:p.x,z:p.z})
  const result=[]
  for(let a=start;points.length;){
    const k=points.findIndex(p=>clear(a,p))
    if(k<0)break
    a=points[k];result.push(a);points.length=k
  }
  return result
}
