// Hydraulic circuits in SI. Pressure is absolute kPa, elevation m, mass
// kg/s and enthalpy kJ/kg. Positive injection enters a node. A pressure
// boundary supplies or absorbs whatever its local mass balance requires.
function netLinear(a,b){
 const n=b.length;
 for(let i=0;i<n;i++){
  let best=i;
  for(let j=i+1;j<n;j++)if(Math.abs(a[j][i])>Math.abs(a[best][i]))best=j;
  if(!Number.isFinite(a[best][i])||Math.abs(a[best][i])<1e-13)return null;
  if(best!==i){[a[i],a[best]]=[a[best],a[i]];[b[i],b[best]]=[b[best],b[i]]}
  for(let j=i+1;j<n;j++){
   if(!a[j][i])continue;
   const m=a[j][i]/a[i][i];
   for(let k=i+1;k<n;k++)a[j][k]-=m*a[i][k];
   b[j]-=m*b[i]
  }
 }
 for(let i=n-1;i>=0;i--){
  for(let j=i+1;j<n;j++)b[i]-=a[i][j]*b[j];
  b[i]/=a[i][i]
 }
 return b.every(Number.isFinite)?b:null
}
function netLoss(pipe,m,fluid){
 const d=pipe.mm*.001,n=pipe.n||1,area=Math.PI*.25*d*d*n,q=Math.abs(m);
 const u=q/(area*fluid.rho),re=u*d*fluid.rho/fluid.mu;
 const f=darcyFactor(re,(pipe.rough??.046)*.001/d);
 const valve=pipe.open??1;
 const k=(pipe.k??0)+Math.max(0,1/(valve*valve)-1);
 const drop=(k+f*pipe.length/d)*u*u*fluid.rho/2000;
 const lift=pipe.head??0,r=pipe.ref||1;
 const pump=lift?lift*(1-(q/r)**2*(pipe.sag??.24)):0;
 return {u,re,f,drop,pump,work:Math.max(0,pump)*q/(fluid.rho*(pipe.eta||.83))}
}
function netEdge(pipe,pressure,fluid,seed){
 const lift=pipe.head||0,dp=pressure+lift;
 const closed=pipe.open===0||((pipe.check||lift>0)&&dp<=0);
 if(closed)return {m:0,slope:0,u:0,re:0,f:0,drop:0,pump:0,work:0,closed:true};
 const target=Math.abs(dp);
 let q=Math.abs(seed)||Math.max(.001,pipe.mm**2*1e-6*fluid.rho);
 let v;
 // Damped inverse of friction plus the quadratic pump curve. The laminar
 // branch is linear, so do not extrapolate a turbulent square root there.
 for(let j=0;j<22;j++){
  v=netLoss(pipe,q,fluid);
  const loss=v.drop+lift*(q/(pipe.ref||1))**2*(pipe.sag??.24);
  if(!target){q=0;break}
  if(Math.abs(loss-target)<1e-11*target)break;
  if(!(loss>0))return null;
  const ratio=target/loss;
  const q2=q*(v.re<=2000&&lift===0&&!(pipe.k||pipe.open<1)?ratio:Math.sqrt(ratio));
  if(!Number.isFinite(q2))return null;
  q=q2
 }
 v=netLoss(pipe,q,fluid);
 const step=Math.max(1e-5,q*.00002);
 const next=netLoss(pipe,q+step,fluid);
 const derivative=Math.max(1e-10,(next.drop-v.drop)/step+lift*(2*q+step)*(pipe.sag??.24)/(pipe.ref||1)**2);
 return {...v,m:Math.sign(dp)*q,slope:1/derivative,closed:false}
}
function netMix(nodes,edges,flows,external,fluid){
 const count=nodes.length,heat=new Float64Array(count),inlet=new Float64Array(count);
 const a=Array.from({length:count},()=>new Float64Array(count));
 let incoming=0,work=0,rejected=0;
 for(const [i,n] of nodes.entries()){
  const feed=Math.max(external[i],0);
  inlet[i]+=feed;
  heat[i]+=feed*(n.h??fluid.h);
  incoming+=heat[i]
 }
 for(const [i,f] of flows.entries()){
  const e=edges[i],q=Math.abs(f.m);if(q<1e-10)continue;
  const u=f.m>0?e.i:e.j,v=f.m>0?e.j:e.i;
  a[v][u]-=q;inlet[v]+=q;
  const power=f.work||0,loss=e.lossKW||0;
  const elevation=9.80665*(nodes[u].y-nodes[v].y)*.001*q;
  heat[v]+=power-loss+elevation;work+=power;rejected+=loss
 }
 for(const [i,n] of nodes.entries()){
  if(inlet[i]<1e-10){a[i][i]=1;heat[i]=n.h??fluid.h}
  else a[i][i]=inlet[i]
 }
 const h=netLinear(a,heat);
 if(!h)return null;
 let energy=work-rejected;
 for(const [i,n] of nodes.entries())energy+=external[i]*((external[i]>0?n.h??fluid.h:h[i])+9.80665*n.y*.001);
 return {h,work,rejected,incoming,residualKW:energy}
}
function solveHeaders(nodes,links,fluid={rho:997,mu:.0009,h:104.8}){
 const bad=(error,extra={})=>({ok:false,error,...extra});
 if(!nodes.length||nodes.length>240||links.length>500)return bad('Check network size.');
 const ix=new Map(nodes.map((n,i)=>[n.id,i]));
 if(ix.size!==nodes.length||!(fluid.rho>0&&fluid.mu>0&&Number.isFinite(fluid.h)))return bad('Review node identities and fluid properties.');
 if(nodes.some(n=>!Number.isFinite(n.y)||!Number.isFinite(n.inject??0)||n.fixed!=null&&!Number.isFinite(n.fixed)))return bad('Invalid boundary data.');
 const edges=links.map(e=>({...e,i:ix.get(e.a),j:ix.get(e.b)}));
 if(edges.some(e=>e.i==null||e.j==null||e.i===e.j||!(e.mm>0&&e.length>0)||e.open!=null&&!(e.open>=0&&e.open<=1)))return bad('Check pipe ends, diameter and length.');
 const known=new Set(nodes.flatMap((n,i)=>n.fixed!=null?[i]:[]));
 if(!known.size)return bad('Set a pressure boundary for the circuit.');
 const p=nodes.map(n=>n.fixed??0),g=fluid.rho*9.80665*.001;
 for(let last=-1;last!==known.size;){
  last=known.size;
  for(const e of edges)if(e.open!==0&&known.has(e.i)!==known.has(e.j)){
   const i=known.has(e.i)?e.i:e.j,j=i===e.i?e.j:e.i;
   p[j]=p[i]+g*(nodes[i].y-nodes[j].y)+(i===e.i?1:-1)*((e.head||0)*.75+(e.check?.1:0));
   known.add(j)
  }
 }
 if(known.size<nodes.length)return bad('A branch is isolated from pressure control.',{unfed:nodes.filter((n,i)=>!known.has(i)).map(n=>n.id)});
 const free=nodes.flatMap((n,i)=>n.fixed==null?[i]:[]),m=free.length;
 const slot=new Map(free.map((id,i)=>[id,i]));
 const scale=Math.max(1,...nodes.map(n=>Math.abs(n.inject||0)));
 const calc=(pressure,seed)=>{
  const balance=nodes.map(n=>n.inject||0),flows=[];
  for(const [t,e]of edges.entries()){
   const df=pressure[e.i]-pressure[e.j]+g*(nodes[e.i].y-nodes[e.j].y);
   const f=netEdge(e,df,fluid,seed?.[t]?.m);
   if(!f)return null;
   balance[e.i]-=f.m;balance[e.j]+=f.m;flows.push(f)
  }
  if(flows.some(f=>f.closed)){
   const attached=new Set(nodes.flatMap((n,i)=>n.fixed!=null?[i]:[]));
   for(let last=-1;last!==attached.size;){
    last=attached.size;
    for(const [i,e]of edges.entries())if(!flows[i].closed&&(attached.has(e.i)||attached.has(e.j))){
     attached.add(e.i);attached.add(e.j)
    }
   }
   if(attached.size<nodes.length)return null
  }
  const peak=Math.max(0,...free.map(i=>Math.abs(balance[i])));
  return {balance,flows,peak,norm:free.reduce((s,i)=>s+balance[i]**2,0)}
 };
 let current=calc(p),n=0;
 if(!current)return bad('Pipe data produced an invalid flow.');
 const eps=2e-7+1e-9*scale;
 while(current.peak>eps&&n++<70){
  const a=Array.from({length:m},()=>new Float64Array(m));
  for(const [i,e]of edges.entries()){
   const x=slot.get(e.i),y=slot.get(e.j),s=current.flows[i].slope;
   if(x!=null)a[x][x]+=s;
   if(y!=null)a[y][y]+=s;
   if(x!=null&&y!=null){a[x][y]-=s;a[y][x]-=s}
  }
  const step=netLinear(a,free.map(i=>current.balance[i]));
  if(!step)return bad('No open path through the check valves or pumps.',{iterations:n});
  let trial=null;
  for(let weight=1;weight>=1/2048;weight/=2){
   const next=p.slice();
   free.forEach((id,k)=>next[id]+=step[k]*weight);
   const state=calc(next,current.flows);
   if(state&&(state.norm<current.norm||state.peak<=eps)){trial=state;free.forEach(i=>p[i]=next[i]);break}
  }
  if(!trial)return bad('The requested flow cannot be balanced.',{iterations:n,residual:current.peak});
  current=trial
 }
 if(current.peak>eps)return bad('Hydraulic iteration limit reached.',{iterations:n,residual:current.peak});
 const external=nodes.map((item,i)=>(item.inject||0)-(item.fixed!=null?current.balance[i]:0));
 const mix=netMix(nodes,edges,current.flows,external,fluid);
 if(!mix)return bad('An isolated recirculation loop has no energy boundary.');
 const faults=[];
 const readings=nodes.map((v,i)=>{
  if(p[i]<=(v.minP??.01))faults.push('Insufficient absolute pressure at '+v.id);
  if(v.maxSupply!=null&&external[i]>v.maxSupply+eps)faults.push('Supply limit at '+v.id);
  if(v.noReturn&&external[i]<-eps)faults.push('Reverse flow into '+v.id);
  if(!Number.isFinite(mix.h[i])||mix.h[i]<0)faults.push('Invalid enthalpy at '+v.id);
  return {id:v.id,p:p[i],h:mix.h[i],external:external[i]}
 });
 for(const [i,e]of edges.entries()){
  const f=current.flows[i];
  if(e.head&&f.m>0&&f.pump<=0)faults.push('Pump beyond its curve on '+e.id);
  if(e.maxSpeed&&f.u>e.maxSpeed)faults.push('Velocity limit on '+e.id)
 }
 return {ok:!faults.length,error:faults[0],faults,readings,flows:current.flows,iterations:n,residual:current.peak,...mix}
}
