'use strict';
require('./benchmark');require('./data/fieldLaps');require('./data/auditLaps');require('./refine');

function summarize(rows){
  const totals={laps:rows.length,observed:0,matched:0,extra:0,within25:0,meanLap:0,meanSpeed:0,meanOnset:0};
  for(const row of rows){
    const {time,speedMAE,brakeMAE,matched,observed,extra,deltas}=row;
    if(!Number.isFinite(brakeMAE)) throw Error('Missing matched error');
    totals.observed+=observed;totals.matched+=matched;totals.extra+=extra;
    totals.within25+=deltas.filter(x=>Math.abs(x)<=25).length;
    totals.meanLap+=Math.abs(time)/rows.length;
    totals.meanSpeed+=speedMAE/rows.length;
    totals.meanOnset+=brakeMAE/rows.length;
  }
  return totals;
}

function evaluate(inspect){
  const reports={original:[],earlier:[]};
  for(const key of Object.keys(RV.profiles)){
    const wet=key.endsWith('Wet'),venue=key.slice(0,-3),w=RV.manual(+wet);
    const {car,train,check}=RV.scenario(venue,'F1',wet?'wet':'dry',w);
    const track=RV.circuit(circuits[venue]),session=train[0].session??9586;
    const before=RV.predict(track,car,w,train);
    const after=RV.refine(track,car,w,train,fieldLaps[session]);
    if(inspect) inspect({key,track,car,after,before,train,w});
    for(const [name,refs] of [['original',[check]],['earlier',auditLaps[session]]]){
      for(const ref of refs){
        const compare=lap=>{
          const {points,...metrics}=RV.compare(lap,ref);
          return metrics;
        };
        reports[name].push({key,driver:ref.driver,lap:ref.lap,before:compare(before),after:compare(after)});
      }
    }
  }
  const summary={};
  for(const [name,rows] of Object.entries(reports)){
    summary[name]={before:summarize(rows.map(r=>r.before)),after:summarize(rows.map(r=>r.after))};
  }
  return {summary,reports};
}
if(require.main===module) console.log(JSON.stringify(evaluate(),null,2));
module.exports=evaluate;
