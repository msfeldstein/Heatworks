// A paired inter-unit utility loop supplies local condenser circuits from
// connected basins. These transfer pumps are additional to the unit skids.
// Short local loops and their controls remain installed for isolated trials.
function validHeader(h){
 if(h===undefined)return true;
 if(!h||!Array.isArray(h.nodes)||!Array.isArray(h.lines)||h.nodes.length>120||h.lines.length>240||
    !Number.isSafeInteger(h.next)||h.next<1||h.next>1e7)return false;
 const ids=new Set(),attached=new Set(),num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 for(const n of h.nodes){
  if(!n||!Number.isInteger(n.id)||n.id<1||n.id>=h.next||ids.has(n.id)||!['tower','return','tee','wye','header','tank','user'].includes(n.kind))return false;
  ids.add(n.id);
  if(['tower','return'].includes(n.kind)){
   const address=n.kind+'.'+n.unit+'.'+n.part;
   if(!Number.isSafeInteger(n.unit)||!Number.isSafeInteger(n.part)||attached.has(address))return false;
   attached.add(address)
  }else if(!num(n.x,estate.west,estate.east)||!num(n.z,estate.north,estate.south)||!num(n.y,-18,100))return false;
  if(!num(n.capacity,0,500)||!num(n.temp,0,90)||!num(n.pressure,1,5000))return false
 }
 for(const e of h.lines){
  if(!e||!Number.isInteger(e.id)||e.id<1||e.id>=h.next||ids.has(e.id)||!ids.has(e.a)||!ids.has(e.b)||e.a===e.b||
     !num(e.mm,50,7500)||!Number.isInteger(e.n)||!num(e.n,1,24)||!num(e.open,0,1)||!num(e.head,0,3000)||
     !num(e.ref,1,500000)||!num(e.eta,.1,1)||!num(e.level,-18,120)||typeof e.check!=='boolean'||!num(e.k,0,500))return false;
  ids.add(e.id)
 }
 return h.lines.every(e=>h.nodes.some(n=>n.id===e.a)&&h.nodes.some(n=>n.id===e.b))
}
function utilityDatum(n,rows,hot=false){
 if(n.kind!=='tower'&&n.kind!=='return')return new T.Vector3(n.x,n.y,n.z+(hot?10:0));
 const row=rows.find(r=>r.id===n.unit),p=row?.unit.parts.find(q=>q.id===n.part);
 if(!p||(n.kind==='tower'?p.k!=='wet':p.k!=='cond'))return null;
 const face=sockets(p,row.unit.cfg.qty,false).find(s=>s.key===(n.kind==='tower'?(hot?'hot':'k'):(hot?'ret':'c')));
 return face?socketLoc(p,face):null
}
function utilityRack(h,n){
 const links=h.lines.filter(l=>l.a===n.id||l.b===n.id);
 const sizes=links.map(l=>Math.min(15,l.mm*.001*Math.sqrt(l.n))+.95);
 const length=Math.max(6,sizes.reduce((s,v)=>s+v,0)+1.4);
 const places=new Map();
 let x=-length/2+.7;
 links.forEach((l,i)=>{places.set(l.id,x+sizes[i]/2);x+=sizes[i]});
 return {length,places,width:Math.max(2.2,...sizes.map(w=>w-.4))}
}
function utilityEnds(h,rows,n,e,base,hot){
 const p=base.clone(),tail=base.clone();
 if(n.kind==='header'){
  const rack=utilityRack(h,n);
  p.x+=rack.places.get(e.id);tail.copy(p);tail.z+=(hot?1:-1)*(rack.width/2+3.4);
 }else if(n.unit){
  const row=rows.find(r=>r.id===n.unit),part=row.unit.parts.find(t=>t.id===n.part);
  const face=sockets(part,row.unit.cfg.qty,false).find(s=>s.key===(n.kind==='tower'?(hot?'hot':'k'):(hot?'ret':'c')));
  tail.addScaledVector(direction(part,face),Math.max(4,e.mm*.0025));
 }
 return [p,tail]
}
function utilityPipe(h,rows,a,b,e,hot=false){
 const [p,u]=utilityEnds(h,rows,a,e,hot?a.back:a.pos,hot),[q,v]=utilityEnds(h,rows,b,e,hot?b.back:b.pos,hot);
 const offset=(e.mm*.001*Math.sqrt(e.n)+.9)*(hot?1:0),L=e.level+offset;
 return cleanBends([p,u,new T.Vector3(u.x,L,u.z),new T.Vector3(v.x,L,u.z),new T.Vector3(v.x,L,v.z),v,q])
}
function utilityNode(h,kind,x=0,z=0,y=2){
 const n={id:h.next++,kind,x,z,y,capacity:1,temp:23,pressure:101.325};
 h.nodes.push(n);return n
}
function utilityLink(h,a,b,flow,boost=false){
 const barrels=Math.max(1,Math.min(24,Math.ceil(flow/9)));
 const mm=clamp(Math.ceil(Math.sqrt(Math.max(.01,flow)*4/(Math.PI*2.1*barrels))*20)*50,150,7500);
 const edge={id:h.next++,a:a.id,b:b.id,mm,n:barrels,level:-10,head:boost?365:0,
   ref:Math.max(1,Math.min(500000,Math.round(flow*997))),eta:.86,k:5,check:boost,open:1};
 h.lines.push(edge);return edge
}
function utilityRating(unit){
 const source=unit.parts.find(p=>sources.includes(p.k));
 if(!source)return null;
 const cooler=unit.parts.find(p=>p.k==='wet'),cond=unit.parts.find(p=>p.k==='cond');
 if(!cooler||!cond)return null;
 const prior=model,heat=dispatchHeat;
 try{
  model=unit;dispatchHeat=1;
  const shot=calculate();
  if(!shot.solved||!shot.shell?.flow)return null;
  return {cooler,cond,flow:shot.shell.flow,duty:shot.shell.duty,temp:shot.shell.entering,nominal:shot.shell.heat}
 }finally{model=prior;dispatchHeat=heat;solution=calculate()}
}
function utilityReady(b){
 const h={next:1,nodes:[],lines:[]};
 const rows=unitEntries(b),feeds=[];
 for(const {unit,id} of rows){
  const rating=utilityRating(unit);
  if(!rating)continue;
  const {cooler,cond,flow,temp,nominal,duty}=rating;
  const a=Object.assign(utilityNode(h,'tower'),{unit:id,part:cooler.id,capacity:Math.min(500,Math.max(flow,nominal/41.8)),temp});
  const c=Object.assign(utilityNode(h,'return'),{unit:id,part:cond.id,capacity:Math.min(500,flow),temp});
  feeds.push({a,c,flow,condenser:cond})
 }
 if(!feeds.length)return h;
 const mean=k=>Math.round(feeds.reduce((s,t)=>s+t.condenser[k],0)/feeds.length);
 const hub=utilityNode(h,'header',clamp(mean('x')+42,estate.west+6,estate.east-6),clamp(mean('z')+39,estate.north+6,estate.south-6),1.2);
 for(const f of feeds){utilityLink(h,f.a,hub,f.flow,true);utilityLink(h,hub,f.c,f.flow)}
 return h
}
// Balanced pair. Solve supply-minus-return differential on a common
// atmospheric datum. The two branches at every station have equal mass.
// Boundary pressure includes tower lift. Both legs contribute friction.
function headerReading(h,rows){
 const issues=[],blocked=new Set(),bound=new Set(),ports=[],routes=[];
 let cost=0,pump=0,demand=0,duty=0,massError=0,heatError=0,inlet=0;
 const result=()=>({ok:!issues.length,error:issues[0],issues,cost,pump,bound,blocked,ports,routes,duty,demand,massError,heatError,
   standby:!demand,cold:demand?inlet/demand:NaN,warm:demand?(inlet+(duty+pump)/(4.18*.997))/demand:NaN});
 if(!validHeader(h)||!h?.nodes.length){issues.push('Add a manifold, a supply and a load.');return result()}
 const fluid={rho:997,mu:.00092,h:96.14};
 for(const n of h.nodes){
  const pos=utilityDatum(n,rows),back=utilityDatum(n,rows,true);
  const row=rows.find(t=>t.id===n.unit),r=row?.point||row?.value;
  const t={...n,pos,back,temp:r?.loop?.temp??n.temp};
  if(n.kind==='return')bound.add(n.unit);
  if(!pos)t.fault='Unresolved tie at node '+n.id+'. Reconnect or remove it.';
  else if(n.kind==='tower'&&row.out)t.off=true;
  if(!n.unit)cost+=n.kind==='header'?165000+utilityRack(h,n).length*8000:n.kind==='tank'?320000:38000;
  ports.push(t)
 }
 const index=new Map(ports.map(p=>[p.id,p]));
 for(const e of h.lines){
  const a=index.get(e.a),b=index.get(e.b);
  const cold=a.pos&&b.pos?utilityPipe(h,rows,a,b,e):[],warm=a.pos&&b.pos?utilityPipe(h,rows,a,b,e,true):[];
  const length=cold.length&&warm.length?polyLength(cold)+polyLength(warm):0;
  if(length<=.01&&!a.fault&&!b.fault)a.fault='Coincident endpoints on line '+e.id;
  const localized=[a,b].reduce((s,p)=>s+(p.kind==='wye'?.34:p.kind==='tee'?1.15:p.kind==='header'?.55:0),0);
  const amount=length*5000*(e.mm/2000)**.78*e.n+(e.head?85000+240*e.ref*e.head/(fluid.rho*e.eta):0);
  cost+=amount;routes.push({...e,open:a.off||b.off?0:e.open,length,k:e.k+2*localized,cold,warm,amount})
 }
 const pending=new Set(index.keys());
 while(pending.size){
  const group=new Set([pending.values().next().value]);
  for(const id of group){
   pending.delete(id);
   for(const e of routes)if(e.open&&[e.a,e.b].includes(id))group.add(e.a===id?e.b:e.a)
  }
  const members=[...group].map(id=>index.get(id)),lines=routes.filter(e=>e.open&&group.has(e.a));
  let q=0,load=0;
  const errors=members.map(t=>t.fault).filter(Boolean);
  const nodes=members.map(t=>{
   const p={id:t.id,y:0,minP:-5000};
   if(t.kind==='tower'||t.kind==='tank'){
    p.fixed=t.pressure-(t.kind==='tower'&&t.pos?fluid.rho*.00980665*(t.back.y-t.pos.y):0);
    p.h=4.18*t.temp;p.noReturn=true;p.maxSupply=t.capacity*fluid.rho;
   }else if(t.kind==='return'||t.kind==='user'){
    const row=rows.find(r=>r.id===t.unit),r=row?.point||row?.value;
    const on=row&&(row.on??(row.include&&r?.ready));
    const take=t.kind==='user'?t.capacity:on?(r?.loop?.flow??t.capacity):0;
    p.inject=-take*fluid.rho;q+=take;
    if(take)p.minP=t.pressure;
    load+=take?(t.kind==='user'?take*41.8:r?.loop?.duty??take*41.8):0
   }
   return p
  });
  if(q&&!errors.length){
   const mix=solveHeaders(nodes,lines,fluid);
   if(!mix.readings)errors.push('Node '+members[0].id+' · '+mix.error);
   else{
    errors.push(...mix.faults.map(msg=>msg.replace('absolute pressure','transfer head')));
    let feed=0;
    for(const [i,p] of members.entries()){
     p.reading=mix.readings[i];
     const v=p.reading.external/fluid.rho;
     if(v>0)feed+=v*p.temp;
     if(p.kind==='return'&&v<0&&Math.abs(p.reading.h/4.18-p.temp)>1.2)
       errors.push('Temperature mismatch at unit '+p.unit+'. Check source weather.')
    }
    for(const [i,r] of lines.entries()){
     r.reading=mix.flows[i];
     if(r.reading.u>4.6)errors.push('Velocity above game limit on line '+r.id)
    }
    if(!errors.length){
     pump+=mix.work/1000;inlet+=feed;duty+=load;demand+=q;
     massError=Math.max(massError,mix.residual);heatError=Math.max(heatError,Math.abs(mix.residualKW))
    }
   }
  }
  if(errors.length){
   for(const m of members){m.issue=errors[0];if(m.kind==='return')blocked.add(m.unit)}
   issues.push(...errors);
   for(const r of lines)r.issue=errors[0]
  }
 }
 return result()
}
function loopPoint(result){
 if(!result?.shell?.flow)return null;
 const a=result.shell;return {flow:a.flow,duty:a.duty,temp:a.entering}
}

