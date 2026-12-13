// Grade the plan between the first and last nozzle stubs. Preserve original
// plan coordinates, put surplus drop on existing vertical legs and refuse
// impossible slopes. No hydraulic energy is created by moving a waypoint.
function fallProposal(r,percent){
 if(!r?.run||r.run.hood||r.offset||!Number.isFinite(percent)||percent<0||percent>20)return {error:'Choose a standard route and a fall from 0 to 20%.'};
 const corners=r.corners.map(p=>p.clone()),start=corners[1],end=corners.at(-2);
 if(corners.length<4)return {error:'Add two nozzle leads before grading the run.'};
 if(start.y>corners[0].y+.001||end.y<corners.at(-1).y-.001)return {error:'A nozzle points uphill. Reorient the machine or route as a pumped line.'};
 const lengths=corners.slice(2,-1).map((p,i)=>Math.hypot(p.x-corners[i+1].x,p.z-corners[i+1].z));
 const horizontal=lengths.reduce((s,v)=>s+v,0),vertical=lengths.filter(v=>v<1e-5).length;
 if(horizontal<.2)return {error:'No horizontal run between nozzle leads.'};
 const fall=start.y-end.y,min=percent*.01*horizontal;
 if(fall<min-.00001)return {error:'Need '+(min-fall).toFixed(2)+' m additional drop between the leads.'};
 const gradient=vertical?percent*.01:fall/horizontal;
 let y=start.y;
 for(const [i,d] of lengths.entries()){
  y-=d<1e-5?(fall-min)/vertical:d*gradient;
  corners[i+2].y=y
 }
 const via=cleanBends(corners).slice(1,-1).map(p=>p.toArray().map(designNumber));
 const spec={...r.run.spec,via,axis:'direct'};
 if(!validPipeSpec(spec))return {error:'Graded run exceeds the waypoint or elevation limit.'};
 return {spec,grade:gradient*100,fall,horizontal}
}
function gravitySummary(r){
 let climb=0,level=0,below=0;
 for(let i=1;i<r.pts.length;i++){
  const q=r.pts[i-1],p=r.pts[i],d=q.distanceTo(p);
  climb+=Math.max(0,p.y-q.y);
  if(Math.abs(p.y-q.y)<.00001)level+=d;
  const a=q.y+r.diameter*.5,b=p.y+r.diameter*.5;
  if(a<0&&b<0)below+=d;else if(a*b<0)below+=d*Math.abs(Math.min(a,b)/(b-a))
 }
 return {climb,level,below}
}