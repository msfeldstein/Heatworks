{
 clean();choose('page','plans');choose('sxFreight');
 check(validBay(model)&&solution.solved&&!solution.faults.length&&siteConflicts(model,solution.paths).length===0,'yard solution');
 angle=.98;elevation=.24;center.set(-30,17,-2);range=236;applyCamera();await shot(208);
 center.set(-109,4,0);angle=-.24;elevation=.13;range=41;applyCamera();await shot(209);
 center.set(-28,4,43);angle=.91;elevation=.18;range=74;applyCamera();await shot(210);
 choose('page','plans');choose('sxNorthbank');
 check(validBay(model)&&S.report.totals.ready===4&&near(S.report.totals.net,1296.4288,.01),'northbank generating');
 choose('campusFit');await shot(211);layout('campus plus');
 choose('unitFocus',4);
 check(model.district.focus===4&&solution.solved&&solution.green&&solution.green.count===2783,'solar focus');
 choose('unitFocus',1);choose('unitJump',1);await shot(212);
 check(!projection.badMeshes(),'mill valid rendering');clean();log('YARD DONE')
}
