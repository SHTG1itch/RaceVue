const test=require('node:test'),assert=require('node:assert/strict');
for(const m of ['data/tracks','geometry','dynamics','weather','planner']) require('../'+m);
test('F1, GT3 and rain produce different trajectories and braking on Monza',()=>{
  const t=RV.circuit(circuits.Monza);
  const a=RV.plan(t,RV.cars.F1), b=RV.plan(t,RV.cars.GT3), c=RV.plan(t,RV.cars.F1,RV.manual(1));
  assert(a.time<b.time && a.time<c.time);
  assert(a.zones[0].s>b.zones[0].s && a.zones[0].s>c.zones[0].s);
  for(const lap of [b,c]) assert(a.offsets.some((x,i)=>Math.abs(x-lap.offsets[i])>0.1));
  assert(a.time<RV.envelope(t,RV.cars.F1).time);
});
test('braking across lap boundary is one event',()=>{
  const samples=[10,8,7,10,15,19,17,14].map((v,i)=>({s:i*5,v,brake:+(i>=5 || i<2)}));
  const z=RV.zones({samples,length:40});
  assert.equal(z.length,1);
  assert.equal(z[0].distance,25);
});
test('all venues, two cars and two surfaces stay in bounds',()=>{
  for(const [name,venue] of Object.entries(circuits)) for(const car of Object.values(RV.cars))
    for(const wet of [0,1]){
      const t=RV.circuit(venue), lap=RV.plan(t,car,RV.manual(wet)),pad=car.width/2+0.419;
      assert(lap.offsets.every((v,i)=>v>=pad-t[i].right && v<=t[i].left-pad),name);
      assert(lap.samples.every(p=>p.v>0 && p.utilization<=1.01 && p.brake*p.throttle===0),name);
      if(name!=='IMS') assert(lap.zones.length>0,name);
      assert(lap.zones.every(z=>z.distance>0 && z.target<z.entry),name);
    }
});
