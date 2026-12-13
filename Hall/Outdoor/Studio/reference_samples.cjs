// Expose unrounded values from the production WebAssembly and yard model.
const {lab}=require('./yard_lab.cjs');
const result=lab(String.raw`
const points=[];
for(const [p,t] of [[1,25],[80,60],[140,540],[172.4,585],[241,593],[276,649],[137.5,538],[28.5,470],[4.6,303],[.12,65]]){
 const a=fluidPoint(j=>game.lineWater(p,t,1,j));
 points.push({...a,kind:'T'})
}
for(const p of [.05,.063,.08,.126,.21,.35,.99,6,11,57.6,109])for(const v of [0,1]){
 const a=fluidPoint(j=>game.lineWater(p,0,v?3:2,j));
 points.push({...a,kind:'Q',quality:v})
}
const pipe={bore:.102,outer:.1143,od:.1143,jacket:0,lag:lagging[0]};
const bare=shellTransfer(pipe,185.55,23.888889).w;
const insulated=shellTransfer({...pipe,od:.2143,jacket:50},185.55,23.888889).w;
const saturated=Math.sqrt(4*(5000/3600)*game.lineWater(8.01325,0,3,4)/(Math.PI*25));
const example=Math.sqrt(4*(30000/3600)*game.lineWater(51.01325,450,1,4)/(Math.PI*50));
const factors=[];
for(const re of [500,1000,1900,4000,5000,30000,200000,1000000,10000000]){
 for(const rough of [.00002,.00015,.001,.005])factors.push({re,rough,f:darcyFactor(re,rough)})
}
const cycles=[];
for(const steam of [0,1,2])for(const pct of [75,100,125]){
 const plant=demo();plant.cfg.steam=steam;
 plant.parts.find(p=>p.k==='cond').flowPct=pct;
 const r=run(plant);
 if(!live)throw Error('reference plant blocked '+r.faults[0].msg);
 const p=plant.parts.find(p=>p.k==='cw'),g=plant.parts.find(p=>p.k==='gen');
 const bank=r.banks.get(p.id);
 const lines=Array.from(r.runs.values()).filter(x=>x.flow).map(x=>({
  tag:x.tag,k:x.k,dp:x.flow.dp,dh:x.flow.dh||0,d:x.bore,l:x.len,n:x.count,
  q:x.flow.mass*x.flow.inlet.v,mu:x.flow.inlet.mu,rho:1/x.flow.inlet.v,eps:x.finish.rough*.001
 }));
 cycles.push({steam,pct,lines,head:bank.head,q:bank.flow,eta:bank.rows[0].eta,gen:g.eta,
  cond:s(15)*.01,bar:s(60),T:s(61),bleed:s(7),gross:s(3),mass:s(4),net:s(0),cw:s(40),feed:s(42),eff:s(1),qout:s(5),balance:s(86),wall:r.pipeHeat,
  sections:r.units[0].t,hx:r.shell})
}
const split=[],valves=[];
for(const share of [35,50,65,80]){
 const b=splitExample();b.parts[2].lpWeight=share;b.parts[3].lpWeight=100-share;
 b.parts[2].eta=86;b.parts[3].eta=91;
 const r=run(b);if(!live)throw Error('Split failed');
 split.push({share,total:s(25),cond:s(15)*.01,reject:s(5),balance:s(86),
  lp:[0,1].map(j=>({p:bm8(0,7,j,6),p2:bm8(0,7,j,5),h:bm8(0,7,j,7),h2:bm8(0,7,j,8),
    kg:bm8(0,7,j,0)*s(4),eta:b.parts[j+2].eta/100,work:bm8(0,7,j,1)*s(4)/1000}))})
}
for(const heat of [.55,.70,.85,.95]){
 const b=demo();b.cfg.governor=1;const r=run(b,heat);
 const g=r.runs.get(0).governor;
 valves.push({heat,nom:g.reference,h:g.state.h,kg:g.required,p:g.pressure,out:g.exit,balance:s(86)})
}
const free=(steelStrain(265)-steelStrain(15))*100;
return {points,cycles,factors,saturated,example,bare,insulated,split,valves,free};
`);
process.stdout.write(JSON.stringify(result));
