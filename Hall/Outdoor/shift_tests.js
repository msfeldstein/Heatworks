try{
 const press=(k,n='')=>{
  const el=root.querySelector('[data-op="'+k+'"]'+(n!==''?'[data-n="'+n+'"]':''));
  if(!el||el.disabled)throw Error('missing '+k+' '+n+' '+$('opProblem')?.textContent);
  el.click()
 };
 const begin=(kind='mine')=>{
  $('opsY').click();press(kind);
  if(!operator)throw Error('startup '+$('opProblem')?.textContent);
  return operator
 };
 const advance=t=>{
  while(operator.a.minutes<t){operator.paused=false;opStep()}
  operator.paused=true;opPaint()
 };
 const stat=()=>log('SHIFT STAT',operator.a.minutes,operator.read.net,operator.load,operator.block,operator.bank?.ids,operator.bank?.redundant);
 replace(demo());$('opsY').click();await snap(41);press('training');
 if(!operator)throw Error('training '+$('opProblem')?.textContent);
 let x=operator;stat();
 check(x.ready&&live&&x.paused&&x.bank.redundant&&x.bank.ids.length===2,'training at part load with spare');
 press('rate',3);press('run');opClock(x.last+900);
 check(x.a.minutes===5&&x.started,'native clock and 3x multiplier');
 press('run');opClock(x.last+900);check(x.a.minutes===5,'pause freezes dispatch');
 advance(50);press('next');advance(85);stat();
 check(x.load===95&&x.read.net>x.base*.9,'ramp to peak');
 log('SHIFT STAT layout',stage.clientWidth,stage.clientHeight,$('opDesk').scrollHeight,$('opDesk').clientHeight,$('opStats').scrollWidth,$('opStats').clientWidth);
 await snap(42);
 x.paused=false;opStep();opPaint();stat();
 check(x.paused&&x.problems.length===1&&live&&x.bank.ids.includes(2),'CW failure with standby takeover');
 press('camera','cool');await snap(43);
 press('crew',0);advance(105);
 check(x.a.repairs===1&&x.bank.redundant,'crew restores redundancy');
 advance(135);press('next');advance(200);stat();
 check(model.cfg.weather!==x.startWeather&&x.load===70,'weather and low load');
 press('next');advance(245);stat();await snap(45);press('crew',0);
 check(x.problems[0].type==='fans','fan outage');
 check(x.derate&&x.tripped,'reduced-load restart hint');
 press('derate');stat();check(x.ready,'restart achievable with isolated fans');
 press('reset');advance(270);stat();press('match');
 if(x.ready&&x.tripped)press('reset');
 advance(345);press('next');advance(385);press('camera','train');await snap(46);advance(410);press('next');advance(480);
 const a=x.a;log('SHIFT STAT report',JSON.stringify(shiftReport(a)),a.repairs,a.fuel,a.om,a.revenue);
 check(x.done&&opDialog.open&&a.history.length===96&&a.repairs===2&&a.fuel>0&&a.om>0&&a.revenue>0,'eight hour shift and economics');
 await snap(44);check(shiftReport(a).pass,'training pass with early restart');
 press('retry');check(operator.a.minutes===0&&operator.training,'fresh replay');press('leave');press('end');
 for(const b of [demo(),profile9('atom'),profile9('gas'),profile9('geo'),splitExample()]){
  replace(b);const before=JSON.stringify(model),net=s(0),steam=s(4),undo=old.length,cap=s(8);
  const o=begin();stat();
  check(o.load===80&&live&&s(0)<net&&s(4)<steam&&s(0)>0,'part load '+b.name);
  opSetLoad(100);advance(40);
  check(Math.abs(s(0)-net)<.001&&Math.abs(s(8)-cap)<.001,'nameplate recovered '+b.name);
  press('leave');press('end');
  check(before===JSON.stringify(model)&&old.length===undo&&!operator,'assembly and undo restored '+b.name)
 }
 replace(demo());const original=JSON.stringify(model),diskBefore=await disk.readslot(0);
 x=begin();advance(90);stat();check(x.tripped&&!live&&!x.read.net&&x.read.fuel===0&&x.read.om>0&&x.read.om<x.a.history[0].om,'single CW trip cuts export, fuel and variable O&M');
 press('crew',0);advance(105);check(x.ready&&!live&&x.a.lost===15,'interlock holds until manual reset');
 press('reset');check(live&&x.read.net>0,'restart');
 press('pressure',1);check(x.tripped,'unattainable vacuum trips');
 press('pressure',0);press('reset');check(live,'automatic pressure recovers');
 advance(245);advance(480);check(!shiftReport(x.a).pass,'ignored incident fails shift');press('end');
 check(original===JSON.stringify(model)&&diskBefore===await disk.readslot(0),'no storage or assembly changes');
 replace(demo());edit(()=>switch11(find(9),'river'));
 $('opsY').click();$('opFaults').checked=false;press('mine');
 check(operator&&!operator.incident,'river practice');
 press('intake',2);check(model.cfg.intake===2,'intake flow command');
 press('intake',0);if(operator.tripped&&operator.ready)press('reset');
 press('rate',8);press('run');await pause(1150);
 check(operator.a.minutes>0,'elapsed time through live renderer');operator.paused=true;
 advance(95);check(operator.problems.length===0,'no failure in practice mode');opEnd();
 replace(demo());choosePart(2);const point=center.clone(),target=range;live=true;
 begin('training');opEnd();check(sel===2&&live&&center.distanceTo(point)<.001&&range===target,'selection, online status and camera restored');
 replace(blank());$('opsY').click();check(root.querySelector('[data-op=mine]').disabled,'incomplete design blocked');press('training');check(live,'training from empty yard');opEnd();
 check(!model.parts.length,'empty yard restored');
 log('SHIFT DONE')
}catch(e){console.error('OUTDOOR fail shift '+e.message+' '+e.stack)}
return;