// Recover the transfer load by re-solving at feasible dispatch points.
// If a header trips, also evaluate the healthy substation on its own.
function utilityMatch(sim,options){
 let failed=false,target=sim.demand,best=null,visited=0,groups=options;
 const trial={...sim,rows:sim.rows.map(r=>({...r})),series:[]};
 const score=(a,b)=>{
  if(!b)return true;
  if(a.feasible!==b.feasible)return a.feasible;
  if(!a.feasible)return a.net>b.net;
  const excess=t=>Math.max(0,t.net-sim.demand-Math.max(.5,.005*sim.demand));
  return Math.abs(excess(a)-excess(b))>.0001?excess(a)<excess(b):a[sim.measure]<b[sim.measure]
 };
 for(let pass=0;pass<6;pass++){
  const plan=fleetMatch(groups,target,sim.measure,1950,sim.waterCap);
  if(plan.conflict)return best||plan;
  visited+=plan.visited;
  const forecast=plan.net;
  const t=fleetApply(trial,plan);
  if(score(plan,best))best=plan;
  const blocked=trial.servicesAtSite.trip;
  if(blocked.size){
   failed=true;
   const next=groups.map((opts,i)=>blocked.has(sim.rows[i].id)&&opts.includes(fleetZero)?[fleetZero]:opts);
   if(!next.some((o,i)=>o.length!==groups[i].length))break;
   groups=next;target=sim.demand;continue
  }
  if(plan.feasible||forecast<target-1e-7)break;
  target=forecast+Math.max(.001,sim.demand-t.net)
 }
 if(failed&&best&&!best.feasible){
  const recovered=utilityRestore(sim,options,best,score);
  best=recovered.best;visited+=recovered.visited
 }
 return {...best,visited,bandEnd:sim.demand+Math.max(.5,sim.demand*.005),reduced:true}
}
// Discrete restoration search after a network trip. Use the exact cached
// unit points and re-solve the connected circuits for each proposal.
function utilityRestore(sim,options,best,score){
 const order=options.map((a,i)=>[i,Math.max(...a.map(p=>p.net))]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
 const rows=sim.rows.map(r=>({...r})),seen=new Set();
 const budget=Math.max(90,Math.min(1100,14000/Math.max(1,sim.stationGrid?.nodes.length||0,sim.headers?.nodes.length||0)));
 let visited=0;
 const evaluate=picks=>{
  const key=picks.map(p=>p.pct).join('/');
  if(visited>=budget||seen.has(key))return;
  seen.add(key);
  const m={net:0,cost:0,heat:0,makeup:0,levels:picks.map(p=>p.pct)};
  for(const [i,p] of picks.entries()){
   const row=rows[i];row.point=p.net?p:row.cache.get((sim.weather>=0?sim.weather:row.unit.cfg.weather)*1000+100)||p;
   row.on=!!(p.net&&!row.out);
   for(const k of ['net','cost','heat','makeup'])m[k]+=p[k]
  }
  if(m.makeup>(sim.waterCap??Infinity)+1e-8)return;
  visited++;
  const {network,ac,trip}=stationServices(sim,rows);
  if(trip.size||ac?.offline)return;
  m.net-=(network?.pump||0)+(ac?.loss||0)+(ac?.load||0);
  m.feasible=m.net>=sim.demand-1e-8;
  if(score(m,best))best=m
 };
 const pick=()=>options.map((opts,i)=>opts.find(p=>p.pct===best.levels[i])||opts[0]);
 evaluate(options.map(opts=>opts[0]));
 for(let j=0;j<2;j++){
  const before=best;
  for(const i of order){
   const choices=pick();
   for(const p of options[i]){choices[i]=p;evaluate(choices)}
  }
  if(best===before||visited>=budget)break
 }
 // Shift load between two blocks. This can meet a cap inside the gap
 // between a stopped machine and its lowest operating point.
 for(const i of order)for(const k of order)if(k!==i&&visited<budget){
  const picks=pick(),total=picks[i].net+picks[k].net;
  const target=total+(sim.demand-best.net);
  for(const p of options[i]){
   if(visited>=budget)break;
   picks[i]=p;
   for(const aim of [target,total]){
    const n=options[k].findIndex(v=>v.net+p.net>=aim);
    for(const index of n<0?[options[k].length-1]:[n,n-1])if(index>=0){picks[k]=options[k][index];evaluate(picks)}
   }
  }
 }
 return {best,visited}
}
