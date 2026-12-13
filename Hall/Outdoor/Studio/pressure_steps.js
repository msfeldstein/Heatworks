// Local loss events for steam only. Integrate the energy equation on
// the straight intervals, with a pressure jump (constant h) at fittings.
// A bend is lumped at the middle of its arc. Losses on a smooth offset
// and any fitting that cannot be fitted remain distributed.
function steamSteps(path,r){
 const chain=[0],points=[];
 for(let i=1;i<r.pts.length;i++)chain.push(chain.at(-1)+r.pts[i-1].distanceTo(r.pts[i]));
 const n=Math.min(16,Math.max(3,Math.ceil(path.len/15)));
 for(let i=1;i<n;i++)points.push({x:path.len*i/n,k:0,name:''});
 for(const e of r.elbows){
  const x=(chain[e.startIndex]+chain[e.endIndex])*.5;
  if(x>0&&x<path.len)points.push({x,k:path.bend.K*e.theta*2/Math.PI,name:'Bend '+e.i})
 }
 if(path.items.length)for(const item of hardwarePlan(r).placed){
  points.push({x:item.at,k:fittingK(item.item),name:fittings[item.item[0]].name})
 }
 points.sort((a,b)=>a.x-b.x);
 const spare=Math.max(0,path.k-points.reduce((s,p)=>s+p.k,0));
 const steps=[];
 let cursor=0;
 for(const {x,k,name} of [...points,{x:path.len,k:0,name:''}]){
  const len=x-cursor;
  if(len>0)steps.push({x,len,k:spare*len/path.len,name:''});
  if(k>0)steps.push({x,len:0,k,name});
  cursor=x
 }
 return steps
}
function steamTrace(path,inlet,mass,ambient,properties){
 let state=inlet,dp=0,wall=0,major=0,minor=0,peak=0,surface=0,re=0,factor=0,limited=false;
 const profile=[],flux=mass/path.area;
 const add=(x,name,drop=0)=>profile.push({x,name,drop,p:state.p,t:state.t,h:state.h,s:state.s,v:state.v*flux,dry:state.x,wall,dp});
 add(0,'Inlet');
 for(const step of path.steps){
  const vel=flux*state.v,Re=flux*path.bore/state.mu,F=darcyFactor(Re,path.finish.rough*.001/path.bore);
  const dynamic=vel*vel/(2*lineGravity),a=dynamic*F*step.len/path.bore,b=dynamic*step.k;
  const drop=(a+b)*lineGravity/(state.v*1e5);
  major+=a;minor+=b;
  factor+=F*step.len/path.len;re+=Re*step.len/path.len;
  if(step.len>0){
   const heat=shellTransfer(path,state.t,ambient,7);
   wall+=Math.min(heat.w*path.count*step.len/1000,mass*Math.max(0,state.h-22));
   surface=Math.max(surface,heat.surface)
  }
  peak=Math.max(peak,vel);
  dp+=drop;
  const p=inlet.p-dp,h=inlet.h-wall/mass;
  if(!(p>=.05&&p<=300&&h>=20&&Number.isFinite(h))){limited=true;break}
  state=properties(p,h);
  peak=Math.max(peak,flux*state.v);add(step.x,step.name,drop)
 }
 return {inlet,outlet:state,mass,velocity:peak,re,factor,pipe:major,minor,head:major+minor,dp,wall,surface,
  dh:wall/mass,limited,drop:dp/inlet.p,profile}
}
