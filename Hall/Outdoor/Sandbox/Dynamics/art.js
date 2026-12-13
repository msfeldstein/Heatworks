function dyVisibleUnit(id){
 const sim=studio.S.stationLive;
 return sim?.dynamic?.units.find(u=>u.id===(id??sim.watch))
}
// A peer keeps only the motor descriptors and rated values. Update the
// live packet without re-running the plant solver or rebuilding its meshes.
function dyMachinePlan(plan,id){
 const d=studio.S.stationLive?.dynamic;
 if(!d)return plan;
 const uid=id??studio.S.stationLive.watch;
 const q=plan.rows,drivers=[];
 for(let j=0;j<q.length;j+=6){
  const p=model.parts.find(o=>o.id===q[j]),i=q[j+1];
  drivers.push({j,i,k:p?.k,id:q[j],rated:q[j+5],gsu:q[j+2],fan:solution.fans?.speeds[i]||0,motor:(p?.bank?.units[i]?.speed??100)/100})
 }
 const water=coolingSignal(true);
 const update=(batch)=>{
  const u=dyVisibleUnit(uid),a=batch.rows,c=batch.cooling;
  for(const machine of drivers){
   const {j,i,k,rated}=machine;
   let speed=0;
   if(!u)speed=0;
   else if(k==='gen')speed=u.speed*rated;
   else if(k==='pump'||k==='cw'){
    const cold=k==='cw',banks=u.banks[cold?'cool':'feed'];
    const key=banks.find(b=>b.id===machine.id)?.units[i];
    speed=key?.on&&!key.trip?(cold?u.cooling:u.feed)*machine.motor*rated:0
   }else if(k==='gsu')speed=u.breaker?machine.gsu:0;
   else speed=machine.fan*u.cooling*rated;
   a[j+2]=speed;a[j+3]=.16;a[j+4]=.25
  }
  const drive=u?.cooling||0;
  for(let i=0;i<water.length;i++)c[i]=water[i];
  if(id!=null)c[15]=1;
  c[5]*=drive;c[6]*=drive;
  c[7]*=u?clamp(u.read.reject/Math.max(1,u.ref.reject),0,1):0;
  for(let j=9;j<c.length;j++)if(j<15||j>=18)c[j]*=drive;
  for(let j=0;j<batch.sound.length;j+=7)if(batch.sound[j+4]<0){
   batch.sound[j+6]=!u?0:batch.sound[j]===3?drive:u.read.heat/u.design.heat
  }
  return u
 };
 if(id!=null)plan.drivePeer=update;
 else{
  plan.showStreams=!inspection?.noFlow&&(live||!!d.services.cw?.demand&&!d.services.ac?.motorTrip);
  plan.flowMark=d.flowMark
 }
 update(plan);
 return plan
}
function dyPeerTrace(batch,u){
 if(!u)return [];
 const target=[];
 for(let j=0;j<batch.trace.length;){
  const end=j+6+batch.trace[j+1]*3;
  const ratio=(batch.trace[j]===1?u.read.feed:u.read.out)/u.ref.kg;
  if(ratio>.002){
   const start=target.length;
   for(let i=j;i<end;i++)target.push(batch.trace[i]);
   target[start+4]=Math.min(1,target[start+4]*Math.sqrt(ratio))
  }
  j=end
 }
 return target
}
function dyPeerUpdate(d,force){
 const peers=projection.stationFx;
 const now=performance.now(),cw=d.services.cw;
 const key=d.units.map(u=>[u.id,Math.round(u.read.out/u.ref.kg*8),Math.round(u.read.feed/u.ref.kg*8),u.read.out>.002*u.ref.kg,u.read.feed>.002*u.ref.kg].join(':')).join('/')+
  (cw?'|'+!!d.services.ac?.motorTrip+'|'+cw.routes.map(e=>e.reading?Math.sign(e.reading.m):0).join('.'):'');
 if(force||d.flowMark!==key&&(!d.flowTime||now-d.flowTime>400||d.paused)){
  d.flowMark=key;d.flowTime=now
 }
 if(!peers?.units?.length)return;
 const streams=peers.flowMark!==d.flowMark;
 peers.rows=[];peers.sound=[];
 if(streams)peers.trace=[];
 for(const a of peers.units){
  const u=a.drivePeer?.(a);
  for(const v of a.rows)peers.rows.push(v);
  for(const v of a.sound)peers.sound.push(v);
  for(let i=0;i<a.cooling.length;i++)peers.water[a.slot*26+i]=a.cooling[i];
  if(streams)for(const v of dyPeerTrace(a,u))peers.trace.push(v)
 }
 peers.flowMark=d.flowMark;projection.updateWater(peers.water)
}
