'use strict';
globalThis.RV = (() => {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const gap = (p, q) => Math.hypot(q[0]-p[0], q[1]-p[1]);
  function csv(text, lat, lon, name) {
    if (text.length > 2e6) throw Error('CSV exceeds 2 MB');
    const rows = text.trim().split(/\r?\n/).map(x=>x.trim()).filter(x=>x && !x.startsWith('#'));
    if (/^x(_m)?,/i.test(rows[0])) rows.shift();
    const points = rows.map(row => row.split(',').map(v => v.trim() ? Number(v) : NaN));
    const venue = {name, country:'Custom layout',lat,lon,points};
    circuit(venue);
    return venue;
  }

  function circuit({points,lat,lon}) {
    if (![lat,lon].every(Number.isFinite) || Math.abs(lat)>90 || Math.abs(lon)>180)
      throw Error('Supply valid latitude and longitude');
    if (points.length<20 || points.length>20000 || points.some(p=>p.length!==4 ||
        !p.every(Number.isFinite) || p.slice(2).some(w=>w<1.6 || w>60)))
      throw Error('Expected 20–20,000 rows of x, y, right width, left width in metres (widths 1.6–60)');
    const a = gap(points[0],points.at(-1))<0.01 ? points.slice(0,-1) : points;
    const ds = a.map((p,i)=>gap(p,a[(i+1)%a.length]));
    const total = ds.reduce((x,y)=>x+y,0);
    if (total<200 || total>30000 || ds.some(d=>d<0.05 || d>50) || ds.at(-1)>4*total/a.length)
      throw Error('Use a closed lap of 0.2–30 km with sample gaps of 0.05–50 m');
    const n = Math.round(total/5), step=total/n;
    let j=0, s=0;
    const path = Array.from({length:n},(_,i)=>{
      while(j<a.length-1 && s+ds[j]<i*step) s+=ds[j++];
      const t=(i*step-s)/ds[j];
      return a[j].map((v,k)=>v+t*(a[(j+1)%a.length][k]-v));
    });
    // Mild periodic smoothing removes digitisation noise. Keep edge widths local.
    const xy = path.map((p,i)=>p.slice(0,2).map((v,k)=>
      (path[(i+n-1)%n][k]+6*v+path[(i+1)%n][k])/8));
    return xy.map(([x,y],i)=>{
      const [u,v]=xy[(i+n-1)%n], [w,z]=xy[(i+1)%n];
      const d=Math.hypot(w-u,z-v);
      if (!(d>step*1.2) || Math.hypot(w-x,z-y)<step*0.55)
        throw Error('Track doubles back or contains a sharp discontinuity');
      return {x,y,nx:(v-z)/d,ny:(w-u)/d,right:path[i][2],left:path[i][3],station:i*step};
    });
  }

  function pathMetrics(path) {
    const n=path.length;
    let length=0;
    const samples=path.map(({x,y},i)=>{
      const a=path[(i+n-1)%n], b=path[(i+1)%n];
      const dx=b.x-x,dy=b.y-y,ds=Math.hypot(dx,dy);
      const denom=Math.hypot(x-a.x,y-a.y)*ds*Math.hypot(b.x-a.x,b.y-a.y);
      if (!(denom>1e-5)) throw Error('Degenerate path');
      const curvature=2*((x-a.x)*dy-(y-a.y)*dx)/denom;
      const s=length;
      length+=ds;
      return {x,y,s,ds,curvature,tx:dx/ds,ty:dy/ds};
    });
    return {samples,length};
  }
  return {csv,circuit,pathMetrics,clamp};
})();
