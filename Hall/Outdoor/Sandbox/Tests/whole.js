{
 clean();await studio.shelfReady;
 const shelf=studio.shelf,idx=shelf.plans.length;
 const b=highLine();b.cfg.basin={use:622,rate:1.26};b.views=autoFlight(b);replace(b);
 const snap=JSON.stringify(model);
 choose('page','plans');choose('planWhole');await pause(115);
 check($('sdModal').open,'save full plant');
 $('sxName').value='Steam works '+shelf.g;layout('save unit');await shot(367);
 choose('planConfirm');await pause(535);
 const item=shelf.plans[idx];
 check(item?.wholeUnit&&item.sitePlan.runs.length===b.sitePlan.runs.length&&item.views.length===8&&!item.district,'isolated full plan');
 check(unpackShelf(await disk.readslot(shelf.slot)).plans[idx].cfg.basin.rate===1.26,'backup retains price');
 check(JSON.stringify(model)===snap,'save does not touch original');
 choose('planUnitPlace',idx);
 check(S.stamp?.unit,'unit placement');
 tapKey('r','KeyR');
 for(const t of root.querySelectorAll('[data-coordinate="plan"]'))t.value=({x:-545,z:-130,y:b.parts[0].y})[t.dataset.dim];
 choose('stampMove');choose('stampFocus');await shot(368);check(root.querySelectorAll('.sxSiteGhost path').length>3,'site works preview');choose('stampCommit');
 check(!S.stamp&&model.district&&stationReport(model).totals.ready===2,'full copy comes online');
 check(!model.wholeUnit&&model.views[0].yaw===b.views[0].yaw-Math.PI/2,'rotate views');
 check(near(civilCost(model),civilCost(b),.02)&&model.cfg.basin.rate===1.26,'keep steel and settings');
 choose('campusFit');await shot(369);act('undo');
 check(JSON.stringify(model)===snap,'undo unit');
 replace(demo());choose('page','plans');
 choose('planUnitOpen',idx);check(!model.district&&model.sitePlan.runs.length===b.sitePlan.runs.length&&model.views.length===8&&!model.wholeUnit,'open full working copy');
 act('undo');check(model.name===demo().name,'undo open');
 choose('page','plans');choose('planRemove',idx);await pause(115);choose('planConfirm');await pause(500);
 check(shelf.plans.length===idx,'remove library entry');
 clean();log('WHOLE DONE')
}
