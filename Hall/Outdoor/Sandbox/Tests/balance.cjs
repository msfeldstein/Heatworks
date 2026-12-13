const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const {solveHeaders,netLoss}=new Function(
 read('../../Studio/flow_math.js').split('function friction(')[0]+read('../Network/balance.js')+
 ';return {solveHeaders,netLoss}')();
const water={rho:1000,mu:.001,h:100},eps=(x,y,t=1e-5)=>assert(Math.abs(x-y)<t,x+' vs '+y);
const pipe=(a,b,other={})=>({id:a+'-'+b,a,b,mm:350,length:80,k:2,...other});
const node=(id,opts={})=>({id,y:0,...opts});
function run(nodes,edges){
 const r=solveHeaders(nodes,edges,water);assert(r.ok,r.error+' '+r.residual);
 eps(r.readings.reduce((n,o)=>n+o.external,0),0,.0001);eps(r.residualKW,0,.001);
 return r
}
const input=node(1,{fixed:490,h:120}),sink=node(3,{inject:-80});
const line=pipe(1,3);
const straight=run([input,sink],[line]);
eps(straight.flows[0].m,80);
eps(straight.readings[1].p,490-netLoss(line,80,water).drop);
const elevated=run([input,node(3,{y:16,inject:-80})],[line]);eps(straight.readings[1].p-elevated.readings[1].p,16*9.80665);
const join=node(2),cold=node(4,{fixed:490,h:40});
const t=run([input,join,sink,cold],[pipe(1,2),pipe(4,2),pipe(2,3)]);
eps(t.readings[1].h,80);eps(t.flows[0].m,40);
const split=run([input,join,sink],[pipe(1,2),pipe(2,3),pipe(2,3)]);
eps(split.flows[1].m,40);eps(split.flows[2].m,40);
for(let i=0;i<=10;i++){
 const v=run([input,join,sink],[pipe(1,2),pipe(2,3,{open:.1+.09*i}),pipe(2,3)]);
 assert(v.flows[1].m<=40.000001);eps(v.flows[1].m+v.flows[2].m,80)
}
const pp=run([input,join,sink],[pipe(1,2,{head:220,ref:90}),pipe(1,2,{head:220,ref:90}),pipe(2,3)]);
eps(pp.flows[0].m,40);assert(pp.work>0&&pp.readings[2].p>490);
const low=node(3,{fixed:430}),dual=run([input,join,low],[pipe(1,2),pipe(2,3)]);
eps(dual.readings[1].p,460);
const iso=solveHeaders([input,sink],[pipe(1,3,{open:0})],water);assert(!iso.ok);
assert(!solveHeaders([input,sink],[pipe(3,1,{check:true})],water).ok);
assert(!solveHeaders([input,node(3,{y:80,inject:-100})],[line],water).ok);
const load=node(5,{inject:-120}),x=node(6);
for(let i=0;i<30;i++){
 const q=run([input,cold,sink,join,load,x],[pipe(1,2),pipe(4,6),pipe(6,2,{mm:120+10*i}),pipe(6,5),pipe(2,3),pipe(5,3)]);
 assert(q.residual<.00001)
}
console.log('PASS pressure, elevation, valve sweep, isolated and reverse paths, parallel pumps, source mixing, 30 meshed circuits')