const {lab}=require('../../Studio/yard_lab.cjs');
console.log(JSON.stringify(lab(`
let count=0;
const check=(ok,msg)=>{if(!ok)throw Error(msg);count++};
const close=(x,y,tol=1e-5)=>check(Math.abs(x-y)<tol,x+' vs '+y);
const b=northbank();run(b);
b.headers=utilityReady(b);
const local=stationReport(b),g=b.stationGrid=acLayout(b),prior=JSON.stringify(b);
const full=stationReport(b),a=full.ac,base=full.totals;
check(validBay(b)&&a.ok&&base.ready===4,'all units');
close(local.totals.net-base.net,a.loss);
close(base.net,a.exported);
close(a.motors,full.network.pump);
close(base.capital-local.totals.capital,a.cost/1e6);
close(base.cost-local.totals.cost,a.cost*(annualRecovery+.012)/1e6);
close(base.net+base.aux,base.gross);
for(const e of a.edges){
 const m=e.meter;
 close(m.p-m.toP,m.loss);
 close(m.loss,3*m.amps*m.amps*e.km*e.r*e.copies*1e-6);
 check(m.load<1,'thermal');
}
const sim=fleetCreate(b),allRunning=fleetRates(sim);
close(allRunning.net,base.net);
for(const e of sim.stationGrid.edges){
 e.closed=false;
 const t=fleetRates(sim);
 check(!sim.ac.ok&&t.online===(e.id<11?3:0),'trip '+e.id);
 close(t.net+t.aux,t.gross);
 if(!t.online)check(t.net===0&&t.aux===0&&t.cost===0&&Number.isNaN(t.rate),'clean shutdown meters');
 close(sim.ac.exported,t.net);
 check(sim.network.pump<full.network.pump,'shed transfer load');
 e.closed=true;close(fleetRates(sim).net,base.net)
}
check(JSON.stringify(b)===prior,'nonpersistent');
const swap=yardProgram(b,'focus',4);
check(validBay(swap)&&!unitOnly(swap).stationGrid,'focus');
close(stationReport(swap).totals.net,base.net);
const missing=yardProgram(b,'drop',1);
check(!stationReport(missing).ac.ok,'orphan terminal');
const bad=clone(g);
bad.nodes[0].kv=NaN;check(!validAC(bad),'invalid voltage');
bad.nodes[0].kv=230;bad.edges[0].a=99;check(!validAC(bad),'invalid wire');
bad.edges[0].a=bad.edges[0].b;check(!validAC(bad),'self loop');
const opts=fleetScope(()=>sim.rows.map(r=>fleetChoices(r,-1)));
sim.demand=1000;
const match=utilityMatch(sim,opts);
check(match.feasible&&match.net>=1000&&match.net<=1005,'target');
close(fleetApply(sim,match).net,match.net);
sim.demand=1150;sim.stationGrid.nodes[1].rate=950;
const constrained=utilityMatch(sim,opts);
check(!constrained.feasible&&constrained.net>949&&constrained.net<=950,'restore under MVA constraint');
const dispatch=fleetApply(sim,constrained);
close(dispatch.net,constrained.net);check(sim.ac.ok&&dispatch.online===4,'constrained schedule energizes');
const sgl=lakeshore();run(sgl);const h=sgl.stationGrid=acLayout(sgl),hub=h.nodes[0],grid=h.nodes[1];
const bare=stationReport(sgl);
const initialLoss=bare.ac.loss;
const dup=acEdge(h,h.nodes[2],hub);
const parallel=stationReport(sgl);
check(parallel.ac.ok&&parallel.ac.loss<initialLoss,'parallel feeder loss');
close(parallel.ac.edges[0].meter.p,parallel.ac.edges.at(-1).meter.p);
const load=acNode(h,'load',120,192);load.kv=13.8;
const feed=acEdge(h,hub,load);
feed.xf=false;check(!stationReport(sgl).ac.ok,'different kV blocked');
feed.xf=true;const supplied=stationReport(sgl);
check(supplied.ac.ok,'transformer');
close(bare.totals.net+bare.ac.loss,supplied.totals.net+supplied.ac.loss+load.mw);
const standby=fleetCreate(sgl);standby.rows[0].load=0;
const t=fleetRates(standby);check(t.net< -load.mw,'negative export');
close(t.net,standby.ac.exported);
close(t.margin,t.net*70-t.fixed);
grid.ref=1.13;check(!stationReport(sgl).ac.ok,'voltage trip');
grid.ref=1;feed.copper=3;feed.zpct=2;check(!stationReport(sgl).ac.ok,'invalid transformer resistance');
const noRef=acFlow([{id:1,p:1,q:0}],[]);check(!noRef.ok,'unreferenced');
const collapse=acFlow([{id:1,p:0,q:0,fixed:1},{id:2,p:-200,q:0}],[{a:1,b:2,r:.02,x:.03}]);
check(!collapse.ok,'no solution');
return {count,exportMW:a.exported,lossMW:a.loss,residual:a.residual,restrictedMW:dispatch.net};
`)))