// Station network begins downstream of the local unit's existing losses.
// Partial networks allowed. An unbound unit retains its independent export.
function validAC(g){
 if(g===undefined)return true;
 const num=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
 if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length>72||g.edges.length>160||
 !Number.isSafeInteger(g.next)||!num(g.next,1,1e7))return false;
 const used=new Set(),unit=new Set(),nodes=new Set();
 for(const t of [...g.nodes,...g.edges]){
  if(!t||!Number.isInteger(t.id)||!num(t.id,1,g.next-1)||used.has(t.id))return false;
  used.add(t.id)
 }
 for(const n of g.nodes){
  if(!['unit','bus','grid','load','motor'].includes(n.kind)||!num(n.kv,2,800)||!num(n.rate,.1,25000)||
   !num(n.mw,0,5000)||!num(n.mvar,-5000,5000)||!num(n.ref,.85,1.15)||
   !num(n.x,estate.west,estate.east)||!num(n.z,estate.north,estate.south))return false;
  if(n.kind==='unit'||n.kind==='motor'){
   const k=n.kind==='motor'?0:n.unit;
   if(unit.has(k)||!Number.isSafeInteger(k)||k<0||n.kind==='unit'&&!k)return false;
   unit.add(k)
  }
  nodes.add(n.id)
 }
 for(const e of g.edges){
  if(!nodes.has(e.a)||!nodes.has(e.b)||e.a===e.b||typeof e.closed!=='boolean'||typeof e.xf!=='boolean'||
  !num(e.r,.0001,3)||!num(e.x,.0001,4)||!num(e.tap,.8,1.2)||!num(e.rate,.1,20000)||
  !Number.isInteger(e.copies)||!num(e.copies,1,12)||!num(e.amps,10,12000)||!num(e.zpct,1,35)||!num(e.copper,.01,5))return false
 }
 return true
}
function acSource(row){
 const bays=row.unit.parts.filter(p=>p.k==='bay');
 const p=bays[0]||row.unit.parts.find(p=>generatorKinds.includes(p.k));
 const levels=[...new Set(bays.map(o=>busKV[powerSpec(o).voltage]))];
 if(!p)return null;
 return {x:p.x,y:p.y+(p.k==='bay'?13.8:5),z:p.z,kv:levels[0]||230,mixed:levels.length>1}
}
function acNode(g,kind,x,z,row=null){
 const n={id:g.next++,kind,x:clamp(Math.round(x),estate.west,estate.east),z:clamp(Math.round(z),estate.north,estate.south),
   kv:row?acSource(row)?.kv||230:230,rate:2400,mw:kind==='load'?5:0,mvar:kind==='load'?1:0,ref:1};
 if(row)n.unit=row.id;
 g.nodes.push(n);return n
}
function acEdge(g,a,b){
 const e={id:g.next++,a:a.id,b:b.id,closed:true,xf:a.kv!==b.kv,tap:1,rate:1800,copies:1,amps:4200,r:.052,x:.331,zpct:9,copper:.34};
 g.edges.push(e);return e
}
function acLayout(b){
 const g={next:1,nodes:[],edges:[]};
 const rows=unitEntries(b).filter(acSource);
 if(!rows.length)return g;
 const mean=k=>rows.reduce((v,r)=>v+acSource(r)[k],0)/rows.length;
 const east=clamp(mean('x')+75,estate.west+75,estate.east-90),south=clamp(mean('z')+110,estate.north+35,estate.south-80);
 const bus=acNode(g,'bus',east,south),ref=acNode(g,'grid',east+60,south);
 for(const row of rows){
  const n=acNode(g,'unit',0,0,row);
  acEdge(g,n,bus)
 }
 const main=acEdge(g,bus,ref);main.copies=2;
 if(b.headers)acEdge(g,bus,acNode(g,'motor',east,south+35));
 return g
}
function acPosition(n,rows){
 if(n.kind!=='unit')return new T.Vector3(n.x,n.kind==='grid'?15:n.kind==='bus'?10:5,n.z);
 const row=rows.find(r=>r.id===n.unit),p=row&&acSource(row);
 return p?new T.Vector3(p.x,p.y,p.z):null
}
function acPath(a,b){
 const A=a.clone(),B=b.clone(),u=A.clone(),v=B.clone();
 u.y=v.y=-2;
 return [A,u,v,B]
}
function acConfiguration(g,rows){
 const nodes=g.nodes.map(n=>({...n,pos:acPosition(n,rows)})),index=new Map(nodes.map(n=>[n.id,n]));
 let cost=nodes.reduce((v,n)=>v+({bus:410000,grid:1350000,load:80000,motor:115000,unit:140000})[n.kind],0);
 const edges=g.edges.map(e=>{
  const a=index.get(e.a),b=index.get(e.b);
  const pts=a.pos&&b.pos?acPath(a.pos,b.pos):[],km=pts.length?polyLength(pts)*.001:0;
  const R=e.r*km/a.kv**2,X=e.x*km/a.kv**2;
  const xR=e.xf?e.copper*.01/e.rate:0;
  const xX=e.xf?Math.sqrt(Math.max(0,(e.zpct*.01/e.rate)**2-xR*xR)):0;
  const amount=e.copies*(km*1.45e6*(a.kv/230)**.56+185000+(e.xf?26000*e.rate:0));
  cost+=amount;
  return {...e,km,pts,amount,impedance:{id:e.id,a:e.a,b:e.b,r:(R+xR)/e.copies,x:(X+xX)/e.copies,tap:e.xf?e.tap:1}}
 });
 return {nodes,index,edges,cost}
}
function acReading(g,rows,cooling=null){
 const {nodes,index,edges,cost}=acConfiguration(g,rows);
 const pending=new Set(index.keys()),blocked=new Set(),issues=[],islands=[],gridIds=new Set();
 const hasMotor=nodes.some(n=>n.kind==='motor');
 let load=0,loss=0,exported=0,generated=0,residual=0,motorTrip=false,motors=0,offline=0;
 for(const n of nodes){
  n.p=0;n.q=0;
  if(n.kind==='grid')n.fixed=n.ref;
  if(n.kind==='unit'){
   const row=rows.find(r=>r.id===n.unit),source=row&&acSource(row);
   const r=row?.point||row?.value;
   if(!source)n.fault='Unit '+n.unit+' has no delivery terminal.';
   else if(source.mixed)n.fault='Mixed export voltages at unit '+n.unit+'. Provide one voltage class.';
   else if(row.unit.parts.some(p=>p.k==='bay')&&source.kv!==n.kv)n.fault='Unit '+n.unit+' requires '+source.kv+' kV.';
   if(row?.on&&r){
    const share=!hasMotor&&cooling?.bound.has(n.unit)&&cooling.demand?(r.loop?.flow||0)/cooling.demand:0;
    n.p=r.net-share*(cooling?.pump||0);n.q=n.mvar;
    if(Math.hypot(n.p,n.q)>n.rate)n.fault='Unit terminal '+n.id+' exceeds MVA.'
   }
  }else if(n.kind==='load'||n.kind==='motor'){
   n.p=-(n.kind==='motor'?(cooling?.pump||0):n.mw);n.q=n.kind==='motor'&&n.p===0?0:-n.mvar;
   if(Math.hypot(n.p,n.q)>n.rate)n.fault='Auxiliary '+n.id+' exceeds MVA.'
  }else if(n.kind==='bus')n.q=n.mvar
 }
 while(pending.size){
  const part=new Set([pending.values().next().value]);
  for(const id of part){
   pending.delete(id);
   for(const e of edges)if(e.closed&&(e.a===id||e.b===id))part.add(e.a===id?e.b:e.a)
  }
  const members=[...part].map(id=>index.get(id)),lines=edges.filter(e=>e.closed&&part.has(e.a));
  const faults=members.flatMap(n=>n.fault?[n.fault]:[]);
  const island={ids:[...part],faults,loss:0,exported:0,load:0,generated:0,iterations:0};
  islands.push(island);
  if(!members.some(n=>n.kind==='grid'))faults.push('Island at '+members[0].id+' has no grid tie.');
  for(const e of lines){
   if(!e.xf&&index.get(e.a).kv!==index.get(e.b).kv)faults.push('Voltage mismatch on feeder '+e.id+'. Add a transformer.');
   if(e.xf&&e.copper>=e.zpct)faults.push('Transformer '+e.id+' resistance must be below impedance.');
   if(!e.km)faults.push('Feeder '+e.id+' needs two terminals.')
  }
  if(!faults.length){
   const solution=acFlow(members,lines.map(e=>e.impedance));
   if(!solution.ok)faults.push(solution.error);
   else{
    island.iterations=solution.iterations;residual=Math.max(residual,solution.residual);
    for(const [i,n] of members.entries()){
     const m=n.meter=solution.meters[i];
     if(m.pu<.9||m.pu>1.1)faults.push('Bus '+n.id+' outside 90–110% voltage.');
     if(n.kind==='grid'){
      island.exported-=m.p;
      if(Math.hypot(m.p,m.q)>n.rate+1e-6)faults.push('Grid tie '+n.id+' exceeds MVA.')
     }
     if(n.kind==='unit')island.generated+=n.p;
     if(n.kind==='load'||n.kind==='motor')island.load-=n.p;
     n.in=0;n.out=0
    }
    for(const [i,e] of lines.entries()){
     const f=e.meter=solution.flows[i],a=index.get(e.a),b=index.get(e.b);
     f.amps=1000*f.ampsPU/(Math.sqrt(3)*a.kv*e.copies*e.impedance.tap);
     f.mva=Math.max(Math.hypot(f.p,f.q),Math.hypot(f.toP,f.toQ));
     f.load=Math.max(f.amps/e.amps,f.mva/(e.rate*e.copies));
     if(f.load>1+1e-8)faults.push('Feeder '+e.id+' overloaded at '+Math.round(100*f.load)+'%.');
     a[f.p>=0?'out':'in']+=Math.hypot(f.p,f.q);
     b[f.toP>=0?'in':'out']+=Math.hypot(f.toP,f.toQ);
     island.loss+=f.loss
    }
    for(const n of members)if(n.kind==='bus'&&Math.max(n.in,n.out)>n.rate+1e-6)faults.push('Bus '+n.id+' exceeds through rating.');
    if(Math.abs(island.generated-island.load-island.loss-island.exported)>1e-4)faults.push('AC power conservation failed.')
   }
  }
  if(faults.length){
   issues.push(...faults);
   for(const n of members){
    n.issue=faults[0];
    if(n.kind==='unit')blocked.add(n.unit);
    if(n.kind==='load')offline+=n.mw;
    if(n.kind==='motor')motorTrip=true
   }
   for(const e of lines)e.issue=faults[0]
  }else{
   loss+=island.loss;exported+=island.exported;generated+=island.generated;
   for(const n of members){
    if(n.kind==='unit')gridIds.add(n.unit);
    if(n.kind==='load')load+=n.mw;
    if(n.kind==='motor')motors-=n.p
   }
  }
 }
 if(!nodes.length)issues.push('Add buses and a utility reference.');
 return {nodes,edges,cost,ok:!issues.length,error:issues[0],issues,blocked,gridIds,motorTrip,motors,offline,loss,exported,generated,load,residual,islands}
}
// Electrical islands and hydraulic groups may share only a subset of units.
// A trip is latched during this evaluation. Shed demand, solve the other
// groups again, and keep the original fault and pre-trip meters for diagnosis.
function stationServices(design,rows){
 const view=rows.map(row=>({...row,on:row.on??(row.include&&row.value.ready)}));
 const trip=new Map(),alarms=new Set(),attempts=[];
 let network=null,ac=null,motorLost=false,initialAC=null,initialCW=null;
 for(let pass=0;pass<=rows.length+1;pass++){
  let changed=false;
  const hold=(id,reason)=>{
   const row=view.find(r=>r.id===id);
   if(row?.on){row.on=false;trip.set(id,reason);changed=true}
  };
  network=design.headers?headerReading(design.headers,view):null;
  if(network){
   initialCW??=network;
   for(const m of network.issues)alarms.add(m);
   for(const id of network.blocked)hold(id,network.ports.find(n=>n.kind==='return'&&n.unit===id)?.issue||network.error)
  }
  ac=design.stationGrid?acReading(design.stationGrid,view,network):null;
  if(ac){
   initialAC??=ac;
   for(const m of ac.issues)alarms.add(m);
   for(const id of ac.blocked)hold(id,ac.nodes.find(n=>n.unit===id)?.issue||ac.error);
   if(network&&ac.motorTrip){
    motorLost=true;
    for(const id of network.bound)hold(id,'Cooling motor supply lost.');
    if(network.pump>0)network={...network,pump:0,duty:0,demand:0,cold:NaN,warm:NaN,standby:true,ok:false,error:'Cooling motor supply lost.'}
   }
  }
  attempts.push({ac,network});
  if(!changed)break
 }
 if(network&&initialCW&&!initialCW.ok){
  network={...network,ok:false,error:initialCW.error,issues:[...new Set([...initialCW.issues,...network.issues])],
   blocked:new Set([...initialCW.blocked,...network.blocked]),
   ports:network.ports.map((n,i)=>initialCW.ports[i]?.issue?initialCW.ports[i]:n),
   routes:network.routes.map((n,i)=>initialCW.routes[i]?.issue?initialCW.routes[i]:n)}
 }
 if(ac&&initialAC&&!initialAC.ok){
  ac={...ac,ok:false,error:initialAC.error,issues:[...new Set([...initialAC.issues,...ac.issues])],
   blocked:new Set([...initialAC.blocked,...ac.blocked]),
   nodes:ac.nodes.map((n,i)=>initialAC.nodes[i]?.issue?initialAC.nodes[i]:n),
   edges:ac.edges.map((n,i)=>initialAC.edges[i]?.issue?initialAC.edges[i]:n)}
 }
 return {network,ac,trip,alarms:[...alarms],motorLost,passes:attempts.length}
}
