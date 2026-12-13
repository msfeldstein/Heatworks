function powerSide(p){
 if(!inSandbox()||(!electricalItem(p)&&!generatorKinds.includes(p.k)))return '';
 const e=powerSpec(p),network=solution.grid,rec=network?.devices.get(p.id);
 const unit=(k,n,unit)=>mk(k,fmt(n,2)+' '+unit);
 const input=(k,t,step=1)=>field('grid.'+k,e[k],t,...electricalLimits[k],step);
 const configurable=(k,t,items)=>'<label><span>'+t+'</span>'+list('grid.'+k,e[k],items.map((name,j)=>[j,name]))+'</label>';
 const hv=configurable('voltage','Grid kV',busKV),lv=configurable('genV','Terminal kV',unitKV);
 let html=cap('Electrical')+row(btn('oneLine','One-line ↗','','sdGrow'),btn('showCurrent',S.powerMarks?'Hide wires':'Trace','',S.powerMarks?'sdOn':''));
 const target=powerTarget(p);
 if(target){
  const candidates=model.parts.filter(o=>o.k===target);
  const options=[[0,'Auto · single '+card(target)],[-1,'Disconnected'],...candidates.map(o=>[o.id,title(o)])];
  if(e.to>0&&!find(e.to))options.push([e.to,'Missing #'+e.to]);
  html+='<label><span>'+card(target)+'</span>'+list('grid.to',e.to,options)+'</label>';
  if(rec?.out)html+=mk('Route to '+txt(title(rec.out.b)),units(rec.out.length,1))
 }
 if(generatorKinds.includes(p.k)){
  html+=lv+input('pf','Power factor · %')+input('feeds','Parallel feeds');
  if(rec?.out)html+=unit('Line current',rec.out.amps*.001,'kA')+unit('Lead loss',rec.loss*1000,'kW');
  else html+=help('Without a switchyard, the station uses the original electrical allowance.')
 }
 if(p.k==='gsu'){
  html+=lv+hv+input('mva','MVA per unit')+input('count','Installed units')+input('off','Offline units')+
   input('iron','No-load · ppm')+input('copper','Load loss · ppm')+
   configurable('cooling','Radiators',['Auto · 2 stages','Natural · 60%','Stage 1 · 80%','Stage 2 · 100%'])+
   input('fans','Full fans · W/MVA')+configurable('duct','Feeder',['Overhead span','Cable duct bank'])+
   input('lines','Outgoing circuits')+help('Losses are watts per MVA of transformer rating. Load loss scales with current squared.');
  if(rec){
   html+=unit('Apparent power',rec.mva,'MVA')+unit('In service',rec.rated,'MVA')+
    mk('Fan stages',rec.stages+' / 2')+unit('Fan motors',rec.fanMW*1000,'kW')+
    unit('Core loss',rec.noLoad*1000,'kW')+unit('Winding loss',rec.winding*1000,'kW');
   const test=secureGrid(model,solution).find(q=>q.id===p.id);
   if(test)html+=mk('One more offline',test.issues.length?'Blocked':fmt(test.margin,1)+' MVA spare',test.issues.length?'sdWarn':'sdPass')
  }
 }
 if(p.k==='bay'){
  html+=hv+input('paths','Circuits')+input('amps','A per circuit')+input('limit','Sending cap · MW')+
    configurable('closed','Breaker',['Open','Closed']);
  if(rec)html+=unit('Line current',rec.amps,'A')+unit('Delivered',rec.mw,'MW')+unit('Transfer limit',rec.limit,'MW')
 }
 if(p.k==='bess'){
  html+=input('mw','Inverter · MW')+input('hours','Hours')+input('efficiency','Round trip · %')+
   configurable('enabled','Dispatch',['Isolated','Available'])+unit('Energy capacity',e.mw*e.hours,'MWh')+
   btn('storageLab','Dispatch study ↗','','sdFull sdAccent')+help('Idle at the design point. Study a day of charging and discharging at the export bus.')
 }
 if(electricalItem(p)){
  html+=cap('Installed cost')+mk('Equipment',dollars(gridEstimate(p)))+
   mk('Fixed O&M',dollars(p.k==='bess'?e.mw*40000:gridEstimate(p)*.015)+' / yr')
 }
 if(rec?.out)html+=mk('Connection',dollars(rec.out.price));
 const warn=network?.issues.find(x=>x.id===p.id);
 if(warn)html+='<div class="sdWarn">'+txt(warn.msg)+'</div>';
 return '<div class="sxPower">'+html+'</div>'
}
function powerChange(k,v){
 const p=main();
 if(!inSandbox()||!p||!validElectrical(p)||!electricalSettings[p.k]||!Object.hasOwn(electricalSettings[p.k],k))return;
 const next={...p,electrical:{...p.electrical,[k]:+v}};
 if(k==='count'&&next.electrical.off>+v)next.electrical.off=+v;
 if(p.k==='gsu'&&k==='off'&&+v>powerSpec(p).count){inform('Cannot isolate more units than installed.','warn');display('',true);return}
 if(!validElectrical(next)||!insideSite(next)){inform('Check equipment size and plot limits.','warn');display('',true);return}
 if(p.fixed&&size(p).join()!==size(next).join()){inform('Unlock its position in Index to resize.','warn');display('',true);return}
 edit(()=>{p.electrical=next.electrical},'Electrical design updated',true);
 if(inspection)frameEquipment(p);
 if(solution.faults.length)inform(solution.faults[0].msg,'warn');else $('sdStatus').hidden=true
}
function attachStationGrid(storage){
 const result=layGrid(model,storage);
 if(!result.b){inform(result.error,'warn');return}
 if($('sdModal').open)$('sdModal').close();
 resetPick();setPage('layout',false);S.ids=result.ids.slice();sel=result.ids[0];S.powerMarks=true;
 edit(()=>model=result.b,'Switchyard installed · Ctrl + Z restores the previous plant');
 frame()
}
function electricVisit(id){
 const p=find(id);if(!p)return;
 if($('sdModal').open)$('sdModal').close();
 if(viewport.mask.has(id))viewport.mask.delete(id);
 S.powerMarks=true;choosePart(id);aim(p)
}
function singleLine(clear=true){
 if(!inSandbox())return;
 if(clear)S.wiring=null;
 const parts=model.parts,study=solution.grid;
 const order=[parts.filter(o=>generatorKinds.includes(o.k)),parts.filter(o=>o.k==='gsu'),parts.filter(o=>o.k==='bay'),parts.filter(o=>o.k==='bess')];
 const height=Math.max(264,...order.map(l=>l.length*138+56)),width=1050;
 const nodes=new Map();let shapes='',connectors='';
 const color=['#ffcd7b','#86cbfb','#83ebcf','#c6b7ff'];
 const power=(p)=>{
  const data=study?.devices.get(p.id),e=powerSpec(p);
  if(p.k==='gsu')return [fmt(data?.mva,1)+' / '+(e.count-e.off)*e.mva+' MVA',unitKV[e.genV]+' → '+busKV[e.voltage]+' kV'];
  if(p.k==='bay')return [fmt(data?.mw,1)+' MW',busKV[e.voltage]+' kV · '+(e.closed?'Closed':'Open')];
  if(p.k==='bess')return [e.mw+' MW  /  '+e.hours*e.mw+' MWh',e.enabled?'Storage available':'Isolated'];
  const produced=solution.solved?(p.k==='gas'?s(59):solution.machines.find(m=>m.generator.id===p.id)?.mw):NaN;
  return [fmt(produced,1)+' MW',unitKV[e.genV]+' kV · PF '+fmt(e.pf*.01)]
 };
 for(const [i,items] of order.entries()){
  const x=120+270*i;
  shapes+='<text x="'+x+'" y="26" text-anchor="middle" fill="'+color[i]+'" font-size="14">'+['GENERATION','STEP-UP','GRID EXPORT','STORAGE'][i]+'</text>';
  for(const [j,o] of items.entries())nodes.set(o.id,{p:o,x,y:46+(j+.5)*(height-46)/items.length,i})
 }
 const origin=find(S.wiring),compatible=origin&&powerTarget(origin);
 const link=(x,y,xx,yy,c,name)=>{
  const mx=(x+xx)*.5;
  return '<path d="M'+x+' '+y+' H'+mx+' V'+yy+' H'+xx+'" fill="none" stroke="'+c+'" stroke-width="2.6" stroke-linejoin="round" class="'+(live?'sxHot':'')+'"><title>'+txt(name)+'</title></path>'+
   '<circle cx="'+xx+'" cy="'+yy+'" r="4" fill="'+c+'"/>'
 };
 for(const [id,{i,x,y,p}] of nodes){
  const target=powerDestination(model,p),next=nodes.get(target?.id),can=powerTarget(p),reverse=p.k==='bess',side=reverse?-1:1;
  const issue=study?.issues.find(q=>q.id===id);
  const tint=issue?'#ff987b':color[i],rows=power(p),eligible=compatible===p.k;
  const edge=study?.devices.get(id)?.out;
  if(next)connectors+=link(x+side*91,y,next.x-side*92,next.y,tint,edge?units(edge.length,1)+' · '+fmt(edge.loss*1000,2)+' kW':title(target));
  const note=can?(next?'Rewire':'Connect'):'Inspect';
  const shape=i===0?'<circle r="12"/><path d="M-7 0Q-4 -8 0 0T7 0"/>':i===1?'<circle cx="-5" r="9"/><circle cx="5" r="9"/>':i===2?'<path d="M-12 0H-5L5 '+(powerSpec(p).closed?0:-9)+' M5 0H12"/><circle cx="-5" r="2"/><circle cx="5" r="2"/>':'<path d="M-11 -8H11V8H-11Z M-5 -4V4 M1 -4V4 M7 -4V4"/>';
  shapes+='<g class="sxNode" transform="translate('+x+' '+y+')"><title>'+txt(issue?.msg||title(p))+'</title>'+
   '<rect x="-92" y="-54" width="184" height="108" rx="9" fill="'+(eligible?'#215349':id===S.wiring?'#4a4030':'#192e3c')+'" stroke="'+tint+'" stroke-width="'+(eligible||id===S.wiring?2.6:1)+'"/>'+
   '<g transform="translate(-67 -31)" fill="none" stroke="'+tint+'" stroke-width="2.15">'+shape+'</g>'+
   '<text x="-45" y="-26" font-weight="600" fill="'+tint+'">'+txt(title(p).slice(0,16))+'</text>'+
   '<text y="-2" text-anchor="middle">'+txt(rows[0])+'</text><text text-anchor="middle" y="17" fill="#b3cbd6" font-size="13">'+txt(rows[1])+'</text>'+
   '<g data-sd="'+(eligible?'powerTo':'powerVisit')+'" data-val="'+id+'"><rect x="-92" y="-54" width="184" height="108" fill="transparent"/></g>'+
   '<g data-sd="'+(eligible?'powerTo':can?'powerFrom':'powerVisit')+'" data-val="'+id+'"><rect x="-89" y="25" width="178" height="27" rx="6" fill="#112330"/><text text-anchor="middle" y="43" font-size="13" fill="'+tint+'">'+(eligible?'Connect here':note)+'</text></g></g>'
 }
 const manual=study?.explicit||parts.some(o=>['gsu','bay'].includes(o.k));
 const intro=origin?row(help('Select the receiving '+card(compatible)+' for '+txt(title(origin))+'.'),btn('powerTo','Disconnect',-1,'sdDanger'),btn('oneLine','Cancel')):
   row(help('Click a device to inspect it. Use Connect or Rewire to choose a destination.'),btn('electricalFrame','Frame yard'),btn('gridExample','Junction'),btn('gridSplit','Crossroads'));
 const chart='<div class="sxPowerChart"><svg viewBox="0 0 '+width+' '+height+'" style="min-height:'+Math.round(height*.72)+'px" font-family="Segoe UI" font-size="14" fill="#e5f3f8">'+connectors+shapes+'</svg></div>';
 const builds=manual?'':row(help('Standard electrical losses are included until you install a switchyard.'),btn('installGrid','Add switchyard',0),btn('installGrid','With storage',1,'sdAccent'));
 const balance=!study?'':sectionPower(study);
 modal('Electrical one-line','<div class="sxReport">'+intro+chart+builds+balance+'</div>','Balanced AC   /   Unit '+focusId())
}


