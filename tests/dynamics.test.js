const test=require('node:test'), assert=require('node:assert/strict');
require('../data/tracks'); require('../geometry'); require('../dynamics');
test('constant radius without aero agrees with sqrt(mu g R)',()=>{
  const circle=Array.from({length:240},(_,i)=>({x:100*Math.cos(i*Math.PI/120),y:100*Math.sin(i*Math.PI/120)}));
  const c={...RV.cars.GT3,lift:0,drag:0,roll:0};
  const v=Math.sqrt(100*9.80665*c.mu);
  assert(RV.envelope(circle,c).samples.every(p=>Math.abs(v-p.v)<0.001));
});
test('straight power limit and reduced combined grip',()=>{
  const c=RV.cars.F1,w=RV.standard;
  const f=RV.forces(c,w,75,0);
  assert(Math.abs(f.drive-c.power/(75*c.mass))<1e-6);
  assert(RV.forces(c,w,75,0.01).brake<f.brake);
});
test('periodic longitudinal force limits and car separation',()=>{
  const track=RV.circuit(circuits.Monza);
  const laps=Object.values(RV.cars).map(c=>RV.envelope(track,c));
  for(const lap of laps){
    assert(lap.passes<20);
    assert(lap.samples.some(p=>p.brake>0.5));
    assert(lap.samples.every(p=>p.utilization<1.01 && p.throttle*p.brake===0));
  }
  assert(laps[0].time<laps[1].time);
});
