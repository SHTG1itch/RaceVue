'use strict';
(() => {
  const manual=wet=>({...RV.standard,wet,grip:1-0.37*wet,source:'Manual'});
  function conditions(json,now=Date.now()){
    const a=json?.current,u=json?.current_units;
    if(!a || u?.temperature_2m!=='°C' || u?.precipitation!=='mm' || u?.surface_pressure!=='hPa' ||
       u?.wind_speed_10m!=='m/s' || u?.interval!=='seconds' || u?.time!=='unixtime' || u?.wind_direction_10m!=='°')
      throw Error('Unexpected weather units');
    const {time,interval,temperature_2m:temp,precipitation:rain,wind_speed_10m:speed,
      wind_direction_10m:dir,surface_pressure:pressure}=a;
    if(![time,interval,temp,rain,speed,dir,pressure].every(Number.isFinite) ||
      interval<60 || interval>3600 || temp< -60 || temp>65 || rain<0 || rain>500 ||
      speed<0 || speed>100 || dir<0 || dir>360 || pressure<500 || pressure>1100)
      throw Error('Invalid weather values');
    if(now-time*1000>3600000 || time*1000-now>900000) throw Error('Weather snapshot expired');
    const rate=rain*3600/interval, wet=1-Math.exp(-rate/1.25);
    const radians=dir*Math.PI/180;
    return {...manual(wet),source:'Open-Meteo',rho:pressure*100/(287.05*(temp+273.15)),
      grip:(1-0.37*wet)*RV.clamp(1-0.003*Math.abs(temp-24),0.83,1),
      windX:-speed*Math.sin(radians),windY:-speed*Math.cos(radians),
      temp,rate,speed,time:time*1000,fetched:now};
  }
  async function weather({lat,lon},request=fetch){
    const query=new URLSearchParams({latitude:lat,longitude:lon,current:
      'temperature_2m,precipitation,wind_speed_10m,wind_direction_10m,surface_pressure',
      wind_speed_unit:'ms',timeformat:'unixtime'});
    const res=await request('https://api.open-meteo.com/v1/forecast?'+query,
      {signal:AbortSignal.timeout(9000),cache:'no-store'});
    if(!res.ok) throw Error('Weather service unavailable');
    return conditions(await res.json());
  }
  Object.assign(RV,{manual,conditions,weather});
})();
