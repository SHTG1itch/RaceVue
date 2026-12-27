'use strict';
(() => {
  function session(key,wet){
    const data=key==='Monza' && !wet ? references : sessions[key+(wet?'Wet':'Dry')];
    return data ? {train:data.slice(0,-1),check:data.at(-1)} : null;
  }
  function support(lap,train,errors=null){
    const observations=train.map(r=>RV.align(r).events);
    // A 90 m gate allows timing-line and speed integration drift. Each observed
    // rising edge supports at most one candidate in each training lap.
    const votes=lap.zones.map(()=>0);
    for(const events of observations){
      const pairs=[];
      events.forEach((f,j)=>lap.zones.forEach((z,i)=>{
        const delta=Math.abs(z.s-f*lap.length);
        const d=Math.min(delta,lap.length-delta);
        if(d<=90) pairs.push({d,i,j});
      }));
      const used=new Set(),taken=new Set();
      for(const {i,j} of pairs.sort((a,b)=>a.d-b.d)){
        if(used.has(i)||taken.has(j)) continue;
        votes[i]++;used.add(i);taken.add(j);
        if(errors){
          const x=lap.zones[i].s-events[j]*lap.length;
          errors[i]+=x-Math.round(x/lap.length)*lap.length;
        }
      }
    }
    return votes;
  }
  function initialPlan(track,car,w,train=[]){
    const base=RV.plan(track,car,w,true);
    if(base.zones.length<2) return base;
    const n=track.length,mask=new Uint8Array(n),votes=support(base,train);
    const zs=base.zones;
    for(let i=0;i<zs.length;i++){
      const z=zs[i],prev=zs[(i+zs.length-1)%zs.length];
      const gap=(z.s-base.samples[prev.apex].s+base.length)%base.length;
      // Avoid re-accelerating for a brief interval only to brake again.
      // Retain substantial applications with evidence from a training driver.
      if(gap>165 || z.braking>65 || votes[i]>=2 || (votes[i] && z.braking>=30) ||
        (!train.length && (gap>70 || z.braking>35))) continue;
      const span=(z.apex-prev.apex+n)%n;
      if(span>55) continue;
      for(let k=0;k<span;k++) mask[(prev.apex+k)%n]=1;
    }
    if(!mask.some(Boolean)) return base;
    const next=RV.envelope(base.samples,car,w,base.samples.map(p=>p.quality),mask);
    // Keep every remaining physical brake zone. Never delete markers by count.
    next.zones=RV.zones(next);
    next.offsets=base.offsets;
    next.scale=base.scale;
    return next;
  }
  function predict(track,car,w,train=[]){
    const lap=initialPlan(track,car,w,train);
    if(!train.length) return lap;
    // Shrink timing residuals toward the mechanical estimate. Change the
    // local deceleration cap, then solve the full periodic envelope again.
    const n=track.length,errors=lap.zones.map(()=>0),votes=support(lap,train,errors);
    const caps=new Float64Array(n).fill(car.brake);
    lap.zones.forEach((z,i)=>{
      if(!votes[i] || z.braking<40) return;
      const shift=RV.clamp(.65*errors[i]/votes[i],-.2*z.braking,.3*z.braking);
      const limit=Math.min(car.mechanicalBrake??car.brake,car.brake*z.braking/(z.braking+shift));
      for(let k=-10;k<(z.end-z.index+n)%n;k++) caps[(z.index+k+n)%n]=limit;
    });
    const next=RV.envelope(lap.samples,car,w,lap.samples.map(p=>p.quality),lap.samples.map(p=>p.coast),caps);
    next.zones=RV.zones(next);
    next.offsets=lap.offsets;
    next.scale=lap.scale;
    return next;
  }
  function tunedCar(kind,values){
    const car=RV.cars[kind];
    const [mu,power,brake,drag=1]=values;
    return {...car,mu:car.mu*mu,power:car.power*power,brake,mechanicalBrake:car.brake,drag:car.drag*drag};
  }
  // Reproduce these effective parameters with node benchmark.js --fit.
  const profiles={
    MonzaDry:[1.2,1,24], SpielbergDry:[1.2,.94,24],
    SpaWet:[1.5,.94,21], SpaDry:[1.2,.94,35],
    SaoPauloWet:[1.2,.94,21], SaoPauloDry:[1.15,.94,28],
    SilverstoneDry:[1.2,1,24]
  };
  const gtProfiles={Spa:[1.06,.95,20,1.3],Sakhir:[1,.9,20,1.3],SaoPaulo:[1,.9,20,1.3]};
  function scenario(key,kind,mode,w){
    const dry=kind==='F1'?profiles[key+'Dry']:kind==='GT3'?gtProfiles[key]:null;
    const wet=kind==='F1'?profiles[key+'Wet']:null;
    const blend=dry && wet ? dry.map((x,i)=>x+(wet[i]-x)*w.wet) : dry;
    const car=blend?tunedCar(kind,blend):RV.cars[kind];
    const group=kind==='F1'?session(key,w.wet>=.5):null;
    const gt=kind==='GT3' && mode==='dry'?endurance[key]:null;
    const label=!blend?'Nominal profile':mode==='live'?'Weather estimate using calibrated parameters':
      mode==='wet'&&!wet?'Dry calibration with estimated wet grip':gt?'LMGT3 timing fit':'F1 telemetry fit';
    return {car,label,train:group?.train??[],check:mode==='live'?null:group?.check,gt};
  }
  Object.assign(RV,{session,support,initialPlan,predict,tunedCar,scenario,profiles,gtProfiles});
})();
