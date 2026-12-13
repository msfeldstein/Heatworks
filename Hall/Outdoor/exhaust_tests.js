// Native exercise of the production connection, solver, inspector and save paths.
try{
 const near=(a,b)=>Math.abs(a-b)<1e-5*Math.max(1,Math.abs(b));
 const rate=(id,j)=>sectionMetric(solution.assign.get(id),j)*bm8(0,4,0,0)*s(4);
 const choose=(i,key)=>connect(portAt(find(i),key));
 const status=()=>log('LP STATUS',solution.solved,solution.faults.map(f=>f.msg).join(' / '));
 projects();$('header9').click();status();
 check(model.name===splitExample().name&&validBay(model)&&solution.solved&&!solution.faults.length,'working split example');
 const checkExpansion=()=>{
  const id=solution.units[0].parallel;
  const work=id.reduce((total,p)=>{
   const a=solution.assign.get(p.id),v=c=>sectionMetric(a,c);
   const l=model.links.findIndex(link=>link[2]===p.id&&link[3]==='i');
   const hood=model.links.findIndex(link=>link[0]===p.id&&link[1]==='s');
   const inlet=solution.runs.get(l).flow,exhaust=solution.runs.get(hood).flow;
   check(near(inlet.outlet.p,v(6))&&near(inlet.outlet.h,v(7))&&near(v(5)-exhaust.dp,s(15)/100),'casing pressure boundaries '+p.id);
   check(near(v(7)-v(8),v(1)/v(0)),'specific work from branch enthalpy '+p.id);
   return total+rate(p.id,0)*(v(7)-v(8))/1000
  },0);
  check(near(work,s(25))&&Math.abs(s(86))<1e-7,'LP shaft sum and plant first law')
 };
 const hp=rate(2,1),lp=rate(3,1)+rate(4,1),power=s(3),original=s(4),cap=s(8);
 check(near(rate(2,0)-rate(2,2),rate(3,0)+rate(4,0))&&near(rate(3,0),rate(4,0)),'HP extraction and 50/50 mass');
 check(near(solution.machines[0].shaft,(hp+lp)/1000)&&near(solution.electric,power),'one shaft and generator, no duplicated work');
 check(near(cycleLedger().links.get(1),rate(3,0))&&near(cycleLedger().links.get(4),rate(4,0)),'both steam feeds and exhausts metered');
 checkExpansion();
 const process=processData(),positions=arrangeProcess(process);
 check(positions.get(3).x===positions.get(4).x&&positions.get(3).y!==positions.get(4).y,'parallel schematic');
 check(process.edges.filter(e=>e.source===2&&e.out==='s').length===2&&pipeDrawing(process,positions).length===model.links.length,'schematic routes');
 const rawLength=model.links.reduce((tot,l)=>tot+(isShaft(l)?0:route(l).len),0);
 check(rawLength-solution.length>1,'shared pipe billed once');
 const run=$('test9');run.click();
 check(live&&cycleStreams().length>0,'parallel animation');
 angle=.51;elevation=.41;range=77;center.set(-1,14,0);applyCamera();await snap(31);
 run.click();
 choosePart(3);
 const field=document.querySelector('[data-num="lpPercent"]');
 field.value='65';field.dispatchEvent(new Event('change',{bubbles:true}));
 log('share check',field.value,find(3).lpWeight,find(4).lpWeight,rate(3,0),rate(4,0));
 check(near(rate(3,0)/rate(4,0),65/35)&&near(s(57),500)&&near(s(4),original)&&s(3)<power,'65/35 fixed thermal input and changed line losses');
 check(solution.runs.get(1).flow.dp>solution.runs.get(2).flow.dp&&near(s(8),cap),'share change does not resize installed pipes');
 checkExpansion();
 log('LP readings',rate(2,0),rate(2,2),rate(3,0),rate(4,0),s(3),s(0),s(8));
 await pause(250);const saved=JSON.parse(await disk.readslot(0));replace(blank());replace(saved);
 check(near(rate(3,0)/rate(4,0),65/35)&&solution.units[0].parallel.length===2,'split reload');
 edit(()=>find(4).eta=70);
 check(near(rate(2,1),hp)&&rate(3,1)/rate(3,0)>rate(4,1)/rate(4,0)&&s(3)<power,'different efficiencies change only downstream work');
 const copy=equivalentSite(solution);
 check(copy.train[7]===817&&copy.train[0]===2,'equivalent tile efficiency for mixed LP bank');
 edit(()=>find(4).rows=[[2000,940,910,480],[0,940,910,500]]);
 check(solution.solved&&s(8)>cap&&!solution.faults.length,'independent LP blade rows and price');
 edit(()=>find(4).rows[0][0]=12000);
 check(!solution.solved&&solution.faults.some(f=>f.id===4),'bad row identifies the correct casing');
 replace(splitExample());
 choose(2,'s');choose(4,'i');choose(4,'s');choose(5,'i0');
 check(!solution.solved&&used(2,'s').length===1&&used(5,'i0').length===1,'disconnect just one leg');
 choose(4,'i');choose(2,'s');choose(5,'i0');choose(4,'s');
 check(solution.solved&&used(2,'s').length===2&&used(5,'i0').length===2,'connect a second LP without replacing the first');
 choosePart(3);document.querySelector('[data-do="addLP"]').click();status();
 check(solution.solved&&solution.units[0].parallel.length===3&&solution.machines.length===2&&s(8)>cap&&near(s(57),500),'third LP and separate shaft');
 checkExpansion();
 edit(()=>find(12).rating=1);
 check(solution.faults.some(f=>f.msg.includes('overloaded')),'individual generator rating enforced');
 replace(demo());const oldPower=s(3),oldShaft=solution.machines[0].shaft;
 choosePart(5);act('addLP');status();
 check(solution.solved&&near(solution.electric,s(3))&&Math.abs(s(3)-oldPower)<.05*oldPower&&Math.abs(solution.machines.reduce((m,x)=>m+x.shaft,0)-oldShaft)<.05*oldShaft,'IP splitter conserves work within routing losses');
 checkExpansion();
 replace(demo());choosePart(5);act('addLP');
 const two=solution.units[0].parallel;const second=two[1];
 edit(()=>{model.links=model.links.filter(l=>!(l[0]===second.id&&l[1]==='s'))});
 check(!solution.solved&&validBay(model),'unfinished LP exhaust can be saved but not run');
 replace(demo());log('LP HEADER DONE')
}catch(e){console.error('OUTDOOR fail LP '+e.stack)}
return;
