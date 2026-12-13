function dyAction(sim,k,v){
 if(k==='dyOpen'){
  if(sim.total.online)dyBegin(sim,false);
  return true
 }
 const d=sim.dynamic;if(!d)return false;
 const u=dyActive(sim),c=u.config;
 d.message='';
 switch(k){
 case 'dyExit':case 'stationExit':sim.dynamic=null;stationLeave();return true;
 case 'dySteady':sim.dynamic=null;stationApply('unit',false);return true;
 case 'dyDesk':d.desk=!d.desk;break;
 case 'dyPause':d.paused=!d.paused;d.last=performance.now();break;
 case 'dyStep':if(d.paused){for(let j=0;j<4;j++)dyStep(d);dyVisual(sim)}break;
 case 'dySpan':d.window=+v;break;
 case 'dyTab':{const panel=$('sxDispatch').querySelector('.dyCtrl');if(panel)panel.scrollTop=0}d.desk=true;d.screen=v;break;
 case 'dyNew':if(!sim.total.online){d.message='Restore the steady trial before restarting';break}dyBegin(sim,v==='cold');return true;
 case 'dyStart':if(!dyStart(u))d.message=u.blackout?'Restore the auxiliary feeder before starting.':u.tripped?'Wait for coastdown, then reset the trip.':'Check permissives and current status.';break;
 case 'dyStop':u.enabled=false;dyOpenBreaker(u);u.status='Cooldown';dyNote(u,'Controlled cooldown');break;
 case 'dyWire':case 'dyLine':dyOperate(d,k==='dyWire'?'breaker':'line',+v);dyVisual(sim);break;
 case 'dyTrip':dyTrip(u,'Operator trip');if(c.holdTrip)d.paused=true;break;
 case 'dyReset':if(!dyReset(u))d.message='Check coastdown, network and active trip inputs.';break;
 case 'dySync':if(!dySync(u))d.message=dyPermissive(u)||'Already synchronized';break;
 case 'dyAck':for(const event of [...u.events,...Object.values(u.alarms)])event.ack=true;break;
 case 'dyOption':c[v]=!c[v];break;
 case 'dyMode':{
  const p=c.loops[d.loop];p.manual=v==='manual';
  if(p.manual)p.value=+u.loops[d.loop].pos.toFixed(3);
  break
 }
 case 'dyDefault':c.loops[d.loop]=dyScheme().loops[d.loop];u.loops[d.loop]={pos:u.loops[d.loop].pos};dyNote(u,'Restored '+dyLoops[d.loop]+' loop');break;
 case 'dyStick':{const a=u.loops[d.loop];a.stuck=!a.stuck;dyNote(u,dyControlNames[d.loop]+(a.stuck?' stuck':' released'));break}
 case 'dySurge':dySurge(u);break;
 case 'dyHunt':{
  if(!u.breaker){dyNote(u,'Synchronize before the oscillation test');break}
  d.loop='feed';d.speed=10;d.window=180;c.traces=['level','sensor','drive'];dyTuneCase(u);d.paused=false;d.last=performance.now();break
 }
 case 'dyPortFreeze':{
  const z=u.ports[d.port||0];z.frozen=!z.frozen;dyReadPorts(d);break
 }
 case 'dyPortReset':{
  const z=u.ports[d.port||0];z.slope=z.drift=0;z.frozen=false;dyReadPorts(d);break
 }
 case 'dyPortShow':c.traces=[c.ports[d.port||0].signal,dyPorts[d.port||0],d.loop==='feed'?'drive':d.loop==='cool'?'cw':'valve'];break;
 case 'dyPortLoop':dyChange('signal',dyPorts[d.port||0]);d.screen='loop';break;
 case 'dyLatch':c.rules[+v].latch=!c.rules[+v].latch;break;
 case 'dyRelease':{
  const z=u.logic[+v];
  if(z?.holding)dyNote(u,'Return rule '+(+v+1)+' to normal before resetting');
  else if(z){z.active=false;dyAlarm(u,'logic'+v,false,'');u.locks=dyRules(u,0)}
  break
 }
 case 'dyRule':if(c.rules.length<32)c.rules.push({enabled:true,tag:'level',op:'lt',limit:40,reset:2,delay:2,action:'alarm',value:100});break;
 case 'dyEnable':c.rules[+v].enabled=!c.rules[+v].enabled;u.locks=dyRules(u,0);break;
 case 'dyDrop':{
  c.rules.splice(+v,1);u.logic=[];
  for(const id of Object.keys(u.alarms))if(id.startsWith('logic'))dyAlarm(u,id,false,'');
  break
 }
 case 'dyPump':case 'dyRunPump':{
  const [type,j,i]=v.split('.'),p=u.banks[type][j].units[i];
  if(k==='dyPump'){p.trip=!p.trip;p.on=!p.trip&&p.duty}
  else if(!p.trip)p.on=!p.on;
  dyNote(u,dyLoops[type]+' P'+(+i+1)+(p.trip?' unavailable':p.on?' running':' stopped'));break
 }
 case 'dySave':dySaveConfiguration(sim);return true;
 case 'dyView':if(v==='cut')sim.index=inspection?sim.index+1:0;stationApply(v,false);dyVisual(sim,true);return true;
 default:return true
 }
 if(['dyTrip','dyStart','dyStop','dySync','dyReset'].includes(k)){dyCascade(d);dyNetwork(d,true);dyVisual(sim)}
 dyTotal(d,0);dyPanel(sim);return true
}
function dyKey(sim,e){
 if(e.target.closest?.('input,select,textarea'))return;
 const d=sim.dynamic;
 const action={Space:'dyPause',Escape:d.desk?'dyDesk':'dySteady',KeyD:'dyDesk',Period:'dyStep'}[e.code];
 if(!action||e.repeat)return;
 e.preventDefault();dyAction(sim,action,'')
}
