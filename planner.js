'use strict';
(() => {
  const shift=(a,z)=>({x:a.x+a.nx*z,y:a.y+a.ny*z,offset:z});
  function line(track,car,wet,refine=false){
    const n=track.length, pad=car.width/2+0.42;
    const z=new Float64Array(n), x=z.slice(),y=z.slice();
    const lo=track.map(t=>pad-t.right),hi=track.map(t=>t.left-pad);
    if(lo.some((l,i)=>l>0 || hi[i]<0)) throw Error('Insufficient vehicle clearance');
    // Projected descent on squared second differences. Coarse stencils first.
    // On wet pavement reserve more of the runoff-side margin at both edges.
    const room=1-0.29*wet;
    const tension=refine?0.001*car.mass/1000:0.012+0.041*car.mass/1330+0.02*wet;
    for(const stride of [5,3,2,1]){
      for(let step=0;step<(refine && stride===1 ? 240 : 90);step++){
        for(let i=0;i<n;i++){
          x[i]=track[i].x+track[i].nx*z[i];
          y[i]=track[i].y+track[i].ny*z[i];
        }
        for(let i=0;i<n;i++){
          const a=(i+n-stride)%n,b=(i+stride)%n,c=(i+n-2*stride)%n,d=(i+2*stride)%n;
          const dx=(4+tension)*(x[a]+x[b]-2*x[i])-(x[c]+x[d]-2*x[i]);
          const dy=(4+tension)*(y[a]+y[b]-2*y[i])-(y[c]+y[d]-2*y[i]);
          z[i]=RV.clamp(z[i]+0.078*(dx*track[i].nx+dy*track[i].ny),lo[i]*room,hi[i]*room);
        }
      }
    }
    return z;
  }
  function zones(lap){
    const p=lap.samples,n=p.length, result=[];
    // Unroll at a coasting or driving point so braking can cross the timing line.
    const pivot=p.findIndex(t=>t.brake<0.04);
    if(pivot<0) return [];
    const at=i=>p[(pivot+i)%n];
    let start=-1,last=-1;
    for(let i=0;i<=n;i++){
      if(at(i).brake>=0.04){
        if(start<0) start=i;
        last=i;
      }
      if(start>=0 && (i-last>2 || i===n)){
        const a=at(start),b=at(last+1);
        let j=last+1;
        while(j<last+21 && at(j+1).v<at(j).v) j++;
        const m=at(j);
        if(a.v-m.v>2.8 && last-start>=1)
          result.push({index:(pivot+start)%n,end:(pivot+last+1)%n,apex:(pivot+j)%n,
            s:a.s,entry:a.v,target:m.v,distance:(m.s-a.s+lap.length)%lap.length,
            braking:(b.s-a.s+lap.length)%lap.length});
        start=-1;
      }
    }
    return result.sort((a,b)=>a.s-b.s);
  }
  function plan(track,car,w=RV.standard,refine=false){
    const dry=line(track,car,0,refine);
    const z=w.wet>0?line(track,car,w.wet,refine):dry;
    let best=null;
    for(const scale of [0,0.55,0.8,0.93,1]){
      const path=track.map((a,i)=>shift(a,z[i]*scale));
      // A small, uncertain wet penalty near the estimated rubbered-in dry line.
      const grip=track.map((_,i)=>1-0.065*w.wet*Math.exp(-((z[i]*scale-dry[i])**2)/2));
      const lap=RV.envelope(path,car,w,grip);
      if(!best || lap.time<best.time){
        lap.offsets=path.map(p=>p.offset);
        lap.scale=scale;
        best=lap;
      }
    }
    best.zones=zones(best);
    return best;
  }
  Object.assign(RV,{plan,zones});
})();
