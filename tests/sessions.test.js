const test=require('node:test'),assert=require('node:assert/strict');
for(const m of ['geometry','telemetry','data/sessions','data/endurance'])require('../'+m);
test('new F1 sessions contain three independent drivers, surface evidence and complete laps',()=>{
  assert.equal(Object.keys(sessions).length,6);
  for(const [k,refs] of Object.entries(sessions)){
    const wet=k.endsWith('Wet');
    assert.equal(new Set(refs.map(r=>r.driver)).size,3);
    for(const r of refs){
      assert.equal(r.tyre,wet?'INTERMEDIATE':'SOFT');
      assert.equal(r.rain,wet?1:0);
      assert(r.samples.every(([t,v,b])=>Number.isFinite(t)&&v>0&&v<400&&(b===1||b===0)));
      const a=RV.align(r);
      assert(a.events.length>4 && a.length>4000 && a.length<7200);
    }
  }
});
test('nine LMGT3 timing references retain provenance and no invented pedal states',()=>{
  assert.equal(Object.keys(endurance).length,3);
  for(const group of Object.values(endurance)){
    assert.equal(group.length,3);
    assert(group.every(r=>r.driver&&r.number&&r.trap>200&&r.time>90&&!r.samples));
  }
});
