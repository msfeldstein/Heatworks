{
 clean();const reference=JSON.stringify(model),net=s(0);
 choose('page','tree');choose('treeNames');layout('tree');await shot(130);
 const search=$('sxSearch');search.value='turbine';search.dispatchEvent(new Event('input',{bubbles:true}));
 check($('sxInventory').querySelectorAll('.sxMachine').length===3,'type search');
 choose('treeMatch');choose('treeIsolate');
 check(objects.size===3&&beforeOrNot(),'visibility only');
 function beforeOrNot(){return JSON.stringify(model)===reference&&near(s(0),net)}
 layout('solo');choose('treeFrameAll');await shot(131);choose('treeShow');
 check(objects.size===11&&beforeOrNot(),'restore');
 choose('treePick',2);choose('treeName');$('sxTag').value='<x>';choose('treeTag');
 check($('sxTagError').textContent&&!find(2).alias,'tag character guard');
 $('sxTag').value='HP-A';choose('treeTag');check(find(2).alias==='HP-A'&&title(find(2)).includes('HP-A'),'tag name');
 choose('treeLock',2);const state=JSON.stringify(model);
 check(find(2).fixed,'locked');
 choose('treeArrange');choose('jog','x+');check(JSON.stringify(model)===state,'locked jog');
 act('remove');check(JSON.stringify(model)===state,'locked deletion');
 choose('page','tree');choose('treeLock',2);sdSelect([2,4]);tapKey('h','KeyH');check(objects.size===9,'hide selected');
 tapKey('H','KeyH',{shiftKey:true});check(objects.size===11,'restore all');
 const s1=JSON.stringify(model);choose('treeService','steam');check(JSON.stringify(model)===s1&&pipes.children.length<model.links.length,'hide steam');
 choose('treeShow');clean();
 log('INDEX DONE')
}
