"""Outdoor sandbox feature bindings. Called after the first Studio pass."""
def install_sandbox(name,rep,splice,asset,css):
    def scripts(*names):
        return '\n'.join(asset(n+'.js') for n in names)
    if name=='hall.html':
        rep('<nav id="sdTabs"','<nav id="sxMode" hidden aria-label="Yard workspace"></nav><nav id="sdTabs"')
    if name=='assembly-model.js':
        rep('function validBay(b){',scripts('blueprints','units','corridor')+'\nfunction validBay(b){')
    if name=='assembly.js':
        rep('function command(k,v){',scripts('workspace','library','stamp','campus')+'\nfunction command(k,v){')
        rep('if(tourAction(k,v))return;', 'if(tourAction(k,v)||workspaceCommand(k,v))return;')
        rep('function syncRibbon(){','function syncRibbon(){\n modeRibbon();')
        rep("el.innerHTML=(S.page==='layout'?layoutPage():","el.innerHTML=(S.page==='plans'?blueprintPanel():S.page==='units'?campusPanel():S.page==='layout'?layoutPage():")
        rep("el.scrollTop=y\n }","el.scrollTop=y;stampReadout()\n }")
        rep("let pick=section('Arrange',selection)", """let pick=section('Arrange',selection+(n&&inSandbox()?btn('planSave','Save blueprint','','sdFull')+help('Ctrl + C copies the selection. Ctrl + V starts placement.'):''))""")
        rep("if(k.startsWith('year.'))","if(k.startsWith('stamp.')){stampChange(k.slice(6),v);return}\n if(k.startsWith('year.'))")
        rep("layoutAction('submitXYZ',e.target.dataset.coordinate)","S.stamp?stampButtons('stampMove'):layoutAction('submitXYZ',e.target.dataset.coordinate)")
        rep("if(k==='escape'&&cancelGesture())","if(workspaceKey(e,k,comb)){stop();return}\n if(k==='escape'&&cancelGesture())")
        rep("if(S.tool==='civil'){startBrush(e);return}","if(S.stamp){e.stopPropagation();e.preventDefault();stampHover(e);placePlan();return}\n if(S.tool==='civil'){startBrush(e);return}")
        rep("if(S.tool==='civil'){S.cursor=siteCursor(e);","if(S.stamp){stampHover(e);return}\n  if(S.tool==='civil'){S.cursor=siteCursor(e);")
        rep("const wire=mode==='pipe'?wireLayer():null;", "if(S.stamp?.quick){stampReadoutOverlay();return}\n const wire=mode==='pipe'?wireLayer():null;")
        rep("root.addEventListener('pointerdown',onDown,true);","root.addEventListener('pointerdown',workspaceStart,true);\n root.addEventListener('pointerdown',onDown,true);")
        rep("return {S,runCinema,", "return {S,stopStamp,shelf,shelfReady,runCinema,")
        rep("function resetPick(){endInspection();","function resetPick(){studio.stopStamp();endInspection();")
        rep("const radius=Math.hypot(cam.position.x,cam.position.z);","const radius=Math.hypot(Math.max(0,estate.west-cam.position.x,cam.position.x-estate.east),Math.max(0,estate.north-cam.position.z,cam.position.z-estate.south));")
        rep("Math.max(0,radius-450)*.16+Math.max(0,radius-920)*.54","Math.max(0,radius-100)*.18+Math.max(0,radius-480)*.42")
    if name=='hall.css' and css:
        rep('/* Assembly studio.',asset('workspace.css')+'\n/* Assembly studio.')

    if name=='bridge.js':
        rep('  startDrag(nodes){',asset('station_bridge.js')+'\n  startDrag(nodes){')
    if name=='assembly-world.js':
        rep('function groundWorks(){\n const deck=hall.userData.courtyard;','function groundWorks(peer=null){\n const deck=peer||hall.userData.courtyard;')
        rep('if(hall.userData.yardKey===cache)return;', 'if(!peer){if(hall.userData.yardKey===cache)return;')
        rep('hall.userData.serial=(hall.userData.serial||0)+1;','hall.userData.serial=(hall.userData.serial||0)+1;}')
    if name=='assembly-model.js':
        rep('if(!validPipework(b)||','if(!validStation(b)||!validPipework(b)||')
    if name=='assembly.js':
        rep('function shoreWorks(p){', 'function shoreWorks(p,owner=rig){')
        rep('const group=new T.Group();rig.add(group);\n const b=', 'const group=new T.Group();owner.add(group);\n const b=')
        rep('function drawPlant(){',asset('campus_draw.js')+'\nfunction drawPlant(){renderStation();')
        rep("if(model.parts.some(q=>hit(q,p))", "if(model.district?.others.some(r=>r.unit.parts.some(q=>hit(q,p)))||model.parts.some(q=>hit(q,p))")
        rep("if(o.repeat&&!o.unit&&!o.pair){","if(o.unit){setPage('units');frame();return}\n if(o.repeat&&!o.unit&&!o.pair&&model.parts.length+o.plan.parts.length<=yardLimit){")


        rep("root.addEventListener('pointerdown',workspaceStart,true);","root.addEventListener('click',mapTap,true);\n root.addEventListener('pointerdown',workspaceStart,true);")
        rep("$('sdOverlay').innerHTML=svg;", "$('sdOverlay').innerHTML=svg+campusOverlay();")
        rep("$('title9').textContent=model.name;", "$('title9').textContent=model.district?model.district.focus+' · '+model.district.label:model.name;")
        rep('function syncUI(){','function syncUI(){\n if(!inSandbox()&&(S.page==="units"||S.page==="plans")){stopStamp();S.page="parts"}')


    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('routing_bench.js')+'\nfunction workspaceCommand(k,v){')
        rep("if(!inSandbox())return false;\n if(S.stamp){","if(!inSandbox())return false;\n if(benchButtons(k,v))return true;\n if(S.stamp){")
        rep("if(S.stamp){\n  if(e.repeat", "if(S.bench)return benchKey(e,k,comb);\n if(S.stamp){\n  if(e.repeat")
        rep("if(k.startsWith('stamp.'))","if(k.startsWith('bench.')){benchChange(k.slice(6),v);return}\n if(k.startsWith('stamp.'))")
        rep("if(S.stamp){e.stopPropagation();e.preventDefault();stampHover(e);", "if(S.bench?.kind==='sketch'){e.stopPropagation();e.preventDefault();sketchClick(e);return}\n if(S.stamp){e.stopPropagation();e.preventDefault();stampHover(e);")
        rep("if(S.stamp){stampHover(e);return}", "if(S.bench?.kind==='sketch'){sketchHover(e);return}\n  if(S.stamp){stampHover(e);return}")
        rep('if(S.stamp?.quick){stampReadoutOverlay();return}', 'if(S.bench){benchOverlay(S.bench);return}\n if(S.stamp?.quick){stampReadoutOverlay();return}')
        rep("if(S.stamp&&!e.target.closest(", "if(S.bench&&!e.target.closest('#sdPage,#sxMode,#sdPalette,[data-sd]')&&e.target!==surface){endBench();syncUI()}\n if(S.stamp&&!e.target.closest(")
        rep('return {S,stopStamp,shelf,','return {S,endBench,stopStamp,shelf,')
        rep('studio.stopStamp();endInspection();','studio.stopStamp();studio.endBench();endInspection();')
        rep('function pipesPage(){','function pipesPage(){\n if(S.bench)return benchPanel();')
        rep("return label('Lines',String(model.links.filter", "return (inSandbox()?btn('benchBatch','Route a set…','','sdFull sdAccent'):'')+label('Lines',String(model.links.filter")
        rep("if(!run.hood)shape+=btn('routeStudy'", "if(inSandbox()&&!run.hood)shape+=row(btn('benchSketch','Draw path'),btn('benchTrace','Find path'));\n  if(!run.hood)shape+=btn('routeStudy'")
        rep("if(studio.handleEdit(k))return;", "if(studio.S.bench){studio.endBench();studio.syncUI()}if(studio.S.stamp){studio.stopStamp();studio.syncUI()}if(studio.handleEdit(k))return;")


    if name=='assembly-model.js':
        rep('title=p=>card(p.k)+', 'title=p=>(p.alias||card(p.k))+')
        rep('function validBay(b){', """function validPartTag(s){
 return typeof s==='string'&&s.length<=24&&!!s.trim()&&/^[a-zA-Z0-9_ .-]+$/.test(s)
}
function validBay(b){""")
        rep("if(!validShell(p))return false;", "if(p.alias!==undefined&&!validPartTag(p.alias)||p.fixed!==undefined&&typeof p.fixed!=='boolean')return false;\n  if(!validShell(p))return false;")
    if name=='assembly-world.js':
        rep('const visible=(!inspection||inspection.id===tower.id)', 'const visible=objects.has(tower.id)&&(!inspection||inspection.id===tower.id)')
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('inventory.js')+'\nfunction workspaceCommand(k,v){')
        rep("const symbols={","const symbols={lock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3',unlock:'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0 M12 14v3',")
        rep("['plans','units'].includes(S.page)","['plans','units','tree'].includes(S.page)")
        rep("['units','Units']","['units','Units'],['tree','Index']")
        rep("S.page==='plans'?blueprintPanel():", "S.page==='tree'?inventoryPanel():S.page==='plans'?blueprintPanel():")
        rep("return campusCommand(k,v)","return treeCommands(k,v)||campusCommand(k,v)")
        rep('if(!comb||mode!==\'move\')return false;',"""if(k==='h'&&!comb&&mode==='move'&&(e.shiftKey||S.ids.length))return treeCommands(e.shiftKey?'treeShow':'treeHideSet','');
 if(k==='u'&&!comb&&mode==='move'){setPage('tree');return true}
 if(!comb||mode!=='move')return false;""")
        rep("if(k.startsWith('bench.'))","if(k==='tree.scope'){viewport.scope=v;syncUI();return}\n if(k.startsWith('bench.'))")
        rep('function mounted(){','function mounted(){inventoryMount();')
        rep('innerHTML=svg+campusOverlay();','innerHTML=svg+campusOverlay()+treeOverlay();')
        rep("(multi?'<strong>'+S.ids.length+", "(masksActive()?btn('treeShow','Show all','','sxClear','Restore hidden equipment and lines'):'')+(multi?'<strong>'+S.ids.length+")
        rep("return {S,endBench,", "return {S,masked,mutedLine,beforeDraw,leaveMasks,lockedDelta,viewport,endBench,")
        rep('const peers=!inspection&&!cutShell&&!avWork&&!operator&&', 'const peers=!inspection&&!cutShell&&!avWork&&!operator&&!studio.viewport.local&&')
        rep("renderStation();beginAssemblyPass();","studio.beforeDraw();renderStation();beginAssemblyPass();")
        rep("if((inspection&&inspection.id!==p.id)","if(studio.masked(p)||(inspection&&inspection.id!==p.id)")
        rep('if(inspection||cutShell&&[find(l[0])','if(studio.mutedLine(l)||inspection||cutShell&&[find(l[0])')
        rep('if(station.k==="river")shoreWorks(station);','if(station.k==="river"&&!studio.masked(station))shoreWorks(station);')
        rep("function startCarry(p,insertion=-1){endInspection();", "function startCarry(p,insertion=-1){if(p.fixed&&find(p.id)&&!avWork&&!studio.S.job){notice('Position locked · unlock in Index');return}endInspection();")
        rep("fn();pruneLayout(model);if(!validBay(model))", """const actual=model;
  fn();pruneLayout(model);
  const locked=actual===model&&studio.lockedDelta(prev,model);
  if(locked){model=prev;drawPlant();display(title(locked)+' locked · unlock in Index',true);return}
  if(!validBay(model))""")
        rep('const next=changeLayout(probe,ids,xf,duplicate);',"if(!duplicate&&inSandbox()&&selected().some(o=>o.fixed)){inform('Unlock the selection in Index before moving.','warn');return false}\n const next=changeLayout(probe,ids,xf,duplicate);")
        rep("function replace(b){", "function replace(b){studio.leaveMasks();")
        rep("if(!from.length)return;\n  resetPick();to.push(clone(model));", "if(!from.length)return;\n  studio.leaveMasks();resetPick();to.push(clone(model));")


        rep('function workspaceCommand(k,v){',asset('grow.js')+'\nfunction workspaceCommand(k,v){')
        rep("case 'planPaste':beginStamp", "case 'growMachine':growMachine();return true;\n case 'planPaste':beginStamp")
        rep("cap('Compatible · '+choices.length)+","growPanel()+cap('Compatible · '+choices.length)+")
        rep("function arm(k){\n  resetPick();display();const p=make(k,0,0,model.next);","function arm(k){resetPick();display();startCarry(freshMachine(k))}\n function freshMachine(k){const p=make(k,0,0,model.next);")
        rep("  startCarry(p)\n }","  return p\n }")


    if name=='assembly-model.js':
        rep('function validBay(b){',asset('fixture.js')+'\nfunction validBay(b){')
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('datum.js')+'\nfunction workspaceCommand(k,v){')
        rep('if(benchButtons(k,v))return true;','if(datumButtons(k,v)||benchButtons(k,v))return true;')
        rep('if(S.bench)return benchKey(e,k,comb);',"""if(S.datum){
  if(k==='enter')datumButtons('datumApply');
  if(k==='escape')datumCancel();
  if(k==='f')datumButtons('datumFocus');
  if(k==='r'&&!S.datum.train)datumButtons('datumTurn',1);
  return true
 }
 if(S.bench)return benchKey(e,k,comb);""")
        rep("if(k.startsWith('bench.'))","if(k.startsWith('datum.')){datumChange(k.slice(6),v);return}\n if(k.startsWith('bench.'))")
        rep("S.stamp?stampButtons('stampMove'):layoutAction","S.datum?datumButtons('datumShift'):S.stamp?stampButtons('stampMove'):layoutAction")
        rep("if(S.bench?.kind==='sketch'){e.stopPropagation();", "if(S.datum){e.stopPropagation();e.preventDefault();datumSample(e);return}\n if(S.bench?.kind==='sketch'){e.stopPropagation();")
        rep("if(S.bench){benchOverlay(S.bench);return}", "if(S.datum){datumOverlay();return}\n if(S.bench){benchOverlay(S.bench);return}")
        rep("if(S.bench&&!e.target.closest(", "if(S.datum&&!e.target.closest('#sdPage,#sxMode,#sdPalette,[data-sd]')&&e.target!==surface){datumEnd();syncUI()}\n if(S.bench&&!e.target.closest(")
        rep("return {S,masked,", "return {S,datumEnd,masked,")
        rep('studio.endBench();endInspection();','studio.endBench();studio.datumEnd();endInspection();')
        rep("function layoutPage(){", "function layoutPage(){\n if(S.datum)return datumPanel();")
        rep("(n&&inSandbox()?btn('planSave','Save blueprint'", """(n&&inSandbox()?row(btn('datum','Align points','','','',n===model.parts.length),btn('shaftLayout','Fit shaft','','','',!model.links.some(l=>isShaft(l)&&(l[0]===p.id||l[2]===p.id))))+btn('planSave','Save blueprint'""")
        rep("function act(k){if(studio.S.bench)", "function act(k){if(studio.S.datum){studio.datumEnd();studio.syncUI()}if(studio.S.bench)")
        rep("case 'frameClass':{", "case 'frameClass':{if(inSandbox()&&selected().some(o=>o.fixed)){inform('Unlock the selection in Index before resizing.','warn');break}")


    if name=='assembly-model.js':
        rep("title=p=>(p.alias||card(p.k))+", "title=p=>(p.alias||supplyLabel(p))+")
        rep("const envelope={fire:",asset('supply.js')+"\nconst envelope={fire:")
        rep("function dims(p){","function dims(p){\n if(p.k==='atom'&&p.variant)return reactorModels[p.variant].envelope;")
        rep("if(v.service==='steam'){t.y={fire:38,gas:23,atom:22,geo:8}[p.k]", "if(v.service==='steam'){t.y={fire:38,gas:23,atom:p.k==='atom'?reactorModels[p.variant||0].port:22,geo:8}[p.k]")
        rep("if(p.alias!==undefined&&!validPartTag(p.alias)", "if(!validSupply(p)||p.alias!==undefined&&!validPartTag(p.alias)")
        rep("normal={atom:5.6,fire:2", "normal={atom:src==='atom'?plantSupply().bore:5.6,fire:2")
        rep("design={fire:148,atom:1470", "design={fire:148,atom:src==='atom'?plantSupply().flow:1470")
        rep("atom:[57.6,273]", "atom:src==='atom'?[plantSupply().bar,plantSupply().temp]:[57.6,273]")
        rep("src==='atom'||src==='geo'?ts:", "(src==='atom'&&plantSupply().id!=='agr')||src==='geo'?ts:")
        rep("const hxDesignDuty=()=>({fire:275,gas:315,geo:190,atom:2300})", "const hxDesignDuty=()=>({fire:275,gas:315,geo:190,atom:plantSupply().sink})")
        rep('cool.k==="river"?shorePath(cool).total:0);if(dispatchHeat', 'cool.k==="river"?shorePath(cool).total:0,sourcePart.variant||0);if(dispatchHeat')


    if name=='assembly-model.js':
        rep('function lakeshore(){',asset('reactor_plans.js')+'\nfunction lakeshore(){')


    if name=='assembly.js':
        rep("function workspaceCommand(k,v){", asset('supply_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep("return treeCommands(k,v)||campusCommand(k,v)","return supplyButtons(k,v)||treeCommands(k,v)||campusCommand(k,v)")
        rep("if(k==='tree.scope')","if(k==='reactor.choice'){setReactor(main(),+v);return}\n if(k==='tree.scope')")
        rep("function rxStudy(examples=false){",asset('section_ui.js')+'\nfunction rxStudy(examples=false){')
        rep("return {S,datumEnd,", "return {S,inSandbox,supplyInspector,supplyFooter,frameReactor,datumEnd,")
        rep("function arm(k){",asset('rack.js')+"\n function arm(k){")
        rep("$('catalog9').innerHTML=groups.map", "if(studio.inSandbox()){$('catalog9').innerHTML=sandboxRack(q,groups);return}\n  $('catalog9').innerHTML=groups.map")
        rep("el.dataset.part===carry?.k","el.dataset.part===(carry?.variant?'rx'+carry.variant:carry?.k)")
        rep("startCarry(freshMachine(k))","startCarry(preparePart(k))")
        rep("const p=freshMachine(k);\n  if(canFrame(p)&&ref?.frameSize)", "const p=preparePart(k);\n  if(canFrame(p)&&ref?.frameSize)")
        rep("if(p.k==='atom')body+=cap('American PWR')+pair('Concrete drum','44.8 m across')+pair('Crown','51.2 m across')+'<p>Illinois-inspired exterior. The footprint includes attached service bays. Dimensions are approximate.</p>';","if(p.k==='atom')body+=studio.supplyInspector(p);")
        rep("if(p.k==='wet')body+=choice('Tower form'", "if(p.k==='atom')body+=studio.supplyFooter(p);\n   if(p.k==='wet')body+=choice('Tower form'")
        rep("else if(['source','group'].includes(k))p.k=(k==='source'?sources:turbines)[n];","else if(['source','group'].includes(k)){p.k=(k==='source'?sources:turbines)[n];if(k==='source')delete p.variant}")
        rep("const defaults=[demo,lakeshore,canyon,summit,twin9,cascades];","const defaults=[demo,lakeshore,canyon,summit,twin9,cascades,estuary,willow,northChannel,highMoor];")
        rep("return label('Plans',shelf.plans.length+' saved')+","return btn('rxLibrary','Nuclear stations  ↗','','sdFull')+label('Plans',shelf.plans.length+' saved')+")
        rep("if(k==='send'&&solution.solved){","""if(k==='send'&&solution.solved){
   if(model.parts.some(p=>p.variant)){
    dialog9('Outdoor design','<p>The standard site tiles use the original PWR steam table. This reactor is available in Outdoor Works. Use Save as to retain its hardware and steam conditions.</p><button id="rxSave" class="mint9">Save as</button>');
    $('rxSave').onclick=()=>projects(true);return
   }""")
        rep("dialog9('Copy to site',(", """dialog9('Copy to site',(model.district?'<p>Only the active generating unit will transfer. All other units and the yard remain in Outdoor Works.</p>':'')+(""")
        rep("name:names[k]||card(k),ports,issues", "name:p.alias||(p.variant?reactorFor(p).tag+' steam':names[k]||card(k)),ports,issues")
        rep("add('Main steam',s(4),'kg/s')", """add('Main steam',s(4),'kg/s');
    if(k==='atom'){data.push(['Supply',reactorFor(p).name],['Steam path',reactorFor(p).main]);add('Input heat',s(57),'MWt');add('Steam heat',s(58),'MWt')}""")
        rep("return {name:model.name,qty:model.cfg.qty,nodes,edges,solved,live", "return {name:model.district?model.district.label:model.name,qty:model.cfg.qty,nodes,edges,solved,live")
        rep("if(p.k==='open'&&!inspection.section)frameEquipment(p);", "if(p.k==='open'&&!inspection.section)frameEquipment(p);if(p.k==='atom')studio.frameReactor(p,!!inspection.section);")
    if name=='icons.js':
        rep("for(const k of Object.keys(types)){\n  const item=module9(make(k,0,0,1)),faces=", "for(const k of rackItems()){\n  const item=module9(rackPart(k)),faces=")

    if name=='assembly-world.js':
        rep('const [id,sides,points]=machineSections[name],g=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),sides);','const [id,sides,points,sweep=1]=machineSections[name],g=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),sides,sweep===1?0:Math.PI*(1-sweep),2*Math.PI*sweep);')


        rep('function prairieStation(p,g){',scripts('architecture','reactor_halls')+'\nfunction prairieStation(p,g){')
        rep('prairieStation(p,group);','if(p.variant)fissionHall(p,group);else prairieStation(p,group);')


        rep('if(p.variant)fissionHall(p,group);', 'if(inspection?.section&&inspection.id===p.id)reactorInterior(p,group);else if(p.variant)fissionHall(p,group);')
        rep('function prairieStation(p,g){',asset('reactor_sections.js').replace('// ACCESS STEEL',asset('plant_access.js'))+'\nfunction prairieStation(p,g){')
        rep("function waterSectionLabel(p){", "function waterSectionLabel(p){\n if(p.k==='atom'&&!avWork&&!operator&&!studio.S.job)return 'building section';")
        rep(" // Trace the visible blade annulus.", """ if(p.k==='atom'){
  for(const q of machine.userData.reactorFlows||[]){
   const mass=q.branch===undefined?s(4)*q.share:s(4)*bm8(q.branch,4,0,0);
   trace(q.code,q.dia,mass,q.path,q.style)
  }
  return packet
 }
 // Trace the visible blade annulus.""")
    if name=='assembly.js':
        rep("case 'rxLibrary':reactorStudyPanel();", "case 'rxPoint':reactorSpot(+v);return true;\n case 'rxNames':if(inspection){inspection.unmarked=!inspection.unmarked;display('',true);markLayer()}return true;\n case 'rxLibrary':reactorStudyPanel();")
        rep("if(no)return;\n if(S.datum)", "if(reactorAnnotations())return;\n if(no)return;\n if(S.datum)")
    if name=='assembly-model.js':
        rep(" const machines=powerGroups(fail);",""" if(sourcePart?.variant){
  const d=reactorFor(sourcePart);
  for(const p of parts.filter(p=>p.k==='rh'&&p.hot>d.rh)){
   fail(title(p)+' requests '+p.hot+' °C. '+d.tag+' reheat limit is '+d.rh+' °C.',p);
  }
 }
 const machines=powerGroups(fail);""")


    if name=='assembly-model.js':
        rep("const sources=['fire'", """Object.assign(types,{gsu:['Step-up bank',18,20,11,'Electrical'],bay:['Grid bay',26,28,17,'Electrical'],bess:['Storage',40,24,5,'Electrical']});
const sources=['fire'""")
        rep("const envelope={fire:","const envelope={gsu:[18,20,11],bay:[26,28,17],bess:[40,24,5],fire:")
        rep("function validBay(b){", asset("power_model.js")+"\nfunction validBay(b){")
        rep("if(!validSupply(p)||","if(!validElectrical(p)||!validSupply(p)||")
        rep("function sockets(p,q,dry){","function sockets(p,q,dry){\n if(electricalItem(p))return [];")
        rep("for(const p of parts)if(p.k!=='gen'&&![sourcePart,", "for(const p of parts)if(!electricalItem(p)&&p.k!=='gen'&&![sourcePart,")
        rep("for(const [head,body] of warnings6())fail(", "applyElectrical(result,fail);\n for(const [head,body] of warnings6())fail(")
        rep("source.links=source.links.filter(l=>chosen.has(l[0])&&chosen.has(l[2]));","source.links=source.links.filter(l=>chosen.has(l[0])&&chosen.has(l[2]));\n copyTies(source,new Map([...chosen].map(id=>[id,id])));")
        rep("b.parts.push(...o.parts.map(p=>({...p,id:remap.get(p.id)})));","copyTies(o,remap);b.parts.push(...o.parts.map(p=>({...p,id:remap.get(p.id)})));")
        rep("links.forEach(([a,ak,c,ck],i)=>{","if(duplicate)copyTies({parts:b.parts.slice(-result.length)},remap);\n links.forEach(([a,ak,c,ck],i)=>{")


        rep('function dims(p){','function dims(p){\n if(electricalItem(p))return gridSize(p);')
    if name=='assembly-world.js':
        rep("function module9(p){",asset('power_art.js')+'\nfunction module9(p){')
        rep("if(isWaterEquipment(p)||turbines.includes(k)||k==='gen'||k==='cond')plantEquipment(p,group);", "if(electricalItem(p))yardPowerEquipment(p,group);\n else if(isWaterEquipment(p)||turbines.includes(k)||k==='gen'||k==='cond')plantEquipment(p,group);")
        rep("const rated=p.k==='dry'?63:76;", """if(p.k==='gsu'){
   const e=powerSpec(p);
   const stages=solution.grid?.devices.get(p.id)?.stages||0;
   for(let i=0;i<e.count;i++)for(let j=0;j<2;j++)push(p.id,i*2+j,i<e.count-e.off&&j<stages?57:0,2.1,3.7,57)
  }
  const rated=p.k==='dry'?63:76;""")
    if name=='assembly.js':
        rep("const keys=Object.keys(types).filter(k=>types[k][4]===title", "const keys=Object.keys(types).filter(k=>!gridKinds.includes(k)&&types[k][4]===title")
        rep("const familyLabels={heat:", "const familyLabels={power:'Electrical',heat:")
        rep("const familyOf=p=>sources.includes(p.k)?", "const familyOf=p=>electricalItem(p)?'power':sources.includes(p.k)?")
        rep("return projection.bake(group)", "powerLines(group,model.parts);return projection.bake(group)")
        rep("gpu.shadowMap.needsUpdate=true;dirty=true", "if(!inspection&&!cutShell)powerLines(rig,model.parts,p=>!studio.masked(p));\n  gpu.shadowMap.needsUpdate=true;dirty=true")
        rep("const p=freshMachine(k),source=", "const p=freshMachine(k);if(electricalItem(p))return setElectricalDefaults(p,model);const source=")


        rep('function workspaceCommand(k,v){',asset('power_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep('return supplyButtons(k,v)||','return powerCommand(k,v)||supplyButtons(k,v)||')
        rep("if(k==='reactor.choice')","if(k.startsWith('grid.')){powerChange(k.slice(5),v);return}\n if(k==='reactor.choice')")
        rep("return {S,inSandbox,", "return {S,powerSide,inSandbox,")
        rep("if(p.k==='atom')body+=studio.supplyFooter(p);","body+=studio.powerSide(p);\n   if(p.k==='atom')body+=studio.supplyFooter(p);")
        rep("innerHTML=svg+campusOverlay()+treeOverlay();","innerHTML=svg+campusOverlay()+treeOverlay()+gridOverlay();")
        rep("return btn('rxLibrary','Nuclear stations  ↗'", "return btn('oneLine','Electrical one-line ↗','','sdFull')+btn('rxLibrary','Nuclear stations  ↗'")
        rep("twin9,cascades,estuary,willow,northChannel,highMoor];","twin9,cascades,estuary,willow,northChannel,highMoor,intertie,doubleNetwork];")
        rep("const block=rows.length||green?cap(title)+'<div class=\"cards9\">'+rows.map(k=>tile(k,card(k))).join('')+green+'</div>':'';", """const block=rows.length||green?(title==='Electrical'?'<div class="sxNuclearHead">'+cap(title)+'<button data-sd="oneLine">One-line ↗</button></div>':cap(title))+'<div class="cards9">'+rows.map(k=>tile(k,card(k))).join('')+green+'</div>':'';""")
        rep("const codes={fire:'B',atom:", "const codes={gsu:'TX',bess:'ES',bay:'BUS',fire:'B',atom:")
        rep("if(k==='gen')add('Rating',p.rating,'MW',0);", """if(k==='gen')add('Rating',p.rating,'MW',0);
  if(electricalItem(p)){
   const e=powerSpec(p),m=solution.grid?.devices.get(p.id);
   if(k==='gsu'){add('Rating',e.mva*e.count,'MVA',0);if(m)add('Loss',m.loss*1000,'kW',1,'PI')}
   if(k==='bay'){add('Class',busKV[e.voltage],'kV');if(m)add('Export',m.mw,'MW',1,'PI')}
   if(k==='bess'){add('Capacity',e.mw*e.hours,'MWh',0);add('Inverter',e.mw,'MW',0)}
   data.push(['Connections','Electrical one-line'])
  }""")
        rep("if(S.job&&k==='send'){", "if(k==='send'&&inSandbox()&&model.parts.some(electricalItem)){inform('The one-line and storage use Outdoor Works. Save as keeps your complete design.');return true}\n if(S.job&&k==='send'){")
        rep("if(all){viewport.term='';","if(all){S.powerMarks=false;viewport.term='';")
        rep("root.dataset.rack=S.page;", """root.dataset.rack=S.page;
 if(inSandbox()&&(model.parts.some(electricalItem)||S.powerMarks)){
  st.innerHTML+=btn('oneLine','One-line','','','Electrical network')+(S.powerMarks?btn('showCurrent','Hide wires','','sdOn'):'')
 }""")


    if name=='bridge.js':
        rep(" function emit(rows,obj,mat){"," let invalidGeometry=0;\n function emit(rows,obj,mat){")
        rep("  mat.decompose(pos,quat,scale);", """  mat.decompose(pos,quat,scale);
  if(!Number.isFinite(pos.x+pos.y+pos.z+quat.x+quat.y+quat.z+quat.w+scale.x+scale.y+scale.z)){
   if(!invalidGeometry++)console.warn('Yard skipped degenerate render geometry',shape);
   return
  }
  if(Math.min(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z))<.00001)return;""")
        rep("return {render,ambience(level)", "return {render,badMeshes:()=>invalidGeometry,ambience(level)")
    if name=='assembly-model.js':
        rep("function validBay(b){",asset('storage_model.js')+"\nfunction validBay(b){")
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){", asset('storage_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep("case 'storageLab':storageStudy();", "case 'marketReset':case 'storageLab':storageStudy();")
        rep("if(k.startsWith('grid.'))", "if(k.startsWith('market.')){marketChange(k.slice(7),v);return}\n if(k.startsWith('grid.'))")


        rep("function processData(){",asset('power_pd.js')+'\nfunction processData(){')
        rep("return {name:model.district?model.district.label:model.name,qty:model.cfg.qty,nodes,", "addElectricalSymbols(nodes,edges);\n return {name:model.district?model.district.label:model.name,qty:model.cfg.qty,nodes,")
        rep("const pdServices={", "const pdServices={electric:['Electrical','#e5c5ff','AC'],")
        rep("if(k==='gen')return tube+ring", """if(k==='gsu')return tube+ring(-11,0,21,'none','#ebc1ff')+ring(11,0,21,'none','#ebc1ff');
 if(k==='bay')return draw('M-38 0H-14L10 -17 M12 0H31 M31 -30V30','none','#a9efdf',3)+ring(-14,0,4)+ring(12,0,4);
 if(k==='bess')return tube+draw('M-29 -19H29V19H-29Z','#332f4a','#e2bbff')+draw('M-18 -9V9 M-6 -9V9 M6 -9V9 M18 -9V9','none','#ebc1ff',4);
 if(k==='gen')return tube+ring""")
        rep("drain:6,air:7};","drain:6,air:7,electric:8};")
        rep("const groups=Object.keys(buckets);","if(edges.some(e=>e.service==='electric'))buckets.Electrical=['electric'];\n const groups=Object.keys(buckets);")
        rep("'Cooling','Shafts'][i]", "'Cooling','Shafts','Electrical'][i]")
        rep("dash=shaft?'10 5':e.implicit", "dash=e.service==='electric'?'7 4 1 4':shaft?'10 5':e.implicit")
        rep("act('line-'+item.edge);fitParts", """const edge=snap.edges[item.edge];
   if(edge?.service==='electric'){studio.S.powerMarks=true;choosePart(edge.source);fitParts([find(edge.source),find(edge.target)]);return}
   act('line-'+item.edge);fitParts""")
        rep("const key=JSON.stringify([model.name,model.cfg.qty,model.parts.map(p=>[p.k,p.id]),model.links]);","const key=JSON.stringify([model.name,model.cfg.qty,model.parts.map(p=>[p.k,p.id,p.variant,p.electrical?.to]),model.links]);")


    if name=='assembly-model.js':
        rep("function validBay(b){",asset('transmission.js')+"\nfunction validBay(b){")
        rep("if(!validElectrical(p)||","if(!validTransmission(p)||!validElectrical(p)||")
    if name=='assembly-world.js':
        rep('function yardPowerEquipment(p,g){',asset('span_art.js')+'\nfunction yardPowerEquipment(p,g){')

    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('span_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep("if(k.startsWith('market.'))","if(k.startsWith('span.')){spanChange(k.slice(5),v);return}\n if(k.startsWith('market.'))")
        rep("return powerCommand(k,v)||","return spanCommands(k,v)||powerCommand(k,v)||")
        rep("if(p.k==='bess'){\n  html+=input('mw'","if(p.k==='bay')html+=exportPanel(p,rec);\n if(p.k==='bess'){\n  html+=input('mw'")
    if name=='assembly-model.js':
        rep('const result=parts.map(p=>({...p,...xf(p)}));',"""const result=parts.map(p=>({...p,...xf(p)}));
 if(duplicate||parts.length===b.parts.length)for(const p of result)if(p.rightOfWay){
  p.rightOfWay=p.rightOfWay.map(([x,z])=>{const v=xf({x,y:0,z});return [v.x,v.z]});
  if(!validTransmission(p))return null
 }""")

    if name=='assembly.js':
        rep("const l=model.links[item.edge];if(!l)return;\n   const edge=snap.edges[item.edge];", "const edge=snap.edges[item.edge];")
        rep("act('line-'+item.edge);fitParts","const l=model.links[item.edge];if(!l)return;\n   act('line-'+item.edge);fitParts")

    if name=='assembly-model.js':
        rep("const sources=['fire'", """types.mirror=['Heliostats',231,231,15,'Heat supply'];
const sources=['fire'""")
        rep('function validBay(b){',asset('field_model.js')+'\nfunction validBay(b){')
        rep("if(electricalItem(p))return gridSize(p);","if(p.furnace||p.k==='mirror')return thermalSize(p);\n if(electricalItem(p))return gridSize(p);")
        rep("if(electricalItem(p))return [];", "if(electricalItem(p)||p.k==='mirror')return [];")
        rep("if(!validTransmission(p)||","if(!validField(p)||!validTransmission(p)||")
        rep("if(!electricalItem(p)&&p.k!=='gen'&&![sourcePart,", "if(!electricalItem(p)&&p.k!=='mirror'&&p.k!=='gen'&&![sourcePart,")
        rep("sourcePart.variant||0);if(dispatchHeat", "...fireArgs(model,sourcePart,result,fail));if(dispatchHeat")
        rep("kind===0?cfg.steam:0","kind===0&&!sourcePart.furnace?cfg.steam:0")
        rep("return p.k==='atom'&&p.variant?reactorModels", "if(p.furnace)return p.furnace===5?'Wood boiler':'Salt tower';\n return p.k==='atom'&&p.variant?reactorModels")
        rep("t.y={fire:38,gas:23","t.y={fire:p.furnace===5?28:p.furnace===6?19:38,gas:23")
        rep("core=b.parts.filter(p=>!coolers.includes(p.k))","core=b.parts.filter(p=>p.k!=='mirror'&&!coolers.includes(p.k))")
        rep("plantSupply().bore:5.6,fire:2","plantSupply().bore:5.6,fire:greenRating('cw',2)")
        rep("design={fire:148,atom:","design={fire:greenRating('flow',148),atom:")
        rep("main={fire:[[140,540],[241,593],[276,649]][model.cfg.steam]||[140,540]", "main={fire:greenRating('main',[[140,540],[241,593],[276,649]][model.cfg.steam]||[140,540])")
        rep("hxDesignDuty=()=>({fire:275","hxDesignDuty=()=>({fire:greenRating('sink',275)")
        rep("const nominal=heat?.variant?", "const nominal=heat?.furnace?greenRating('unit',100,b):heat?.variant?")

    if name=='assembly-world.js':
        rep('function thermalWorks(p,g){',asset('field_art.js')+'\nfunction thermalWorks(p,g){')
        rep("if(electricalItem(p))yardPowerEquipment(p,group);","if(p.k==='mirror'){mirrors(p,group);return group}\n else if(p.furnace)greenIsland(p,group);\n else if(electricalItem(p))yardPowerEquipment(p,group);")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('field_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep("return spanCommands(k,v)||", "return sunAction(k,v)||spanCommands(k,v)||")
        rep("if(k.startsWith('span.'))","""if(k.startsWith('heat.')){thermalEdit(k.slice(5),v);return}
 if(k.startsWith('thermal.')){S.heatStudy.e[k.slice(8)]=+v;solarDayDialog(false);return}
 if(k.startsWith('array.')){const o=S.fillSolar.o;o[k.slice(6)]=+v;fieldFillPreview(o);return}
 if(k.startsWith('span.'))""")
        rep("return {S,powerSide,","return {S,fieldInspector,powerSide,")
        rep("body+=studio.powerSide(p);","body+=studio.fieldInspector(p)+studio.powerSide(p);")
        rep("const signature=JSON.stringify([p,model.links.filter", "const signature=JSON.stringify([p,p.k==='mirror'?fieldSource():p.furnace===6?model.parts.some(q=>q.k==='mirror'&&fieldOptions(q).track):null,model.links.filter")
        rep("k=>!gridKinds.includes(k)&&types[k][4]===title", "k=>k!=='mirror'&&!gridKinds.includes(k)&&types[k][4]===title")
        rep("if(k==='source')delete p.variant","if(k==='source'){delete p.variant;delete p.furnace;delete p.field}")
        rep("(carry?.variant?'rx'+carry.variant:carry?.k)", "(carry?.variant?'rx'+carry.variant:carry?.furnace?'burn'+carry.furnace:carry?.k)")
        rep("if(sources.includes(p.k))body+=choice('Source','source',['Coal','Nuclear','Gas combined','Geothermal'],sources.indexOf(p.k))+(p.k==='fire'?opt('steam',22):'')+", """if(sources.includes(p.k))body+=choice('Source','source',[p.furnace?supplyLabel(p):'Coal','Nuclear','Gas combined','Geothermal'],sources.indexOf(p.k))+(p.k==='fire'&&!p.furnace?opt('steam',22):'')+""")
        rep("choice('Fuel price','fuel',['Low','Reference','High'],cfg.fuel)","(fieldSource()?helpSource():choice('Fuel price','fuel',['Low','Reference','High'],cfg.fuel))")
        rep("function projects(saveAs=false){","""function helpSource(){return '<p>'+(fieldSource()?.furnace===5?'Select the wood boiler to set the delivered chip price.':'Sunlight has no fuel cost. Collected heat limits operating hours.')+'</p>'}
 function projects(saveAs=false){""")
        rep("intertie,doubleNetwork];","intertie,doubleNetwork,sawmill,helios];")
        rep("return btn('oneLine','Electrical one-line ↗'", "return row(btn('saltWood','Sawmill'),btn('saltShow','Solstice'))+btn('oneLine','Electrical one-line ↗'")
        rep("treeOverlay()+gridOverlay();","treeOverlay()+gridOverlay()+fieldRays();")
        rep("if(all){S.powerMarks=false;", "if(all){S.solarMarks=false;S.powerMarks=false;")
        rep("if(k==='send'&&inSandbox()&&model.parts.some(electricalItem))", "if(k==='send'&&inSandbox()&&fieldSource()){inform('Keep custom heat sources in Outdoor Works. Save as preserves the complete plant.');return true}\n if(k==='send'&&inSandbox()&&model.parts.some(electricalItem))")
        rep("const codes={gsu:", "const codes={mirror:'HS',gsu:")
        rep("name:p.alias||(p.variant?", "name:p.alias||(p.furnace?supplyLabel(p):p.variant?")
        rep("if(k==='gsu')return tube+", """if(k==='mirror')return draw('M-26 -7L5 -26L26 -11L-5 8Z M-5 8V27 M-23 27H15','none','#ffdf9a',3);
 if(k==='gsu')return tube+""")
        rep("if(k==='rh')add('Reheat setpoint'", """if(k==='mirror'){const f=fieldOptions(p);add('Reflectors',f.cols*f.rows,'',0);add('Area',120*f.cols*f.rows,'m²',0)}
  if(k==='rh')add('Reheat setpoint'""")
    if name=='assembly.js':
        rep("const nodes=model.parts.map(p=>{","""const tower=fieldSource(),solar=tower?.furnace===6?towerBalance(model,tower):null;
 const nodes=model.parts.filter(p=>p.k!=='mirror'||!solar).map(p=>{""")
        rep("if(k==='mirror'){const f=fieldOptions(p);add(", """if(p.furnace===6&&solar){
   add('Mirror patches',solar.m.length,'',0);add('Mirror aperture',solar.area,'m²',0);
   add('Receiver heat',solar.noon.net,'MWt');add('Thermal store',solar.r.capacity,'MWh');add('Daily use',solar.r.use,'MWh')
  }
  if(p.furnace===5){const q=woodBalance(p);add('Wood supply',q.rate*dispatchHeat,'t/h');add('Boiler efficiency',q.efficiency*100,'%')}
  if(k==='mirror'){const f=fieldOptions(p);add(""")
        rep("const initial=sel&&find(sel)?{node:sel}:line>=0", "const initial=sel&&find(sel)?{node:snap.nodes.some(n=>n.id===sel)?sel:fieldSource()?.id}:line>=0")
        rep("model.parts.map(p=>[p.k,p.id,p.variant,p.electrical?.to])","model.parts.map(p=>[p.k,p.id,p.furnace,p.variant,p.electrical?.to])")

    if name=='assembly-model.js':
        rep("function validBay(b){",asset('cell_model.js')+"\nfunction validBay(b){")
        rep("if(!validField(p)||","if(!validTower(p)||!validField(p)||")
        rep("site.k=k;delete site.fanOff;", "site.k=k;delete site.fanOff;delete site.modules;")
        rep("function dims(p){","function dims(p){\n if(p.modules)return cellSize(p);")
        rep("...fireArgs(model,sourcePart,result,fail));","...fireArgs(model,sourcePart,result,fail),...cellArgs(cool));")
        rep("const frameSizes=[100,125,165];","const frameSizes=[65,80,100,125,165];")
    if name=='assembly-world.js':
        rep("function fanCount(p){","function fanCount(p){\n if(p.modules)return cellSpec(p).wide;")
        rep("function scheduleFans(p,rejection,rating,weather){","function scheduleFans(p,rejection,rating,weather){\n if(p.modules)return cellSchedule(p,rejection);")
        rep("...cells,+visible]","...cells,+visible,...(tower.modules?[cellSpec(tower).wide,cellSpec(tower).deep,...Array.from({length:8},(_,i)=>q?solution.fans?.speeds[i+6]||0:0)]:[])]")
    if name=='assembly.js':
        rep("...frameSizes.map((v,i)=>btn('frameClass',['Std','L','XL'][i]", "...(inSandbox()?frameSizes:frameSizes.slice(2)).map((v,i)=>btn('frameClass',({65:'XS',80:'S',100:'Std',125:'L',165:'XL'})[v]")
        rep("if(k==='form'){p.cells=!!n;delete p.fanOff}", "if(k==='form'){p.cells=!!n;delete p.fanOff;delete p.modules}")

    if name=='assembly-world.js':
        rep('function coolingWorks(p,g){',asset('cell_art.js')+'\nfunction coolingWorks(p,g){')
        rep("const slot=fanIndex++;","const slot=p.modules?fanIndex++%cellSpec(p).wide:fanIndex++;")
        rep("if(p.k==='wet'&&!p.cells){\n  for(const [m,co]","if(p.modules){fieldBank(p,g,fan);return}\n if(p.k==='wet'&&!p.cells){\n  for(const [m,co]")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('cell_ui.js')+'\nfunction workspaceCommand(k,v){')
        rep("return sunAction(k,v)||", "return cellAction(k,v)||sunAction(k,v)||")
        rep("if(k.startsWith('heat.'))","if(k.startsWith('bank9.')){changeCell(k.slice(6),v);return}\n if(k.startsWith('heat.'))")
        rep("return {S,fieldInspector,","return {S,cellInspector,fieldInspector,")
        rep("if(p.k==='wet')body+=choice('Tower form'", "if(p.k==='wet')body+=studio.cellInspector(p);\n   if(p.k==='wet'&&!p.modules)body+=choice('Tower form'")
        rep("cfg.intake):'')+opt('capacity',28);","cfg.intake):'')+(p.modules?'':opt('capacity',28));")
        rep("opt('head',25)+opt('capacity',28)+cap('Economics')","opt('head',25)+(model.parts.some(o=>o.modules)?'<p>Set cooling capacity in the physical cell bank.</p>':opt('capacity',28))+cap('Economics')")
    if name=='assembly-world.js':
        rep("html+='<p>Click a fan to isolate it or return it to automatic. Numbers follow local X'+","html+=(p.modules?'<p>Toggle an entire fan column across all '+cellSpec(p).deep+' rows.</p><div class=\"fanBankY\">':'<p>Click a fan to isolate it or return it to automatic. Numbers follow local X'+")
        rep("in three rows of five':'')+'.</p><div class=\"fanBankY\">';", "in three rows of five':'')+'.</p><div class=\"fanBankY\">');")
    if name=='assembly.js':
        rep("if(k==='mirror'){const f=fieldOptions(p);add(", """if(p.modules){const a=cellSettings(p);data.push(['Tower layout',a.wide+' × '+a.deep]);add('Online capacity',a.duty,'MWt')}
  if(k==='mirror'){const f=fieldOptions(p);add(""")

    if name=='assembly-model.js':
        rep('function sitePatch(k,a,b){',asset('hall_model.js')+"\nfunction sitePatch(k,a,b){\n if(k===6)return houseLine(a,b);")
        rep("function houseLine(a,b,h=30){","siteKinds.push({name:'Hall',unit:'m²+',rate:258,style:'pad',color:'#80edcf'});\nfunction houseLine(a,b,h=30){")
        rep("function patchInfo(p){","function patchInfo(p){\n if(p[0]===6)return houseInfo(p);")
        rep("v.runs.every(a=>Array.isArray(a)&&a.length===5&&siteKinds[a[0]]", "v.runs.filter(a=>a?.[0]===6).length<=12&&v.runs.every(a=>Array.isArray(a)&&(a[0]===6?a.length===12:a.length===5)&&siteKinds[a[0]]")
        rep("b.sitePlan.runs.map(([k,x1,z1,x2,z2])=>{","b.sitePlan.runs.map(([k,x1,z1,x2,z2,...meta])=>{\n   if(k===6)meta[1]=(meta[1]+turn+4)%4;\n   if(k===18&&turn%2&&[1,2].includes(meta[4]))meta[4]=3-meta[4];")
        rep("Math.round(c.x),Math.round(c.z)]","Math.round(c.x),Math.round(c.z),...meta]")
        rep("if(![1,2,3,5].includes(v.k))continue;", """if(v.k===6)for(const r of shopConflicts(b,v,paths).issues)conflicts.push({idx:i,...r});
  if(![1,2,3,5].includes(v.k))continue;""")

    if name=='assembly-world.js':
        rep("function turbineHouse(){",asset('hall_art.js')+"\nfunction turbineHouse(){\n if(studio.inSandbox()&&autoShop(rig))return;")
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){",asset('hall_ui.js')+"\nfunction workspaceCommand(k,v){")
        rep("return cellAction(k,v)||","return shopActions(k,v)||cellAction(k,v)||")
        rep("if(k.startsWith('bank9.'))","if(k.startsWith('work.')){workField(k.slice(5),v);return}\n if(k.startsWith('bank9.'))")
        rep("const hit=e.target.closest('[data-grip]');","const fix=e.target.closest('[data-work]');if(fix){workDrag(e,fix.dataset.work);return}\n const hit=e.target.closest('[data-grip]');")
        rep("function extendBrush(e,g){","function extendBrush(e,g){\n if(g.raw){dragWork(e,g);return}")
        rep("if(!g.patch)return;\n const v=patchInfo(g.patch);","""if(!g.patch)return;
 if(g.raw){if(g.moved&&JSON.stringify(g.patch)!==JSON.stringify(g.raw))workCommit(g.work,g.patch);return}
 const v=patchInfo(g.patch);
 if(v.k===6){
  if(!v.valid){inform('Halls need a footprint of 14 × 14 m or larger. Maximum span is 124 m.','warn');return}
  setTool('select');if(workCommit(siteSettings().runs.length,g.patch,true))$('sdPage').scrollTop=0;
  return
 }""")
        rep("svg+=chip(projected(new V(v.x,.3,v.z)),v.opt.name+'  ·  '+patchLabel(v)+'  ·  '+dollars(v.cost),c,-15)", """svg+=chip(projected(new V(v.x,.3,v.z)),v.opt.name+'  ·  '+patchLabel(v)+'  ·  '+dollars(v.cost),c,-31)+workHandles(raw,v)""")
        rep("return equipment+brushes+", "return houseTools()+equipment+brushes+")
        rep("siteKinds.map((v,i)=>btn('brush'", "siteKinds.map((v,i)=>i===6?'':btn('brush'")
        rep("setTool('select');moveView(new V(p.x,0,p.z),Math.max(12,Math.max(p.w,p.depth)*1.9));syncUI();break", """setTool('select');viewShop(p);syncUI();if(inSandbox())$('sdPage').scrollTop=0;break""")
        rep("group.add(floor);groundWorks(floor);","group.add(floor);groundWorks(floor);shopLayer(group,unit,true);")
        rep("if(showHouse&&!cutShell&&!inspection)turbineHouse();","""if(!cutShell&&!inspection){
   if(!avWork&&!studio.S.job&&shopEntries().length)shopLayer(rig);
   else if(showHouse)turbineHouse()
  }""")
        rep("if(all){S.solarMarks=false;","if(all){S.patch=-1;S.solarMarks=false;")


    if name=='assembly.js':
        rep("studio.leaveMasks();resetPick();to.push(clone(model));model=from.pop();sync('Restored assembly.')","""const selectedWork=studio.S.page==='site'?studio.S.patch:-1;
  const workType=model.sitePlan?.runs[selectedWork]?.[0];
  studio.leaveMasks();resetPick();to.push(clone(model));model=from.pop();
  if(workType!==undefined&&model.sitePlan?.runs[selectedWork]?.[0]===workType)studio.S.patch=selectedWork;
  sync('Restored assembly.')""")
        rep("if(S.page!=='site')return '';","if(S.page!=='site'||S.insideShop&&S.patch>=0&&!S.drag)return '';")
        rep("if(page!=='site'){S.patch=-1;", "if(page!=='site'){S.patch=-1;S.insideShop=false;")


    if name=='assembly-model.js':
        rep("function houseLine(a,b,h=30){","""siteKinds.push(
 {name:'Rail',unit:'m',rate:3600,style:'linear',width:4.5,color:'#cf9e80',height:6},
 {name:'Hoppers',unit:'m',rate:3950,style:'linear',width:4.5,color:'#d3b18a',height:6,min:16},
 {name:'Parking',unit:'m²',rate:118,style:'pad',color:'#cad9f9',height:3,min:17},
 {name:'Storage',unit:'m²',rate:214,style:'pad',color:'#d49073',height:8,min:7},
 {name:'Fence',unit:'m',rate:165,style:'linear',width:.22,color:'#b7c7d2',height:2.5},
 {name:'Tree row',unit:'m',rate:71,style:'linear',width:6,color:'#a6df94',height:12,min:7},
 {name:'Grove',unit:'m²',rate:11,style:'pad',color:'#77be98',height:17,min:9},
 {name:'Gravel',unit:'m²',rate:36,style:'pad',color:'#a0b1ae'},
 {name:'Hedge',unit:'m',rate:59,style:'linear',width:2.2,color:'#acc763',height:2.2});
function houseLine(a,b,h=30){""")
        rep("const valid=(pad?Math.min(w,depth)>=1:length>=2", "const valid=(pad?Math.min(w,depth)>=(opt.min||1):length>=(opt.min||2)")
        rep("if(![1,2,3,5].includes(v.k))continue;", "if(![1,2,3,5].includes(v.k)&&!v.opt.height)continue;")
        rep("const roof=[0,4.8,2.25,1.15,0,8][v.k];","const roof=v.opt.height||[0,4.8,2.25,1.15,0,8][v.k];")
    if name=='assembly-world.js':
        rep("function lanePainter(group,v,order=0){", asset('yards.js')+"\nfunction lanePainter(group,v,order=0){\n if(v.k>6){civilExtension(group,v,order);return}")
        rep('if(Math.abs(x)>295||Math.abs(z)>195)return false;', 'if(!parcelFits(x,z,w+1,depth+1))return false;')
    if name=='assembly.js':
        rep("i===6?'':btn('brush'", "i===6||i>6&&!inSandbox()?'':btn('brush'")
        rep("inform('Keep the whole footprint in the plot. Lines need 2 m of length.','warn');", """inform(v.opt.min?'Keep inside the plot. '+v.opt.name+' needs at least '+v.opt.min+' m'+(v.pad?' on each side.':'.'):'Keep the whole footprint in the plot. Lines need 2 m of length.','warn');""")
    if name=='assembly-model.js':
        rep("function validBay(b){",asset('northbank.js')+"\nfunction validBay(b){")
    if name=='assembly.js':
        rep("return row(btn('saltWood','Sawmill')","return btn('sxNorthbank','Northbank · 4 units','','sdFull sdAccent')+btn('sxFreight','Mill Creek · Rail yard','','sdFull')+row(btn('saltWood','Sawmill')")
        rep("case 'shopHide':", """case 'sxNorthbank':
 case 'sxFreight':{
  const campus=k==='sxNorthbank';
  if(inspection)endInspection();
  showHouse=false;$('houseY').classList.remove('on9');
  projectionMode(false);setPage(campus?'units':'parts',false);
  replace(campus?northbank():railMill());angle=.69;elevation=.329;frame();syncUI();return true
 }
 case 'shopHide':""")
        rep("doubleNetwork,sawmill,helios];","doubleNetwork,sawmill,helios,railMill];")

    if name=='assembly-world.js':
        rep('function backdrop(){',scripts('crossing','freight','lineside','milltown')+'\nfunction backdrop(){')
    if name=='bridge.js':
        rep('  startDrag(nodes){',"""  geography(on,build){
   if(on&&!projection.districtReady){
    const out=[],traffic=[],freight=[],root=new T.Group();
    const [train,fleet]=build(root);
    collect(out,root);
    collect(freight,train);
    for(const [index,vehicle] of fleet){
     const rows=[];collect(rows,vehicle);
     for(let k=0;k<rows.length;k+=12)traffic.push(...rows.slice(k,k+12),index)
    }
    send('district',out);
    send('freight',freight);
    send('traffic',traffic);
    projection.districtReady=true
   }
   if(on!==projection.exploring){send('explore',[+on]);projection.exploring=on}
  },
  startDrag(nodes){""")
    if name=='assembly.js':
        rep("const box=$('sxMode'),show=inSandbox();","const box=$('sxMode'),show=inSandbox();\n if(typeof projection!=='undefined')projection.geography(show&&!inspection,districtContents);")


    if name=='assembly.js':
        rep("function applyCamera(){",asset('survey.js')+"\nfunction applyCamera(){")
        rep("   cam.position.copy(walkPoint);","   footClearance();cam.position.copy(walkPoint);")
        rep("cam.position.y=Math.max(.4,cam.position.y,lift);","cam.position.y=Math.max(clearOrbit(cam.position,lift),cam.position.y);")
        rep("walking=on;walkKeys.clear();walkStamp=0;","walking=on;walkKeys.clear();walkStamp=0;walkHeight=1.72;trailInfo=null;\n if($('sxFlight'))$('sxFlight').hidden=!on||!studio.inSandbox();")
        rep("function walkTick(time){","function walkTick(time){\n if(studio.inSandbox()&&surveyGrid){terrainStep(time);return}")
        rep("center.x=clamp(center.x,estate.west,estate.east);center.z=clamp(center.z,estate.north,estate.south);","const limit=region();center.x=clamp(center.x,limit.west,limit.east);center.z=clamp(center.z,limit.north,limit.south);")
        rep("Math.max(-8,.4-range*Math.sin(elevation)),230)","Math.max(-8,.4-range*Math.sin(elevation)),studio.inSandbox()?930:230)")
        rep("g.startWalk.x-speed*(dx*Math.cos(g.a)+dy*Math.sin(g.a)),estate.west,estate.east","g.startWalk.x-speed*(dx*Math.cos(g.a)+dy*Math.sin(g.a)),region().west,region().east")
        rep("g.startWalk.z-speed*(-dx*Math.sin(g.a)+dy*Math.cos(g.a)),estate.north,estate.south","g.startWalk.z-speed*(-dx*Math.sin(g.a)+dy*Math.cos(g.a)),region().north,region().south")
        rep("Walk · WASD to move · drag to look · Esc to return", "Walk · WASD moves · Shift speeds up · Q/E lowers or raises · N map · Esc returns")
        rep("function workspaceCommand(k,v){",asset('atlas.js')+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&atlasCommand(k,v))return true;")
        rep("if(workspaceKey(e,k,comb)){","if(travelKey(e,k,comb)){stop();return}\n if(workspaceKey(e,k,comb)){")
        rep("if(typeof projection!=='undefined')projection.geography", "if(show&&!surveyGrid)readSurvey();\n if(typeof projection!=='undefined')projection.geography")
        rep("btn('page',t,id,id===mode?'sxOn':'')).join('')", "btn('page',t,id,id===mode?'sxOn':'')).join('')+btn('atlas','Map','','','Topography & viewpoints · N')")
        rep("'<div id=\"sdScale\"></div>'","'<div id=\"sdScale\"></div><div hidden id=\"sxFlight\"></div>'")
        rep("return {S,cellInspector,","return {S,atlasTransform,get atlasState(){return atlasState},cellInspector,")


    if name=='assembly-model.js':
        rep("function validBay(b){",asset('fleet_model.js')+"\nfunction validBay(b){")


    if name=='bridge.js':
        rep('bake(node){',asset('satellites.js')+'\n  bake(node){')
        rep("const commands=plan?.rows||[],driveKey=commands.join(',');", """const stationFx=plan&&projection.stationFx;
  const commands=stationFx?plan.rows.concat(stationFx.rows):plan?.rows||[],driveKey=commands.join(',');
  if(stationFx&&plan.sound)plan.sound=plan.sound.concat(stationFx.sound);""")
        rep("const trace=!!plan?.showStreams;", "const trace=!!(plan?.showStreams||stationFx?.trace.length);")
        rep("send('streams',trace?plan.streams():[])","send('streams',trace?(plan.showStreams?plan.streams():[]).concat(stationFx?.trace||[]):[])")
        rep("rotorPacket(models,plan,exclude).concat(rotorPacket(lines,plan,exclude))", "rotorPacket(models,plan,exclude).concat(rotorPacket(lines,plan,exclude),stationFx?.motors||[])")
        rep("const routes=paths.join(',');","if(stationFx)for(const v of stationFx.paths)paths.push(v);\n   const routes=paths.join(',');")
    if name=='assembly-world.js':
        rep("function cycleStreams(){","function cycleStreams(external=null){")
        rep("for(const group of pipes.children){\n   const index=group.userData.index,path=", "for(const group of external||pipes.children){\n   const index=group.userData.index,path=")
    if name=='assembly.js':
        rep("powerLines(group,model.parts);return projection.bake(group)", """powerLines(group,model.parts);
 if(op)return projection.poweredUnit(group,op.slot,drivePlan(),sweeps,cycleStreams(groups));
 return projection.bake(group)""")


    if name=='hall.html':
        rep('<div id="sdCinema" hidden></div>', '<div id="sdCinema" hidden></div><div id="sxDispatch" hidden></div>')
    if name=='assembly.js':
        rep("function command(k,v){",scripts('fleet','fleet_table')+'\nfunction command(k,v){\n if(dispatchControl(k,v))return;')
        rep(" if(S.tour){cinemaKeys(e);return}"," if(S.stationLive){stationKey(e);return}\n if(S.tour){cinemaKeys(e);return}")
        rep("function onDown(e){\n if(S.tour)return;", "function onDown(e){\n if(S.stationLive||S.tour)return;")
        rep(" bindCinema();"," bindCinema();bindDispatch();")
        rep("row(btn('campusFit','Frame all'),btn('campusSurvey','Site map'))+", """row(btn('campusFit','Frame all'),btn('campusSurvey','Site map'))+
  btn('stationStart','▶  Run station','','sdFull sdAccent','Run units together, dispatch and compare loads',!rows.some(r=>r.unit.parts.length))+""")
    if name=='bridge.js':
        rep("  geography(on,build){","  breeze(e,z){send('breeze',[e,z])},\n  geography(on,build){")


    # Elevated works use the same drag, undo and save paths as ground work.
    if name=='assembly-model.js':
        rep("function houseLine(a,b,h=30){",asset("access_model.js")+"\nfunction houseLine(a,b,h=30){")
        rep(" if(k===6)return houseLine(a,b);"," if(k===6)return houseLine(a,b);\n if(accessKind(k))return accessPatch(k,a,b);")
        rep(" if(p[0]===6)return houseInfo(p);"," if(p[0]===6)return houseInfo(p);\n if(accessKind(p[0]))return accessInfo(p);")
        rep("a[0]===6?a.length===12:a.length===5","a[0]===6?a.length===12:accessKind(a[0])?a.length===11:a.length===5")
        rep(" const conflicts=[],seen=new Set();\n for(const [i,o] of (b.sitePlan?.runs", " const conflicts=accessProblems(b,paths),seen=new Set();\n for(const [i,o] of (b.sitePlan?.runs")
    if name=='assembly-world.js':
        rep("function lanePainter(group,v,order=0){",asset('access_art.js')+"\nfunction lanePainter(group,v,order=0){\n if(accessKind(v.k))return;")
        rep("for(const [j,p] of config.runs.entries())lanePainter", "buildRaised(deck,raisedWorks(model));\n for(const [j,p] of config.runs.entries())lanePainter")
    if name=='assembly.js':
        rep("function houseTools(){",scripts("access_ui","rack_access")+"\nfunction houseTools(){")
        rep("return houseTools()+equipment+brushes+", "return houseTools()+accessTools()+equipment+brushes+")
        rep("i===6||i>6&&!inSandbox()?'':btn('brush'", "i===6||i>15||i>6&&!inSandbox()?'':btn('brush'")
        rep("return shopActions(k,v)||", "return elevatedCommands(k,v)||shopActions(k,v)||")
        rep("if(k.startsWith('work.'))", "if(k.startsWith('elev.')){accessField(+k.slice(5),v);return}\n if(k.startsWith('work.'))")
        rep(" inner+=bounds+commands;", " if(accessKind(v.k))inner+=accessFields(i,v,run);\n inner+=bounds+commands;")
        rep(" if(v.k!==6){moveView(new V(v.x,.1,v.z)", " if(accessKind(v.k)){angle=.55;elevation=.362;moveView(new V(v.x,.55*Math.max(v.h,v.low),v.z),Math.max(12,Math.hypot(v.w,v.depth,1.18*v.h)*1.79));return}\n if(v.k!==6){moveView(new V(v.x,.1,v.z)")
        rep("g.patch=sitePatch(S.brush,g.a,b);S.cursor=b", "g.patch=accessKind(S.brush)?accessSnap(S.brush,g.a,b):sitePatch(S.brush,g.a,b);S.cursor=b")
        rep(" const v=patchInfo(g.patch);\n if(v.k===6){", """ const v=patchInfo(g.patch);
 if(accessKind(v.k)){
  if(!v.valid){inform(v.stair?'Draw a longer flight or change the rise.':'Check the estate boundary and size. Minimum length is 2 m.','warn');return}
  setTool('select');if(workCommit(siteSettings().runs.length,g.patch,true))$('sdPage').scrollTop=0;
  return
 }
 if(v.k===6){""")
        rep(" }else if(g.grip==='high'){", """ }else if(g.grip.startsWith('deck')){
  const idx=+g.grip.slice(4);
  const p=new V(idx===5?x:u,next[idx]/10,idx===5?z:w);
  const change=Math.round((g.start.y-stagePoint(e).y)*depthScale(p)*10/Math.max(.29,Math.cos(elevation)));
  next[idx]=clamp(g.raw[idx]+change,k===17?0:10,450);
  if(k!==17)next[5]=next[6]
 }else if(g.grip==='high'){""")
        rep(" }else if(siteKinds[k].style==='pad'){", " }else if(siteKinds[k].style==='pad'||k===16||k===17){")
        rep(" const bottom=[new V(x,.2,z),", """ if(accessKind(k)){
  out+=accessGhost(v,ink);
  if(elevation<1.38){
   const high=new V(u,v.h,d);
   dot(high,'deck6','Drag elevation',true);
   if(k===17)dot(new V(x,v.low,z),'deck5','Drag start height',true)
  }
 }
 const bottom=[new V(x,.2,z),""")
        rep("if(projectedPoints.every(Boolean))svg+=", "if(!accessKind(v.k)&&projectedPoints.every(Boolean))svg+=")
        rep("svg+=chip(projected(new V(v.x,.3,v.z)),v.opt.name+", "svg+=accessKind(v.k)?workHandles(raw,v):chip(projected(new V(v.x,.3,v.z)),v.opt.name+")
        rep("return v.pad?v.w+' × '+v.depth+' m':fmt(v.length,0)+' m'","return accessKind(v.k)?fmt(v.len,1)+' m · +'+fmt(v.h,1):v.pad?v.w+' × '+v.depth+' m':fmt(v.length,0)+' m'")


    if name=='assembly.js':
        rep("return btn('sxNorthbank','Northbank", "return btn('sxHighLine','High Line · Elevated works','','sdFull')+btn('sxNorthbank','Northbank")
        rep("case 'sxNorthbank':", """case 'sxHighLine':{
  if(inspection)endInspection();
  if(walking)walkMode(false);
  showHouse=false;$('houseY').classList.remove('on9');
  projectionMode(false);setPage('site',false);replace(highLine());S.page='site';S.patch=0;
  center.set(-5,11,1);range=106;angle=.64;elevation=.229;applyCamera();syncUI();return true
 }
 case 'sxNorthbank':""")
        rep('if(!v.valid){inform(v.k===6?',"""if(!v.valid){inform(accessKind(v.k)?'Check height, width and length. A rack runs along X or Z. Stairs need different end heights.':v.k===6?""")


    if name=='assembly.js':
        splice("function openGallery(){","function tourScenes(){",asset('lookbook.js')+"\nfunction openGallery(){plantGallery()}\n")
        rep("clone(model):yardCollection[index].make();", "clone(model):fieldCatalog[index].make();")
        rep("if(dispatchControl(k,v))return;", "if(dispatchControl(k,v)||showField(k,v))return;")
        rep("return btn('sxHighLine','High Line", "return btn('showcase','Station gallery   ↗','','sxGalleryLink sdFull','Browse, tour or place example plants')+btn('sxHighLine','High Line")
        rep("doubleNetwork,sawmill,helios,railMill];", "doubleNetwork,sawmill,helios,railMill,highLine];")
        rep(" for(const shot of all.filter(o=>o.inspect)){",""" if(reactors){
  const d=reactorFor(source);
  add(d.name,'Inside the island',d.cycle,[source],.203,.194,0,1.09,true,true)
 }
 const transformer=one('gsu');
 if(transformer)add('Electrical export','Switchyard','Transformer cooling and power export',[transformer],.549,.268,0,1.27,true,true);
 if(source?.furnace===6)add('Solar field','Receiver',num(57,1)+' MW of heat to storage and the steam cycle',[source],.76,.19,1,1.022);
 if(raisedWorks(model).length)add('Access level','Elevated works','The raised gallery follows the turbine deck. Build a copy to walk the stairs.',island,.66,.193,0,1.082);
 for(const shot of all.filter(o=>o.inspect)){""")
        rep("function machineCaption(p){", """function machineCaption(p){
 if(p.k==='atom'){const d=reactorFor(p);return d.tag+'  ·  '+fmt(d.thermal,0)+' MWt  ·  '+fmt(d.bar,1)+' bar(a)  ·  '+fmt(d.temp,1)+' °C  ·  Illustrative section'}""")


    if name=='assembly-model.js':
        rep("function stationClashes(rows){",asset("interference.js")+"\nfunction stationClashes(rows){")
        rep("return issues.sort((a,b)=>Number(b.severe)-Number(a.severe))", "return issues.concat(neighborIssues(paths,focus)).sort((a,b)=>Number(b.severe)-Number(a.severe))")
    if name=='assembly.js':
        rep("function campusPanel(){",asset("interference_ui.js")+"\nfunction campusPanel(){")


    if name=='assembly-model.js':
        rep("function validStation(b){",asset('basin.js')+"\nfunction validStation(b){")
        rep("if(!validStation(b)||","if(!validBasin(b.cfg.basin)||!validStation(b)||")
        rep("...cellArgs(cool));if(dispatchHeat", """...cellArgs(cool));
 if(cfg.basin&&!game.yardBasin(...Object.keys(waterBounds).map(k=>cfg.basin[k]??-1))){fail('Review the water budget.',cool);return result}
 if(dispatchHeat""")
        rep("fail('Cooling water exceeds the scenario limit. Change the sink, weather or intake flow.',cool)", "fail(typeof avWork==='undefined'||!avWork?basinIssue():'Cooling water exceeds the scenario limit. Change the sink, weather or intake flow.',cool)")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('basin_ui.js')+"""
function workspaceCommand(k,v){
 if(k==='basin'&&inSandbox()){basinDialog();return true}
 if(k.startsWith('basin')&&inSandbox()&&$('sxBasinStats')){S.basinAction(k,v);return true}""")
        rep("btn('campusReport','Compare units','','sdFull')", "row(btn('campusReport','Compare units'),btn('basin','Water budget'))")
        rep("section('Engineering',btn('annual'", "section('Engineering',(inSandbox()?btn('basin','Water budget','','sdFull'):'')+btn('annual'")


    if name=='assembly-model.js':
        rep('function validStation(b){',asset('sequence.js')+'\nfunction validStation(b){')
        rep('b.views.every(o=>named(o)&&xyz(o.at)', 'b.views.every(o=>named(o)&&validShot(o)&&xyz(o.at)')
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',scripts('director','playback')+"""
function workspaceCommand(k,v){
 if(inSandbox()&&k==='flight'){flightEditor();return true}
 if(inSandbox()&&k.startsWith('flight')&&$('sxShotLine')){S.flightEdit(k,v);return true}""")
        rep("if(k==='n'&&!e.altKey&&!S.sheet&&mode==='move'){","""if(k==='k'&&!e.altKey&&!S.sheet&&mode==='move'&&!inspection&&!pending){
  if(!e.repeat){if(e.shiftKey)flightEditor();else flightRecord()}
  return true
 }
 if(k==='n'&&!e.altKey&&!S.sheet&&mode==='move'){""")
        rep("section('Saved views',btn('saveView'", "section('Saved views',(inSandbox()?btn('flight','Flythrough · Shift K','','sdFull sdAccent')+help('Press K to record a shot. Open Flythrough to edit or preview.'): '')+btn('saveView'")
        rep("btn('campusFit','Frame all'),btn('campusSurvey','Site map')","btn('campusFit','Frame all'),btn('campusSurvey','Site map'),btn('flight','Flythrough')")
        rep("function runCinema(now){","function runCinema(now){if(S.stationLive?.flight){flyCamera(now);return}")
        rep("if(sim.clean){host.innerHTML='';return}","if(sim.flight){flightHUD(host,sim);return}\n if(sim.clean){host.innerHTML='';return}")
        rep("btn('stationTable','Dispatch board'", "btn('stationFly','Flythrough','','sdFull','Use saved views, or an automatic route when none exist',!!sim.busy||!w.unit.parts.length)+btn('stationTable','Dispatch board'")
        rep("const row=sim.rows.find(r=>r.id===(+v||sim.watch));","""if(sim.flight)return flightAction(sim,k);
 const row=sim.rows.find(r=>r.id===(+v||sim.watch));""")
        rep("case 'stationMatch':searchStation();return true;", """case 'stationFly':startFlight(sim,row.unit.views?.length?row.unit.views:autoFlight(model));return true;
 case 'stationMatch':searchStation();return true;""")
        rep(" if(e.ctrlKey||e.metaKey)return;\n const key={KeyH:'stationClean'", """ if(e.ctrlKey||e.metaKey)return;
 if(S.stationLive.flight){
  const event={Escape:'flyDone',KeyH:'flyHide',Space:'flyPause',ArrowLeft:'flyPrev',ArrowRight:'flyNext'}[e.code];
  e.preventDefault();if(event&&!e.repeat)flightAction(S.stationLive,event);return
 }
 const key={KeyH:'stationClean'""")
        rep("if(sim.clean){sim.clean=false;stationPanel();return}","if(sim.flight){if(sim.flight.hidden)flightAction(sim,'flyHide');return}\n  if(sim.clean){sim.clean=false;stationPanel();return}")
        rep("if(!S.stationLive||e.target!==ui)return;","if(!S.stationLive||e.target!==ui||S.stationLive.flight)return;")
        rep('walk:walkPoint.clone(),angle,elevation,range,ortho:', 'walk:walkPoint.clone(),walkHeight,trailInfo,verticalField:perspective.fov,angle,elevation,range,ortho:')
        rep('walking=keep.walking;walkPoint.copy(keep.walk);',"""walking=keep.walking;walkPoint.copy(keep.walk);
 walkHeight=keep.walkHeight;trailInfo=keep.trailInfo;perspective.fov=keep.verticalField;
 if($('sxFlight'))$('sxFlight').hidden=!walking||!inSandbox();
 $('walkY').classList.toggle('on9',walking);""")


    if name=='assembly-model.js':
        rep('function validStation(b){',asset('estate.js')+'\nfunction validStation(b){')
        rep('return !!v&&[v.auto,v.props]', 'return !!v&&[undefined,0,1,2].includes(v.cover)&&[v.auto,v.props]')
    if name=='assembly-world.js':
        rep(" const cache=JSON.stringify([config,pad,", """ const cover=peer||avWork||studio.S.job||!model.parts.length&&!model.district?null:coverInputs(model);
 const cache=JSON.stringify([config,pad,cover,""")
        rep(" buildRaised(deck,raisedWorks(model));", """ if(cover){
  for(const [x,z,h,k,a] of clearStand(cover))box(0x71bd42+k,x,-.05,z,h,h,h,deck).rotation.y=a
 }
 buildRaised(deck,raisedWorks(model));""")
        rep(" if(k===1){\n  line(0x515961", """ if(k===1){
  // Carry the road over the narrow gap to the external ring.
  for(const direction of [-1,1]){
   const tip=(along?x:z)+direction*length*.5;
   if(tip!==(along?(direction<0?estate.west:estate.east):(direction<0?estate.north:estate.south)))continue;
   line(0x515961,direction*(length*.5+3),.011,0,6.22,.074,8.24);
   for(const j of [-1,1]){
    line(0x515961,direction*length*.5,.029,j*4.14,4.31,.09,3.48);
    line(civWhite,direction*(length*.5-1.8),.087,j*1.82,.36,.019,3.21)
   }
  }
  line(0x515961""")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',asset('estate_ui.js')+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&landscapeCommand(k,v))return true;")
        rep("return houseTools()+accessTools()+equipment+brushes+", "return coverControls()+houseTools()+accessTools()+equipment+brushes+")


    if name=='assembly.js':
        rep("$('guide9').onclick=()=>dialog9('Outdoor works'", """$('guide9').onclick=()=>{
   if(studio.inSandbox()&&!studio.S.stamp&&!studio.S.drag&&!studio.S.bench&&!studio.S.datum&&!carry&&!grab&&!pending&&!inspection&&!cutShell&&mode==='move')studio.sandboxGuide();
   else $('guide9').classic()
  };
  $('guide9').classic=()=>dialog9('Outdoor works'""")
        rep('function workspaceCommand(k,v){',asset('manual.js').replace('classicControls()', "$('guide9').classic()")+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&helpAction(k,v))return true;")
        rep('return {S,atlasTransform,','return {S,sandboxGuide,atlasTransform,')


    if name=='assembly.js':
        rep("const library=read(presets9,[]),list=Array.isArray(library)?library.map(upgrade11).filter(validBay):[];", """const source=localStorage.getItem(presets9);
  let library=null;
  try{library=source?JSON.parse(source):[]}catch{}
  const readable=Array.isArray(library);
  const list=readable?library.flatMap(q=>{
   try{const o=upgrade11(clone(q));return validBay(o)?[o]:[]}catch{return []}
  }):[];
  const libraryNote=!readable?'<p>The named library is unreadable. The original has been preserved. Restore a known good Assemblies.json to enable named saves.</p>':
   library.length>list.length?'<p>Some entries use an unsupported format. They will be preserved.</p>':'';""")
        rep("dialog9('Save assembly','<p>Save an independent copy", "dialog9('Save assembly',libraryNote+'<p>Save an independent copy")
        rep("dialog9('Assembly library','<button data-sd=", "dialog9('Assembly library',libraryNote+'<button data-sd=")
        rep("+' · '+b.parts.length+' parts</button>'", """+' · '+(b.district?unitEntries(b).length+' units · '+unitEntries(b).reduce((a,r)=>a+r.unit.parts.length,0):b.parts.length)+' parts</button>'""")
        splice("   $('name9').value=model.name;$('name9').select();", "  dialog9('Assembly library',", """   $('name9').value=model.name;$('name9').select();
   const save=$('confirm9'),status=$('error9');
   save.disabled=!readable;
   save.onclick=async()=>{
    const name=$('name9').value.trim();
    if(!readable||save.disabled)return;
    if(!name||library.some(o=>o?.name===name)){status.textContent='Enter a new name for this assembly.';return}
    const original=model,copy=clone(model);copy.name=name;
    const raw=JSON.stringify([...library,copy]);
    if(raw.length>8000000){status.textContent='Named library size limit reached. Keep the draft or save a blueprint.';return}
    save.disabled=true;status.textContent='Saving and verifying…';
    try{
     if(!isTest&&(await disk.readslot(1)||'')!==(source||'')){
      status.textContent='The library changed on disk. Reopen Outdoor Works before adding a named copy.';return
     }
     if(!await disk.writeslot(1,raw)||await disk.readslot(1)!==raw)throw Error('Readback failed');
     slots[1]=raw;
     if(!files.open||!save.isConnected||original!==model)return;
     if(!studio.S.job){model.name=name;write(key9,model)}
     files.close();display('Saved '+name+'.')
    }catch{status.textContent='Save could not be verified. Check storage and reopen the library.'}
    finally{save.disabled=false}
   };return
  }
""")

    from .Designer.install import designer
    designer(name,rep,splice,asset,css)

    from .Dynamics.install import install_dynamics
    install_dynamics(name,rep,asset,css)

    from .Industrial.install import industrial
    industrial(name,rep,asset,css)

    from .Industrial.rotor_install import install_rotors
    install_rotors(name,rep,asset,css)

    from .Industrial.msr_install import install_msr
    install_msr(name,rep,asset,css)
