// End at the actual north transmission corridor. X is station east, Z is
// south. Direction changes get a mast. Intermediate supports subdivide spans.
const northGrid=[-1536,-1394,-1252,-1110,-968,-826,-684,-542,-400,-258,-116,26,168,310,550];
const standardMiles=[2.0,2.0,2.2,3.6,4.5];
// Illinois single-circuit construction basis, MTEP24 table 4.1-1.
function validTransmission(p){
 if(p.rightOfWay===undefined)return true;
 return p.k==='bay'&&Array.isArray(p.rightOfWay)&&p.rightOfWay.length<=16&&p.rightOfWay.every(point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)&&parcelFits(point[0],point[1]))
}
function spanDesign(p){
 if(p.k!=='bay')return;
 const e=powerSpec(p);if(!e.tie)return;
 const [u,w]=offset(p,9.82,0),start=new T.Vector3(p.x+u,p.y+13.8,p.z+w);
 const interconnect=e.gridX===0?northGrid.slice(1,14).reduce((a,x)=>Math.abs(x-p.x)<Math.abs(a-p.x)?x:a):northGrid[e.gridX];
 const finish=new T.Vector3(interconnect,31.44,-697.57);
 const via=(p.rightOfWay||[]).map(([x,z])=>new T.Vector3(x,e.height,z));
 const route=[start,...via,finish];
 const stations=[start],posts=[],errors=[];
 let length=0;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],distance=Math.hypot(a.x-b.x,a.z-b.z);
  const spans=Math.max(1,Math.ceil(distance/e.span));
  length+=distance;
  if(distance<16)errors.push('Turn '+i+' is too close to the preceding support.');
  for(let j=1;j<=spans;j++){
   const v=a.clone().lerp(b,j/spans);
   if(i<route.length-1||j<spans){
    v.y=e.height;posts.push(v)
   }
   stations.push(v)
  }
 }
 const tangent=stations.map((u,i)=>{
  const a=stations[Math.max(0,i-1)],b=stations[Math.min(i+1,stations.length-1)];
  return new T.Vector3(a.z-b.z,0,b.x-a.x).normalize()
 });
 const lines=[-1,0,1].map(phase=>{
  const nodes=stations.map((pt,i)=>{
   if(!i){
    const [x,z]=offset(p,0,phase*3.5);
    return pt.clone().add(new T.Vector3(x,0,z))
   }
   if(i===stations.length-1)return pt.clone().add(new T.Vector3(0,phase*6,-phase*1.57));
   return pt.clone().addScaledVector(tangent[i],phase*5.7)
  });
  const points=[nodes[0]];
  for(let j=1;j<nodes.length;j++){
   const a=nodes[j-1],b=nodes[j],sag=.036*a.distanceTo(b);
   for(let n=1;n<=14;n++){
    const v=a.clone().lerp(b,n/14);
    v.y-=sag*4*n*(14-n)/196;
    points.push(v)
   }
  }
  return points
 });
 const conductorLength=lines.reduce((sum,a)=>sum+polyLength(a),0)/3;
 const towerBase=1+(e.height-32)*.006+(190/e.span-1)*.18;
 const cost=length/1609.344*standardMiles[e.voltage]*1e6*(1+.59*(e.paths-1))*towerBase;
 return {length,lines,posts,stations,tangent,cost,conductorLength,errors,interconnect}
}
function exportConstraints(b,p,route){
 const obstacles=b.parts.concat(...(b.district?.others||[]).map(r=>r.unit.parts));
 const conflicts=[];
 const hot=[];
 for(const o of obstacles){
  if(o===p)continue;
  const box=workBounds(o,1);
  if(route.posts.some(v=>box.clone().expandByScalar(3.5).intersectsBox(new T.Box3().setFromPoints([v,v.clone().setY(0)])))){
   conflicts.push('Mast intersects '+title(o));continue
  }
  if(!route.lines.some(line=>line.slice(1).some((pt,j)=>intersectsBox(line[j],pt,box))))continue;
  hot.push('Span crosses '+title(o))
 }
 for(let i=0;i<route.posts.length;i++){
  const t=route.posts[i];
  if(t.z<-595&&t.z>-616||t.x<-1496&&t.x>-1516||t.x>296&&t.x<316)
   conflicts.push('Mast '+(i+1)+' obstructs the perimeter road.');
  for(const run of b.sitePlan?.runs||[]){
   if(run[0]!==1)continue;
   const info=patchInfo(run);
   if(Math.abs(t.x-info.x)<info.w/2+3&&Math.abs(t.z-info.z)<info.depth/2+3)conflicts.push('Mast '+(i+1)+' intersects an access road.')
  }
 }
 return [...new Set([...route.errors,...conflicts,...hot])]
}
function evaluateRightOfWay(g,b,r,issue){
 const e=r.e,p=r.p,route=spanDesign(p);if(!route)return;
 const R=[.092,.078,.063,.043,.033][e.voltage];
 const cable={length:route.conductorLength,ohm:R};
 const loss=gridCable(cable,r.mva,busKV[e.voltage],e.paths);
 const problems=exportConstraints(b,p,route);
 r.lineK=R*route.conductorLength*.001/e.paths/busKV[e.voltage]**2;
 r.connection={...route,...cable,length:route.length,problems};
 r.mw-=loss;g.lines+=loss;g.loss+=loss;g.net-=loss;
 g.capital+=route.cost;g.service+=route.cost*.009;
 for(const msg of problems)issue(p,msg)
}
function rightOfWayEdit(b,id,points){
 const probe=clone(b),p=probe.parts.find(o=>o.id===id);
 if(!p||p.k!=='bay')return null;
 if(points.length)p.rightOfWay=points.map(t=>t.slice());else delete p.rightOfWay;
 p.electrical={...p.electrical,tie:1};
 if(!validTransmission(p)||!validBay(probe))return null;
 const route=spanDesign(p);
 return {b:probe,route,issues:exportConstraints(probe,p,route)}
}
