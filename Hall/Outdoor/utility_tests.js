try{
 const previous=await avRead(disk);
 if(previous.c&&previous.c.month===6){
  check(previous.c.fleet[2]&&previous.c.storage===1&&previous.c.ledger.length===6,'career recovered across Unreal launches')
 }
 const testYear=async (difficulty,policy)=>{
  const c=avNew(avDesign(0),difficulty);
  for(let m=0;m<12&&!avSum(c).over;m++){
   if(policy==='grow'){
    for(const [earliest,i] of [[2,2],[5,1],[8,3],[9,4]]){
     if(m>=earliest&&!c.fleet[i]&&c.cash>=avSites[i].bond*1e6+1e6)avChange(c,'acquire',i,avDesign(i))
    }
    if(c.fleet[2]&&c.lines[1]<1&&c.cash>10e6)avChange(c,'line',1);
    if(c.fleet[1]&&c.lines[0]<1&&c.cash>7e6)avChange(c,'line',0);
    c.fleet.forEach((u,i)=>{if(u&&u.h<=60)avChange(c,'service',i)})
   }
   const stats=avPerformance(c);
   const plans=avOffers.map((v,i)=>avPlan({...c,offer:i},stats));
   const objective=r=>r.row.margin-(difficulty?Math.max(0,.98*r.row.required-r.row.sold)*500:0);
   const bid=policy==='fail'?5:plans.reduce((a,r,i)=>objective(r)>objective(plans[a])?i:a,0);
   avChange(c,'offer',bid);
   const row=plans[bid].row;avClose(c,row);
   log('UTILITY month',difficulty,m+1,bid,Math.round(c.cash/1e5)/10,Math.round(row.reliability*100),c.fleet.filter(Boolean).length,stats.map(q=>q?.points.length||0).join(','));
   check(avValid(c),'valid ledger month '+m)
  }
  const result=avSum(c);
  log('UTILITY result',difficulty,policy,Math.round(result.sold/1000),result.reliability,Math.round(result.profit/1e6),result.count,result.win);
  return c
 };
 for(let i=0;i<5;i++){
  const b=avDesign(i);
  check(validBay(b),'commissionable blueprint '+i);
  for(let w=0;w<=2;w++){
   const info=avStudy(b,w);
   log('UTILITY point',i,w,info.points.map(q=>q.load+'='+Math.round(q.net)).join(' '),info.issue,Math.round(info.fixed),Math.round(info.cap/1e6))
  }
 }
 const first=await testYear(0,'grow'),hard=await testYear(1,'grow'),lost=await testYear(0,'fail');
 check(avSum(lost).over&&!avSum(lost).win,'default on uncovered contract');
 avDisk=await avWrite(disk,await avRead(disk),first);
 check((await avRead(disk)).c.month===first.month,'year saved on disk');
 log('UTILITY SIM DONE');
 const actUI=async (k,i=0)=>{
  await avAction(k,i);
  if(avBusy)throw Error('save not finished')
 };
 const press=(k,i)=>{const b=root.querySelector('[data-op="'+k+'"]'+(i===undefined?'':'[data-n="'+i+'"]'));if(!b||b.disabled)throw Error('missing '+k);b.click()};
 const ui=async(k,i)=>{
  const b=avDialog.querySelector('[data-av="'+k+'"]'+(i===undefined?'':'[data-i="'+i+'"]'));
  if(!b||b.disabled)throw Error('missing action '+k+' in '+avPanel);
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  for(let j=0;j<90&&avBusy;j++)await pause(20);
  if(avBusy)throw Error('pending '+k)
 };
 const layout=()=>log('UTILITY layout',avPanel,avTab,avDialog.scrollWidth,avDialog.clientWidth,avDialog.scrollHeight,avDialog.clientHeight,avDialog.querySelector('.avBody')?.scrollHeight,avDialog.querySelector('.avBody')?.clientHeight);
 replace(demo());choosePart(2);
 const saved=JSON.stringify(model),undo=old.length,orig=await disk.readslot(0);
 await avOpen();await actUI('restart');await ui('start');layout();await snap(49);
 await ui('new',0);layout();
 check(avState().month===0&&avState().cash===18e6,'new career from difficulty card');
 await snap(50);
 const checkpoint=avDisk.g;
 await ui('forecast');await ui('trialNext');
 check(avTrial===1&&avState().offer===0&&avDisk.g===checkpoint,'year projection is read-only');
 await ui('trialPrev');await snap(51);await ui('back');
 await ui('site',0);await ui('yard',0);check(avWork&&!avDialog.open,'3D workshop overlay');
 replace(blank());avReview();check(avCandidate().issue,'nonfunctional designs blocked');await ui('resume');
 history9(old,future);check(solution.solved,'workshop undo isolated');
 edit(()=>find(2).eta-=1);avReview();await snap(52);const cost=avCandidate().cost;
 await ui('install');check(!avWork&&avState().cash===18e6-cost&&avState().fleet[0].b.parts.find(p=>p.id===2).eta!==find(2).eta,'commission a retrofit');
 check(JSON.stringify(model)===saved&&old.length===undo&&sel===2&&await disk.readslot(0)===orig,'preserve sandbox draft and history');
 await ui('yard',0);$('avImport').click();$('avBack').click();await ui('revert');check(avState().cash===18e6-cost,'discard imported design');
 await ui('site',1);await ui('lease',1);await ui('acquire',1);check(avState().fleet[1]&&avState().journal.length===2,'lease approved');
 await ui('service',1);check(avState().fleet[1].service,'paid outage planned');
 await ui('mode',1);check(avState().fleet[1].mode===1,'base load order');
 await ui('grid');await ui('upgrade',0);await ui('line',0);check(avState().lines[0]===1,'line rating change');
 await ui('bids');await ui('bid',1);await ui('review');layout();await snap(53);
 await ui('manual',0);check(operator.career.id===0,'manual dispatch from monthly bid');
 press('leave');press('end');check(!operator&&avDialog.open&&!avManual&&avState().month===0,'leave shift safely');
 await ui('manual',0);
 const x=operator;
 for(let n=0;n<96;n++){
  if(x.problems.length&&!x.crew)opDispatchCrew(0);
  if(x.tripped&&x.ready){x.tripped=false;opResolve()}
  opSetLoad(shiftOrder(x.a.minutes,x.base,x.price).percent);
  x.paused=false;opStep()
 }
 check(x.done&&x.a.history.length===96,'manual month captured');
 press('settle');check(avManual&&avPanel==='settle','shift to settlement');
 await snap(54);await ui('closeMonth');
 check(avState().ledger[0].manual&&avState().month===1&&!avManual,'manual results posted to career');
 await ui('exit');await avOpen();check(avState().month===1,'save and reload actual month');
 await ui('ledger');await ui('history',0);await ui('back');await ui('bids');await ui('review');await ui('closeMonth');
 check(avState().month===2&&!avState().ledger[1].manual,'automatic dispatch');
 const good=avDisk;await avCommit(clone(good.c));
 check(await disk.writeslot(avDisk.slot,'{"bad":true}'),'simulate interrupted latest generation');
 await ui('exit');await avOpen();check(avDisk.g===good.g&&avDisk.damaged&&avState().month===2,'recover previous generation');
 await avCommit(first);avPanel='';avShow();await snap(55);
 check(avSum(first).win,'cooperative victory');check(avSum(hard).win,'independent victory');
 await ui('history',2);await ui('back');await ui('exit');
 check(await disk.readslot(0)===orig&&JSON.stringify(model)===saved&&old.length===undo,'no campaign data in sandbox');
 // Drive a complete second year using only actions visible on the desk.
 await avOpen();await ui('restart');await ui('start');await ui('new',0);
 const lease=async i=>{await ui('site',i);await ui('lease',i);await ui('acquire',i)};
 const line=async j=>{await ui('grid');await ui('upgrade',j);await ui('line',j)};
 let june;
 for(let m=0;m<12;m++){
  if(m===2)await lease(2);
  if(m===3)await line(1);
  if(m===4){
   await ui('grid');await ui('batteryQuote');await ui('battery');
   check(avState().storage===1,'purchase storage');
   await ui('release',1);await ui('release',0);
   await ui('bids');await ui('strict');
   check(avState().strict,'toggle reliability dispatch');
  }
  if(m===5)await lease(1);
  if(m===6){
   await ui('site',0);check(!avPerformance(avState())[0].points.length,'heatwave disables wet plant');
   await snap(56);await ui('forecast');await snap(61);await ui('back')
  }
  if(m===8){await line(0);await lease(3)}
  if(m===9&&avState().cash>=50e6)await lease(4);
  for(let i=0;i<5;i++){
   const u=avState().fleet[i];
   if(u&&u.h<59){await ui('site',i);await ui('service',i)}
  }
  await ui('bids');
  const c=avState(),stats=avPerformance(c),plans=avOffers.map((_,offer)=>avPlan({...c,offer},stats));
  const score=p=>p.row.margin-Math.max(0,p.row.required*.97-p.row.sold)*220;
  const n=plans.reduce((k,p,i)=>score(p)>score(plans[k])?i:k,0);
  await ui('bid',n);
  if(m===5||m===10){
   await ui('balance');layout();await snap(m===5?57:60);await ui('back');
   await snap(m===5?58:59)
  }
  await ui('review');await ui('closeMonth');
  check(avState().month===m+1,'completed year via desk '+(m+1));
  if(m===5)june=clone(avState())
 }
 const end=avSum(avState());
 log('UTILITY played',end.win,avState().cash,end.reliability,end.sold,avState().ledger.reduce((t,r)=>t+r.released,0));
 check(end.win,'full UI campaign win');
 await ui('exit');
 await avCommit(june);
 check((await avRead(disk)).c.month===6,'midyear restart checkpoint staged')
 // INTERACTIVE
 log('UTILITY DONE')
}catch(e){console.error('OUTDOOR fail career '+e.message+' '+e.stack)}
return;
