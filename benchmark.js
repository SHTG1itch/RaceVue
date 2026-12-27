'use strict';
for(const m of ['data/tracks','geometry','dynamics','weather','planner','data/monza','telemetry','data/sessions','data/endurance','coach']) require('./'+m);
const sum=a=>a.reduce((a,b)=>a+b,0);
function candidates(gt,wet){
  const args=[];
  if(gt){
    for(const mu of [.94,1,1.06,1.12,1.18]) for(const drag of [1,1.1,1.2,1.3])
      for(const power of [.9,.95,1]) args.push([mu,power,20,drag]);
  }else{
    for(const mu of wet?[1.1,1.2,1.3,1.4,1.5]:[1,1.05,1.1,1.15,1.2])
      for(const power of [.94,1,1.03]) for(const brake of [21,24,28,35]) args.push([mu,power,brake]);
  }
  return args;
}
const peak=lap=>Math.max(...lap.samples.map(a=>a.v))*3.6;
function fit(track,kind,w,train){
  const gt=kind==='GT3';
  let winner;
  for(const args of candidates(gt,w.wet)){
    const lap=RV.initialPlan(track,RV.tunedCar(kind,args),w,gt?[]:train);
    const score=sum(train.map(r=>{
      if(gt) return Math.abs(r.time-lap.time)+.12*Math.abs(peak(lap)-r.trap);
      const m=RV.compare(lap,r);
      return m.speedMAE+Math.abs(m.time)+.13*(m.brakeMAE??100)+2*(m.observed-m.matched)+.35*m.extra;
    }));
    if(!winner || score<winner.score) winner={score,args};
  }
  return winner.args;
}
function benchmark(refit=false){
  const rows=[];
  for(const [kind,profiles] of [['F1',RV.profiles],['GT3',RV.gtProfiles]]){
    const gt=kind==='GT3';
    for(const [key,params] of Object.entries(profiles)){
      const wet=key.endsWith('Wet'), w=RV.manual(+wet),venue=gt?key:key.slice(0,-3);
      const track=RV.circuit(circuits[venue]), s=RV.scenario(venue,kind,wet?'wet':'dry',w);
      if(refit){
        const args=fit(track,kind,w,gt?s.gt.slice(0,-1):s.train);
        require('node:assert/strict').deepEqual(args,params,key);
      }
      const oldCar=key==='MonzaDry'?RV.tunedCar('F1',[1.2,1.03,24]):RV.cars[kind];
      const old=RV.plan(track,oldCar,w),next=RV.predict(track,s.car,w,s.train);
      const evaluate=lap=>{
        if(gt){
          const r=s.gt.at(-1);
          return {driver:r.driver,lap:lap.time,time:lap.time-r.time,trapProxy:peak(lap)-r.trap};
        }
        const {points,deltas,...metrics}=RV.compare(lap,s.check);
        return {driver:s.check.driver,lap:lap.time,...metrics};
      };
      rows.push({key,kind,before:evaluate(old),after:evaluate(next)});
    }
  }
  return rows;
}
if(require.main===module) console.log(JSON.stringify(benchmark(process.argv.includes('--fit')),null,2));
module.exports=benchmark;
