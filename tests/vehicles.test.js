const test=require('node:test'),assert=require('node:assert/strict');
require('../benchmark');require('../vehicles');
test('all six classes, all 25 layouts, dry and wet',()=>{
  assert.equal(Object.keys(RV.cars).length,6);
  for(const [name,venue] of Object.entries(circuits)){
    const track=RV.circuit(venue);
    for(const kind of Object.keys(RV.cars)){
      const times=[];
      for(const wet of [0,1]){
        const w=RV.manual(wet),s=RV.scenario(name,kind,wet?'wet':'dry',w);
        const l=RV.predict(track,s.car,w,s.train);
        assert(l.samples.every(p=>p.utilization<1.01 && p.v>0 && p.v<=s.car.top &&
          (!p.coast || p.brake===0)),name+kind);
        assert(l.offsets.every((z,i)=>Math.min(track[i].left-z,track[i].right+z)>=s.car.width/2+.419));
        times.push(l.time);
      }
      assert(times[1]>times[0],name+kind);
    }
  }
});
test('local driver fit validates timing, shape and distance',()=>{
  const t=RV.circuit(circuits.Spa),r=sessions.SpaWet[0];
  const csv=['time_s,speed_kmh,brake',[0,r.samples[0][1],0],...r.samples.filter(a=>a[0]>0&&a[0]<r.time),
    [r.time,r.samples.at(-1)[1],0]].join('\n');
  const ref=RV.driverCSV(csv,t);
  assert.throws(()=>RV.driverCSV(csv,RV.circuit(circuits.Sakhir)));
  assert.throws(()=>RV.driverCSV(csv.replace('0,','-1,'),t));
  assert.throws(()=>RV.driverCSV(csv.replace('speed_kmh','speed_mph'),t));
  const fit=RV.localFit(t,RV.cars.F1,RV.manual(1),ref);
  assert(Number.isFinite(fit.score) && fit.metrics.matched>0);
});
