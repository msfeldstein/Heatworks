// Lumped inventory and energy model. Extensive quantities are kg and MJ,
// powers MW, clock seconds. Each solved cycle supplies a local steady target.
function dyPoint(row,cycle){
 const a=row.point,b=a?.dynamic;
 if(!a?.ready||!b||!(b.steam>0&&b.mass>0&&b.p>0&&a.gross>0))return null;
 const nodes=cycle?.nodes.filter(n=>n.unit===row.id&&!n.issue&&!n.parked)||[];
 const boiler=nodes.find(n=>n.kind==='boiler'),sink=nodes.find(n=>n.kind==='cond');
 return {...b,kg:boiler?.flow||b.mass,net:a.net,gross:a.gross,aux:a.aux,fuel:a.fuel,service:a.service,
  pump:a.pumping??b.pump,heat:a.heat,heatMW:a.heatMW??b.heat,heatSales:a.heatSales||0,
  reject:a.duty??b.reject,pc:sink?.press?sink.press*100:b.pc,makeup:a.makeup,
  flow:a.idleCooling?0:b.flow,fan:a.idleCooling?0:b.fan}
}
function dyCreateUnit(row,ref,cold=false){
 const config=clone(row.unit.operations||dyScheme());
 config.ports??=dyScheme().ports;
 const banks={feed:(ref.banks.feed||[]).map(dyBankStart),cool:(ref.banks.cool||[]).map(dyBankStart)};
 const cap=config.storage*ref.kg,steamCap=ref.kg*12,back=ref.kg*7;
 const on=cold?0:1;
 const meter=on*100;
 const rpm=row.unit.parts.find(p=>p.k==='gen')?.rpm||(row.source==='atom'?1800:3600);
 const u={id:row.id,name:row.unit.name,source:row.source,once:ref.p>=220.64||row.source==='geo',rpm,
  design:{...ref},ref:{...ref},config,banks,ports:[],logic:[],alarms:{},events:[],time:0,
  status:cold?'Cold':'Online',isolated:false,breaker:!!on,enabled:!!on,tripped:false,reason:'',
  cap,steamCap,liquid:cap*.5,well:cap*.75+(1-on)*(steamCap+back),vapor:steamCap*on,returning:back*on,
  totalMass:cap*1.25+steamCap+back,steamMJ:12*ref.steam*on,wall:ref.steam*on,
  reserve:ref.steam*50*on,speed:on,phase:0,condenser:cold?101.325:ref.pc,
  cooling:on,fire:on,steamValve:on,feed:on,dump:0,ambient:0,swelling:0,
  loops:{feed:{pos:meter},admit:{pos:meter},cool:{pos:meter}},failure:{},
  read:{level:50,well:100*(cap*.75+(1-on)*(steamCap+back))/(cap*1.5),pressure:ref.p*on,cond:cold?101.325:ref.pc,
   rpm:rpm*on,net:ref.net*on,feed:ref.kg*on,out:ref.kg*on,steam:ref.kg*on,power:ref.gross*on,heat:ref.heat*on,aux:ref.aux*on,
   cw:meter,drive:meter,valve:meter,dump:0,metal:cold?20:ref.T,ambient:ref.inlet,sensor:50,water:ref.makeup*on,sale:ref.heatMW*on,speed:meter,ratio:meter,output:meter},
  energy:0,fuel:0,cost:0,heatSold:0,balance:0,massError:0,tripCount:0,samples:[],recording:0}
 dyNote(u,cold?'Cold plant · external supply available':'Initialized from solved station');
 dyHistory(u);return u
}
function dyHistory(u){
 u.samples.push({...u.read,time:u.time});
 if(u.samples.length>900)u.samples.splice(0,u.samples.length-900)
}
function dyOpenBreaker(u){
 u.breaker=false;
 Object.assign(u.read,{net:-u.read.aux,power:0,output:0,sale:0})
}
function dyTrip(u,msg){
 if(u.tripped)return;
 u.tripped=true;u.tripCount++;u.enabled=false;dyOpenBreaker(u);u.reason=msg;u.status='Tripped';
 dyAlarm(u,'trip',true,msg,'trip')
}
function dyStart(u){
 if(u.isolated||u.blackout||u.instrumentHold||u.tripped||u.enabled||u.locks?.hold!=null)return false;
 u.enabled=true;u.status='Warmup';dyNote(u,'Heat and auxiliaries requested');return true
}
function dyReset(u){
 if(!u.tripped||u.speed>.12||u.isolated||u.blackout||u.locks?.trip!=null)return false;
 u.tripped=false;u.reason='';u.status='Cold';dyAlarm(u,'trip',false,'');
 dyNote(u,'Trip reset');return true
}
function dyPermissive(u){
 if(u.blackout)return 'Restore auxiliary supply';
 if(u.instrumentHold)return 'Restore instrument source';
 if(!u.enabled||u.tripped||u.isolated)return 'Start the unit';
 if(u.locks?.hold!=null)return 'Logic inhibit';
 if(u.read.level<20||u.read.level>80)return 'Feed inventory';
 if(u.read.cond>Math.max(22,u.ref.pc*1.5))return 'Build vacuum';
 if(u.read.ratio<80)return 'Build steam pressure';
 if(Math.abs(u.speed-1)>.005)return 'Match shaft speed';
 if(Math.abs(u.phase)>12)return 'Match phase';
 return ''
}
function dySync(u){
 if(u.breaker||dyPermissive(u))return false;
 u.breaker=true;u.speed=1;u.phase=0;u.status='Online';
 u.loops.admit.i=0;u.loops.admit.forced=false;u.loops.admit.d=0;
 dyNote(u,'Synchronized · generator breaker closed');return true
}
function dyStepUnit(u,weather,dt=dyDt){
 const a=u.ref,d=u.design,c=u.config,r=u.read,loops=u.loops;
 u.time+=dt;
 const locks=u.locks=dyRules(u,dt);
 if(locks.trip!=null)dyTrip(u,'Programmed trip');
 const enabled=u.enabled&&!u.tripped&&!u.isolated;
 const ramp=enabled?Math.min(u.breaker?1:.42,locks.fire!=null?locks.fire/100:1):0;
 
 const feedMax=dyBankStep(u.banks.feed,dt,c,locks.start!=null);
 const coolMax=dyBankStep(u.banks.cool,dt,c,locks.standby!=null);
 const controller=(k,sp,bias,force)=>{
  const ctl=c.loops[k],s=loops[k];
  const actual=r[ctl.signal];
  const pv=dySensor(ctl,s,actual+(u.failure[k]||0),dt);
  const hold=!ctl.manual&&u.ports[dyPorts.indexOf(ctl.signal)]?.bad;
  return .01*dyPID(ctl,s,pv,sp,bias,dt,force??locks[k]??(hold?s.pos:null))
 };
 const cooling=controller('cool',c.loops.cool.sp||a.pc,100,!enabled&&u.wall<d.steam*.02?0:!u.breaker?100:null);
 u.motor=dyLag(u.motor??u.cooling,u.blackout||u.passiveSink?0:Math.min(coolMax,cooling),1.8,dt);
 u.cooling=u.motor*(u.cwAvailable??1);
 u.ambient=dyLag(u.ambient,weather,32,dt);
 const refFlow=a.kg/d.kg;
 const ratio=u.vapor/u.steamCap;
 const steamReady=ratio>.48&&u.condenser<Math.max(22,a.pc*1.5)&&u.reserve>d.steam*48;
 const spin=enabled&&steamReady&&!u.breaker;
 const mech=Math.max(.01,a.gross-a.top);
 const drag=.013*d.gross;
 const roll=spin?clamp((1-u.speed)*1.55+.0135*u.speed,.001,.14)*d.gross/mech:0;
 const valve=controller('admit',c.loops.admit.sp,refFlow*100,!u.breaker?roll*refFlow*100:null);
 u.steamValve=dyLag(u.steamValve,valve,.48,dt);
 const rundown=Math.max(0,r.steam/d.kg*100+3*(50-r.level));
 const feed=controller('feed',c.loops.feed.sp,100*r.out/d.kg,enabled?null:Math.min(125,rundown));
 u.feed=dyLag(u.feed,u.blackout?0:Math.min(feedMax,feed),1.1,dt);
 // Thermal inertia of the heat source, then sensible warmup before steaming.
 const oldWall=u.wall;
 u.fire=dyRate(u.fire,ramp*a.steam/d.steam,.025,dt);
 const supplied=d.steam*u.fire;
 u.wall=dyLag(u.wall,supplied,c.heatLag,dt);
 const release=supplied-(u.wall-oldWall)*c.heatLag/dt;
 const reserveMax=50*d.steam;
 const absorbed=Math.min(Math.max(0,reserveMax-u.reserve),Math.max(0,release*dt));
 const chill=enabled||release>d.steam*.002?0:Math.min(u.reserve,dt*reserveMax/600);
 u.reserve+=absorbed-chill;
 const energy=Math.max(0,release*dt-absorbed);
 const previousMJ=u.steamMJ,oldMass=u.vapor;
 const evap=Math.min(u.liquid,energy*a.kg/a.steam);
 const boil=evap*a.steam/a.kg;
 const admitted=Math.min(oldMass,dt*d.kg*u.steamValve*Math.sqrt(Math.max(0,ratio)));
 const dumpControl=locks.bypass!=null?locks.bypass*.01:0;
 const vent=Math.max(0,(ratio-(u.breaker?1.09:1))*.85);
 const bypass=Math.min(oldMass-admitted,dt*(Math.max(vent*u.steamCap,dumpControl*d.kg)+
  (!u.breaker?Math.max(0,evap/dt-admitted/dt)*clamp((ratio-.90)*10,0,1):0)+(!enabled?u.vapor/40:0)));
 const totalOut=admitted+bypass;
 const perKg=oldMass>1e-12?previousMJ/oldMass:0;
 u.vapor=oldMass+evap-totalOut;u.steamMJ=Math.max(0,previousMJ+boil-totalOut*perKg);
 const delivery=Math.min(u.well,dt*d.kg*u.feed);
 const condensate=Math.min(u.returning,dt*u.returning/7);
 u.liquid+=delivery-evap;u.well+=condensate-delivery;u.returning+=totalOut-condensate;
 u.massError=u.liquid+u.vapor+u.well+u.returning-u.totalMass-(u.exchanged||0);
 u.balance=supplied*dt-((u.wall-oldWall)*c.heatLag+absorbed+(u.steamMJ-previousMJ)+totalOut*perKg+(energy-boil));
 const realRate=admitted*perKg/(a.steam*dt);
 const heatSale=u.breaker?realRate*a.heatMW:0;
 const degradation=clamp(1-.005*(u.condenser-a.pc),.42,1.04);
 const steamPower=realRate*mech*degradation;
 u.admissionRate=realRate;u.excessReject=bypass*perKg/dt+realRate*mech*(1-degradation);
 const rejectRate=Math.max(0,realRate+u.excessReject/Math.max(1,a.reject));
 u.rejectMW=r.reject=rejectRate*a.reject;
 if(!u.sharedSink)dyVacuum(u,rejectRate,dt);
 if(!u.breaker){
  const rotorEnergy=c.inertia*d.gross*u.speed*u.speed;
  const rollingWatts=steamPower-drag*u.speed*(enabled?1:3);
  u.speed=Math.sqrt(Math.max(0,(rotorEnergy+dt*rollingWatts)/(c.inertia*d.gross)));
  u.phase=(u.phase+360*60*(u.speed-1)*dt)%360;
  if(u.phase>180)u.phase-=360;if(u.phase< -180)u.phase+=360;
  if(spin&&Math.abs(u.speed-1)<.012)u.phase=dyRate(u.phase,0,42,dt)
 }else{u.speed=1;u.phase=0}
 const gas=a.top*clamp(u.wall/a.steam,0,1);
 const gross=u.breaker?gas+steamPower:0;
 const fixed=Math.max(0,a.aux-a.pump-a.flow-a.fan);
 const service=enabled?Math.max(.18,Math.min(1,u.wall/a.steam)):.025;
 const aux=fixed*service+a.pump*(u.feed/Math.max(.01,refFlow))**3+(a.flow+a.fan)*u.cooling**3;
 const net=gross-aux;
 u.swelling=dyLag(u.swelling,u.once?0:clamp(6*(totalOut-evap)/(dt*d.kg),-6,6),5,dt);
 Object.assign(r,{level:100*u.liquid/u.cap+u.swelling,well:100*u.well/(u.cap*1.5),pressure:d.p*u.vapor/u.steamCap,
  cond:u.condenser,rpm:u.rpm*u.speed,net,feed:delivery/dt,out:totalOut/dt,steam:evap/dt,power:gross,
  heat:a.heat*supplied/a.steam,aux,cw:u.cooling*100,drive:u.feed*100,valve:u.steamValve*100,dump:bypass/dt,
  metal:20+(d.T-20)*u.reserve/reserveMax,ambient:a.inlet+u.ambient,sensor:loops.feed.pv,
  cwFlow:(u.loop?.flow||0)*u.cooling,water:a.makeup*rejectRate,sale:heatSale,speed:100*u.speed,output:100*gross/d.gross,ratio:100*u.vapor/u.steamCap});
 u.energy+=net*dt/3600;u.heatSold+=heatSale*dt/3600;u.fuel+=a.fuel*supplied/a.steam*dt/3600;
 u.cost+=(a.fuel*supplied/a.steam+a.service*gross/a.gross)*dt/3600;
 dyAlarm(u,'level',r.level<30||r.level>70,'Feed inventory outside 30–70%');
 dyAlarm(u,'pressure',r.ratio>110,'High header pressure');
 if(!u.sharedSink)dyAlarm(u,'vacuum',enabled&&u.breaker&&r.cond>Math.max(18,1.45*a.pc),'Condenser pressure rising');
 dyAlarm(u,'feed',feedMax<.98&&enabled,'Insufficient feed pump capacity');
 dyAlarm(u,'cool',!u.passiveSink&&coolMax<.98&&enabled,'Cooling pump unavailable');
 if(enabled){
  u.status=u.breaker?'Online':spin?'Rolling':r.ratio<48?'Warmup':'Building vacuum';
  if(!u.breaker&&Math.abs(u.speed-1)<.005)u.status='Synchronizing';
  if(r.level<12||r.level>88)dyTrip(u,'Feed inventory limit');
  else if(u.speed>1.12)dyTrip(u,'Shaft overspeed');
  else if(r.ratio>125)dyTrip(u,'Steam pressure limit');
  else if(u.breaker&&r.cond>Math.max(32,1.85*a.pc))dyTrip(u,'Vacuum lost');
  else if(u.well<.04*u.cap)dyTrip(u,'Hotwell depleted');
  else if(!u.breaker&&c.autoSync)dySync(u)
 }else if(!u.tripped)u.status=u.speed>.04||u.reserve>reserveMax*.04?'Cooldown':'Cold';
 if(Math.floor(u.time)!==u.recording){u.recording=Math.floor(u.time);dyHistory(u)}
}
