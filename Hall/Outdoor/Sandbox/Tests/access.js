{
 clean();choose('page','plans');choose('sxHighLine');
 const errors=()=>accessProblems(model,solution.paths);
 log('SX raised',S.page,S.patch,errors().map(r=>r.label));
 check(S.page==='site'&&S.patch===0&&solution.solved&&!solution.faults.length,'enter elevated example');
 check(validBay(model)&&siteConflicts(model,solution.paths).length===0,'clear service level');
 const cost=civilCost(model);
 layout('catwalk');await shot(277);
 choose('deckVisit',0);check(walking,'enter gallery');await shot(278);
 check(near(cam.position.y,13.92,.004),'camera at eye height');
 placeFeet(25.95,7);applyCamera();check(near(cam.position.y,13.92,.01),'walk to east deck');
 placeFeet(26,12);placeFeet(45,31);applyCamera();
 check(cam.position.y<1.84,'stair descent');
 placeFeet(26,12);applyCamera();check(near(cam.position.y,13.92,.01),'stair ascent');
 placeFeet(26,7);angle=.26;elevation=-.09;applyCamera();await shot(279);
 walkMode(false);choose('selectWork',2);
 choose('deckLook',2);await shot(280);choose('selectWork',1);enter('elev.6',17);
 check(errors().some(r=>r.idx===1)&&civilCost(model)>cost,'deck disconnect');layout('deck');await shot(281);
 act('undo');check(!errors().length&&near(civilCost(model),cost,.01),'deck restored');
 choose('selectWork',5);layout('rack');await shot(282);
 const rack=patchInfo(model.sitePlan.runs[5]);
 $('sxSeat').value='7';$('sxTier').value='1';choose('rackPreview');await pause(768);
 check(S.bench?.summary&&S.bench.changes.size===1&&S.bench.i===7,'rack proposed');
 await shot(283);choose('benchApply');check(near(model.pipework[lineTag(model.links[7])].via[1][1],10.023,.01),'upper level routed');
 check(validBay(model)&&near(cost,civilCost(model)),'pipe changes do not duplicate steel cost');act('undo');
 check(near(model.pipework[lineTag(model.links[7])].via[0][1],7.523,.001),'undo rack run');
 const b=layoutPlan(model,{x:-500,y:0,z:-216},1);
 check(b&&validBay(b)&&near(civilCost(b),cost,.02),'rotating elevated kit');
 choose('page','site');choose('bearing','plan');center.set(-6,0,48);range=181;applyCamera();await pause(110);
 const point=(obj,kind,x,z)=>{
  const rect=stage.getBoundingClientRect(),loc=screen(new V(x,0,z));
  fire(obj,kind,rect.left+loc.x,rect.top+loc.y)
 };
 choose('brush',16);point(surface,'pointerdown',-27,61);point(surface,'pointermove',17,41);point(surface,'pointerup',17,41);
 const last=()=>model.sitePlan.runs.at(-1);check(last()[0]===16&&last()[1]!==last()[3]&&last()[2]!==last()[4],'draw diagonal catwalk');
 const u=last()[1],z=last()[2];
 await pause(220);
 log('SX access grip',S.patch,S.page,S.tool,!!S.drag,root.querySelectorAll('[data-work]').length);
 const grip=root.querySelector('[data-work="12"]');
 point(grip,'pointerdown',u,z);point(surface,'pointermove',u-4,z+2);point(surface,'pointerup',u-4,z+2);
 check(last()[1]===u-4&&last()[2]===z+2,'diagonal grip');
 await shot(284);choose('workTurn');act('undo');act('undo');act('undo');
 check(near(civilCost(model),cost,.01)&&!projection.badMeshes(),'height complete');
 check(S.patch===-1,'no dangling site selection');command('photo','');studio.projectionMode(false);
 for(const [i,target,dist,yaw,tilt] of [[285,[-6,13,4],92,.473,.247],[286,[23,12,9],33,1.132,.214],[287,[-12,13,5],28,1.498,.082],[288,[-42,7,17],25,-.732,.35]]){
  center.set(...target);angle=yaw;range=dist;elevation=tilt;applyCamera();await shot(i)
 }
 if(S.sheet)command('photo','');clean();log('ACCESS DONE')
}
