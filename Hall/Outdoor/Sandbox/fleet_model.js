// A non-persistent station trial. One operating point per independent
// power block. All evaluated points go through the same compiled cycle.
function fleetCreate(design){
 const rows=unitEntries(design).map((r,slot)=>({...r,slot,load:r.include?100:0,held:!r.include,
  out:false,cache:new Map(),fixed:0,nominal:0,priced:false,source:r.unit.parts.find(p=>sources.includes(p.k))?.k}));
 const clashes=stationClashes(rows);
 for(const r of rows)r.clash=clashes.bad.has(r.id)?(clashes.obstructed.has(r.id)?'Line collision between units':'Equipment overlaps another unit'):'';
 return {rows,weather:-1,waterCap:null,demand:0,price:70,measure:'cost',clashes,series:[]}
}
function fleetScope(fn){
 const b=model,heat=dispatchHeat,was=live;
 try{return fn()}finally{model=b;dispatchHeat=heat;live=was;solution=calculate()}
}
function fleetPoint(r,w,pct){
 if(!Number.isInteger(pct)||pct<55||pct>100)throw new RangeError('Supported heat input is 55–100%, or stop the unit.');
 const weather=w>=0?w:r.unit.cfg.weather;
 const hash=weather*1000+pct;
 if(r.cache.has(hash))return r.cache.get(hash);
 const m=trialReading(r.unit,weather,pct);
 if(r.clash){m.ready=false;m.issue=r.clash}
 const annual=s(49);
 const fixed=game.dispatchFixedOM();
 const priced=m.solved&&annual>0&&Number.isFinite(fixed)&&Number.isFinite(s(10))&&Number.isFinite(s(11));
 const fuel=priced?s(10)*1e6/annual:0;
 const service=priced?(s(11)*1e6-fixed)/annual:0;
 if(!priced&&m.ready){m.ready=false;m.issue='No valid operating hours or cost basis'}
 if(priced&&(!r.priced||pct===100&&weather===r.unit.cfg.weather)){
  r.priced=true;r.fixed=fixed/8760;r.nominal=m.net
 }
 const data={...m,fuel,service,cost:fuel+service,weather,pct};
 r.cache.set(hash,data);
 return data
}
function fleetRates(sim,log=true){
 return fleetScope(()=>{
  const total={gross:0,net:0,aux:0,heat:0,cost:0,fixed:0,fuel:0,service:0,makeup:0,online:0,blocked:0,unpriced:0,capacity:0};
  for(const r of sim.rows){
   const base=fleetPoint(r,-1,100);
   const point=r.load?fleetPoint(r,sim.weather,r.load):base;
   r.point=point;
   r.on=!!(r.load&&point.ready&&!r.out);
   total.fixed+=r.fixed;
   if(!r.priced)total.unpriced++;
   if(r.on){
    total.online++;for(const k of ['gross','net','aux','heat','cost','fuel','service','makeup'])total[k]+=point[k]
   }else if(r.load&&!r.out)total.blocked++;
   if(!r.out){
    const cap=fleetPoint(r,sim.weather,100);
    if(cap.ready)total.capacity+=cap.net
   }
  }
  total.eff=total.heat>0?100*total.net/total.heat:0;
  total.delta=total.net-sim.demand;
  total.margin=total.net*sim.price-total.cost-total.fixed;
  total.rate=total.net>0?(total.cost+total.fixed)/total.net:NaN;
  total.largest=Math.max(0,...sim.rows.map(r=>r.on?r.point.net:0));
  if(log){
   sim.series.push({net:total.net,demand:sim.demand,cost:total.cost,byUnit:sim.rows.map(r=>r.on?r.point.net:0)});
   if(sim.series.length>36)sim.series.shift()
  }
  sim.total=total;
  return total
 })
}
const fleetZero={cost:0,makeup:0,net:0,pct:0,heat:0,ready:true};
function fleetChoices(r,w){
 if(r.out)return [{...fleetZero,pct:r.load}];
 if(r.held||r.clash){
  const m=r.load?fleetPoint(r,w,r.load):fleetZero;
  return [m.ready?m:{...fleetZero,pct:r.load}]
 }
 const options=[fleetZero];
 for(let n=55;n<=100;n++){
  const m=fleetPoint(r,w,n);
  if(m.ready)options.push(m)
 }
 return options
}
// Pareto search across actual steady points. At each stage retain both
// economy and maximum export per band so rounding cannot lose feasibility.
// Exact combinations for small matrices. For the large cases this is a
// bounded approximation. Final selection and all meters use unrounded MW.
function fleetMatch(options,target,measure='cost',limit=1950,waterCap=null){
 const result={visited:0,reduced:false};
 const cap=waterCap??Infinity;
 if(!(cap>=0))throw new RangeError('Invalid station water ceiling');
 const remainingWater=options.map((_,i)=>options.slice(i+1).reduce((v,g)=>v+Math.min(...g.map(p=>p.makeup)),0));
 const minimum=options.reduce((sum,g)=>sum+Math.min(...g.map(p=>p.makeup)),0);
 if(minimum>cap+1e-8)return {...result,conflict:true,minimum,feasible:false};
 const max=options.reduce((a,v)=>a+Math.max(...v.map(k=>k.net)),0);
 const demand=Math.max(0,target);
 const width=Math.max(.001,max/limit);
 const bandEnd=demand+Math.max(.5,demand*.005);
 const remaining=options.map((_,i)=>options.slice(i+1).reduce((v,g)=>v+Math.min(...g.map(p=>p.net)),0));
 // Treat larger oversupply as a mismatch. Within the target band minimize
 // the selected resource even when it means a little spare export.
 const meeting=(a,b,floor=0)=>{
  if(!b)return true;
  const excess=k=>Math.max(0,k.net+floor-bandEnd);
  const d=excess(a)-excess(b);
  return Math.abs(d)<1e-8?best(a,b):d<0
 };
 let pool=[{net:0,cost:0,makeup:0,heat:0,prev:null,point:null}];
 const best=(a,b)=>!b||a[measure]<b[measure]-1e-8||
  Math.abs(a[measure]-b[measure])<1e-8&&(a.cost<b.cost-1e-8||Math.abs(a.cost-b.cost)<1e-8&&a.net<b.net);
 for(let i=0;i<options.length;i++){
  const group=options[i],all=pool.length*group.length<=22000;
  const next=[],cheap=[],top=[],dry=[];let winner=null;
  for(const prev of pool)for(const point of group){
   result.visited++;
   if(prev.makeup+point.makeup+remainingWater[i]>cap+1e-8)continue;
   const v={net:prev.net+point.net,cost:prev.cost+point.cost,makeup:prev.makeup+point.makeup,heat:prev.heat+point.heat,prev,point};
   if(v.net>=demand-1e-8){
    if(meeting(v,winner,remaining[i]))winner=v;
    continue
   }
   if(all){next.push(v);continue}
   const band=Math.floor(v.net/width);
   if(best(v,cheap[band]))cheap[band]=v;
   if(!top[band]||v.net>top[band].net||v.net===top[band].net&&best(v,top[band]))top[band]=v;
   if(waterCap!==null&&(!dry[band]||v.makeup<dry[band].makeup||v.makeup===dry[band].makeup&&best(v,dry[band])))dry[band]=v;
   result.reduced=true
  }
  if(!all)for(let b=0;b<cheap.length;b++)if(cheap[b]){
   next.push(cheap[b]);if(top[b]!==cheap[b])next.push(top[b]);
   if(dry[b]&&dry[b]!==cheap[b]&&dry[b]!==top[b])next.push(dry[b])
  }
  if(winner)next.push(winner);
  pool=next
 }
 let selected=null;
 for(const item of pool)if(item.net>=demand-1e-8&&meeting(item,selected))selected=item;
 if(!selected)for(const item of pool)if(!selected||item.net>selected.net||item.net===selected.net&&best(item,selected))selected=item;
 const levels=[];
 for(let q=selected;q?.point;q=q.prev)levels.unshift(q.point.pct);
 return {...result,levels,net:selected.net,cost:selected.cost,heat:selected.heat,makeup:selected.makeup,width,max:waterCap!==null&&selected.net<demand?selected.net:max,
  bandEnd,feasible:selected.net>=demand-1e-8}
}
function fleetApply(sim,plan){
 if(plan.conflict)throw new RangeError('Held units exceed this trial water ceiling');
 for(const [i,r] of sim.rows.entries())if(!r.held&&!r.out)r.load=plan.levels[i];
 sim.plan=plan;
 return fleetRates(sim)
}