function sectionPower(study){
 const tests=secureGrid(model,solution);
 const warnings=study.issues.map(x=>btn('powerVisit',txt(x.msg),x.id,'sdDanger')).join('');
 return '<div class="sxStats">'+mk('Transformer fans',fmt(study.fanMW*1000,2)+' kW')+mk('Core / winding',fmt(study.core,3)+' / '+fmt(study.copper,3)+' MW')+
  mk('Lead loss',fmt(study.lines*1000,1)+' kW')+mk('Net forecast',fmt(study.net,3)+' MW')+
  mk('Installed additions',dollars(study.capital))+mk('Grid O&M',dollars(study.service)+' / yr')+'</div>'+warnings+
  (tests.length?label('N − 1 check','One transformer offline')+tests.map(t=>row(
   btn('powerVisit',txt(title(find(t.id))),t.id),'<span>'+fmt(t.mva,1)+' MVA demand · '+fmt(t.rating,0)+' MVA active</span>',
   '<b class="'+(t.issues.length?'sdWarn':'sdPass')+'">'+(t.issues.length?'Unavailable':fmt(t.output,3)+' MW')+'</b>')).join(''):'')+
  (study.batteryMW?btn('storageLab','Storage dispatch · '+study.batteryMW+' MW / '+study.batteryMWh+' MWh','','sdFull sdAccent'):'')+
  help('Separate transformer banks share no automatic transfer. House loads are served at the high side. This is a real and reactive power screen with resistive losses. No fault currents, voltage regulation or AC power flow are simulated.')
}
function powerCommand(k,v){
 switch(k){
 case 'oneLine':singleLine();return true;
 case 'gridSplit':case 'gridExample':if($('sdModal').open)$('sdModal').close();setPage('parts',false);replace(k==='gridSplit'?doubleNetwork():intertie());S.powerMarks=true;syncUI();return true;
 case 'installGrid':attachStationGrid(+v);return true;
 case 'powerVisit':electricVisit(+v);return true;
 case 'powerFrom':S.wiring=+v;singleLine(false);return true;
 case 'powerTo':{
  const p=find(S.wiring);if(!p)return true;
  edit(()=>assignGrid(model,p,+v),'Electrical connection updated',true);singleLine();return true
 }
 case 'showCurrent':S.powerMarks=!S.powerMarks;display('',true);return true;
 case 'electricalFrame':{
  if($('sdModal').open)$('sdModal').close();
  S.powerMarks=true;
  const items=model.parts.filter(p=>electricalItem(p)||generatorKinds.includes(p.k));
  sdSelect([]);if(items.length)fitParts(items);return true
 }
 case 'storageLab':storageStudy();return true
 }
 return false
}
function gridOverlay(){
 if(!inSandbox()||!S.powerMarks||!solution.grid||mode!=='move'||carry||S.drag||S.page==='units')return '';
 const g=solution.grid;
 let svg='';
 for(const rec of g.devices.values())if(rec.connection&&!masked(rec.p))svg+=drawExport(rec);
 for(const r of g.edges){
  if(masked(r.a)||masked(r.b))continue;
  const path=r.path.map(v=>v.clone().setY(Math.max(.26,v.y)));
  const color=r.a.k==='bess'?'#cebcff':r.a.k==='gsu'?'#75f7e4':'#ffdd7a';
  for(let j=1;j<path.length;j++)svg+=worldLine(path[j-1],path[j],color,2.8,'5 5');
  const mid=path[0].clone().lerp(path.at(-1),.5);
  if(range<420)svg+=chip(projected(mid),r.volts?fmt(r.volts,1)+' kV  ·  '+fmt(r.amps,0)+' A':'Storage link',color,-17)
 }
 return svg
}
