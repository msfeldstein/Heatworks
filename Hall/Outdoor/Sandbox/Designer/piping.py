def install_piping(name,rep,asset,css):
    def read(path):return asset('Designer/'+path)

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

    if name=='assembly-model.js':
        rep("function validPipeSpec(o){",read('fabrication.js')+'\nfunction validPipeSpec(o){')
        rep("if(k==='via'){\n   if(!Array.isArray(v)", """if(k==='joints'){
   if(!validJoints(v))return false
  }else if(k==='id'||k==='wallMM'){
   if(!Number.isFinite(v)||v<ranges[k][0]||v>ranges[k][1])return false
  }else if(k==='via'){
   if(!Array.isArray(v)""")
        rep("return {...base,turns,len,k,itemsK:items", "return {...base,cuts:spoolLayout(route),turns,len,k,itemsK:items")
        rep("function friction(run,q,rho,mu){","function friction(run,q,rho,mu){\n if(run.cuts?.length)return spoolFriction(run,q,rho,mu);")
        rep("function shellTransfer(run,t,ambient,film=7){","""function shellTransfer(run,t,ambient,film=7){
 if(run.cuts?.length){
  const parts=spoolSegments(run).map(s=>({...shellTransfer(s,t,ambient,film),f:s.len/run.len}));
  return {w:parts.reduce((n,s)=>n+s.w*s.f,0),surface:Math.max(...parts.map(s=>s.surface)),h:parts.reduce((n,s)=>n+s.h*s.f,0)}
 }""")
        rep("function estimatePipeMoney(path,installedLength){", "function estimatePipeMoney(path,installedLength){\n if(path.cuts?.length)return fabricationMoney(path,installedLength);")
        rep("points.sort((a,b)=>a.x-b.x);\n const spare=Math.max(0,path.k-points.reduce((s,p)=>s+p.k,0));", """const spare=Math.max(0,path.k-points.reduce((s,p)=>s+p.k,0));
 for(const c of path.cuts||[])points.push({x:c.at,k:c.k,name:c.name});
 points.sort((a,b)=>a.x-b.x);""")
        rep("const profile=[],flux=mass/path.area;", "const profile=[];let flux=mass/path.area;")
        rep("const vel=flux*state.v,Re=flux*path.bore/state.mu,F=darcyFactor(Re,path.finish.rough*.001/path.bore);","""const section=sectionAt(path,step.x-.5*step.len);
  flux=mass/section.area;
  const vel=flux*state.v,Re=flux*section.bore/state.mu,F=darcyFactor(Re,section.finish.rough*.001/section.bore);""")
        rep("dynamic*F*step.len/path.bore","dynamic*F*step.len/section.bore")
        rep("const heat=shellTransfer(path,state.t,ambient,7);","const heat=shellTransfer(section,state.t,ambient,7);")
    if name=='assembly.js':
        rep("function dressPipe(group,r,index){",read('joints.js')+"\nfunction dressPipe(group,r,index){\n jointMeshes(group,r);")
    if name=='bridge.js':
        rep("const {c,pts,diameter}=group.userData.route;", """const {c,pts,diameter}=group.userData.route;
    if(group.userData.spools){
     for(const piece of group.userData.spools){
      paths.push(c,piece.pts.length,piece.diameter,group.userData.skin||0);
      for(const v of piece.pts)paths.push(v.x,v.y,v.z)
     }
     continue
    }""")
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){",read('fabrication_ui.js')+'\nfunction workspaceCommand(k,v){\n if(spoolCommand(k,v))return true;')
        rep("if(k==='layerParent')return;", "if(k==='layerParent')return;\n if(k.startsWith('fab.')){spoolChange(k,v);return}")
        rep("if(S.pipeTab==='size'){\n  html+=section", """if(inSandbox()&&!run.hood)html+=btn('pipeTab','Fabrication & schedules','spools',S.pipeTab==='spools'?'sdFull sdOn':'sdFull');
 if(S.pipeTab==='spools'&&inSandbox()&&!run.hood)return html+spoolPanel(r);
 if(S.pipeTab==='size'){
  html+=section""")
        rep("field('run.id',run.id,'Bore · mm',25,7500,1)", "field('run.id',run.id,'Bore · mm',25,7500,'any')")
        rep("field('run.wallMM',Math.round(run.wall*1000),'Wall · mm',2,240,1)", "field('run.wallMM',bare(run.wall*1000),'Wall · mm',2,240,'any')")

    if name=='assembly-model.js':
        rep('function validPipeSpec(o){',read('grade.js')+'\nfunction validPipeSpec(o){')
    if name=='assembly.js':
        rep("function replace(b){studio.leaveMasks();","function replace(b){studio.S.pipeTab='shape';studio.leaveMasks();")
        rep('function spoolPanel(r){',read('grade_ui.js')+'\nfunction spoolPanel(r){')
        rep("html+=section('Centreline',shape)", "html+=section('Centreline',shape)+(inSandbox()&&!run.hood?fallPanel(r):'')")
        rep("if(what==='pitch'){", "if(what==='grade'){S.fall=+v;syncUI();return}\n if(what==='pitch'){")
        rep("if(k==='fabFrame'){", """if(k==='fabFall'){
  const p=fallProposal(r,S.fall??1);
  if(p.error)inform(p.error,'warn');else writeSpec(line,s=>Object.assign(s,p.spec),'Installed running fall · '+fmt(p.grade,2)+'%');
  return true
 }
 if(k==='fabFrame'){""")
        rep("S.pipeTab==='size'||S.pipeTab==='items'?'':'sdOn'", "S.pipeTab==='size'||S.pipeTab==='items'||S.pipeTab==='spools'&&!run.hood?'':'sdOn'")
