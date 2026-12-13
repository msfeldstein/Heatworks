{
 clean();sdSelect([10]);choose('page','layout');choose('deleteSet');
 const loose=JSON.stringify(model);$('pipe9').click();choose('wireCommit','5-R');
 check(pending&&$('sxGrowPick'),'grow at shaft port');await shot(132);choose('growMachine');
 check(S.stamp?.pair&&S.stamp.plan.parts[0].k==='gen','generator offered');
 layout('grow');await shot(133);choose('stampCommit');
 check(model.parts.length===11&&solution.solved&&!solution.faults.length&&near(s(0),180.587,.1),'shaft growth');
 act('undo');check(loose===JSON.stringify(model),'growth undo');
 clean();$('pipe9').click();choose('wireFilter','all');choose('wireCommit','3-s');
 check(!$('sxGrowPick'),'no accidental existing branch replacement');
 clean();replace(lakeshore());$('pipe9').click();choose('wireFilter','all');choose('wireCommit','3-s');
 const options=$('sxGrowPick');check(options&&[...options.options].some(t=>t.textContent.includes('LP turbine')),'branch expansion');
 choose('growMachine');check(S.stamp?.pair,'new LP from header');
 if(!S.stamp.loose)choose('stampLoose');
 const pos=new V(60,0,25),at=screen(pos),b=stage.getBoundingClientRect();
 fire(surface,'pointermove',b.left+at.x,b.top+at.y);
 await shot(134);choose('stampCommit');
 check(validBay(model)&&model.links.filter(l=>l[0]===3&&l[1]==='s').length===4,'preserve LP header');
 clean();log('GROW DONE')
}
