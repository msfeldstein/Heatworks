// Transient departures around the solved process connections. A common
// condenser owns its heat rejection and vacuum even for a remote exhaust.
function dyConnectSteam(d,cycle){
 d.steamLinks=[];d.sinks=[];
 for(const u of d.units){
  u.read.cross=0;u.read.crossHeat=0;u.read.liquidTie=0;
  u.read.reject=u.rejectMW??(u.breaker?u.ref.reject:0);
  u.exchanged??=0;u.sharedSink=false;u.passiveSink=false
 }
 if(!cycle)return;
 const byID=new Map(d.units.map(u=>[u.id,u]));
 const usable=cycle.nodes.filter(n=>!n.issue&&!n.parked&&byID.has(n.unit)&&!cycle.blocked.has(n.unit));
 const feeds=(n,kind)=>new Set(n.ins.filter(e=>e.mass>0).map(e=>cycle.index.get(e.a)).filter(x=>x.kind===kind).map(x=>x.unit));
 const returns=usable.filter(n=>n.kind==='water').map(n=>feeds(n,'cond'));
 for(const n of usable){
  if(n.kind==='cond'&&n.mw>0){
   const sink=byID.get(n.unit),shares=new Map();
   for(const e of n.ins){
    const driver=byID.get(cycle.index.get(e.a).unit);
    if(!driver||!e.end||!(e.mass>0))continue;
    const q=Math.max(0,e.mass*(e.end.h-n.output.h)/1000);
    shares.set(driver,(shares.get(driver)||0)+q)
   }
   if(![...shares.keys()].some(u=>u!==sink))continue;
   const sum=[...shares.values()].reduce((x,y)=>x+y,0);
   if(sum<=0)continue;
   const sources=[...shares].map(([u,mw])=>({u,mw:n.mw*mw/sum}));
   sink.sharedSink=true;
   for(const {u} of sources)if(u!==sink&&u.ref.reject===0){
    u.sharedSink=u.passiveSink=true;
    u.condenser=u.read.cond=sink.condenser;u.ref.pc=sink.ref.pc;
    u.motor=u.cooling=u.read.cw=u.read.cwFlow=0
   }
   d.sinks.push({sink,sources,id:n.id})
  }
  if(n.kind==='steam'){
   const ids=[...feeds(n,'boiler')].filter(id=>byID.has(id));
   if(ids.length<2)continue;
   d.steamLinks.push({id:n.id,pressure:n.output.p,members:ids.map(id=>byID.get(id)),
    liquid:returns.some(group=>ids.every(id=>group.has(id)))})
  }
 }
}
function dyVacuum(u,rejectRate,dt){
 const a=u.ref,flow=Math.max(.04,u.cooling),rise=a.C&&a.ua?a.reject/(a.C*(-Math.expm1(-a.ua/a.C))):17;
 const delta=u.ambient+rise*(rejectRate/flow**.68-1);
 const target=clamp(a.pc*Math.exp(clamp(.048*delta,-5,5)),4,101.325);
 u.condenser=dyLag(u.condenser,u.cooling>.12?target:101.325,u.cooling>.12?12:9,dt)
}
function dyRejectShared(d){
 for(const {sink,sources} of d.sinks){
  const mw=Math.max(0,sources.reduce((s,x)=>s+x.mw*x.u.admissionRate+(x.u.passiveSink||x.u===sink?x.u.excessReject:0),0));
  sink.rejectMW=sink.read.reject=mw;
  const fraction=mw/Math.max(.001,sink.ref.reject);
  dyVacuum(sink,fraction,dyDt);
  sink.read.water=sink.ref.makeup*fraction;
  for(const u of new Set([sink,...sources.filter(x=>x.u.passiveSink).map(x=>x.u)])){
   u.read.cond=u.condenser=sink.condenser;
   dyAlarm(u,'vacuum',u.breaker&&u.condenser>Math.max(18,1.45*u.ref.pc),'Shared condenser pressure rising');
   if(u.breaker&&u.condenser>Math.max(32,1.85*u.ref.pc)){
    dyTrip(u,'Shared vacuum lost');if(u.config.holdTrip)d.hold=true
   }
  }
 }
}
// Equalize normalized pressure perturbations downstream of the local
// admission boundaries. Cap transfer by the smaller connected steam flow.
// The solved steady flows already include any standing cross-unit transfer.
function dyMixSteam(d){
 for(const u of d.units){u.read.cross=0;u.read.crossHeat=0;u.read.liquidTie=0}
 for(const link of d.steamLinks){
  const group=link.members.filter(u=>u.enabled&&u.breaker&&!u.tripped);
  if(group.length<2)continue;
  const totalCap=group.reduce((v,u)=>v+u.steamCap,0);
  const mean=group.reduce((v,u)=>v+u.vapor,0)/totalCap;
  const move=group.map(u=>{
   const imbalance=(u.steamCap*mean-u.vapor)*(-Math.expm1(-dyDt/3));
   const limit=.35*u.ref.kg*dyDt;
   const dm=clamp(imbalance,-Math.min(limit,u.vapor),Math.min(limit,link.liquid?u.well:Infinity));
   return {u,dm}
  });
  const plus=move.reduce((v,m)=>v+Math.max(0,m.dm),0);
  const minus=move.reduce((v,m)=>v-Math.min(0,m.dm),0);
  const mass=Math.min(plus,minus);
  if(mass<1e-9)continue;
  const h=move.reduce((v,{u,dm})=>v+(dm<0?-dm*u.steamMJ/u.vapor:0),0)/minus;
  for(const m of move){
   const u=m.u,r=u.read,dm=m.dm*mass/(m.dm>0?plus:minus);
   const heat=dm*(dm<0?u.steamMJ/u.vapor:h);
   u.vapor+=dm;u.steamMJ+=heat;
   r.cross+=dm/dyDt;r.crossHeat+=heat/dyDt;
   if(link.liquid){u.well-=dm;r.liquidTie-=dm/dyDt}
   else u.exchanged+=dm;
   r.ratio=100*u.vapor/u.steamCap;r.pressure=u.design.p*r.ratio*.01;
   r.well=100*u.well/(u.cap*1.5);
   u.massError=u.liquid+u.vapor+u.well+u.returning-u.totalMass-u.exchanged
  }
 }
}
