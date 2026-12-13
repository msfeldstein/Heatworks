clean();replace(lakeshore());
const original=JSON.stringify(model),price=civilCost(model),power=s(0);
sdSelect([6]);choose('page','site');choose('soilFit');check(S.exc?.seat&&S.exc.g.y===-6,'fit condenser excavation');
enter('soil.w',36);enter('soil.d',26);enter('soil.y',-7);
choose('soilFrame');choose('bearing','iso');layout('civil fit');await shot(410);
choose('soilApply');
check(validBay(model)&&model.grades?.length===1&&find(6).y===-7,'real below grade placement');
check(civilCost(model)>price&&solution.solved&&!solution.faults.length&&Math.abs(power-s(0))>.001,'longer run and cost');
check(travelHeight(-5,0,true)===-7&&travelHeight(-28,0,true)>=0,'walk datum');
check(JSON.stringify(model)!==original,'earth revision');
sdSelect([6]);choose('page','tree');choose('treeIsolate');choose('treeFrameAll');await shot(411);
choose('treeShow');choose('page','parts');choose('page','site');choose('soilEdit',0);choose('soilRemove');
check(!model.grades&&find(6).y===0,'reverse grade');
act('undo');check(find(6).y===-7&&validBay(model),'undo grade');
act('undo');check(JSON.stringify(model)===original&&near(s(0),power),'restore duty');
choose('page','site');choose('soilDraw');
check(S.tool==='civil'&&S.excDraw,'drag excavation');
tapKey('Escape','Escape');check(!S.excDraw,'cancel excavation');clean();
log('EARTH DONE')