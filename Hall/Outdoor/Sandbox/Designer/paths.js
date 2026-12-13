// Search alternative physical corridors before ranking complete re-solves.
// Geometry search costs are heuristics. The selection metrics use the
// installed bill, the operating solution and actual maintenance envelopes.
const pathGoals=[['length','Shortest run'],['price','Lowest installed cost'],['dp','Lowest pressure loss'],['service','Easiest maintenance']];
function routeFamilies(i,c){
 const run=route(model.links[i]),R=run.diameter*run.run.bend.ratio;
 const low=Math.max(run.pts[0].y,run.pts.at(-1).y),high=Math.max(4,low+2.5*R+2);
 return [
  ['Direct search','short',low,'length'],['Fewer elbows','short',low,'dp'],
  ['Lower steelwork','short',.8+run.diameter,'price'],['Removal space','short',high,'service'],
  ['Low rack','rack',Math.min(c.ceiling,high),'rack'],['High rack','rack',Math.min(c.ceiling,high+6),'rack'],
  ['Trench','trench',Math.max(-17,-run.diameter-1.4),'trench'],
  ...raisedWorks(model).filter(v=>v.rack).slice(0,3).map((v,j)=>['Rack '+(j+1),'rack',v.h+run.diameter*.5+.22,'rack'])
 ].map(([name,kind,level,goal])=>({name,kind,level,goal,clearance:c.clearance,ceiling:c.ceiling}))
}
function serviceCrossings(i,r){
 const l=model.links[i],conflicts=[];
 for(const p of model.parts){
  if(!serviceTypes.includes(p.k)||p.id===l[0]||p.id===l[2])continue;
  const envelope=handlingSpace(p).box.expandByScalar(r.diameter*.5+.18);
  for(let j=1;j<r.pts.length;j++)if(intersectsBox(r.pts[j-1],r.pts[j],envelope)){conflicts.push(p.id);break}
 }
 return conflicts
}
function scorePath(b,i,name,spec){
 const previous=model,cache=pathCache;
 try{
  model=clone(b);pathCache=null;
  const l=model.links[i];storeSpec(model,l,clone(spec));
  if(!validBay(model))return null;
  const calc=calculate(),routeNow=calc.paths.get(lineTag(l))||route(l);
  if(!routeNow.run)return null;
  const flagged=routeClearances(calc.paths).filter(o=>o.line===i||o.other===i);
  const crosses=serviceCrossings(i,routeNow);
  const details=hardwarePlan(routeNow);
  const heights=details.placed.map(q=>q.p.y);
  const difficult=heights.filter(y=>y>2.1||y<0).length;
  const access=crosses.length*1000+difficult*50+details.straight.reduce((n,v)=>n+v.length*(v.p.y<0?.8:v.p.y>6?.25:.04),0);
  const dp=calc.runs?.get(i)?.flow?.dp;
  return {name,spec,r:routeNow,length:routeNow.len,price:calc.bill?.items?.get(i)?.total??Infinity,
    dp:Number.isFinite(dp)?dp*100:Infinity,net:calc.solved?s(0):null,crosses,difficult,service:access,
    errors:flagged.length+(routeNow.flaws?.length||0)+(!calc.solved?1:0)+(calc.faults.length?1:0)}
 }finally{model=previous;pathCache=cache}
}
function bestPaths(options,goal){
 return options.slice().sort((a,b)=>a.errors-b.errors||a[goal]-b[goal]||a.price-b.price||a.length-b.length)
}
function chooseCorridor(i,rule){
 const previous=model,cache=pathCache;
 try{
  pathCache=new Map();
  const a=corridorTrace(i,rule);
  if(!a)return null;
  return scorePath(previous,i,rule.name,a.spec)
 }finally{model=previous;pathCache=cache;solution=calculate()}
}
