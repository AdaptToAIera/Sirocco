// Mistral 5 Nano 95B, local PI batch B, rules2-mistral. 300 cases + 6 tie permutations.
export function choose(troops,point,budget){
 const a=troops.filter(t=>t.hp>0&&["scout","tank","mortar"].includes(t.type)&&Math.hypot(t.x-point.x,t.z-point.z)<=12),s={scout:2,tank:5,mortar:4};
 let best={score:0,cost:0,ids:[]};
 const cmp=(x,y)=>{for(let i=0;i<Math.min(x.length,y.length);i++)if(x[i]!=y[i])return x[i]-y[i];return x.length-y.length};
 const take=u=>{let cost=u.reduce((n,t)=>n+t.cost,0);if(cost>budget)return;let score=u.reduce((n,t)=>n+s[t.type],0),ids=u.map(t=>t.id).sort((x,y)=>x-y);if(score>best.score||score==best.score&&(cost<best.cost||cost==best.cost&&cmp(ids,best.ids)<0))best={score,cost,ids}};
 for(let i=0;i<a.length;i++){take([a[i]]);for(let j=i+1;j<a.length;j++){take([a[i],a[j]]);for(let k=j+1;k<a.length;k++)take([a[i],a[j],a[k]])}}
 return best.ids;
}