const test=require('node:test'),assert=require('node:assert/strict');
require('../benchmark');require('../data/fieldLaps');require('../data/auditLaps');
test('additional comparisons share neither a lap nor a driver with their session training group',()=>{
  let train=0,audit=0;
  const seen=new Set();
  for(const key of Object.keys(RV.profiles)){
    const group=RV.session(key.slice(0,-3),key.endsWith('Wet'));
    const id=group.check.session??9586;
    const all=[...group.train,...fieldLaps[id]];
    assert.equal(new Set(all.map(r=>r.driver)).size,all.length);
    assert(all.every(r=>r.driver!==group.check.driver));
    for(const r of auditLaps[id]){
      assert.equal(r.driver,group.check.driver);
      assert(Date.parse(r.start)<Date.parse(group.check.start));
    }
    for(const r of [...fieldLaps[id],...auditLaps[id]]){
      const name=[id,r.driver,r.lap].join('/');
      assert(!seen.has(name));seen.add(name);
      assert.equal(r.session,id);
      assert.equal(r.tyre,key.endsWith('Wet')?'INTERMEDIATE':'SOFT');
      assert(RV.align(r).events.length>0);
      assert(r.samples.every(p=>Number.isFinite(p[1]) && [0,1].includes(p[2])));
    }
    train+=fieldLaps[id].length;audit+=auditLaps[id].length;
  }
  assert.deepEqual([train,audit],[44,19]);
});
