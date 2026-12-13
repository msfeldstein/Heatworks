// The topology and operating switches live in the trial copy. Keep the
// steady solve and the editable design intact through trips and retries.
function dyUtilities(d,sim){
 const cfg=d.services??={
  grid:sim.stationGrid?clone(sim.stationGrid):null,
  water:sim.headers?clone(sim.headers):null,
  rows:[],ac:null,cw:null,transfer:0,loss:0,load:0,unserved:0,
  key:'',ticks:-1,solves:0,waterKey:'',base:0
 };
 cfg.rows=sim.rows.map(r=>({unit:r.unit,id:r.id,out:r.out,
   point:{net:0,loop:r.point.loop?{...r.point.loop}:null},active:d.units.find(u=>u.id===r.id)}));
 cfg.key=cfg.waterKey='';
 for(const u of d.units){
  const r=cfg.rows.find(t=>t.id===u.id);
  u.loop=r.point.loop?{...r.point.loop}:null;
  u.motor??=u.cooling;
  u.cwAvailable??=1;u.blackout??=false;
  Object.assign(u.read,{bus:100,unserved:0,cwFlow:u.cooling*(u.loop?.flow||0),
   head:0,loss:0,transfer:0,utility:0,returnC:u.ref.inlet})
 }
 dyNetwork(d,true)
}
// Each failed hydraulic component is independently derated. Other loads
// stay at their own requests. Infeasible detached branches stay at zero.
function dyHeader(s){
 const rows=s.rows,request=new Map(),delivery=new Map(),cause=new Map();
 for(const r of rows){
  const u=r.active,l=r.point.loop;
  if(!l)continue;
  const q=u&&!u.blackout&&u.loop.flow>0?u.motor*u.loop.flow:0;
  request.set(r.id,q);
  delivery.set(r.id,q);
  l.temp=u?clamp(u.loop.temp+u.ambient,.1,90):l.temp;
  l.duty=u?.rejectMW??u?.loop?.duty??0;
 }
 const signature=rows.map(r=>[r.id,request.get(r.id)?.toFixed(5),r.point.loop?.temp.toFixed(3),r.point.loop?.duty.toFixed(2)].join(':')).join('/');
 if(s.waterKey===signature)return s.cw;
 s.waterKey=signature;
 const solve=()=>{
  for(const r of rows)if(r.point.loop)r.point.loop.flow=delivery.get(r.id)||0;
  return headerReading(s.water,rows)
 };
 let water=solve();
 const failed=[...water.blocked].filter(id=>request.get(id)>0);
 if(failed.length){
  const left=new Set(failed);
  for(const id of left){
   cause.set(id,water.ports.find(p=>p.unit===id&&p.kind==='return')?.issue||water.error);
   delivery.set(id,0)
  }
  while(left.size){
   const id=left.values().next().value;
   const reach=new Set(water.ports.filter(p=>p.unit===id&&p.kind==='return').map(p=>p.id));
   for(const key of reach)for(const e of water.routes)if(e.open&&(e.a===key||e.b===key))reach.add(e.a===key?e.b:e.a);
   const group=water.ports.filter(p=>p.kind==='return'&&reach.has(p.id)&&left.has(p.unit)).map(p=>p.unit);
   left.delete(id);for(const item of group)left.delete(item);
   const supply=water.ports.some(p=>reach.has(p.id)&&['tank','tower'].includes(p.kind)&&!p.off);
   if(!supply)continue;
   let lo=0,hi=1;
   for(let i=0;i<12;i++){
    const fraction=(lo+hi)/2;
    for(const key of group)delivery.set(key,fraction*request.get(key));
    const part=solve();
    if(group.some(key=>part.blocked.has(key)))hi=fraction;
    else lo=fraction
   }
   for(const key of group)delivery.set(key,lo*request.get(key))
  }
  water=solve()
 }
 water.reason=cause;water.request=request;water.delivery=delivery;
 return s.cw=water
}
function dyNetwork(d,force=false){
 const s=d.services;
 if(!s)return;
 const connected=s.grid||s.water;
 if(!connected){
  for(const u of d.units){
   u.read.cwFlow=(u.loop?.flow||0)*u.cooling;
   u.read.returnC=u.read.ambient+(u.read.cwFlow>0?(u.rejectMW??u.loop?.duty??0)/(4.16746*u.read.cwFlow):0)
  }
  return
 }
 const mode=d.units.map(u=>[u.enabled,u.breaker,u.tripped].join('')).join('/');
 if(!force&&s.mode===mode&&d.ticks-s.ticks<4)return;
 s.ticks=d.ticks;s.mode=mode;
 const key=d.units.map(u=>[u.read.net.toFixed(6),u.motor.toFixed(7),u.ambient.toFixed(3),
  (u.rejectMW??u.loop?.duty??0).toFixed(2),u.blackout].join(':')).join('|');
 if(!force&&s.key===key)return;
 s.key=key;s.solves++;
 for(const r of s.rows){
  r.on=!!r.active;r.point.net=r.active?.read.net||0
 }
 const cw=s.water?dyHeader(s):null;
 const ac=s.ac=s.grid?acReading(s.grid,s.rows,cw):null;
 s.loss=ac?.loss||0;s.load=ac?.load||0;s.transfer=ac?.motorTrip?0:cw?.pump||0;
 s.unserved=ac?.offline||0;
 for(const u of d.units){
  const electrical=ac?.nodes.find(n=>n.kind==='unit'&&n.unit===u.id);
  const lost=!!ac?.blocked.has(u.id);
  u.blackout=lost;
  const issue=electrical?.issue||ac?.error||'Grid supply unavailable';
  dyAlarm(u,'supply',lost,issue);
  if(lost&&u.enabled){
   dyTrip(u,issue);if(u.config.holdTrip)d.paused=true
  }
  const port=cw?.ports.find(p=>p.unit===u.id&&p.kind==='return');
  const demand=cw?.request.get(u.id)||0,delivered=cw?.delivery.get(u.id)||0;
  const unavailable=port&&(ac?.motorTrip||cw.blocked.has(u.id));
  const fraction=unavailable?0:!port||!demand?1:clamp(delivered/demand,0,1);
  u.cwAvailable=fraction;
  const problem=ac?.motorTrip?'Cooling transfer motor supply lost':cw?.reason.get(u.id)||port?.issue||'Cooling transfer constrained';
  dyAlarm(u,'transfer',!!port&&fraction<.9999&&!!u.enabled,problem);
  const flow=port?fraction*demand:(u.loop?.flow||0)*u.cooling;
  const curtailed=lost?u.read.aux:0;
  const waterRise=flow>1e-5?(u.rejectMW??u.loop?.duty??0)/(4.16746*flow):0;
  Object.assign(u.read,{bus:lost?0:(electrical?.meter?.pu??1)*100,unserved:curtailed,
    cwFlow:flow,head:!flow?0:port?.reading?.p??0,loss:s.loss,transfer:s.transfer,utility:s.load,
    returnC:flow?Math.min(100,u.read.ambient+waterRise):u.read.ambient});
  s.unserved+=curtailed;
  if(u.samples.at(-1)?.time===u.time)Object.assign(u.samples.at(-1),u.read)
 }
}
function dyOperate(d,type,id){
 const s=d.services,ac=type==='breaker';
 const e=(ac?s.grid?.edges:s.water?.lines)?.find(r=>r.id===id);
 if(!e)return;
 if(ac)e.closed=!e.closed;
 else{if(e.open)(s.previous??={})[id]=e.open;e.open=e.open?0:s.previous?.[id]||1}
 const text=ac?'Feeder '+id+(e.closed?' closed':' opened'):'Cooling line '+id+(e.open?' opened':' isolated');
 for(const u of d.units)dyNote(u,text);
 s.key=s.waterKey='';
 dyNetwork(d,true);
 dyCascade(d);
 dyTotal(d,0)
}
function dyCascade(d){
 for(const group of d.dependencies)if(group.length>1){
  const members=d.units.filter(u=>group.includes(u.id));
  if(members.some(u=>u.tripped||u.isolated))for(const u of members)if(u.enabled){
   dyTrip(u,'Shared process interruption');
   if(u.config.holdTrip)d.paused=true
  }
 }
}
