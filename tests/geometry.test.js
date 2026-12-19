const test=require('node:test'), assert=require('node:assert/strict');
require('../data/tracks'); require('../geometry');
test('25 closed circuits with GPS and nearly uniform spacing including seam',()=>{
  assert.equal(Object.keys(circuits).length,25);
  for(const t of Object.values(circuits)) {
    const {samples,length}=RV.pathMetrics(RV.circuit(t));
    assert(length>2200 && length<7100,t.name);
    assert(samples.every(p=>p.ds>4 && p.ds<5.5),t.name);
  }
});
test('custom import, explicit closure, bad widths, missing GPS and open paths',()=>{
  const p=circuits.Monza.points;
  const load=(a,lat=20)=>RV.csv(a.join('\n'),lat,-10,'Test');
  assert.equal(load([...p,p[0]]).points.length,p.length+1);
  assert.throws(()=>load(p,NaN));
  assert.throws(()=>load(p.slice(0,500)));
  assert.throws(()=>load([[0,1,-1,2],...p]));
  assert.throws(()=>load(['a,b,c,d',...p]));
});
