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
check(maxMass<1e-6&&maxEnergy<1e-6,'inventory balance '+maxMass+' '+maxEnergy);
return {profiles,assertions,steps,maxMass,maxEnergy,maxWarm,maxLoad,hunting,settled}
`);
console.log(JSON.stringify(results));
