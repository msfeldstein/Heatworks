// Unknowns are the non-isolated branch mass rates. Solve every device's
// continuity and energy equations together. Redundant rows are allowed.
// Extra unassigned freedoms and incompatible set points have different errors.
function pxRates(nodes,edges){
 const size=edges.length,A=[];
 function equation(label,terms,rhs=0){
  const a=new Float64Array(size+1);
  for(const [e,x]of terms)a[e.col]+=x;
  a[size]=rhs;
  const div=Math.max(1,...a.subarray(0,size).map(Math.abs));
  for(let i=0;i<=size;i++)a[i]/=div;
  A.push({label,a})
 }
 const group=(links,k)=>links.map(e=>[e,k]);
 for(const n of nodes){
  const at='N'+n.id+' · ';
  equation(at+'mass',[...group(n.ins,1),...group(n.outs,-1)]);
  for(const list of [n.main,n.tap,n.drain]){
   const fixed=list.filter(e=>e.mode==='split');
   for(const e of fixed.slice(1))equation('Split '+e.id,[[e,fixed[0].ratio],[fixed[0],-e.ratio]]);
   for(const e of list)if(e.mode==='fixed')equation('Flow '+e.id,[[e,1]],e.ratio)
  }
  if(n.separate)equation(at+'separation',[...group(n.drain,n.vapor),...group(n.main,n.vapor-1)]);
  if(n.kind==='boiler'){
   // A native multi-train supply has matched feed/steam port pairs.
   // User-routed headers can replace these pairings.
   for(const e of n.feed.slice(1)){
    const key=e.native.split(':').at(-1);
    const match=n.main.find(q=>q.native.split(':')[1]==='s'+key.slice(1));
    if(key.startsWith('f')&&match)equation(at+'return '+key,[[e,1],[match,-1]])
   }
   const input=n.feed.map(e=>[e,n.output.h-e.end.h]);
   for(const t of nodes)if(t.kind==='reheat'&&t.unit===n.unit)input.push(...t.feed.map(e=>[e,t.output.h-e.end.h]));
   equation(at+'thermal input',input,n.basis.steam*1000)
  }
  if(n.kind==='open')equation(at+'mixing',n.ins.map(e=>[e,e.end.h-n.output.h]));
  if(n.kind==='closed'){
   equation(at+'drain',[...group(n.hot,1),...group(n.drain,-1)]);
   equation(at+'heat transfer',[...n.feed.map(e=>[e,n.output.h-e.end.h]),...n.hot.map(e=>[e,n.liquid.h-e.end.h])])
  }
  if(['process','district'].includes(n.kind))equation(at+'heat demand',n.ins.map(e=>[e,e.end.h-n.output.h]),n.duty*1000)
 }
 for(let j=0;j<size;j++){
  let k=j;
  for(let r=j+1;r<A.length;r++)if(Math.abs(A[r].a[j])>Math.abs(A[k].a[j]))k=r;
  if(!A[k]||Math.abs(A[k].a[j])<1e-11)throw Error('Uncontrolled split near line '+edges[j].id+'. Set shares or a fixed flow.');
  [A[j],A[k]]=[A[k],A[j]];
  const v=A[j].a;
  for(let r=j+1;r<A.length;r++){
   const a=A[r].a,c=a[j]/v[j];if(!c)continue;
   for(let x=j;x<=size;x++)a[x]-=c*v[x]
  }
 }
 for(const {a,label}of A.slice(size))if(Math.abs(a[size])>1e-6)throw Error(label+' conflicts with another mass or heat control.');
 const rates=new Float64Array(size);
 for(let i=size-1;i>=0;i--){
  const a=A[i].a;
  let v=a[size];for(let j=i+1;j<size;j++)v-=rates[j]*a[j];
  rates[i]=v/a[i];
  if(!Number.isFinite(rates[i])||rates[i]<-1e-6)throw Error('Line '+edges[i].id+' would need reverse flow. Check quantities and return paths.');
  rates[i]=Math.max(0,rates[i])
 }
 return rates
}
function pxLoss(e,m){
 const v=e.start.v,mm=e.mm*.001,area=Math.PI*.25*mm*mm*e.count;
 const velocity=m*v/area;
 const valve=1/e.open**2-1;
 const extra=valve*velocity**2/(2*v*1e5);
 let dp,dh;
 if(e.ref){
  dp=e.ref.dp*(m/e.ref.ref)**2*(e.ref.service==='water'?1:v/e.ref.v);
  dh=m>.00001?e.ref.dh*e.ref.ref/m:0
 }else{
  const f=darcyFactor(velocity*mm/(v*e.start.mu),.000046/mm);
  dp=(e.k+f*e.length/mm)*velocity**2/(2*v*1e5);
  dh=m>.00001?Math.max(0,e.start.t-20)*Math.PI*mm*e.length*e.count*e.u/(1000*m):0
 }
 if(!Number.isFinite(dp+dh+extra))throw Error('Line '+e.id+' has no usable flow area.');
 return {dp:dp+extra,dh,velocity}
}
function pxSolveGroup(nodes,edges,index){
 const ordered=pxOrder(nodes,edges,index);
 const sum=(arr,f)=>arr.reduce((v,e)=>v+f(e),0);
 const rate=arr=>sum(arr,e=>e.mass);
 let residual=Infinity,it=0;
 for(;it<58;it++){
  pxIntensives(ordered,index);
  const rates=pxRates(ordered,edges);
  residual=0;
  for(const [i,e]of edges.entries()){
   const m=rates[i],loss=pxLoss(e,m);
   for(const key of ['mass','dp','dh']){
    const v=key==='mass'?m:loss[key];
    residual=Math.max(residual,Math.abs(v-e[key])/Math.max(key==='mass'?1:.01,v));
    e[key]=key==='mass'?m:e[key]+.68*(v-e[key])
   }
   e.velocity=loss.velocity
  }
  for(const n of nodes)if(n.kind==='pump'&&n.auto&&n.basis.banks[n.part]){
   const {d,b}=n.basis.banks[n.part],w=n.inlet,rho=1/w.v;
   const pressure=w.p*100,q=rate(n.feed)/rho;
   const loss=Math.max(...n.feed.map(e=>e.suction||0))*1e5/(rho*9.81);
   const h=(n.output.p-w.p)*1e5/(rho*9.81)+loss;
   const bank=n.pumpState=hydraulic12({...d,pressure,rho,h,q,temp:w.t,inletLoss:loss},b);
   if(bank.issues.length&&it>4)throw Error('N'+n.id+' · '+bank.issues[0]);
   if(bank.liftEfficiency>0&&!bank.issues.length){
    residual=Math.max(residual,Math.abs((n.curveEta||n.eta)-bank.liftEfficiency));
    n.curveEta=bank.liftEfficiency
   }
  }
  for(const n of nodes)if(n.kind==='cond'&&n.basis.capacity>0){
   const duty=sum(n.ins,e=>e.mass*(e.end.h-n.output.h))*.001;
   const terminal=n.basis.inlet+duty/n.basis.capacity;
   if(terminal>82)throw Error('N'+n.id+' · insufficient condenser heat-transfer area.');
   const target=Math.max(n.basis.pc,vapor12(terminal)*.01),current=n.selectedP??n.basis.pc;
   if(target>.5)throw Error('N'+n.id+' · condenser backpressure exceeds 50 kPa.');
   residual=Math.max(residual,Math.abs(target-current));
   n.selectedP=current+.62*(target-current)
  }
  if(residual<2e-7)break
 }
 if(it>=58)throw Error('Pressure and heat iterations did not converge. Check throttles and split flows.');
 let heat=0,reject=0,work=0,pump=0,wall=0,sold=0,cash=0,imbalance=0;
 for(const e of edges){
  if(e.mass<.000001&&e.port!=='drain')throw Error('No flow in line '+e.id+'. Isolate unused branches.');
  if(e.velocity>18&&e.start.v<.003)throw Error('Line '+e.id+' exceeds the water velocity screen.');
  if(e.velocity>350)throw Error('Line '+e.id+' exceeds the steam velocity screen.');
  wall+=e.dh*e.mass/1000;pump+=e.lift*e.mass/1000;
  const b=index.get(e.b);
  const min=b.kind==='boiler'||b.kind==='cond'?b.press:b.kind==='open'||b.kind==='closed'&&e.side==='hot'?b.shellP:0;
  if(e.end.p<min-.0001)throw Error('Line '+e.id+' cannot reach the receiving pressure.')
 }
 for(const n of nodes){
  n.flow=rate(n.ins);n.extract=rate(n.tap);n.drains=rate(n.drain);
  imbalance=Math.max(imbalance,Math.abs(n.flow-rate(n.outs)));
  n.shaft=n.work*n.flow/1000;work+=n.shaft;
  n.pumping=(n.lift*n.flow+sum(n.outs,e=>e.mass*e.lift))/1000;pump+=n.lift*n.flow/1000;
  n.mw=sum(n.ins,e=>e.mass*e.end.h)/1000-sum(n.outs,e=>e.mass*(e.start.h-e.lift))/1000;
  if(n.kind==='boiler')heat+=n.basis.steam;
  if(n.kind==='cond'){
   if(n.mw<0)throw Error('Negative condenser duty at N'+n.id);
   reject+=n.mw
  }
  if(['process','district'].includes(n.kind)){sold+=n.mw;cash+=n.price*n.mw}
 }
 const balance=heat+pump-work-wall-sold-reject;
 if(Math.abs(balance)>.0001||imbalance>1e-5||!Number.isFinite(balance))throw Error('Process balance did not close.');
 return {iterations:it+1,residual,heat,reject,work,pump,wall,sold,cash,imbalance,balance}
}
function pxRead(g,rows){
 const {nodes,edges,index,cost}=pxConfigure(g,rows),connected=new Set(nodes.map(n=>n.unit)),blocked=new Map();
 const issues=[],groups=[];
 const summary={heat:0,reject:0,work:0,pump:0,wall:0,sold:0,cash:0,imbalance:0,balance:0};
 const pending=new Set(index.keys());
 while(pending.size){
  const reach=new Set([pending.values().next().value]);
  for(const id of reach){
   pending.delete(id);
   const n=index.get(id);
   for(const e of n.ins)reach.add(e.a);for(const e of n.outs)reach.add(e.b)
  }
  const members=[...reach].map(id=>index.get(id)),lines=edges.filter(e=>reach.has(e.a)&&e.open);
  // A blocked-off train is allowed only if it has actual closed tie-ins.
  // Never treat an unfinished placement or a dangling connection as isolated.
  const closed=edges.filter(e=>!e.open&&reach.has(e.a)!==reach.has(e.b));
  if(!members.some(n=>n.kind==='boiler')&&closed.some(e=>reach.has(e.a))&&closed.some(e=>reach.has(e.b))){
   for(const n of members)n.parked=true;
   for(const e of lines)e.parked=true;
   continue
  }
  try{
   const result=pxSolveGroup(members,lines,index);
   groups.push(result);
   for(const k of Object.keys(summary))summary[k]+=result[k]
  }catch(err){
   const msg=err.message;issues.push(msg);
   for(const n of members){n.issue=msg;blocked.set(n.unit,msg)}
   for(const e of lines)e.issue=msg
  }
 }
 if(!nodes.length)issues.push('Import a generating unit to get started.');
 return {ok:!issues.length,error:issues[0],issues,nodes,edges,index,cost,groups,connected,blocked,...summary}
}
