const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
test('viewer loads packaged assets and all referenced controls exist',()=>{
  const html=read('index.html'),source=read('view.js');
  const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,id] of source.matchAll(/(?:\$|\btext|\bcanvas|\bstat)\('([^']+)'/g)) assert(ids.includes(id),id);
  const ctx=vm.createContext({});
  for(const [,file] of html.matchAll(/<script src="(.+?)"/g)){
    const script=new vm.Script(read(file));
    if(file!=='view.js') script.runInContext(ctx);
  }
  assert.equal(Object.keys(ctx.circuits).length,25);
  assert.equal(typeof ctx.RV.compare,'function');
  assert(read('style.css').includes('@media'));
});
test('offline inline scripts can plan a custom loop',()=>{
  const ctx=vm.createContext({});
  for(const name of ['geometry','dynamics','weather','planner']) vm.runInContext(read(name+'.js'),ctx);
  const rows=Array.from({length:120},(_,i)=>[100*Math.sin(i*Math.PI/60),100*Math.cos(i*Math.PI/60),6,6]);
  const t=ctx.RV.csv(rows.join('\n'),10,20,'ring');
  assert(ctx.RV.plan(ctx.RV.circuit(t),ctx.RV.cars.GT3).time>0);
});
