const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
for(const m of ['data/tracks','geometry','dynamics','weather','planner']) require('../'+m);
test('documentation and source notices travel with the release',()=>{
  for(const name of ['README.md','DEVELOPMENT.md','data/NOTICE.md','data/TELEMETRY.md','data/TUM-LICENSE.txt','data/GPL-3.0.txt'])
    assert(fs.statSync(path.resolve(__dirname,'..',name)).size>500,name);
});
test('deterministic performance and grid resolution sanity on three layouts',()=>{
  for(const id of ['Spa','Suzuka','Silverstone']){
    const t=RV.circuit(circuits[id]),car=RV.cars.F1;
    const a=RV.plan(t,car),b=RV.plan(t,car),c=RV.plan(t,car,RV.manual(1));
    assert.deepEqual(a.zones,b.zones);
    assert.equal(a.time,b.time);
    assert(a.time<c.time);
    assert(a.samples.every(x=>x.ds<10 && x.ds>1));
    assert(Math.abs(a.samples.at(-1).t+a.samples.at(-1).dt-a.time)<1e-6);
  }
});
