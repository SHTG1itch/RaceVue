'use strict';
const {evaluate}=require('./forecast-report');
const {groups}=require('./forecast');
const baseline=require('./braking');
function table(){
  const scores=evaluate().scores;
  return baseline().reports.earlier.map(r=>{
    const forecast=scores.find(x=>x.lap.endsWith('-'+r.driver+'-'+r.lap) &&
      (groups[x.lap.split('-')[0]]==='Interlagos'?'SaoPaulo':groups[x.lap.split('-')[0]])===r.key.slice(0,-3) &&
      fieldLaps[x.lap.split('-')[0]][0].tyre===(r.key.endsWith('Wet')?'INTERMEDIATE':'SOFT'));
    if(!forecast || forecast.observed!==r.after.observed) throw Error('Invalid session join');
    return {venue:circuits[r.key.slice(0,-3)].name,mode:r.key.slice(-3),id:forecast.lap,
      observed:r.after.observed,planner:[r.after.matched,r.after.extra],forecast:[forecast.matched,forecast.extra]};
  });
}
if(require.main===module) console.log('globalThis.lapComparison = '+JSON.stringify(table())+';');
module.exports=table;
