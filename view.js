'use strict';
(() => {
  const $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s;
  const km=v=>Math.round(3.6*v), round=Math.round;
  const stamp=t=>Math.floor(t/60)+':'+(t%60).toFixed(3).padStart(6,'0');
  let track,lap,car,mode='live',surface,ref,venue,generation=0,zoom=1,cx,cy,scale;
  let current=0,selected=-1,playing=false,clock=0,last=0,frame=0,drag,markers=[],observed=[];
  const lime='#c0f75a',red='#ff725f',blue='#79caff';
  for(const [key,t] of Object.entries(circuits).sort((a,b)=>a[1].name.localeCompare(b[1].name)))
    $('venue').add(new Option(t.name+' · '+t.country,key));
  $('venue').value='Monza';

  function canvas(id){
    const el=$(id),w=el.clientWidth,h=el.clientHeight,r=Math.min(devicePixelRatio,2);
    const g=el.getContext('2d');
    if(el.width!==round(w*r)||el.height!==round(h*r)){el.width=round(w*r);el.height=round(h*r)}
    g.setTransform(r,0,0,r,0,0);
    g.clearRect(0,0,w,h);
    return {g,w,h};
  }
  function reset(){
    zoom=1;
    selected=-1;
    const xs=track.map(t=>t.x),ys=track.map(t=>t.y);
    cx=(Math.min(...xs)+Math.max(...xs))/2;
    cy=(Math.min(...ys)+Math.max(...ys))/2;
    highlight();
    draw();
  }
  function draw(){
    if(!lap) return;
    const {g,w,h}=canvas('circuit');
    const xs=track.map(t=>t.x),ys=track.map(t=>t.y);
    scale=Math.max(.001,Math.min((w-64)/(Math.max(...xs)-Math.min(...xs)),
      (h-55)/(Math.max(...ys)-Math.min(...ys)))*zoom);
    const X=x=>w/2+(x-cx)*scale,Y=y=>h/2-(y-cy)*scale;
    text('scale',round(100/scale)+' m / 100 px');
    const p=lap.samples,n=p.length;
    g.lineJoin=g.lineCap='round';
    function line(points,color,width){
      g.beginPath();
      for(const a of points) g.lineTo(X(a.x),Y(a.y));
      g.closePath();
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    line(track,'#596976',Math.max(9,scale*6));
    line(track,'#27343e',Math.max(7,scale*5));
    const edge=side=>track.map(t=>{
      const z=side===1?t.left:-t.right;
      return {x:t.x+t.nx*z,y:t.y+t.ny*z};
    });
    const left=edge(1),right=edge(-1);
    g.fillStyle='#27343e';
    g.beginPath();
    for(const side of [left,right]){
      g.moveTo(X(side[0].x),Y(side[0].y));
      for(const a of side) g.lineTo(X(a.x),Y(a.y));
      g.closePath();
    }
    g.fill('evenodd');
    line(left,'#84939e',1);line(right,'#84939e',1);
    line(p,lime,2.6);
    for(let i=0;i<n;i++) if(p[i].brake>=.04){
      const b=p[(i+1)%n];
      g.beginPath();g.moveTo(X(p[i].x),Y(p[i].y));g.lineTo(X(b.x),Y(b.y));
      g.strokeStyle=red;g.lineWidth=3.8;g.stroke();
    }
    for(let i=40;i<n;i+=Math.max(65,round(180/zoom))){
      const a=p[i];g.save();g.translate(X(a.x),Y(a.y));g.rotate(Math.atan2(-a.ty,a.tx));
      g.beginPath();g.moveTo(-4,-4);g.lineTo(2,0);g.lineTo(-4,4);
      g.strokeStyle='white';g.lineWidth=1.6;g.stroke();g.restore();
    }
    markers=[];
    g.font='bold 11px Segoe UI';g.textAlign='center';g.textBaseline='middle';
    lap.zones.forEach((z,i)=>{
      const a=p[z.index],x=X(a.x),y=Y(a.y);
      if(x<0 || y<0 || x>w || y>h) return;
      let mx,my;
      for(let j=0;j<48;j++){
        const r=19+Math.floor(j/12)*13,angle=Math.atan2(-a.tx,-a.ty)+j*Math.PI/6;
        mx=x+r*Math.cos(angle);my=y+r*Math.sin(angle);
        if(mx>11 && my>11 && mx<w-11 && my<h-11 &&
          markers.every(m=>Math.hypot(m.x-mx,m.y-my)>22)) break;
      }
      markers.push({x:mx,y:my,i});
      g.strokeStyle=red;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(mx,my);g.stroke();
      g.fillStyle=i===selected?'white':'#391f22';g.beginPath();g.arc(mx,my,10,0,2*Math.PI);g.fill();g.stroke();
      g.fillStyle=i===selected?'black':'#ffaf9e';g.fillText(i+1,mx,my);
    });
    const a=p[current];
    g.beginPath();g.arc(X(a.x),Y(a.y),5.5,0,2*Math.PI);g.fillStyle='white';g.fill();
    g.strokeStyle='#0a1014';g.lineWidth=2;g.stroke();
    chart();
  }
  function chart(){
    const {g,w,h}=canvas('trace'),p=lap.samples;
    const x=s=>w*s/lap.length,y=v=>h-8-v*3.6*(h-13)/380;
    for(const v of [100,200,300]){
      g.strokeStyle='#2b3740';g.beginPath();g.moveTo(0,y(v/3.6));g.lineTo(w,y(v/3.6));g.stroke();
      g.fillStyle='#91a0ac';g.font='10px Segoe UI';g.fillText(v,2,y(v/3.6)-3);
    }
    for(const a of p) if(a.brake>=.04){
      g.fillStyle='#fa6a551f';g.fillRect(x(a.s),0,x(a.ds)+.3,h);
      g.fillStyle=red;g.fillRect(x(a.s),h-5,x(a.ds)+.3,4);
    }
    if(ref){
      g.strokeStyle=blue;g.lineWidth=1.4;g.beginPath();
      for(const b of ref.points) g.lineTo(b.f*w,y(b.v));
      g.stroke();
      g.fillStyle=blue;
      for(const f of observed) g.fillRect(f*w-1.5,h-14,3,8);
    }
    g.beginPath();g.strokeStyle=lime;g.lineWidth=2;
    for(const a of p) g.lineTo(x(a.s),y(a.v));
    g.stroke();
    const a=p[current];
    g.fillStyle='white';g.fillRect(x(a.s),0,1.4,h);
    $('seek').value=current;
    $('readout').innerHTML='<b>'+km(a.v)+' km/h</b> &nbsp; · &nbsp; '+round(a.s)+' m &nbsp; · &nbsp; '+
      stamp(a.t)+' &nbsp; · &nbsp; Throttle '+round(100*a.throttle)+'% &nbsp; · &nbsp; Brake '+
      round(100*a.brake)+'% &nbsp; · &nbsp; Lateral '+(a.v*a.v*a.curvature/9.80665).toFixed(2)+' g';
  }
  function stop(){
    playing=false;cancelAnimationFrame(frame);text('play','▶ Replay');
  }
  function tick(now){
    if(!playing) return;
    clock+=(now-last)/1000*Number($('rate').value);last=now;
    while(current<lap.samples.length-1 && lap.samples[current+1].t<=clock) current++;
    draw();
    if(clock>=lap.time) stop();else frame=requestAnimationFrame(tick);
  }
  $('play').onclick=()=>{
    if(!lap) return;
    if(playing) return stop();
    if(current===lap.samples.length-1) current=0;
    reset();playing=true;clock=lap.samples[current].t;last=performance.now();
    text('play','Ⅱ Pause');frame=requestAnimationFrame(tick);
  };
  function seek(i){if(lap){stop();current=i;draw()}}
  $('seek').oninput=e=>seek(+e.target.value);
  $('trace').onpointerdown=e=>{
    if(!lap) return;
    const i=lap.samples.findIndex(p=>p.s>=e.offsetX/$('trace').clientWidth*lap.length);
    seek(i<0?lap.samples.length-1:i);
  };
  function highlight(){
    Array.from($('zones').children).forEach((el,i)=>el.classList.toggle('active',i===selected));
  }
  function focusZone(i){
    const z=lap.zones[i],a=lap.samples[z.index],b=lap.samples[z.apex];
    selected=i;highlight();cx=(a.x+b.x)/2;cy=(a.y+b.y)/2;
    zoom=RV.clamp(lap.length/(3*(z.distance+80)),3,14);
    seek(z.index);
  }
  $('plus').onclick=()=>{zoom=Math.min(40,zoom*1.7);draw()};
  $('minus').onclick=()=>{zoom=Math.max(1,zoom/1.7);if(zoom===1 && lap) reset();else draw()};
  $('fit').onclick=()=>{if(lap)reset()};
  $('circuit').onpointerdown=e=>{
    if(!lap) return;
    const m=markers.find(t=>Math.hypot(t.x-e.offsetX,t.y-e.offsetY)<13);
    if(m) return focusZone(m.i);
    drag={x:e.clientX,y:e.clientY,cx,cy};
    e.target.setPointerCapture(e.pointerId);
  };
  $('circuit').onpointermove=e=>{
    if(!drag || !lap) return;
    cx=drag.cx-(e.clientX-drag.x)/scale;cy=drag.cy+(e.clientY-drag.y)/scale;draw();
  };
  $('circuit').onlostpointercapture=()=>{drag=null};
  function render(upload=null){
    stop();
    const s=RV.scenario($('venue').value,$('car').value,mode,surface);
    const fit=upload?RV.localFit(track,s.car,surface,upload):null;
    car=fit?.car??s.car;
    const field=s.train.length?fieldLaps[s.train[0].session??9586]:null;
    lap=fit?.lap??RV.refine(track,car,surface,s.train,field);
    const check=upload??s.check;
    ref=check?RV.compare(lap,check):null;
    observed=check?RV.align(check).events:[];
    const label=fit?'Local fit · same lap used for comparison':field?
      s.label+' · '+(s.train.length+field.length)+' reference drivers':s.label;
    text('source',label);
    $('clearLap').hidden=!upload;
    $('addLap').disabled=false;
    text('lapError','');
    text('precision',ref?ref.deltas.filter(d=>Math.abs(d)<=25).length+'/'+ref.observed+
      ' onsets within 25 m · Matches use a 100 m window, one prediction per recorded onset.':'');
    const signed=x=>(x>0?'+':'')+x.toFixed(2);
    if(ref){
      const who=upload?'Imported lap':('OpenF1 · #'+check.driver+' · '+check.start.slice(0,10)+' · '+(check.tyre??'dry'));
      text('comparison',who+' · Blue speed trace and brake onsets · '+signed(ref.time)+' s · '+
        ref.speedMAE.toFixed(1)+' km/h mean absolute speed error · '+
        (ref.brakeMAE===null?'No matched onsets':ref.brakeMAE.toFixed(1)+' m mean absolute onset error')+
        ' · '+ref.matched+'/'+ref.observed+' matched · '+ref.extra+' extra applications.');
    }else if(s.gt){
      const r=s.gt.at(-1);
      text('comparison','2024 LMGT3 Hyperpole · '+r.driver+' #'+r.number+' · '+stamp(r.time)+
        ' · predicted lap difference '+signed(lap.time-r.time)+' s · session speed trap '+r.trap+
        ' km/h. Timing only, no pedal trace.');
    }else text('comparison','No recorded comparison for this selection. Try Formula 1 at Spa in Wet or Dry, or GT3 at Bahrain in Dry.');
    text('parameters',label+' · '+car.mass+' kg · '+round(car.power*(lap.powerFraction??1)/1000)+
      ' kW at wheels · μ '+car.mu.toFixed(2)+' · effective grip factor '+surface.grip.toFixed(2)+
      ' · drag area '+car.drag+' m² · downforce area '+car.lift+' m².');
    const stat=(id,n,unit)=>$(id).innerHTML=n+' <small>'+unit+'</small>';
    text('time',stamp(lap.time));
    stat('top',km(Math.max(...lap.samples.map(p=>p.v))),'km/h');
    stat('mean',km(lap.length/lap.time),'km/h');
    stat('length',(lap.length/1000).toFixed(3),'km');
    stat('peak',(-Math.min(...lap.samples.map(p=>p.ax))/9.80665).toFixed(2),'g');
    text('count',lap.zones.length+' zones');
    $('zones').replaceChildren();
    lap.zones.forEach((z,i)=>{
      const btn=document.createElement('button');btn.className='zone';
      btn.innerHTML='<i>'+String(i+1).padStart(2,'0')+'</i><span>'+round(z.s)+' m</span><span>'+
        km(z.entry)+' → '+km(z.target)+'</span><span>'+round(z.distance)+' m</span>';
      btn.onclick=()=>focusZone(i);$('zones').append(btn);
    });
    if(!lap.zones.length) text('zones','No significant brake applications predicted.');
    text('axis','Speed (km/h) by distance · red marks braking');
    $('seek').max=lap.samples.length-1;
    current=0;reset();
    for(const id of ['export','seek','play']) $(id).disabled=false;
  }
  function clear(){
    stop();lap=null;ref=null;
    for(const id of ['export','seek','play','addLap']) $(id).disabled=true;
    $('clearLap').hidden=true;
    text('source','');text('lapError','');text('precision','');
    for(const id of ['time','top','mean','length','peak','count']) text(id,'—');
    for(const id of ['comparison','readout','zones','parameters','axis']) text(id,'');
    canvas('trace');canvas('circuit');
  }
  async function load(which){
    const id=++generation;
    mode=which;clear();
    venue=circuits[$('venue').value];
    $('notice').hidden=true;
    text('title',venue.name);
    text('location',venue.country+' · '+venue.lat.toFixed(3)+'°, '+venue.lon.toFixed(3)+'°');
    for(const b of $('modes').children) b.classList.toggle('active',mode===b.dataset.mode);
    text('weatherLabel',mode==='live'?'Open-Meteo · model time':'Manual conditions');
    text('weather',mode==='live'?'Requesting local weather…':mode==='dry'?'Dry surface · standard air':'Wet surface · reduced grip');
    try{
      track=RV.circuit(venue);
      const w=mode==='live'?await RV.weather(venue):RV.manual(mode==='wet'?1:0);
      if(id!==generation) return;
      surface=w;
      if(mode==='live'){
        text('weather',w.temp+' °C · '+w.rate.toFixed(1)+' mm/h · '+w.speed.toFixed(1)+' m/s wind · '+
          new Date(w.time).toISOString().slice(11,16)+' UTC');
        if(w.temp<=2){
          text('notice','Cold or icy conditions possible. The model does not simulate ice or snow.');
          $('notice').hidden=false;
        }
      }
      render();
    }catch(e){
      if(id!==generation) return;
      clear();
      if(mode==='live') text('weather','Live plan unavailable');
      text('notice',e.message+'. '+(mode==='live'?'Retry Live or select Dry or Wet for a manual simulation.':'Check the circuit data.'));
      $('notice').hidden=false;
    }
  }
  $('venue').onchange=()=>load($('venue').value==='Custom'?'dry':mode);
  $('car').onchange=()=>load(mode);
  for(const b of $('modes').children) b.onclick=()=>load(b.dataset.mode);
  $('import').onclick=()=>$('upload').showModal();
  $('addLap').onclick=()=>$('lapFile').click();
  $('clearLap').onclick=()=>render();
  $('lapFile').onchange=async e=>{
    const f=e.target.files[0],id=generation;
    if(!f || !lap) return;
    try{
      if(f.size>2e6) throw Error('Telemetry exceeds 2 MB');
      const csv=await f.text();
      if(id===generation && lap) render(RV.driverCSV(csv,track));
    }catch(err){text('lapError',err.message)}
    finally{e.target.value=''}
  };
  $('cancel').onclick=()=>$('upload').close();
  $('form').onsubmit=async e=>{
    e.preventDefault();
    try{
      const f=$('file').files[0];
      if(f.size>2e6) throw Error('CSV exceeds 2 MB');
      const t=RV.csv(await f.text(),+$('lat').value,+$('lon').value,f.name);
      RV.plan(RV.circuit(t),RV.cars[$('car').value]);
      if(!circuits.Custom) $('venue').add(new Option('Imported circuit','Custom'));
      circuits.Custom=t;$('venue').value='Custom';$('upload').close();text('error','');load('dry');
    }catch(err){text('error',err.message)}
  };
  $('export').onclick=()=>{
    if(!lap)return;
    const lines=['distance_m,time_s,x_m,y_m,offset_left_m,speed_kmh,ax_mps2,curvature_per_m,throttle,brake,brake_force_N,zone,lat,lon,grip_factor,wetness,weather_utc_ms'];
    lap.samples.forEach((p,i)=>lines.push([p.s,p.t,p.x,p.y,lap.offsets[i],3.6*p.v,p.ax,p.curvature,
      p.throttle,p.brake,p.brakeForce,lap.zones.findIndex(z=>z.index===i)+1,venue.lat,venue.lon,
      surface.grip,surface.wet,surface.time??0].join(',')));
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));
    a.download=['RaceVue',$('venue').value,$('car').value,mode].join('-')+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  window.addEventListener('resize',draw);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  for(const name of new Set(lapComparison.map(r=>r.venue))) $('studyTrack').add(new Option(name,name));
  function study(){
    const selected=$('studyTrack').value;
    const rows=lapComparison.filter(r=>!selected || r.venue===selected);
    const sum=f=>rows.reduce((s,r)=>s+f(r),0);
    text('studyTotals',rows.length+' laps · '+sum(r=>r.observed)+' recorded · Plan '+
      sum(r=>r.planner[0])+' matched, '+sum(r=>r.planner[1])+' extra · Forecast '+
      sum(r=>r.forecast[0])+' matched, '+sum(r=>r.forecast[1])+' extra');
    $('studyRows').replaceChildren();
    for(const r of rows){
      const row=$('studyRows').insertRow();
      const [,driver,lapNo]=r.id.split('-');
      for(const v of [r.venue+' · '+r.mode,'#'+driver+' / '+lapNo,r.observed,r.planner.join(' / '),r.forecast.join(' / ')])
        row.insertCell().textContent=v;
    }
  }
  $('studyTrack').onchange=study;study();
  load('live');
})();
