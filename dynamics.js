'use strict';
(() => {
  // Representative assumptions, wheel power in W, area coefficients in m².
  const cars={
    F1:{mass:805,width:2,power:735000,mu:1.83,lift:4.25,drag:1.33,brake:49,drive:0.71,top:98,roll:0.014},
    GT3:{mass:1330,width:2.05,power:385000,mu:1.55,lift:2.05,drag:1.10,brake:23,drive:0.65,top:82,roll:0.016}
  };
  const standard={rho:1.204,grip:1,wet:0,windX:0,windY:0};
  const g=9.80665;
  function forces(c,w,v,k,head=0,quality=1) {
    const q=0.5*w.rho*Math.max(0,v+head)**2;
    const load=g+q*c.lift/c.mass;
    const resistance=q*c.drag/c.mass+c.roll*load;
    // Mild tyre load sensitivity with a combined longitudinal/lateral friction circle.
    const limit=c.mu*w.grip*quality*load*(load/g)**(-0.08);
    const ay=v*v*Math.abs(k);
    const axial=Math.sqrt(Math.max(0,limit*limit-ay*ay));
    const drive=Math.min(axial,c.drive*limit,c.power/(c.mass*Math.max(v,1)));
    const brake=Math.min(axial,c.brake);
    return {drive,brake,resistance,limit,ay};
  }
  function envelope(path,c,w=standard,quality=null,coast=null,brakeCaps=null) {
    const {samples:p,length}=RV.pathMetrics(path), n=p.length;
    for(let i=0;i<n;i++){
      const t=p[i];
      t.quality=quality?.[i]??1;
      t.coast=Boolean(coast?.[i]);
      t.brakeCap=brakeCaps?.[i]??c.brake;
      t.head=-(w.windX*t.tx+w.windY*t.ty);
      let lo=0,hi=c.top;
      for(let j=0;j<17;j++){
        const v=(lo+hi)/2;
        const f=forces(c,w,v,t.curvature,t.head,t.quality);
        if(f.ay<=f.limit) lo=v; else hi=v;
      }
      t.v=lo;
    }
    // Edge-midpoint quadrature. Enforce both bounds on v², including last -> first.
    function edge(a,b,u,v) {
      const f=forces(c,w,Math.sqrt((u*u+v*v)/2),
        (a.curvature+b.curvature)/2,(a.head+b.head)/2,(a.quality+b.quality)/2);
      if(a.coast) f.brake=0;
      else if(brakeCaps) f.brake=Math.min(a.brakeCap,Math.sqrt(Math.max(0,f.limit*f.limit-f.ay*f.ay)));
      return f;
    }
    let pass=0;
    for(;pass<20;pass++){
      let delta=0;
      for(const forward of [true,false]) for(let j=0;j<n;j++){
        const i=forward?j:n-1-j, a=p[i], b=p[(i+1)%n], target=forward?b:a;
        const feasible=v=>{
          const u0=forward?a.v:v, u1=forward?v:b.v;
          const f=edge(a,b,u0,u1);
          const accel=(u1*u1-u0*u0)/(2*a.ds)+f.resistance;
          return forward ? accel<=f.drive : -accel<=f.brake;
        };
        if(feasible(target.v)) continue;
        let lo=0,hi=target.v;
        for(let r=0;r<19;r++){
          const mid=(lo+hi)/2;
          if(feasible(mid)) lo=mid; else hi=mid;
        }
        delta=Math.max(delta,target.v-lo);
        target.v=lo;
      }
      if(delta<1e-5) break;
    }
    if(pass===20) throw Error('Speed envelope did not converge');
    let time=0;
    p.forEach((a,i)=>{
      const b=p[(i+1)%n], f=edge(a,b,a.v,b.v);
      a.t=time;
      a.dt=2*a.ds/(a.v+b.v);
      time+=a.dt;
      a.ax=(b.v*b.v-a.v*a.v)/(2*a.ds);
      const request=a.ax+f.resistance;
      a.throttle=RV.clamp(request/Math.max(0.001,f.drive),0,1);
      a.brake=a.coast?0:RV.clamp(-request/Math.max(0.001,f.brake),0,1);
      a.brakeForce=a.coast?0:Math.max(0,-request)*c.mass;
      a.utilization=Math.hypot(request,f.ay)/f.limit;
      if(!Number.isFinite(time) || a.v<1 || request>f.drive+0.02 || -request>f.brake+0.02)
        throw Error('Infeasible speed profile');
    });
    return {samples:p,length,time,passes:pass+1};
  }
  Object.assign(RV,{cars,standard,forces,envelope});
})();
