const dyColors=['#6fe6c4','#ffbc6b','#86bcff'];
const dyTime=v=>[Math.floor(v/3600),Math.floor(v/60)%60,Math.floor(v)%60].map(x=>String(x).padStart(2,'0')).join(':');
const dyControlNames={feed:'Feedwater drive',admit:'Steam control valve',cool:'Cooling drive'};
const dyScreens={plant:'Operation',loop:'PID tuning',logic:'Logic',ports:'Sensors',pumps:'Pumps',utility:'Utilities',alarms:'Alarms',layout:'Display'};
const dyActive=(sim)=>sim.dynamic.units.find(q=>q.id===sim.watch)||sim.dynamic.units[0];
const dyBtn=(key,label,val='',on=false,off=false,hint='')=>btn('dy'+key,label,val,on?'sdAccent':'',hint,off);
const dyField=(fieldKey,val,label,lo,hi,step='any')=>'<div class="dyField">'+field('dy.'+fieldKey,val,label,lo,hi,step)+'</div>';
const dyList=(fieldKey,val,opts,label='')=>'<label class="dyList"><span>'+txt(label)+'</span>'+list('dy.'+fieldKey,val,opts)+'</label>';
const dyPair=(name,k)=>'<div class="dyPair"><span>'+name+'</span><strong data-dy="'+k+'">—</strong></div>';
const dyUnits=(sim,d)=>dyList('unit',sim.watch,d.units.map(u=>[u.id,'U'+u.id+' · '+u.name]),'Monitored unit');
const dySignalMenu=(u,physical=false)=>Object.keys(dyTags).filter(k=>!physical||!dyPorts.includes(k)).map(k=>{
 const [name,unit]=dyInfo(u,k),z=u.config.ports[dyPorts.indexOf(k)];
 return [k,name+(z?' · '+(z.source?'U'+z.source+' ':'')+dyTags[z.signal][0]:'')+' · '+unit]
});
function dyTop(sim,d,u){
 return '<div class="dyTop"><div class="dyBrand"><b>LIVE PLANT</b><span data-dy="time"></span></div>'+
 '<div class="dyBox">'+[['Grid export','net'],['House load','aux'],['Online','online'],['Operating margin','margin'],['Alarms','alarms']].map(([title,k])=>
 '<div class="dyMetric"><small>'+title+'</small><strong data-dy="t.'+k+'"></strong></div>').join('')+'</div>'+
 '<div class="dyKeys">'+dyBtn('Pause',d.paused?'▶ Run':'Ⅱ Pause','',d.paused)+dyBtn('Step','+1 s',1,false,!d.paused)+
 dyList('speed',d.speed,[1,2,5,10,30,60].map(n=>[n,n+'×']))+
 dyBtn('Desk',d.desk?'3D yard':'Operator desk','',!d.desk)+dyBtn('Steady','Steady trial')+dyBtn('Exit','Exit')+'</div></div>'
}
function dyReadout(key,i,u){
 const v=dyInfo(u,key);
 return '<div class="dyCard" data-meter="'+i+'"><div><small>'+v[0]+'</small><span>'+v[1]+'</span></div><strong data-dy="r.'+key+'">—</strong><i><b data-progress="'+key+'"></b></i></div>'
}
function dyPicture(d,u){
 const chart=d.window||180;
 return '<div class="dyPlot"><div class="dyPlotHead"><b>Trend history</b><span>'+[60,180,900].map(v=>dyBtn('Span',v/60+' min',v,chart===v)).join('')+'</span></div>'+
 '<div class="dyLegend">'+u.config.traces.map((key,i)=>'<div style="--ink:'+dyColors[i]+'"><i></i><span>'+dyInfo(u,key)[0]+'</span><strong data-dy="r.'+key+'"></strong><span>'+dyInfo(u,key)[1]+'</span></div>').join('')+'</div>'+
 '<div id="dyChart"></div><div class="dyFooter"><span>Peak to peak · last 80 s</span><strong data-dy="swing"></strong></div></div>'
}
function dyTrend(u,d){
 const el=$('dyChart'),height=250,width=clamp(250*el.clientWidth/Math.max(1,el.clientHeight),580,1520),L=74,R=width-74,span=d.window||180;
 const font=clamp(13*height/Math.max(1,el.clientHeight),11,17);
 const start=Math.max(0,Math.floor(d.elapsed)-span+1),samples=u.samples.slice(-span);
 if(samples.at(-1).time<u.time)samples.push({...u.read,time:u.time});
 const x=t=>L+(t-start)/span*(R-L);
 let svg='';
 for(let j=0;j<=6;j++){
  const a=L+(R-L)*j/6;
  svg+='<path d="M'+a+' 12V223" stroke="#294151"/><text x="'+a+'" y="244" text-anchor="middle">'+dyTime(start+span*j/6).slice(d.elapsed>=3600?0:-5)+'</text>'
 }
 for(let j=0;j<=4;j++){
  const y=12+j*52.75;
  svg+='<path d="M'+L+' '+y+' H'+R+'" stroke="#294151"/>'
 }
 // Shared axes for related quantities. Independent ranges carry colored
 // min/max labels. Keep short disturbances visible in long records.
 const sets=u.config.traces.map((k,i)=>({k,i,unit:['drive','valve','cw'].includes(k)?'actuator':dyInfo(u,k)[1]}));
 for(const {k,i,unit} of sets){
  const peers=sets.filter(a=>a.unit===unit),v=peers.flatMap(a=>samples.map(t=>t[a.k]).filter(Number.isFinite));
  const max=Math.max(...v),min=Math.min(...v);
  const margin=Math.max((max-min)*.12,.5,Math.abs(max)*.005);
  const lo=min-margin,hi=max+margin;
  const y=value=>223-211*(value-lo)/(hi-lo);
  const pp=samples.filter(t=>Number.isFinite(t[k])).map((t,j)=>(j?'L':'M')+x(t.time).toFixed(2)+' '+y(t[k]).toFixed(2)).join('');
  if(peers[0].i===i){
   const a=i===0?L-6:R+6;
   const anchor=i===0?'end':'start';
   const off=i===2&&sets[1].unit!==sets[0].unit?21:0;
   for(const [pos,val] of [[22+off,hi],[222-off,lo]])svg+='<text x="'+a+'" y="'+pos+'" text-anchor="'+anchor+'" fill="'+dyColors[i]+'">'+fmt(val,Math.abs(val)<100?1:0)+'</text>'
  }
  const t=samples.at(-1);
  svg+='<path fill="none" stroke="'+dyColors[i]+'" stroke-width="2.2" vector-effect="non-scaling-stroke" d="'+pp+'"/><circle cx="'+x(t.time)+'" cy="'+y(t[k])+'" r="3" fill="'+dyColors[i]+'"/>'
 }
 return '<svg role="img" aria-label="Controller trends" viewBox="0 0 '+width+' '+height+'"><g fill="#92adbd" font-size="'+font+'">'+svg+'</g></svg>'
}
function dyEvents(u,limit=5){
 return u.events.slice(0,limit).map(e=>'<div class="dyEvent '+e.priority+'"><span>'+dyTime(e.at)+'</span><b>'+txt(e.message)+'</b><small>'+
 (e.priority==='info'?'':!e.on?'Cleared':e.ack?'Ack':'Active')+'</small></div>').join('')
}
function dyUnitPanel(sim,d,u){
 const c=u.config,k=d.screen;
 if(k==='plant')return '<div class="dyCtrl">'+
  label('Operating order')+row(dyField('load',u.order,'Heat input %',55,100,1),dyField('weather',d.weather,'Weather Δ°C',-15,22,.5))+
  row(dyBtn('Start','Start unit','',false,u.enabled),dyBtn('Stop','Cool down','',false,!u.enabled),btn('dyTrip','Trip','','sdDanger','Simulate a trip',u.tripped))+
  row(dyBtn('Sync','Synchronize'),dyBtn('Option','Auto sync','autoSync',c.autoSync),dyBtn('Reset','Reset trip'))+
  '<div class="dyPermit" data-dy="permit"></div>'+dyPair('Shaft phase','phase')+dyPair('Heat sold','sold')+dyPair('Station energy','energy')+dyPair('Water used','makeup')+
  label('Start condition')+row(dyBtn('New','Cold station','cold'),dyBtn('New','At operating point','hot'))+
  help('Resets the clock and all transient states. A cold station uses external power during warmup. The heat order sets the steady target for the existing unit and its connections.')+
  label('Unit response')+row(dyField('option.inertia',c.inertia,'Inertia H · s',1,20),dyField('option.heatLag',c.heatLag,'Heating delay s',3,300))+
  dyField('option.storage',c.storage,'Inventory capacity · rated flow seconds',15,240)+
  help('Inventory capacity applies on the next cold or running start. Response times are compressed for gameplay.')+'</div>';
 if(k==='ports')return dyPortPanel(d,u);
 if(k==='loop'){
  const p=c.loops[d.loop],f=(key,name,lo,hi)=>dyField('pid.'+key,p[key],name,lo,hi);
  return '<div class="dyCtrl">'+dyList('loop',d.loop,Object.entries(dyControlNames),'Actuator')+
   row(dyBtn('Mode','Automatic','auto',!p.manual),dyBtn('Mode','Manual','manual',p.manual),dyBtn('Default','Restore loop'))+
   dyList('signal',p.signal,dySignalMenu(u),'Measurement')+
   row(f('sp',d.loop==='cool'?'Target · 0 = design':'Setpoint',-500,20000),f('value','Manual %',0,150))+
   row(f('kp','Gain Kp',0,500),f('ti','Integral s',0,3600),f('td','Derivative s',0,120))+
   row(f('filter','Filter s',.1,60),f('delay','Sensor lag s',0,120),f('dead','Deadband',0,50))+
   row(f('scale','Scale',.05,5),f('bias','Bias',-10000,10000),f('travel','Travel s',.25,150))+
   row(f('lo','Min %',0,150),f('hi','Max %',0,150))+
   dyList('direction',p.direction,[[1,'Below target increases output'],[-1,'Above target increases output']],'Action')+
   dyPair('Transmitter','pv')+dyPair('Demand / position','drive')+dyPair('P  /  I  /  D','pid')+
   row(dyBtn('Stick',u.loops[d.loop].stuck?'Release actuator':'Stick actuator','',!!u.loops[d.loop].stuck),dyBtn('Surge','Disturb level'))+
   dyBtn('Hunt','Run feedwater oscillation test')+
   help('The test applies excess gain and sensor lag, then moves 4% of inventory to the hotwell. Tune the feed loop or restore its defaults and watch the trend settle.')+'</div>'
 }
 if(k==='logic'){
  return '<div class="dyCtrl">'+label('Threshold actions',c.rules.length+' / 32')+
   help('A rule is active after the condition holds for its delay. Reset band supplies hysteresis. The last active command for an actuator wins. Trips override commands.')+
   c.rules.map((r,i)=>{
    const f=(key,title,lo,hi)=>dyField('rule.'+i+'.'+key,r[key],title,lo,hi);
    const l=(key,opts)=>dyList('rule.'+i+'.'+key,r[key],opts);
    return '<div class="dyRule">'+row(dyBtn('Enable','Rule '+(i+1),i,r.enabled),'<b data-dy="rule.'+i+'"></b>',dyBtn('Drop','Remove',i))+
     l('tag',dySignalMenu(u))+row(l('op',[['gt','Above'],['lt','Below']]),f('limit','Threshold',-10000,25000))+
     l('join',[['none','Single condition'],['and','AND · both conditions'],['or','OR · either condition']])+
     (r.join&&r.join!=='none'?l('other',dySignalMenu(u))+row(l('compare',[['gt','Above'],['lt','Below']]),f('threshold','Second threshold',-10000,25000)):'')+
     row(dyBtn('Latch','Latch',i,!!r.latch),dyBtn('Release','Clear latch',i,false,!r.latch))+
     l('action',Object.entries(dyActions))+row(f('delay','Delay s',0,600),f('reset','Reset band',0,5000),f('value','Demand %',0,150))+'</div>'
   }).join('')+dyBtn('Rule','+ Add rule','',true,c.rules.length>=32)+'</div>'
 }
 if(k==='pumps'){
  return '<div class="dyCtrl">'+label('Pump sequencing')+row(dyBtn('Option','Auto standby','autoSpare',c.autoSpare),dyField('option.pickup',c.pickup,'Pickup delay s',0,60))+
   Object.entries(u.banks).map(([type,sets])=>sets.map((b,j)=>'<div class="dyRule">'+label((type==='feed'?'Feedwater':'Cooling')+' · '+b.id)+
   b.units.map((p,i)=>row('<span>P'+(i+1)+' '+(p.duty?'Duty':'Spare')+'</span><strong data-dy="pump.'+type+'.'+j+'.'+i+'"></strong>',
   dyBtn('Pump',p.trip?'Restore':'Fail',type+'.'+j+'.'+i,p.trip),dyBtn('RunPump',p.on?'Stop':'Run',type+'.'+j+'.'+i,false,p.trip))).join('')+'</div>').join('')).join('')+
   dyPair('Feed drive','r.drive')+dyPair('Coolant drive','r.cw')+
   help('The pump workshop sets available machines and duty groups. Feedback demand, availability and the standby pickup timer limit each group.')+'</div>'
 }
 if(k==='utility')return dySystemPanel(d,u);
 if(k==='alarms')return '<div class="dyCtrl">'+label('Event log')+row(dyBtn('Ack','Acknowledge'),dyBtn('Option','Pause on trip','holdTrip',c.holdTrip))+'<div id="dyLog"></div></div>';
 return '<div class="dyCtrl">'+label('Instrument positions')+c.instruments.map((v,i)=>dyList('meter.'+i,v,dySignalMenu(u),'Meter '+(i+1))).join('')+
  label('Trend channels')+c.traces.map((v,i)=>dyList('trace.'+i,v,dySignalMenu(u),'Pen '+(i+1))).join('')+
  help('Each unit has its own display and controls. Save them to the sandbox design using Save controls & exit.')+'</div>'
}
