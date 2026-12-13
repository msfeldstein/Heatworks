// Outdoor operator shifts own a temporary copy of the assembly. They never
// call edit/sync or use the draft, library or undo stack as scratch storage.
let operator=null,opStart=null,dispatchHeat=1;
const opClimate=['Mild','Cold','Heatwave'];
function shiftUnit(){
 const b=demo();
 b.name='North Fork · Unit 1';
 b.parts.find(p=>p.k==='wet').k='hybrid';
 return b
}
function opNote(message,kind='info'){
 const x=operator;
 x.events.unshift({at:x.a.minutes,message,kind});
 if(x.events.length>80)x.events.pop();
 if(kind==='trip'||kind==='warn')$('opEvents').scrollTop=0
}
function opResolve(){
 const x=operator;
 dispatchHeat=x.load/100;
 solution=calculate();
 const valid=solution.solved&&!solution.faults.length;
 x.block=solution.faults[0]?.msg||(!valid?'No working cycle':'');
 x.derate=null;
 if(solution.fans?.short){
  const f=solution.fans;
  const safe=Math.floor(x.load*f.running.length/f.demand)-2;
  if(safe>=55)x.derate=safe;
  x.block='Too little airflow. Reduce heat input or repair the fans.'
 }
 if(!valid&&!x.tripped){
  x.tripped=true;x.a.trips++;
  opNote('Unit tripped · '+x.block,'trip');$('opDesk').scrollTop=0;
  if(x.hold)x.paused=true
 }
 live=valid&&!x.tripped;
 x.ready=valid;
 // Solving while offline evaluates restart readiness. It does not sell power.
 const hours=solution.solved?Math.max(1,s(49)):1;
 x.read={net:live?s(0):0,gross:live?s(3):0,steam:live?s(4):0,aux:live?s(14):0,
  efficiency:live?s(1):0,kpa:live?s(15):0,heat:live?s(57):0,
  water:live?s(51):0,fuel:live?s(10)*1e6/hours:0,om:live?s(11)*1e6/hours:x.idleOM,online:live};
 if(x.career&&live){
  x.read.fuel*=x.career.fuel;
  x.read.om+=(1/8760-1/hours)*game.dispatchFixedOM()
 }
 x.available=valid?s(0):0;
 x.cool=model.parts.find(p=>coolers.includes(p.k));
 x.cw=model.parts.find(p=>p.k==='cw');
 x.bank=solution.banks?.get(x.cw?.id);
 drawPlant();dirty=true
}
function opPrepare(training,incident,career=null){
 if(operator||carry||grab)return;
 const keep={model,live,panel,sel,line,pending,mode,inspection,showHouse,cutShell,moveTool,
  center:center.clone(),angle,elevation,range,walking,walkPoint:walkPoint.clone()};
 if(walking)walkMode(false);
 const design=career?career.b:training?shiftUnit():clone(model);
 // The reference load is whatever this design can export at its initial conditions.
 model=design;dispatchHeat=career?career.point.load/100:1;
 solution=calculate();
 if(training&&solution.solved){
  const pump=model.parts.find(o=>o.k==='cw'),station=solution.banks.get(pump.id);
  const bank=clone(station.b),single=clone(bank.units[0]);
  for(const p of single.points)p[0]*=.56;
  bank.units=[clone(single),clone(single),{...clone(single),mode:1}];
  pump.bank=bank;solution=calculate()
 }
 if(!solution.solved||solution.faults.length||!(s(0)>0)){
  const issue=solution.faults[0]?.msg||'Solve the plant before starting a shift.';
  model=keep.model;dispatchHeat=1;solution=calculate();
  if(keep.walking){walkMode(true);walkPoint.copy(keep.walkPoint);angle=keep.angle;elevation=keep.elevation;applyCamera()}
  if(career){avToast=issue;return}
  $('opProblem').textContent=issue;return
 }
 const cool=model.parts.find(p=>coolers.includes(p.k));
 const change=cool.k==='wet'? (model.cfg.weather===1?0:1):model.cfg.weather===2?0:2;
 const x=operator={keep,training,incident,base:s(0),price:s(50),idleOM:game.dispatchFixedOM()/Math.max(1,s(49)),
  startWeather:model.cfg.weather,change,load:80,command:80,rate:1,a:shiftAccount(),events:[],tripped:false,
  paused:true,hold:true,started:false,done:false,problems:[],crew:null,elapsed:0,last:performance.now(),
  view:'train'};
 if(career){
  const v=career.point.load,delta=Math.min(10,v-55,100-v);
  shiftSchedule=[[0,v,1],[60,v-delta,1],[150,v,1],[210,v+delta,1],[300,v,1],[360,v-delta,1],[420,v+delta,1]];
  x.career=career;x.load=x.command=v;x.base=career.point.net*100/v;x.price=career.price;
  x.idleOM=game.dispatchFixedOM()/8760;x.change=career.w
 }
 opStart={training,incident};
 sel=null;panel='';line=-1;pending=null;mode='move';inspection=null;cutShell=false;showHouse=false;moveTool=false;
 mark();root.classList.add('operating');opMount();
 opNote('06:00–14:00 · hold within ±5% of full net output.');
 opNote('Shift ready · set heat input, then press Start shift.','ok');
 opResolve();
 // Custom pump curves can have a narrow operating envelope. Start them
 // at the already-verified nameplate point if the initial turndown fails.
 if(!x.ready){
  x.load=x.command=100;x.tripped=false;x.a.trips=0;x.events=x.events.filter(e=>e.kind!=='trip');
  opResolve();opNote('Your equipment needs full load at startup. Check margins when reducing load.','warn')
 }
 opCamera('train');opPaint();
 if($('opDialog').open)$('opDialog').close()
}
function opCamera(key){
 const x=operator;if(!x)return;
 x.view=key;
 const train=model.parts.filter(p=>turbines.includes(p.k)||p.k==='gen'||p.k==='cond');
 const parts=key==='cool'?[x.cool]:key==='plant'?model.parts:train;
 angle=key==='cool'?-.54:.43;elevation=key==='cool'?.36:.4;
 fitParts(parts);if(key==='train')zoomBy(.86);
 if(key==='cool'&&['wet','hybrid'].includes(x.cool.k))towerView(x.cool,false)
}
function opEnd(){
 const x=operator;if(!x)return;
 const prev=x.keep;operator=null;dispatchHeat=1;shiftSchedule=defaultOrders;
 if($('opDialog').open)$('opDialog').close();
 root.classList.remove('operating');grab=null;pivotMark.hidden=true;
 model=prev.model;solution=calculate();live=prev.live&&solution.solved&&!solution.faults.length;
 ({panel,sel,line,pending,mode,inspection,cutShell,showHouse,moveTool}=prev);
 if(prev.walking){walkMode(true);walkPoint.copy(prev.walkPoint)}
 drawPlant();display('Returned to the original assembly');
 center.copy(prev.center);angle=prev.angle;elevation=prev.elevation;range=prev.range;applyCamera()
}
function opIncident(type){
 const x=operator;
 let incident;
 if(type==='fans'&&fanCount(x.cool)){
  const n=fanCount(x.cool),remaining=Array.from({length:n},(_,i)=>i).filter(i=>!((x.cool.fanOff||0)&(1<<i)));
  if(!remaining.length)return;
  const count=Math.min(remaining.length,Math.ceil(n*.32)),mask=remaining.slice(0,count).reduce((m,i)=>m|(1<<i),0);
  x.cool.fanOff=(x.cool.fanOff||0)|mask;
  incident={type:'fans',part:x.cool,mask,name:'Fan bank · '+count+(count===1?' drive':' drives'),duration:25}
 }else{
  const candidates=model.parts.filter(p=>['cw','pump'].includes(p.k)&&solution.banks?.get(p.id)?.ids.length);
  const p=candidates.find(p=>p.k===(type==='feed'?'pump':'cw'))||candidates[0];
  if(!p){if(fanCount(x.cool))return opIncident('fans');opNote('No pumps running.','warn');return}
  const bank=solution.banks.get(p.id),i=bank.ids[0],auto=!p.bank;
  if(auto)p.bank=clone(bank.b);
  const mode=p.bank.units[i].mode;p.bank.units[i].mode=3;
  incident={type:'pump',part:p,mode,i,auto,name:(p.k==='cw'?'Circulating':'Feed')+' pump '+p.id+' / P'+(i+1),duration:15}
 }
 x.problems.push(incident);
 opNote(incident.name+' failed. Assign the crew.','trip');
 if(x.hold)x.paused=true;
 $('opDesk').scrollTop=0;opResolve();
 if(live&&incident.type==='pump'){
  const running=solution.banks.get(incident.part.id)?.ids||[];
  opNote('Duty held by '+running.map(i=>'P'+(i+1)).join(' + ')+'.','ok')
 }
}
function opDispatchCrew(i){
 const x=operator,job=x.problems[i];
 if(x.crew||!job)return;
 x.crew=job;job.finish=x.a.minutes+job.duration;
 opNote('Crew on '+job.name+' · ready '+shiftTime(job.finish)+'.','info')
}
function opRepair(){
 const x=operator,j=x.crew;
 if(!j||j.finish>x.a.minutes)return;
 if(j.type==='fans')j.part.fanOff&=~j.mask;
 else if(j.auto)delete j.part.bank;
 else j.part.bank.units[j.i].mode=j.mode;
 x.problems.splice(x.problems.indexOf(j),1);x.crew=null;x.a.repairs++;
 opNote(j.name+' returned to service.','ok');opResolve();
 if((x.tripped&&x.ready||x.training&&j.type==='fans')&&x.hold){
  x.paused=true;opNote(x.tripped?'Ready to reconnect.':'Fans restored. Set heat to the new order and resume.','ok')
 }
}
function opSetLoad(value){
 const x=operator;
 x.command=Math.min(100,Math.max(55,Math.round(value)));
 if(x.tripped){x.load=x.command;opResolve()}
}
function opStep(){
 const x=operator;
 if(!x||x.done||x.paused)return;
 const a=x.a;
 settleShift(a,{...x.read,...shiftOrder(a.minutes,x.base,x.price)},x.base);
 const t=a.minutes;
 opRepair();
 if(t>=shiftLength){
  x.done=x.paused=true;
  opNote('Shift complete · operations handed over.','ok');opPaint();opSummary();return
 }
 if(shiftSchedule.some(([minute])=>minute===t))opNote('Dispatch changed to '+shiftOrder(t,x.base,x.price).target.toFixed(1)+' MW.','info');
 if(!x.career&&(t===165||t===320))opNote('Weather changes to '+opClimate[t===165?x.change:x.startWeather].toLowerCase()+' in 30 min.','warn');
 const weather=t>=195&&t<350?x.change:x.startWeather;
 const before=x.load,changed=weather!==model.cfg.weather;
 if(changed){model.cfg.weather=weather;opNote('Weather · '+opClimate[weather]+'. Check cooling capacity.','warn')}
 x.load+=Math.sign(x.command-x.load)*Math.min(shiftRamp,Math.abs(x.command-x.load));
 if(changed||before!==x.load)opResolve();
 if(x.incident){
  if(t===(x.career?60+15*(x.career.month%7):90))opIncident(x.cw?'cw':'fans');
  if(t===(x.career?245+20*(x.career.month%5):245))opIncident(fanCount(x.cool)?'fans':'feed')
 }
}
function opClock(now){
 const x=operator;if(!x||x.done)return;
 const elapsed=Math.min(1000,Math.max(0,now-x.last));x.last=now;
 if(x.paused)return;
 x.elapsed+=elapsed*x.rate;
 if(x.elapsed>=2500){
  while(x.elapsed>=2500&&!x.paused){x.elapsed-=2500;opStep()}
  opPaint()
 }
}
