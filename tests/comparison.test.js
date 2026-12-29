const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
test('viewer uses the refined solver and does not load earlier comparison laps',()=>{
  const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
  const html=read('index.html');
  assert(!html.includes('auditLaps.js'));
  assert(html.includes('fieldLaps.js') && html.includes('refine.js'));
  assert(read('view.js').includes('RV.refine('));
  assert(read('view.js').includes('onsets within 25 m'));
  assert(!read('refine.js').includes('auditLaps'));
});
