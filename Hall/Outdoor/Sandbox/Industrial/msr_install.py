def install_msr(name,rep,asset,css):
    def read(filename):return asset('Industrial/'+filename)
    if name=='assembly-model.js':
        rep('function validShell(p){',read('msr.js')+'\nfunction validShell(p){')
        rep('function dims(p){', """function dims(p){
 if(p.k==='rh'&&p.msr){const q=msShape(p);return [q.width,q.depth,q.height]}""")
        rep('if(p.rotor&&turbines.includes(p.k))return rtSocket(p,t);', """if(p.k==='rh'&&p.msr){const a=msShape(p);return {...t,x:(v.out?1:-1)*a.width/2,y:a.y+a.r+.75*a.k,z:0}}
  if(p.rotor&&turbines.includes(p.k))return rtSocket(p,t);""")
        rep('if(!rtValid(p)||','if(!msValid(p)||!rtValid(p)||')
        rep('if(dispatchHeat!==1)game.dispatchLoad(dispatchHeat);', '''if(!msRegister(result,fail))return result;
 if(dispatchHeat!==1)game.dispatchLoad(dispatchHeat);''')
        rep('return residual\n}\nfunction coolingLosses', '''const extra=msRate(result,fail);
 return extra<0?-1:Math.max(extra,residual)
}
function coolingLosses''')
        rep('if(!result.solved)return result;\n applyElectrical(result,fail);', '''if(!result.solved)return result;
 for(const [id,q] of result.vessels)if(q.fault)fail(q.fault,find(id));
 applyElectrical(result,fail);''')
        rep('covered,rotorPremium,total:market', 'covered,rotorPremium,msPremium:model.parts.reduce((a,p)=>a+msCost(p),0),total:market')
        rep('shell.cost+(result.bill?.rotorPremium||0)', 'shell.cost+(result.bill?.rotorPremium||0)+(result.bill?.msPremium||0)')
        rep("n.separate=p.k==='hp'&&b.parts.some(x=>x.k==='atom'&&x.variant!==4)&&!g.nodes.some(t=>t!==n&&t.unit===id&&t.separate);", """n.separate=!!p.msr||p.k==='hp'&&b.parts.some(x=>x.k==='atom'&&x.variant!==4)&&
   !g.nodes.some(t=>t!==n&&t.unit===id&&t.kind==='expand'&&t.separate)&&
   !b.links.some(l=>l[0]===p.id&&l[1]==='s'&&b.parts.find(x=>x.id===l[2])?.msr);""")
        rep("if((n.kind==='closed'||n.separate)!==!!n.drain.length)", """if(n.item?.msr&&!n.separate)throw Error(at+'Reimport the unit with its vessel drain.');
  if((n.kind==='closed'||n.separate)!==!!n.drain.length)""")
        rep("n.output=pxFluid(w.p,n.temp,1);n.reheat=n.output.h-w.h;", """if(n.item?.msr){
     const t=n.item.msr,m=n.feed.reduce((a,e)=>a+e.mass,0),{dp}=msDrop(t,w,m);
     if(dp>w.p-.05)throw Error(at+'Reheater choked.');
     n.vapor=1-(w.x<0?0:1-w.x)*t.capture*.01;
     n.liquid=pxFluid(w.p,0,2);n.output=pxFluid(w.p-dp,n.temp,1);
     n.reheat=n.vapor*n.output.h+(1-n.vapor)*n.liquid.h-w.h
    }else{n.output=pxFluid(w.p,n.temp,1);n.reheat=n.output.h-w.h}""")
        rep('if(n.separate){\n   if(n.raw.x', 'if(n.separate&&!n.item?.msr){\n   if(n.raw.x')
        rep("...group(n.main,n.vapor-1)]", "...group(n.main,n.vapor-1),...(n.item?.msr?group(n.tap,n.vapor-1):[])]")
        rep('t.output.h-e.end.h]));','t.item?.msr?t.vapor*t.output.h+(1-t.vapor)*t.liquid.h-e.end.h:t.output.h-e.end.h]));')
        rep("n.flow=rate(n.ins);n.extract=rate(n.tap);n.drains=rate(n.drain);", """n.flow=rate(n.ins);n.extract=rate(n.tap);n.drains=rate(n.drain);
  if(n.item?.msr){
   n.vessel=msDuty(n.item.msr,n.inlet,n.flow,n.drains,n.output,n.basis.temp);
   if(n.vessel.fault)throw Error('N'+n.id+' · '+n.vessel.fault)
  }""")
        rep("const sockets0=sockets(n.item,n.block.unit.cfg.qty,false);", """if(start&&n.item.msr&&e.port==='drain')return socketLoc(n.item,msDrain(n.item));
  const sockets0=sockets(n.item,n.block.unit.cfg.qty,false);""")
    if name=='assembly.js':
        rep("function workspaceCommand(k,v){",read("msr_panel.js")+"\nfunction workspaceCommand(k,v){\n if(inSandbox()&&msCommand(k,v))return true;")
        rep("if(p.k==='rh')body+=num('Target °C','hot',p.hot,1,750);","if(p.k==='rh')body+=num('Target °C','hot',p.hot,1,750)+studio.msInspector(p);")
        rep("return {S,rtInspector,moveLift,","return {S,msInspector,rtInspector,moveLift,")
        rep("if(k.startsWith('rt.'))", "if(k.startsWith('ms.')){msEdit(k.slice(3),v);return}if(k.startsWith('rt.'))")
    if name=='assembly-world.js':
        rep('function thermalWorks(p,g){',read('msr_art.js')+'\nfunction thermalWorks(p,g){')
        rep('else thermalWorks(p,group);',"""else if(p.k==='rh'&&p.msr)msArt(p,group,inspection?.section&&inspection.id===p.id);
 else thermalWorks(p,group);""")
        rep("}else if(p.k==='rh'&&a){",read('msr_flow.js')+"}else if(p.k==='rh'&&a){")
