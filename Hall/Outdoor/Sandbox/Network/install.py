def install_network(name,rep,asset,css):
    def read(path):return asset('Network/'+path)

    if name=='assembly.js':
        rep("function processView(root,d,locate,initial,prior){","function processView(root,d,locate,initial,prior,designer=null,refresh=null){")
        rep("if(n){\n   const incident=conn(n.id);","if(designer)html+=designer.markup(n,e);\n  if(n){\n   const incident=conn(n.id);")
        rep("if(b.dataset.filter){\n   filter=b.dataset.filter;","if(designer&&b.dataset.build)return designer.command(b.dataset.build,selection,select,refresh,root);\n  if(b.dataset.filter){\n   filter=b.dataset.filter;")
        rep("root.classList.toggle('pdShowSide',!!item);","root.classList.toggle('pdShowSide',!!item||!!designer?.enabled);")
        rep("""root.addEventListener("close",()=>{observer.disconnect();if(root.open)return;root.innerHTML='';root.onclick=null;root.onkeydown=null},{once:true});""","""const dispose=()=>{observer.disconnect();root.removeEventListener('close',dispose);if(root.open)return;root.innerHTML='';root.onclick=null;root.onkeydown=null};
 root.addEventListener('close',dispose);""")
        rep("return {positions,lines:()=>lines,select,fit,close}","return {positions,lines:()=>lines,select,fit,close,dispose}")
        rep("function openProcess(){\n if(!active||pdDialog.open||",asset('Network/diagram.js')+"""
function openProcess(event=null){
 const refreshing=!!event?.designer;
 if(!active||pdDialog.open&&!refreshing||""")
        rep(' const snap=processData();',""" const snap=processData();
 const tools=refreshing?event.designer:diagramTools();
 if(refreshing)pdState?.dispose();""")
        rep("},initial,key===pdKey?pdState?.positions:null);","""},refreshing?event.target:initial,key===pdKey?pdState?.positions:null,tools,target=>openProcess({designer:tools,target}));""")
        rep("pair('Inside Ø',(r.run.count>1?r.run.count+' × ':'')+r.run.id+' mm')","pair('Inside Ø',(r.run.count>1?r.run.count+' × ':'')+r.run.id+spoolLayout(r).filter(c=>c.kind===3).map(c=>' → '+c.end).join('')+' mm')")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#processY .hwPd{display:grid;gap:7px;margin:10px 0 14px;padding:10px;background:#172f3b;border:1px solid #325467;border-radius:8px}
