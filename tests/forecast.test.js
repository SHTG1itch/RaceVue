const test=require('node:test'),assert=require('node:assert/strict');
const {evaluate,trainingPool,score}=require('../forecast-report');
const {motion,reference,stream}=require('../forecast');
require('../data/auditLaps');
test('57 reference laps, no evaluation driver in that session and no brake inputs',()=>{
  const pool=trainingPool();
  assert.equal(Object.values(pool).flat().length,57);
  for(const [id,laps] of Object.entries(auditLaps)){
    const ref=reference(pool[id]);
    for(const lap of laps){
      assert(!pool[id].some(r=>r.driver===lap.driver));
      const points=motion(lap,motionChannels);
      const changed={...lap,samples:lap.samples.map(([t,v,b])=>[t,v,1-b])};
      assert.deepEqual(points,motion(changed,motionChannels));
      const first=stream(points.slice(0,80),ref);
      assert.deepEqual(first,stream(points,ref).slice(0,first.length));
    }
  }
});
test('one-to-one matching preserves misses and extra calls',()=>{
  const lap={time:2,samples:[[0,180,0],[1,180,1],[2,180,0]]};
  const m=score(lap,[{t:.3,at:48,prob:1},{t:.5,at:50,prob:0},{t:.8,at:60,prob:1}],.5);
  assert.equal(m.matched,1);assert.equal(m.extra,1);
  assert.equal(score(lap,[],.5).matched,0);
});
test('reproduce the next-sample comparison with circuit-held-out calibration',()=>{
  const results=evaluate();
  assert.equal(results.scores.length,19);
  assert.equal(results.evaluation.observed,150);
  assert.equal(results.calibration.observed,456);
  assert(Number.isFinite(results.evaluation.mae));
});
