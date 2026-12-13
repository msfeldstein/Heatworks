const {lab}=require('../../Studio/yard_lab.cjs');
const data=lab(`
let count=0,worst=0,profiles=0;
const check=(ok,msg)=>{if(!ok)throw Error(msg);count++},close=(x,y,tol=.00001)=>check(Math.abs(x-y)<=tol,x+' vs '+y);
const sum=(list,fn)=>list.reduce((v,n)=>v+fn(n),0);
function balance(r){
 check(r.ok,r.error);
 close(r.heat+r.pump,r.reject+r.work+r.sold+r.wall,.0001);
 close(r.imbalance,0,1e-7);
 for(const n of r.nodes)if(!n.parked){
  close(sum(n.ins,e=>e.mass),sum(n.outs,e=>e.mass),1e-7);
  if(['open','closed','water','steam','valve','separator'].includes(n.kind))close(n.mw,0,.00001);
  if(n.kind==='expand')close(n.mw,n.shaft,.00001);
  if(['process','district'].includes(n.kind))close(n.mw,n.duty,.00001)
 }
}
for(const fn of [demo,lakeshore,twin9,summit,canyon,cascades,intertie,doubleNetwork,estuary,willow,northChannel,highMoor,helios,sawmill]){
 const b=fn();run(b);
 b.processNet=pxPlan(b,1);check(validBay(b),'valid '+b.name);
 for(const load of [100,85,55]){
  const sim=fleetCreate(b);sim.rows[0].load=load;
  const t=fleetRates(sim);
  if(!sim.rows[0].cache.get(b.cfg.weather*1000+load).ready)continue;
  check(t.online===1,b.name+' '+load+' '+sim.cycle.error);
  balance(sim.cycle);
  const basis=sim.rows[0].point.basis;
  worst=Math.max(worst,Math.abs(t.net-basis.gross+basis.aux));
  close(t.net,basis.gross-basis.aux,.08);
  close(t.net+t.aux,t.gross);profiles++
 }
}
{
 const b=lakeshore();run(b);b.processNet=pxPlan(b,1);
 const g=b.processNet,hp=g.nodes.find(n=>n.part===2),load=pxTakeoff(g,hp,'district',20);
 const baseline=JSON.stringify(b),a=stationReport(b),h=a.cycle;
 balance(h);close(h.sold,20);
 const plant=h.index.get(load.id);close(plant.secondaryMass*4.18*(load.supplyC-load.returnC),20000);
 close(plant.drive,plant.secondaryMass*load.secondary/985/.81/1000);
 const sim=fleetCreate(b),t=fleetRates(sim);
 close(t.net,a.totals.net);close(t.heatSales,560);close(t.margin,t.net*70+560-t.fixed-t.cost);
 close(a.totals.heatSales,560*h.nodes[0].basis.hours/1e6);
 check(JSON.stringify(b)===baseline,'no side effects');
 const extra=g.edges.at(-2),back=g.edges.at(-1);extra.open=0;
 check(stationReport(b).totals.ready===0,'dangling load');back.open=0;
 const isolated=stationReport(b);check(isolated.totals.ready===1&&isolated.cycle.index.get(load.id).parked,'isolated load');
 close(isolated.totals.heatMW,0);
 back.open=extra.open=1;
 load.maxFlow=5;check(!stationReport(b).cycle.ok,'secondary flow');load.maxFlow=2400;
 load.supplyC=189;check(!stationReport(b).cycle.ok,'temperature cross');load.supplyC=90;
 load.duty=3300;check(!stationReport(b).cycle.ok,'excess extraction');load.duty=20;
 const bypass=pxEdge(g,hp,g.nodes.find(n=>n.kind==='cond'),'tap');
 bypass.mode='fixed';bypass.ratio=20;
 const reduced=stationReport(b);balance(reduced.cycle);check(reduced.totals.net<t.net&&reduced.cycle.reject>h.reject,'bypass penalty');
 bypass.mode='free';check(!stationReport(b).cycle.ok,'unconstrained bypass');
 bypass.mode='fixed';bypass.mm=21;check(!stationReport(b).cycle.ok,'undersized takeoff');
 bypass.mm=NaN;check(!validBay(b),'reject NaN');bypass.mm=700;bypass.a=555;check(!validBay(b),'reject bad endpoint')
}
{
 const b=summit();run(b);b.processNet=pxPlan(b,1);const g=b.processNet,originalHeater=g.nodes.find(t=>t.kind==='closed'),z=g.nodes.find(t=>t.kind==='boiler'),p=g.nodes.find(t=>t.kind==='pump'),hp=g.nodes.find(t=>t.part===2),dea=g.nodes.find(t=>t.kind==='open');const q=pxNode(g,'closed',1,50,65,2);const ef=pxEdge(g,p,q);ef.ratio=150;pxEdge(g,q,z);pxEdge(g,hp,q,'tap','hot');pxEdge(g,q,dea,'drain','hot');const t=stationReport(b);
 balance(t.cycle);
 const banks=t.cycle.nodes.filter(n=>n.kind==='closed');check(banks.length===2&&banks.every(n=>n.flow>80&&n.drains>10),'parallel heaters with cascaded drains');
 ef.ratio=60;const alt=stationReport(b);balance(alt.cycle);
 check(alt.cycle.index.get(q.id).flow<t.cycle.index.get(q.id).flow,'controller shifts flow');
 const parallel=pxNode(g,'pump',1,10,80,2),eff=pxEdge(g,dea,parallel);
 eff.ratio=100;pxEdge(g,parallel,q);const pumpMix=stationReport(b);balance(pumpMix.cycle);
 check(pumpMix.cycle.index.get(parallel.id).pumping>0,'additional feed pump')
}
{
 const b=northbank();run(b);b.headers=utilityReady(b);b.stationGrid=acLayout(b);b.processNet=pxPlan(b,1);b.processNet=pxPlan(b,3);
 const g=b.processNet;pxJoin(g,unitEntries(b),'steam');balance(stationReport(b).cycle);
 pxJoin(g,unitEntries(b),'water');const r=stationReport(b);balance(r.cycle);
 check(r.totals.ready===4,'all utilities online');close(r.totals.net+r.totals.aux,r.totals.gross);
 const copy=yardProgram(JSON.parse(JSON.stringify(b)),'focus',3);
 check(validBay(copy)&&!unitOnly(copy).processNet,'station ownership');close(stationReport(copy).totals.net,r.totals.net);
 const sim=fleetCreate(copy);sim.stationGrid.edges[0].closed=false;
 const t=fleetRates(sim);check(t.online===2&&sim.servicesAtSite.trip.has(3),'coupled trip');
 sim.stationGrid.edges[0].closed=true;close(fleetRates(sim).net,r.totals.net);
}
{
 const b=northbank();run(b);b.processNet=pxPlan(b,1);b.processNet=pxPlan(b,3);
 const g=b.processNet,one=g.nodes.find(t=>t.unit===1&&t.kind==='cond'),two=g.nodes.find(t=>t.unit===3&&t.kind==='cond');
 const base=stationReport(b);pxCondenserTie(g,one,two);
 const t=stationReport(b);balance(t.cycle);
 check(t.totals.ready===4&&t.cycle.index.get(two.id).parked,'share condenser');
 check(t.cycle.index.get(one.id).press>base.cycle.index.get(one.id).press,'condenser response');
 close(t.cycle.index.get(one.id).mw,t.cycle.reject);
 const ref=t.rows.find(r=>r.id===3).value;check(ref.idleCooling>0&&ref.makeup===0&&ref.loop.flow===0,'parked cooling debit');
 const sim=fleetCreate(b);close(fleetRates(sim).net,t.totals.net);
}
return {count,profiles,worstMW:worst}
`);
console.log(JSON.stringify(data));