// Executed only by the native unattended QA page with separate storage.
setTimeout(async()=>{
 const log=(...a)=>console.log('OUTDOOR '+a.join(' '));
 const check=(ok,msg)=>{if(!ok)throw Error('OUTDOOR fail '+msg);log('pass',msg)};
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 function diagnose(){
  log(model.name,validBay(model),solution.solved,solution.length,solution.piping,s(0),solution.faults.map(f=>f.msg).join(' / '));
 }
 try{
  diagnose();
  check(insideSite(make('wet',260,0,25))&&!insideSite(make('wet',261,0,25)),'parcel bounds');
  check(size(find(9))[2]===116&&size(find(6))[2]===11&&route(model.links[4]).len===1,'tower and exhaust');
  const lifted=demo();lifted.parts.filter(p=>p.y===12).forEach(p=>p.y=21);
  replace(lifted);check(route(model.links[4]).len===10&&get(20)===0,'ten metre exhaust');
  replace(demo());
  const h0=solution.banks?.get(11)?.head,net=s(0),price=s(8),npsh=solution.banks?.get(11)?.available;
  edit(()=>find(9).x+=65);diagnose();
  log('change',h0,solution.banks?.get(11)?.head,net,s(0),price,s(8));
  check(solution.banks?.get(11)?.head>h0&&s(0)<net&&s(8)>price&&solution.banks.get(11).available<npsh,'length, cost, head, NPSH and net export');
  act('undo');check(find(9).x===97,'undo');
  for(const b of [profile9('atom'),profile9('gas'),profile9('geo'),twin9(),siteCopy].filter(Boolean)){
   replace(b);diagnose();check(solution.solved&&!solution.faults.length,b.name+' solved')
  }
  for(const k of ['hybrid','dry','river','wet']){
   replace(demo());edit(()=>{if(k==='wet')find(9).cells=true;else switch11(find(9),k)});diagnose();check(solution.solved&&!solution.faults.length,k+' cooling')
  }
  replace(demo());const visible=solution.length;
  edit(()=>model.cfg.buried=1);
  check(solution.solved&&solution.length>visible&&model.links.some(l=>route(l).pts.some(v=>v.y<0)),'buried mains');
  projects();$('reserve12').click();diagnose();
  check(solution.banks.get(11).redundant,'standby capacity');
  const marks=()=>objects.get(11).children.filter(v=>v.userData.pumpNumber).map(o=>o.material.color.getHex());
  check(marks().length===3&&marks()[2]===gold,'standby motor indication');
  act('curves');$('trip12').click();$('apply12').click();check(!solution.faults.length,'single outage held');
  check(marks()[0]===finishColors.safety&&marks()[2]===0x15bf9b,'trip and reserve dispatch indicators');
  edit(()=>find(11).bank.level=-15);check(solution.faults.some(f=>f.msg.includes('cavitation')),'cavitation blocks start');
  replace(demo());choosePart(11);act('settings');act('move');
  $('test9').click();check(live,'live');$('test9').click();act('move');frame();
  check(JSON.parse(await disk.readslot(0)).parts.length===11,'save');
  act('chart');check($('diagrams').open,'cycle charts');$('done5').click();
  const saved=JSON.parse(await disk.readslot(0));replace(blank());replace(saved);check(solution.solved,'reload');
  arm('hp');
  const r=surface.getBoundingClientRect(),pt=new V(35,0,28).project(cam);
  preview9({clientX:r.left+(pt.x+1)*r.width/2,clientY:r.top+(1-pt.y)*r.height/2});
  check(validSpot&&Math.abs(carry.x-35)<1,'place from rack');
  drop9();check(!solution.solved&&solution.faults.length>0,'disconnected turbine blocks start');act('undo');
  $('gridY').click();$('gridY').click();$('houseY').click();$('houseY').click();
  check(!showGrid&&!showHouse&&solution.solved,'grid, enclosure, restore');
  replace(demo());
  const closedExample=demo();closedExample.parts[6].k='closed';
  replace(closedExample);check(solution.solved&&!solution.faults.length,'closed feedwater heater');
  const savedClosed=JSON.stringify(model);choosePart(7);act('inspect');act('waterCut');
  check(inspection.section&&objects.get(7).children.length>500,'closed U-tubes');
  act('inspect');check(JSON.stringify(model)===savedClosed,'closed heater restored');
  replace(demo());
  const previous=JSON.stringify(model),priorMW=s(0),priorCost=s(8);
  for(const p of model.parts.filter(p=>isWaterEquipment(p)||[...turbines,'gen','cond'].includes(p.k))){
   choosePart(p.id);act('inspect');
   check(objects.size===1&&objects.has(p.id)&&pipes.children.length===0,'inspect '+p.k);
   if(isWaterEquipment(p)){
    const old=objects.get(p.id).children.length;
    const button=document.querySelector('[data-do="waterCut"]');
    check(!!button,'section control '+p.k);button.click();
    check(inspection.section&&objects.get(p.id).children.length!==old,'internal model '+p.k);
    act('waterCut');check(objects.get(p.id).children.length===old,'close section '+p.k)
   }
   act('inspect')
  }
  check(priorMW===s(0)&&priorCost===s(8),'no change to power or capital');
  act('move');check(!inspection&&objects.size===model.parts.length&&JSON.stringify(model)===previous,'inspection restores plant');
  {
   const rect=surface.getBoundingClientRect();
   const mouse=(x,y,button=0)=>({clientX:rect.left+rect.width*x,clientY:rect.top+rect.height*y,button,preventDefault(){}});
   const pixel=(point)=>{const v=point.clone().project(cam);return new T.Vector2(v.x*rect.width*.5,-v.y*rect.height*.5)};
   const pivotEvent=mouse(.61,.48);
   choosePart(10);act('inspect');
   const box=surface.getBoundingClientRect();
   pivotEvent.clientX=box.left+box.width*.57;pivotEvent.clientY=box.top+box.height*.49;
   const picked=pick9(pivotEvent);
   check(picked.id===10&&!!picked.point,'generator surface picked');
   const before=pixel(picked.point),eye=cam.position.clone(),g=prepareNavigation(pivotEvent);
   dragCamera(g,115,42);
   check(g.kind==='orbit'&&before.distanceTo(pixel(picked.point))<.02&&cam.position.distanceTo(eye)>1,'orbit pins off-axis generator point');
   pivotMark.hidden=true;
   const wheelPoint=pick9(pivotEvent).point,beforeWheel=pixel(wheelPoint),dist=cam.position.distanceTo(wheelPoint);
   wheelCamera({...pivotEvent,deltaY:-120,deltaMode:0});
   check(pixel(wheelPoint).distanceTo(beforeWheel)<.02&&cam.position.distanceTo(wheelPoint)<dist,'wheel keeps cursor over surface');
   act('inspect');act('move');frame();
   const machine=find(9);
   const loc=new V(machine.x,machine.y+42,machine.z).project(cam);
   const rc=surface.getBoundingClientRect();
   const towerHit={...mouse(0,0),clientX:rc.left+(1+loc.x)*rc.width/2,clientY:rc.top+(1-loc.y)*rc.height/2};
   check(prepareNavigation(towerHit).kind==='orbit'&&prepareNavigation({...towerHit,ctrlKey:true}).kind==='part','default orbit and Ctrl move');
   $('move9').click();check(prepareNavigation(towerHit).kind==='part','Move tool still drags installed equipment');
   $('orbitY').click();
   center.set(-152,17,45);angle=.82;elevation=.082;range=3;applyCamera();
   const m=mouse(.5,.5,1),pan=prepareNavigation(m),start=center.clone(),target=pixel(start);
   dragCamera(pan,60,48);
   const moved=pixel(start).sub(target);
   check(pan.kind==='pan'&&moved.x>100&&moved.y>80&&Math.abs(moved.x/60-moved.y/48)<.005,'responsive screen-plane pan at 3 m');
   const fast=prepareNavigation({...m,shiftKey:true});
   check(Math.abs(fast.units/pan.units-4)<1e-6,'fourfold traverse');
   check(JSON.stringify(model)===previous&&priorMW===s(0)&&priorCost===s(8),'navigation leaves design and solver untouched');
   frame()
  }
  $('valleyY').click();
  check(!walking&&!inspection&&cam.position.x<-200&&cam.position.y>50,'valley overlook');
  zoomBy(8);check(cam.position.y>500,'wide orbit clears terrain');
  $('home9').click();check(JSON.stringify(model)===previous&&s(0)===priorMW,'return from valley preserves plant');
  {
   replace(profile9('atom'));
   const nuclear=JSON.stringify(model),mwBefore=s(0),costBefore=s(8),rx=find(1);
   check(rx.k==='atom'&&solution.solved&&!solution.faults.length,'PWR starts at new scale');
   check(size(rx).join(',')==='68,56,59'&&size({...rx,r:1}).join(',')==='56,68,59','PWR rotated envelope');
   check(!insideSite({...rx,x:273})&&savedEnvelopeFits({...rx,x:273}),'preserve old boundary drafts');
   choosePart(1);const control=document.querySelector('[data-do="inspect"]');
   check(!!control,'PWR inspection control');control.click();
   check(inspection?.id===1&&objects.size===1&&pipes.children.length===0,'PWR isolated');
   const group=objects.get(1);
   check(group.children.length>500&&group.children.some(v=>v.geometry===section('pwrCrown')),'PWR exterior details');
   act('inspect');act('move');
   check(nuclear===JSON.stringify(model)&&mwBefore===s(0)&&costBefore===s(8),'PWR state unchanged after inspection');
   replace(demo());frame()
  }
  /*PROCESS_TESTS*/
  frame();log('REGRESSION DONE')
 }catch(e){console.error(e.stack);replace(demo())}
 const snap=async n=>{
  await pause(1100);
  const bytes=new Uint8Array(new Float32Array([n]).buffer);
  await disk.push('capture',btoa(String.fromCharCode(...bytes)));
  await pause(500)
 };
 /*WATER_SHOTS*/
 await snap(1);$('unitY').click();await snap(2);
 $('cutY').click();await snap(3);
 $('cutY').click();$('walkY').click();await snap(4);
 $('home9').click();$('houseY').click();await snap(5);
 $('houseY').click();$('wideY').click();$('gridY').click();await snap(6);
 $('gridY').click();$('home9').click();
 /*VALLEY_SHOTS*/
 for(const [id,n,yaw,tilt] of [[2,7,-.53,.32],[10,8,.86,.27],[6,9,.93,.14]]){
  const part=find(id);
  if(id===6){inspectPart(part);await snap(n);endInspection()}
  else{angle=yaw;elevation=tilt;fitParts([part]);zoomBy(1.06);await snap(n)}
 }
 $('home9').click();log('views done')
},1200);
