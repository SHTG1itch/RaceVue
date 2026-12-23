'use strict';
for(const m of ['data/tracks','geometry','dynamics','weather','planner','data/monza','telemetry']) require('./'+m);
const track=RV.circuit(circuits.Monza),fit=RV.fit(track,references[0]);
const baseline=RV.plan(track,RV.cars.F1);
console.log('Norris-only fit, grip and wheel power multipliers, brake cap',fit.ratio,fit.power,fit.car.brake);
for(const lap of [baseline,fit.lap]) for(const ref of references){
  const {points,deltas,...report}=RV.compare(lap,ref);
  console.log('Lap',lap.time,'driver',ref.driver,report,'onset errors (m)',deltas.map(Math.round));
}
