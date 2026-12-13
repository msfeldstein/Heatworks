def install_rotors(name,rep,asset,css):
    def read(filename):return asset('Industrial/'+filename)
    if name=='assembly-model.js':
        rep('function solveAssembly(){',read('rotor.js')+'\n'+read('rotor_solve.js')+'\nfunction rtAssemblyCore(){')
        rep('function dims(p){', '''function dims(p){
 if(p.rotor&&turbines.includes(p.k)){const a=rtShape(p);return [a.width,a.depth,a.height]}''')
        rep("const t={...v,x:v.x*w/ow,y:v.y*h/oh,z:v.z*d/od};",'''const t={...v,x:v.x*w/ow,y:v.y*h/oh,z:v.z*d/od};
  if(p.rotor&&turbines.includes(p.k))return rtSocket(p,t);''')
        rep('if(!validShell(p))return false;', 'if(!rtValid(p)||!validShell(p))return false;')
        rep('Math.round(p.eta*10),0,g]);unit.blades.push(p.rows)','rtEfficiency(p),0,g]);unit.blades.push(rtBlading(p))')
        rep('lpFraction(p,unit.parallel),Math.round(p.eta*10))||','lpFraction(p,unit.parallel),rtEfficiency(p))||')
        rep('p.rows.some(row=>!game.exhaustRow', 'rtBlading(p).some(row=>!game.exhaustRow')
        rep('const civil=civilCost(model);','const civil=civilCost(model),rotorPremium=model.parts.reduce((v,p)=>v+rtPrice(p),0);')
        rep('covered,total:market-covered+hardware+civil}', 'covered,rotorPremium,total:market-covered+hardware+civil}')
        rep('game.heatSinkDuty(shell.limit,shell.cost,shell.cycles)', 'game.heatSinkDuty(shell.limit,shell.cost+(result.bill?.rotorPremium||0),shell.cycles)')
        rep('const lines={},eta={},generator={},banks={};','''const lines={},eta={},generator={},banks={},rotorRows={};
 for(const [id,o] of r.rotors||[]){eta[id]=o.eta/1000;rotorRows[id]=o.rows}''')
        rep('lines,eta,generator,banks,capacity:r.shell', 'lines,eta,generator,banks,rotorRows,capacity:r.shell')
        rep('const rows=n.item?.rows||[];', 'const rows=n.basis.rotorRows?.[n.part]||n.item?.rows||[];')
        rep("wellVolume:r.shell?.passing?", "mechanical:rtOperating(r),wellVolume:r.shell?.passing?")
        rep("config.ports??=dyScheme().ports;", """config.ports??=dyScheme().ports;
 if(!row.unit.operations&&ref.mechanical?.energy){
  config.inertia=clamp(5+ref.mechanical.energy/ref.gross,1,20)
 }""")
        rep("u.phase=(u.phase+360*60*(u.speed-1)*dt)%360;","u.phase=(u.phase+360*([1500,3000].includes(u.rpm)?50:60)*(u.speed-1)*dt)%360;")
        rep('const aux=fixed*service+', """const turning=!enabled&&!u.blackout&&a.mechanical?.turnRPM&&u.reserve>reserveMax*.04&&u.speed*u.rpm<=a.mechanical.turnRPM;
 if(turning)u.speed=a.mechanical.turnRPM/u.rpm;
 r.gearLoad=turning?a.mechanical.gearMW*1000:0;
 const aux=r.gearLoad*.001+fixed*service+""")
        rep("level:['Feed inventory','%',0,100]", "gearLoad:['Turning gear','kW',0,200],level:['Feed inventory','%',0,100]")
        rep('read:{level:50,well:', 'read:{gearLoad:0,level:50,well:')
        rep('applyElectrical(result,fail);', """applyElectrical(result,fail);
 if(new Set(result.machines.map(q=>rtFrequency(model,q.generator))).size>1)fail('Mixed synchronous frequencies. Match coupled generators at 50 or 60 Hz.');""")
        rep("const faults=members.flatMap(n=>n.fault?[n.fault]:[]);", """const faults=members.flatMap(n=>n.fault?[n.fault]:[]);
  const frequencies=new Set();
  for(const n of members)if(n.kind==='unit'){
   const row=rows.find(r=>r.id===n.unit);
   if(row?.on)for(const p of row.unit.parts)if(p.k==='gen')frequencies.add(rtFrequency(row.unit,p))
  }
  if(frequencies.size>1)faults.push('Mixed 50 and 60 Hz generation on one bus island.');""")
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){",read("rotor_panel.js")+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&rtCommand(k,v))return true;")
        rep("body+=studio.admissionInspector(p)+", "body+=studio.rtInspector(p)+studio.admissionInspector(p)+")
        rep("body+=num('Rating · MWe','rating',p.rating,1,5000)", "body+=studio.rtInspector(p)+num('Rating · MWe','rating',p.rating,1,5000)")
        rep('return {S,moveLift,','return {S,rtInspector,moveLift,')
        rep("if(k.startsWith('hx.'))", "if(k.startsWith('rt.')){rtEdit(k.slice(3),v);return}if(k.startsWith('hx.'))")
        rep("pair(p.k==='lp'?'Pairs per flow':'Blade pairs',p.rows.length?String(p.rows.length):sampleRows(p.k)+' · example')", "pair(p.rotor?.flows===2||!p.rotor&&p.k==='lp'?'Pairs per flow':'Blade pairs',p.rotor?rtRows(p):p.rows.length?String(p.rows.length):sampleRows(p.k)+' · example')")
        rep('edit(()=>p.rows=rows)',"""edit(()=>{
    if(p.rotor&&(rows.length!==p.rows.length||rows.some((row,i)=>row[0]!==p.rows[i][0])))p.rotor.sliding=0;
    p.rows=rows
   })""")
    if name=='assembly-world.js':
        rep('function rotorDisplay(p,g,internal=false){',read('rotor_art.js')+'\nfunction rotorDisplay(p,g,internal=false){')
        rep("shaftPart(cyl(silver,0,4,0,.68,w,'x'));","shaftPart(cyl(silver,0,4,0,p.rotor?rtShape(p).bore:.68,w,'x'));")
        rep(' if(sectionOpen){rotorDisplay(p,g);return}', ''' if(p.rotor&&turbines.includes(p.k)){
  const cad=typeof studio!=='undefined'&&studio.S.reviewCAD&&studio.inspectionCAD.ids.includes(p.id)&&studio.inspectionCAD.ids.length<=24;
  rtBuild(p,g,sectionOpen,cad);
  return
 }
 if(sectionOpen){rotorDisplay(p,g);return}''')
        rep('if(turbines.includes(p.k)&&a){',read('rotor_flow.js')+'if(turbines.includes(p.k)&&a){')
        rep('push(gen.id,0,train.shaft>0?15:0,5.8,8,15)', """const speed=gen.rpm?15*gen.rpm/rtSpeed(model):15;
  push(gen.id,0,train.shaft>0?speed:0,5.8,8,speed)""")
