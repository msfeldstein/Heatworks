// Run after python bundle.py --outdoor. The optional --draft check is
// read-only. No user data enters the generated engineering results.
const {lab,read}=require('./yard_lab.cjs');
const assert=require('node:assert/strict');
const draft=process.argv.includes('--draft')?JSON.parse(read('../../Saved/OutdoorDesigns/Draft.json').replace(/^\uFEFF/,'')):null;
const report=lab(String.raw`
const equal=(a,b,tol=1e-6)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol,[a,b,tol].join(' '));
const out={plants:[],trials:0,pinned:0,maxBalanceMW:0,bores:[],sinks:[],blocked:0};
const safe=b=>assert.ok(validBay(b),b.name);
if(draft){
 const before=JSON.stringify(draft);
 const restored=upgrade11(clone(draft));
 safe(restored);run(restored);safe(restored);
 assert.equal(JSON.stringify(draft),before)
}
const examples=[demo(),profile9('gas'),profile9('atom'),profile9('geo'),splitExample(),...yardCollection.map(x=>x.make())];
for(const b of examples){
 safe(b);const input=JSON.stringify(b),r=run(b);
 assert.ok(live,b.name);
 const net=s(0),price=s(50),margin=s(64),cost=s(65);
 const checks=routeClearances(r.paths);assert.equal(checks.length,0,b.name+' clearances');
 const record={name:b.name,MW:net,eff:s(1),gross:s(3),steam:s(4),reject:s(5),aux:s(14),cw:s(40),feed:s(42),lossMW:r.pipeHeat,length:r.length,installedM:s(63),annualM:margin,cost,feasible:0};
 for(const [i,l] of b.links.entries()){
  if(isShaft(l))continue;
  const p=route(l),spec=clone(p.run.spec);
  const via=p.corners.slice(1,-1).map(t=>t.toArray().map(designNumber));
  if(!via.length)via.push(pointAlong(p,.5).p.toArray().map(designNumber));
  const tmp=clone(b);model=tmp;
  storeSpec(tmp,l,{...spec,via,axis:p.offset?'curve':'direct'});safe(tmp);
  equal(p.len,route(l).len,.01);out.pinned++;model=b
 }
 for(let w=0;w<3;w++)for(const pct of dutyLevels){
  const t=trialReading(b,w,pct);
  assert.ok(t.solved,b.name+' '+w+'/'+pct+': '+t.issue);
  assert.ok(t.net>0&&t.net<=t.heat&&t.aux>0);
  equal(t.gross-t.aux,t.net);equal(100*t.net/t.heat,t.eff);
  equal(t.balance,0);
  out.maxBalanceMW=Math.max(out.maxBalanceMW,Math.abs(t.balance));
  if(t.ready)record.feasible++;else {assert.ok(t.issue);out.blocked++}
  out.trials++
 }
 run(b);
 const rows=yearStudy(b,null,0);
 equal(s(0),net);assert.equal(model,b);assert.equal(JSON.stringify(model),input);
 assert.equal(rows.length,4);
 const current=yearPrice(rows[0],price,100);
 equal(margin,current.margin);equal(cost,current.lcoe);
 if(b===examples[0]){
  for(const row of rows){
   const o=yearPrice(row,price,100);
   assert.ok(!o.error);equal(o.run,o.hours);
   out.sinks.push({k:o.kind,MW:o.net/o.hours,capM:o.cooler,fuelM:o.fuel,omM:o.fixed+o.variable,annualM:o.margin,cost:o.lcoe,withdrawalM3:o.intake,makeupM3:o.makeup});
   const high=yearPrice(row,price+10,120);
   equal(high.margin-o.margin,o.net*10/1e6-o.fuel*.2)
  }
  const season=yearStudy(b,null,3);
  equal(season[0].blocked,season[0].hours*.5);
  equal(season[1].blocked,0);
  equal(season[0].fixed,rows[0].fixed)
 }
 out.plants.push(record)
}
{
 const b=demo(),l=b.links[0];
 for(const id of [200,250,350,450,700]){
  storeSpec(b,l,{id});const r=run(b),f=r.runs.get(0).flow;
  assert.ok(live);
  out.bores.push({id,MW:s(0),bar:f.dp,speed:f.velocity,kW:f.wall,cost:r.bill.total})
 }
 for(let j=1;j<out.bores.length;j++){
  const a=out.bores[j-1],c=out.bores[j];
  assert.ok(a.bar>c.bar&&c.MW>a.MW&&c.cost>a.cost)
 }
 const test=o=>{storeSpec(b,l,o);const r=run(b);return [r.runs.get(0),r.bill.total,s(0)]};
 const [base,c0,mw0]=test({}),[thick,c1]=test({wallMM:75}),[aged]=test({finish:2}),[bare]=test({jacket:0});
 assert.ok(thick.wall>base.wall&&c1>c0&&aged.flow.dp>base.flow.dp&&bare.flow.wall>base.flow.wall);
 const [valve,c2,mw2]=test({items:[[0,40,1]]});
 assert.ok(live&&mw2<mw0&&c2>c0&&valve.flow.dp>base.flow.dp);
 const step=valve.flow.profile.findIndex(o=>o.name==='Gate valve');
 const event=valve.flow.profile[step],prior=valve.flow.profile[step-1];
 equal(event.h,prior.h);equal(event.x,prior.x);equal(event.x,hardwarePlan(route(l)).placed[0].at);assert.ok(event.x<.4*valve.len,'gate keeps clear of bend');
 equal(prior.p-event.p,event.drop);
 equal(event.drop,12.2*prior.v*prior.v/(2*waterPH(prior.p,prior.h).v*1e5));
 equal(valve.flow.profile.reduce((s,v)=>s+v.drop,0),valve.flow.dp);
 test({items:[[0,40,2]]});assert.ok(!live&&solution.faults.some(f=>f.line===0));
 test({id:40});assert.ok(!live);
 test({});equal(s(0),mw0);
 const opt=loopOptions(route(l))[0];assert.ok(opt);
 storeSpec(b,l,{via:opt.via,axis:'direct'});run(b);assert.ok(live&&s(0)<mw0);
 const len=route(l).len,ids=b.parts.map(p=>p.id);
 const translated=clone(b);
 assert.ok(changeLayout(translated,ids,rigidMove(b.parts[1],new V(0,0,0),1)));
 safe(translated);run(translated);equal(route(l).len,len,.001);
 const copy=clone(b);assert.ok(changeLayout(copy,[1,2],rigidMove(b.parts[0],new V(2,0,90)),true));safe(copy);
 assert.equal(copy.links.length,b.links.length+1);assert.equal(Object.keys(copy.pipework).length,2)
}
{
 const b=tender(0);run(b);assert.ok(!live);
 const paths=pathChoices(9),better=paths.chosen.find(o=>o.ready&&!o.hits.length);
 assert.ok(better&&better.margin>3&&paths.chosen[0].margin<0);
 storeSpec(b,b.links[9],better.spec);run(b);equal(s(0),better.net);
 const c=cascades();run(c);const mw=s(40),cap=s(35);
 find(9).x=97;run(c);assert.ok(live&&s(40)>mw&&s(35)>cap);
 out.river={near:{pumpMW:mw,costM:cap},inland:{pumpMW:s(40),costM:s(35)}};
 const d=demo();d.parts[1].nozzlePct=75;
 run(d,.55);assert.ok(live);
 run(d);assert.ok(!live&&solution.faults.some(f=>f.msg.includes('nozzle')));
 const h=summit();run(h);
 assert.equal(solution.units[0].feedAt,1);assert.ok(solution.runs.get(14).flow.inlet.p>200);
 const n=lakeshore();run(n);
 const lp=n.parts.filter(p=>p.k==='lp');
 const work=()=>lp.reduce((sum,p)=>sum+sectionMetric(solution.assign.get(p.id),1)*s(4)/1000,0);
 equal(work(),s(25));
 lp[0].lpWeight=2;run(n);equal(work(),s(25));
 equal(sectionMetric(solution.assign.get(lp[0].id),0),2*sectionMetric(solution.assign.get(lp[2].id),0));
 equal(s(86),0)
}
for(const bad of [{count:25},{id:-1},{items:[[0,0,2]]},{via:[[1,1,NaN]]},{items:[[3,50,1]]},{via:new Array(25).fill([0,0,0])},{wallMM:0},{axis:'no'}]){
 const b=demo();b.pipework={[lineTag(b.links[0])]:bad};assert.ok(!validBay(b))
}
for(const bad of [{groups:[{name:'A',ids:[1,1]}]},{dimensions:[{a:[0,0,0],b:[0,Infinity,0]}]},{views:[{}]},{sitePlan:{auto:true,props:true,runs:[[1,0,0,4,5]]}},{parts:[null]},{pipework:{stray:{}}}]){
 assert.ok(!validBay({...demo(),...bad}))
}
return out
`,{assert,draft});
require('node:fs').writeFileSync(require('node:path').join(__dirname,'regression.json'),JSON.stringify(report,null,2));
console.log('PASS',report.plants.length,'plants',report.trials,'duty points',report.blocked,'expected lockouts',report.pinned,'pinned runs','max imbalance',report.maxBalanceMW,'MW',draft?'and legacy draft':'');
