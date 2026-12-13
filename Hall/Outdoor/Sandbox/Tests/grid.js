{
 clean();const original=JSON.stringify(model),net=s(0),cap=s(63);
 choose('page','plans');choose('oneLine');choose('installGrid',0);
 check(solution.solved&&!solution.faults.length&&solution.grid?.explicit&&s(63)>cap,'install switchyard');
 layout('grid');await shot(170);act('undo');check(near(net,s(0))&&JSON.stringify(model)===original,'revert grid');
 choose('page','plans');choose('oneLine');choose('gridExample');
 frame();check(solution.solved&&!solution.faults.length&&solution.grid.devices.size===4,'grid sample');
 check(near(solution.grid.net,s(0))&&near(s(47),solution.grid.loss),'electrical balance');await shot(171);
 choose('oneLine');layout('one-line');await shot(172);
 choose('powerFrom',10);choose('powerTo',-1);check(solution.faults.some(x=>x.id===10),'disconnect generator');
 choose('powerFrom',10);choose('powerTo',12);check(!solution.faults.length,'reconnect generator');
 choose('powerVisit',12);act('inspect');layout('bank');await shot(173);
 act('inspect');enter('grid.off',1);check(!solution.faults.length&&secureGrid(model,solution)[0].issues.length>0,'one offline');
 enter('grid.cooling',2);check(solution.faults.some(q=>q.msg.includes('MVA'))&&near(solution.grid.fanMW,.0096),'stage 1 not enough');
 enter('grid.cooling',0);check(!solution.faults.length&&near(solution.grid.fanMW,.0192),'stage 2 available');
 $('test9').click();const moving=()=>drivePlan().rows.filter((j,i,rows)=>i%6===2&&rows[i-2]===12&&j>0);
 check(live&&moving().length===4,'two duty units and two stages running');choosePart(12);act('inspect');await shot(185);act('inspect');$('test9').click();choosePart(12);
 enter('grid.duct',1);check(solution.grid.devices.get(12).out.path.some(v=>v.y<0),'cable drops into ground');await shot(186);
 enter('grid.duct',0);
 enter('grid.off',2);check(solution.faults.some(f=>f.msg.includes('MVA')),'bank overload');enter('grid.off',0);
 enter('grid.voltage',1);check(solution.faults.some(f=>f.msg.includes('voltage')),'wrong grid voltage');enter('grid.voltage',2);
 choosePart(13);act('inspect');await shot(174);act('inspect');enter('grid.closed',0);
 check(solution.faults.some(f=>f.msg.includes('breaker')),'open breaker');enter('grid.closed',1);
 choosePart(14);act('inspect');await shot(175);act('inspect');const initial=s(63);
 enter('grid.hours',2);check(s(63)<initial&&solution.grid.batteryMWh===100,'reduce battery');
 check(processData().nodes.length===model.parts.length,'electrical symbols on P&ID');
 openProcess();await shot(176);pdDialog.close();
 clean();log('GRID DONE')
}
