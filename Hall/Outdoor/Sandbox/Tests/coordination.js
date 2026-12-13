{
 clean();
 const a=demo(),b=layoutPlan(demo(),{x:-57,z:111,y:0},0);
storeSpec(b,b.links[0],{via:[[-36,38,111],[-36,38,-17],[-29,38,-17],[-29,38,116]],axis:'xyz'});
const plan=stationAssembly('Crossing trial',[{unit:a,include:true,id:1},{unit:b,include:true,id:2}],2,3);
 replace(plan);choose('page','units');
 const before=JSON.stringify(model);
 check(solution.solved&&!solution.faults.length&&S.report.totals.blocked===2,'operable alone and blocked together');
 const contact=S.report.conflicts.pipes[0];
 log('SX interference',contact.gap,contact.point.x,contact.point.y,contact.point.z);
 check(contact.block&&contact.gap<-.64,'inter-unit crossing');
 choose('stationScan');layout('station scan');await shot(325);
 choose('stationInspect','0:1');await pause(130);layout('crossing');
 check(line===0&&S.page==='lines'&&S.scan.some(o=>o.severe),'select obstructed run');
 await shot(326);
 choose('benchTrace');await pause(590);
 check(S.bench?.summary&&!S.bench.summary.checks.length,'clean reroute');
 choose('benchApply');choose('page','units');
 check(S.report.totals.ready===2&&!S.report.conflicts.pipes.length,'repair restores both');
 choose('campusFit');await shot(327);
 act('undo');check(JSON.stringify(model)===before,'undo station repair');
 clean();log('COORDINATION DONE')
}
