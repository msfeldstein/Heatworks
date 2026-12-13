// Exercise installed solver, geometry and prices independently of the game UI.
const {lab}=require('../../Studio/yard_lab.cjs');
const report=lab(`
let assertions=0;
const check=(a,m)=>{if(!a)throw new Error(m);assertions++};
const near=(x,y,t=1e-6)=>Math.abs(x-y)<t;
const scenarios=[demo(),profile9('atom'),profile9('gas'),twin9(),lakeshore(),estuary(),northChannel(),willow(),highMoor(),summit(),cascades(),canyon()].map(u=>layGrid(u,true).b);
scenarios.push(intertie(),doubleNetwork());
const matrix=[];
for(const b of scenarios)for(const load of [1,.85,.7]){
 const result=run(b,load),g=result.grid;
 check(validBay(b)&&live,b.name+' '+load+' '+result.faults.map(f=>f.msg));
 check(near(s(0)+s(14),s(3))&&near(g.net,s(0))&&near(g.loss,s(47)),'station balance');
 let loss=0,exported=0;
 for(const r of g.devices.values()){
  if(r.p.k==='gsu'){
   const c=r.e,n=c.count-c.off,scale=n*c.mva;
   const kva=1000*Math.hypot(r.mw,r.mvar);
   const input=scale*(c.iron+c.fans*r.stages/2)*.000001;
   const loadLoss=c.copper*(kva*.001)**2/scale*.000001;
   check(near(input+loadLoss,r.loss),'transformer physics');
   loss+=input+loadLoss
  }
  if(r.p.k==='bay'){
   exported+=r.mw;
   if(r.connection)loss+=(r.sending**2+r.mvar**2)*r.connection.conductorLength*.001*r.connection.ohm/(busKV[r.e.voltage]**2*r.e.paths)
  }
 }
 for(const w of g.edges)if(w.volts)loss+=(w.mva/w.volts)**2*w.ohm*w.length*.001/w.parallel;
 check(near(loss,s(47))&&near(exported,s(0)),'bus balance at '+load+' for '+b.name);
 matrix.push([b.name,load,exported,loss])
}
const straight=rightOfWayEdit(intertie(),13,[]);
check(straight.issues.length>0,'straight wire crosses tower');
const good=rightOfWayEdit(intertie(),13,[[189,-28]]);
check(!good.issues.length&&good.route.cost>straight.route.cost,'detour');
check(!rightOfWayEdit(intertie(),13,[[350,610]]),'out of bounds');
const proto=copySelection(good.b,good.b.parts.map(p=>p.id),true),pivot=proto.parts[0];
const a=layoutPlan(proto,{x:pivot.x-550,y:0,z:pivot.z-20},0);
check(a.parts.find(p=>p.k==='bay').rightOfWay[0][0]===-361,'copy of turning point');
check(run(a).grid.explicit,'stamp');
let hours=0;
for(const b of [good.b,intertie()]){
 run(b);
 for(const [,weights] of dayProfiles){
  const sample=storageBoundary(b,weights,0);
  for(const [,prices] of dispatchShapes)for(const reserve of [0,35,80]){
   const day=storageDispatch(b,sample,{prices,reserve,start:80,wear:6});
   check(!day.error,'dispatch close');
   check(near(day.initial,day.hours.at(-1).stored)&&near(day.charge*.85,day.discharge),'no energy debt');
   check(near(day.sales-day.base-day.discharge*6,day.margin),'delivered sales minus wear');
   check(near(day.hours.reduce((n,h)=>n+h.delta,0),day.margin),'sum of settlement');
   for(const h of day.hours){
    const pre=h.buses[13];
    check(h.stored>=reserve*2&&h.exported>=0&&pre.power<=pre.limit+1e-7,'bus capacity');
    check(h.charge*h.discharge===0&&Math.max(h.charge,h.discharge)<=50.00001,'inverter limits');
    hours++
   }
  }
 }
}
const ref=intertie();run(ref);
const m=transformerLoss({...powerSpec(find(12)),mva:100,off:2},80);
check(m.stages===1&&near(m.fanMW,.004)&&near(m.winding,.1792)&&near(m.noLoad,.075),'stage transition');
check(gridEstimate({k:'bess',electrical:{mw:150,hours:4}})===261600000,'AEO2025');
return {assertions,stationPoints:matrix.length,hours,crossroads:matrix.at(-3),junction:matrix.at(-6)};
`);
console.log(report);
