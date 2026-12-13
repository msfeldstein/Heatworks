// Solver references are held between operator actions. A change in the
// load order reruns the actual coupled plant, with the old inventories intact.
function dyGroup(sim,cold=false){
 const d={units:[],ticks:0,carry:0,speed:1,paused:true,weather:0,elapsed:0,energy:0,
  heatSold:0,makeup:0,cost:0,margin:0,shared:0,price:sim.price,fixed:sim.total.fixed,log:[],hold:false};
 for(const row of sim.rows){
  const ref=dyPoint(row,sim.cycle);
  if(!row.on||!ref)continue;
  d.units.push(dyCreateUnit(row,ref,cold))
 }
 if(!d.units.length)throw Error('No commissioned units to operate.');
 dyReferences(d,sim);dyTotal(d,0);
 return d
}
function dyReferences(d,sim){
 
 d.fixed=sim.total.fixed;d.price=sim.price;
 d.dependencies=(sim.cycle?.unitGroups||[]).map(set=>[...set]);

 for(const u of d.units){
  const r=sim.rows.find(t=>t.id===u.id);
  const next=r&&dyPoint(r,sim.cycle);
  u.isolated=!r?.on||!next;
  if(u.isolated){if(u.enabled)dyTrip(u,r?.point?.issue||'Station boundary unavailable')}
  else{u.ref=next;u.order=r.load}
 }
 dyConnectSteam(d,sim.cycle);dyUtilities(d,sim);dyReadPorts(d)
}
function dyTotal(d,dt){
 const t={net:0,aux:0,heat:0,power:0,water:0,sale:0,online:0,alarms:0,run:0,sold:0};
 const s=d.services;
 for(const u of d.units){
  for(const k of ['net','aux','heat','power','water','sale'])t[k]+=u.read[k];
  t.online+=+u.breaker;
  t.alarms+=Object.values(u.alarms).filter(a=>a.on&&!a.ack).length;
  t.run+=u.ref.fuel*u.read.heat/u.ref.heat+u.ref.service*u.read.power/u.ref.gross;
  if(u.ref.heatMW>0)t.sold+=u.ref.heatSales*u.read.sale/u.ref.heatMW;
  if(u.blackout){t.net+=u.read.aux;t.aux-=u.read.aux}
 }
 const load=s.loss+s.load+s.transfer;
 t.unserved=(s.ac?.offline||0)+d.units.reduce((v,u)=>v+(u.blackout?u.read.aux:0),0);
 t.loss=s.loss;t.transfer=s.transfer;t.utility=s.load;
 t.net-=load;t.aux+=load;t.run+=d.fixed;
 t.margin=t.net*d.price+t.sold-t.run;t.eff=t.heat>0?100*t.net/t.heat:0;
 d.total=t;d.energy+=t.net*dt/3600;d.heatSold+=t.sale*dt/3600;d.makeup+=t.water*dt/3600;
 d.cost+=t.run*dt/3600;d.margin+=t.margin*dt/3600;
 return t
}
function dyStep(d){
 d.ticks++;d.elapsed=d.ticks*dyDt;
 dyReadPorts(d,dyDt);
 for(const u of d.units){
  const prior=u.tripCount;
  dyStepUnit(u,d.weather);
  if(u.tripCount!==prior&&u.config.holdTrip)d.hold=true
 }
 dyMixSteam(d);dyRejectShared(d);dyNetwork(d);dyCascade(d);
 for(const u of d.units)if(u.samples.at(-1)?.time===u.time)Object.assign(u.samples.at(-1),u.read);
 const m=dyTotal(d,dyDt);
 if(d.ticks%4===0){
  d.log.push({time:d.elapsed,...m});
  if(d.log.length>900)d.log.shift()
 }
 if(d.hold){d.paused=true;d.hold=false}
}
function dyAdvance(d,seconds){
 if(d.paused||seconds<=0||!Number.isFinite(seconds))return;
 d.carry+=seconds*d.speed;
 const steps=Math.min(512,Math.floor((d.carry+1e-9)/dyDt));
 for(let i=0;i<steps&&!d.paused;i++){d.carry-=dyDt;dyStep(d)}
 if(d.paused)d.carry=0
}
function dySurge(u){
 const move=Math.min(.04*u.cap,u.liquid*.5);
 u.liquid-=move;u.well+=move;
 dyNote(u,'Feed disturbance · 4% of control volume returned to hotwell')
}
function dyTuneCase(u){
 Object.assign(u.config.loops.feed,{...dyScheme().loops.feed,kp:24,ti:12,td:0,delay:6,travel:7});
 u.loops.feed={pos:u.loops.feed.pos};dySurge(u);dyNote(u,'Oscillation trial · slow transmitter and high proportional gain')
}
function dyRange(u,key,seconds=80){
 const v=u.samples.slice(-seconds).map(t=>t[key]);
 return Math.max(...v)-Math.min(...v)
}
