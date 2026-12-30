'use strict';
require('./geometry');require('./telemetry');require('./data/fieldLaps');require('./data/motion');
const {groups,motion,reference,stream,forest,calls}=require('./forecast');
const key=r=>[r.session,r.driver,r.lap].join('-');
function examples(laps,horizon){
  return laps.map(r=>{
    const ref=reference(laps.filter(l=>l.driver!==r.driver));
    const rows=stream(motion(r,motionChannels),ref,horizon).filter(p=>p.t<r.time && p.i+horizon<r.samples.length && p.i+horizon>0);
    for(const p of rows){
      p.state=r.samples[p.i+horizon][2];
      p.onset=Number(p.state && !r.samples[p.i+horizon-1][2]);
    }
    return {r,rows};
  });
}
function score(r,rows,threshold,length){
  const a=RV.align(r);
  const detections=calls(rows,threshold).filter(p=>p.t<r.time);
  const open=new Set(detections);
  const errors=[];
  for(const e of a.events){
    const best=[...open].sort((x,y)=>Math.abs(x.at-e*a.length)-Math.abs(y.at-e*a.length))[0];
    const distance=best?Math.abs(best.at-e*a.length)*(length??a.length)/a.length:Infinity;
    if(distance<=100){
      errors.push(distance);open.delete(best);
    }
  }
  return {lap:key(r),observed:a.events.length,matched:errors.length,extra:open.size,
    within25:errors.filter(d=>d<=25).length,absolute:errors.reduce((s,x)=>s+x,0)};
}
function total(scores){
  const out={};
  for(const k of ['observed','matched','extra','within25','absolute']) out[k]=scores.reduce((sum,r)=>sum+r[k],0);
  out.f1=2*out.matched/(out.observed+out.matched+out.extra);
  out.mae=out.absolute/out.matched;
  return out;
}
function trainingPool(){
  require('./benchmark');
  const pool={};
  for(const k of Object.keys(RV.profiles)){
    const train=RV.session(k.slice(0,-3),k.endsWith('Wet')).train;
    const session=train[0].session??9586;
    pool[session]=[...fieldLaps[session],...train.map(r=>({...r,session}))];
  }
  return pool;
}
function train(horizon=1,pool=trainingPool()){
  const all=Object.values(pool).flatMap(laps=>examples(laps,horizon)),validation=[];
  for(const circuit of new Set(Object.values(groups))){
    const data=all.filter(x=>groups[x.r.session]!==circuit).flatMap(x=>x.rows);
    const models=['state','onset'].map(k=>forest(data.map(p=>({x:p.x,y:p[k]}))));
    for(const {r,rows} of all.filter(x=>groups[x.r.session]===circuit)){
      validation.push({r,rows:rows.map(p=>({at:p.at,t:p.t,probs:models.map(model=>model(p.x))}))});
    }
  }
  const blend=(p,w)=>p[0]*(1-w)+p[1]*w;
  const grid=[];
  for(const weight of [0,.25,.5,.75,1]){
    for(const a of validation) for(const p of a.rows) p.prob=blend(p.probs,weight);
    for(let i=1;i<=30;i++){
      const threshold=i/40;
      const metrics=total(validation.map(({r,rows})=>score(r,rows,threshold)));
      grid.push({weight,threshold,...metrics});
    }
  }
  const best=grid.sort((a,b)=>b.f1-a.f1||b.within25-a.within25)[0];
  const data=all.flatMap(x=>x.rows);
  const models=['state','onset'].map(k=>forest(data.map(p=>({x:p.x,y:p[k]}))));
  return {best,model:x=>blend(models.map(m=>m(x)),best.weight)};
}
function evaluate(horizon=1,pool=trainingPool()){
  const {best,model}=train(horizon,pool);
  require('./benchmark');require('./refine');
  require('./data/auditLaps');
  const scores=[];
  for(const [sid,laps] of Object.entries(auditLaps)){
    const ref=reference(pool[sid]);
    const v=groups[sid]==='Interlagos'?'SaoPaulo':groups[sid], wet=fieldLaps[sid][0].tyre==='INTERMEDIATE';
    const w=RV.manual(+wet),s=RV.scenario(v,'F1',wet?'wet':'dry',w);
    const length=RV.refine(RV.circuit(circuits[v]),s.car,w,s.train,fieldLaps[sid]).length;
    for(const r of laps){
      const rows=stream(motion(r,motionChannels),ref,horizon).map(p=>({...p,prob:model(p.x)}));
      scores.push(score(r,rows,best.threshold,length));
    }
  }
  return {calibration:best,evaluation:total(scores),scores};
}
if(require.main===module) console.log(JSON.stringify({forecast:evaluate(1),current:evaluate(0),delayed:evaluate(-1)},null,2));
module.exports={evaluate,score,total,train,trainingPool};
