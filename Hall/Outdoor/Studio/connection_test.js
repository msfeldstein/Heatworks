{
 replace(demo());setPage('parts');S.labels='none';
 command('sound','');await pause(650);check(S.volume===25,'ambience toggled');
 command('sound','');command('sound','');command('sound','');check(S.volume===0,'ambience muted');
 const orig=JSON.stringify(model),W=s(0),cost=s(8),l0=route(model.links[0]).len,wall=solution.runs.get(0).wall;
 sdLine(0);choose('pipeTab','size');enter('run.wallMM',45);
 check(solution.runs.get(0).wall>wall&&s(8)>cost,'metal wall allowance');
 choose('metal',0);await snap(89);
 choose('makeLoop',0);await snap(90);
 check(solution.solved&&pipeSpec(model.links[0]).via.length>4&&route(model.links[0]).len>l0&&s(0)<W,'loop geometry, loss and cost');
 act('undo');act('undo');check(JSON.stringify(model)===orig,'restore design after loop');
 edit(()=>model.links.splice(3,1));S.labels='none';setPage('parts');$('unitY').click();act('pipe');
 choose('wireFilter','open');choose('wireCommit','4-s');
 const hit=root.querySelector('[data-wire="5-i"]');
 check(!!hit,'compatible LP choice');
 hit.dispatchEvent(new PointerEvent('pointermove',{clientX:300,clientY:255,bubbles:true}));
 await pause(150);await snap(91);
 check($('sdReadout').textContent.includes('Connect'),'hover path preview');
 choose('wireCommit','5-i');check(solution.solved&&!solution.faults.length,'repair from connection list');
 choose('wireFilter','all');choose('wireCommit','4-s');choose('wireCommit','5-i');
 check(used(4,'s').length===0,'disconnect from connection list');
 act('undo');check(solution.solved,'connection undo');
 replace(profile9('atom'));choosePart(4);act('test');checkUI('large');replace(demo());frame();log('CONNECTIONS DONE')
}
