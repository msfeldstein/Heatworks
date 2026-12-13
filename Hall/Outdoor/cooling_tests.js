// Isolated native render test. All examples use the same solved steam plant.
try{
 const test=$('test9');
 function view(id,yaw,tilt,d,x,y,z){
  const p=find(id);
  angle=yaw;elevation=tilt;range=d;center.set(p.x+x,p.y+y,p.z+z);applyCamera()
 }
 function start(kind){
  replace(demo());
  if(kind==='cells')edit(()=>find(9).cells=true);
  else if(kind!=='wet')edit(()=>switch11(find(9),kind));
  choosePart(9);act('inspect');test.click();
  check(live&&inspection?.id===9,'cooling FX live '+kind);
  const info=drivePlan().cooling;
  check(info.length===16&&info.every(Number.isFinite),'valid cooling packet '+kind);
  if(kind!=='dry'){
   const bank=solution.banks.get(11);
   check(info[5]===bank.flow&&info[6]>0&&info[7]>0&&info[15]===1,'wet flow '+kind)
  }else check(info.every(n=>n===0),'dry fan bank has no water or steam');
  return info
 }
 const nat=start('wet');
 check(nat[0]===1&&nat.slice(9,15).every(n=>n===0),'fanless natural draft');
 const towerCamera=key=>document.querySelector('[data-do="'+key+'View"]').click();
 towerCamera('plume');check(range>=398&&center.y===100,'plume camera');
 await pause(3200);await snap(31);await pause(3900);await snap(32);
 towerCamera('basin');check(range===26,'basin camera');await snap(33);
 const mech=start('cells');
 check(mech[0]===2&&mech[9]>0,'fan bank emitting');
 towerCamera('plume');await pause(2600);await snap(34);
 act('fan-0');check(live&&!drivePlan().cooling[9],'cell shutdown stops new vapor');
 const mix=start('hybrid');
 check(mix[0]===3,'hybrid emission');
 towerCamera('basin');check(range===14.8,'cell basin camera');towerCamera('plume');await pause(2800);await snap(35);
 const river=start('river');
 check(river[0]===4,'river channels');
 view(9,1.13,.68,37,0,2,0);await pause(1200);await snap(36);
 test.click();check(!drivePlan().cooling[5],'pump stopped');
 await pause(3200);await snap(39);
 test.click();act('inspect');choosePart(6);act('inspect');act('waterCut');
 const paths=objects.get(6).userData.cwPaths;
 check(live&&paths.length>1&&paths.every(([c,d,a,b])=>d>0&&((c===services.cool[2])===(a.x>b.x))),'direction through water boxes');
 check(!drivePlan().cooling[15]&&drivePlan().cooling[5]>0,'tower hidden in condenser view');
 angle=.46;elevation=.56;frameEquipment(find(6),true);await snap(37);
 act('inspect');act('move');view(6,.26,.52,129,44,1,-18);await snap(38);
 start('dry');angle=-.6;elevation=.45;frameEquipment(find(9),true);await snap(40);
 test.click();replace(demo());log('WATER FX DONE')
}catch(e){console.error('OUTDOOR fail cooling '+e.stack)}
return;
