// Saturation and superheat come from the same in-game table as the unit
// solver. Invert entropy on h for expansion without the design trace.
function pxFluid(p,h=0,key=0){
 if(!Number.isFinite(p+h)||p<.05-1e-9||p>300||h< -10||h>5500)throw Error('State outside steam table · check pressure, temperature and losses.');
 p=Math.max(.05,p);
 const t=fluidPoint(i=>game.lineWater(p,h,key,i));
 if(!Number.isFinite(t.s+t.h+t.v)||!(t.v>0&&t.h>0))throw Error('Invalid water state at '+p.toFixed(3)+' bar.');
 return t
}
function pxExpand(w,p,eta){
 let lo=0,hi=w.h;
 if(!(p>0&&p<w.p))throw Error('Expansion requires falling pressure.');
 for(let j=0;j<38;j++){
  const h=(lo+hi)/2;
  if(game.lineWater(p,h,0,3)<w.s)lo=h;else hi=h
 }
 if(hi>=w.h-1e-6)throw Error('No available isentropic enthalpy drop.');
 return pxFluid(p,w.h-eta*(w.h-hi))
}
function pxOrder(nodes,edges,index){
 const ordered=[],done=new Set();
 for(const n of nodes){
  const at='N'+n.id+' · ';
  if(!n.block||!n.basis||!n.pos)throw Error(at+'Missing equipment or unsolved unit '+n.unit+'.');
  if(n.basis.heatUse>.0001)throw Error(at+'Remove the local process preset before adding station extractions.');
  n.feed=n.ins.filter(e=>e.side==='in');n.hot=n.ins.filter(e=>e.side==='hot');
  n.main=n.outs.filter(e=>e.port==='main');n.drain=n.outs.filter(e=>e.port==='drain');
  n.tap=n.outs.filter(e=>e.port==='tap');
  if(!n.feed.length||!n.main.length)throw Error(at+'Open end. Connect inlet and outlet or remove the device.');
  const hx=n.kind==='open'||n.kind==='closed';
  if(hx!==!!n.hot.length)throw Error(at+(!hx?'Hot port only applies to feed heaters.':'Connect the shell inlet to an extraction or drain.'));
  if((n.kind==='closed'||n.separate)!==!!n.drain.length)throw Error(at+'Check the drain return.');
  if(n.tap.length&&!['expand','steam','reheat','boiler','valve'].includes(n.kind))throw Error(at+'Choose a steam source for the extraction.');
  if(n.kind==='boiler'||n.kind==='cond'){ordered.push(n);done.add(n.id)}
 }
 if(!nodes.some(n=>n.kind==='boiler')||!nodes.some(n=>n.kind==='cond'))throw Error('A heat source and a condenser are required.');
 while(done.size<nodes.length){
  const count=done.size;
  for(const n of nodes)if(!done.has(n.id)&&n.ins.every(e=>done.has(e.a)||e.port==='drain'&&index.get(e.a).kind==='closed')){ordered.push(n);done.add(n.id)}
  if(done.size===count)throw Error('Recirculation has no thermal boundary near N'+nodes.find(n=>!done.has(n.id)).id+'.')
 }
 for(const [i,e]of edges.entries()){
  e.col=i;
  if(e.native&&!e.ref)throw Error('Line '+e.id+' no longer matches its local pipe.');
  if(e.native&&index.get(e.a).unit!==index.get(e.b).unit)throw Error('Local lines cannot cross units.');
  if(!(e.length>0))throw Error('Line '+e.id+' has no physical length.')
 }
 return ordered
}
function pxIntensives(ordered,index){
 // Solve the requested discharge pressure backwards along liquid paths.
 // A condenser supplies a condensate lift to the first open mixer.
 const target=(e,seen=0)=>{
  if(e.goal!=null)return e.goal;
  if(seen>ordered.length)throw Error('Check water return topology.');
  const b=index.get(e.b);
  if(b.kind==='boiler')return b.basis.p+e.dp;
  if(b.kind==='open')return b.shellP+e.dp;
  if(b.kind==='pump')return 0;
  if(!['closed','water','valve'].includes(b.kind))return 0;
  return e.goal=e.dp+Math.max(...b.main.map(q=>target(q,seen+1)))
 };
 const mix=(edges)=>{
  const p=Math.min(...edges.map(e=>e.end.p));
  let h=0,m=0;
  for(const e of edges){const weight=Math.max(e.mass,.000001);h+=e.end.h*weight;m+=weight}
  return pxFluid(p,h/m)
 };
 for(const n of ordered)for(const e of n.outs)e.goal=null;
 for(const n of ordered){
  if(n.kind==='cond')n.press=n.selectedP??n.basis.pc;
  if(n.kind==='expand'){
   const dest=n.main.map(e=>index.get(e.b));
   n.press=n.auto&&dest.every(t=>t.kind==='cond')?Math.max(...n.main.map(e=>{
    const v=index.get(e.b);return (v.selectedP??v.basis.pc)+e.dp
   })):n.p
  }
 }
 for(const n of ordered)if(['open','closed'].includes(n.kind)){
  const predicted=Math.min(...n.hot.map(e=>{
   const from=index.get(e.a);
   if(e.port==='drain'&&from.kind==='closed')return (from.shellP||300)-e.dp;
   return (from.press??from.output?.p??from.basis.p)-e.dp
  }));
  n.shellP=n.auto?predicted:n.p;
  if(n.shellP>=220.64||n.shellP<.05)throw Error('N'+n.id+' · heater needs subcritical extraction steam.')
 }
 for(const n of ordered)if(n.kind==='closed')for(const e of n.drain){
  const w=pxFluid(n.shellP,0,2);e.end=pxFluid(w.p-e.dp,w.h-e.dh)
 }
 for(const n of ordered){
  const at='N'+n.id+' · ';
  n.work=0;n.shaft=0;n.reheat=0;n.heat=0;n.loss=0;n.lift=0;n.vapor=1;
  const k=n.kind;
  if(k==='boiler'){
   const p=n.basis.p,wet=n.item.k==='geo'||n.item.k==='atom'&&n.item.variant!==4;
   n.output=pxFluid(p,n.basis.temp,wet?3:1)
  }else if(k==='cond'){
   n.output=pxFluid(n.press,0,2)
  }else{
   const w=n.inlet=mix(n.feed);
   if(k==='expand'){
    if(w.p<220.64&&w.h<=game.lineWater(w.p,0,2,2))throw Error(at+'Liquid cannot drive this steam turbine.');
    if(n.press>=w.p)throw Error(at+'Outlet pressure must be lower than admission.');
    const rows=n.item?.rows||[];
    let v=w;
    if(rows.length){
     for(const [j,row]of rows.entries()){
      const dest=j===rows.length-1?n.press:row[0]*.001;
      const efficiency=(row[3]*.001+(1-row[3]*.001)*row[1]*.001)*row[2]*.001;
      v=pxExpand(v,dest,efficiency)
     }
    }else v=pxExpand(w,n.press,n.eta);
    n.work=w.h-v.h;n.output=v
   }else if(k==='reheat'){
    n.output=pxFluid(w.p,n.temp,1);n.reheat=n.output.h-w.h;
    if(n.reheat<=0||n.temp<=game.lineWater(w.p,0,2,1))throw Error(at+'Reheat setpoint cannot superheat this stream.')
   }else if(k==='pump'){
    if(w.p<220.64&&w.h>game.lineWater(w.p,0,2,2)+1)throw Error(at+'Pump suction contains vapour.');
    const p=n.auto?Math.max(...n.main.map(e=>target(e))):n.p;
    if(!(p>w.p))throw Error(at+'No positive discharge head. Set pump pressure or check the feed destination.');
    const inletHead=Math.max(...n.feed.map(e=>e.suction||0));
    n.lift=n.basis.geo&&n.part?0:(p-w.p+inletHead)*100*w.v/(n.curveEta||n.eta);n.output=pxFluid(p,w.h+n.lift)
   }else if(k==='open'||k==='closed'){
    n.lastHot=Math.min(...n.hot.map(e=>e.end.p));
    const shell=pxFluid(n.shellP,0,2);
    if(k==='open')n.output=shell;
    else{
     const t=shell.t-n.ttd;
     if(w.p<220.64&&t>=game.lineWater(w.p,0,2,1))throw Error(at+'Feed boils inside heater.');
     n.output=pxFluid(w.p,t,1);n.liquid=shell
    }
    if(n.output.h<=w.h)throw Error(at+'No useful feedwater temperature rise.')
   }else if(k==='process'||k==='district'){
    if(k==='district'){
     const supply=n.supplyC??90,back=n.returnC??45;
     if(supply<=back||n.temp<back+n.ttd||game.lineWater(w.p,0,2,1)<supply+n.ttd)throw Error(at+'District temperature cross. Check return, supply and approach.');
     n.secondaryMass=1000*n.duty/(4.18*(supply-back));
     if(n.secondaryMass>(n.maxFlow??2400))throw Error(at+'District circulation exceeds design flow.');
     n.drive=n.secondaryMass*(n.secondary??320)/(985*.81*1000)
    }
    if(w.p>=220.64||n.temp>game.lineWater(w.p,0,2,1)-.01)throw Error(at+'Condensate return must be below saturation.');
    n.output=pxFluid(w.p,n.temp,1);
    if(w.h<=n.output.h+.01)throw Error(at+'Customer cannot take heat at this return condition.')
   }else{
    const p=n.auto?w.p:n.p;
    if(p>w.p+.00001)throw Error(at+'Header cannot raise pressure without a pump.');
    n.output=pxFluid(p,w.h)
   }
  }
  n.raw=n.output;n.press=n.output.p;
  if(n.separate){
   if(n.raw.x<0||n.raw.x<.01)throw Error(at+'Separation requires wet steam.');
   n.vapor=n.raw.x;n.liquid=pxFluid(n.raw.p,0,2);n.output=pxFluid(n.raw.p,0,3)
  }
  for(const e of n.outs){
   let w=e.port==='tap'?n.raw:e.port==='drain'?n.liquid:n.output;
   e.lift=0;
   if(e.port==='main'&&(k==='cond'||k==='open')){
    const p=target(e);
    if(p>w.p+.00001){
     e.lift=(p-w.p)*100*w.v/.82;w=pxFluid(p,w.h+e.lift)
    }
   }
   e.start=w;
   e.suction=index.get(e.b).kind==='pump'&&e.ref?e.dp:0;
   const p=w.p-e.dp+e.suction,h=w.h-e.dh;
   if(p<.05-1e-8||h<1)throw Error('Line '+e.id+' · insufficient pressure or heat at outlet.');
   e.end=pxFluid(Math.max(.05,p),h)
  }
 }
}
