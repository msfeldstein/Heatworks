// Cross-check the planner against brute-force finite enumerations, then
// independently recompute the physical and economic totals from WASM.
const {lab}=require('../../Studio/yard_lab.cjs');
const result=lab(`
let checks=0;const eq=(a,b,e=1e-5)=>Math.abs(a-b)<e;
const check=(t,msg)=>{if(!t)throw Error(msg);checks++};
const b=northbank(),sa=JSON.stringify(b);
run(b);
const sim=fleetCreate(b);
const base=fleetRates(sim);
check(eq(base.net,1296.42884,.01)&&base.online===4,'full four blocks');
const tests=[];
for(const w of [-1,1,2]){
 sim.weather=w;
 const set=fleetScope(()=>sim.rows.map(r=>fleetChoices(r,w)));
 for(const target of [0,137,216,326,601,975,1111,1200,1400]){
  for(const method of ['cost','heat','makeup']){
   const plan=fleetMatch(set,target,method);
   const actual=fleetApply(sim,plan);
   check(eq(plan.net,actual.net)&&eq(plan.cost,actual.cost)&&eq(plan.makeup,actual.makeup)&&eq(plan.heat,actual.heat),'planner totals');
   check(eq(actual.net+actual.aux,actual.gross),'house loads');
   check(plan.feasible||eq(plan.max,actual.net),'maximum feasible load');
   check(eq(actual.margin,70*actual.net-actual.cost-actual.fixed),'settlement');
   const independent=fleetScope(()=>{
    let active=0,net=0,cost=0,fixed=0,water=0;
    for(const r of sim.rows){
     const unit=clone(r.unit);run(unit,1);
     fixed+=game.dispatchFixedOM()/8760;
     if(r.out||!r.load)continue;
     if(w>=0)unit.cfg.weather=w;
     run(unit,r.load*.01);
     if(!live)continue;
     active++;net+=s(3)-s(14);
     cost+=((s(10)+s(11))*1e6-game.dispatchFixedOM())/s(49);
     water+=s(51)
    }
    return {active,net,cost,fixed,water}
   });
   check(eq(actual.net,independent.net)&&independent.active===actual.online,'physical balance');
   check(eq(actual.makeup,independent.water),'makeup');
   check(eq(actual.cost,independent.cost)&&eq(actual.fixed,independent.fixed),'on load and standing cost');
   if(w===-1&&target===216)check(actual.net<217.1,'avoid overproduction');
   tests.push([w,target,method,...plan.levels,actual.net,actual.cost,actual.makeup])
  }
 }
}
sim.weather=-1;
sim.rows.forEach((r,j)=>{r.load=100;r.out=j===0;r.held=j===1});
sim.rows[1].load=71;
let plan=fleetScope(()=>fleetMatch(sim.rows.map(r=>fleetChoices(r,-1)),900));
let t=fleetApply(sim,plan);
check(!plan.feasible&&t.net<220&&sim.rows[1].load===71&&sim.rows[0].out&&!sim.rows[0].on,'held and tripped');
let failed=false;
try{fleetScope(()=>fleetPoint(sim.rows[0],0,54))}catch{failed=true}
check(failed,'invalid heat percentage cannot fall through to full load');
check(JSON.stringify(b)===sa,'unchanged design');
const original=sim.rows[0].unit;
const dup=stationAssembly('interference',[{unit:clone(original),include:true,id:1},{unit:clone(original),include:true,id:2}],2,3);
const collision=fleetCreate(dup);
const v=fleetRates(collision);check(v.online===0&&v.blocked===2&&v.net===0&&v.fixed>0,'unit overlap');
const conflict=fleetScope(()=>fleetMatch(collision.rows.map(r=>fleetChoices(r,-1)),600));
check(conflict.net===0,'do not dispatch a blocked machine');
// Small artificial cases enumerate every choice with integer arithmetic.
let seed=742081;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n};
for(let n=0;n<260;n++){
 const order=random(570),goal=['cost','heat','makeup'][n%3];
 const matrix=Array.from({length:5},(_,j)=>{
  const A=[{pct:0,net:0,cost:0,heat:0,makeup:0}];
  for(let k=1;k<=3;k++)A.push({pct:k*20+40,net:random(149)+1,cost:random(285),heat:random(300),makeup:random(27)});
  return random(6)===0?[A[random(4)]]:A
 });
 let all=[{net:0,cost:0,heat:0,makeup:0}];
 for(const column of matrix)all=all.flatMap(r=>column.map(p=>({net:r.net+p.net,cost:r.cost+p.cost,heat:r.heat+p.heat,makeup:r.makeup+p.makeup})));
 const max=Math.max(...all.map(o=>o.net)),band=order+Math.max(.5,.005*order);
 const ok=all.filter(o=>o.net>=Math.min(order,max));
 const over=o=>Math.max(0,o.net-band);
 ok.sort((a,b)=>over(a)-over(b)||a[goal]-b[goal]||a.cost-b.cost||a.net-b.net);
 const cap=random(120),limited=all.filter(p=>p.makeup<=cap);
 const bound=fleetMatch(matrix,order,goal,1950,cap);
 if(!limited.length)check(bound.conflict,'infeasible holds '+n);
 else{
  const floor=Math.min(order,Math.max(...limited.map(o=>o.net)));
  const exact=limited.filter(o=>o.net>=floor).sort((a,b)=>over(a)-over(b)||a[goal]-b[goal]||a.cost-b.cost||a.net-b.net)[0];
  check(bound.net===exact.net&&bound[goal]===exact[goal]&&bound.cost===exact.cost&&bound.makeup<=cap,'constrained enumeration '+n)
 }
 const pick=fleetMatch(matrix,order,goal);
 check(pick.net===ok[0].net&&pick[goal]===ok[0][goal]&&pick.cost===ok[0].cost,'enumeration '+n)
}
return {checks,points:tests.length,base,tests};
`);
console.log('Station dispatch',result.checks,'assertions,',result.points,'operating mixes and 520 exhaustive comparisons');
console.log(result.base);
