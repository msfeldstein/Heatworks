def industrial(name,rep,asset,css):
    def read(path):return asset('Industrial/'+path)
    if name=='assembly-model.js':
        rep('function validShell(p){',read('tubes.js')+'\nfunction validShell(p){\n if(!hxValidBundle(p))return false;')
        rep('function dims(p){',"""function dims(p){
 if(p.k==='cond'&&p.tubePack){const q=hxShape(p);return [q.width,q.depth,q.height]}""")
        rep("if(v.service==='steam'){t.y=11;t.z=0}","if(p.tubePack)return hxPort(p,t);\n   if(v.service==='steam'){t.y=11;t.z=0}")
        rep('return {weather,heat,river,air,wet,hybrid,scale,clean,cycles,flowRatio,approach,wetPart,m3s,entering}', 'return {weather,heat,river,air,wet,hybrid,scale,clean,cycles,flowRatio,approach,wetPart,m3s,entering,pack:!air&&station.tubePack}')
        rep('const coeff=air?42:2800;', 'if(x.pack)return hxPackDuty(x,rejection,flow,refC,C,ua0);\n const coeff=air?42:2800;')
        rep(' result.shell=shell;', ' result.shell=shell;\n if(shell.fault){fail(shell.fault,cond);return -1}')
        rep("const len=p.k==='cond'?10*f:", "const len=p.k==='cond'?(p.tubePack?p.tubePack.length*.001:10*f):")
        rep('a.capacity=a.epsilon*a.C*(ts-a.entering);',"""a.capacity=a.epsilon*a.C*(ts-a.entering);
 if(a.passing){
  a.approachOut=Math.min(...a.zones.map(z=>z.terminal-z.outlet));
  a.lmtd=a.duty/a.ua;
  a.capacity=a.zones.reduce((sum,z)=>sum+(-Math.expm1(-a.ua/(a.C*a.zones.length)))*a.C*(z.terminal-z.inlet),0)
 }""")
    if name=='pumps.js':
        rep('return {feed:false,river,pipe:lineHead(q),datum:', """const pipe=lineHead(q);
 // Replace an assumed tube-side share of the reference head. Geometric
 // losses are additional to the externally routed pipe runs.
 if(hx.pack){
  const t=hxTubes(hx.pack,q,hx.entering+5,hx.clean);
  pipe.tube=t.head;pipe.head+=t.head
 }
 return {feed:false,river,pipe,datum:""")
        rep('h:h-included,pressure:101.325,temp:hx.entering','h:h-included-(hx.pack?h*.18:0),pressure:101.325,temp:hx.entering')
        rep('game.pumpLoad(electric,trip?1:0);reportRuns','game.pumpLoad(electric+(result.shell?.airMW||0),trip?1:0);reportRuns')
    if name=='assembly.js':
        rep("pair('L × W × H',dims(p).join(' × ')+' m')","pair('L × W × H',dims(p).map(n=>+n.toFixed(2)).join(' × ')+' m')")
        rep("fixed(10*frameFactor(p),1)+' m for tube removal", "fixed(p.tubePack?p.tubePack.length*.001:10*frameFactor(p),1)+' m for tube removal")
        rep("function shellInspector(p){",read('panel.js')+'\nfunction shellInspector(p){')
        rep("let html=cap('Heat exchanger')+num('Area %','areaPct',p.areaPct??100,65,200)+", "let html=hxEditor(p)+cap('Heat exchanger')+(p.tubePack?'':num('Area %','areaPct',p.areaPct??100,65,200))+")
        rep('function workspaceCommand(k,v){','function workspaceCommand(k,v){\n if(inSandbox()&&hxCommand(k,v))return true;')
        rep("if(k.startsWith('dy.'))", "if(k.startsWith('hx.')){hxEdit(k.slice(3),v);return}if(k.startsWith('dy.'))")
    if name=='assembly-model.js':
        rep('if(model.grades?.length||p.pullSide||shopEntries(model).length){','if(p.tubePack||model.grades?.length||p.pullSide||shopEntries(model).length){')
        rep('flow:s(40),fixed:s(46),pc:s(15)', 'wellVolume:r.shell?.passing?r.shell.pack.well:0,flow:Math.max(0,s(40)-(r.shell?.airMW||0)),fixed:s(46),pc:s(15)')
        rep('const on=cold?0:1;', 'const wellCap=ref.wellVolume?ref.wellVolume*990:1.5*cap;\n const on=cold?0:1;')
        rep('cap,steamCap,liquid:cap*.5,well:cap*.75','cap,steamCap,wellCap,liquid:cap*.5,well:wellCap*.5')
        rep('totalMass:cap*1.25+steamCap+back','totalMass:cap*.5+wellCap*.5+steamCap+back')
        rep('well:100*(cap*.75+(1-on)*(steamCap+back))/(cap*1.5)','well:100*(wellCap*.5+(1-on)*(steamCap+back))/wellCap')
        rep('well:100*u.well/(u.cap*1.5)','well:100*u.well/u.wellCap')
        rep('r.well=100*u.well/(u.cap*1.5)','r.well=100*u.well/u.wellCap')
        rep("dyAlarm(u,'pressure',r.ratio", "dyAlarm(u,'wellFull',r.well>100,'Hotwell volume exceeded');\n dyAlarm(u,'pressure',r.ratio")
    if name=='assembly-world.js':
        rep(' function condenser(){',read('geometry.js')+'\n function condenser(){')
        rep(' if(!sectionOpen)serviceWork(p,g);', " if(k==='cond'&&p.tubePack){hxWorkshop();return}\n if(!sectionOpen)serviceWork(p,g);")
        rep('trace(water,.624,t.water,[[-5.1,out[1],out[2]],out],2)',"trace(water,.624,t.water,[[p.tubePack?-hxShape(frameBase(p)).L*.48:-5.1,out[1],out[2]],out],2)")
