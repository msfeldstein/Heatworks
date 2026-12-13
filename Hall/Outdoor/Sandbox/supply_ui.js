function rxTitle(i){
 const d=sourceSpecs(i);
 return d.tag+' · '+d.name
}
function supplyInspector(p){
 const d=reactorFor(p);
 let body=cap(d.name)+(inSandbox()?list('reactor.choice',d.index,reactorModels.map((o,i)=>[i,o.tag+' · '+o.name])):'')+
  pair('Cycle',d.main)+pair('Reactor heat',fmt(d.thermal,1)+' MWt')+pair('Steam budget',fmt(d.steam,0)+' MWt');
 if(inSandbox())body+=btn('rxCompare','Compare steam supplies','','sdFull')+
  (inspection?'':btn('rxInspect','Open building section','','sdFull'));
 if(inspection?.section){
  body+=sectionKey(d)
 }else if(!d.index)body+=pair('Concrete drum','44.8 m across')+pair('Crown','51.2 m across');
 return body
}
function supplyFooter(p){
 const d=reactorFor(p),heat=d.thermal-d.steam;
 let body=cap(d.plan+'  /  '+d.tag)+
   pair('Main steam',fmt(d.bar,1)+' bar(a)  ·  '+fmt(d.temp,1)+' °C')+pair('Reheat limit',fmt(d.rh,0)+' °C')+
   pair('Unit envelope',d.envelope.join(' × ')+' m')+
   (heat?pair('Outside steam cycle',fmt(heat,1)+' MWt'):'')+
   '<p>'+txt(d.cycle)+'</p>'+cap('Cost basis · 2023 USD')+
   pair('Installed benchmark','$'+fmt(d.kw,0)+' / kW')+pair('Reference net',d.rated+' MW')+
   pair('Fixed service','$'+fmt(d.annual,2)+' / kW·yr')+pair('Variable service','$'+fmt(d.variable,2)+' / MWh')+
   pair('Fuel proxy','$'+fmt([4,6.40,10][model.cfg.fuel],2)+' / MWh')+
   '<p>'+(d.index===2?'EIA small modular nuclear case':'EIA large US PWR case')+' scaled by reference power. Local cooling, piping and turbine costs are applied separately.</p>';
 return body
}
function setReactor(p,i){
 if(!p||p.k!=='atom'||!inSandbox()||!reactorModels[i])return;
 if(p.fixed){inform('Unlock the building in Index to change its size.','warn');display('',true);return}
 const test={...p,variant:i};
 if(!insideSite(test)){inform('The larger building extends outside your site. Move it inward first.','warn');display('',true);return}
 edit(()=>{if(i)p.variant=i;else delete p.variant},rxTitle(i)+' · Retained your turbine and reheat settings',true);
 if(inspection)frameReactor(p,!!inspection.section);
 if(solution.faults.length)inform(solution.faults[0].msg,'warn')
}
function rxStudy(examples=false){
 const p=main();
 const valid=!examples&&p?.k==='atom',original=model,priorHeat=dispatchHeat;
 const records=[];
 try{
  for(const [i,m] of reactorModels.entries()){
   let b=valid?adaptReactor(original,i):reactorPlan(i);
   b.cfg.duty=2;b.cfg.weather=0;b.cfg.capital=1;
   if(!valid)b.cfg.fuel=1;
   const s1=sourceSpecs(i);
   const r=validBay(b)?trialReading(b,0,100):{ready:false,issue:'Outside plot'};
   records.push({m,i,r,s1,fuel:r.solved?s(10):NaN,om:r.solved?s(11):NaN})
  }
 }finally{model=original;dispatchHeat=priorHeat;solution=calculate()}
 const fields=['Steam supply','Heat MWt','Steam bar(a)','°C','Net MW','House MW','Net η %','Installed','Fuel / yr','O&M / yr','$/MWh'];
 const rows=records.map(({m,i,r,s1:d,fuel,om})=>{
  const meter=n=>r.ready?fmt(n,2):'—',cost=n=>r.ready?dollars(n*1e6):'—';
  const data=[btn(valid?'rxApply':'rxStudyPlan',m.tag,i,valid&&(p.variant||0)===i?'sdOn':'',valid?'Set reactor family':'Open '+m.plan),fmt(d.thermal,1),fmt(d.bar,1),fmt(d.temp,1),meter(r.net),meter(r.aux),meter(r.eff),cost(r.installed),cost(fuel),cost(om),meter(r.lcoe)];
  return '<tr>'+data.map(v=>'<td>'+v+'</td>').join('')+'</tr>'+
   (r.ready?'':'<tr><td colspan="11" class="sdWarn">'+txt(m.tag+' · '+r.issue)+'</td></tr>')
 }).join('');
 const caption=valid?'One steam train, five supplies':'Five editable designs';
 modal(caption,'<div class="sxReport">'+help('New build  ·  85% operation  ·  Mild conditions  ·  2023 USD  ·  Rated heat input')+
  '<div class="sxReportGrid"><table><thead><tr>'+fields.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>'+
  help(valid?'Choose a row to change the heat supply only. Reheat, turbine pressure, pumps, condenser and generator stay as built. The forecast above uses common duty and weather. Applying a change keeps your original operating settings.':
    'Each row uses a complete example, including its own turbine, heater and cooling configuration. Select a row to open that plant as a reversible edit.')+
  help('Cost references use EIA’s US large pressurized-water and modular nuclear cases. The non-PWR designs use these as proxies. Fuel scales with rated power and heat input, so a less efficient steam train still pays for the heat it uses.')+
  help('A dash indicates an infeasible layout. Costs exclude construction financing and decommissioning. Study figures are screening estimates.')+'</div>','Steam supply   /   Sandbox')
}
function reactorStudyPanel(){
 const plants=reactorModels.map((m,i)=>{
  const d=sourceSpecs(i);
  return '<div class="sxPlantChoice">'+
  '<img src="'+thumbnails.get(i?'rx'+i:'atom')+'" alt="" draggable="false">'+
  '<div><strong>'+txt(m.plan)+'</strong><small>'+txt(rxTitle(i))+'</small></div>'+
  '<div class="sxCondition">'+fmt(d.thermal,1)+' MWt  ·  '+d.bar+' bar(a)  ·  '+fmt(d.temp,1)+' °C</div>'+
  '<p>'+txt(m.cycle)+'</p>'+
  row(btn('rxStudyPlan','Edit plant',i,'sdAccent'),btn('rxAdd','Add unit',i,'','Install beside current plant',unitEntries(model).length>=unitLimit))+'</div>'
 }).join('');
 if(files.open)files.close();
 modal('Nuclear stations','<div class="sxPlantGrid">'+plants+'</div>'+row(
  help('Edit plant replaces the sandbox as one undoable change. Add unit keeps what you have.'),btn('rxExamples','Compare costs','','sdAccent')),'Design library')
}
function supplyButtons(k,v){
 switch(k){
 case 'rxLibrary':reactorStudyPanel();return true;
 case 'rxCompare':rxStudy();return true;
 case 'rxExamples':rxStudy(true);return true;
 case 'rxApply':$('sdModal').close();setReactor(main(),+v);return true;
 case 'rxStudyPlan':{
  if($('sdModal').open)$('sdModal').close();
  setPage('parts',false);replace(reactorPlan(+v));return true
 }
 case 'rxAdd':beginStamp(reactorPlan(+v),true);return true;
 case 'rxInspect':{
  const p=main();if(!p)return true;
  if(!inspection)inspectPart(p);
  if(!inspection.section)act('waterCut');return true
 }
 default:return false
 }
}
