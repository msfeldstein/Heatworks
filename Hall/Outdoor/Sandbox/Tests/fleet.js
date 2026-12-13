{
 clean();replace(northbank());choose('page','units');angle=.4;elevation=.39;unitView();
 const prior=JSON.stringify(model),history=old.length,priorEye=cam.position.clone();
 choose('stationStart');await pause(677);
 const x=S.stationLive;
 const change=(id,value)=>{
  const element=$(id);element.value=String(value);
  element.dispatchEvent(new Event(element.tagName==='SELECT'?'change':'input',{bubbles:true}))
 };
 const balance=()=>check(near(x.total.net+x.total.aux,x.total.gross,.0001),'station gross less auxiliary');
 check(x&&x.total.online===4&&near(x.total.net,1296.4288,.012),'all four blocks in service');
 balance();
 log('SX neighbors',projection.stationFx?.motors.length,projection.stationFx?.paths.length,projection.stationFx?.trace.length);
 check(projection.stationFx?.motors.length>40&&projection.stationFx?.trace.length>20,'sibling rotors and flow packets');
 check(projection.stationFx?.water.length===208,'sibling water packets');
 await shot(263);choose('stationBridge');choose('stationLight');await shot(264);choose('stationWind');choose('stationClean');await pause(1906);await shot(275);tapKey('h','KeyH');
 choose('stationLight');choose('stationClean');await shot(276);tapKey('h','KeyH');
 choose('stationLight');choose('stationLight');
 choose('stationTable');layout('station live');await shot(265);
 change('sxDemand',975);
 const match=async()=>{
  choose('stationMatch');
  for(let i=0;i<250&&x.busy;i++)await pause(75);
  check(!x.busy&&x.plan,'search finished');
  balance()
 };
 await match();
 const a=x.total;
 check(a.net>=975&&a.net<980&&x.plan.feasible,'cost match');await shot(266);
 change('sxObjective','makeup');await match();
 log('SX dispatch',a.net,a.cost,a.makeup,x.total.net,x.total.cost,x.total.makeup);
 check(x.total.makeup<a.makeup&&x.total.cost>a.cost,'water tradeoff');
 await shot(267);
 change('sxObjective','cost');change('sxWaterLimit',4600);await match();
 check(x.total.makeup<=4600&&x.total.net>=975&&x.total.cost>a.cost,'water-constrained search');
 await shot(333);choose('stationHold',1);change('sxWaterLimit',0);choose('stationMatch');
 for(let i=0;i<250&&x.busy;i++)await pause(75);
 check(!x.busy&&!x.plan&&x.note.includes('Held')&&x.total.net>=975,'preserve infeasible holds');await shot(334);
 choose('stationHold',1);await match();check(!x.total.online,'zero makeup ceiling');
 change('sxWaterLimit','');await match();check(x.total.net>=975&&x.waterCap===null,'remove cap');
 choose('stationBigTrip');
 check(x.total.net<300&&x.rows[0].out,'trip largest');
 await match();check(!x.plan.feasible&&x.total.net<250,'capacity limit');
 await shot(268);choose('stationOut',1);choose('stationReset');
 change('sxConditions',2);check(x.total.blocked>0,'hot-weather startup checks');await shot(269);
 choose('stationReset');choose('stationUnit',2);await pause(363);
 check(live&&model.district.focus===2&&projection.stationFx?.water[5]>0,'neighbor nuclear cooling continues');
 await shot(270);
 $('sxThrottle').value='83';$('sxThrottle').dispatchEvent(new Event('change',{bubbles:true}));
 check(near(dispatchHeat,.83)&&x.total.online===4,'throttle station');await shot(271);
 choose('stationCut');check(inspection?.section&&live,'online section');await shot(272);
 choose('stationUnit',1);choose('stationOut',1);check(!live&&x.total.online===3&&projection.stationFx?.trace.length>0,'peer streams on local outage');
 choose('stationAll');await shot(273);choose('stationClean');tapKey('h','KeyH');
 choose('stationExit');
 check(!S.stationLive&&JSON.stringify(model)===prior&&old.length===history&&near(dispatchHeat,1)&&cam.position.distanceTo(priorEye)<.061,'trial restores draft, view and undo');
 check(!projection.stationFx,'stop peer effects');
 await shot(274);
 clean();log('FLEET DONE')
}
