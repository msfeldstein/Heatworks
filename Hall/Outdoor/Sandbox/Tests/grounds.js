{
 clean();replace(lakeshore());choose('page','site');choose('bearing','iso');
 center.set(0,8,0);range=610;angle=.68;elevation=.37;applyCamera();
 const original=JSON.stringify(model);
 const count=()=>clearStand(coverInputs(model)).length;
 check(count()>2250,'woodland preset');
 layout('landscape');await shot(351);choose('coverMode',1);check(count()>780&&count()<2000,'belt preset');await shot(352);
 choose('coverMode',0);check(count()===0,'cleared');await shot(353);
 act('undo');act('undo');check(JSON.stringify(model)===original,'restore cover');
 choose('serviceRoad');layout('road');await shot(354);choose('roadLay');
 check(model.sitePlan.runs.at(-1)[3]===300,'eastern connection');
 const ix=model.sitePlan.runs.length-1;
 check(!siteConflicts(model,solution.paths).some(r=>r.idx===ix),'clear road');
 act('undo');check(JSON.stringify(model)===original,'remove access');
 replace(northbank());choose('page','site');choose('serviceRoad');
 const to=v=>{const el=$('sxRoadTo');el.value=v;el.onchange()};
 to('4');layout('link farm');await shot(355);
 const basis=civilCost(model),n=model.sitePlan.runs.length;
 choose('roadLay');check(model.sitePlan.runs.length===n+3&&civilCost(model)>basis,'three roads to field');act('undo');
 replace(helios());choose('page','site');choose('serviceRoad');
 to('north');await shot(356);choose('roadLay');
 check(model.sitePlan.runs.at(-1)[4]===-600,'northern road');
 const issues=siteConflicts(model,solution.paths);
 check(!issues.some(r=>r.idx>=2),'clear of mirrors');
 const bad=roadScene(model,solution.paths);bad.blocks.push([-1500,-600,300,600]);
 check(!connectRoad(bad,'near'),'fully obstructed');
 replace(lakeshore());choose('page','site');
 choose('serviceRoad');choose('roadLay');choose('page','units');choose('stationStart');choose('stationClean');
 center.set(-6,22,-2);angle=.68;elevation=.37;range=523;applyCamera();await shot(357);
 center.set(-52,26,-6);angle=.57;elevation=.21;range=379;applyCamera();await shot(358);
 tapKey('l','KeyL');await shot(359);tapKey('h','KeyH');choose('stationExit');
 clean();log('GROUNDS DONE')
}
