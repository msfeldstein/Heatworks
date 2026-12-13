// One mass ledger for exterior lines, the inspector and the visible internals.
// Fractions reported by branchMetric are relative to the train's own steam.
function cycleLedger(plant=solution){
 const section=new Map(),links=new Map(),trains=[];
 if(!plant?.solved)return {section,links,trains};
 for(const [b,u] of plant.units.entries()){
  const mass=s(4)*bm8(b,4,0,0);
  const stages=u.t.map((_,i)=>({inlet:mass*bm8(b,1,i,0),bleed:mass*bm8(b,1,i,2)}));
  const heaters=u.h.map((_,i)=>({bleed:mass*bm8(b,2,i,0),outlet:mass*bm8(b,2,i,4),received:0}));
  for(let j=heaters.length-1;j>=0;--j){
   const h=heaters[j],drain=h.bleed+h.received,dest=u.h[j][3]-1,open=!!u.h[j][1];
   h.inlet=h.outlet-(open?drain:0);h.drain=open?0:drain;
   if(!open&&dest>=0)heaters[dest].received+=drain
  }
  stages.forEach((st,i)=>{
   st.outlet=Math.max(0,st.inlet-st.bleed);
   // After moisture separation and process extraction use the next
   // actual admission rate, rather than counting that mass twice.
   st.forward=stages[i+1]?.inlet??st.outlet
  });
  trains.push({mass,stages,heaters,water:heaters[0]?.inlet??mass})
 }
 for(const [id,[b,type,i,slot]] of plant.assign){
  const t=trains[b];
  if(!t)continue;
  if(type===1){
   const st=t.stages[i];
   if(slot===undefined)section.set(id,st);
   else{
    const inlet=t.mass*bm8(b,7,slot,0);
    section.set(id,{inlet,outlet:inlet,bleed:0,forward:inlet})
   }
  }
  if(type===2)section.set(id,t.heaters[i]);
  if(type===3){
   const outlet=t.stages[i].forward,drain=plant.vessels?.has(id)?Math.max(0,t.stages[i].outlet-outlet):0;
   section.set(id,{inlet:outlet+drain,outlet,drain})
  }
  if(type===6)section.set(id,{inlet:t.mass,outlet:t.mass})
 }
 for(const [index,[from,key,to]] of model.links.entries()){
  const a=section.get(from),b=section.get(to),kind=portAt(find(from),key)?.service;
  let mass;
  if(kind==='steam')mass=b?.inlet??a?.outlet;
  if(kind==='water')mass=b?.inlet??a?.outlet;
  if(kind==='tap')mass=b?.bleed;
  if(kind==='drain')mass=a?.drain;
  if(Number.isFinite(mass))links.set(index,Math.max(0,mass))
 }
 return {section,links,trains}
}
function cycleControls(p){
 if(!inspection?.section||!['hp','ip','lp','rh','pump','cond','open','closed'].includes(p.k))return '';
 const a=cycleLedger().section.get(p.id);
 const key=(k,name)=>'<span style="color:'+services[k][1]+'">● '+name+'</span>';
 const legend=turbines.includes(p.k)?key('steam','Steam')+(a?.bleed?' &nbsp; '+key('tap','Bleed'):''):
   heaters.includes(p.k)?key('water','Feedwater')+' &nbsp; '+key('tap','Bleed')+(p.k==='closed'||a?.received?' &nbsp; '+key('drain','Drain'):''):
   p.k==='rh'?key('steam','Steam'):p.k==='cond'?key('steam','Exhaust')+' &nbsp; '+key('water','Condensate'):key('water','Feedwater');
 let html=cap('Flow paths')+'<p>'+legend+'</p>';
 if(a)html+=pair('Inlet',fixed(a.inlet,2)+' kg/s');
 if(a?.drain)html+=pair('Drains out',fixed(a.drain,2)+' kg/s');
 if(a?.received)html+=pair('Drains in',fixed(a.received,2)+' kg/s');
 if(p.k==='open')html+='<div class="group">'+button('trayDetail','Tray detail')+button('resetSection','Fit section')+'</div>';
 return html+button('traceCycle',inspection.noFlow?'Show flow paths':'Hide flow paths')+
 '<p>'+(live?'Travel is slowed to show direction.':'Start the plant to see flow.')+'</p>'
}
function cycleStreams(){
 if(!live||!solution.solved||solution.faults.length||inspection?.noFlow)return [];
 const {section,links,trains}=cycleLedger(),packet=[];
 const steam=0,water=1,tap=2,drain=3;
 let serial=0;
 const add=(fluid,style,diam,mass,points)=>{
  if(!(mass>1e-8)||points.length<2)return;
  const fraction=Math.min(1,Math.sqrt(mass/Math.max(s(4),1e-8)));
  packet.push(fluid,points.length,diam,style,fraction,(++serial*.618034)%1);
  for(const v of points)packet.push(v.x,v.y,v.z)
 };
 if(!inspection){
  for(const group of pipes.children){
   const index=group.userData.index,path=group.userData.route,mass=links.get(index);
   if(!path||!mass||!group.visible)continue;
   const k=portAt(find(model.links[index][0]),model.links[index][1]).service;
   add(({steam,water,tap,drain})[k],0,path.diameter*1.065+.018,mass,path.pts)
  }
 }
 const p=inspection?.section?find(inspection.id):!inspection&&cutShell?model.parts.find(o=>o.k==='cond'):null;
 if(!p||!objects.has(p.id))return packet;
 const machine=objects.get(p.id),a=section.get(p.id);
 const point=([x,y,z])=>new V(x,y,z).multiply(machine.scale).applyQuaternion(machine.quaternion).add(machine.position);
 const trace=(kind,diam,mass,pts,style=1)=>add(kind,style,diam*machine.scale.x,mass,pts.map(point));
 const port=key=>{const v=portAt(frameBase(p),key);return [v.x,v.y,v.z]};
 const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
 // A quadratic fillet avoids the hard junctions where streamlines
 // turn from a radial inlet to flow down the machine axis.
 function soften(pts){
  const out=[pts[0]];
  for(let i=1;i<pts.length-1;i++){
   const u=new V(...pts[i]),prev=new V(...pts[i-1]),next=new V(...pts[i+1]);
   const first=u.clone().lerp(prev,.38),last=u.clone().lerp(next,.38);
   for(let j=0;j<=3;j++){
    const t=j/3;
    out.push(first.clone().lerp(u,t).lerp(u.clone().lerp(last,t),t).toArray())
   }
  }
  out.push(pts.at(-1));return out
 }
 // Trace the visible blade annulus. Leave the stationary vanes and hub clear.
 if(turbines.includes(p.k)&&a){
  const lp=p.k==='lp',ip=p.k==='ip',len=lp?8.02:5.79,r=lp?3.31:ip?2.44:1.96;
  const n=p.rows.length||sampleRows(p.k),pitch=(len/(lp?2:1)-.27)/n;
  const inlet=port('i'),exit=port('s');
  for(const sign of lp?[-1,1]:[1]){
   for(let strand=0;strand<7;strand++){
    const phi=(strand-3)*.425;
    const xyz=t=>{
     const x=sign*((lp?.13:-len/2+.13)+pitch*(n*t+.03));
     const tip=.97+(r-1.14)*Math.pow(Math.min(1,t+.54/n),lp?1.6:1.05);
     const angle=phi+.095*Math.sin(t*n*2*Math.PI)+.21*(t-.5);
     const radius=tip+(strand%2?.145:.038);
     return [x,4+radius*Math.cos(angle),radius*Math.sin(angle)]
    };
    const start=xyz(0),end=xyz(1);
    const first=[inlet[0]+sign*.17,inlet[1]-.37,.27*phi];
    const last=lp?[sign*3.91,2.1,phi*.55]:ip?[2.64,6.94,.48*phi]:[2.72,4.62,-2.63];
    const lead=[inlet,first,[start[0],start[1]+.43,start[2]*.89]];
    const route=[...lead,...path(n*9,xyz)];
    // Fan out at the end of the row before turning toward the exhaust.
    if(lp)route.push([sign*4.26,4.4,2.94*Math.sin(phi)],last);
    else if(ip)route.push([3,6.76,1.48*Math.sin(phi)],last);
    else route.push([3.02,end[1],end[2]],[3.02,5.65,-1.52],last);
    route.push(exit);
    const smooth=soften(route);
    trace(steam,lp?.082:.061,a.inlet/(lp?2:1),smooth);
    if(strand%2)trace(steam,lp?.66:.44,a.inlet,smooth,4)
   }
  }
  if(a.bleed>0){
   const out=port('b');
   trace(tap,.139,a.bleed,[[1.02,4.62,lp?1.72:ip?2.08:1.72],[1.12,4.31,out[2]-.44],out]);
   trace(tap,.32,a.bleed,[[1.02,4.62,lp?1.72:ip?2.08:1.72],[1.12,4.31,out[2]-.44],out],4)
  }
 }else if(p.k==='open'&&a){
  // Spray header and countercurrent stripping steam. Alternate spill
  // points on the six tray rims, then drain to the storage vessel.
  trace(water,.445,a.inlet,[port('f'),[3.787,2.8,-1.789],[3.066,2.8,-1.789],[3.066,7.607,-1.789],[.312,7.607,-1.789],[.312,7.607,0]],2);
  for(const side of [-1,1])trace(water,.197,a.inlet,[[.312,7.593,0],[side*.84,7.593,0]],2);
  for(const x of [-.663,-.34,0,.34,.663]){
   trace(water,.085,a.inlet,[[x,7.56,0],[x,7.15,0]]);
   for(let i=0;i<7;i++){
    const angle=i*2*Math.PI/7;
    trace(water,.036,a.inlet,[[x,7.18,0],[x+.147*Math.cos(angle),6.89,.169*Math.sin(angle)]],3)
   }
  }
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8;
   const radial=(r,y,phi)=>[r*Math.cos(phi),y,r*Math.sin(phi)];
   trace(water,.046,a.inlet,path(42,t=>radial(.897+.031*Math.cos(t*12*Math.PI),6.87-2.35*t,angle+.074*Math.sin(t*6*Math.PI))),3);
   if(i%2===0){
    const rising=path(24,t=>radial(.977,4.81+2.35*t,angle+.56*t));
    trace(tap,.073,a.bleed,rising);trace(tap,.231,a.bleed,rising,4)
   }
  }
  for(let i=-3;i<=3;i++){
   const x=i*.164;
   trace(water,.062,a.outlet,[[x,3.67,0],[x*1.24,3.14,.1],[x*1.53,2.68,.17]],3)
  }
  for(const offset of [-.11,.16,.4]){
   const swirl=path(22,t=>[1.82-3.63*t,2.744+.031*Math.sin(16*t),.73+offset+.21*Math.sin(t*6+offset*7)]);
   trace(water,.075,a.outlet,swirl);
   trace(water,.17,a.outlet,swirl,4)
  }
  trace(tap,.454,a.bleed,[port('t'),[0,5,-.81]],2);
  if(a.received)trace(drain,.326,a.received,[port('h'),[1.7,2.4,1.3]],2);
  trace(water,.45,a.outlet,[[-1.364,1.55,0],[-1.364,1.126,0],[-1.364,1.126,-1.754],[-3.811,1.126,-1.754],[-3.811,2.8,-1.754],port('w')],2)
 }else if(p.k==='closed'&&a){
  const y=3.537;
  // Trace the real lower pass, semicircular return and upper pass from the model.
  for(const bend of machine.userData.feedBends||[]){
   const {z,u,diam,steps}=bend;
   const arc=path(steps,t=>[-1.829-u*Math.sin(t*Math.PI),y-u*Math.cos(t*Math.PI),z]);
   trace(water,diam*1.17,a.inlet,[[2.112,y-u,z],...arc,[2.112,y+u,z]],2)
  }
  trace(water,.46,a.inlet,[port('f'),[3.219,2.8,0]],2);
  trace(water,.44,a.outlet,[[2.898,4.397,-.32],[2.898,4.397,-1.889],[2.898,1.295,-1.889],[-3.676,1.295,-1.889],[-3.676,2.8,-1.889],port('w')],2);
  trace(tap,.29,a.bleed,[port('t'),[0,5,-1.58],[0,5.48,-1.58],[0,5.48,0],[0,4.88,0]]);
  for(let j=-3;j<=3;j++){
   for(const dir of [-1,1]){
    const steamPath=path(21,t=>{
     const phi=t*2.15;
     return [j*.61*Math.min(1,2.8*t),y+1.343*Math.cos(phi),dir*1.343*Math.sin(phi)]
    });
    trace(tap,.06,a.bleed,steamPath);trace(tap,.285,a.bleed,steamPath,4);
    const [x,h,z]=steamPath.at(-1);
    trace(drain,.055,a.drain,[[x,h,z],[x,2.5,dir*.53]],3)
   }
  }
  if(a.received)trace(drain,.135,a.received,[port('h'),[1.7,2.4,1],[1.7,2.52,.48]]);
  trace(drain,.143,a.drain,[[1.72,2.49,.4],[-1.7,2.49,.4],[-1.7,2.4,.98],port('d')])
 }else if(p.k==='rh'&&a){
  trace(steam,.779,a.inlet,[port('i'),[-1.98,4,0]],2);
  for(const z of [-1.676,0,1.676]){
   const coil=[[-1.98,4,z]];
   for(let i=0;i<11;i++){
    const u=i%2?-1.39:1.39,h=4+i*.421;
    coil.push([-u,h,z],[u,h,z])
   }
   coil.push([1.98,8.21,z],[1.98,4,z]);
   trace(steam,.215,a.inlet,coil,2)
  }
  trace(steam,.779,a.inlet,[[1.98,4,0],port('s')],2)
 }else if(p.k==='pump'&&a){
  const inlet=port('f'),y=inlet[1],stages=solution.banks.get(p.id)?.b.units[0].stages||6;
  trace(water,.21,a.inlet,[inlet,[inlet[0],y,.32]]);
  for(const sign of [-1,1]){
   const spiral=path(Math.max(24,stages*8),t=>{
    const angle=sign*1.19+Math.sin(t*stages*2*Math.PI)*.24;
    return [-.47-1.466*t,y+.469*Math.cos(angle),.469*Math.sin(angle)]
   });
   trace(water,.071,a.inlet,[[inlet[0],y,.34],...spiral,[-1.94,y+.52,0],port('w')])
  }
 }else if(p.k==='cond'){
  for(const [i,t] of trains.entries()){
   const neck=port('i'+i),exhaust=t.stages.at(-1).outlet;
   for(let j=-2;j<=2;j++){
    const [x]=neck,fall=[[x+.21*j,10.92,0],[x+.49*j,8.28,j*.23],[x+.72*j,6.51,j*1.23]];
    trace(steam,.151,exhaust,fall);trace(steam,.81,exhaust,fall,4);
    trace(water,.077,exhaust,[[x+.69*j,6.4,j*1.29],[x+.69*j,2.19,j*.87]],3)
   }
   const out=port('w'+i);
   trace(water,.624,t.water,[[-5.1,out[1],out[2]],out],2)
  }
 }
 return packet
}
