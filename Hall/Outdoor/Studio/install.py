"""Apply the yard-only design studio after the existing assembly overlays."""
def install_studio(name,rep,splice,source,css):
    if name=='bridge.js':
        rep(" let previous='',", " let previewing=false,soundState='';let previous='',")
        rep("if(lastRoute!==routes){","if(!previewing&&lastRoute!==routes){")
        rep("const walls=isHall?room.children.map", "const walls=isHall?String(room.userData.serial||0)+'/'+room.children.map")
        rep("  const walls=isHall?",'''  if(plan?.sound){
   const mix=plan.sound.join(',');
   if(mix!==soundState){send('emitters',plan.sound);soundState=mix}
  }else if(soundState){send('emitters',[]);soundState=''}
  const walls=isHall?''')
        rep(' return {render,changed()', ''' return {render,ambience(level){send('ambience',[level]);flush()},yardLight(preset){send('light',[preset]);flush()},
  startDrag(nodes){
   const batch=[];
   for(const obj of nodes)collect(batch,obj);
   send('dragset',batch);revision++
  },
  translate(v){send('drag',v.toArray())},
  proposal(rows){previewing=true;send('routes',rows.length?rows:[0]);lastRoute='preview'},
  endDrag(){previewing=false;send('dragset',[]);lastRoute='preview';revision++},
  changed()''')
        rep("if(!group.userData.route)continue;", "if(!group.visible||!group.userData.route)continue;")
        rep('paths.push(c,pts.length,diameter);','paths.push(c,pts.length,diameter,group.userData.skin||0);')
        rep('paths.push(color,2,d,...from.toArray()', 'paths.push(color,2,d,0,...from.toArray()')
    if name=='assembly-model.js':
        rep("b.parts[2].hot=258}", "b.parts[2].hot=258;prairieFrame(b)}")
        rep('function profile9(k){',source('stations.js')+'function profile9(k){')
        rep('0.24–7 m gap','0.12–3.5 m gap')
        splice("   if(water.at(-1)?.k!=='pump'", "   const bank=water.filter",'''   const feedAt=water.findIndex(p=>p.k==='pump'),lastTank=water.map(p=>p.k).lastIndexOf('open');
   if(feedAt<0||water.filter(p=>p.k==='pump').length!==1)fail('Train '+letters8[i]+' needs one feed pump.',sourcePart);
   else if(feedAt<=lastTank)fail('Place the feed pump after the final open heater.',water[feedAt]);
   else if(feedAt!==water.length-1&&feedAt!==lastTank+1)fail('Place the pump ahead of the entire high-pressure closed bank.',water[feedAt]);
   else {
    if(feedAt<water.length-1)unit.feedAt=feedAt;
    else if(lastTank+1<feedAt)unit.legacyLift=true;
    assign.set(water[feedAt].id,[i,6,0])
   }
''')
        rep('function calculate(){','function solveAssembly(){')
        splice(' const diameter=hood?', ' const finish=pts=>', ''' const run=runSection(l,service),diameter=run.diameter;
''')
        rep('const finish=pts=>({service,diameter,pts,len:', 'const finish=pts=>({run,service,diameter,pts,len:')
        splice(' // Sample the same swept elbows','function sizeLocal(p)', ''' return finish(path)
}
''')
        rep(' const finish=pts=>({run,service,diameter,pts,len:pts.slice(1).reduce((sum,x,j)=>sum+x.distanceTo(pts[j]),0)});',''' const finish=pts=>finishRun(run,pts);
 const stub=Math.max(1.15,diameter*run.bend.ratio);
 if(run.spec.via)return manualRun(run,p,q,u,v,stub);
 if(!model.cfg.buried||!isCWLine(service)){
  const swept=softOffset(run,p,q,u,v);
  if(swept&&!model.parts.some(o=>o!==a&&o!==b&&segmentHits(p,q,o,diameter*.5+.1)))return swept
 }''')
        rep(' const stub=Math.max(1.15,diameter*1.6);','')
        rep('const x=p.clone().addScaledVector(u,stub),z=', '''const overDeck=a.y>0&&turbines.includes(a.k)&&Math.abs(u.y)<.05;
 const exitDistance=overDeck?Math.max(stub,8.12*frameFactor(a)-Math.abs(A.z)+diameter*1.65):stub;
 const x=p.clone().addScaledVector(u,exitDistance),z=''')
        rep(' const low=Math.max(start.y,z.y)+(b.k===\'pump\'||service===\'cool\'?0:tier)', ''' const low=Math.max(start.y,z.y)+(b.k==='pump'||service==='cool'?0:Math.max(tier,diameter*1.3))''')
        rep('score+=from.distanceTo(to);','''const span=from.distanceTo(to);
     score+=span;
     if(i>1&&i<knots.length-1&&span<diameter*1.12)score+=4.5''')

        splice('function yardCost(){','function tubeClearance(p){', '''function yardCost(){return yardEstimate().total}
function lineHead(q){return coolingLosses(q)}
''')
        rep('+(cool.k==="wet"&&!cool.cells));', '+(cool.k==="wet"&&!cool.cells),cool.k==="river"?shorePath(cool).total:0);')
        rep('result.piping=yardCost();','result.bill=yardEstimate();result.piping=result.bill.total;')
        rep(' const ix=new Map(),seen=new Map(),int=', ' if(!validPipework(b))return false;\n const ix=new Map(),seen=new Map(),int=')
        rep(' for(const y of levels){',''' // Try direct nozzle-aligned permutations before erecting a bridge.
 // Liquid mains with small grade differences can use a shallow incline.
 if(!(model.cfg.buried===1&&isCWLine(service))){
  if(u.dot(v)<-.999){
   const reach=q.clone().sub(p).dot(u);
   if(reach>diameter){
    const dist=overDeck?Math.min(reach-diameter*1.6,Math.max(exitDistance,reach*.5)):reach*.5;
    const one=p.clone().addScaledVector(u,dist),two=q.clone().addScaledVector(v,reach-dist);
    tryRoute([p,one,two,q])
   }
  }
  for(const order of ['xyz','xzy','yxz','yzx','zxy','zyx']){
   const path=[...lead];
   for(const key of order){const n=path.at(-1).clone();n[key]=z[key];path.push(n)}
   tryRoute([...path,q])
  }
  if(isCWLine(service)||service==='water'){
   for(const axis of ['x','z']){
    const alt=axis==='x'?'z':'x';
    if(Math.abs(z.y-start.y)<.12*Math.abs(z[axis]-start[axis])){
     const bend1=z.clone(),bend2=start.clone();
     bend1[alt]=start[alt];bend2[alt]=z[alt];
     tryRoute([...lead,bend1,z,q]);tryRoute([...lead,bend2,z,q])
    }
   }
  }
 }
 for(const y of levels){''')
        rep('function route(l){', source('spools.js')+source('flow_math.js')+source('pressure_steps.js')+source('network.js')+source('condenser.js')+source('grade.js')+source('governor.js')+source('load_test.js')+source('annual.js')+source('contracts.js')+source('centerlines.js')+source('clearances.js')+source('alternatives.js')+source('layout.js')+source('site_model.js')+source('pipe_mechanics.js')+'function buildRun(l){')
        rep('!int(p.y,0,80)', '!(Number.isFinite(p.y)&&p.y>=0&&p.y<=80)')
        rep(' if(!validPipework(b))return false;', ' if(!validPipework(b)||!b.parts.every(Boolean)||!validLayout(b)||!validGovernor(b)||!validSite(b))return false;')
        rep('  if(p.lpWeight!==undefined', '  if(!validShell(p))return false;\n  if(p.lpWeight!==undefined')
        rep('function circuit11(){','function circuit11(){if(model.parts.some(p=>p.k==="cond")&&model.parts.some(p=>coolers.includes(p.k)))return recirculation();')
    if name=='pumps.js':
        rep('const h=s(40)*1e6*(river?.7:.8)/(rho*9.81*q);','''const hx=hxSettings();
 const h=s(40)*1e6*(river?.7:.8)*hx.flowRatio/(rho*9.81*q)*(.4+.6*hx.flowRatio**2);''')
        rep('temp:river?s(27):[23,14,30][model.cfg.weather]', 'temp:hx.entering')

        rep(' const feeds=model.parts.filter', ' studyLines(result);\n const feeds=model.parts.filter')
        rep('  let change=0;\n  for(const p of feeds)', '''  const exchange=exchangeStep(result,cw,fail);
  const correction=balanceRuns(result,fail);
  result.iterations=step+1;result.residual=Math.max(exchange,correction);
  if(exchange<0||correction<0){result.solved=false;return}
  let change=0;
  for(const p of feeds)''')
        rep('   const station=hydraulic12(d,p.bank||auto12(d));map.set', '''   d.inletLoss=result.headInlet[i];
   const station=hydraulic12(d,p.bank||auto12(d));map.set''')
        rep('b.level-d.y-b.suction','b.level-d.y-(d.inletLoss||0)-b.suction')
        rep('if(change<1e-8)break;', 'if(step>0&&change<1e-8&&result.residual<2e-7)break;')
        rep('step<15;step++', 'step<22;step++')
        rep("if(step===14){fail('Feed pump operating point did not converge.'","if(step===21){fail('Pipe and pump iteration did not converge. Check flow area, heat losses and pump curves.'")
        rep("""fail('Feed pump adjustment made the steam cycle infeasible. Check pressure, lift and heater temperatures.',feeds[0]);""","""const issue=issue7();
   const branch=bm8(0,4,3,0),index=metric7(0,1,0)-1;
   const node=[...result.assign].find(([,a])=>a[0]===branch&&a[1]===(broken7()===17?2:1)&&a[2]===index);
   fail('Line and pump losses · '+issue.join(' · '),find(node?.[0])||feeds[0]);""")
        rep('pipe:lineHead(q),y:p.y,q,rho', 'pipe:lineHead(q),datum:model.parts.find(o=>coolers.includes(o.k))?.y||0,y:p.y,q,rho')
        rep('return {feed:true,y:p.y,q,rho,h,', "return {feed:true,datum:find(used(p.id,'f')[0]?.[0])?.y||0,y:p.y,q,rho,h,")
        rep('+b.level-d.y-', '+b.level+(d.datum||0)-d.y-')
        rep('  map.set(cw.id,station);electric=station.power', '''  map.set(cw.id,station);electric=station.power;
  const actual=station.free&&station.flow>0?coolingLosses(station.flow,result.shell?.outlet):d.pipe;
  for(const r of actual.legs)result.runs.get(r.i).flow=r.flow''')
        rep(' game.pumpLoad(electric,trip?1:0)',' game.pumpLoad(electric,trip?1:0);reportRuns(result,fail);finishExchange(result);headChecks(result,fail)')
    if name=='workshop.js':
        rep("Together B and C must be below 100%.']]", """Together B and C must be below 100%.'],
  [t+'Line pressure exhausted','Increase the upstream pipe bore or reduce fitting losses.'],
  [h+'Heater line infeasible','Check bleed pressure and heat loss.']]""")
    if name=='engineering.js':
        rep("s(81)+' kPa. Choose Auto", "fixed(s(81),2)+' kPa. Choose Auto")
    if name=='assembly.js':
        # Include the reference routed head in the impeller curve, while
        # retaining the static and dynamic system curve at its original datum.
        rep("auto12({q:6.2,h:20,eta:80,limit:1.5})","auto12({q:6.2,h:20,pipe:{head:2.15},eta:80,limit:1.5})")
        rep("good?s(15)+' kPa'","good?fixed(s(15),2)+' kPa'")
        rep('fn();if(!validBay(model))','fn();pruneLayout(model);if(!validBay(model))')

        rep("return convertLayout(b,true)\n } function enter9()", "return twinFrame(convertLayout(b,true))\n } function enter9()")
        rep('deckJoint(group,p,q,find(l[0]).y);','deckJoint(group,p,q,find(l[0]).y,frameFactor(find(l[0])));')
        rep('11 m to the neck · set the LP deck to 12 m. Allow 10 m beside the end water box for tube removal.',"Neck height '+fixed(11*frameFactor(p),2)+' m · suggested LP deck '+fixed(12*frameFactor(p),1)+' m. Allow '+fixed(10*frameFactor(p),1)+' m for tube removal.")
        rep("function sync(msg='',keep=false){","function sync(msg='',keep=false,persist=true){")
        rep("resetPick();icons();catalog();sync();frame();render9(0)", "resetPick();icons();catalog();sync('',false,false);frame();render9(0)")
        rep("if(avWork){$('autosave9').textContent=", "if(!persist){$('autosave9').textContent='Autosave on edit';return}\n  if(studio.draftChange())return;\n  if(avWork){$('autosave9').textContent=")
        rep("function projects(saveAs=false){", "function projects(saveAs=false){if(!saveAs&&studio.S.job){studio.command('brief','');return}")
        rep("model.name=name;write(key9,model);","if(!studio.S.job){model.name=name;write(key9,model)}")
        rep("function exit9(send=false){","function exit9(send=false){if(studio.S.job)return;")
        rep("async function avOpen(){","async function avOpen(){if(studio.S.job)return;")
        rep("function drawPlant(){",source('hardware.js')+source('reuse.js')+'function drawPlant(){beginAssemblyPass();')
        rep("const item=module9(p);pose(item,p);rig.add(item);objects.set(p.id,item);","const item=mountedMachine(p);pose(item,p);rig.add(item);objects.set(p.id,item);")
        rep('  rig.clear();pipes.clear();','  groundWorks();rig.clear();pipes.clear();if(!inspection)for(const station of model.parts)if(station.k==="river")shoreWorks(station);')
        rep('   const {pts,len,service,straight,diameter}=route(l),','   const renderedRun=solution?.paths?.get(lineTag(l))||route(l),{pts,len,service,straight,diameter}=renderedRun,')
        splice("   if(service==='warm'||service==='cool'){\n    let j=1;", "   for(let j=1;j<pts.length;j++){", "   dressPipe(group,renderedRun,i);\n")
        splice('    for(let t=1.4;t<dist-.35;t+=3.8){',"   if(service!=='air')return;",'   }\n')
        rep("body+=choice('Casing'", "body+=studio.admissionInspector(p)+choice('Casing'")
        rep('function opPrepare(training,incident,career=null){','function opPrepare(training,incident,career=null,trial=null){')
        rep('model=design;dispatchHeat=career?career.point.load/100:1;', 'model=design;if(trial)model.cfg.weather=trial.w;dispatchHeat=trial?trial.pct/100:career?career.point.load/100:1;')
        rep('opStart={training,incident};','if(trial){x.load=x.command=trial.pct;x.base=trial.net*100/trial.pct}\n opStart={training,incident,trial};')
        rep('opPrepare(opStart.training,opStart.incident)', 'opPrepare(opStart.training,opStart.incident,null,opStart.trial)')
        rep('function render9(time){if(operator)', 'function render9(time){studio.runCinema(performance.now());if(operator)')
        rep("dialog9('Assembly library','<p>", "dialog9('Assembly library','<button data-sd=\"showcase\" class=\"sdFull sdAccent\">Plant tours · Explore working designs</button><p>")
        rep(' bind();', ''.join(source(k+'.js') for k in ('studio','placement','connections','site_draw','perspective','instrument','preview','gestures','routing','review','grade_sheet','steam_sheet','mechanics_ui','operating_sheet','year_sheet','path_sheet','studies','portfolio','commission','tour','mount'))+' bind();')
        rep("notice(msg);toolbar();applyCamera();mark()","notice(msg);toolbar();applyCamera();mark();studio.syncUI()")
        rep("function act(k){","function act(k){if(studio.handleEdit(k))return;")
        rep(" const step=snap?.5:.05,"," const step=snap?studio.S.step:.05,")
        rep("if(snap&&carry.insert<0){","if(snap&&studio.S.portSnap&&carry.insert<0){")
        rep("const shown={...carry,y:","studio.carryAlignment(carry);\n  const shown={...carry,y:")
        rep("if(!dirty&&!live)return;","if(!dirty&&!live)return;if(dirty){studio.S.layerDirty=true;studio.drawOverlay()}")
        rep("if(p.k==='cond')body+=opt('pressure',26);", "if(p.k==='river')body+=studio.bankInspector(p);if(p.k==='cond')body+=opt('pressure',26);")
        rep("if(p.k==='cond')body+=opt('pressure',26);","if(p.k==='cond')body+=opt('pressure',26)+studio.shellInspector(p);")
        rep("if(info.service==='shaft'){","body+=studio.pipeInspector(line,info);\n   if(info.service==='shaft'){")
        rep("if(good)body+=cap('Plant performance')","if(good)body+=studio.panelSummary()+cap('Plant performance')")
        splice("   label='Connections';", "  }else{\n   body+=choice('Parallel trains'", """   label='Connections';body+=studio.wirePanel()+button('move','Done connecting')+cap('Help')+
    '<p>Drag a socket to a matching port or select two ports in succession. Each shaft requires a generator and straight couplings. A steam crossover can feed multiple parallel LP inlets. Send each LP exhaust to the same condenser inlet.</p>'+coolingHelp11()
""")
        rep("el.hidden=Math.abs(pt.x)>1||Math.abs(pt.y)>1||pt.z>1;", "el.hidden=Math.abs(pt.x)>1||Math.abs(pt.y)>1||pt.z>1||pt.z< -1||!!(v&&mode==='pipe'&&!studio.wireMatch(v));")
        rep("el.onclick=()=>connect(v);", "el.title=title(p)+' · '+v.label;el.onclick=()=>connect(v);")
        rep('   startCarry(part);', "   if(p.frameSize)part.frameSize=p.frameSize;\n   startCarry(part);")
        rep('candidate.y=other.y+12', 'candidate.y=other.y+12*frameFactor(other)')
        rep('candidate.y=other.y-12', 'candidate.y=other.y-12*frameFactor(candidate)')
        rep('candidate.y=other.y;', "candidate.y=port.service==='shaft'?other.y+port.y-a.y:other.y;")
        rep('if(!insideSite(candidate)||model.parts.some(b=>b.id!==candidate.id', 'if(candidate.y<0||candidate.y>80||!insideSite(candidate)||model.parts.some(b=>b.id!==candidate.id')
        rep('const candidate={...q,r,y:p.y};', 'const candidate={...q,r,y:designNumber(p.y+a.y-b.y)};if(candidate.y<0||candidate.y>80)continue;')
        rep("function choosePart(id){","function choosePart(id){studio.S.ids=[];studio.S.tool='select';")
        rep("if(k.startsWith('line-')){resetPick();line=+k.slice(5);panel='pipe';drawPlant();display();return}","if(k.startsWith('line-')){studio.sdLine(+k.slice(5));return}")
        rep("else if(g.hit.index!=null){resetPick();panel='pipe';line=g.hit.index;drawPlant();display()}","else if(g.hit.index!=null){studio.sdLine(g.hit.index)}")
        rep("function toolbar(){","function toolbar(){studio.syncRibbon();")
        rep("function walkMode(on){","function walkMode(on){if(on&&cam.isOrthographicCamera)studio.projectionMode(false);")
        rep("cam.updateProjectionMatrix();cam.updateMatrixWorld();visibility();","if(typeof studio!=='undefined')studio.projectionUpdate();cam.updateProjectionMatrix();cam.updateMatrixWorld();visibility();")
        rep("function pointerAnchor(e,hit,axes){","function pointerAnchor(e,hit,axes){if(cam.isOrthographicCamera)return studio.orthoAnchor(e,hit,axes);")
        rep("function dragCamera(g,dx,dy){","function dragCamera(g,dx,dy){if(cam.isOrthographicCamera&&studio.orthoDrag(g,dx,dy))return;")
        rep("function wheelCamera(e){","function wheelCamera(e){if(cam.isOrthographicCamera&&studio.orthoWheel(e))return;")
        rep("const keep={model,live,panel,", "const keep={model,ortho:!!cam.isOrthographicCamera,live,panel,")
        rep("const design=career?", "if(keep.ortho)studio.projectionMode(false);\n const design=career?")
        rep("model=keep.model;dispatchHeat=1;", "if(keep.ortho)studio.projectionMode(true);model=keep.model;dispatchHeat=1;")
        rep("model=prev.model;solution=calculate();", "if(prev.ortho)studio.projectionMode(true);model=prev.model;solution=calculate();")
        rep("keep:{model,old,future,", "keep:{model,ortho:!!cam.isOrthographicCamera,old,future,")
        rep("avDialog.close();\n if(walking)walkMode(false);", "avDialog.close();\n if(cam.isOrthographicCamera)studio.projectionMode(false);\n if(walking)walkMode(false);")
        rep("avWork=null;solution=calculate();", "avWork=null;studio.projectionMode(!!p.ortho);solution=calculate();")
    if name=='assembly-world.js':
        rep("return {rows,shaft,cooling:",'''const sound=[];
 for(const p of model.parts){
  if(inspection&&inspection.id!==p.id)continue;
  const pos=[p.x,p.y+size(p)[2]*.44,p.z];
  const target=shaft.get(p.id);
  if(target)sound.push(1,...pos,target[0],0,0);
  else if(p.k==='pump'||p.k==='cw'){
   for(const i of solution.banks?.get(p.id)?.ids||[0])sound.push(2,...pos,p.id,i,0)
  }else if(coolers.includes(p.k)){
   const n=fanCount(p);pos[1]=p.y+(p.k==='wet'&&!n?5:10);
   if(n)for(let j=0;j<n;j++)sound.push(3,...pos,p.id,j,0);
   else sound.push(3,...pos,-1,0,running?1:0)
  }else if(sources.includes(p.k))sound.push(4,...pos,-1,0,running?dispatchHeat:0)
 }
 return {rows,shaft,sound,cooling:''')
        rep('function backdrop(){',source('site_mesh.js')+'function backdrop(){')
        rep('function platform(p,item){',source('civil.js')+'function platform(p,item){')
        rep("if(!inspection||sources.includes(k)||coolers.includes(k)||k==='rh')platform(p,group);", "if(!inspection||sources.includes(k)||coolers.includes(k)||k==='rh')platform(p,group);if(!inspection&&p.id)foundationWorks(p,group);")
        rep('const V=T.Vector3,up=new V(0,1,0),cam=new T.PerspectiveCamera(36,1,.1,4500),caster=new T.Raycaster();',
            'const V=T.Vector3,up=new V(0,1,0),caster=new T.Raycaster();let cam=new T.PerspectiveCamera(36,1,.1,18000);')
    if name=='hall.html':
        rep('<button id="avButton"', '<button id="commissionY" data-sd="commissions">Commissioning</button><button id="leaveJobY" data-sd="leaveJob">Sandbox</button><button id="avButton"')
        rep('<button id="empty9"', '<aside id="sdTask" hidden></aside><button id="empty9"')
        rep('<div id="stock9">','<div id="stock9">'+source('studio.html'))
        rep('<div id="ports9">',source('viewport.html')+'<div id="ports9">')
        rep('<dialog id="files9">','<dialog id="sdModal" aria-label="Engineering review"></dialog><dialog id="files9">')
    if name=='hall.css' and css:
        rep('/*__STUDIO_CSS__*/',source('studio.css'))
