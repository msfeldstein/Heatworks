// Temporary operating view for the whole station. Start from a deep copy.
// Neither the live choices nor the automatic dispatch pass enter autosave.
function stationStart(reference=null){
 if(!inSandbox()||grab||carry||pending||S.drag||S.stationLive||S.stamp||inspection||!reference&&!model.parts.length&&!model.district)return;
 const keep=yardReturnState();
 const masks={...viewport,mask:new Set(viewport.mask),mute:new Set(viewport.mute)};
 const sim=fleetCreate(clone(reference||model));sim.design=reference||model;
 Object.assign(sim,{keep,masks,light:S.time,watch:focusId(),camera:'unit',index:0,version:0,priorHeat:dispatchHeat,priorWind:S.wind||0});
 if(walking)walkMode(false);
 if($('sdModal').open)$('sdModal').close();
 clearMasks(true);resetPick();projectionMode(false);
 S.ids=[];S.labels='none';S.tool='select';S.sheet=true;S.stationLive=sim;
 panel='';resetStationView();
 root.classList.add('sdPhoto','sxStationMode');
 $('sxDispatch').hidden=false;
 sim.demand=Math.round(fleetRates(sim,false).net);
 stationApply('station')
}
function resetStationView(){
 live=false;inspection=null;cutShell=false;showHouse=false;showGrid=false;moveTool=false;mode='move';dispatchHeat=1;
}
function stationLeave(){
 const sim=S.stationLive;
 if(!sim)return;
 sim.version++;sim.busy=false;
 S.stationLive=null;S.sheet=false;dispatchHeat=sim.priorHeat;
 const node=$('sxDispatch');node.hidden=true;node.innerHTML='';
 root.classList.remove('sdPhoto','sxStationMode');
 if($('sdModal').open)$('sdModal').close();
 restoreYard(sim.keep);S.wind=sim.priorWind;driftAir();
 Object.assign(viewport,sim.masks);
 if(masksActive())viewportRefresh();
 applyCamera()
}
function stationApply(view='',record=true){
 const sim=S.stationLive;
 if(!sim)return;
 fleetRates(sim,record);
 const row=sim.rows.find(r=>r.id===sim.watch)||sim.rows[0];
 const keep=sim.design;
 model=clone(keep.district?stationAssembly(keep.name,sim.rows,row.id,keep.district.serial):row.unit);
 if(sim.weather>=0)model.cfg.weather=sim.weather;
 dispatchHeat=row.load?row.load/100:1;
 solution=calculate();
 live=!!(row.on&&solution.solved&&!solution.faults.length);
 if(view)sim.camera=view;
 inspection=null;
 if(sim.camera==='cut'){
  const list=model.parts.filter(p=>turbines.includes(p.k)||heaters.includes(p.k)||['gen','cond','pump','cw','atom','gsu'].includes(p.k));
  const p=list[sim.index%list.length];
  if(p)inspection={id:p.id,section:true,noFlow:false,center:center.clone(),angle,elevation,range};
  else sim.camera='unit'
 }
 projection.geography(!inspection,districtContents);
 drawPlant();mark();
 if(view){
  const rowParts=model.parts;
  if(inspection){
   const p=find(inspection.id);
   angle=(p.k==='atom'?.18:.39)-p.r*Math.PI/2;elevation=.21;
   frameEquipment(p,true);range*=1.2
  }else if(sim.camera==='bridge'){
   const [name,eye,at]=atlasStops[0],d=new V(...eye).sub(new V(...at));
   center.set(...at);range=d.length();angle=Math.atan2(d.x,d.z);elevation=Math.asin(d.y/range)
  }else if(sim.camera==='station'){
   angle=.43;elevation=.527;
   const all=sim.rows.flatMap(r=>r.unit.parts);
   if(all.length)fitParts(all);else frame();
  }else if(rowParts.length){
   const rack=rowParts.filter(p=>!['mirror','river'].includes(p.k));
   const focus=rack.length?rack:rowParts;
   [angle,elevation]=fleetSight(sim,row,focus);
   fitParts(focus);range*=1.147
  }else{angle=.43;elevation=.527;frame()}
 }
 applyCamera();stationPanel()
}
function stationSummary(sim){
 const m=sim.total,bar=(label,value,t='')=>'<div class="sxDial '+t+'"><small>'+label+'</small><strong>'+value+'</strong></div>';
 const value=(v,unit,d=1)=>fmt(v,d)+' <span>'+unit+'</span>';
 return bar('Grid export',value(m.net,'MW',2),'accent')+
  bar('Station loads',value(m.aux,'MW'))+bar('Thermal η',m.online?value(m.eff,'%',2):'—')+
  bar('Makeup',value(m.makeup,'m³/h',0),m.makeup>(sim.waterCap??Infinity)+1e-8?'warn':'')+
  bar('Running cost',m.unpriced?'Incomplete':'$'+value(m.cost+m.fixed,'/h',0))+
  bar(m.delta<-.001?'Shortfall':'Surplus',value(Math.abs(m.delta),'MW',2),m.delta<-.001?'warn':'')
}
function stationPanel(){
 const sim=S.stationLive;
 if(!sim)return;
 const host=$('sxDispatch'),w=sim.rows.find(r=>r.id===sim.watch);
 if(sim.clean){host.innerHTML='';return}
 const tag=w.on?'Online':w.out?'Unavailable':w.load?'Startup blocked':'Offline';
 const on=sim.rows.filter(r=>r.on).length;
 const state=r=>r.out?'Out':r.on?fmt(r.point.net,1)+' MW':r.load?'Blocked':'Off';
 const list=sim.rows.map(r=>btn('stationUnit',unitTag(r.id,r.unit.name)+
  '<strong class="'+(r.on?'ok':r.out||r.load?'warning':'')+'">'+state(r)+'</strong>',r.id,'sxDispatchUnit'+(r===w?' current':''),r.unit.name)).join('');
 const val='<input id="sxThrottle" title="Heat input" type="range" min="55" max="100" step="1" value="'+(w.load||100)+'" '+(w.out||sim.busy?'disabled':'')+'>'+
  '<strong id="sxThrottleRead">'+(w.load?w.load+'%':'Off')+'</strong>';
 const name=inspection?title(find(inspection.id)):w.unit.name;
 const issue=!w.out&&w.load&&!w.on?w.point.issue:'';
 host.innerHTML='<div class="sxLiveStrip">'+
   '<div class="sxLiveTag"><small>STATION TRIAL</small><strong>'+on+' / '+sim.rows.length+' online</strong></div>'+
   stationSummary(sim)+btn('stationExit','Exit trial','','sdBorder','Return to the original design · Esc')+'</div>'+
  '<div class="sxDispatchLeft"><div class="sxLiveUnits">'+list+'</div>'+
   btn('stationTable','Dispatch board','','sdAccent sdFull','Set an export target, compare costs or take a unit offline')+'</div>'+
  '<div class="sxLiveBottom"><div class="sxActiveHeader"><strong>'+txt(name)+'</strong><span>'+tag+'</span></div>'+
   (issue?'<p>'+txt(issue)+'</p>':'')+
   '<div class="sxHeatControl">Heat '+val+btn('stationToggle',w.load?'Stop':'Start','',w.load?'':'sdAccent','',w.out||sim.busy)+
    btn('stationOut',w.out?'Restore':'Trip unit',w.id,w.out?'sdAccent':'','Force this unit out of service',sim.busy)+'</div>'+
   '<div class="sxLiveViews">'+btn('stationAll','Station')+btn('stationBridge','Bridge')+btn('stationUnit','Unit',w.id)+
    btn('stationCut',inspection?'Next cut':'Cutaway','','','Internal teaching view',!w.unit.parts.length)+
    btn('stationLight','Light','','','Cycle light · L')+btn('stationWind',windSettings[S.wind||0][0],'','','Cycle plume direction and speed · W')+btn('stationClean','Hide','','','Hide instruments · H')+'</div></div>';
 const throttle=$('sxThrottle');
 throttle.oninput=()=>{$('sxThrottleRead').textContent=throttle.value+'%'};
 throttle.onchange=()=>{w.load=+throttle.value;sim.plan=null;stationApply()}
}


