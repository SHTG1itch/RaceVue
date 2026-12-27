'use strict';
(() => {
  // Approximate loaded SI parameters. Power is available at the wheels.
  Object.assign(RV.cars,{
    F2:{mass:795,width:1.9,power:426000,mu:1.69,lift:3.25,drag:1.10,brake:33,drive:.69,top:93,roll:.014},
    F3:{mass:705,width:1.9,power:260000,mu:1.60,lift:2.65,drag:.96,brake:29,drive:.68,top:83.33,roll:.014},
    Hypercar:{mass:1060,width:2,power:470000,mu:1.69,lift:3.1,drag:.94,brake:32,drive:.74,top:94,roll:.015},
    GT4:{mass:1410,width:1.9,power:321000,mu:1.38,lift:.83,drag:1.04,brake:18,drive:.62,top:76,roll:.016}
  });
  // Accept exactly one lap, at its timing boundary, without sending it to a server.
  function driverCSV(text,track){
    if(text.length>2000000) throw Error('Telemetry exceeds 2 MB');
    const rows=text.trim().split(/\r?\n/);
    if(rows.shift().trim()!=='time_s,speed_kmh,brake' || rows.length<20 || rows.length>50000)
      throw Error('Use time_s,speed_kmh,brake with one complete lap');
    const samples=rows.map(row=>{
      const a=row.split(',').map(x=>x.trim()?Number(x):NaN);
      if(a.length!==3 || !a.every(Number.isFinite) || a[1]<0 || a[1]>500 || a[2]<0 || a[2]>1)
        throw Error('Expected seconds, speed in km/h and a brake fraction from 0 to 1');
      return [a[0],a[1],Number(a[2]>=.05)];
    });
    const time=samples.at(-1)[0];
    if(samples[0][0]!==0 || time<5 || time>2000) throw Error('Start at 0 seconds and end at the finish');
    const ref={time,samples}, a=RV.align(ref);
    if(Math.abs(a.length/RV.pathMetrics(track).length-1)>.06)
      throw Error('Integrated distance differs by more than 6% from this circuit');
    if(!a.events.length) throw Error('No brake transitions in lap');
    return ref;
  }
  function localFit(track,car,w,ref){
    // Keep mechanical limits close to the chosen class. Fit this one lap locally.
    let best=null;
    for(const grip of [.94,1,1.06]) for(const rate of [.83,1]){
      const tuned={...car,mu:car.mu*grip,brake:car.brake*rate};
      const lap=RV.predict(track,tuned,w,[ref]);
      const metrics=RV.compare(lap,ref);
      const score=metrics.speedMAE+Math.abs(metrics.time)+.12*(metrics.brakeMAE??100)+
        2*(metrics.observed-metrics.matched)+.35*metrics.extra;
      if(!best || score<best.score) best={score,car:tuned,lap,metrics};
    }
    return best;
  }
  Object.assign(RV,{driverCSV,localFit});
})();
