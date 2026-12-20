const test=require('node:test'),assert=require('node:assert/strict');
require('../geometry');require('../dynamics');require('../weather');
const sample={"latitude":45.615986,"longitude":9.27298,"generationtime_ms":0.19359588623046875,"utc_offset_seconds":0,"timezone":"GMT","timezone_abbreviation":"GMT","elevation":182.0,"current_units":{"time":"unixtime","interval":"seconds","temperature_2m":"°C","precipitation":"mm","wind_speed_10m":"m/s","wind_direction_10m":"°","surface_pressure":"hPa"},"current":{"time":1797651000,"interval":900,"temperature_2m":6.3,"precipitation":0.20,"wind_speed_10m":0.45,"wind_direction_10m":243,"surface_pressure":985.6}};
test('Monza live response fixture, wet grip and air density',()=>{
  const now=sample.current.time*1000;
  const w=RV.conditions(sample,now);
  assert.equal(w.rate,0.8);
  assert(w.rho>1.2 && w.rho<1.3 && w.grip<1 && w.windX>0);
  assert.throws(()=>RV.conditions(sample,now+3600001),/expired/);
  assert.throws(()=>RV.conditions({...sample,current_units:{}}),/units/);
  assert.throws(()=>RV.conditions({...sample,current:{...sample.current,precipitation:null}},now));
});
test('query is geolocated and HTTP errors propagate',async()=>{
  let url;
  await assert.rejects(RV.weather({lat:12,lon:-2},async x=>{url=x;return {ok:false}}),/unavailable/);
  assert.match(url,/latitude=12&longitude=-2/);
});
