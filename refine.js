'use strict';
(() => {
  // Reduce isolated curvature peaks without moving a station outside its
  // measured corridor. Momentum accelerates projected descent. The update
  // penalizes normal second differences, with a quadratic tail on sharp turns.
  function smooth(track,offset,w,car,iterations=550){
    const n=track.length, pad=car.width/2+.42,room=1-.29*w.wet;
    const lo=track.map(p=>(pad-p.right)*room),hi=track.map(p=>(p.left-pad)*room);
    const x=new Float64Array(n),y=x.slice(),gx=x.slice(),gy=x.slice();
    const z=Float64Array.from(offset),old=z.slice();
    for(let k=0;k<iterations;k++){
      const beta=k/(k+4);
      for(let i=0;i<n;i++){
        const d=z[i]+beta*(z[i]-old[i]);
        old[i]=z[i];z[i]=d;
        x[i]=track[i].x+d*track[i].nx;y[i]=track[i].y+d*track[i].ny;
      }
      for(let i=0;i<n;i++){
        const a=(i+n-1)%n,b=(i+1)%n;
        let dx=x[a]+x[b]-2*x[i],dy=y[a]+y[b]-2*y[i];
        const ux=x[b]-x[a],uy=y[b]-y[a];
        const proj=(dx*ux+dy*uy)/Math.max(.01,ux*ux+uy*uy);
        dx-=proj*ux;dy-=proj*uy;
        const f=Math.min(1,(dx*dx+dy*dy)/(.45*.45));
        gx[i]=dx*f;gy[i]=dy*f;
      }
      for(let i=0;i<n;i++){
        const a=(i+n-1)%n,b=(i+1)%n;
        const grad=(gx[a]-2*gx[i]+gx[b])*track[i].nx+(gy[a]-2*gy[i]+gy[b])*track[i].ny;
        z[i]=RV.clamp(z[i]-.025*grad,lo[i],hi[i]);
      }
    }
    return Array.from(z);
  }
  const median=items=>items.slice().sort((a,b)=>a-b)[Math.floor(items.length/2)];
  function summarize(lap,zone,aligned){
    const origin=zone.s,L=lap.length;
    const rel=f=>{const d=f*L-origin;return d-Math.round(d/L)*L};
    const speeds=[],starts=[],repeats=[];
    for(const r of aligned){
      const near=r.events.map(rel).sort((a,b)=>Math.abs(a)-Math.abs(b));
      const first=near[0];
      if(Math.abs(first)<=85){
        starts.push(first);
        const taps=near.filter(x=>x>first+5 && x<=zone.braking+15);
        if(taps.length) repeats.push({first,second:Math.min(...taps),count:taps.length});
      }
      let min=Infinity;
      for(const pt of r.points){
        const x=rel(pt.f);
        if(x>=-20 && x<=zone.distance+35) min=Math.min(min,pt.v*3.6);
      }
      if(Number.isFinite(min)) speeds.push(min);
    }
    return {speed:median(speeds),starts,repeats,share:starts.length/aligned.length};
  }
  function refine(track,car,w,train,field){
    const base=RV.predict(track,car,w,train);
    if(!train.length || !field?.length) return base;
    const aligned=[...train,...field].map(r=>RV.align(r));
    const offsets=smooth(track,base.offsets,w,car);
    const path=track.map((p,i)=>({x:p.x+p.nx*offsets[i],y:p.y+p.ny*offsets[i]}));
    const quality=base.samples.map(p=>p.quality),coast=base.samples.map(p=>p.coast);
    const caps=base.samples.map(p=>p.brakeCap),n=track.length;
    function solve(fraction=1){
      const lap=RV.envelope(path,{...car,power:car.power*fraction},w,quality,coast,caps);
      lap.powerFraction=fraction;
      lap.offsets=offsets;lap.scale=base.scale;lap.zones=RV.zones(lap);
      return lap;
    }
    const initial=solve(),zs=initial.zones;
    const evidence=zs.map(z=>summarize(initial,z,aligned));
    // Prefer an early lift to a burst of acceleration between linked fast turns.
    // For weakly supported secondary stops, brake only at the lead corner.
    const lift=zs.map((z,i)=>{
      const prev=zs[(i+zs.length-1)%zs.length];
      const gap=(z.s-initial.samples[prev.apex].s+initial.length)%initial.length;
      const a=evidence[i];
      return !a.share || (a.share<=.5 && gap<165) ||
        (gap<300 && a.speed>=220 && z.entry*3.6<310);
    });
    if(lift.every(Boolean)) return base;
    zs.forEach((z,i)=>{
      const a=evidence[i];
      if(lift[i]){
        let j=(i+zs.length-1)%zs.length;
        while(lift[j]) j=(j+zs.length-1)%zs.length;
        const begin=zs[j].apex,count=(z.apex+n-begin)%n;
        for(let k=0;k<count;k++) coast[(begin+k)%n]=true;
        return;
      }
      if(a.starts.length && z.braking>=40){
        const shift=RV.clamp(-.8*median(a.starts),-.2*z.braking,.3*z.braking);
        for(let k=-10;k<(z.end-z.index+n)%n;k++){
          const j=(z.index+k+n)%n;
          caps[j]=Math.min(car.mechanicalBrake??car.brake,caps[j]*z.braking/(z.braking+shift));
        }
      }
    });
    const approach=solve();
    // Detect separate phases only with an observed release and reapplication.
    // Short, low-speed modulation needs a majority. On long approaches, look
    // for a late tap before turn-in, or a recorded triple at a compound corner.
    for(const z of approach.zones){
      const a=summarize(approach,z,aligned);
      const low=z.entry*3.6<145 && a.repeats.length>aligned.length/2;
      const late=a.repeats.filter(r=>r.second>=.6*z.braking && r.second<=z.braking &&
        (r.count>=2 || (Math.abs(r.first)<.2*z.braking && a.speed>130)));
      // Wet high-speed entries require majority evidence rather than a lone tap.
      const high=z.entry*3.6>300 && z.braking>=100 && late.length>(w.wet>=.5?aligned.length/2:0);
      if(!low && !high) continue;
      const span=(z.end+n-z.index)%n;
      if(span<8) continue;
      const d=median((low?a.repeats:late).map(r=>r.second));
      let resume=RV.clamp(Math.round(span*d/z.braking),5,span-3);
      // Reserve enough longitudinal work for the final stage before the
      // corner saturates the lateral force budget.
      while(resume>5 && approach.samples[(z.index+resume)%n].v-z.target<3) resume--;
      for(let k=resume-3;k<resume;k++) coast[(z.index+k)%n]=true;
    }
    // Model partial deployment with a bounded fraction of available power.
    // Only compare against the calibration set, excluding the evaluation driver.
    const target=median([...train,...field].map(r=>r.time));
    let best,loss=Infinity;
    for(const fraction of [1,.975,.95,.925,.90,.875]){
      const lap=solve(fraction);
      const errors=train.map(r=>RV.compare(lap,r));
      const cost=2*Math.abs(lap.time-target)+median(errors.map(e=>e.speedMAE))+
        .15*median(errors.map(e=>e.brakeMAE??100));
      if(cost<loss){best=lap;loss=cost}
    }
    // Settle approach speeds after changing deployment. Bias toward earlier
    // onsets on wet surfaces, using the lower quartile in full wet mode.
    for(let pass=0;pass<3;pass++){
      for(const z of best.zones){
        const a=summarize(best,z,aligned);
        if(a.starts.length<2 || z.braking<30) continue;
        const sorted=a.starts.sort((x,y)=>x-y);
        const desired=Math.max(sorted[Math.floor((.5-.25*w.wet)*sorted.length)],
          sorted[Math.floor(.5*sorted.length)]-.12*w.wet*z.entry);
        if(Math.abs(desired)<4) continue;
        const shift=RV.clamp(-desired,-.2*z.braking,.6*z.braking);
        for(let k=-10;k<(z.end-z.index+n)%n;k++){
          const j=(z.index+k+n)%n;
          caps[j]=RV.clamp(caps[j]*z.braking/(z.braking+shift),car.brake*.28,car.mechanicalBrake??car.brake);
        }
      }
      best=solve(best.powerFraction);
    }
    return best;
  }
  Object.assign(RV,{refine,summarize});
})();
