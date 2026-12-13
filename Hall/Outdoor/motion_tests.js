// Real, solved machines in the isolated UE test assembly. Two frames per rotor.
try{
 const test=$('test9');
 const speedOf=(id,i=0)=>{
  const a=drivePlan().rows;
  for(let j=0;j<a.length;j+=6)if(a[j]===id&&a[j+1]===i)return a[j+2];
  return 0
 };
 projects();$('reserve12').click();act('move');test.click();
 check(live&&speedOf(11)>0&&speedOf(11,1)>0&&!speedOf(11,2),'standby stays stationary');
 await pause(520);
 choosePart(11);act('curves');$('trip12').click();$('apply12').click();
 check(live&&!speedOf(11)&&speedOf(11,1)>0&&speedOf(11,2)>0,'live transfer to reserve');
 await pause(900);
 test.click();replace(demo());
 for(const k of ['dry','hybrid']){
  replace(demo());edit(()=>switch11(find(9),k));test.click();
  check(live&&solution.fans.count===(k==='dry'?15:6)&&speedOf(9)>0,'automatic '+k+' drives');
  choosePart(9);act('inspect');await pause(480);act('inspect');act('move');test.click()
 }
 replace(demo());edit(()=>find(9).cells=true);
 const prior=s(0),load=s(41),normal=solution.fans.speed;
 check(normal>0&&load>0&&solution.fans.count===6,'automatic fans');
 choosePart(9);act('inspect');test.click();
 check(live&&inspection?.id===9,'start from inspection');
 angle=-.36;elevation=.95;frameEquipment(find(9),true);
 await snap(31);await snap(32);
 const fan=n=>document.querySelector('[data-do="fan-'+n+'"]').click();
 fan(0);
 check(!speedOf(9)&&find(9).fanOff===1&&validBay(model),'isolate one fan');
 log('fan dispatch',normal,load,s(41),solution.fans.speed,prior,s(0));
 for(let i=1;i<6&&solution.fans.running.length===solution.fans.automatic;i++)fan(i);
 if(!solution.fans.short)check(live&&s(0)<prior&&s(41)>load&&solution.fans.speed>normal,'compensating fans draw more MW');
 log('rebalanced',solution.fans.running.length,solution.fans.speed,load,s(41),prior,s(0));
 await pause(1050);
 for(let i=0;i<6&&live;i++)if(!(find(9).fanOff&(1<<i)))fan(i);
 check(!live&&solution.fans.short&&solution.faults.length,'airflow loss trips plant');
 fan('all');
 check(!find(9).fanOff&&Math.abs(s(0)-prior)<.00001,'restore fan load');
 act('inspect');act('move');
 replace(demo());choosePart(5);act('inspect');act('waterCut');test.click();
 check(live&&inspection?.section&&speedOf(10)>0&&speedOf(8)>0&&speedOf(11)>0,'shared drive and both pumps running');
 check([2,4,5,10].every(id=>drivePlan().shaft.get(id)[0]===10),'shared generator clock');
 let shot=33;
 for(const id of [5,10,8,11]){
  if(id!==5){act('inspect');choosePart(id);act('inspect');act('waterCut')}
  check(inspection.section&&live&&objects.get(id).children.filter(o=>o.userData.motion).length>20,'rotor in section '+id);
  angle=id===8?.36:id===11?.26:.46;elevation=.42;frameEquipment(find(id),true);
  await snap(shot++);await snap(shot++)
 }
 test.click();
 check(!live&&inspection.section&&speedOf(10)===0,'stop from inspection and retain cutaway');
 await pause(300);
 log('MOTION DONE')
}catch(e){console.error('OUTDOOR fail motion '+e.stack)}
return;
