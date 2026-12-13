{
 clean();
 const original=JSON.stringify(model),before=s(0);
 sdLine(0);choose('benchTrace');await pause(320);
 check(S.bench&&S.bench.changes.size===1&&S.bench.summary.rows[0].len>10,'new routed path');
 check(before===s(0)&&original===JSON.stringify(model),'routing trial isolated');
 layout('trace');await shot(127);enter('bench.rule','rack');enter('bench.level',40);choose('benchTrace');await pause(380);
 check(S.bench.summary?.rows[0].actual.corners.length>2,'raised path');
 choose('benchApply');check(pipeSpec(model.links[0]).via&&validBay(model),'install traced path');
 act('undo');check(original===JSON.stringify(model),'route undo');
 sdLine(0);choose('benchSketch');choose('benchTop');await pause(240);enter('bench.level',38);
 const aimAt=(x,z,click=true)=>{
  const pos=screen(new V(x,S.bench.level,z)),box=stage.getBoundingClientRect(),a=pos.x+box.left,b=pos.y+box.top;
  fire(surface,'pointermove',a,b);
  if(click){fire(surface,'pointerdown',a,b);fire(surface,'pointerup',a,b)}
 };
 aimAt(-34,-5);aimAt(-34,-9);aimAt(-24,-9);tapKey('Backspace','Backspace');
 check(S.bench.strokes.length===2&&original===JSON.stringify(model),'undo sketch point');
 tapKey('q','KeyQ');tapKey('r','KeyR');
 check(S.bench.level===37&&S.bench.turn==='zyx','sketch direction and elevation');
 aimAt(-24,-9);aimAt(-24,-3,false);await shot(128);
 tapKey('Enter','Enter');check(!S.bench&&pipeSpec(model.links[0]).via?.length===5,'install sketch');
 act('undo');sdLine(0);choose('benchSketch');aimAt(-30,0);tapKey('Escape','Escape');check(!S.bench&&original===JSON.stringify(model),'cancel sketch');
 choose('pipeList');choose('benchBatch');choose('benchSet','cool');
 check(S.bench.chosen.size===3,'select cooling lines');choose('benchTrace');
 for(let i=0;i<60&&S.bench.busy;i++)await pause(100);
 check(S.bench.summary&&S.bench.changes.size>=2,'batch preview');
 layout('batch');frame();await shot(129);
 const n=old.length;choose('benchApply');check(old.length===Math.min(n+1,60)&&validBay(model),'batch edit');
 act('undo');check(original===JSON.stringify(model)&&near(s(0),before),'batch undo');
 clean();log('CORRIDORS DONE')
}
