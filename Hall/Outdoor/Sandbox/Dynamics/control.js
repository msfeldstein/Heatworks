// Controller settings belong to the design. Integrators, feedback, forces,
// faults and the clock are strictly trial state. Times are simulated seconds.
const dyDt=.25;
const dyTags={
 cross:['Steam tie','kg/s',-300,300],crossHeat:['Tie energy','MWt',-500,500],
 liquidTie:['Return tie','kg/s',-300,300],reject:['Rejection','MWt',0,4000],
 bus:['Terminal voltage','%',0,120],unserved:['Shed load','MW',0,500],
 cwFlow:['CW flow','m³/s',0,90],head:['Header head','kPa',0,500],returnC:['CW return','°C',0,80],
 loss:['Grid losses','MW',0,40],transfer:['Transfer load','MW',0,60],utility:['Site loads','MW',0,100],
 level:['Feed inventory','%',0,100],well:['Hotwell','%',0,100],pressure:['Header','bar',0,320],
 cond:['Condenser','kPa',0,110],rpm:['Shaft','rpm',0,4200],net:['Net power','MW',-200,2200],
 feed:['Feed flow','kg/s',0,3200],out:['Steam flow','kg/s',0,3200],steam:['Evaporation','kg/s',0,3200],
 power:['Gross power','MW',0,2200],heat:['Heat input','MWt',0,6000],aux:['House loads','MW',0,500],
 drive:['Feed drive','%',0,150],valve:['Admission','%',0,150],cw:['Cooling drive','%',0,150],
 dump:['Bypass','kg/s',0,3600],metal:['Hot side','°C',0,750],ambient:['Ambient','°C',-40,60],
 sensor:['Feed transmitter','%',0,100],water:['Makeup','m³/h',0,12000],sale:['Heat sold','MWt',0,5000],
 speed:['Speed','%',0,125],output:['Load','%',0,150],ratio:['Pressure','%',0,150]
};
const dyLoops={feed:'Feedwater',admit:'Steam admission',cool:'Condenser cooling'};
const dyActions={alarm:'Alarm',trip:'Trip unit',hold:'Inhibit start',start:'Start spare feed pump',standby:'Start spare CW pump',
 feed:'Force feed drive',admit:'Force steam valve',cool:'Force cooling drive',fire:'Limit heating',bypass:'Open bypass'};
