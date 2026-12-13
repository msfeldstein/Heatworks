const {lab}=require('../../Studio/yard_lab.cjs');
const result=lab(`
let count=0;
const check=(ok,msg)=>{if(!ok)throw Error(msg);count++};
const close=(a,b,tol=1e-5)=>check(Math.abs(a-b)<tol,a+' vs '+b);
const b=northbank();run(b);const a=stationReport(b);
b.headers=utilityReady(b);
const h=b.headers,original=JSON.stringify(b),r=stationReport(b),g=r.network;
check(g.ok&&validBay(b)&&r.totals.ready===4,'full fleet');
close(g.demand,r.rows.reduce((x,u)=>x+u.value.loop.flow,0));
close(g.duty,r.rows.reduce((x,u)=>x+u.value.loop.duty,0));
close((g.warm-g.cold)*g.demand*4.18*.997,g.duty+g.pump);
close(g.massError,0,.0001);close(g.heatError,0,.002);
close(r.totals.aux+r.totals.net,r.totals.gross);
close(a.totals.net-r.totals.net,g.pump);
close(r.totals.capital-a.totals.capital,g.cost/1e6);
close(r.totals.cost-a.totals.cost,g.cost/1e6*(.015+annualRecovery));
const heat=g.routes.reduce((s,e)=>{
 const q=Math.abs(e.reading.m)/997;
 close(e.reading.u,q/(e.n*Math.PI*(e.mm/2000)**2));
 close(e.reading.pump,e.head*(1-.24*(e.reading.m/e.ref)**2));
 return s+q*e.reading.pump/(1000*e.eta)
},0);
close(heat,g.pump);
const switcher=yardProgram(b,'focus',2);
check(validBay(switcher)&&!unitOnly(switcher).headers,'transfer metadata');
close(stationReport(switcher).totals.net,r.totals.net);
check(!validHeader({...h,nodes:[...h.nodes,h.nodes[0]]}),'repeated identity');
check(!validHeader({...h,lines:[{...h.lines[0],open:NaN}]}),'nan valve');
check(!validHeader({...h,lines:[{...h.lines[0],b:99}]}),'missing end');
const drop=yardProgram(switcher,'drop',1);
check(validBay(drop)&&!stationReport(drop).network.ok,'unresolved ties after removal');
const sim=fleetCreate(b);
for(const w of [-1,1,2])for(const pct of [0,55,80,100]){
 sim.weather=w;sim.rows.forEach(t=>t.load=pct);
 const t=fleetRates(sim);
 close(t.net+t.aux,t.gross);
 if(!pct)close(t.aux,0);
 if(w<2&&pct)check(sim.network.ok&&t.online===4,'cold or mild power');
 if(w===-1&&pct===100)close(t.net,r.totals.net)
}
sim.weather=-1;
const options=fleetScope(()=>sim.rows.map(r=>fleetChoices(r,-1)));
for(const demand of [0,100,216,975,1200,1400]){
 sim.demand=demand;
 const p=utilityMatch(sim,options),actual=fleetApply(sim,p);
 close(p.net,actual.net);
 check(p.feasible===(demand<1300),'meet target '+demand+' delivered '+actual.net);
 check(actual.net>=demand-.0001||demand>1300,'feasibility')
}
check(JSON.stringify(b)===original,'trial isolation');
h.lines[1].open=0;
const blocked=stationReport(b);
check(blocked.totals.ready===3&&blocked.network.blocked.has(1),'island');
const held=fleetCreate(b),v=fleetRates(held);
close(v.net,blocked.totals.net);
check(v.blocked===1&&held.rows[0].point.issue,'failure propagated');
h.lines[1].open=1;close(fleetRates(held).net,r.totals.net);
h.lines[0].open=0;check(stationReport(b).totals.ready===0,'largest source out');
const solo=lakeshore();run(solo);
solo.headers=utilityReady(solo);
const z=stationReport(solo).network;
check(z.ok&&z.pump>0,'Lakeshore rated transfer');
solo.headers.lines[0].head=0;
check(stationReport(solo).totals.ready===0,'cannot lift without pump');
return {count,MW:g.pump,net:r.totals.net,energyKW:g.heatError,massKgS:g.massError};
`);
console.log(JSON.stringify(result))
