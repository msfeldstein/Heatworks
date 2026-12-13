// A centreline is shared by the 3D renderer, valves, flow traces, clash
// tests, bills of material and the hydraulic solver. All vectors use X,Y-up,Z.
function polyLength(a){
 let sum=0;
 for(let i=1;i<a.length;i++)sum+=a[i].distanceTo(a[i-1]);
 return sum
}
function weldPoints(a,threshold=.00001){
 const out=[];
 for(const pt of a){
  const b=out.at(-1);
  if(!b||pt.distanceTo(b)>threshold)out.push(pt)
 }
 return out
}
function cleanBends(points){
 const corners=[];
 for(const p of weldPoints(points)){
  while(corners.length>=2){
   const a=corners.at(-2),b=corners.at(-1);
   if(b.clone().sub(a).normalize().dot(p.clone().sub(b).normalize())<.9999995)break;
   corners.pop()
  }
  corners.push(p)
 }
 return corners
}
function finishRun(run,input,quick=false){
 const corners=cleanBends(input),pts=[],elbows=[],flaws=[];
 const {service,diameter}=run;
 if(corners.length<2){
  const a=input[0];
  return {run,service,diameter,corners,pts:[a,a.clone()],elbows,len:0,turns:0,flaws:['No length between ports']}
 }
 pts.push(corners[0]);
 let turns=0;
 for(let i=1;i<corners.length-1;i++){
  const a=corners[i-1],b=corners[i],c=corners[i+1];
  const enter=b.clone().sub(a),leave=c.clone().sub(b);
  const lenIn=enter.length(),lenOut=leave.length();
  enter.normalize();leave.normalize();
  const theta=enter.angleTo(leave);
  if(theta<.0001)continue;
  turns+=theta/(Math.PI/2);
  if(theta>Math.PI-.0003){
   flaws.push('Immediate reversal at bend '+i);pts.push(b);continue
  }
  // Tangent fillets. At a shared straight, leave length for the other
  // tangent and reserve a small weld land at each end.
  const ratio=Math.tan(theta/2),wanted=diameter*run.bend.ratio;
  const space=Math.min(lenIn*(i===1?.86:.485),lenOut*(i===corners.length-2?.86:.485));
  const radius=Math.min(wanted,space/ratio);
  const tangent=radius*ratio;
  const first=b.clone().addScaledVector(enter,-tangent);
  const axis=enter.clone().cross(leave).normalize();
  const pivot=first.clone().addScaledVector(axis.clone().cross(enter),radius);
  const arm=first.clone().sub(pivot);
  const steps=Math.max(2,Math.ceil(theta*(quick?2:6.3)));
  const startIndex=pts.length;
  for(let j=0;j<=steps;j++)pts.push(pivot.clone().add(arm.clone().applyAxisAngle(axis,j*theta/steps)));
  if(radius<diameter*.51&&!run.hood)flaws.push('Bend '+i+' is tighter than the pipe envelope');
  elbows.push({i,radius,theta,startIndex,endIndex:pts.length-1})
 }
 pts.push(corners.at(-1));
 const path=weldPoints(pts,.0001);
 return {run,service,diameter,corners,pts:path,len:polyLength(path),turns,elbows,flaws}
}
function manualRun(run,p,q,u,v,stub,quick=false){
 const {via,axis='yxz'}=run.spec;
 const knots=via.map(t=>new T.Vector3(...t)),start=p.clone().addScaledVector(u,stub),end=q.clone().addScaledVector(v,stub);
 const path=[p];
 const forward=(a,b,d)=>{
  const h=b.clone().sub(a);
  return h.length()>.01&&h.normalize().dot(d)>.99999
 };
 if(axis==='curve'&&knots.length===2&&forward(p,knots[0],u)&&forward(q,knots[1],v)){
  const [a,b]=knots,pts=new T.CubicBezierCurve3(p,a,b,q).getPoints(20);
  return {run,service:run.service,diameter:run.diameter,pts,len:polyLength(pts),turns:turnEquivalent(pts),corners:[p,a,b,q],elbows:[],flaws:[],offset:true}
 }
 if(!knots.length||!forward(p,knots[0],u))path.push(start);
 if(axis==='direct'||axis==='curve'){
  path.push(...knots);
  if(!knots.length||!forward(q,knots.at(-1),v))path.push(end);
  return finishRun(run,[...path,q],quick)
 }
 if(!knots.length||!forward(q,knots.at(-1),v))knots.push(end);
 for(const aim of knots){
  const from=path.at(-1);
  const dirs=Array.from(axis).filter(k=>Math.abs(from[k]-aim[k])>1e-7);
  if(dirs.length>1){
   // Prefer the chosen order unless the first move would be a U-turn.
   const prev=path.at(-2);
   if(prev){
    const k=dirs[0];
    if((aim[k]-from[k])*(from[k]-prev[k])<0)dirs.push(dirs.shift())
   }
   if(aim===end&&Math.sign(from[dirs.at(-1)]-aim[dirs.at(-1)])===-Math.sign(v[dirs.at(-1)])&&v[dirs.at(-1)]!==0)dirs.unshift(dirs.pop())
  }
  for(const k of dirs){const pt=path.at(-1).clone();pt[k]=aim[k];path.push(pt)}
 }
 path.push(q);
 return finishRun(run,path,quick)
}
// A shallow offset in two opposing nozzles is a pair of smooth bends.
// Use a tangent cubic instead of two impossible back-to-back elbows.
function softOffset(run,p,q,u,v){
 if(u.dot(v)>-.9999||run.hood)return null;
 const span=q.clone().sub(p),distance=span.dot(u);
 const lateral=span.clone().addScaledVector(u,-distance);
 if(distance<run.diameter*3||lateral.length()>Math.min(distance*.55,run.diameter*2.5))return null;
 if(lateral.length()<.002)return finishRun(run,[p,q]);
 const a=p.clone().addScaledVector(u,distance/3),b=q.clone().addScaledVector(v,distance/3);
 const pts=new T.CubicBezierCurve3(p,a,b,q).getPoints(20);
 return {run,service:run.service,diameter:run.diameter,pts,len:polyLength(pts),turns:turnEquivalent(pts),corners:[p,a,b,q],elbows:[],flaws:[],offset:true}
}
function pointAlong(r,fraction){
 const {pts,len}=r;
 let t=Math.max(0,Math.min(1,fraction))*len;
 for(let i=1;i<pts.length;i++){
  const a=pts[i-1],b=pts[i],d=a.distanceTo(b);
  if(t<=d||i===pts.length-1)return {p:a.clone().lerp(b,d?t/d:0),dir:b.clone().sub(a).normalize(),index:i};
  t-=d
 }
 return {p:pts[0].clone(),dir:new T.Vector3(1,0,0),index:0}
}
function projectedDistance(r,point){
 let near=Infinity,dist=0,t=0;
 const a=new T.Vector3();
 for(let i=1;i<r.pts.length;i++){
  const segment=new T.Line3(r.pts[i-1],r.pts[i]);
  segment.closestPointToPoint(point,true,a);
  const diff=a.distanceToSquared(point);
  if(diff<near){t=dist+a.distanceTo(segment.start);near=diff}
  dist+=segment.distance()
 }
 return t
}
// Inline equipment has a finite lay length. Keep it away from elbows and
// neighboring valves. Its stored target station is a fraction of the run.
function hardwarePlan(r){
 const placed=[],straight=[];
 if(!r.run)return {placed,straight};
 const d=r.diameter;
 let chain=0;
 for(let i=1;i<r.pts.length;i++){
  const p=r.pts[i-1],q=r.pts[i],length=p.distanceTo(q);
  if(length>Math.max(.45,d*.9))straight.push({p,q,start:chain,end:chain+length,length,dir:q.clone().sub(p).normalize()});
  chain+=length
 }
 for(const [i,item] of r.run.items.entries()){
  const half=Math.min(2.8,Math.max(.27,.88*d)),target=item[1]*r.len/100;
  let score=Infinity,best=null;
  for(const s of straight){
   let bands=[[s.start+half+.08,s.end-half-.08]];
   for(const f of placed){
    bands=bands.flatMap(([lo,hi])=>[[lo,Math.min(hi,f.at-f.half-half-.14)],[Math.max(lo,f.at+f.half+half+.14),hi]]).filter(([lo,hi])=>lo<=hi)
   }
   for(const [lo,hi] of bands){
    if(lo>hi)continue;
    const at=Math.max(lo,Math.min(hi,target)),cost=Math.abs(at-target);
    if(cost<score){score=cost;best={at,half,i,item,p:s.p.clone().addScaledVector(s.dir,at-s.start),dir:s.dir}}
   }
  }
  if(best)placed.push(best)
 }
 return {placed,straight}
}


