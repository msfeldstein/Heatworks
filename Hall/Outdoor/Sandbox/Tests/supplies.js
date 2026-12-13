{
 clean();
 check($('catalog9').querySelectorAll('[data-part^=rx]').length===4,'new source choices');
 layout('new supply rack');await shot(140);
 choose('rxLibrary');layout('reference plants');await shot(141);
 choose('rxExamples');layout('supplies');await shot(142);
 choose('rxStudyPlan',1);
 check(model.parts[0].variant===1,'load plant example');
 for(let i=0;i<5;i++){
  const b=reactorPlan(i),source=b.parts[0];
  check(validBay(b),'supply valid '+i);
  replace(b);
  check(solution.solved&&!solution.faults.length&&s(0)>240,'scenario ready '+i);
  check(!routeClearances().length&&!solution.warnings?.length,'clear envelope '+i);
  const d=reactorFor(source);
  check(near(s(57),d.thermal)&&near(s(58),d.steam,.02)&&near(s(60),d.bar),'supply boundary '+i);
  const data=processData();
  check(data.nodes.find(p=>p.k==='atom').data.some(a=>a[1]===d.name),'schematic variant '+i);
  log('SX heat',i,s(0),s(14),s(4),s(86));
  choosePart(1);act('inspect');layout('reactor '+i);await shot(143+i);act('inspect');
  if(i===1||i===3){frame();await shot(147+i)}
 }
 choosePart(1);choose('rxCompare');await shot(151);choose('rxApply',2);
 check(find(1).variant===2&&find(3).hot===500&&solution.faults.length,'infeasible reheat preserved');
 act('undo');check(find(1).variant===4&&solution.solved,'variant undo');
 clean();log('SUPPLIES DONE')
}
