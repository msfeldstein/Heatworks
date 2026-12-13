def install_dynamics(name,rep,asset,css):
    def read(path):return asset('Dynamics/'+path)
    if name=='assembly-model.js':
        rep('function validBay(b){',read('control.js')+'\n'+read('plant.js')+'\n'+read('station.js')+'\nfunction validBay(b){')
        rep('if(!pxValid(b.processNet)', 'if(!dyValid(b.operations)||!pxValid(b.processNet)')
        rep('const data={...m,basis:r.processLinked?', 'const data={...m,dynamic:dyCapture(solution),basis:r.processLinked?')
    if name=='assembly.js':
        rep('function stationPanel(){',read('ui.js')+'\n'+read('panel.js')+'\n'+read('events.js')+'\nfunction stationPanel(){')
        rep("const host=$('sxDispatch'),w=sim.rows.find","if(sim.dynamic){dyPanel(sim);return}\n const host=$('sxDispatch'),w=sim.rows.find")
        rep("btn('stationTable','Dispatch board'", "btn('dyOpen','Dynamic operation','','sdFull','Start from the current operating point',!sim.total.online||sim.busy)+btn('stationTable','Dispatch board'")
        rep('if(sim.flight)return flightAction(sim,k);','if(sim.flight)return flightAction(sim,k);\n if(dyAction(sim,k,v))return true;')
        rep("if(k.startsWith('px.'))", "if(k.startsWith('dy.')){dyChange(k.slice(3),v);return}if(k.startsWith('px.'))")
        rep('function runCinema(now){','function runCinema(now){if(S.stationLive?.dynamic){dyUpdateClock(S.stationLive,now);return}')
        rep('function stationKey(e){\n e.stopImmediatePropagation();','function stationKey(e){\n e.stopImmediatePropagation();if(S.stationLive?.dynamic)return dyKey(S.stationLive,e);')
        rep('projection.poweredUnit(group,op.slot,drivePlan(),sweeps,cycleStreams(groups,unitId))','projection.poweredUnit(group,op.slot,drivePlan(unitId),sweeps,cycleStreams(groups,unitId))')
        rep('const stamp=r=>{const a=signal(r);return [a?', 'const stamp=r=>{const a=signal(r);return [sim?.dynamic?.phase,a?')
    if name=='assembly-world.js':
        rep('function drivePlan(){',read('art.js')+'\nfunction drivePlan(dynamicId=null){')
        plan='''{rows,shaft,sound,cooling:coolingSignal(running),showStreams:running&&!inspection?.noFlow,streams:cycleStreams}'''
        rep('return '+plan,'return dyMachinePlan('+plan+',dynamicId)')
        rep('const fraction=Math.min(1,Math.sqrt(mass/Math.max(s(4),1e-8)));', '''const unit=dyVisibleUnit(uid);
  const flux=unit?(fluid===water?unit.read.feed:unit.read.out)/unit.ref.kg:1;
  if(flux<=0)return;
  const fraction=Math.min(1,Math.sqrt(flux*mass/Math.max(s(4),1e-8)));''')
    if name=='hall.css' and css:
        rep('/* Assembly studio.',read('room.css')+'\n/* Assembly studio.')
