'use strict';
(() => {
  function align(ref){
    const a=ref.samples;
    if(!Number.isFinite(ref.time) || ref.time<=0 || a.length<2 || a[0][0]>0 || a.at(-1)[0]<ref.time)
      throw Error('Incomplete lap');
    const points=[], events=[];
    let s=0;
    for(let i=1;i<a.length;i++){
      const [t0,v0,b0]=a[i-1], [t1,v1,b1]=a[i];
      if(![t0,v0,t1,v1].every(Number.isFinite) || t1<=t0 || t1-t0>1.25 || v0<0 || v1<0)
        throw Error('Missing or invalid telemetry');
      const l=Math.max(t0,0), r=Math.min(t1,ref.time);
      if(r<=l) continue;
      const speed=t=>(v0+(v1-v0)*(t-t0)/(t1-t0))/3.6;
      if(!points.length) points.push({s:0,v:speed(0)});
      s+=(r-l)*(speed(l)+speed(r))/2;
      if(b1 && !b0 && t1<=ref.time) events.push(s);
      points.push({s,v:speed(r)});
    }
    if(!(s>0)) throw Error('Zero lap distance');
    return {length:s,events:events.map(x=>x/s),points:points.map(p=>({f:p.s/s,v:p.v}))};
  }
  function compare(lap,ref){
    const {points,events}=align(ref);
    let i=0;
    const errors=lap.samples.map(p=>{
      const f=p.s/lap.length;
      while(i+2<points.length && points[i+1].f<=f) i++;
      const a=points[i],b=points[i+1];
      const actual=a.v+(b.v-a.v)*(f-a.f)/Math.max(b.f-a.f,1e-9);
      return 3.6*(p.v-actual);
    });
    const used=new Set(),deltas=[];
    for(const e of events){
      const near=lap.zones.filter(z=>!used.has(z)).map(z=>({z,d:z.s-e*lap.length}))
        .sort((a,b)=>Math.abs(a.d)-Math.abs(b.d))[0];
      if(near && Math.abs(near.d)<=100){
        used.add(near.z);
        deltas.push(near.d);
      }
    }
    const mean=a=>a.reduce((s,x)=>s+Math.abs(x),0)/a.length;
    return {time:lap.time-ref.time,speedMAE:mean(errors),brakeMAE:deltas.length?mean(deltas):null,
      matched:deltas.length,observed:events.length,extra:lap.zones.length-used.size,points,deltas};
  }
  function fit(track,train){
    let best;
    for(const ratio of [1,1.05,1.1,1.15,1.2]) for(const power of [0.97,1,1.03])
    for(const brake of [24,30,36,42,49]){
      const car={...RV.cars.F1,mu:RV.cars.F1.mu*ratio,power:RV.cars.F1.power*power,brake};
      const lap=RV.plan(track,car),metrics=compare(lap,train);
      const score=metrics.speedMAE+Math.abs(metrics.time)+0.1*(metrics.brakeMAE??100)
        +2*(metrics.observed-metrics.matched)+0.25*metrics.extra;
      if(!best || score<best.score) best={score,ratio,power,car,lap,metrics};
    }
    return best;
  }
  Object.assign(RV,{align,compare,fit});
})();
