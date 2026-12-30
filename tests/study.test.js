const test=require('node:test'),assert=require('node:assert/strict');
require('../data/comparison');
test('viewer comparison reproduces on all earlier laps',()=>{
  assert.equal(new Set(lapComparison.map(r=>r.id)).size,19);
  assert.deepEqual(require('../comparison')(),lapComparison);
});