async function searchStation(){
 const target=$('sxDemand'),rate=$('sxRate'),cap=$('sxWaterLimit');
 if(target&&rate&&cap){
  if(!target.value||!rate.value||!target.reportValidity()||!rate.reportValidity()||!cap.reportValidity())return;
  S.stationLive.waterCap=cap.value===''?null:+cap.value;
  S.stationLive.price=+rate.value;S.stationLive.demand=+target.value
 }
 const sim=S.stationLive;if(!sim||sim.busy)return;
 if(!$('sxDemand').value||!$('sxRate').value||!$('sxDemand').reportValidity()||!$('sxRate').reportValidity())return;
 const token=++sim.version;
 const ok=()=>sim===S.stationLive&&sim.version===token;
 sim.busy=true;sim.plan=null;sim.note='Checking available output…';dispatchDialog();stationPanel();
 const pause=()=>new Promise(res=>setTimeout(res,12));
 const options=[];
 try{
  for(let i=0;i<sim.rows.length;i++){
   if(!ok())return;
   const row=sim.rows[i];
   if($('sxSearchState'))$('sxSearchState').textContent='Unit '+row.id+' · solving available heat settings';
   await pause();
   if(!ok())return;
   if(!row.out&&!row.held&&!row.clash){
    for(let pct=55;pct<=100;pct+=9){
     if(row.cache.has((sim.weather<0?row.unit.cfg.weather:sim.weather)*1000+pct))continue;
     fleetScope(()=>{for(let k=pct;k<Math.min(101,pct+9);k++)fleetPoint(row,sim.weather,k)});
     await pause();if(!ok())return;
    }
   }
   options.push(fleetScope(()=>fleetChoices(row,sim.weather)))
  }
  const match=fleetMatch(options,sim.demand,sim.measure,1950,sim.waterCap);
  if(match.conflict){sim.note='Held units require at least '+fmt(match.minimum,1)+' m³/h. Release a hold or raise the ceiling.';return}
  if(!ok())return;
  fleetApply(sim,match);sim.note='';stationApply('',false)
 }catch(e){
  sim.note='Unable to match these settings.';console.error('Station matching',String(e))
 }finally{
  if(ok()){sim.busy=false;stationPanel();if($('sdModal').open)dispatchDialog()}
 }
}
function dispatchControl(k,v){
 if(k==='stationStart'){stationStart();return true}
 const sim=S.stationLive;if(!sim)return false;
 const row=sim.rows.find(r=>r.id===(+v||sim.watch));
 const table=$('sdModal').open;
 if(k==='stationExit'){stationLeave();return true}
 if(k==='closeDialog'||k==='stationBack'){
  $('sdModal').close();return true
 }
 if(k==='stationTable'){dispatchDialog();return true}
 if(k==='stationClean'){sim.clean=!sim.clean;stationPanel();return true}
 if(k==='stationWind'){S.wind=((S.wind||0)+1)%windSettings.length;driftAir();stationPanel();return true}
 if(k==='stationLight'){sim.light=(sim.light+1)%4;projection.yardLight(sim.light);return true}
 if(sim.busy)return true;
 switch(k){
 case 'stationMatch':searchStation();return true;
 case 'stationUnit':
  if(table)$('sdModal').close();
  sim.watch=row.id;sim.index=0;stationApply('unit',false);return true;
 case 'stationCut':
  if(inspection)sim.index++;else sim.index=0;
  stationApply('cut',false);return true;
 case 'stationAll':stationApply('station',false);return true;
 case 'stationBridge':stationApply('bridge',false);return true;
 case 'stationBigTrip':{
  const r=sim.rows.filter(r=>r.on).sort((a,b)=>b.point.net-a.point.net)[0];
  if(r)r.out=true;break
 }
 case 'stationToggle':if(!row.out)row.load=row.load?0:100;break;
 case 'stationOut':row.out=!row.out;break;
 case 'stationHold':row.held=!row.held;break;
 case 'stationReset':
  for(const r of sim.rows){r.load=r.include?100:0;r.out=false;r.held=!r.include}
  sim.weather=-1;sim.waterCap=null;sim.measure='cost';sim.price=70;
  sim.demand=Math.round(fleetRates(sim,false).net);sim.series=[];break;
 default:return true
 }
 sim.note='';sim.plan=null;stationApply('',k!=='stationHold');if(table)dispatchDialog();
 return true
}
function stationKey(e){
 e.stopImmediatePropagation();
 if($('sdModal').open){
  if(e.key==='Enter'&&['sxDemand','sxRate','sxWaterLimit'].includes(e.target.id)){e.preventDefault();searchStation()}
  return
 }
 if(e.ctrlKey||e.metaKey)return;
 const key={KeyH:'stationClean',KeyL:'stationLight',KeyW:'stationWind',Escape:'stationExit',KeyD:'stationTable',KeyC:'stationCut',Home:'stationAll'}[e.code];
 e.preventDefault();
 if(e.repeat)return;
 if(key)dispatchControl(key,'')
}
function bindDispatch(){
 const ui=$('sxDispatch');
 ui.addEventListener('pointerdown',e=>{
  const sim=S.stationLive;if(!sim||e.target!==ui||e.button>2)return;
  e.stopPropagation();e.preventDefault();
  if(sim.clean){sim.clean=false;stationPanel();return}
  if(e.isTrusted)ui.setPointerCapture(e.pointerId);
  const pan=e.button!==0||e.shiftKey;
  sim.drag={pan,axes:currentAxes(),x:e.clientX,y:e.clientY,angle,elevation,center:center.clone(),pointer:e.pointerId}
 });
 ui.addEventListener('pointermove',e=>{
  const drag=S.stationLive?.drag;if(!drag||drag.pointer!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.pan){
   const scale=2*Math.tan(cam.fov*Math.PI/360)*range/Math.max(1,innerHeight);
   center.copy(drag.center).addScaledVector(drag.axes.right,-dx*scale).addScaledVector(drag.axes.vertical,dy*scale)
  }else{angle=drag.angle-dx*.005;elevation=clamp(drag.elevation+dy*.005,-.37,1.563)}
  applyCamera()
 });
 for(const k of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(k,()=>{if(S.stationLive)S.stationLive.drag=null});
 ui.addEventListener('wheel',e=>{
  if(!S.stationLive||e.target!==ui)return;
  e.preventDefault();e.stopPropagation();range=clamp(range*Math.exp(clamp(e.deltaY,-340,340)*.00144),.9,6200);applyCamera()
 },{passive:false});
 ui.oncontextmenu=e=>e.preventDefault()
}

// Choose a clear side of the watched unit. A tall neighboring shell can
// otherwise fill most of the screen while a perfectly fitted unit sits behind.
function fleetSight(sim,row,parts){
 const bounds=layoutBounds(parts),c=bounds.getCenter(new V()),extent=bounds.getSize(new V());
 const follow=parts.map(p=>workBounds(p).getCenter(new V()));
 const other=sim.rows.filter(x=>x!==row).flatMap(r=>r.unit.parts.filter(p=>p.k!=='mirror').map(p=>workBounds(p,3)));
 const probe=new T.Ray(),hit=new V();
 let score=Infinity,bearing=.593,tilt=.349;
 const distance=Math.max(70,1.69*Math.max(extent.z,extent.y,extent.x));
 for(const pitch of [.349,.49,.639])for(const a of [.593,-.51,2.71,-2.696,1.103,-1.24,.094]){
  const eye=c.clone().addScaledVector(cameraAxes(a,pitch).back,distance);
  let risk=pitch*.39+.062*Math.abs(a-.593);
  for(const p of follow){
   probe.origin.copy(eye);probe.direction.copy(p).sub(eye).normalize();
   const span=eye.distanceToSquared(p);
   if(other.some(box=>box.containsPoint(eye)||probe.intersectBox(box,hit)&&hit.distanceToSquared(eye)<span))risk+=1
  }
  if(risk<score){score=risk;bearing=a;tilt=pitch}
 }
 return [bearing,tilt]
}
const windSettings=[['5 m/s ENE',4.7,-1.74],['12 m/s E',12,0],['Calm',0,0],['7 m/s NW',-4.95,-4.95],['4 m/s S',0,4],['8 m/s W',-8,0]];
function driftAir(){
 const [,east,south]=windSettings[S.wind||0];
 projection.breeze(east,south)
}