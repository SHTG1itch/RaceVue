const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
require('../benchmark');require('../vehicles');
test('all profiles are selectable and viewer loads calibration dependencies',()=>{
  const html=fs.readFileSync(path.resolve(__dirname,'../index.html'),'utf8');
  for(const id of Object.keys(RV.cars)) assert(html.includes('>'+id+'<') || html.includes('value="'+id+'"'));
  for(const src of ['data/sessions','data/endurance','coach','vehicles'])
    assert(html.indexOf(src+'.js')>0 && html.indexOf(src+'.js')<html.indexOf('view.js'));
  assert(html.includes('id="lapFile"')&&html.includes('id="clearLap"'));
});
