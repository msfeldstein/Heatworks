// Adapt actual solved mass rates to the same cutaway and exterior stream
// packets used by the original units. Never modify the cached unit solution.
function pxStreamLedger(sim,unit,ledger){
 const r=sim?.cycle;
 if(!r?.connected.has(unit))return ledger;
 const section=ledger.section,links=ledger.links;
 for(const n of r.nodes){
  if(n.unit!==unit||!n.part)continue;
  if(n.parked||n.issue){section.delete(n.part);continue}
  const rate=list=>list.reduce((s,e)=>s+e.mass,0);
  const bleed=rate(n.hot.filter(e=>e.port!=='drain'));
  const received=rate(n.hot.filter(e=>e.port==='drain'));
  section.set(n.part,{inlet:rate(n.feed),outlet:rate(n.main),forward:rate(n.main),
   bleed:n.kind==='expand'?n.extract:bleed,received,drain:n.drains})
 }
 for(const [i,l]of model.links.entries()){
  if(!links.has(i))continue;
  const tag=l.slice(0,4).join(':');
  const e=r.edges.find(e=>e.native===tag&&r.index.get(e.a)?.unit===unit);
  links.set(i,e?.open&&!e.parked&&!e.issue?e.mass:0)
 }
 const cond=r.nodes.find(n=>n.unit===unit&&n.kind==='cond');
 if(cond&&!cond.issue){
  const trains=ledger.trains.length;
  for(const [i,t] of ledger.trains.entries()){
   const pick=(list,key)=>list.filter(e=>!e.native?i===0:e.native.split(':')[key===1?1:3]===(key===1?'w':'i')+i)
    .reduce((v,e)=>v+(e.mass||0),0);
   t.water=pick(cond.outs,1);
   const j=t.stages.length-1;
   if(j>=0)t.stages[j]={...t.stages[j],outlet:pick(cond.ins.filter(e=>e.port!=='drain'&&e.start?.v>.003),3)}
  }
 }
 return ledger
}
function pxStationStreams(sim,id,add){
 if(!sim||inspection||cutShell)return;
 const r=sim.cycle;
 if(r)for(const e of r.edges){
  if(e.native||!e.open||e.issue||e.parked||!e.mass||r.index.get(e.a)?.unit!==id)continue;
  const fluid=e.port==='tap'?2:e.port==='drain'?3:e.start.v<.003?1:0;
  add(fluid,0,e.mm*.001065*Math.sqrt(e.count)+.018,e.mass,e.path)
 }
 if(sim.network&&sim.rows.find(t=>t.on)?.id===id){
  for(const pair of sim.network.routes){
   if(pair.issue||!pair.reading||!pair.open||!pair.reading.m)continue;
   const width=pair.mm*.001065*Math.sqrt(pair.n)+.018;
   const m=pair.reading.m;
   add(1,0,width,Math.abs(m),m>0?pair.cold:pair.cold.slice().reverse());
   add(1,0,width,Math.abs(m),m<0?pair.warm:pair.warm.slice().reverse())
  }
 }
}
