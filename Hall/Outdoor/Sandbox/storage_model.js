// AC-coupled, hourly energy dispatch. State is *deliverable* MWh, so the
// round-trip loss is assessed once, at charge. No imports and no free
// energy from a different terminal state. Exact DP on 1% energy steps.
const dispatchShapes=[
 ['Evening peak',[34,31,27,22,24,30,40,54,59,55,46,37,26,21,25,41,76,129,165,145,114,75,48,36]],
 ['Midday surplus',[46,41,37,32,27,32,55,78,51,22,3,-9,-25,-18,-11,42,85,153,198,186,147,111,79,57]],
 ['Winter peaks',[40,39,36,41,50,92,143,156,129,102,64,52,47,44,52,81,105,163,214,177,128,83,56,44]],
 ['Flat tariff',Array(24).fill(65)]
];
const dayProfiles=[
 ['Steady heat',Array(24).fill(100)],
 ['Day load',[70,70,65,65,65,70,75,85,90,95,100,100,100,100,100,100,100,100,100,100,95,90,80,75]],
 ['Two shifts',[70,65,65,65,70,75,90,100,100,95,85,75,75,75,85,90,100,100,100,100,95,90,80,75]]
];
function batterySchedule(e,prices,thermal,limits,start=50,reserve=10,wear=0,lossCurve=null){
 const capacity=e.mw*e.hours,step=capacity/100,eta=e.efficiency*.01;
 const initial=Math.max(reserve,Math.round(start)),N=prices.length;
 let previous=new Float64Array(101).fill(-Infinity);
 previous[initial]=0;
 const parents=[];
 for(let t=0;t<N;t++){
  const next=new Float64Array(101).fill(-Infinity),parent=new Int16Array(101).fill(-1);
  const maxIn=Math.floor(Math.min(e.mw,Math.max(0,thermal[t]))*eta/step+1e-7);
  const maxOut=Math.floor(Math.min(e.mw,Math.max(0,limits[t]-thermal[t]))/step+1e-7);
  const tariff=prices[t],k=lossCurve?.[t]?.k||0,reactive=lossCurve?.[t]?.reactive||0;
  for(let from=reserve;from<=100;from++){
   if(!Number.isFinite(previous[from]))continue;
   const top=Math.min(100,from+maxIn);
   for(let to=Math.max(reserve,from-maxOut);to<=top;to++){
    const delivery=step*(from-to);
    const action=delivery>=0?delivery:delivery/eta;
    const send=thermal[t]+action;
    if(send-k*(send*send+reactive*reactive)<-1e-7)continue;
    const incrementalLoss=k*action*(2*thermal[t]+action);
    const profit=(action-incrementalLoss)*tariff-Math.max(0,delivery)*wear;
    const total=previous[from]+profit;
    if(total>next[to]+1e-8||Math.abs(total-next[to])<1e-8&&from===to){next[to]=total;parent[to]=from}
   }
  }
  parents.push(parent);previous=next
 }
 if(!Number.isFinite(previous[initial]))throw Error('Cannot close daily storage state');
 let last=initial;
 const result={hours:[],capacity,initial:initial*step,reserve:reserve*step,margin:previous[last],charge:0,discharge:0};
 for(let i=N-1;i>=0;i--){
  const from=parents[i][last],exported=(from-last)*step;
  const charge=Math.max(0,-exported/eta),discharge=Math.max(0,exported);
  result.hours.unshift({charge,discharge,stored:last*step,initial:from*step,action:discharge-charge});
  result.charge+=charge;result.discharge+=discharge;
  last=from
 }
 return result
}
function storageBoundary(b,weights,weather){
 const saved=model,heat=dispatchHeat;
 const hours=[],points=new Map();
 const source=fieldSource(b);
 const sun=source?.furnace===6?towerBalance(b,source):null;
 try{
  for(const pct of weights){
   if(!points.has(pct)){
    const sample=trialReading(b,weather,pct),grid=solution.grid;
    if(!sample.ready||!grid)return {error:pct+'% heat · '+(sample.issue||'Add storage and commission the electrical system.')};
    const buses={0:{power:s(0),limit:Infinity}};
    if(grid.explicit)for(const r of grid.devices.values())if(r.p.k==='bay')buses[r.p.id]={power:r.sending,limit:r.limit,k:r.lineK||0,reactive:r.mvar};
    points.set(pct,{pct,net:s(0),fuel:s(10)*1e6/s(49),aux:s(14),buses})
   }
   const point=points.get(pct);
   if(sun){
    // A partial solar hour is represented by its average AC output.
    const share=Math.min(1,sun.r.day[hours.length].use/(sun.heat*pct*.01));
    const sample=structuredClone(point);
    for(const bus of Object.values(sample.buses)){
     bus.power*=share;
     if(bus.reactive)bus.reactive*=share
    }
    sample.net*=share;sample.fuel*=share;sample.aux*=share;
    hours.push(sample)
   }else hours.push(point)
  }
  return {hours}
 }finally{model=saved;dispatchHeat=heat;solution=calculate()}
}
function storageDispatch(b,samples,options){
 const {start,reserve,wear,prices}=options;
 if(samples.error)return samples;
 const devices=b.parts.filter(p=>p.k==='bess'&&powerSpec(p).enabled);
 if(!devices.length)return {error:'No storage inverter is available.'};
 const hours=samples.hours.map((r,t)=>({...r,buses:structuredClone(r.buses),t,price:prices[t],charge:0,discharge:0,stored:0,lineDelta:0,exported:r.net}));
 const result={hours,systems:[],charge:0,discharge:0,margin:0,capital:0,fixed:0,capacity:0,power:0,peak:0,initial:0};
 for(const p of devices){
  const e=powerSpec(p),id=powerDestination(b,p)?.id||0;
  const base=hours.map(h=>h.buses[id].power),limit=hours.map(h=>h.buses[id].limit);
  const day=batterySchedule(e,prices,base,limit,start,reserve,wear,hours.map(h=>h.buses[id]));
  result.systems.push({p,day});
  for(let i=0;i<hours.length;i++){
   const h=hours[i],u=day.hours[i];
   h.charge+=u.charge;h.discharge+=u.discharge;h.stored+=u.stored;
   const bus=h.buses[id],extra=(bus.k||0)*u.action*(2*bus.power+u.action);
   bus.power+=u.action;h.exported+=u.action-extra;h.lineDelta+=extra;
   h.delta=(h.exported-h.net)*h.price-h.discharge*wear;
   result.peak=Math.max(result.peak,h.exported)
  }
  for(const k of ['capacity','margin','charge','discharge','initial'])result[k]+=day[k];
  result.power+=e.mw;
  const connection=id?polyLength(powerRoute(p,b.parts.find(x=>x.id===id)))*890:0;
  result.capital+=gridEstimate(p)+connection;
  result.fixed+=e.mw*40000+connection*.0075
 }
 result.peak=Math.max(...hours.map(h=>h.exported));
 result.base=hours.reduce((n,h)=>n+h.net*h.price,0);
 result.sales=hours.reduce((n,h)=>n+h.exported*h.price,0);
 result.days=365*[.2,.424,.85][b.cfg.duty];
 result.recovery=annualRecovery*result.capital;
 result.annual=result.margin*result.days-result.recovery-result.fixed;
 result.lineDelta=hours.reduce((n,h)=>n+h.lineDelta,0);
 result.loss=result.charge-result.discharge;
 result.cycles=result.discharge/result.capacity;
 return result
}
