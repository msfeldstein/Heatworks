def install_split(name,rep,source):
    if name=='assembly-model.js':
        rep(' const length=Math.round(2*model.links.reduce',' const spans=new Map();\n const length=Math.round(2*model.links.reduce')
        rep('sum+(isShaft(l)?0:route(l).len)','sum+(isShaft(l)?0:installedLength(l,route(l),spans))')
        rep('const spare=v=>',source('exhaust.js')+'const spare=v=>acceptBranch(v)||')
        rep(' const ix=new Map(),seen=new Set(),int=', ' const ix=new Map(),seen=new Map(),int=')
        rep("  if(p.k==='gen'&&(!int", """  if(p.lpWeight!==undefined&&!(Number.isFinite(p.lpWeight)&&p.lpWeight>0&&p.lpWeight<=100))return false;
  if(p.k==='gen'&&(!int""")
        rep('if(seen.has(key))return false;seen.add(key)',"""const multi=canRepeat(v,l,id=>b.parts.find(q=>q.id===id));
   if(seen.has(key)&&(!multi||!seen.get(key)))return false;
   seen.set(key,multi)""")
        rep("     const link=getLink(p,key);", """     if(path===steam&&key==='s'&&used(p.id,key).length>1){
      const bank=terminalBank(p,b,i,owner,fail);
      if(bank){unit.parallel=bank;path.push(bank[0])}
      return
     }
     const link=getLink(p,key);""")
        rep("   if(!unit.t.length||", """   if(unit.parallel){
    const last=unit.t.length-1;
    unit.parallel.forEach((lp,slot)=>assign.set(lp.id,[i,1,last,slot]));
    unit.blades[last]=[]
   }
   if(!unit.t.length||""")
        rep("game.wire(routeIndex);","game.wire(routeIndex);if(!registerExhaust(units,fail))return result;")
        rep("  fail(issue7().join(' · '),find(part?.[0]));", """  const bad=units[b]?.parallel?.[bm8(b,7,-1,0)-1];
  fail((bad?title(bad)+' · ':'')+issue7().join(' · '),bad||find(part?.[0]));""")
        rep('return sum+bm8(b,1,i,1)*','return sum+sectionMetric(result.assign.get(p.id),1)*')
        rep("const hood=a.k==='lp'&&b.k==='cond',crossover=a.k==='ip'&&b.k==='lp';","const hood=a.k==='lp'&&b.k==='cond',crossover=splitFeed(a)&&b.k==='lp'&&(a.k==='ip'||lpPeers(a).length>1);")
        rep(" if(hood&&u.y<0&&q.y<p.y&&Math.hypot", """ if(hood&&u.y<0&&q.y<p.y&&feeding(a)&&lpPeers(feeding(a)).length>1){
  const mid=(q.y+p.y)/2,top=p.clone().setY(mid),base=q.clone().setY(mid);
  if(Math.hypot(p.x-q.x,p.z-q.z)>.01)return finish([p,top,base,q])
 }
 if(hood&&u.y<0&&q.y<p.y&&Math.hypot""")
    if name=='assembly.js':
        rep("(next[1]!=='b'&&l[0]===next[0]&&l[1]===next[1])||(next[3]!=='h'&&l[2]===next[2]&&l[3]===next[3])", "!keepSocket(l,next,true)||!keepSocket(l,next,false)")
        rep("f=col=>bm8(b,type,index,col)", "f=col=>sectionMetric(a,col)")
        rep("   if(p.k==='gen'){\n    const m=solution", "   if(p.k==='lp'||splitFeed(p))body+=lpPanel(p);\n   if(p.k==='gen'){\n    const m=solution")
        rep("  if(k==='focus'){aim(p);return}", """  if(k==='equalLP'&&p){edit(()=>{for(const q of lpPeers(feeding(p)||p))delete q.lpWeight},'Equal LP flow shares',true);return}
  if(k==='addLP'&&p){addParallelLP(p);return}
  if(k==='focus'){aim(p);return}""")
        rep("if(k.startsWith('share'))c.shares", "if(k==='lpPercent')setPortion(p,+v.value);else if(k.startsWith('share'))c.shares")
        rep('<button id="twin9">Twin turbines</button>', '<button id="header9">One HP → two LPs</button><button id="twin9">Twin turbines</button>')
        rep("$('twin9').onclick=()=>replace(twin9());", "$('twin9').onclick=()=>replace(twin9());$('header9').onclick=()=>replace(splitExample());")
        rep("A new connection replaces the old one on a single-use port.", "For parallel LPs, reuse one HP, IP or reheater outlet and route each LP to the same condenser inlet. A new connection replaces the old one on single-use ports.")
        rep("dialog9('Copy to site','<p>The site receives the thermodynamic design, including all trains, heaters and blade pairs.", """dialog9('Copy to site',(solution.units.some(t=>t.parallel)?'<p>Each shared LP header converts to a single equivalent casing at the current pressure. Individual LP shares, blade rows and equipment charges stay in the outdoor assembly.</p>':'')+'<p>The site receives the cycle design.""")
        rep('const draft=send?solution.draft:entry;', 'const draft=send?equivalentSite(solution):entry;')
