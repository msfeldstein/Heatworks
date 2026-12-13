// Run the same control bundle as the native game. No player files are read.
const {lab}=require('../../Studio/yard_lab.cjs');
const data=lab(String.raw`
const stations=[lakeshore,summit,canyon,cascades,twin9,estuary,willow,northChannel,highMoor,
 intertie,doubleNetwork,sawmill,helios,railMill,highLine,demo];
const points=[];
for(const make of stations)for(const climate of [0,1,2])for(const level of [.55,.70,.85,1]){
 const b=make();b.cfg.weather=climate;
 const r=run(b,level);
 if(!r.solved||!validBay(b)||!Number.isFinite(s(0))||Math.abs(s(86))>1e-6)
  throw Error(b.name+' '+climate+' '+level+' '+r.faults.map(q=>q.msg));
 const units=r.units.map((u,j)=>{
  const loss={};
  for(const a of r.runs.values())if(a.at?.[0]===j){
   const [,leg,i]=a.at;
   if(!a.flow&&b.parts.some(p=>p.k==='geo')&&[6,7].includes(leg))continue;
   if(!a.flow)throw Error(b.name+' '+leg+' '+i);
   loss[leg+'/'+i]=[a.flow.dp+(a.governor?.drop||0),a.flow.dh||0];
  }
  const pump=b.links.find(l=>l[3]==='f'+j&&find(l[2]).k!=='open'&&find(l[2]).k!=='closed');
  const bank=r.banks.get(pump?.[0])||[...r.banks.values()].filter(a=>a.liftEfficiency)[j];
  const lp=(u.parallel||[]).map(v=>[v.lpWeight||1,v.eta*.01]);
  return {sections:u.t,heaters:u.h,feed:u.feedAt??-1,split:lp,loss,
    pump:bank?.liftEfficiency||.82,share:(j?u.share:100-r.units.slice(1).reduce((a,e)=>a+e.share,0))*.01}
 });
 const rx=b.parts.find(p=>p.k==='atom'),geo=b.parts.some(p=>p.k==='geo');
 const gas=b.parts.some(p=>p.k==='gas'),gens=b.parts.filter(p=>p.k==='gen');
 if(gens.some(p=>p.eta!==gens[0].eta))throw Error('Need separate generator efficiencies');
 points.push({name:b.name,climate,level,units,ready:live,
  wet:!!rx&&rx.variant!==4,geo,gas,top:s(59),thermal:s(57),steam:s(58),
  p:s(60),temp:s(61),pc:s(15)*.01,eta:gens[0].eta*.01,rest:s(14)-s(42),
  measures:{flow:s(4),extractions:s(7),turbine:s(23)+s(24)+s(25),hp:s(23),ip:s(24),lp:s(25),reject:s(5),
  quality:s(6),gross:s(3),feed:s(42),net:s(0),eff:s(1)}})
}
return points
`);
process.stdout.write(JSON.stringify(data));
