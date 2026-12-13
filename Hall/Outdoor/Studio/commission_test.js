function resolveBrief(i,b){
 if(i===0)delete b.pipework;
 if(i===1){b.parts.find(o=>o.k==='gen').z=0;b.parts.find(p=>p.k==='lp').lpWeight=1}
 if(i===2){model=b;switch11(b.parts.find(p=>p.k==='wet'),'hybrid')}
 if(i===3){b.cfg.steam=1;b.parts.find(p=>p.k==='cond').areaPct=115}
 if(i===4)b.parts.find(p=>p.k==='cw').bank.units[1].mode=1;
 return b
}
{
 replace(demo());await pause(280);await studio.writeComplete();
 const base=clone(model),saved=await disk.readslot(0),undo=old.length;
 const career=await Promise.all([disk.readslot(5),disk.readslot(6)]);
 check(saved===JSON.stringify(base),'commission baseline');
 $('commissionY').click();await pause(390);await snap(78);
 check($('sdModal').open&&root.querySelectorAll('.sdProjectCard').length===5,'commission gallery');
 for(let i=0;i<5;i++){
  if(i){choose('commissions');await pause(180)}
  choose('startJob',i);await pause(295);await studio.writeComplete();
  check(S.job?.i===i&&validBay(model)&&root.classList.contains('sdWorking'),'enter commission '+i);
  if(studio.portfolio.data.sites[i].edits>0)choose('restartJob');
  check(!S.job.proof.passed,'brief has genuine defects '+i);
  checkUI('brief '+i);
  if(!i){
   await snap(79);choose('hint','low');await pause(210);
   check($('sdGradeChart'),'project to pressure plot');
   choose('gradeLow',9);check(line===9,'project opens failed route');choose('autoRun')
  }else{
   choose('hint',commissions[i].actions[0][1]);await pause(105);
   edit(()=>resolveBrief(i,model),'Apply acceptance case')
  }
  if(!S.job.proof?.passed)log('GOALS',i,JSON.stringify(dutyProof(i,model).metrics.filter(o=>!o.ok)));choose('prove');check(S.job.latest&&S.job.proof.passed&&solution.solved,'measured acceptance '+i);
  await studio.writeComplete();
  const record=studio.portfolio.data.sites[i];
  check(!studio.portfolio.failed&&record.best&&record.edits>0,'commission checkpoint '+i);
  const generation=JSON.parse(await disk.readslot(studio.portfolio.slot));
  check(generation.hash===avHash('C1|'+generation.g+'|'+generation.data)&&JSON.parse(generation.data).sites[i].best.net===record.best.net,'verified on disk '+i);
  if(!i)await snap(80);
  if(i===2){
   choose('closeDialog');$('test9').click();check(live,'challenge starts simulation');await snap(81);$('test9').click();choose('brief')
  }
  choose('leaveJob');await pause(180);
  check(!S.job&&JSON.stringify(model)===saved&&old.length===undo&&await disk.readslot(0)===saved,'original sandbox intact '+i)
 }
 check(JSON.stringify(career)===JSON.stringify(await Promise.all([disk.readslot(5),disk.readslot(6)])),'career isolated');
 choose('commissions');await pause(190);choose('startJob',0);await pause(270);
 check(S.job.proof.passed&&studio.portfolio.data.sites[0].best,'resume accepted project');
 choose('leaveJob');await pause(200);log('PROJECTS DONE')
}