const dySignal=k=>typeof k==='string'&&Object.hasOwn(dyTags,k);
const dyRate=(v,t,rate,dt)=>v+clamp(t-v,-rate*dt,rate*dt);
const dyLag=(v,t,tau,dt)=>tau>0?v+(t-v)*(-Math.expm1(-dt/tau)):t;
function dyScheme(){
 const pid=(signal,sp,kp,ti,td,direction,lo,hi,travel,delay)=>({
  signal,sp,kp,ti,td,direction,lo,hi,travel,delay,bias:0,scale:1,filter:1,dead:0,manual:false,value:100
 });
 return {version:1,ports:Array.from({length:8},(_,i)=>dyPort(i)),
  loops:{feed:pid('level',50,4,32,.5,1,0,135,4,1.4),admit:pid('ratio',100,1.6,24,.25,-1,0,130,2,.6),cool:pid('cond',0,3.6,56,0,-1,25,120,8,3)},
  instruments:['net','pressure','level','well','cond','rpm','feed','out'],
  traces:['level','sensor','drive'],rules:[],
  pickup:3,inertia:5,heatLag:35,storage:60,autoSync:true,autoSpare:true,holdTrip:true}
}
function dyValid(c){
 if(c===undefined)return true;
 const num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
 if(!c||c.version!==1||!c.loops||!Array.isArray(c.rules)||c.rules.length>32||
   !Array.isArray(c.instruments)||c.instruments.length!==8||!c.instruments.every(dySignal)||
   !Array.isArray(c.traces)||c.traces.length!==3||!c.traces.every(dySignal)||
   !num(c.pickup,0,60)||!num(c.inertia,1,20)||!num(c.heatLag,3,300)||!num(c.storage,15,240)||
   ![c.autoSync,c.autoSpare,c.holdTrip].every(v=>typeof v==='boolean'))return false;
 if(c.ports!==undefined&&(!Array.isArray(c.ports)||c.ports.length!==8||!c.ports.every(t=>dyPortValid(t,num))))return false;
 for(const key of Object.keys(dyLoops)){
  const p=c.loops[key];
  if(!p||!dySignal(p.signal)||![1,-1].includes(p.direction)||typeof p.manual!=='boolean'||
   !num(p.sp,-500,20000)||!num(p.kp,0,500)||!num(p.ti,0,3600)||!num(p.td,0,120)||
   !num(p.filter,.1,60)||!num(p.delay,0,120)||!num(p.bias,-10000,10000)||!num(p.scale,.05,5)||
   !num(p.travel,.25,150)||!num(p.dead,0,50)||!num(p.lo,0,150)||!num(p.hi,p.lo,150)||!num(p.value,0,150))return false
 }
 return c.rules.every(r=>r&&dyAuxCondition(r)&&(r.latch===undefined||typeof r.latch==='boolean')&&dySignal(r.tag)&&['gt','lt'].includes(r.op)&&Object.hasOwn(dyActions,r.action)&&
  num(r.limit,-10000,25000)&&num(r.reset,0,5000)&&num(r.delay,0,600)&&num(r.value,0,150)&&typeof r.enabled==='boolean')
}
function dySensor(p,state,measured,dt){
 const raw=measured*p.scale+p.bias;
 state.pv=dyLag(state.pv??raw,raw,p.delay,dt);
 return state.pv
}
function dyPID(p,s,pv,sp,bias,dt,override=null){
 // Derivative on measurement, filtered before application. Use conditional
 // integral action and track saturated/forced output on transfer to Auto.
 const e=sp-pv,err=Math.abs(e)<=p.dead?0:e-Math.sign(e)*p.dead;
 const rate=(pv-(s.prev??pv))/dt;
 s.prev=pv;s.d=dyLag(s.d||0,rate,p.filter,dt);
 const prop=p.direction*p.kp*err,diff=-p.direction*p.kp*p.td*s.d;
 const force=override!=null||p.manual;
 const base=bias+prop+diff;
 if(force){
  s.req=clamp(override??p.value,override==null?p.lo:0,override==null?p.hi:150);
  s.i=s.req-base
 }else{
  const reset=s.forced;
  if(reset)s.i=clamp(s.req,p.lo,p.hi)-base;
  const delta=p.ti>0&&!reset?dt*prop/p.ti:0;
  let i=s.i??0;
  if(!p.ti&&!reset)i=0;
  const proposed=base+i+delta;
  if(!((proposed>p.hi&&delta>0)||(proposed<p.lo&&delta<0)))i+=delta;
  s.i=clamp(i,-500,500);s.req=clamp(base+s.i,p.lo,p.hi)
 }
 s.sp=sp;s.prop=prop;s.diff=diff;s.forced=force;
 if(!s.stuck)s.pos=dyRate(s.pos,dyLag(s.pos,s.req,p.travel*.23,dt),100/p.travel,dt);
 return s.pos
}
function dyAlarm(u,key,on,message,priority='warn'){
 const last=u.alarms[key];
 if(on&&!last?.on){
  const record={key,on:true,at:u.time,message,priority,ack:false};
  u.alarms[key]=record;u.events.unshift(record);
  if(u.events.length>96)u.events.pop()
 }else if(!on&&last?.on){last.on=false;last.clear=u.time}
}
function dyNote(u,message){
 u.events.unshift({at:u.time,message,priority:'info',on:false,ack:true});
 if(u.events.length>96)u.events.pop()
}
function dyRules(u,dt){
 const out={};
 u.config.rules.forEach((r,j)=>{
  const state=u.logic[j]??={time:0,active:false};
  const first=dyCompare(u,r.tag,r.op,r.limit,r.reset,state.first);
  const dual=r.join==='and'||r.join==='or';
  const second=dual&&dyCompare(u,r.other,r.compare,r.threshold,r.reset,state.second);
  state.first=r.enabled&&first;state.second=r.enabled&&second;
  const test=r.enabled&&(r.join==='and'?first&&second:r.join==='or'?first||second:first);
  state.time=test?state.time+dt:0;
  state.holding=test&&state.time+1e-8>=r.delay;
  state.active=state.holding||!!(r.enabled&&r.latch&&state.active);
  if(!state.active&&!u.alarms['logic'+j]?.on)return;
  const desc=(key,op,n)=>dyInfo(u,key)[0]+' '+(op==='gt'?'>':'<')+' '+n;
  const msg='Rule '+(j+1)+' · '+desc(r.tag,r.op,r.limit)+(dual?' '+r.join+' '+desc(r.other,r.compare,r.threshold):'')+' · '+dyActions[r.action];
  dyAlarm(u,'logic'+j,state.active,msg);
  if(state.active)out[r.action]=r.value
 });
 return out
}
function dyCapture(r){
 const banks={};
 for(const [id,a]of r?.banks||[]){
  if(!a?.b?.units)continue;
  const key=a.d?.feed?'feed':'cool';
  (banks[key]??=[]).push({id,units:a.b.units.map((o,i)=>({mode:o.mode,duty:!!(a.mask&(1<<i)),q:a.rows.find(v=>v.i===i)?.q||0,
    size:Math.max(.000001,...(o.points||[]).map(v=>v[0]))*(o.speed||100)*.01}))})
 }
 return {p:s(60),T:s(61),steam:s(58),top:s(59),reject:s(5),mass:s(4),pump:s(42),fan:s(41),
  flow:s(40),fixed:s(46),pc:s(15),heat:s(78),banks,
  inlet:r.shell?.entering??20,C:r.shell?.C||0,ua:r.shell?.ua||0}
}
function dyBankStart(bank){
 return {...bank,wait:0,units:bank.units.map(q=>({...q,on:q.duty,trip:q.mode===2}))}
}
function dyBankStep(list,dt,c,force){
 let limit=1.5;
 for(const b of list){
  const duty=b.units.filter(p=>p.duty),demand=duty.reduce((v,p)=>v+p.size,0);
  for(const p of b.units)if(p.trip)p.on=false;
  let capacity=b.units.reduce((v,p)=>v+(p.on?p.size:0),0);
  const missing=capacity<demand*.99999;
  b.wait=missing?b.wait+dt:0;
  if(force||c.autoSpare&&missing&&b.wait>=c.pickup){
   const q=b.units.find(p=>!p.trip&&!p.on);
   if(q){q.on=true;capacity+=q.size;b.wait=0}
  }
  limit=Math.min(limit,demand?1.35*capacity/demand:0)
 }
 return limit
}
