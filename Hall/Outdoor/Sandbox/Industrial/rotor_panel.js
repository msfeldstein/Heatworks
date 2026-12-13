function rtInspector(p){
 if(!inSandbox())return '';
 if(p.k==='gen')return '<label>Shaft rpm'+list('rt.rpm',p.rpm||0,[[0,'Auto · '+rtSpeed(model)],[1500,'1,500 · 50 Hz'],[1800,'1,800 · 60 Hz'],[3000,'3,000 · 50 Hz'],[3600,'3,600 · 60 Hz']])+'</label>';
 const t=p.rotor;
 if(!t)return btn('rtDesign','Design flow path','','sdFull sdAccent','Size an initial rotor from the solved exhaust volume');
 const q=rtShape(p),o=solution.rotors?.get(p.id),tab=S.rotorTab||'case';
 const input=(key,title)=>field('rt.'+key,t[key],title,...rtLimits[key]);
 const pick=(key,title,options)=>'<label>'+title+list('rt.'+key,t[key],options.map((x,j)=>[j,x]))+'</label>';
 const tabs=row(...[['case','Casing'],['blades','Stages'],['train','Rotor'],['duty','Duty']].map(([k,v])=>btn('rtTab',v,k,k===tab?'sdAccent':'')));
 let v=pair('Shaft span',fmt(q.width,2)+' m')+pair('Exit area',fmt(rtArea(t.hub,t.span,t.flows,t.block),2)+' m²');
 if(tab==='case')v+='<label>Steam path'+list('rt.flows',t.flows,[[1,'Single flow'],[2,'Opposed flows']])+'</label>'+
  pick('shell','Shell',['Single wall','Double wall'])+
  (p.k==='lp'?pick('hood','Exhaust hood',['Compact','Standard','Diffuser']):'')+
  input('hub','Hub diameter mm')+input('span','Final blade mm')+input('block','Blockage %')+
  input('pitch','Axial pitch mm')+btn('rtFit','Fit between bearings','','sdFull')+
  help('The rotor grows outward when a stage no longer fits. Check shaft gaps, lifting space and pipe routing.');
 if(tab==='train')v+=input('bore','Shaft diameter mm')+pick('bearing','Bearings',['Sleeve','Tilting pad','Low loss'])+
  pick('seal','Shaft seals',['Labyrinth','Brush','Hybrid'])+input('clearance','Gland gap mm')+
  pick('turn','Turning gear',['None','Electric','Hydraulic'])+pick('material','Last row',['Blade steel','Titanium'])+
  (o?btn('rtGenerator','Generator · '+o.rpm+' rpm',o.gen,'sdFull'):'')+
  help('Set shaft speed at the coupled generator. Torque and tip speed follow the shaft. Turning gear is visible in the service bay.');
 if(tab==='blades'){
  const i=S.rotorIndex=clamp(S.rotorIndex||0,0,q.pairs-1),z=rtBlade(p,i);
  const pairField=(name,caption,lo,hi)=>field('rt.stage.'+name,z[name],caption,lo,hi,1);
  v+=(p.rows.length?pair('Pressure pairs',p.rows.length):input('pairs','Pairs per flow'))+
   input('root','First span %')+input('blades','Blades per wheel')+input('tilt','Twist °')+
   '<label>Pair'+list('rt.index',i,Array.from({length:q.pairs},(_,k)=>[k,(k+1)+(k===q.pairs-1?' · exit':'')+(t.stages?.[k]?' · edited':'')]))+'</label>'+
   (i===q.pairs-1?input('span','Final blade mm'):pairField('span','Span mm',10,2100))+
   pairField('blades','Wheel blades',16,180)+pairField('guides','Guide vanes',16,180)+pairField('angle','Twist °',-50,50)+
   btn('rtRestore','Reset this pair','','sdFull','Use casing settings',!z.custom);
  if(o){
   const r=o.stages[i];
   v+=pair('Exit pressure',fmt(r.dest,3)+' bar')+pair('Axial velocity',fmt(r.axial,1)+' m/s')+pair('Enthalpy drop',fmt(r.dh,1)+' kJ/kg')
  }
  v+=p.rows.length?pick('sliding','Pressure mode',['Fixed rows','Sliding ratio'])+btn('rtClear','Use casing efficiency','','sdFull'):btn('rtSchedule','Create pressure schedule','','sdFull sdAccent','Set explicit stator and wheel efficiencies',!o);
  v+=help(p.rows.length?'Sliding mode follows current conditions. The first intermediate pressure is capped at 160 bar. Editing a pressure in Edit blade rows returns to fixed mode.':'Intermediate pressures are estimated for sizing. Create a schedule to solve explicit stage work.')
 }
 if(tab==='duty')v+=!o?help('Complete the train and check its shaft alignment to calculate performance.'):
  pair('Speed',fmt(o.rpm,0)+' rpm')+pair('Casing work',fmt(o.kw*.001,2)+' MW')+pair('Shaft torque',fmt(o.torque,1)+' kN·m')+
  pair('Exhaust volume',fmt(o.volume,1)+' m³/s')+pair('Axial velocity',fmt(o.axial,1)+' m/s')+
  pair('Rotor mass est.',fmt(o.inertia.mass/1000,1)+' t')+pair('Stored energy',fmt(o.inertia.energy,2)+' MJ')+pair('Tip speed',fmt(o.tip,1)+' m/s')+pair('Blade stress est.',fmt(o.bladeStress,0)+' MPa')+
  pair('Shaft shear est.',fmt(o.stress,1)+' MPa')+pair('Exit loss',fmt(o.leaving,2)+' kJ/kg')+
  pair('Seal loss factor',fmt(100*o.gland,2)+'%')+
  pair('Efficiency factor',fmt(100*o.applied,2)+'%')+
  help('Simplified mechanical screening and relative efficiency corrections. Material limits and cost premiums are estimates.');
 const notes=o?[...o.faults,...o.warnings]:[];
 return '<div class="rtDetail">'+cap('Turbine design')+tabs+v+
  notes.map(txt).map(t=>'<p class="warn12">'+t+'</p>').join('')+
  pair('Hardware premium',dollars(rtPrice(p)))+pair('Additional O&M / yr',dollars(.012*rtPrice(p)))+row(btn('rtDesign','Resize'),btn('rtRemove','Standard'))+
  help('Resize replaces the mechanical design. Standard keeps thermodynamic blade rows.')+'</div>'
}
function rtEdit(key,value){
 const p=find(sel);if(!p||!inSandbox())return;
 const x=+value;
 if(key==='rpm'&&p.k==='gen'){
  edit(()=>{if(x)p.rpm=x;else delete p.rpm},'Shaft speed updated',true);return
 }
 if(!p.rotor)return;
 if(key==='index'){S.rotorIndex=x;display('',true);return}
 edit(()=>{
  const t=p.rotor;
  if(key.startsWith('stage.')){
   const i=S.rotorIndex||0,{span,blades,angle,guides}=rtBlade(p,i);
   t.stages??=Array(8).fill(null);
   t.stages[i]={span,blades,angle,guides,[key.slice(6)]:x}
  }else if(key==='sliding'||Object.hasOwn(rtLimits,key))t[key]=x
 },'Recalculated turbine and connected equipment',true)
}
function rtCommand(k,v){
 if(k==='rtGenerator'){choosePart(+v);return true}
 if(!['rtTab','rtDesign','rtRemove','rtFit','rtSchedule','rtClear','rtRestore'].includes(k))return false;
 const p=find(sel);if(!p||!turbines.includes(p.k))return true;
 if(k==='rtTab'){S.rotorTab=v;display('',true)}
 else{
  const t=p.rotor;
  if(k==='rtDesign'){S.rotorTab='case';S.rotorIndex=0;edit(()=>p.rotor=rtInitial(p,solution),'Rotor sized · inspect clearances',true)}
  else if(k==='rtRemove')edit(()=>delete p.rotor,'Restored standard casing',true);
  else if(k==='rtRestore')edit(()=>t.stages[S.rotorIndex||0]=null,'Restored stage geometry',true);
  else if(k==='rtFit')edit(()=>{
   const end=(p.k==='lp'?2.78:3.35)+(t.flows===2?.44:0);
   t.pitch=clamp(Math.floor((envelope[p.k][0]-end)*1000*frameFactor(p)/(rtRows(p)*t.flows)),100,1450)
  },'Pitch fitted to frame',true);
  else if(k==='rtSchedule'){
   const q=solution.rotors.get(p.id),rows=rtAutoRows(p,q);
   if(!rows){notice('Choose fewer pairs or a lower inlet pressure for this schedule.');return true}
   edit(()=>{p.rows=rows;t.sliding=1},'Sliding blade rows created',true)
  }else if(k==='rtClear')edit(()=>{t.pairs=rtRows(p);p.rows=[];t.sliding=0},'Casing efficiency active',true)
 }
 const side=$('panel9'),q=side.querySelector('.rtDetail');
 if(q)side.scrollTop+=q.getBoundingClientRect().top-side.getBoundingClientRect().top-58;
 return true
}
