function dyPanel(sim){
 const host=$('sxDispatch'),d=sim.dynamic,u=dyActive(sim);
 const pos=host.querySelector('.dyCtrl')?.scrollTop||0;
 const cards=u.config.instruments.map((k,i)=>dyReadout(k,i,u)).join('');
 const status='<div class="dyState"><b data-dy="status"></b><span data-dy="breaker"></span></div>';
 const top=dyTop(sim,d,u);
 const layout=d.desk?'<div class="dyDesk"><div class="dyTabs">'+Object.entries(dyScreens).map(([id,title])=>dyBtn('Tab',title,id,id===d.screen)).join('')+
   '<div class="dyGap"></div>'+dyBtn('Save','Save controls &amp; exit')+'</div>'+
   '<div class="dyMain"><div class="dyScope"><div class="dyRack">'+cards+'</div>'+dyPicture(d,u)+
   '<div class="dyRecent"><div>'+label('Events')+dyBtn('Ack','Acknowledge')+'</div><div id="dyRecent"></div></div></div>'+
   '<div class="dySidebar">'+dyUnits(sim,d)+status+dyUnitPanel(sim,d,u)+'</div></div></div>':
   '<div class="dyDock">'+dyUnits(sim,d)+status+'<div class="dyRack">'+cards+'</div>'+
   '<div id="dyRecent"></div>'+row(dyBtn('View','Station','station'),dyBtn('View','Unit','unit'),dyBtn('View','Cutaway','cut'))+
   row(dyBtn('Tab','Controls','plant'),dyBtn('Tab','Trends','loop'),dyBtn('Tab','Alarms','alarms'))+'</div>';
 host.innerHTML=top+layout;
 const scroll=host.querySelector('.dyCtrl');if(scroll)scroll.scrollTop=pos;
 dyPaint(sim)
}
function dyPaint(sim){
 const host=$('sxDispatch'),d=sim.dynamic,u=dyActive(sim),m=d.total,l=u.loops[d.loop];
 const value=(a,n=1)=>Number.isFinite(a)?fmt(a,n):'—';
 const instrument=(key)=>{
  if(key.startsWith('r.')){const k=key.slice(2);return value(u.read[k],['pressure','cond','net','feed','out','steam','level','sensor'].includes(k)?2:1)}
  if(key.startsWith('rule.')){
   const rule=u.logic[+key.slice(5)];
   return rule?.active?(rule.holding?'Active':'Latched'):rule?.time?value(rule.time)+' s':'Idle'
  }
  if(key.startsWith('pump.')){
   const [,type,j,i]=key.split('.'),p=u.banks[type][j].units[i];
   return p.trip?'Failed':p.on?'Running':'Standby'
  }
  switch(key){
   case 'raw':return value(u.ports[d.port||0].raw,3);
   case 'indicated':return value(u.read[dyPorts[d.port||0]],3)+' '+dyInfo(u,dyPorts[d.port||0])[1];
   case 'quality':{
    const z=u.ports[d.port||0];
    return z.bad?'Missing source':z.frozen?'Frozen':z.slope?'Drifting':'Tracking'
   }
   case 'time':return dyTime(d.elapsed)+(d.paused?'  Ⅱ':'');
   case 't.net':return value(m.net,2)+' MW';
   case 't.aux':return value(m.aux)+' MW';
   case 't.online':return m.online+' / '+d.units.length;
   case 't.alarms':return m.alarms+' new';
   case 't.margin':return dollars(m.margin)+'/h';
   case 'swing':return value(dyRange(u,'level'),2)+' percentage points · feed level';
   case 'status':return u.status;
   case 'breaker':return u.breaker?'Grid connected':'Breaker open';
   case 'phase':return value(u.phase)+'°';
   case 'sold':return value(m.sale,2)+' MWt';
   case 'energy':return value(d.energy,2)+' MWh';
   case 'makeup':return value(d.makeup,1)+' m³';
   case 'permit':return d.message||u.reason||(u.breaker?'Grid synchronized':dyPermissive(u)||'Ready to synchronize');
   case 'pv':return value(l.pv,3);
   case 'drive':return value(l.req,2)+' / '+value(l.pos,2)+' %';
   case 'pid':return [l.prop,l.i,l.diff].map(a=>value(a,2)).join(' / ')
  }
  return dySystemMeter(d,u,key)
 };
 for(const el of host.querySelectorAll('[data-dy]')){
  const k=el.dataset.dy,v=instrument(k);if(el.textContent!==v)el.textContent=v;
  el.classList.toggle('dyWarn',k==='t.alarms'&&m.alarms>0||k==='status'&&u.tripped||v==='Failed'||k==='quality'&&v!=='Tracking'||k==='unserved'&&m.unserved>.001)
 }
 for(const el of host.querySelectorAll('[data-progress]')){
  const k=el.dataset.progress,[,,lo,hi]=dyInfo(u,k);
  el.style.width=clamp((u.read[k]-lo)/(hi-lo)*100,0,100)+'%'
 }
 if($('dyChart'))$('dyChart').innerHTML=dyTrend(u,d);
 if($('dyRecent'))$('dyRecent').innerHTML=dyEvents(u,d.desk?4:2);
 if($('dyLog'))$('dyLog').innerHTML=dyEvents(u,96);
 for(const el of host.querySelectorAll('[data-sd="dyRunPump"]')){
  const [type,j,i]=el.dataset.val.split('.');
  const p=u.banks[type][j].units[i];el.textContent=p.on?'Stop':'Run';el.disabled=p.trip
 }
 const pause=host.querySelector('[data-sd="dyPause"]');
 if(pause){
  pause.textContent=d.paused?'▶ Run':'Ⅱ Pause';pause.classList.toggle('sdAccent',d.paused);
  host.querySelector('[data-sd="dyStep"]').disabled=!d.paused
 }
}
function dyUpdateClock(sim,now){
 const d=sim.dynamic;
 const dt=Math.max(0,(now-d.last)/1000);
 d.last=now;
 if(!d.paused){
  dyAdvance(d,dt);
  if(now-d.paintAt>120||d.paused){d.paintAt=now;dyPaint(sim);dyVisual(sim)}
 }
}
function dyVisual(sim,force=false){
 const d=sim.dynamic;
 const u=dyActive(sim),streaming=u.read.out>.002*u.design.kg;
 const phase=d.units.map(q=>[q.id,q.breaker,q.read.out>.002*q.design.kg,q.status==='Cold',q.tripped].join('.')).join('/');
 const redrawNeeded=force||d.phase!==phase||live!==streaming;
 live=streaming;d.phase=phase;
 if(redrawNeeded){drawPlant();mark()}dyPeerUpdate(d,force);dirty=true
}
function dyBegin(sim,cold){
 const previous=sim.dynamic;
 const d=dyGroup(sim,cold);
 if(previous)for(const u of d.units){
  const old=previous.units.find(a=>a.id===u.id);if(!old)continue;
  const copy=dyCreateUnit({id:u.id,source:u.source,unit:{...sim.rows.find(t=>t.id===u.id).unit,operations:old.config}},u.ref,cold);
  Object.assign(u,copy,{order:u.order})
 }
 if(previous){dyReferences(d,sim);dyTotal(d,0)}
 Object.assign(d,{last:performance.now(),paintAt:0,desk:previous?.desk??true,screen:previous?.screen||'plant',
  window:180,loop:'feed',message:''});
 sim.dynamic=d;sim.clean=false;
 if(!d.units.some(u=>u.id===sim.watch)){sim.watch=d.units[0].id;stationApply('unit',false)}
 dyVisual(sim,true);dyPanel(sim)
}
function dySaveConfiguration(sim){
 const settings=new Map(sim.dynamic.units.map(u=>[u.id,clone(u.config)]));
 const next=clone(sim.design),focus=next.district?.focus||1;
 if(settings.has(focus))next.operations=settings.get(focus);
 for(const r of next.district?.others||[])if(settings.has(r.id))r.unit.operations=settings.get(r.id);
 if(!validBay(next)){sim.dynamic.message='Invalid controller configuration';dyPaint(sim);return}
 sim.dynamic=null;stationLeave();
 edit(()=>model=next,'Saved station controls · Ctrl + Z to undo',true)
}
function dyChange(key,v){
 const sim=S.stationLive,d=sim?.dynamic;if(!d)return;
 const u=dyActive(sim),c=u.config,prior=clone(c),[type,a,k]=key.split('.');
 d.message='';
 switch(type){
 case 'speed':d.speed=+v;d.last=performance.now();break;
 case 'unit':sim.watch=+v;sim.index=0;stationApply('unit',false);dyVisual(sim,true);break;
 case 'weather':d.weather=+v;dyNote(u,'Weather offset set to '+v+' °C');break;
 case 'load':{
  const r=sim.rows.find(row=>row.id===u.id);
  r.load=+v;stationApply('',false);dyReferences(d,sim);dyNote(u,'Heat ordered at '+v+'%');dyVisual(sim,true);break
 }
 case 'option':c[a]=+v;break;
 case 'loop':d.loop=v;break;
 case 'pid':c.loops[d.loop][a]=+v;break;
 case 'direction':c.loops[d.loop].direction=+v;break;
 case 'signal':c.loops[d.loop].signal=v;u.loops[d.loop].pv=undefined;u.loops[d.loop].prev=undefined;break;
 case 'meter':c.instruments[+a]=v;break;
 case 'trace':c.traces[+a]=v;break;
 case 'portIndex':d.port=+v;break;
 case 'port':{
  const t=c.ports[+a];
  if(k==='signal'){t.signal=v;[t.lo,t.hi]=dyTags[v].slice(2)}
  else t[k]=k==='tag'?v.trim():+v;
  if(dyValid(c))dyResetPort(d,u,+a);
  break
 }
 case 'drift':u.ports[d.port||0].slope=+v;break;
 case 'rule':{
  const r=c.rules[+a];
  r[k]=['tag','action','op','join','other','compare'].includes(k)?v:+v;
  if(k==='join'){r.other??='cond';r.compare??='gt';r.threshold??=15}
  u.logic[+a]=undefined;dyAlarm(u,'logic'+a,false,'');break
 }
 }
 if(!dyValid(c)){u.config=prior;dyNote(u,'Invalid range · previous settings restored')}
 dyTotal(d,0);dyPanel(sim)
}
