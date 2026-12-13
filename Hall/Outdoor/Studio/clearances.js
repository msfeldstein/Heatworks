// Closest contact of two finite line segments, including parallel and
// degenerate segments. Squared distances keep the clearance scan inexpensive.
function closestLines(p0,p1,q0,q1){
 const d=p1.clone().sub(p0),e=q1.clone().sub(q0),r=p0.clone().sub(q0);
 const a=d.dot(d),b=d.dot(e),c=e.dot(e),u=d.dot(r),w=e.dot(r),det=a*c-b*b;
 const sat=x=>Math.max(0,Math.min(1,x));
 let s=0,t=0;
 if(a<1e-12)t=c>1e-12?sat(w/c):0;
 else if(c<1e-12)s=sat(-u/a);
 else{
  s=det>1e-10*a*c?sat((b*w-c*u)/det):0;
  t=(b*s+w)/c;
  if(t<0){t=0;s=sat(-u/a)}
  else if(t>1){t=1;s=sat((b-u)/a)}
 }
 const x=p0.clone().addScaledVector(d,s),y=q0.clone().addScaledVector(e,t);
 return {x,y,distance:x.distanceTo(y)}
}
function capsuleBounds(p,q,radius){
 return new T.Box3().setFromPoints([p,q]).expandByScalar(radius)
}
function workBounds(p,margin=0){
 const [w,d,h]=size(p),a=new T.Vector3(p.x-w/2,p.y,p.z-d/2);
 return new T.Box3(a,new T.Vector3(p.x+w/2,p.y+h,p.z+d/2)).expandByScalar(margin)
}
function intersectsBox(a,b,box){
 let lo=0,hi=1;
 for(const dim of ['x','y','z']){
  const d=b[dim]-a[dim];
  if(Math.abs(d)<1e-9){if(a[dim]<box.min[dim]||a[dim]>box.max[dim])return null;continue}
  const ta=(box.min[dim]-a[dim])/d,tb=(box.max[dim]-a[dim])/d;
  lo=Math.max(lo,Math.min(ta,tb));hi=Math.min(hi,Math.max(ta,tb));
  if(lo>hi)return null
 }
 return a.clone().lerp(b,(hi+lo)*.5)
}
function sharedHeader(a,b){
 return a[0]===b[0]&&a[1]===b[1]||a[2]===b[2]&&a[3]===b[3]
}
function routeClearances(paths=null,focus=null){
 const issues=[],segments=[],overlaps=new Map(),clear=.18;
 const items=model.parts.map(p=>[p,workBounds(p)]);
 const add=(kind,i,point,msg,other=null,pid=null,severe=false,gap=null)=>issues.push({kind,line:i,point,msg,other,pid,severe,gap});
 for(const [i,l] of model.links.entries()){
  if(isShaft(l))continue;
  const r=paths?.get(lineTag(l))||route(l),radius=r.diameter/2;
  if(focus!=null&&focus!==i){
   if(!sharedHeader(l,model.links[focus]))for(let j=1;j<r.pts.length;j++){
    const a=r.pts[j-1],b=r.pts[j];
    segments.push({i,l,a,b,radius,box:capsuleBounds(a,b,radius+clear)})
   }
   continue
  }
  const name='L'+String(i+1).padStart(2,'0');
  for(const tip of r.flaws||[])add('bend',i,pointAlong(r,.5).p,name+' · '+tip);
  const hardware=hardwarePlan(r);
  if(hardware.placed.length<r.run.items.length)add('fit',i,pointAlong(r,.5).p,name+' · Insufficient straight length for all fittings.',null,null,true);
  if(r.run.spec.support===2&&hardware.straight.some(s=>s.length>7&&Math.abs(s.dir.y)<.22&&s.p.y>1)){
   add('stand',i,pointAlong(r,.5).p,name+' · Long elevated run without supports.')
  }
  const owned=new Set([l[0],l[2]]);
  const tested=new Set();
  let total=0;
  for(let j=1;j<r.pts.length;j++){
   const a=r.pts[j-1],b=r.pts[j],len=a.distanceTo(b);
   if(len<1e-6)continue;
   const box=capsuleBounds(a,b,radius+clear);
   const entry={i,l,a,b,radius,box,total,end:total+len};
   segments.push(entry);total+=len;
   for(const [p,bounds] of items){
    if(tested.has(p.id)||owned.has(p.id)||!box.intersectsBox(bounds))continue;
    const contact=intersectsBox(a,b,bounds.clone().expandByScalar(radius+clear));
    if(contact){
     add('part',i,contact,name+' · Within the '+title(p)+' envelope.',null,p.id);
     tested.add(p.id)
    }
   }
   if((box.min.x<estate.west||box.max.x>estate.east||box.min.z<estate.north||box.max.z>estate.south)&&!tested.has('edge')){
    add('edge',i,a,name+' · Route crosses the plot boundary.');tested.add('edge')
   }
  }
 }
 // Sweep along the plot. A shared steam nozzle deliberately overlaps until
 // the split, so those coincident branches do not generate false contacts.
 segments.sort((a,b)=>focus==null?a.box.min.x-b.box.min.x:Number(b.i===focus)-Number(a.i===focus));
 for(let i=0;i<segments.length;i++){
  const a=segments[i];if(focus!=null&&a.i!==focus)break;
  for(let j=i+1;j<segments.length;j++){
   const b=segments[j];
   if(focus==null&&b.box.min.x>a.box.max.x)break;
   if(!a.box.intersectsBox(b.box))continue;
   if(a.i===b.i){
    if(Math.max(a.total,b.total)-Math.min(a.end,b.end)<(a.radius+b.radius)*1.8+clear)continue
   }else if(sharedHeader(a.l,b.l))continue;
   const contact=closestLines(a.a,a.b,b.a,b.b),gap=contact.distance-a.radius-b.radius;
   if(gap>=clear)continue;
   const u=Math.min(a.i,b.i),v=Math.max(a.i,b.i),key=u+'/'+v;
   if((overlaps.get(key)?.gap??Infinity)<=gap)continue;
   overlaps.set(key,{u,v,gap,point:contact.x.lerp(contact.y,.5)})
  }
 }
 for(const {u,v,gap,point} of overlaps.values()){
  const label=u===v?'L'+(u+1)+' crosses itself':'L'+(u+1)+' / L'+(v+1);
  add('line',u,point,label+' · '+Math.abs(gap).toFixed(2)+' m '+(gap<0?'overlap':'clearance'),v,null,gap<-.01,gap)
 }
 if(focus==null)for(const p of model.parts.filter(p=>p.k==='cond'&&!airOnly11(model))){
  const f=frameFactor(p),[x,z]=offset(p,f,0),a=new T.Vector3(p.x+x*7,p.y+4.2*f,p.z+z*7),b=new T.Vector3(p.x+x*17,p.y+4.2*f,p.z+z*17);
  for(const [part,box] of items){
   if(part===p)continue;
   const point=intersectsBox(a,b,box.clone().expandByScalar(1.3));
   if(point)add('service',null,point,'Tube pull blocked by '+title(part)+'.',null,part.id)
  }
 }
 return issues.sort((a,b)=>Number(b.severe)-Number(a.severe))
}
