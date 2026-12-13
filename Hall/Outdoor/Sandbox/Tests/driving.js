clean();replace(lakeshore());choose('page','layout');sdSelect([4,5]);
const initial=JSON.stringify(model);
choose('setSpan','x');
check(validBay(model)&&model.spans[0].d===20,'LP pitch linked');
sdSelect([5,12]);choose('setSpan','x');choose('zeroSpan','y');
check(model.spans.length===3&&validBay(model),'LP chain');
sdSelect([4,5]);choose('focusSelection');layout('LP spacing');await shot(402);
$('hwSpanx').value=21.25;choose('setSpan','x');
check(near(find(4).x,-25)&&near(find(5).x,-3.75)&&near(find(12).x,16.25),'edit cascades');
sdSelect([12]);choose('jog','x+');
check(near(find(4).x,-24.5)&&near(find(5).x,-3.25)&&near(find(12).x,16.75),'reverse drive');
sdSelect([4,12]);const prior=JSON.stringify(model);
choose('setSpan','x');check(JSON.stringify(model)===prior,'no cycle');
sdSelect([5,12]);choose('dropSpan',2);
check(model.spans.length===2,'release');
for(let n=0;n<6;n++)act('undo');
check(JSON.stringify(model)===initial,'single step history');
check(validBay(model)&&solution.solved&&!solution.faults.length,'Lakeshore restored');
clean();log('DRIVING DONE')
