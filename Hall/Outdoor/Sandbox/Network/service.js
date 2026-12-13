// Keep the unit solver as the rating and cost basis. Each changed
// extraction affects the remaining shaft work, feed lift and heat sink.
function pxStation(g,rows){
 const result=pxRead(g,rows),metrics=new Map(),groups=[];
 const ids=new Set(result.connected);
 for(const id of ids){
  const group=new Set([id]);
  for(const u of group){
   ids.delete(u);
   for(const e of result.edges)if(e.open){
    const a=result.index.get(e.a).unit,b=result.index.get(e.b).unit;
    if(a===u)group.add(b);if(b===u)group.add(a)
   }
  }
  groups.push(group)
 }
 const fault=(id,msg)=>{
  if(!result.issues.includes(msg))result.issues.push(msg);
  result.blocked.set(id,msg)
 };
 for(const id of result.connected){
  const row=rows.find(r=>r.id===id),point=row?.point||row?.value,basis=point?.basis;
  if(!basis||result.blocked.has(id))continue;
  const nodes=result.nodes.filter(n=>n.unit===id),local=nodes.filter(n=>n.part);
  const linked=new Set(local.map(n=>n.part));
  if(row.unit.parts.some(p=>pxClass(p.k)&&!linked.has(p.id)))fault(id,'Unit '+id+' · equipment changed. Reimport the local cycle.');
  const shaft=new Map();
  let gross=basis.top,aux=basis.aux-basis.pump,heatMW=0,heatSales=0,pumping=0,duty=0;
  for(const n of nodes){
   if(n.parked)continue;
   if(n.kind==='expand'){
    const gen=basis.generator[n.part];
    const mw=n.shaft*(gen?.eta??.985);
    gross+=mw;
    if(gen){
     const q=(shaft.get(gen.id)||0)+mw;shaft.set(gen.id,q);
     if(q>gen.rating+.0001)fault(id,'Generator '+gen.id+' above rating on unit '+id+'.')
    }
   }
   pumping+=n.pumping/.96+(n.drive||0);
   if(n.kind==='cond')duty+=n.mw;
   if(n.kind==='process'||n.kind==='district'){heatMW+=n.mw;heatSales+=n.mw*n.price}
  }
  if(!(duty>=0)||!linked.size)fault(id,'Unit '+id+' · missing process equipment.');
  const idleCooling=duty>0?0:basis.circulation+basis.fan;
  aux+=pumping-idleCooling;
  const net=gross-aux;
  if(!(Number.isFinite(net)&&net>0))fault(id,'Unit '+id+' cannot supply its local auxiliaries.');
  const makeup=basis.reject>0?basis.makeup*duty/basis.reject:basis.makeup;
  const loop=point.loop?{...point.loop,duty,flow:duty>0?point.loop.flow:0}:null;
  const delta=point.net/net;
  metrics.set(id,{...point,gross,net,aux,heatMW,heatSales,loop,makeup,pumping,duty,idleCooling,eff:100*net/point.heat,
   useful:100*(net+heatMW)/point.heat,lcoe:point.lcoe*delta})
 }
 for(const group of groups){
  const reason=[...group].map(u=>result.blocked.get(u)).find(Boolean);
  if(reason)for(const id of group)result.blocked.set(id,reason)
 }
 return {...result,ok:!result.issues.length,error:result.issues[0],metrics,unitGroups:groups}
}
function pxPrepare(design,rows,view){
 const cycle=design.processNet?pxStation(design.processNet,view):null;
 if(!cycle)return null;
 for(const r of view){
  const point=cycle.metrics.get(r.id);if(!point)continue;
  if(r.point)r.point=point;else r.value=point
 }
 return cycle
}
function pxTrips(cycle,view,hold){
 if(!cycle)return;
 for(const ids of cycle.unitGroups){
  const reason=[...ids].map(id=>cycle.blocked.get(id)).find(Boolean);
  const off=[...ids].find(id=>!view.find(r=>r.id===id)?.on);
  if(reason||off)for(const id of ids)hold(id,reason||'Steam circuit depends on offline unit '+off+'.')
 }
}
function pxPlan(b,id){
 return fleetScope(()=>{
  const g=clone(b.processNet||pxEmpty()),r=unitEntries(b).find(t=>t.id===id);
  if(!r)throw Error('Unknown unit');
  const m=trialReading(r.unit,r.unit.cfg.weather,100);r.value={...m,basis:pxCapture(r.unit,solution)};
  return pxImport(g,r)
 })
}
function pxJoin(g,rows,kind){
 const units=[...new Set(g.nodes.filter(n=>n.kind==='boiler').map(n=>n.unit))];
 if(units.length<2)throw Error('Import at least two cycles.');
 const nodes=units.map(id=>g.nodes.find(n=>n.unit===id&&n.kind===(kind==='steam'?'boiler':'cond')));
 const pts=nodes.map(n=>pxPosition(n,rows));
 if(pts.some(p=>!p))throw Error('Replace unresolved terminals.');
 const mean=k=>Math.round(pts.reduce((v,p)=>v+p[k],0)/pts.length);
 const hub=pxNode(g,kind,units[0],clamp(mean('x')+15,estate.west,estate.east),clamp(mean('z')+27,estate.north,estate.south),kind==='steam'?15:3);
 for(const a of nodes){
  const outgoing=g.edges.filter(e=>e.a===a.id&&e.port==='main');
  if(outgoing.length!==1)throw Error('Choose a single outlet per unit for automatic joining. Use individual connections for branched sources.');
  const e=outgoing[0],b=g.nodes.find(n=>n.id===e.b);
  const pre=pxEdge(g,a,hub),post=pxEdge(g,hub,b);
  for(const t of [pre,post]){
   t.mm=Math.max(e.mm,kind==='steam'?1250:900);t.count=Math.max(2,e.count);
   t.level=hub.y;t.mode='free';t.ratio=e.ratio
  }
  g.edges.splice(g.edges.indexOf(e),1)
 }
 // With both forward and return headers common, the turbine allocation
 // is a degree of freedom. Start it at the imported boiler split.
 if(g.nodes.some(n=>n.kind==='water')&&g.nodes.some(n=>n.kind==='steam')){
  const common=g.nodes.find(n=>n.kind==='steam');
  for(const e of g.edges)if(e.a===common.id)e.mode='split'
 }
 return hub
}

// Divert the exhaust, all drain returns and the corresponding hotwell
// connection together. Original legs remain identified and isolated.
function pxCondenserTie(g,receiver,other){
 if(receiver?.kind!=='cond'||!other||other.kind!=='cond'||receiver===other)throw Error('Choose two different condensers.');
 const old=g.edges.filter(e=>e.open&&(e.a===other.id||e.b===other.id));
 if(!old.some(e=>e.a===other.id)||!old.some(e=>e.b===other.id))throw Error('That condenser is already isolated or disconnected.');
 for(const e of old){
  const from=e.a===other.id?receiver:g.nodes.find(t=>t.id===e.a),to=e.b===other.id?receiver:g.nodes.find(t=>t.id===e.b);
  if(from.id===to.id)throw Error('Check the existing crossover lines.');
  const q=pxEdge(g,from,to,e.port,e.side);
  q.mode=e.mode;q.ratio=e.ratio;q.open=e.open;e.open=0;
  if(to.id===receiver.id&&e.port==='main'){
   q.mm=Math.max(3400,e.mm);q.count=Math.max(6,e.count);q.u=0;q.level=9
  }else{
   q.mm=Math.max(600,e.mm);q.count=Math.max(2,e.count);q.level=-4
  }
 }
}
