"""Overlay the outdoor mode on the shared assembly controls. Fail on a missing hook."""
from pathlib import Path
from . import sections
from .split import install_split
from .Studio.install import install_studio
from .Sandbox.install import install_sandbox
sections.generate()

def source(name):
    return (Path(__file__).parent/name).read_text(encoding="utf8")+'\n'

def change_water_code():
    train=source('train.js')
    hook='/*WATER_EQUIPMENT*/'
    if train.count(hook)!=1:raise ValueError('Expected one water equipment hook')
    return train.replace(hook,source('water.js'))

def adapt(name,s):
    def rep(a,b):
        nonlocal s
        if a not in s:
            raise ValueError(f'{name}: missing {a!r}')
        s=s.replace(a,b)
    def splice(a,b,content):
        nonlocal s
        i=s.index(a)
        s=s[:i]+content+s[s.index(b,i):]
    install_split(name,rep,source)
    if name=='storage.js':
        rep("endsWith('/test.html')","endsWith('/yard-test.html')")
    if name=='bridge.js':
        rep("if(!queue.has(k))queue.set(k,v)}","if(!queue.has(k))queue.set(k,v);return}")
        # Deliver the most recent camera pose as soon as the in-flight update returns.
        rep("finally{waiting=false}", "finally{waiting=false} if(queue.size)flush()")
        rep(' function render(isHall,',source('motion_bridge.js')+' let lastDrives=null;let lastCooling=null,cycleOn=false;\n function render(isHall,')
        rep('hovering,fanList){','hovering,fanList,plan){')
        rep('  const walls=isHall?',"""  const commands=plan?.rows||[],driveKey=commands.join(',');
  const water=plan?.cooling||Array(16).fill(0),waterKey=water.join(',');
  if(waterKey!==lastCooling){send('cooling',water);lastCooling=waterKey}
  if(driveKey!==lastDrives){send('drives',commands);lastDrives=driveKey}
  const walls=isHall?""")
        rep('  const walls=isHall?',"""  const trace=!!plan?.showStreams;
  if(trace!==cycleOn||trace&&(previous!==isHall||lastBuild!==revision)){
   send('streams',trace?plan.streams():[]);cycleOn=trace
  }
  const walls=isHall?""")
        rep('collect(rows,models,exclude);',"""send('rotors',plan?rotorPacket(models,plan,exclude).concat(rotorPacket(lines,plan,exclude)):[]);
   collect(rows,models,exclude);""")
        rep('   const routes=paths.join',"""   // Representative tube paths run in opposite directions through the two water boxes.
   if(plan)for(const o of models.children){
    if(!o.visible||!o.userData.cwPaths)continue;
    for(const [color,d,a,b] of o.userData.cwPaths){
     const from=a.clone().applyMatrix4(o.matrixWorld),to=b.clone().applyMatrix4(o.matrixWorld);
     paths.push(color,2,d,...from.toArray(),...to.toArray())
    }
   }
   const routes=paths.join""")
        rep("if(isHall)rows.push","if(isHall&&!room.userData.yard)rows.push")
    if name=='equipment.js':
        splice('if(p.y>=2)','function boltCircle','')
    if name=='assembly-world.js':
        rep('1,.18,255','1,.1,4500')
        splice('function backdrop(){','const visibility=backdrop();',source('land.js')+sections.js()+change_water_code()+source('reactor.js')+source('motion.js')+source('working_fluid.js')+source('details.js')+source('cooling.js')+source('heat.js')+source('service.js')+source('machines.js'))
        rep('function module9(p){\n const root','function workshopMachine(p){\n const root')
        rep('for(const v of sockets(p)){\n  const a=', 'for(const v of localSockets(p)){\n  const a=')
        rep('p.y>=5','p.y>=12')
    if name=='pumps.js':
        rep("edit(()=>p.bank=b,'Pump bank saved. Test the plant to check the new operating point.')","applyBankWhileRunning(p,b)")
        rep('level-2*d.y-b.suction*(q/b.ref)**2','level-d.y-b.suction*(q/b.ref)**2-(d.pipe?.suction||0)*(q/d.q)**2')
        rep('(b.loss+b.suction)*(q/b.ref)**2','(b.loss+b.suction)*(q/b.ref)**2+(d.pipe?.head||0)*(q/d.q)**2')
        rep('h*d.h/n','h*(d.h+(d.pipe?.head||0))/n')
        rep('return {feed:false,river,y:p.y,q,rho,h,', '''// Remove the assumed reference piping share before adding the routed head.
 const d0=cwDiameter(),dynamic=(q/(Math.PI*d0*d0/4))**2/19.62;
 const included=Math.min(h*.25,(.017*200/d0+6*.3)*dynamic);
 return {feed:false,river,pipe:lineHead(q),y:p.y,q,rho,h:h-included,''')
        rep("return open+pair('Bank'", """return open+(v.d.pipe?pair('CW route',fixed(v.d.pipe.metres,1)+' m')+pair('Line head at duty',fixed(v.d.pipe.head,2)+' m')+pair('Of which elbows',fixed(v.d.pipe.fit,2)+' m')+pair('Equivalent bore',fixed(cwDiameter(),2)+' m'):'')+pair('Bank'""")
    if name=='assembly-model.js':
        rep('banks12(result,fail,cw);','banks12(result,fail,cw);if(result.solved)resolveFans(result,cool,fail);')
        rep('site.k=k;', 'site.k=k;delete site.fanOff;')
        rep('function sockets(p,q=',source('model.js')+'function localSockets(p,q=')
        rep('p.y>=5','p.y>=12')
        rep("service==='warm'?.77","service==='warm'?cwDiameter()")
        rep('const levels=[low,', '''const buried=model.cfg.buried===1&&['cool','warm'].includes(service);
 const levels=buried?[-1.75-diameter/2-(service==='warm'?diameter+.5:0)]:[low,''')
        rep('if(Object.entries(limits)', 'if(b.cfg.buried!==undefined&&![0,1].includes(b.cfg.buried))return false;\n if(Object.entries(limits)')
        rep('hood?1.36:crossover?.77','hood?3.4:crossover?1.54')
        rep("const stub=hood?.82:service==='warm'?1.45:.65","const stub=Math.max(1.15,diameter*1.6)")
        rep('return types[p.k][2]/2+1.35','return dims(p)[1]/2+2')
        rep('Math.abs(temp.x)>36||Math.abs(temp.z)>23','!insideSite(temp)')
        rep('b.parts[9]);return b','b.parts[9]);return riverbend(b)')
        rep('function size(p){const [,w,d,h]=types[p.k];','function size(p){const [w,d,h]=dims(p);')
        rep('int(p.y,0,18)','int(p.y,0,80)')
        rep('Math.abs(p.x)>39||Math.abs(p.z)>26','!savedEnvelopeFits(p)||(p.fanOff!==undefined&&!int(p.fanOff,0,(1<<fanCount(p))-1))||(p.cells!==undefined&&typeof p.cells!=="boolean")')
        rep('Math.round(2*model.links.reduce','Math.round(model.links.reduce')
        rep('game.assemblyLength(length);','result.piping=yardCost();game.yardPiping(length,result.piping,+(cool.k==="wet"&&!cool.cells));if(dispatchHeat!==1)game.dispatchLoad(dispatchHeat);')
        rep('return validBay(b)?b:null','convertLayout(b,true);return validBay(b)?b:null')
        rep("if(k==='atom'){b.parts[1]", "if(k==='atom'){b.parts[0].x=-70;b.parts[1]")
    if name=='hall.html':
        rep('<button id="test9">','<button id="avButton">Utility career</button><button id="opsY">Control room</button><button id="test9">')
        rep('<button id="save9">','<button class="avEdit" id="avImport">Use sandbox</button><button class="avEdit" id="avBack">Discard</button><button class="avEdit" id="avQuote">Review retrofit</button><button id="save9">')
        rep('<dialog id="files9">','<dialog id="avDialog" aria-label="Alder Valley utility career"></dialog><dialog id="files9">')
        rep('<dialog id="files9">',source('shift.html')+'<dialog id="files9">')
        rep('<canvas id="canvas9"', '<div id="pivotY" aria-hidden="true" hidden></div><canvas id="canvas9"')
        rep('<button id="move9" title="Select or drag a part · 1">','<button id="orbitY" title="Orbit any part · O">Orbit</button><button id="move9" title="Drag installed parts · 1">')
        rep("Drag floor to orbit &nbsp;·&nbsp; Right drag to pan &nbsp;·&nbsp; Wheel to zoom","Left drag orbits · Middle drag pans · Shift + middle moves faster · F focuses")
        rep('ASSEMBLY HALL','OUTDOOR WORKS')
        rep('<button id="save9">','<button id="processButtonY" title="Process schematic · P">P&amp;ID</button><button id="save9">')
        rep('3D assembly hall','Outdoor power station')
        rep('Empty floor','Empty site')
        rep('<button id="top9">','''<button class="yard" id="wideY" title="See the 1,800 × 1,200 m estate">Plot</button>
        <button class="yard" id="valleyY" title="Look across the river valley">Valley</button>
        <button class="yard" id="unitY" title="Turbine deck">Unit</button>
        <button class="yard" id="houseY" title="Show or hide turbine building">Bldg</button>
        <button class="yard" id="walkY" title="WASD and drag to look">Walk</button>
        <button class="yard" id="cutY" title="Condenser cutaway">Cut</button>
        <button class="yard" id="gridY" title="5 m grid with 25 m major lines">Grid</button>
        <button id="top9">''')
    if name=='hall.css' and '#view9 button{' in s:
        s+=source('process.css')+source('shift.css')+source('utility.css')
        s+="""
#bay9 #processButtonY{color:#96f3d6;border-color:#387a72;background:#163c3c;font-weight:650;padding:8px 14px}
#bay9 #processButtonY:hover{background:#26544e}
#panel9 .fanBankY{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin:8px 0}
#panel9 .fanBankY button{font-size:11px;padding:6px 2px;margin:0;white-space:nowrap}
#panel9 .fanBankY .fanOffY{color:#ffc2a5;background:#482923}
#panel9 .fanBankY .fanOnY{color:#9af0d5;background:#19453e}
#pivotY{position:absolute;z-index:3;pointer-events:none;width:15px;height:15px;transform:translate(-50%,-50%);border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 1px #17333c,0 1px 6px #0007}
#pivotY::before{content:"";position:absolute;inset:3px;background:#ffc357;border-radius:50%;box-shadow:0 0 0 1px #17333c}
#view9 button.yard{font-size:12px;font-weight:650;line-height:30px}
#view9 button.on9{background:#21635d;color:#9ef3d6}
@media(max-height:760px){#view9 button.yard,#view9 button{line-height:24px}}
"""
    if name=='assembly.js':
        rep(' bind();', ''.join(source('process-'+suffix+'.js') for suffix in ['layout','symbols','view','data','game'])+source('shift_clock.js')+source('shift.js')+source('shift_ui.js')+''.join(source('utility'+suffix+'.js') for suffix in ['','_store','_game','_map','_outlook','_ui'])+' bind();')
        rep("if(!active||$('diagrams').open)return;", "if(!active||pdDialog.open||$('diagrams').open)return;")
        rep("if(!active||files.open||$('diagrams').open||e.target.closest('input,select,textarea'))return;","""if(!active||pdDialog.open||files.open||$('diagrams').open||e.target.closest('input,select,textarea'))return;
   if(e.key.toLowerCase()==='p'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat){e.preventDefault();openProcess();return}""")
        rep('Click Test plant for checks','Press P or choose P&amp;ID for the process schematic. Click Test plant for checks')
        rep('model=demo();\n /*WORLD9*/','let cutShell=false,showGrid=false,showHouse=false,inspection=null;\n model=demo();\n /*WORLD9*/')
        rep('cam.lookAt(center);','''if(walking){
   cam.position.copy(walkPoint);
   cam.lookAt(walkPoint.clone().sub(new V(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation))))
  }else{
   // At long range keep the orbit clear of the ridges beyond the site.
   const radius=Math.hypot(cam.position.x,cam.position.z);
   const lift=Math.max(0,radius-450)*.16+Math.max(0,radius-920)*.54;
   cam.position.y=Math.max(.4,cam.position.y,lift);
   cam.lookAt(center)
  }''')
        splice('function frame(full=true)','const thumbnails=',source('camera.js')+source('navigation.js'))
        splice('   if(p.y){','  }\n  model.links.forEach','')
        rep('const item=module9(p);pose',"""if((inspection&&inspection.id!==p.id)||(cutShell&&p.k==='lp'))continue;
   const item=module9(p);pose""")
        rep('const {pts,len,service,straight,diameter}=route(l)',"""if(inspection||cutShell&&[find(l[0]),find(l[2])].some(o=>o.k==='lp'))return;
   const {pts,len,service,straight,diameter}=route(l)""")
        rep('beam(group,steel,p.toArray(),q.toArray(),.56,true);',"""deckJoint(group,p,q,find(l[0]).y);
    const shaftStart=group.children.length;
    beam(group,steel,p.toArray(),q.toArray(),.56,true);
    for(const dy of [-.47,.47]){
     const a=p.clone().lerp(q,.29),b=p.clone().lerp(q,.71);a.y+=dy;b.y+=dy;
     beam(group,dy>0?finishColors.safety:finishColors.black,a.toArray(),b.toArray(),.096)
    }""")
        rep('    return\n   }\n   const rad=diameter;',"""    for(const m of group.children.slice(shaftStart))moving(m,find(l[0]),0,1,p.toArray());
    return
   }
   const rad=diameter;""")
        rep('beam(group,c,a.toArray(),b.toArray(),rad,true);','''beam(group,c,a.toArray(),b.toArray(),rad,true);
    if(a.y<0&&b.y<0&&dist>1&&Math.abs(dir.y)<.01){
     for(let u=0;u<dist;u+=4){
      const from=a.clone().addScaledVector(dir,u).setY(.07),to=a.clone().addScaledVector(dir,Math.min(dist,u+2)).setY(.07);
      beam(group,c,from.toArray(),to.toArray(),.18)
     }
    }''')
        rep("if(p.k==='cw'||p.k==='pump')body+=bankPanel12(p);", """if(p.k==='cw')body+=choice('Water mains','buried',['Above grade','Buried'],cfg.buried||0)+(cfg.buried?'<p>Dashes trace buried mains. Cold and warm pipes use different depths.</p>':'');
   if(p.k==='cw'||p.k==='pump')body+=bankPanel12(p);""")
        rep('const selected=p.id===sel',"""if((inspection&&inspection.id!==p.id)||(cutShell&&p.k==='lp'))continue;
   const selected=p.id===sel""")
        rep('rig.clear();pipes.clear();','rig.clear();pipes.clear();if(showHouse&&!cutShell&&!inspection)turbineHouse();')
        rep('if(!dirty&&!live)return;', 'if(walking)walkTick(time);if(!dirty&&!live)return;')
        rep("pair('Height',p.y*2+' m')","pair('L × W × H',dims(p).join(' × ')+' m')+pair('Base elevation',p.y+' m')")
        rep('if(coolers.includes(p.k))body+=choice',"""if(p.k==='wet')body+=choice('Tower form','form',['Natural draft','6 fan cells'],p.cells?1:0)+'<p>Natural draft removes fan electricity. Both forms use the wet-tower thermal and construction estimates.</p>';
   if(p.k==='cond')body+='<p>11 m to the neck · set the LP deck to 12 m. Allow 10 m beside the end water box for tube removal.</p>';
   if(coolers.includes(p.k))body+=choice""")
        rep("else if(k==='sink')","else if(k==='form'){p.cells=!!n;delete p.fanOff}\n    else if(k==='sink')")
        rep("pair('Pipe length',solution.length+' m')+","""pair('Pipe length',solution.length+' m')+(solution.solved?pair('Extra piping',displayCap(solution.piping/1e6)):'')+'<p>Screening estimate · 260 m included. CW friction uses routed length at the equivalent bore. See the pump for line head.</p>'+""")
        rep("surface.oncontextmenu=", """surface.ondblclick=e=>{if(!operator&&!walking&&!carry&&mode==='move'){const p=find(pick9(e).id);if(p){choosePart(p.id);aim(p)}}};
  surface.oncontextmenu=""")
        rep("if(Math.hypot(item.x-carry.x,item.z-carry.z)>11&&(!projected||Math.hypot(item.x-projected.x,item.z-projected.z)>11))continue;", """const reach=Math.hypot(w,d)/2+Math.hypot(...size(item).slice(0,2))/2+4;
    if(Math.hypot(item.x-carry.x,item.z-carry.z)>reach&&(!projected||Math.hypot(item.x-projected.x,item.z-projected.z)>reach))continue;""")
        rep("if(p.k==='cond')body+='<p>11 m", "if(p.k==='cond')body+=tubeClearance(p)+'<p>11 m")
        rep("if(['cool','warm'].includes(info.service))body+=","if(['cool','warm'].includes(info.service))body+=pair('Equivalent bore',fixed(info.diameter,2)+' m')+")
        rep("if(info.service==='shaft'){","""if(good&&['steam','water','tap','drain'].includes(info.service)){
    const rate=cycleLedger().links.get(line);
    if(Number.isFinite(rate))body+=pair(live?'Mass flow':'Design flow',fixed(rate,2)+' kg/s')
   }
   if(info.service==='shaft'){""")
        rep('info.len*2','info.len')
        rep("if(k==='focus'){aim(p);return}","if(k==='waterCut'&&inspection&&p&&waterSectionLabel(p)){inspection.section=!inspection.section;drawPlant();if(p.k==='open'&&!inspection.section)frameEquipment(p);display(inspection.section?'Section view · internal parts are illustrative':'',true);return}\n  if(k==='inspect'&&p&&!carry){inspectPart(p);return}\n  if(k==='focus'){aim(p);return}")
        rep("if(sources.includes(p.k))body+=", """if(p.k==='atom')body+=cap('American PWR')+pair('Concrete drum','44.8 m across')+pair('Crown','51.2 m across')+'<p>Illinois-inspired exterior. The footprint includes attached service bays. Dimensions are approximate.</p>';
   if(!carry)body+=button('inspect',inspection?'Return to plant':'Inspect alone','mint9');
   if(inspection&&['wet','hybrid'].includes(p.k))body+='<div class="group">'+button('plumeView','Plume view')+button('basinView','Basin view')+'</div>';
   if(inspection&&waterSectionLabel(p)){
    body+=button('waterCut',inspection.section?'Close section':'Show '+waterSectionLabel(p));
    if(inspection.section){
     if(p.k==='pump'){
      const n=p.bank?.units[0].stages||solution.banks?.get(p.id)?.b.units[0].stages;
      body+=pair('Impellers',n?String(n):'6 · example')
     }
     body+=cycleControls(p);
     if(turbines.includes(p.k))body+=pair(p.k==='lp'?'Pairs per flow':'Blade pairs',p.rows.length?String(p.rows.length):sampleRows(p.k)+' · example');
     body+='<p>Illustrative internals. Exterior connections remain in the calculation.</p>'
    }
   }
   if(p.k==='open')body+=cap('Open heater · deaerator');
   if(p.k==='closed')body+=cap('Closed heater · shell and tube');
   if(p.k==='pump'||p.k==='cw')body+='<p>Each indicator shows a pump number with white ticks. Teal indicates a running pump at duty, amber a standby, gray an idle or isolated pump and red a trip.</p>';
   if(sources.includes(p.k))body+=""")
        rep("function resetPick(){","function resetPick(){endInspection();")
        rep("function startCarry(p,insertion=-1){","function startCarry(p,insertion=-1){endInspection();")
        rep("markers=[];cover.clear();dirty=true;","markers=[];cover.clear();dirty=true;if(inspection)return;")
        rep("if(k==='waterCut'&&inspection","""if((k==='plumeView'||k==='basinView')&&p&&inspection){towerView(p,k==='basinView');return}
  if(inspection?.section&&p&&k==='trayDetail'&&p.k==='open'){
   angle=.38-p.r*Math.PI/2;elevation=.14;range=Math.max(7.1,5.9*stage.clientHeight/stage.clientWidth);
   center.set(p.x,p.y+6.19,p.z);applyCamera();return
  }
  if(inspection?.section&&p&&k==='resetSection'){frameEquipment(p);return}
  if(k==='traceCycle'&&inspection?.section){
   inspection.noFlow=!inspection.noFlow;projection.changed();display('',true);return
  }
  if(k.startsWith('fan-')&&p&&!carry){switchFan(p,k);return}
  if(k==='waterCut'&&inspection""")
        rep("   if(inspection&&waterSectionLabel(p)){","""   if(!carry&&fanCount(p))body+=fanControls(p);
   if(inspection&&[...turbines,'gen','pump','cw'].includes(p.k))body+='<p>Slow motion · rotary speeds are scaled for visibility. Start or stop the plant here to watch the shaft.</p>';
   if(inspection&&waterSectionLabel(p)){""")
        rep("if(live){live=false;act('move');notice('Plant stopped.');return}","""if(inspection){
    if(live){live=false;display('Plant stopped · rotating equipment coasting',true)}
    else{live=solution.solved&&!solution.faults.length;display(live?'Plant online · starting drives':solution.faults[0]?.msg||'Start blocked.',true)}
    return
   }
   if(live){live=false;act('move');notice('Plant stopped.');return}""")
        rep('live=!solution.faults.length;', 'live=solution.solved&&!solution.faults.length;')
        # Native wet surfaces and world-space mist replace the screen overlay.
        splice(' const puffs=Array.from',' function render9(time){',' const puffs=[];\n')
        rep("revision++;\n  $('autosave9')","revision++;\n  if(avWork){$('autosave9').textContent='Workshop · uncommitted';return}\n  $('autosave9')")
        rep('function projects(saveAs=false){','function projects(saveAs=false){if(avWork){avReview();return}')
        rep('function exit9(send=false){','function exit9(send=false){if(avWork)return;')
        rep("function act(k){","function act(k){if(avWork&&k==='send'){notice('Use Review retrofit to apply this work.');return}")
        rep("button('send','Copy design to site')","(avWork?'':button('send','Copy design to site'))")
        rep('function render9(time){','function render9(time){if(operator)opClock(performance.now());')
        for fn in ["function edit(fn,msg='',keep=false){","function sync(msg='',keep=false){"]:
            rep(fn,fn+"if(operator)return;")
        splice('  const cooling=model.parts.find', '  gpu.render(bayScene,cam);','')
        rep('   const dot=mesh(sphere,0xffffef',"""   if(service!=='air')return;
   const dot=mesh(sphere,0xffffef""")
        rep("if(p.k==='cond')body+=tubeClearance(p)", """if(p.k==='cond'&&inspection?.section&&!airOnly11(model))body+='<p>Teal tubes carry water in. Coral tubes return it to the cooling system. Start the plant to see flow.</p>';
   if(p.k==='cond')body+=tubeClearance(p)""")
        rep('(p?.y||0)*2','(p?.y||0)')
        rep(',7,160)',',.75,6500)')
        rep('Math.abs(carry.x)+w/2<=39&&Math.abs(carry.z)+d/2<=26','insideSite(carry)')
        rep('Math.abs(candidate.x)+w/2>39||Math.abs(candidate.z)+d/2>26','!insideSite(candidate)')
        rep('other.y<=13','other.y<=68')
        rep('other.y+5','other.y+12')
        rep('other.y>=5','other.y>=12')
        rep('other.y-5','other.y-12')
        rep(',0,18)',',0,80)')
        rep(',-39,39)',',estate.west,estate.east)')
        rep(',-26,26)',',estate.north,estate.south)')
        rep('b.parts[12]);return b','b.parts[12]);return convertLayout(b,true)')
        rep('function replace(b){',"""function replace(b){
  if(cutShell)setCut(false);""")
        rep('ghost=module9(p);',"""if(walking)unitView();
  if(cutShell){cutShell=false;$('cutY').classList.remove('on9');drawPlant()}
  ghost=module9(p);""")
        rep('Inside the assembly hall','Outdoor works')
        rep('10 m or higher','12 m or higher')
        rep('Drag parts from the rack','Select a reactor, turbine, generator, condenser, pump or heater and choose Inspect alone to orbit it. Single pumps and heaters include a section view. Press Esc to return. Grid shows 5 m intervals. Snap places parts at 0.5 m steps, or use G for 0.05 m. Plot shows the full parcel. Valley looks across the plant toward the river. Unit frames the turbine deck. Cut reveals the condenser. Walk uses WASD and drag to look. Press Esc to exit.</p><p>Drag parts from the rack')
        rep('<button id="blank9">Empty floor</button>','<button id="blank9">Empty site</button><button id="oldY">Import Hall draft</button>')
        rep("$('blank9').onclick","$('oldY').onclick=importHall;$('blank9').onclick")
        rep("$('home9').onclick=()=>frame();$('top9').onclick=()=>{","setupYard();$('home9').onclick=()=>{if(cutShell)setCut(false);frame()};$('top9').onclick=()=>{if(walking)walkMode(false);")
        rep('setupYard();','setupYard();setupNavigation();')
        rep("return {id:item.userData.id};","return {id:item.userData.id,point:hit.point};")
        rep("return {index:item.userData.index}","return {index:item.userData.index,point:hit.point}")
        rep("$('move9').classList.toggle('on9',mode==='move'&&!ghost);","""const editMode=mode==='move'&&!ghost&&!walking;
  $('orbitY').classList.toggle('on9',editMode&&(!moveTool||!!inspection));
  $('move9').classList.toggle('on9',editMode&&moveTool&&!inspection);""")
        rep('Drag an installed machine to move it.', 'Choose Move (1) to drag installed machines, or Ctrl-drag one in Orbit mode. Press O to return to Orbit.')
        rep('Drag the floor to orbit, use right drag to pan and the wheel to zoom.', 'Left-drag a part or pipe to orbit the point under the cursor. Drag empty space to orbit the current view. Middle or right drag pans in the screen plane. Add Shift for faster panning. Wheel zooms toward the cursor. F frames the selected part.')
        rep("'Drag equipment to move it · Select a pipe to insert a part'", "moveTool?'Drag equipment to move it · O returns to Orbit':'Drag to orbit · Ctrl-drag to move a part · Wheel to zoom'")
        splice("  surface.onpointerdown=e=>{","  root.onpointermove=e=>{","  surface.onpointerdown=startNavigation;\n")
        splice("   if(grab.kind==='pan'){","  root.onpointerup=e=>{","   dragCamera(grab,dx,dy)\n  };\n")
        rep("const g=grab;if(!g||g.pointer!==e.pointerId)return;", """const g=grab;if(!g||g.pointer!==e.pointerId)return;
   pivotMark.hidden=true;
   if(operator||g.kind==='look'||g.kind==='walkPan'||(inspection&&g.kind==='orbit')){grab=null;return}""")
        rep("root.onpointercancel=()=>{grab=null;", "root.onpointercancel=()=>{pivotMark.hidden=true;grab=null;")
        rep("surface.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(e.deltaY*.001));if(ghost)preview9(e)};", "surface.onwheel=wheelCamera;")
        rep("if((e.ctrlKey||e.metaKey)", """if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!grab){
    if(k==='o'||k==='1'){e.preventDefault();chooseDragTool(k==='1');return}
    if(k==='f'&&!ghost){e.preventDefault();const target=find(sel);if(target)aim(target);else frame();return}
   }
   if((e.ctrlKey||e.metaKey)""")
        rep("if((e.ctrlKey||e.metaKey)", """if(walking&&['w','s','d','a','escape'].includes(k)&&!e.ctrlKey){
    e.preventDefault();if(k==='escape')unitView();else walkKeys.add(k);return
   }
   if((e.ctrlKey||e.metaKey)""")
    studio_css=name=='hall.css' and '#view9 button{' in s
    if studio_css:s+='\n/*__STUDIO_CSS__*/'
    install_studio(name,rep,splice,lambda k:source("Studio/"+k),studio_css)
    install_sandbox(name,rep,splice,lambda k:source("Sandbox/"+k),studio_css)
    return s
