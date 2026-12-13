{
 clean();
 for(const i of [0,1,2,3,4]){
  const b=reactorPlan(i);replace(b);const prev=JSON.stringify(model),mw0=s(0);
  $('test9').click();check(live,'plant online '+i);choosePart(1);
  choose('rxInspect');await pause(190);
  check(inspection?.section&&objects.size===1&&objects.get(1).userData.lecture?.length===5,'open section '+i);
  const count=cycleStreams().length;log('SX vessel',i,count,live,s(0));
  check(count>90&&live&&near(s(0),mw0)&&prev===JSON.stringify(model),'flow without mutation '+i);
  layout('section '+i);await shot(152+2*i);
  choose('rxPoint',i===1?0:1);await shot(153+2*i);
  act('traceCycle');check(!cycleStreams().length,'hide paths');act('traceCycle');
  choose('rxNames');choose('rxPoint',-1);await shot(162+i);
  act('waterCut');check(!inspection.section,'return exterior');act('inspect');
  check(!inspection&&live&&prev===JSON.stringify(model)&&near(mw0,s(0)),'keep live state');
  $('test9').click()
 }
 clean();log('SECTIONS DONE')
}
