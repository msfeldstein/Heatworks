const {lab}=require('../../Studio/yard_lab.cjs'),assert=require('node:assert/strict');
lab(`
assert.equal(stockSections.length,24);
for(const item of stockSections){
 assert(Math.abs(item.bore+2*item.wall-item.od)<1e-8);
 assert(validPipeSpec({id:item.bore,wallMM:item.wall}))
}
assert(!validPipeSpec({joints:[[0,3,200]]}));assert(!validPipeSpec({joints:[[500,1,200],[450,0,200]]}));
const b=lakeshore(),result=run(b),base=JSON.stringify(b),net=s(0);
const options=routeFamilies(1,{clearance:.25,ceiling:150}).map(rule=>chooseCorridor(1,rule)).filter(Boolean);
const direct=bestPaths(options,'dp')[0],cheap=bestPaths(options,'price')[0];
assert(direct.dp<cheap.dp&&cheap.price<direct.price);
assert(JSON.stringify(b)===base&&s(0)===net);
for(const i of [1,8,9,12]){
 const plant=clone(b),ref=run(plant),l=plant.links[i],r=route(l),before=ref.runs.get(i).flow.dp;
 const spool={...pipeSpec(l),joints:[[250,1,r.run.id],[400,3,Math.round(r.run.id*.85)],[700,2,r.run.id]]};
 assert(validPipeSpec(spool));storeSpec(plant,l,spool);
 const after=run(plant),sized=route(l),cuts=spoolLayout(sized),segments=spoolGeometry(sized,cuts);
 assert.equal(cuts.length,3);assert.equal(segments.length,2);
 assert(segments[1].diameter<segments[0].diameter);
 assert(Math.abs(segments.reduce((q,m)=>q+polyLength(m.pts),0)-r.len)<.001);
 assert(after.bill.items.get(i).shop>0);assert(after.runs.get(i)?.flow.dp>before,'added loss '+i);
 if(i===1)assert(after.runs.get(i).flow.profile.some(v=>v.name==='Reducer'));
 const path=pipeProfile(l,sized),h=friction(path,.85,999,.001);
 const manual=spoolSegments(path).reduce((q,t)=>q+friction({...t,k:t.localK+path.k*t.len/path.len},.85,999,.001).head,0);
 assert(Math.abs(manual-h.head)<1e-8);
 assert(validBay(JSON.parse(JSON.stringify(plant))));
 for(const step of [2,4,6,10,18,40])assert(validJoints(autoJoints(r,step,1)));
}
run(b);assert(fallProposal(route(b.links[10]),1).error);assert(fallProposal(route(b.links[9]),11).error);
const proposal=fallProposal(route(b.links[1]),1);
assert(proposal.spec);storeSpec(b,b.links[1],proposal.spec);run(b);
assert.equal(gravitySummary(route(b.links[1])).climb,0);
console.log('PASS NPS chart, route trade-off, fabrication records, reducer event, piece lengths and steam, feed and cooling losses')
`,{assert})
