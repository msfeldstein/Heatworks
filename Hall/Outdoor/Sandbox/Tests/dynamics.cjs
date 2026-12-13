const {lab}=require('../../Studio/yard_lab.cjs');
const results=lab(`
let assertions=0,maxMass=0,maxEnergy=0,maxWarm=0,maxLoad=0,steps=0;
const check=(value,msg)=>{if(!value)throw Error(msg);assertions++};
const near=(a,b,tol=1e-7)=>check(Math.abs(a-b)<=tol,a+' vs '+b);
function solvePlant(b){
 run(b);const f=fleetCreate(b);fleetRates(f);
 return f
}
const sample=(d,seconds)=>{
 for(let j=0;j<4*seconds;j++){
  dyStep(d);steps++;
  for(const u of d.units){
   maxMass=Math.max(maxMass,Math.abs(u.massError));
   maxEnergy=Math.max(maxEnergy,Math.abs(u.balance));
   if(!(u.liquid>=0&&u.vapor>=0&&u.well>=0&&u.returning>=0&&u.steamMJ>=0&&u.reserve>=0&&
    Number.isFinite(u.read.net)&&Number.isFinite(u.read.cond)&&Number.isFinite(u.read.level)))throw Error('Inventory '+u.name+' '+u.time)
  }
 }
};
const profiles=[];
for(const fn of [demo,lakeshore,summit,canyon,cascades,helios,estuary,twin9]){
 const s=solvePlant(fn()),hot=dyGroup(s),cold=dyGroup(s,true),u=cold.units[0];
 const ref=s.total.net;
 near(hot.total.net,ref);near(hot.total.margin,s.total.margin);
 sample(hot,600);near(hot.energy,ref/6);near(hot.margin,s.total.margin/6,.00001);
 maxWarm=Math.max(maxWarm,Math.abs(hot.total.net-ref));
 check(dyStart(u)&&!dySync(u),'interlocked start');
 sample(cold,1);check(cold.total.net<0&&!u.breaker,'house power');
 sample(cold,1199);check(u.breaker&&!u.tripped,'synchronize '+u.name);near(u.read.level,50,.01);
 near(cold.total.net,ref,.15);check(u.samples.length===900&&cold.log.length===900,'rolling history');
 profiles.push([u.name,u.events.find(e=>e.message.includes('Synchronized')).at]);
 s.rows[0].load=55;fleetRates(s);dyReferences(hot,s);sample(hot,3600);
 maxLoad=Math.max(maxLoad,Math.abs(hot.total.net-s.total.net));
 near(hot.total.net,s.total.net,.02);near(hot.units[0].read.level,50,.01)
}
{
 const s=solvePlant(lakeshore()),a=dyGroup(s),b=dyGroup(s);
 dyAdvance(a,50);near(a.elapsed,0);
 for(const d of [a,b]){d.speed=10;d.paused=false;dySurge(d.units[0])}
 for(let j=0;j<240;j++)dyAdvance(a,1/24);
 for(let j=0;j<900;j++)dyAdvance(b,1/90);
 near(a.elapsed,100);near(a.elapsed,b.elapsed);
 check(JSON.stringify(a.log)===JSON.stringify(b.log),'frame-independent trajectories');
 const u=a.units[0],ref=u.ref;
 a.weather=10;sample(a,300);
 check(u.read.cond>ref.pc&&u.read.net<ref.net,'thermal derate');
 a.weather=0;sample(a,3600);near(u.read.net,ref.net,.05)
}
let hunting,settled;
{
 const s=solvePlant(lakeshore()),d=dyGroup(s),u=d.units[0];
 dyTuneCase(u);sample(d,180);hunting=dyRange(u,'level');
 check(hunting>6,'oscillation amplitude');
 u.config.loops.feed=dyScheme().loops.feed;u.loops.feed={pos:u.loops.feed.pos};
 sample(d,210);settled=dyRange(u,'level');check(settled<.1,'stabilization');
 const p=u.config.loops.feed,l=u.loops.feed;
 p.manual=true;p.value=94;sample(d,2);near(l.req,94);p.manual=false;dyStep(d);near(l.req,94);
 l.stuck=true;const position=l.pos;dySurge(u);sample(d,3);near(l.pos,position)
}
{
 const s=solvePlant(lakeshore()),d=dyGroup(s,true),u=d.units[0];
 u.config.autoSync=false;dyStart(u);
 sample(d,430);check(!u.breaker,'manual breaker');let matched=false;
 for(let j=0;j<400&&!matched;j++){dyStep(d);matched=dySync(u)}
 check(matched&&u.breaker,'synchronize manually');
 sample(d,210);const p=u.banks.cool[0].units[0];
 p.trip=true;d.paused=false;dyAdvance(d,16);
 check(u.tripped&&!u.breaker&&d.paused&&u.reason==='Vacuum lost'&&d.total.net<0,'coolant failure and automatic pause');
 check(!dyReset(u),'blocked before rundown');
 sample(d,340);p.trip=false;p.on=true;check(dyReset(u)&&dyStart(u),'reset and restart');
 u.config.autoSync=true;sample(d,620);check(u.breaker,'grid return')
}
{
 const c=dyScheme(),u=dyGroup(solvePlant(lakeshore())).units[0];
 check(dyValid(c)&&dyValid(undefined),'compatible');
 c.rules=[{enabled:true,tag:'level',limit:51,reset:2,delay:2,op:'lt',action:'hold',value:0}];
 check(dyValid(c),'rule storage');
 u.config=c;
 for(let j=0;j<7;j++)check(dyRules(u,.25).hold==null,'delay');
 near(dyRules(u,.25).hold,0);u.read.level=52;near(dyRules(u,.25).hold,0);u.read.level=54;
 check(dyRules(u,.25).hold==null&&!u.alarms.logic0.on,'hysteresis');
 c.loops.feed.lo=140;check(!dyValid(c),'invalid clamps');
 c.loops.feed.lo=0;c.traces[1]='constructor';check(!dyValid(c),'unknown sensor');
 const bank=dyBankStart({units:[{duty:true,size:1},{duty:false,size:1}]});bank.units[0].trip=true;
 for(let i=0;i<11;i++)near(dyBankStep([bank],.25,c,false),0);
 near(dyBankStep([bank],.25,c,false),1.35);check(bank.units[1].on,'standby delay')
}
{
 const b=northbank();run(b);b.headers=utilityReady(b);b.stationGrid=acLayout(b);b.processNet=pxPlan(b,1);pxTakeoff(b.processNet,b.processNet.nodes.find(n=>n.part===2));run(b);const f=fleetCreate(b);fleetRates(f);const d=dyGroup(f);
 sample(d,600);near(d.total.net,f.total.net);near(d.total.margin,f.total.margin);
 near(d.total.sale,20);near(d.heatSold,20/6);
 check(d.total.online===4,'all units online')
}
{
 const b=northbank();run(b);b.headers=utilityReady(b);b.stationGrid=acLayout(b);b.processNet=pxPlan(b,1);b.processNet=pxPlan(b,3);
 const g=b.processNet;pxJoin(g,unitEntries(b),'steam');pxJoin(g,unitEntries(b),'water');
 const f=solvePlant(b),d=dyGroup(f);dyTrip(d.units.find(u=>u.id===1),'test');
 dyStep(d);check(d.total.online===2&&d.units.find(u=>u.id===3).tripped,'shared process trip')
}
{
 const b=northbank();run(b);b.headers=utilityReady(b);b.stationGrid=acLayout(b);run(b);const f=fleetCreate(b);fleetRates(f);const d=dyGroup(f);
 const original=JSON.stringify(b),grid=JSON.stringify(f.stationGrid);
 const s=d.services;
 near(d.total.net,f.total.net,.00001);near(d.total.net,s.ac.exported,.00001);
 for(const share of [.0003,.001,.005,.01,.02,.05,.1,.35,.5,.8,1]){
  const rows=f.rows.map(r=>({...r,point:{...r.point,loop:{...r.point.loop,flow:r.point.loop.flow*share}}}));
  const n=headerReading(f.headers,rows);check(n.ok,'pump startup '+share+' '+n.error);
  near(n.demand,f.network.demand*share);
  const q=n.ports.filter(p=>p.kind==='tower').reduce((sum,t)=>sum+t.reading.external,0);
  near(q/997,n.demand,1e-6);
  near(n.pump,n.routes.reduce((m,e)=>m+Math.max(0,e.reading.pump)*Math.abs(e.reading.m)/997/e.eta/1000,0))
 }
 dyOperate(d,'breaker',8);
 check(d.total.online===3&&d.total.unserved>5&&d.units[2].blackout,'local trip');
 near(d.total.net,s.ac.exported,.00001);near(d.units[2].read.bus,0);
 check(d.units[2].tripped&&!dyStart(d.units[2]),'dead island');
 dyOperate(d,'breaker',8);sample(d,1);
 check(!d.units[2].blackout&&d.units[2].tripped,'recovered auxiliary bus');
 const c=dyGroup(f,true);
 for(const u of c.units)dyStart(u);
 sample(c,1);check(c.total.transfer>0&&c.total.net<0,'cooling pump startup from grid');
 sample(c,400);check(c.total.online===4,'cold multistation');
 const h=dyGroup(f),u=h.units[0],supply=h.services;
 dyOperate(h,'line',11);sample(h,1);check(u.read.cwFlow===0&&u.read.cond>15&&u.breaker,'loss of flow before trip');
 dyOperate(h,'line',11);sample(h,1);check(u.read.cwFlow>40&&u.breaker,'recover flow');sample(h,20);
 check(h.total.online===4&&supply.cw.pump>0&&supply.cw.massError<1e-4,'recover capacity');
 dyOperate(h,'breaker',13);check(h.total.transfer===0&&h.total.online===4,'motor interruption');
 sample(h,10);check(h.units.every(p=>p.tripped&&p.reason==='Vacuum lost'),'condenser trip cascade');
 check(JSON.stringify(f.stationGrid)===grid&&JSON.stringify(b)===original,'no design or reference changes')
}
{
 const b=northbank();run(b);b.headers=utilityReady(b);b.stationGrid=acLayout(b);run(b);const f=fleetCreate(b);fleetRates(f);const d=dyGroup(f);
 const u=d.units[0],t=u.config.ports[0];
 Object.assign(t,{tag:'VT-303',source:3,signal:'bus',lo:0,hi:120});dyResetPort(d,u,0);
 near(u.read.tx1,d.units[2].read.bus);
 t.bias=-.5;t.scale=.99;t.lag=4;dyResetPort(d,u,0);const ref=u.read.tx1;
 near(ref,(d.units[2].read.bus-.5)*.99);
 u.ports[0].frozen=true;
 dyOperate(d,'breaker',8);sample(d,1);near(u.read.tx1,ref);
 u.ports[0].frozen=false;sample(d,4);near(u.read.tx1,ref*Math.exp(-1),1e-6);
 t.lo=5;dyResetPort(d,u,0);near(u.read.tx1,5);
 const loop=u.config.loops.feed;loop.signal='tx1';
 t.source=999;dyResetPort(d,u,0);check(u.instrumentHold&&u.ports[0].bad,'missing peer unavailable');
 const pos=u.loops.feed.pos;sample(d,2);near(u.loops.feed.pos,pos);
 const legacy=dyScheme();delete legacy.ports;check(dyValid(legacy),'legacy channel settings');
 const invalid=dyScheme();invalid.ports[0].signal='tx1';check(!dyValid(invalid),'no circular references');
 invalid.ports[0].signal='level';invalid.ports[0].tag='<img>';check(!dyValid(invalid),'invalid tag')
}
{
 const d=dyGroup(solvePlant(lakeshore())),u=d.units[0];
 const rule={enabled:true,tag:'level',op:'gt',limit:45,reset:2,delay:2,action:'hold',value:100,join:'and',other:'cond',compare:'lt',threshold:10,latch:true};
 u.config.rules=[rule];check(dyValid(u.config),'combined rule');sample(d,1);check(!u.logic[0].active,'time delay');
 sample(d,1);check(u.logic[0].active&&u.logic[0].holding,'AND activates');
 rule.threshold=1;sample(d,1);check(!u.logic[0].holding&&u.logic[0].active,'latched');
 rule.latch=false;sample(d,1);check(!u.logic[0].active,'unlatch');
 rule.join='or';sample(d,2);check(u.logic[0].active,'OR activates');
 rule.compare='bad';check(!dyValid(u.config),'predicate bounds')
}
{
 const b=northbank();run(b);b.processNet=pxPlan(b,1);b.processNet=pxPlan(b,3);
const g=b.processNet;const one=g.nodes.find(t=>t.unit===1&&t.kind==='cond'),two=g.nodes.find(t=>t.unit===3&&t.kind==='cond');pxCondenserTie(g,one,two);
 const f=solvePlant(b),d=dyGroup(f),x=d.units[0],y=d.units[2];
 check(d.sinks.length===1&&y.passiveSink,'common condenser');
 near(x.read.cond,y.read.cond);near(y.read.cw,0);
 sample(d,100);near(f.total.net,d.total.net);near(f.cycle.reject,x.read.reject);
 const before=x.read.cond;
 y.config.loops.admit.manual=true;y.config.loops.admit.value=72;
 sample(d,4);check(x.read.cond<before-.01,'remote load changed vacuum');
 near(x.read.cond,y.read.cond);near(y.read.cwFlow,0);
 x.banks.cool[0].units[0].trip=true;sample(d,12);
 check(x.tripped&&y.tripped&&d.total.online===2,'shared vacuum failure')
}
for(const returns of [true,false]){
 const b=northbank();run(b);b.processNet=pxPlan(b,1);b.processNet=pxPlan(b,3);
const g=b.processNet;pxJoin(g,unitEntries(b),'steam');if(returns)pxJoin(g,unitEntries(b),'water');
 const f=solvePlant(b),d=dyGroup(f),x=d.units[0],y=d.units[2];
 check(d.steamLinks[0].liquid===returns,'return topology');
 sample(d,60);near(d.total.net,f.total.net,.00001);
 y.config.loops.admit.manual=true;y.config.loops.admit.value=72;
 for(let j=0;j<36;j++){
  sample(d,1);
  near(x.read.cross+y.read.cross,0);
  near(x.read.crossHeat+y.read.crossHeat,0);
  near(x.read.liquidTie,returns?-x.read.cross:0);near(y.read.liquidTie,returns?-y.read.cross:0);
  near(x.exchanged+y.exchanged,0);
  near(x.totalMass+y.totalMass,[x,y].reduce((v,u)=>v+u.liquid+u.vapor+u.returning+u.well,0),1e-6)
 }
 check(x.read.cross>1&&y.read.cross< -1,'valve redistributes steam');
 check(returns?x.exchanged===0:x.exchanged>1,'station mass accounting')
}
check(maxMass<1e-6&&maxEnergy<1e-6,'inventory balance '+maxMass+' '+maxEnergy);
return {profiles,assertions,steps,maxMass,maxEnergy,maxWarm,maxLoad,hunting,settled}
`);
console.log(JSON.stringify(results));
