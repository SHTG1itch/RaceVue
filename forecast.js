'use strict';
// One sample ahead. This module accepts motion only, never an evaluation brake channel.
const groups={9541:'Spielberg',9570:'Spa',9586:'Monza',9627:'Interlagos',9865:'Interlagos',9935:'Spa',9943:'Silverstone'};
function motion(r,channels){
  const aux=channels[[r.session,r.driver,r.lap].join('-')];
  if(!aux || aux.length!==r.samples.length) throw Error('Unaligned channels');
  return r.samples.map(([t,v],i)=>{
    const [throttle,gear,rpm]=aux[i];
    if(![t,v,throttle,gear,rpm].every(Number.isFinite)) throw Error('Invalid motion');
    return {t,v:v/3.6,throttle:Math.min(100,throttle),gear,rpm};
  });
}
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
function reference(laps){
  const sources=laps.map(r=>RV.align(r));
  const length=median(sources.map(r=>r.length));
  const events=sources.map(x=>x.events.map(f=>f*length));
  const speed=Array.from({length:Math.ceil(length/10)},(_,j)=>median(sources.map(r=>
    (r.points.find(p=>p.f*length>=j*10)??r.points.at(-1)).v)));
  return {length,events,speed};
}
function stream(points,ref,horizon=1){
  let s=0;
  const rows=[];
  for(let i=1;i<points.length;i++){
    const p=points[i],a=points[i-1],b=points[Math.max(0,i-2)];
    if(p.t<=a.t) throw Error('Nonmonotonic time');
    if(p.t<=0) continue;
    const dt=Math.min(p.t,p.t-a.t);
    s+=dt*(p.v+.5*(a.v-p.v)*dt/(p.t-a.t));
    const at=horizon<0?s-dt*(p.v+a.v)/2:s+horizon*.25*p.v;
    const near=ref.events.map(xs=>xs.reduce((best,x)=>Math.abs(x-at)<Math.abs(best)?x-at:best,Infinity));
    const support=radius=>near.filter(d=>Math.abs(d)<radius).length/near.length;
    const speed=d=>ref.speed[Math.min(ref.speed.length-1,Math.max(0,Math.round((at+d)/10)))];
    const x=[p.v,p.throttle,p.gear,p.rpm,p.throttle-a.throttle,p.gear-a.gear,
      (p.v-a.v)/(p.t-a.t),(p.v-b.v)/(p.t-b.t),p.rpm-a.rpm,
      support(30),support(70),median(near),p.v-speed(0),p.v-speed(45),p.v-speed(100),
      speed(-50)-speed(50),speed(0)-speed(110),speed(40)-speed(140)];
    rows.push({i,t:p.t,at,x});
  }
  return rows;
}
// Shallow randomized trees, bounded depth and minimum leaf support.
// Train on other circuits only. Lap coordinates and identity are never split features.
function forest(rows){
  let state=18273;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  function tree(a,depth){
    let count=0;
    for(const p of a) count+=p.y;
    const prob=(count+.5)/(a.length+1);
    if(depth===0 || count<5 || a.length-count<5 || a.length<36) return prob;
    let best=-Infinity,col,cut;
    for(let k=0;k<14;k++){
      const j=Math.floor(rand()*a[0].x.length),v=a[Math.floor(rand()*a.length)].x[j];
      let n=0,c=0;
      for(const p of a) if(p.x[j]<=v){n++;c+=p.y}
      if(n<16 || n>a.length-16) continue;
      const score=c*c/n+(count-c)**2/(a.length-n);
      if(score>best){best=score;col=j;cut=v}
    }
    if(col===undefined) return prob;
    const left=[],right=[];
    for(const p of a) (p.x[col]<=cut?left:right).push(p);
    return {col,cut,left:tree(left,depth-1),right:tree(right,depth-1)};
  }
  const trees=Array.from({length:24},()=>tree(rows.filter(()=>rand()<.75),8));
  return x=>{
    let total=0;
    for(let node of trees){
      while(typeof node!=='number') node=x[node.col]<=node.cut?node.left:node.right;
      total+=node;
    }
    return total/trees.length;
  };
}
function calls(rows,threshold){
  const out=[];
  let active=false;
  for(const p of rows){
    if(!active && p.prob>=threshold){out.push(p);active=true}
    else if(p.prob<threshold*.6) active=false;
  }
  return out;
}
module.exports={groups,motion,reference,stream,forest,calls};
