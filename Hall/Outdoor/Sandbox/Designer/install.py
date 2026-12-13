"""Integrate the designer with the existing model, transactions and live preview."""
def designer(name,rep,splice,asset,css):
    def read(key):
        return asset('Designer/'+key)
    if name=='assembly-model.js':
        rep('function validLayout(b){',read('spans.js')+'\nfunction validLayout(b){\n if(!validSpans(b))return false;')
        rep('function pruneLayout(b){','function pruneLayout(b){\n pruneSpans(b);')
        rep('function changeLayout(b,ids,xf,duplicate=false){', '''function changeLayout(b,ids,xf,duplicate=false){
 const original=b.spans&&new Map(b.parts.map(p=>[p.id,{...p}]));''')
        rep('return ids.map(id=>remap.get(id))','''if(original){
  const turn=xf({x:0,y:0,z:0,r:0}).r;
  if(duplicate)copySpans(b,b,remap);
  if(turn)turnSpans(b,new Set(remap.values()),turn);
  if(!duplicate&&!turn&&followSpans(b,original))return null;
  if(!validSpans(b))return null
 }
 return ids.map(id=>remap.get(id))''')
        rep('b.parts.push(...o.parts.map(p=>({...p,id:remap.get(p.id)})));','''b.parts.push(...o.parts.map(p=>({...p,id:remap.get(p.id)})));
  copySpans(o,b,remap);''')
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',read('span_ui.js')+'''\nfunction workspaceCommand(k,v){
 if(inSandbox()&&spanButtons(k,v))return true;''')
        rep("section('Grid & guides',snapOptions)","spanPanel(objs)+section('Grid & guides',snapOptions)")
        rep('[.05,.1,.25,.5,1,2,5].map(v=>[v,v+\' m\'])',"[.001,.005,.01,.025,.05,.1,.25,.5,1,2,5,10].map(v=>[v,v+' m'])")
        rep('innerHTML=svg+campusOverlay()', 'innerHTML=svg+spanOverlay()+campusOverlay()')
        rep('fn();pruneLayout(model);','''fn();pruneLayout(model);
  if(actual===model&&model.spans&&prev.district?.focus===model.district?.focus){
   const conflict=followSpans(model,new Map(prev.parts.map(p=>[p.id,p])));
   if(conflict){model=prev;drawPlant();display(conflict,true);return}
  }''')
        rep('return {delta,trial,turn,contacts,inside,collision}', '''if(model.spans&&inside){
  const probe=clone(model),ids=objects.map(p=>p.id);
  if(!changeLayout(probe,ids,xf)||!validBay(probe))return {delta,trial,turn,contacts,inside:false,collision:true};
  const followers=probe.parts.filter(p=>!ids.includes(p.id)&&axes.some(k=>find(p.id)[k]!==p[k]));
  const moved=[...trial,...followers];
  return {delta,trial:moved,turn,contacts,inside,probe,collision:moved.some(p=>probe.parts.some(q=>p.id!==q.id&&hit(p,q)))}
 }
 return {delta,trial,turn,contacts,inside,collision}''')
        rep("const nodes=[],affected=[],loose=[],picked=new Set(S.ids);", """const nodes=[],affected=[],loose=[],picked=new Set(S.ids);
 if(g.kind==='part'&&g.move?.probe){
  for(const p of g.move.trial)picked.add(p.id)
 }""")
        rep("if(g.move)projection.translate(g.move.delta);", """if(g.move?.probe)poseTrial(g);
 else if(g.move)projection.translate(g.move.delta);""")
        rep("const probe=trialModel(g);","const probe=g.move?.probe||trialModel(g);")
        rep("const key=(g.move?.delta||g.via).toArray().join(',');", """const key=(g.move?.delta||g.via).toArray().join(',')+'@'+(g.move?.turn||0);
 const set=g.move?.probe?g.move.trial.map(p=>p.id).join(','):'';
 if(g.started&&set!==g.members)endPreview(g);
 g.members=set;""")
        rep("function workspaceCommand(k,v){",read('drawings.js')+'\n'+read('dial.js')+"""\nfunction workspaceCommand(k,v){
 if(inSandbox()&&cadButtons(k,v))return true;""")
        rep("function mounted(){","function mounted(){setupCAD();")
        rep("const snapOptions=label('Placement')+","const snapOptions=(inSandbox()?cadControls():'')+label('Placement')+")
        rep("layer.hidden=!!no;", "layer.hidden=!!no;drawCAD();")
        rep("if(S.tool==='select')svg+=harness(at,'part')","if(S.tool==='select')svg+=harness(at,'part')+turnDial(pivot)")
        rep("const initial=k==='floor'?", "if(k==='yaw'){turnGripStart(e,origin);return}\n const initial=k==='floor'?")
        rep("const delta=deltaFromGrip(e,g);if(!delta)return;","if(g.k==='yaw'){turnGripMove(g,pt);return}\n  const delta=deltaFromGrip(e,g);if(!delta)return;")
        rep("if(g.move.inside)shiftParts(g.move.delta);", """if(g.move.inside){if(g.k!=='yaw'||g.move.turn)shiftParts(g.move.delta,g.move.turn)}""")
        rep("if(model.spans&&inside){","if((model.spans||turn||S.drag?.k==='yaw'||drawing.open)&&inside){")
    if name=='hall.html':
        rep('<div id="sdTags">','<div id="hwViews" hidden></div><div id="sdTags">')
    if name=='hall.css' and css:
        rep('/* Assembly studio.',read('drawings.css')+'''#sdPage .hwAxis{display:grid;grid-template-columns:16px minmax(0,1fr) 52px 32px;gap:5px;align-items:center;margin:5px 0}
#sdPage .hwAxis input{width:100%;min-width:0;box-sizing:border-box;font-variant-numeric:tabular-nums}
#sdPage .hwAxis button{min-width:0;padding:5px 2px}
/* Assembly studio.''')

    if name=='assembly-model.js':
        rep('function validLayout(b){',read('organization.js')+'\nfunction validLayout(b){\n if(!validOrganization(b))return false;')
        rep('pruneSpans(b);','pruneSpans(b);trimOrganization(b);')
        rep('pruneLayout(source);','pruneLayout(source);selectionLayers(source);')
        rep('copySpans(o,b,remap);','copySpans(o,b,remap);mapOrganization(o,b,remap);')
        rep('if(original){\n  const turn=xf','if(duplicate)mapOrganization(b,b,remap);\n if(original){\n  const turn=xf')
        rep("if(!validBay(b))return {error:'Port layout differs.", """if(opt.linkSource||opt.linkArray&&copies>1){
  for(let i=0;i<plan.parts.length;i++){
   const peers=groups.map(g=>g[i]);
   if(opt.linkSource)peers.unshift(opt.linkSource[i]);
   if(!patternJoin(b,peers))return {error:'Linked source missing or incompatible.'}
  }
 }
 if(!validBay(b))return {error:'Port layout differs.""")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',read('tree.js')+'\nfunction workspaceCommand(k,v){\n if(inSandbox()&&organizationCommands(k,v))return true;')
        rep("""return controls+picked+'<div id="sxInventory">'+inventoryRows()+'</div>'+""","""return controls+picked+assemblyTree()+(inSandbox()&&layerUI.open?'':'<div id="sxInventory">'+inventoryRows()+'</div>')+""")
        rep("if(e.target.id==='sxSearch'){", "if(e.target.id==='sxSearch'&&!$('sxInventory')){viewport.term=e.target.value;layerUI.open=false;syncUI();const input=$('sxSearch');input.focus();input.setSelectionRange(input.value.length,input.value.length);return}\n  if(e.target.id==='sxSearch'){")
        rep('function leaveMasks(){clearMasks(true)}','function leaveMasks(){clearMasks(true);layerUI.fold.clear();layerUI.open=false}')
        rep("btn('planSave','Save blueprint','','sdFull')", "btn('planSave','Save blueprint','','sdFull')+linkedActions()")
        rep("'<div id=\"sxStampRead\"></div>'+","'<div id=\"sxStampRead\"></div>'+stampOptions(o)+")
        rep("case 'stampLoose':toggleMate(o);break;", """case 'stampMirror':flipStamp(o,v);break;
 case 'stampBinding':o.linkArray=!o.linkArray;break;
 case 'stampLoose':toggleMate(o);break;""")
        rep("Object.assign(S.stamp,{turn:o.turn,cols:o.cols", "Object.assign(S.stamp,{linkSource:o.linkSource,linkArray:o.linkArray,mx:o.mx,mz:o.mz,turn:o.turn,cols:o.cols")
        rep("fn();pruneLayout(model);", """fn();pruneLayout(model);
  if(actual===model&&model.patterns&&studio.inSandbox()){
   const message=patternEdits(prev,model);
   if(message){model=prev;drawPlant();display(message,true);return}
  }""")
        rep("const k=t.dataset.sdfield,v=t.value;", "const k=t.dataset.sdfield,v=t.value;if(k==='layerParent')return;")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#sdPage .hwTree{display:flex;flex-direction:column;gap:4px}
#sdPage .hwTree button{padding:5px 4px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px}
#sdPage .hwFolder{padding:5px;border-left:2px solid #67cfba;background:#182e3b}
#sdPage .hwFolder .sdRow+.sdRow{margin-top:4px}
/* Assembly studio.''')

    if name=='bridge.js':
        rep("  startDrag(nodes){", "  designView(data){send('designer',data);flush()},\n  startDrag(nodes){")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',read('review.js')+'\nfunction workspaceCommand(k,v){\n if(reviewButtons(k,v))return true;')
        rep('function layoutPage(){', 'function layoutPage(){\n if(S.reviewCAD)return reviewPanel();')
        rep('spanPanel(objs)+section(', """(inSandbox()&&model.parts.length?btn('designOpen','Section & exploded view','','sdFull'):'')+spanPanel(objs)+section(""")
        rep('function mounted(){setupCAD();',"function mounted(){root.addEventListener('input',inspectChange,true);setupCAD();")
        rep('return {S,sandboxGuide,','return {S,cadHidden,inspectionCAD,closeReview,sandboxGuide,')
        rep('function leaveMasks(){','function leaveMasks(){closeReview(false);drawing.frames.clear();drawing.cache="";')
        rep('function beforeDraw(){',"""function beforeDraw(){
 if(S.reviewCAD&&(!inSandbox()||inspection||cutShell||walking||mode!=='move'||S.page!=='layout'||carry))closeReview(false);""")
        rep('function setPage(page,refresh=true){',"function setPage(page,refresh=true){\n if(S.reviewCAD&&page!=='layout')closeReview();")
        rep('function workspaceKey(e,k,comb){',"""function workspaceKey(e,k,comb){
 if(S.reviewCAD&&k==='escape'){closeReview();syncUI();return true}""")
        rep('function onDown(e){\n if(S.stationLive', 'function onDown(e){\n if(S.reviewCAD)return;\n if(S.stationLive')
        rep('function edit(fn,msg=\'\',keep=false){if(operator)return;',"""function edit(fn,msg='',keep=false){if(operator)return;
  if(studio.S.reviewCAD)studio.closeReview();""")
        rep('layer.hidden=!!no;drawCAD();','''layer.hidden=!!no;drawCAD();
 if(S.reviewCAD&&!no){
  updateCompass();$('sdReadout').hidden=true;$('sdOverlay').innerHTML=reviewOverlay();return
 }''')
        rep('const item=mountedMachine(p);pose(item,p);rig.add(item);objects.set(p.id,item);', '''const spread=studio.inspectionCAD.poses;
   if(spread.size&&!spread.has(p.id))continue;
   const item=mountedMachine(p);pose(item,spread.get(p.id)||p);rig.add(item);objects.set(p.id,item);''')
        rep('if(studio.mutedLine(l)||inspection||cutShell', 'if(studio.inspectionCAD.poses.size||studio.mutedLine(l)||inspection||cutShell')
        rep('function resetPick(){studio.stopStamp();', 'function resetPick(){studio.closeReview(false);studio.stopStamp();')
        rep('function pick9(e){', 'function pick9(e){\n  if(studio.S.reviewCAD)return {};')
        rep('function workspaceStart(e){', '''function workspaceStart(e){
 if(S.reviewCAD&&e.target!==surface&&!e.target.closest('#sdPage,#sdCamera,#sdCompass')){closeReview();syncUI()}''')
        rep(" if(S.reviewCAD&&k==='escape'){closeReview();syncUI();return true}", """ if(S.reviewCAD&&k==='escape'){closeReview();syncUI();return true}
 if(S.reviewCAD&&!['f','5','tab','1','2','3','4','6','7','8','9'].includes(k))return true;""")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#sdPage .hwRange{display:grid;gap:5px;margin:6px 0}
#sdPage .hwRange b{color:#ffce84;font:12px var(--sdMono)}
#sdPage .hwRange input{height:20px;accent-color:#7bdabc;min-width:0;cursor:pointer}
/* Assembly studio.''')

    if name=='assembly-model.js':
        rep('function validLayout(b){',read('earth.js')+'\nfunction validLayout(b){\n if(!validGrades(b))return false;')
        rep('Number.isFinite(p.y)&&p.y>=0&&p.y<=80','Number.isFinite(p.y)&&p.y>=-18&&p.y<=80')
        rep('insideSite(p)&&p.y>=0&&p.y<=80','insideSite(p)&&p.y>=-18&&p.y<=80')
        rep('function civilCost(b){return ', 'function civilCost(b){return gradeCost(b)+')
        rep('function siteTransform(b,xf,turn){','function siteTransform(b,xf,turn){\n gradeFrame(b,xf,turn);')
        rep('delete source.sitePlan;delete source.dimensions;', '''if(source.grades){
   source.grades=source.grades.filter(g=>source.parts.some(p=>p.y<0&&findGrade(source,p)===g));
   if(!source.grades.length)delete source.grades
  }
  delete source.sitePlan;delete source.dimensions;''')
        rep('copySpans(o,b,remap);','if(o.grades)(b.grades??=[]).push(...o.grades);\n  copySpans(o,b,remap);')
        rep('const reflect=n=>designNumber(2*pivot-n);','const reflect=n=>designNumber(2*pivot-n);\n for(const g of b.grades||[])g[key]=reflect(g[key]);')
    if name=='assembly-world.js':
        rep('function lanePainter(group,v,order=0){',read('earth_art.js')+'\nfunction lanePainter(group,v,order=0){')
        rep('b(0xb0b4ae,x,y-.044,z,w,.078,depth);','pavingAround(b,x,z,w,depth,y-.044,.078);')
        rep('b(0xb0b4ae,x,-.039,z,w,.067,depth);','pavingAround(b,x,z,w,depth,-.039,.067);')
        rep('JSON.stringify([config,pad,cover,','JSON.stringify([config,pad,cover,model.grades,')
        rep('for(const [j,p] of config.runs.entries())lanePainter','for(const g of model.grades||[])retainedGrade(deck,g);\n for(const [j,p] of config.runs.entries())lanePainter')
        rep("if(sectionOpen){rotorDisplay(p,g);return}", """if(sectionOpen){rotorDisplay(p,g);return}
 if(typeof studio!=='undefined'&&studio.S.reviewCAD&&studio.inspectionCAD.ids.includes(p.id)&&studio.inspectionCAD.ids.length<=24)rotorDisplay(p,g,true);""")
        rep("function rotorDisplay(p,g){","function rotorDisplay(p,g,internal=false){")
        rep("// Lower casing as open longitudinal staves with a machined split joint.","if(!internal){ // Upper cover is still fitted for an arbitrary section.")
        rep("if(gen){\n  shaft(spin('machineCan'", "}\n if(gen){\n  shaft(spin('machineCan'")
    if name=='bridge.js':
        rep('  startDrag(nodes){',"  excavate(data){send('earth',data)},\n  startDrag(nodes){")
    if name=='assembly.js':
        rep("inspection?.id,inspection?.section,showHouse])","inspection?.id,inspection?.section,showHouse,studio.S.reviewCAD?studio.inspectionCAD.ids:null])")
        rep('function workspaceCommand(k,v){',read('earth_ui.js')+'\nfunction workspaceCommand(k,v){\n if(gradeCommands(k,v))return true;')
        rep('function sitePage(){', 'function sitePage(){\n if(S.exc&&inSandbox())return gradePanel();')
        rep('return coverControls()+houseTools()+','return gradeTools()+coverControls()+houseTools()+')
        rep("function drawPlant(){studio.beforeDraw();", "function drawPlant(){studio.terrainRevision();studio.beforeDraw();")
        rep('return {S,cadHidden,','return {S,terrainRevision,cadHidden,')
        rep('function siteLayer(){',"function siteLayer(){\n if(S.exc)return previewGrade();")
        rep('function setTool(tool){', 'function setTool(tool){\n S.excDraw=false;')
        rep('function commitBrush(g){','''function commitBrush(g){
 if(S.excDraw&&g.patch){
  const p=patchInfo(g.patch);
  if(p.w<3||p.depth<3){inform('Draw a footprint at least 3 m on each side.','warn');return}
  gradeEdit(-1,{x:p.x,z:p.z,w:p.w,d:p.depth,y:-6,slab:.75,soil:32,concrete:390});return
 }''')
        rep("if(page!=='site'){S.patch=-1;", "if(page!=='site'){S.exc=null;S.excDraw=false;S.patch=-1;")
        rep('function leaveMasks(){','function leaveMasks(){S.exc=null;S.excDraw=false;')
        rep('function workspaceKey(e,k,comb){',"""function workspaceKey(e,k,comb){
 if(k==='escape'&&S.exc){S.exc=null;syncUI();return true}""")
        rep("if(k==='layerParent')return;", """if(k==='layerParent')return;
 if(k.startsWith('soil.')&&S.exc&&Object.hasOwn(S.exc.g,k.slice(5))){
  S.exc.g[k.slice(5)]=Number(v);syncUI();markLayer();return
 }""")
        rep("if(!insideSite(p)||p.y<0||p.y>80)","if(!insideSite(p)||p.y< -18||p.y>80)")
        rep("insideSite(p)&&p.y>=0&&p.y<=80","insideSite(p)&&p.y>=-18&&p.y<=80")
        rep("p.y=clamp(p.y+(k==='up'?1:-1),0,80)", "p.y=clamp(p.y+(k==='up'?1:-1),findGrade(model,p)?.y??0,80)")
        rep("if(!surveyGrid)return 0;\n let y=Math.max(surveyGrid.water,fieldHeight(x,z));", """if(!surveyGrid)return 0;
 if(model&&x>=estate.west&&x<=estate.east&&z>=estate.north&&z<=estate.south){
  const grade=gradeList(model).find(g=>gradeWithin(g,x,z,.35));
  if(grade)return grade.y
 }
 let y=Math.max(surveyGrid.water,fieldHeight(x,z));""")

    if name=='assembly-model.js':
        rep('function validLayout(b){',read('handling.js')+'\nfunction validLayout(b){\n if(b.parts.some(p=>p.pullSide!==undefined&&p.pullSide!==-1&&p.pullSide!==1))return false;')
        rep("'id','k','x','y','z','r','alias','fixed','electrical'", "'id','k','x','y','z','r','alias','fixed','pullSide','electrical'")
        rep("function tubeClearance(p){","""function tubeClearance(p){
 if(model.grades?.length||p.pullSide||shopEntries(model).length){
  const issues=serviceStudy(model,p,solution?.paths).obstructions;
  return issues.length?'<p class="warn12">Tube removal · '+issues.map(o=>txt(o.note)).join(', ')+'. See Site → Maintenance clearances.</p>':pair('Tube removal axis','Clear')
 }""")
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',read('handling_ui.js')+'\nfunction workspaceCommand(k,v){\n if(serviceCommands(k,v))return true;')
        rep('return gradeTools()+coverControls()', 'return maintenancePanel()+gradeTools()+coverControls()')
        rep("if(k==='layerParent')return;","if(k==='layerParent')return;\\n if(k==='servicePick'){serviceCommands('serviceItem',v);return}".replace('\\n','\n'))
        rep('innerHTML=svg+spanOverlay()', 'innerHTML=svg+serviceOverlay()+spanOverlay()')
        rep("if(page!=='site'){S.exc=null;", "if(page!=='site'){S.maintenance=null;S.exc=null;")
        rep("function leaveMasks(){S.exc=null;", "function leaveMasks(){S.maintenance=null;S.exc=null;")
        rep("function leaveMasks(){S.maintenance=null;", "function leaveMasks(){clearTimeout(S.timer);$('sdStatus').hidden=true;S.maintenance=null;")

    if name=='assembly-model.js':
        rep("function houseInfo(run){",read("framing.js")+"\nfunction houseInfo(run){")
        rep('const valid=run.length===12&&run.every(Number.isInteger)',"""const fit=run.length===22?hallSpec(run):null;
 const valid=(run.length===12||!!fit?.valid)&&run.every(Number.isInteger)""")
        rep('const columns=Math.max(2,Math.round(len/10.6)),pitch=len/columns;', 'const columns=fit?.bays||Math.max(2,Math.round(len/10.6)),pitch=fit?.grid||len/columns;')
        rep('area,cost,valid,h,r,style,crane,door,cover,travel,span,len,columns,pitch,cross','area,cost:cost+(fit?.allowance||0),valid,h,r,style,crane,door,cover,travel,span,len,columns,pitch,cross,fit')
        rep('a[0]===6?a.length===12:accessKind','a[0]===6?[12,22].includes(a.length):accessKind')
        rep('...cellArgs(cool));','...cellArgs(cool),hallVentKW(model)/1000);')
    if name=='assembly-world.js':
        rep('function shopBuilding(scene,v,paths,number=1,quick=false){',read('framing_art.js')+'\nfunction shopBuilding(scene,v,paths,number=1,quick=false){')
        rep('const step=v.pitch;', '''const step=v.pitch;
 const hatch=v.fit?.open?hallHatch(v):null;
 workSteel(root,v,paths,sparse);''')
        rep('const holes=cuts.roof.map(o=>[o.x-o.r,o.z-o.r,o.x+o.r,o.z+o.r]);','''const holes=cuts.roof.map(o=>[o.x-o.r,o.z-o.r,o.x+o.r,o.z+o.r]);
  if(hatch)holes.push(hatch);''')
        rep('for(let i=1;i<length/2;i++)b(zinc,i*2-W', 'for(let i=1;i<length/2;i++)if(!hatch||i*2-W<hatch[0]||i*2-W>hatch[2])b(zinc,i*2-W')
        rep('const x=((j+.5)/fans-.5)*length;','const x=((j+.5)/fans-.5)*length;\n   if(hatch&&x>hatch[0]-3.5&&x<hatch[2]+3.5)continue;')
    if name=='assembly.js':
        rep('function workspaceCommand(k,v){',read('framing_ui.js')+'\nfunction workspaceCommand(k,v){\n if(frameKitCommand(k,v))return true;')
        rep('return {S,terrainRevision,','return {S,moveLift,terrainRevision,')
        rep("if(k==='layerParent')return;", """if(k==='layerParent')return;
 if(k.startsWith('kit.')){workField(+k.slice(4),Math.round(+v*10));return}""")
        rep('run[j]=+value;\\n if(run[0]===6'.replace('\\n','\n'),"""run[j]=+value;
 if(run[0]===6&&run.length===22){
  if(!run[14]){run[15]=0;run[20]=0}
  if(!run[18])run[19]=0;
  run[18]=Math.min(run[18],hallSpec(run).bays)
 }
 if(run[0]===6""")
        rep('inner+=row(...houseCovers.map','inner+=frameKitFields(run,v)+row(...houseCovers.map')
        rep('innerHTML=svg+serviceOverlay()', 'innerHTML=svg+structureOverlay()+serviceOverlay()')
        rep("if(k==='escape'&&S.exc)", """if(walking&&k==='g'&&!e.repeat&&useLift())return true;
 if(k==='escape'&&S.exc)""")
        rep("if(studio.inSandbox()&&surveyGrid){terrainStep(time);return}", """if(studio.S.lift&&studio.moveLift())return;
 if(studio.inSandbox()&&surveyGrid){terrainStep(time);return}""")
        rep('function footClearance(){', 'function footClearance(){\n if(studio.S.lift)return;')
        rep('walking=on;walkKeys.clear();','walking=on;studio.S.lift=null;walkKeys.clear();')
        rep('const works=raisedWorks(model);\n if(!works.length)return grade;', '''const built=floorAt(model,x,z,from);
 if(built!==null)return built;
 const works=raisedWorks(model);
 if(!works.length)return grade;''')
        rep("const snapOptions=(inSandbox()?cadControls():'')+", """const snapOptions=(inSandbox()?cadControls()+(n&&(model.grades?.length||shopEntries().some(({v})=>v.fit))?
 row(btn('kitSnap','Snap XZ','2d'),btn('kitSnap','Seat XYZ','3d')):''):'')+""")

    if name=='assembly-model.js':
        rep('function corridorTrace(i,rule={}){',read('paths.js')+'\nfunction corridorTrace(i,rule={}){')
        rep('const obstacles=corridorObstacles(i,margin);','''const obstacles=corridorObstacles(i,margin);
 if(rule.goal==='service')for(const t of model.parts){
  if(!serviceTypes.includes(t.k)||t.id===l[0]||t.id===l[2])continue;
  const box=handlingSpace(t).box.expandByScalar(D*.5+margin);
  if(!box.containsPoint(x)&&!box.containsPoint(z))obstacles.push({box,type:0})
 }''')
        rep('const penalty=bend?Math.max(1.6,D*1.65)+short*9:0;', '''const charge=rule.goal==='dp'?Math.max(4,D*run.bend.K/.017):rule.goal==='length'?.01:rule.goal==='price'?D*3.4:Math.max(1.6,D*1.65);
   const penalty=bend?charge+short*9:0;''')
        rep("const weight=1+detour+(rise&&find(l[2]).k==='pump'?6:0);", """const support=rule.goal==='price'&&j!==1?Math.max(0,h.y-1)*.037:rule.goal==='service'&&h.y>3?.22:0;
   const weight=1+support+detour+(rise&&find(l[2]).k==='pump'?6:0);""")
    if name=='assembly.js':
        rep('function benchPanel(){',read('paths_ui.js')+'\nfunction benchPanel(){')
        rep('if(!batch)return tools+rule+', 'if(!batch)return tools+pathPanel(d)+rule+')
        rep("if(k==='benchTrace'){if(d)", """if(k==='comparePaths'){compareAlternatives(d);return true}
 if(k==='candidatePath'&&d){pickAlternative(d,+v);return true}
 if(k==='benchTrace'){if(d)""")
        rep("function invalidateBench(d){","function invalidateBench(d){\n d.alternatives=null;d.chosenPath=null;d.testing='';")
        rep("d[k]=['turn','rule'].includes(k)?v:Number(v);", """if(k==='objective'){
  d.objective=v;
  if(d.alternatives?.length){d.alternatives=bestPaths(d.alternatives,v);pickAlternative(d,0)}
  else syncUI();
  return
 }
 d[k]=['turn','rule'].includes(k)?v:Number(v);""")
    if name=='hall.css' and css:
        rep('/* Assembly studio.', '''#sdPage .hwOption{display:flex;align-items:flex-start;flex-direction:column;gap:3px;white-space:normal;padding:8px}
#sdPage .hwOption small{font:11px var(--sdMono)}
/* Assembly studio.''')
