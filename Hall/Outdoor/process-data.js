// A read-only snapshot of the assembly. Include broken connections and unsolved parts.
function processData(){
 const codes={fire:'B',atom:'RX',gas:'CC',geo:'WF',hp:'HP',ip:'IP',lp:'LP',gen:'G',rh:'RH',cond:'C',open:'DA',closed:'HX',pump:'P',cw:'CP',wet:'CT',dry:'AC',hybrid:'HY',river:'RW'};
 const names={open:'Open heater',closed:'Closed heater',cw:'CW pump',atom:'Nuclear steam',gas:'Gas + HRSG',geo:'Wellfield',wet:'Wet tower',river:'River cooling',hybrid:'Hybrid cooler'};
 const solved=solution.solved,num=(v,n=1)=>Number.isFinite(v)?Number(v.toFixed(n)).toLocaleString('en-US',{maximumFractionDigits:n}):'—';
 const nodes=model.parts.map(p=>{
  const k=p.k,tag=codes[k]+'-'+String(p.id).padStart(3,'0'),data=[],issues=solution.faults.filter(x=>x.id===p.id).map(x=>x.msg);
  const ports=sockets(p).map(v=>({key:v.key,service:v.service,out:v.out,name:v.label,required:v.service!=='shaft'&&!['d','b','h'].includes(v.key)}));
  const a=solution.assign.get(p.id),f=j=>sectionMetric(a,j),mass=solved&&a?s(4)*bm8(a[0],4,0,0):0;
  let reading=null,bank=[];
  const add=(name,v,u,n=1,code='')=>{
   if(!Number.isFinite(v))return;
   const value=num(v,n)+' '+u;
   data.push([name,value]);
   if(code)reading={code,value,name}
  };
  if(solved){
   if(sources.includes(k)){
    add('Main pressure',s(60),'bar(a)',2,'PI');add('Main temperature',s(61),'°C');
    add('Main steam',s(4),'kg/s')
   }else if(turbines.includes(k)&&a){
    add('Outlet pressure',f(5),'bar(a)',3,'PI');add('Outlet temperature',f(3),'°C');
    if(a[3]!==undefined)add('Admission pressure',f(6),'bar(a)',3);
    if(a[3]!==undefined)add('LP header share',100*lpFraction(p,solution.units[a[0]].parallel),'%',2);
    add('Steam entering',f(0)*mass,'kg/s',2);add('Shaft power',f(1)*mass/1000,'MW',2);
    if(f(4)>=0&&f(4)<=1)add('Outlet quality',100*f(4),'%',2)
   }else if(heaters.includes(k)&&a){
    add('Water outlet',f(2),'°C',1,'TI');add('Bleed pressure',f(1),'bar(a)',3);
    add('Bleed steam',f(0)*mass,'kg/s',2);add('Heater duty',f(3)*mass/1000,'MWth',2)
   }else if(k==='gen'){
    const m=solution.machines.find(t=>t.generator.id===p.id);
    if(m){add('Terminal output',m.mw,'MW',2,'JI');add('Shaft input',m.shaft,'MW',2)}
   }else if(k==='cond'){
    add('Backpressure',s(15),'kPa(a)',2,'PI');add('Heat rejected',s(5),'MWth')
   }else if(coolers.includes(k)){
    const loop=circuit11();
    if(loop){add('Water rise',loop.rise,'K',1,'TI');add('Makeup',s(51),'m³/h')}
    add('Fan load',s(41),'MW',2,loop?'':'JI')
   }
  }
  if(k==='rh')add('Reheat setpoint',p.hot,'°C',0);
  if(k==='pump'||k==='cw'){
   const record=solved?solution.banks?.get(p.id):null;
   const units=p.bank?.units||record?.b?.units||[{mode:0}];
   bank=units.map((u,j)=>({name:'P'+(j+1),status:u.mode===3?'Tripped':u.mode===2?'Isolated':record?.ids.includes(j)?'Duty':u.mode===1?'Standby':record?'Idle':'Unsolved'}));
   if(record){
    add('Delivered flow',record.flow,'m³/s',3,'FI');add('Total head',record.head,'m',2);
    add('Motor input',record.power,'MW',3);add('NPSH margin',record.margin,'m',2)
   }
  }
  if(k==='gen')add('Rating',p.rating,'MW',0);
  return {id:p.id,k,tag,name:names[k]||card(k),ports,issues,data,bank,reading,branch:a?letters8[a[0]]:null}
 });
 const edges=model.links.map((l,i)=>{
  const r=route(l),from=find(l[0]),to=find(l[2]);
  const data=[['Length',num(r.len,2)+' m']];
  const accessories=[];
  if(r.run&&r.service!=='air'){
   const o=r.run,row=solution.runs?.get(i),f=solved&&row?.flow;
   data.push(['Internal bore',o.count+' × '+num(o.id,0)+' mm'],['Wall / lagging',num(o.wall*1000,2)+' / '+o.jacket+' mm'],
    ['Pipe finish',o.finish.name],['Equivalent 90° turns',num(r.turns??turnEquivalent(r.pts),2)]);
   if(o.items.length){
    const plan=hardwarePlan(r);
    o.items.forEach((item,j)=>{
     const [k,pos,state]=item,h=plan.placed.find(x=>x.i===j);
     const status=[0,2].includes(k)?['Open','Throttled','Closed'][state]:'';
     accessories.push({k,j,status,name:fittings[k].name,station:h?.at??null,at:h?h.at/r.len:pos/100,state})
    });
    accessories.sort((a,b)=>a.at-b.at)
   }
   if(f){
    data.push(['Peak speed',num(f.velocity,2)+' m/s'],['Pressure loss',num(100*f.dp,3)+' kPa'],['Wall loss',num(f.wall,2)+' kW']);
    if(r.service==='steam'||r.service==='tap')data.push(['Inlet',num(f.inlet.p,3)+' bar(a)'],['Temperature',num(f.inlet.t,1)+' °C']);
    if(row.grade)data.push(['Min above vapor',num(row.grade.low.margin,2)+' m'])
   }
  }
  if(r.service==='shaft')data.push(['Alignment',r.straight?'Aligned':'Check coupling']);
  if(['warm','cool'].includes(r.service))data.push(['Routing',model.cfg.buried?'Buried':'Above grade']);
  const a=solution.assign.get(to.id);
  if(solved&&a&&r.service==='tap')data.push(['Bleed steam',num(bm8(a[0],2,a[2],0)*bm8(a[0],4,0,0)*s(4),2)+' kg/s']);
  if(solved&&a&&r.service==='steam'&&turbines.includes(to.k))data.push(['Inlet flow',num(sectionMetric(a,0)*bm8(a[0],4,0,0)*s(4),2)+' kg/s']);
  if(solved&&r.service==='steam'&&from.k==='lp'&&to.k==='cond'){
   const stage=solution.assign.get(from.id);
   if(stage?.[3]!==undefined)data.push(['Exhaust flow',num(sectionMetric(stage,0)*bm8(stage[0],4,0,0)*s(4),2)+' kg/s'])
  }
  const pump=solution.banks?.get((from.k==='cw'?from:to).id);
  if(solved&&['cool','warm'].includes(r.service)){
   const flow=pump?.flow??solution.banks?.get(model.parts.find(x=>x.k==='cw')?.id)?.flow;
   if(Number.isFinite(flow))data.push(['Water flow',num(flow,3)+' m³/s'])
  }
  return {i,accessories,source:l[0],out:l[1],target:l[2],input:l[3],service:r.service,data,issues:solution.faults.filter(f=>f.line===i).map(f=>f.msg)}
 });
 // Closed heater drains with no explicit drain destination return to the hotwell in the solver.
 const cond=nodes.filter(n=>n.k==='cond');
 if(cond.length===1)for(const n of nodes){
  if(n.k==='closed'&&!edges.some(e=>e.source===n.id&&e.out==='d')){
   edges.push({i:edges.length,source:n.id,out:'d',target:cond[0].id,input:'hotwell',service:'drain',implicit:true,issues:[],data:[['Route','Default hotwell return']]})
  }
 }
 return {name:model.name,qty:model.cfg.qty,nodes,edges,solved,live,
  faults:solution.faults.map(f=>({msg:f.msg,id:f.id,line:f.line})),stats:solved?[['Net export',num(s(0),2)+' MW'],['Efficiency',num(s(1),2)+'%'],['House load',num(s(14),2)+' MW']]:[]}
}
