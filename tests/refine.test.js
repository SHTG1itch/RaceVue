const test=require('node:test'),assert=require('node:assert/strict');
const evaluate=require('../braking');
test('same scoring, zones derived from commands and no lost clearance',()=>{
  const {summary,reports}=evaluate(({track,car,after})=>{
    assert.deepEqual(after.zones,RV.zones(after));
    assert(after.samples.every((p,i)=>p.v>0 && p.v<=car.top && p.utilization<1.01 &&
      p.throttle*p.brake===0 && (!p.coast || (p.brake===0 && p.brakeForce===0)) &&
      p.brakeCap<=car.mechanicalBrake && Math.min(track[i].left-after.offsets[i],
      track[i].right+after.offsets[i])>=car.width/2+.419));
    assert(after.powerFraction>=.875 && after.powerFraction<=1);
  });
  const {before,after}=summary.original;
  assert.deepEqual([before.matched,before.extra,after.matched,after.observed,after.extra],[49,14,52,52,0]);
  assert(after.within25>=49 && after.meanOnset<10 && after.meanSpeed<13 && after.meanLap<.5);
  for(const row of reports.original){
    assert.equal(row.after.matched,row.after.observed);
    assert.equal(row.after.extra,0);
    if(['SpaDry','SpaWet','SilverstoneDry'].includes(row.key)) assert(row.after.brakeMAE<row.before.brakeMAE);
  }
  const check=summary.earlier;
  assert.equal(check.after.laps,19);
  assert(check.after.within25>check.before.within25);
  assert(check.after.extra<check.before.extra);
  assert(check.after.matched>=132 && check.after.observed===150);
});
test('live estimates remain feasible at intermediate wetness and wind',()=>{
  for(const venue of ['Monza','SaoPaulo','Spa','Silverstone','Spielberg']){
    for(const wet of [.25,.5,.8]){
      const track=RV.circuit(circuits[venue]);
      const w={...RV.manual(wet),windX:4,windY:-2,rho:1.17};
      const s=RV.scenario(venue,'F1','live',w);
      const pool=s.train.length?fieldLaps[s.train[0].session??9586]:null;
      const lap=RV.refine(track,s.car,w,s.train,pool);
      assert(!s.check && Number.isFinite(lap.time));
      assert.deepEqual(lap.zones,RV.zones(lap));
    }
  }
});
test('no training data leaves the mechanical fallback unchanged',()=>{
  const track=RV.circuit(circuits.Spa),w=RV.manual(1),car=RV.cars.GT3;
  assert.deepEqual(RV.refine(track,car,w,[],null).zones,RV.predict(track,car,w,[]).zones);
});