#processY .hwPd>div{display:flex;gap:4px;justify-content:space-between}
#processY .hwPd :is(select,input){min-width:0;width:100%;padding:7px;border-radius:5px;border:1px solid #406477;background:#0b1b25;color:#d4ecef;font-size:12px}
#processY .hwPd label{min-width:0;color:#a3cecc;font-size:11px}
#processY .hwPd [data-build]{font-size:12px;display:block;color:#8aefcb;background:#173c40;border-color:#376e6c;padding:7px;flex:1}
#processY .hwPd [data-build]:hover{background:#24615d}
#processY .hwPd [data-build=remove],#processY .hwPd [data-build=unlink]{color:#ffb599;background:#382e2f}
#processY .hwPd p{margin:0;font-size:12px}
#processY .hwPd [role=status]{color:#ffc876}
/* Assembly studio.''')
    if name=='assembly-model.js':
        rep('function validBay(b){',read('balance.js')+'\n'+read('cooling.js')+'\n'+read('ac_flow.js')+'\n'+read('station_grid.js')+'\nfunction validBay(b){')
        rep('if(!validBasin(b.cfg.basin)', 'if(!validAC(b.stationGrid)||!validHeader(b.headers)||!validBasin(b.cfg.basin)')
        rep('const {district,...single}=b;', 'const {stationGrid,headers,district,...single}=b;')
        rep('function stationAssembly(name,rows,id,serial){','function stationAssembly(name,rows,id,serial,headers,stationGrid){')
        rep('return {...active.unit,name,district:', 'return {...active.unit,...(stationGrid?{stationGrid}:{}),...(headers?{headers}:{}),name,district:')
        rep('x.unit.district!==undefined||!validBay', 'x.unit.district!==undefined||x.unit.stationGrid!==undefined||x.unit.headers!==undefined||!validBay')
        rep('stationAssembly(current.name,rows,serial,serial+1)', 'stationAssembly(current.name,rows,serial,serial+1,current.headers,current.stationGrid)')
        rep('stationAssembly(b.name,rows,active,b.district?.serial||2)', 'stationAssembly(b.name,rows,active,b.district?.serial||2,b.headers,b.stationGrid)')
        rep('row.value=m;', 'row.value=m; m.loop=loopPoint(solution);')
        rep('if(priced&&(!row.include||!m.ready))totals.cost+=m.installed*annualRecovery+game.dispatchFixedOM()/1e6;', '''row.meter={priced,hours:s(49),fixed:game.dispatchFixedOM()/1e6,production:s(10)+s(11),price:s(50),cooling:s(41)+s(40)}
  }
  const servicesAtSite=stationServices(b,rows);
  const {network,ac,trip}=servicesAtSite;
  if(ac){totals.capital+=ac.cost/1e6;totals.cost+=ac.cost*(annualRecovery+.012)/1e6}
  if(network){totals.capital+=network.cost/1e6;totals.cost+=network.cost*(annualRecovery+.015)/1e6}
  for(const row of rows){
   const {priced,hours,fixed,production,price,cooling}=row.meter,m=row.value;
   if(trip.has(row.id)&&m.ready){m.ready=false;m.issue=trip.get(row.id)}
   if(priced&&(!row.include||!m.ready))totals.cost+=m.installed*annualRecovery+fixed;''')
        rep('totals.energy+=m.net*s(49);totals.cost+=s(10)+s(11)+m.installed*annualRecovery;', 'totals.energy+=m.net*hours;totals.cost+=production+m.installed*annualRecovery;')
        rep('totals.sales+=s(50)*m.net*s(49)/1e6;totals.cooling+=s(41)+s(40)', '''totals.sales+=price*m.net*hours/1e6;totals.cooling+=cooling;
   if(network?.demand){
    const share=network.bound.has(row.id)?(m.loop?.flow||0)/network.demand:0;
    totals.energy-=network.pump*share*hours;totals.sales-=network.pump*share*price*hours/1e6
   }''')
        rep('totals.eff=totals.heat>0?', '''if(network){
   totals.net-=network.pump;totals.aux+=network.pump;totals.cooling+=network.pump;
   const other=network.ports.filter(p=>p.kind==='user'&&!p.issue).reduce((v,p)=>v+p.capacity,0);
   if(other&&network.demand){
    const mwh=8760*network.pump*other/network.demand;
    totals.energy-=mwh;totals.sales-=mwh*(rows[0].meter.price||0)/1e6
   }
  }
  if(ac){
   const active=rows.filter(r=>r.include&&r.value.ready&&ac.gridIds.has(r.id));
   const mw=active.reduce((v,r)=>v+r.value.net,0);
   const weighted=key=>mw?active.reduce((v,r)=>v+r.value.net*r.meter[key],0)/mw:0;
   const mwh=ac.load*8760+ac.loss*(mw?weighted("hours"):8760);
   totals.net-=ac.loss+ac.load;totals.aux+=ac.loss+ac.load;
   totals.energy-=mwh;totals.sales-=mwh*(mw?weighted("price"):(rows[0]?.meter.price||0))/1e6
  }
  totals.eff=totals.heat>0?''')
        rep('return {rows,totals,conflicts}', 'return {rows,totals,conflicts,network,ac,servicesAtSite}')
        rep('return {rows,weather:-1','return {rows,headers:design.headers,stationGrid:design.stationGrid?clone(design.stationGrid):undefined,weather:-1')
        rep('const data={...m,fuel,service,','const data={...m,loop:loopPoint(solution),fuel,service,')
        rep('   total.fixed+=r.fixed;', '''  }
  const result=sim.servicesAtSite=stationServices(sim,sim.rows);
  const network=sim.network=result.network,ac=sim.ac=result.ac;
  total.fixed+=((network?.cost||0)*.015+(ac?.cost||0)*.012)/8760;
  for(const r of sim.rows){
   if(result.trip.has(r.id)){
    r.on=false;r.point={...r.point,ready:false,issue:result.trip.get(r.id)}
   }
   const point=r.point;
   total.fixed+=r.fixed;''')
        rep('if(cap.ready)total.capacity+=cap.net', 'if(cap.ready&&!result.trip.has(r.id))total.capacity+=cap.net')
        rep('total.eff=total.heat>0?', '''const stationLoad=(network?.pump||0)+(ac?.load||0)+(ac?.loss||0);
  total.aux+=stationLoad;total.net-=stationLoad;
  total.capacity=Math.max(0,total.capacity-stationLoad);
  total.eff=total.heat>0?''')
        rep('sim.plan=plan;\n return fleetRates(sim)', '''sim.plan=plan;
 const actual=fleetRates(sim);
 if(sim.headers||sim.stationGrid)Object.assign(plan,{net:actual.net,cost:actual.cost,heat:actual.heat,makeup:actual.makeup,feasible:actual.net>=sim.demand-1e-8&&actual.makeup<=(sim.waterCap??Infinity)+1e-8,max:actual.capacity});
 return actual''')
    if name=='assembly.js':
        rep('stationAssembly(keep.name,sim.rows,row.id,keep.district.serial):row.unit','stationAssembly(keep.name,sim.rows,row.id,keep.district.serial,keep.headers,sim.stationGrid):{...row.unit,...(sim.stationGrid?{stationGrid:sim.stationGrid}:{}),...(keep.headers?{headers:keep.headers}:{})}')
        rep('const match=fleetMatch(options,sim.demand,sim.measure,1950,sim.waterCap);','const match=sim.headers||sim.stationGrid?utilityMatch(sim,options):fleetMatch(options,sim.demand,sim.measure,1950,sim.waterCap);')
        rep('function workspaceCommand(k,v){',read('ui.js')+'\nfunction workspaceCommand(k,v){\n if(inSandbox()&&headerCommand(k,v))return true;')
        rep("if(k==='layerParent')return;", "if(k.startsWith('cw.')){headerField(k.slice(3),v);return}if(k==='layerParent')return;")
        rep("const marks=[],used=[];\n for(const r of unitEntries(model)){","if(S.cwPage&&model.headers)return utilityTrace();\n const marks=[],used=[];\n for(const r of unitEntries(model)){")
        rep('function campusPanel(){','function campusPanel(){\n if(S.cwPage)return headerPanel();')
        rep("return label('Station',rows.length", "return btn('cwPanel',model.headers?'Cooling · '+(stationForecast().network.ok?fmt(stationForecast().network.pump,2)+' MW':'Check circuit'):'Shared cooling','','sdFull sdAccent')+label('Station',rows.length")
        rep("function setPage(page,refresh=true){","function setPage(page,refresh=true){\n if(page!=='units')S.cwPage=false;")
        rep('Each unit has independent boilers, cooling and utilities.', 'The station forecast includes shared services.')
        rep('No shared cooling, fuel discounts or grid constraints are assumed.', "Station totals include shared cooling transfer power, capital and service when connected. Unit rows show local loads.")
        rep("const issue=!w.out&&w.load&&!w.on?w.point.issue:'';", "const issue=!w.out&&w.load&&!w.on?w.point.issue:sim.network?.error||(sim.network?'CW transfer · '+fmt(sim.network.pump,2)+' MW':'');")
        rep('function drawPlant(){',read('art.js')+'\nfunction drawPlant(){')
        rep('objects.clear();glints=[];', 'objects.clear();glints=[];if(!inspection&&!cutShell&&!avWork&&!studio.S.job&&model.headers)headerArt(rig,model);')
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#bay9 #sdPage .cwField{min-width:0;flex:1}#bay9 #sdPage .cwField label{display:flex;flex-direction:column;align-items:stretch;font-size:11px;white-space:nowrap}#bay9 #sdPage .cwField input{font:13px var(--sdMono);padding:6px 3px;min-width:0;width:100%}
.cwLayout{background:#0b1d28;border:1px solid #254653;border-radius:7px;margin:7px 0;max-height:222px;overflow:auto}
.cwLayout svg{display:block;width:100%}.cwLayout [data-sd]{cursor:pointer}.cwLayout [data-sd]:hover{filter:brightness(1.5)}
/* Assembly studio.''')
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){",read('grid_ui.js')+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&acCommand(k,v))return true;")
        rep("if(k.startsWith('cw.'))", "if(k.startsWith('ac.')){acField(k.slice(3),v);return}if(k.startsWith('cw.'))")
        rep("if(S.cwPage&&model.headers)return utilityTrace();","if(S.acPage&&model.stationGrid)return acTrace();\n if(S.cwPage&&model.headers)return utilityTrace();")
        rep("if(S.cwPage)return headerPanel();","if(S.acPage)return acPanel();\n if(S.cwPage)return headerPanel();")
        rep("return btn('cwPanel',model.headers?", "return btn('acPanel',model.stationGrid?'Electrical · '+(stationForecast().ac.ok?fmt(stationForecast().ac.loss,3)+' MW loss':'Check buses'):'Station electrical','','sdFull')+btn('cwPanel',model.headers?")
        rep("if(page!=='units')S.cwPage=false;", "if(page!=='units'){S.cwPage=false;S.acPage=false}")
        rep("case 'stationMatch':searchStation();return true;", """case 'stationBreaker':{
   const feeder=sim.stationGrid?.edges.find(e=>e.id===+v);
   if(!feeder)return true;
   feeder.closed=!feeder.closed;break
  }
  case 'stationMatch':searchStation();return true;""")
        rep("sim.weather=-1;sim.waterCap=null;sim.measure='cost';", "sim.stationGrid=sim.design.stationGrid?clone(sim.design.stationGrid):undefined;\n  sim.weather=-1;sim.waterCap=null;sim.measure='cost';")
        rep("controls+table+notes+result+footer","controls+table+acDispatch(sim)+notes+result+footer")
        rep("No shared hydraulics, startup delay, ramp limits or storage dispatch.", "Linked services and feeder losses reduce export. No startup delay, ramp limits or storage dispatch.")
        rep("w.point.issue:sim.network?.error||", "w.point.issue:sim.ac?.error||sim.network?.error||(sim.ac?'Switchyard · '+fmt(sim.ac.loss,3)+' MW loss':'')||")
        rep("Station totals include shared cooling transfer power, capital and service when connected.", "Station totals include connected cooling, electrical losses, auxiliary loads, capital and service.")
        rep("function drawPlant(){",read('grid_art.js')+'\nfunction drawPlant(){')
        rep("objects.clear();glints=[];", "objects.clear();glints=[];if(!inspection&&!cutShell&&!avWork&&!studio.S.job&&model.stationGrid)acYardArt(rig,model);")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''.acBreakers{display:grid;gap:6px;border:1px solid #355263;background:#122531;padding:9px;border-radius:6px}
.acBreakers>div{display:flex;flex-wrap:wrap;gap:6px}.acBreakers>div:last-child{max-height:85px;overflow:auto}
#bay9 .acBreakers button.sdDanger{color:#ffb999;border-color:#a4553c}.acDiagram{max-height:242px}
/* Assembly studio.''')
    if name=='assembly-model.js':
        rep('function validBay(b){',read('circuit.js')+'\n'+read('states.js')+'\n'+read('rates.js')+'\n'+read('service.js')+'\nfunction validBay(b){')
        rep("row.value=m; m.loop=loopPoint(solution);","row.value=m; m.loop=loopPoint(solution);if(b.processNet)m.basis=pxCapture(u,solution);")
        rep("if(!validAC(b.stationGrid)", "if(!pxValid(b.processNet)||!validAC(b.stationGrid)")
        rep("const {stationGrid,headers,district","const {processNet,stationGrid,headers,district")
        rep("stationAssembly(name,rows,id,serial,headers,stationGrid)", "stationAssembly(name,rows,id,serial,headers,stationGrid,processNet)")
        rep("return {...active.unit,...(stationGrid?", "return {...active.unit,...(processNet?{processNet}:{}),...(stationGrid?")
        rep("x.unit.stationGrid!==undefined||", "x.unit.processNet!==undefined||x.unit.stationGrid!==undefined||")
        rep("serial+1,current.headers,current.stationGrid)", "serial+1,current.headers,current.stationGrid,current.processNet)")
        rep("serial||2,b.headers,b.stationGrid)", "serial||2,b.headers,b.stationGrid,b.processNet)")
        rep("const trip=new Map(),alarms=new Set(),attempts=[];", "const trip=new Map(),alarms=new Set(),attempts=[],cycle=pxPrepare(design,rows,view);")
        rep("network=design.headers?headerReading", "pxTrips(cycle,view,hold);\n  network=design.headers?headerReading")
        rep("return {network,ac,trip,alarms:", "return {network,ac,trip,cycle,alarms:")
        rep("const {network,ac,trip}=servicesAtSite;", """const {network,ac,trip,cycle}=servicesAtSite;
  totals.heatSales=0;totals.heatMW=0;
  if(cycle){
   totals.capital+=cycle.cost/1e6;totals.cost+=cycle.cost*(annualRecovery+.015)/1e6;
   for(const r of rows)if(cycle.metrics.has(r.id))r.value=cycle.metrics.get(r.id)
  }""")
        rep('totals.cooling+=cooling;', 'totals.cooling+=cooling-(m.idleCooling||0);')
        rep("totals.ready++;totals.net+=m.net;", """totals.heatSales+=(m.heatSales||0)*hours/1e6;totals.heatMW+=m.heatMW||0;
   totals.ready++;totals.net+=m.net;""")
        rep("totals.eff=totals.heat>0?", "totals.sales+=totals.heatSales;totals.eff=totals.heat>0?")
        rep("return {rows,totals,conflicts,network,ac,servicesAtSite}", "return {rows,totals,conflicts,network,ac,cycle,servicesAtSite}")
        rep("return {rows,headers:design.headers,", "return {rows,processNet:design.processNet?clone(design.processNet):undefined,headers:design.headers,")
        rep("rows=unitEntries(design).map((r,slot)=>({...r,slot,", "rows=unitEntries(design).map((r,slot)=>({...r,processLinked:!!design.processNet,slot,")
        rep("const data={...m,loop:loopPoint(solution),fuel,", "const data={...m,basis:r.processLinked?pxCapture(r.unit,solution):null,loop:loopPoint(solution),fuel,")
        rep("const network=sim.network=result.network,ac=sim.ac=result.ac;", """const network=sim.network=result.network,ac=sim.ac=result.ac,cycle=sim.cycle=result.cycle;
  total.heatMW=0;total.heatSales=0;total.fixed+=(cycle?.cost||0)*.015/8760;
  for(const r of sim.rows)if(cycle?.metrics.has(r.id))r.point=cycle.metrics.get(r.id);""")
        rep("total.online++;for(const k of ['gross'", "total.heatMW+=point.heatMW||0;total.heatSales+=point.heatSales||0;total.online++;for(const k of ['gross'")
        rep("total.margin=total.net*sim.price-total.cost-total.fixed;", "total.margin=total.net*sim.price+total.heatSales-total.cost-total.fixed;")
        rep("if(sim.headers||sim.stationGrid)Object.assign", "if(sim.headers||sim.stationGrid||sim.processNet)Object.assign")
        rep("if(failed&&best&&!best.feasible)", "if(!sim.processNet&&failed&&best&&!best.feasible)")
    if name=='assembly.js':
        rep("keep.district.serial,keep.headers,sim.stationGrid):{...row.unit,", "keep.district.serial,keep.headers,sim.stationGrid,sim.processNet):{...row.unit,...(sim.processNet?{processNet:sim.processNet}:{}),")
        rep("const match=sim.headers||sim.stationGrid?", "const match=sim.headers||sim.stationGrid||sim.processNet?")
        rep("sim.stationGrid=sim.design.stationGrid?", "sim.processNet=sim.design.processNet?clone(sim.design.processNet):undefined;sim.stationGrid=sim.design.stationGrid?")
        rep("function openProcess(event=null){","function openProcess(event=null){\n if(studio.S.pxPage&&model.processNet&&!pdDialog.open&&studio.inSandbox()){studio.command('pxDrawing','');return}")
        rep("function workspaceCommand(k,v){",read('process_ui.js')+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&pxCommand(k,v))return true;")
        rep("if(k.startsWith('ac.'))", "if(k.startsWith('px.')){pxField(k.slice(3),v);return}if(k.startsWith('ac.'))")
        rep("if(S.acPage&&model.stationGrid)return acTrace();","if(S.pxPage&&model.processNet)return pxTrace();\n if(S.acPage&&model.stationGrid)return acTrace();")
        rep("if(S.acPage)return acPanel();","if(S.pxPage)return pxPanel();\n if(S.acPage)return acPanel();")
        rep("return btn('acPanel',model.stationGrid?", "return btn('pxEnter',model.processNet?'Process · '+(stationForecast().cycle.ok?fmt(t.heatMW,1)+' MWt':'Check lines'):'Steam and feedwater','','sdFull')+btn('acPanel',model.stationGrid?")
        rep("if(page!=='units'){S.cwPage=false;S.acPage=false}", "if(page!=='units'){S.cwPage=false;S.acPage=false;if(S.pxPage){S.pxPage=false;drawPlant()}}")
        rep("case 'stationBreaker':{", """case 'stationValve':{
   const e=sim.processNet?.edges.find(t=>t.id===+v);if(!e)return true;
   e.open=e.open?0:1;break
  }
  case 'stationBreaker':{""")
        rep("controls+table+acDispatch(sim)+notes", "controls+table+pxDispatch(sim)+acDispatch(sim)+notes")
        rep("w.point.issue:sim.ac?.error||", "w.point.issue:sim.cycle?.error||sim.ac?.error||(sim.cycle?'Heat sold · '+fmt(sim.total.heatMW,2)+' MWt':'')||")
        rep("function drawPlant(){",read('process_art.js')+'\nfunction drawPlant(){')
        rep("objects.clear();glints=[];", "objects.clear();glints=[];if(pxShown()&&model.processNet)pxArt(rig,model);")
        rep("if(studio.inspectionCAD.poses.size||studio.mutedLine(l)||", "if(pxHidden(model.processNet,model.district?.focus||1,l)||studio.inspectionCAD.poses.size||studio.mutedLine(l)||")
        rep("function peerMeshes(unit,op){", "function peerMeshes(unit,op,processNet,unitId){")
        rep("unit.links.forEach((l,i)=>{\n  const r=solution.paths?", "unit.links.forEach((l,i)=>{\n  if(pxHidden(processNet,unitId,l))return;\n  const r=solution.paths?")
        rep("const stamp=r=>{const a=signal(r);return a?[a.slot,a.on,a.load,sim.weather]:null};", "const stamp=r=>{const a=signal(r);return [a?[a.slot,a.on,a.load,sim.weather]:null,pxShown()?model.processNet:null]};")
        rep("batch:peerMeshes(model,op)", "batch:peerMeshes(model,op,current.processNet,r.id)")
        rep("const stamp=r=>{const a=signal(r);return [a?", "const stationNet=model.processNet;\n const stamp=r=>{const a=signal(r);return [a?")
        rep("pxShown()?model.processNet:null", "pxShown()?stationNet:null")
        rep("const k=n.k;\n const draw=(path,fill=", """const k=n.k;
 if(k==='steam'||k==='water')return '<rect x="-33" y="-11" width="66" height="22" rx="6" fill="#193146" stroke="'+(k==='steam'?'#ffc268':'#6eb5e2')+'" stroke-width="3"/><path d="M-20 11v9M0 11v9M20 11v9" stroke="#adc4cc" stroke-width="3"/>';
 if(k==='valve')return '<path d="M-26 -17L26 17V-17L-26 17Z M0 0V-24H14H-14" fill="#173849" stroke="#c8dfe7" stroke-width="3"/>';
 const draw=(path,fill=""")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''.pxEdit{display:grid;gap:7px}
#bay9 #sdPage .sdRow select[data-sdfield^="px."]{width:45%;flex:1;min-width:0}
/* Assembly studio.''')
    if name=='assembly-world.js':
        rep("function cycleStreams(external=null){", read('process_fx.js')+"\nfunction cycleStreams(external=null,processUnit=null){")
        rep("const {section,links,trains}=cycleLedger(),packet=[];", """const sim=studio.S.stationLive,uid=processUnit??sim?.watch;
 const {section,links,trains}=pxStreamLedger(sim,uid,cycleLedger()),packet=[];""")
        rep("for(const group of external||pipes.children){", "pxStationStreams(sim,uid,add);\n  for(const group of external||pipes.children){")
    if name=='assembly.js':
        rep("sweeps,cycleStreams(groups)", "sweeps,cycleStreams(groups,unitId)")
        rep("const stationNet=model.processNet;", """const stationNet=model.processNet;
 const serviceChanges=sim&&(sim.processNet||sim.headers)?[sim.watch,sim.rows.map(r=>[r.id,r.load,r.on,r.out]),sim.weather,sim.headers]:null;""")
        rep("pxShown()?stationNet:null", "pxShown()?stationNet:null,serviceChanges")
        rep("host.innerHTML='<div class=\"sxLiveStrip\">'+", """const cut=inspection&&w.on&&sim.cycle?.nodes.find(n=>n.unit===w.id&&n.part===inspection.id);
 const instrument=cut&&!cut.issue&&!cut.parked?'<p class="pxInstrument">'+fmt(cut.flow,2)+' kg/s · '+fmt(cut.output.p,3)+' bar · '+fmt(cut.output.t,1)+' °C'+(cut.shaft?' · '+fmt(cut.shaft,2)+' MW shaft':'')+'</p>':'';
 host.innerHTML='<div class="sxLiveStrip">'+""")
        rep("(issue?'<p>'+txt(issue)+'</p>':'')+", "instrument+(issue?'<p>'+txt(issue)+'</p>':'')+")
