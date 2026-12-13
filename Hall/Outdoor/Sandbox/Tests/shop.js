{
 clean();replace(lakeshore());const net=s(0),money=s(63);
 $('houseY').click();check(showHouse,'automatic shell');await shot(201);$('houseY').click();
 choose('page','site');choose('shopFit',0);
 const house=()=>shopEntries()[0];
 const structure=()=>house().v,checks=()=>shopConflicts(model,structure(),solution.paths);
 check(house()&&validBay(model)&&near(money+structure().cost/1e6,s(63),.002)&&near(net,s(0)),'enclose lakeshore train');
 check(!checks().issues.length&&checks().lines.links.length>4,'through wall openings');
 layout('building');await shot(202);
 enter('work.7',1);enter('work.8',2);enter('work.9',2);enter('work.11',40);
 choose('shopSkin',2);choose('shopFocus');await shot(203);
 choose('shopSkin',0);choose('shopInterior');await shot(204);
 choose('shopHook');await shot(205);choose('shopFocus');
 enter('work.5',15);check(checks().issues.length,'low roof warning');act('undo');
 check(structure().h>35,'height undo');
 choose('shopSkin',3);await shot(206);
 choose('shopNone');choose('shopHide');check(showHouse,'hide fitted buildings');choose('shopHide');
 const b=layoutPlan(model,{x:-620,y:0,z:-310},1);
 check(b&&validBay(b)&&shopEntries(b)[0].v.r===1,'rotate structural blueprint');
 clean();setPage('site');setPage('site');choose('bearing','plan');center.set(-10,0,0);range=216;applyCamera();
 await pause(170);
 const at=(obj,kind,x,z)=>{
  const rect=stage.getBoundingClientRect(),loc=screen(new V(x,0,z));fire(obj,kind,rect.left+loc.x,rect.top+loc.y)
 };
 choose('brush',6);
 at(surface,'pointerdown',-38,-24);at(surface,'pointermove',24,21);at(surface,'pointerup',24,21);
 check(house()&&S.patch===0,'draw custom shop');
 await pause(240);await shot(207);
 const window0=structure().x;
 const grip=root.querySelector('[data-work="shift"]');
 at(grip,'pointerdown',-7,-1);at(surface,'pointermove',-2,-3);at(surface,'pointerup',-2,-3);
 check(near(structure().x,window0+5,.8),'translate footprint');
 choose('workRepeat');check(shopEntries().length===2,'repeat civil item');choose('workTurn');
 check(shopEntries()[1].v.r===1,'turn duplicate');
 act('undo');act('undo');act('undo');check(near(structure().x,window0),'undo civil layout');
 check(!projection.badMeshes(),'no malformed building instances');
 clean();log('SHOP DONE')
}
