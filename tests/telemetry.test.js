const test=require('node:test'),assert=require('node:assert/strict');
for(const m of ['data/tracks','geometry','dynamics','weather','planner','data/monza','telemetry']) require('../'+m);
test('lap interpolation, speed integration and gap rejection',()=>{
  const a=RV.align({time:1,samples:[[-0.5,36,0],[0.5,36,1],[1.5,36,0]]});
  assert.equal(a.length,10);
  assert.deepEqual(a.events,[0.5]);
  assert.throws(()=>RV.align({time:1,samples:[[0,36,0],[2,36,1]]}));
});
test('fit only Norris, compare Piastri against nominal F1',()=>{
  const t=RV.circuit(circuits.Monza);
  const fit=RV.fit(t,references[0]);
  assert.deepEqual([fit.ratio,fit.power,fit.car.brake],[1.2,1.03,24]);
  const base=RV.compare(RV.plan(t,RV.cars.F1),references[1]);
  const held=RV.compare(fit.lap,references[1]);
  assert.equal(held.matched,6);
  assert.equal(held.extra,5);
  assert(held.speedMAE<base.speedMAE && held.brakeMAE<base.brakeMAE && Math.abs(held.time)<1);
});
