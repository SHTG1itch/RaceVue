const test=require('node:test'),assert=require('node:assert/strict');
const benchmark=require('../benchmark');
test('all check drivers excluded from fitting and Monza re-braking removed at source',()=>{
  for(const key of Object.keys(RV.profiles)){
    const group=RV.session(key.slice(0,-3),key.endsWith('Wet'));
    assert(!group.train.some(r=>r.driver===group.check.driver));
  }
  const w=RV.manual(0),s=RV.scenario('Monza','F1','dry',w);
  const lap=RV.predict(RV.circuit(circuits.Monza),s.car,w,s.train);
  assert(lap.samples.some(p=>p.coast));
  assert(lap.samples.every(p=>!p.coast||(!p.brake&&!p.brakeForce)));
  assert.deepEqual(lap.zones,RV.zones(lap));
  const r=RV.compare(lap,s.check);
  assert.equal(r.extra,0);
  assert.equal(r.matched,6);
  assert(r.brakeMAE<14);
});
test('improve aggregate F1 errors without reducing event recall and reduce GT3 time error',()=>{
  const rows=benchmark(),f=rows.filter(row=>row.kind==='F1');
  const total=(column,k)=>f.reduce((s,row)=>s+Math.abs(row[column][k]),0);
  for(const k of ['time','speedMAE','brakeMAE','extra']) assert(total('after',k)<total('before',k),k);
  assert.equal(total('after','observed'),52);
  assert.equal(total('after','matched'),49);
  assert(total('after','extra')<=14);
  for(const row of rows.filter(r=>r.kind==='GT3')){
    assert(Math.abs(row.after.time)<Math.abs(row.before.time));
    assert(Math.abs(row.after.trapProxy)<Math.abs(row.before.trapProxy));
  }
});
test('weather interpolation excludes recorded comparisons in live mode',()=>{
  const s=RV.scenario('Spa','F1','live',RV.manual(.5));
  assert(!s.check && !s.gt);
  assert(Math.abs(s.car.mu/RV.cars.F1.mu-1.35)<1e-8);
});
