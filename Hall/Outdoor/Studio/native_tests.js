try{
 const {S,command,sdSelect,sdLine,setPage,screen,shiftParts}=studio;
 const choose=(key,v=null)=>{
  const options=[...root.querySelectorAll('[data-sd="'+key+'"]')];
  const item=options.find(o=>(v===null||o.dataset.val===String(v))&&o.getClientRects().length>0&&!o.disabled);
  if(!item)throw Error('Cannot reach '+key+' '+v+' on '+S.page);
  item.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}))
 };
 const enter=(k,v)=>{
  const t=root.querySelector('[data-sdfield="'+k+'"]');
  if(!t)throw Error('Cannot find '+k);
  t.value=String(v);if(!t.reportValidity())throw Error('Out of range '+k+' '+v);
  t.dispatchEvent(new Event('change',{bubbles:true}))
 };
 const near=(a,b)=>Math.abs(a-b)<.0005;
 const checkUI=(tag)=>{
  const floor=stage.getBoundingClientRect(),panel=$('panel9'),page=$('sdPage');
  const data=[$('bar9'),$('stock9'),page,panel,$('dock9')].map(e=>e.scrollWidth-e.clientWidth);
  log('STUDIO layout',tag,floor.width,floor.height,data,$('sdModal').open&&$('sdModal').scrollWidth-$('sdModal').clientWidth);
  check(data[1]<4&&data[2]<4&&data[3]<5,'fit '+tag)
 };
 replace(demo());frame();setPage('parts');checkUI('entry');await snap(41);
 const baseSteel=objects.get(2);
 drawPlant();check(objects.get(2)===baseSteel,'reuse static equipment');
 choose('page','layout');choosePart(2);choose('train');
 check(S.ids.length===4&&S.ids.includes(10),'shaft selection reaches generator');
 $('unitY').click();await pause(260);checkUI('set');await snap(42);
 const prior=JSON.stringify(model),initial=old.length;
 choose('jog','y+');
 check(objects.get(2)!==baseSteel,'invalidate moved frame');
 check(find(2).y===12.5&&find(10).y===12.5&&old.length===initial+1,'atomic sub-metre layout change');
 act('undo');check(JSON.stringify(model)===prior,'undo a train');
 sdSelect([2,4,5,10]);choose('saveGroup');$('sdName').value='Train A';$('sdNameOK').click();
 check(model.groups[0].ids.length===4,'named set');
 choose('duplicate');const copied=S.ids.slice();
 check(model.parts.length===15&&copied.length===4&&model.links.some(l=>copied.includes(l[0])&&copied.includes(l[2])),'duplicate internal couplings');
 choose('deleteSet');check(model.parts.length===11&&validBay(model),'remove set');
 choose('recall',0);choose('projection');choose('bearing','plan');await snap(43);
 check(cam.isOrthographicCamera&&S.ids.length===4,'parallel projection');
 choose('saveView');$('sdNameOK').click();choose('projection');choose('view',0);
 check(cam.isOrthographicCamera,'recall view projection');choose('projection');
 replace(demo());$('unitY').click();sdLine(2);choose('pin');
 check(validBay(model)&&pipeSpec(model.links[2]).via.length>0,'manual centreline');
 choose('focusLine',2);await pause(240);checkUI('pins');await snap(44);
 const routeBefore=route(model.links[2]).len;
 S.selectedPoint=1;studio.syncUI();
 const p=pipeSpec(model.links[2]).via[1];
 const input=root.querySelector('[data-coordinate="via"][data-dim="y"]');input.value=p[1]+5;
 choose('submitXYZ','via');check(route(model.links[2]).len!==routeBefore,'move a waypoint');
 act('undo');sdLine(0);choose('pipeTab','size');
 const w=s(0);enter('run.id',250);
 check(solution.solved&&s(0)<w,'smaller main reduces output');
 choose('sizeStudy');checkUI('bore');await snap(45);
 choose('useBore',350);check(solution.solved&&near(s(0),w),'bore study applies and restores');
 choose('pipeTab','items');choose('addItem',0);enter('itemState.0',2);
 check(!solution.solved&&solution.faults.some(f=>f.line===0),'closed gate blocks start');
 openProcess();check(pdDialog.open&&pdDialog.textContent.includes('Closed')&&pdDialog.querySelector('[data-edge="0"] [data-fitting="0"]'),'P&ID shut valve');
 pdDialog.close();await pause(100);
 enter('itemState.0',0);check(solution.solved,'open gate recovers');
 openProcess();
 check(pdDialog.textContent.includes('Pressure loss')&&pdDialog.textContent.includes('350 mm'),'P&ID true bore and friction');
 await snap(106);pdDialog.querySelector('[data-fit="0"]').click();await pause(230);
 check(!pdDialog.open&&line===0&&S.pipeTab==='items','P&ID locates fitting');
 enter('itemState.0',1);choose('steamTrace',0);
 check(S.steamInspect?.worst?.name==='Gate valve','identify throttle loss');
 await snap(109);choose('steamVar',1);choose('steamVar',2);choose('steamMax',0);
 check(S.probe&&line===0,'steam profile to 3D');
 enter('itemState.0',0);
 sdLine(2);check(pipeSpec(model.links[2]).via.length>0&&pipeSpec(model.links[0]).items.length===1,'edits stay on tagged lines');
 const saved=clone(model);await pause(230);
 const expected=JSON.stringify(saved),loaded=await disk.readslot(0);
 check(JSON.stringify(JSON.parse(loaded))===expected,'pipe settings survive native save');
 replace(blank());replace(JSON.parse(loaded));
 check(solution.solved&&validBay(model),'native reload passes network solve');
 setPage('inspect');choose('review','power');await snap(46);choose('closeDialog');
 choosePart(6);choose('flowStudy');await snap(47);
 choose('useFlow',120);check(find(6).flowPct===120&&solution.shell&&Math.abs(s(86))<1e-6,'condenser study applied');
 enter('labels','speed');$('unitY').click();await snap(48);
 choose('check');choose('review','clash');choose('showScan');
 check(S.labels==='clash','clearance inspection');
 command('photo','');check(root.classList.contains('sdPhoto'),'cinematic view');command('photo','');
 replace(demo());frame();setPage('parts');
 {
  setPage('inspect');
  const baseline=JSON.stringify(model),net=s(0),annual=s(64);
  choose('annual');check(S.year.rows.length===4&&near(net,s(0)),'four cooling choices');
  enter('year.plan',0);
  check(near(annual,yearPrice(S.year.rows[0],65,100).margin),'annual result agrees');
  choose('pinYear');check(S.year.rows.length===5,'design pinned');
  enter('year.plan',3);enter('year.price',120);enter('year.index',125);
  choose('pickYear',2);checkUI('annual');await snap(107);
  check(S.year.rows[0].blocked>1000&&S.year.rows[2].blocked===0,'blocked summer hours');
  choose('useYear',2);check(find(9).k==='hybrid'&&live===false&&solution.solved,'adopt hybrid study');
  choose('annual');choose('pickYear',1);check(S.year.rows[1].kind==='wet'&&S.year.rows[0].kind==='hybrid','pin independent of current design');
  choose('unpinYear');choose('closeDialog');act('undo');
  check(JSON.stringify(model)===baseline&&near(s(0),net),'annual study restored original');
  setPage('parts');log('ECONOMICS DONE')
 }
 {
  replace(tender(0));sdLine(9);choose('pipeTab','shape');choose('routeStudy');
  check(S.pathList.total>10&&!S.pathList.chosen[0].ready,'route planner finds alternatives');
  const k=S.pathList.chosen.findIndex(o=>o.ready&&!o.hits.length);
  check(k>0,'clear feasible alternative');
  choose('pathOption',k);checkUI('route planner');await snap(108);
  const next=S.pathList.chosen[k];
  choose('applyPath',k);check(near(s(0),next.net)&&solution.solved&&!solution.faults.length,'restore suction with alternate path');
  act('undo');check(solution.faults.some(f=>f.line===9),'undo new path');
  replace(demo());sdLine(9);const len=route(model.links[9]).len;choose('pin');
  check(near(route(model.links[9]).len,len),'sloped leg unchanged when pinned');
  replace(demo());setPage('parts');frame();log('PATHS DONE')
 }
 // VISUAL_TESTS
 // ADD_NATIVE
 log('STUDIO DONE')
}catch(e){console.error('OUTDOOR fail studio '+e.message+' '+e.stack)}
return;