// Screen for locations where a saddle can sit on the steel, away from
// welds, valves and buildings. This is a layout allowance, not stress design.
function standPlan(r,plan=hardwarePlan(r)){
 const out=[],D=r.diameter,kind=r.run.spec.support||0;
 if(kind===2||r.run.hood)return out;
 const pitch=kind===1?7:Math.min(9,4.9+1.4*D);
 const half=Math.min(1.18,.33+.22*D);
 const bays=model.parts.map(o=>workBounds(o,.23));
 for(const s of plan.straight){
  if(Math.abs(s.dir.y)>.22||s.length<Math.max(2.35,1.24*D))continue;
  const count=Math.min(55,Math.max(1,Math.round(s.length/pitch)));
  for(let i=0;i<count;i++){
   for(const inc of [0,.49,-.49,1.08,-1.08,1.68,-1.68]){
    const at=s.start+s.length*(i+.5)/count+inc;
    if(at>s.end-half||at<s.start+half||plan.placed.some(o=>Math.abs(o.at-at)<o.half+half))continue;
    const p=s.p.clone().addScaledVector(s.dir,at-s.start);
    if(p.y<D*.51+1.02||out.some(o=>o.p.distanceTo(p)<2.4))continue;
    const wide=kind===1||p.y>6.8||D>=1.15;
    const reach=wide?Math.max(.54,D/2+.28):0;
    let blocked=false;
    for(const f of wide?[-reach,reach]:[0]){
     const q=p.clone().add(new T.Vector3(-s.dir.z*f,0,s.dir.x*f));
     if(bays.some(box=>q.x>box.min.x&&q.x<box.max.x&&q.z>box.min.z&&q.z<box.max.z&&q.y>box.min.y)){blocked=true;break}
    }
    if(blocked)continue;
    const price=(wide?4300:1540)+(wide?1150:390)*p.y*(1+.26*D);
    out.push({at,p,dir:s.dir,wide,price});break
   }
  }
 }
 return out
}