// Free thermal growth in mm per m. Selected SI points from ASHRAE
// Fundamentals (2017), Pipe Design, Table 13. Extrapolation above 304 C
// is indicated in the inspector. Values are compared to erection, not -18 C.
function steelStrain(t,stainless=false){
 const col=stainless?2:1;
 const table=[[-18,0,0],[4,.25,.38],[27,.51,.75],[60,.88,1.31],[100,1.35,1.98],
  [138,1.82,2.64],[182,2.4,3.43],[204,2.69,3.83],[304,4.11,5.65]];
 for(let j=1;j<table.length;j++){
  const a=table[j-1],b=table[j];
  if(t<=b[0])return a[col]+(t-a[0])/(b[0]-a[0])*(b[col]-a[col])
 }
 return table.at(-1)[col]+(t-304)*(stainless?.019:.0156)
}
function boreStress(bore,wall,internal,external=.101325){
 const a=bore*.5,b=a+wall;
 return (internal-external)*(a*a+b*b)/(b*b-a*a)
}
function metalStats(row,r,installed=r.len){
 const {count,outer,bore,wall,od,flow:f}=row,stainless=row.spec.finish===1;
 const density=stainless?7950:7850,erect=row.spec.fitTemp??15;
 const steelMass=count*density*Math.PI*(outer*outer-bore*bore)*.25;
 const jacketMass=count*Math.PI*(od*od-outer*outer)*.25*[100,210,135][row.spec.lag??0];
 const contents=f?.inlet?.v>0?row.area/f.inlet.v:0;
 const pressure=row.grade?Math.max(...row.grade.profile.map(o=>o.pressure))*.001:(f?.inlet.p??0)*.1;
 const hoop=boreStress(bore,wall,pressure);
 const trans=(f?.inlet.t+f?.outlet.t)*.5;
 const strain=steelStrain(trans,stainless)-steelStrain(erect,stainless);
 const growth=strain*r.len;
 const longest=hardwarePlan(r).straight.sort((a,b)=>b.length-a.length)[0];
 return {density,steelMass,jacketMass,contents,weight:(steelMass+jacketMass+contents)*lineGravity/1000,
  installed:steelMass*installed/1000,volume:row.area*installed,hoop,pressure,trans,erect,strain,growth,longest,
  axial:(longest?.length||0)*strain,extrapolated:trans>304}
}
// Insert a physical dogleg in the longest axial straight. Use the original
// corner vertices as the editable design points. A player can subsequently
// shift, widen, raise or remove individual bends.
function loopOptions(r){
 if(!r.run||r.run.hood||r.offset||r.corners.length>22)return [];
 const radius=r.diameter*r.run.bend.ratio;
 const width=Math.max(1.55,radius*2.42),depth=Math.max(2.55,radius*3.8);
 const plan=hardwarePlan(r);
 const candidates=plan.straight.filter(s=>s.length>width+2*radius+.55&&Math.max(Math.abs(s.dir.x),Math.abs(s.dir.z),Math.abs(s.dir.y))>.999999).sort((a,b)=>b.length-a.length);
 const options=[];
 for(const leg of candidates){
  const m=leg.p.clone().lerp(leg.q,.5);
  const idx=r.corners.findIndex((p,j)=>j>0&&new T.Line3(r.corners[j-1],p).closestPointToPoint(m,true,new T.Vector3()).distanceTo(m)<.0002);
  if(idx<1)continue;
  const k=['x','z','y'].find(v=>Math.abs(leg.dir[v])>.999999);
  const faces=k==='y'?['x','z']:[k==='x'?'z':'x','y'];
  for(const dim of faces)for(const sign of [1,-1]){
   const a=m.clone().addScaledVector(leg.dir,-width*.5),d=m.clone().addScaledVector(leg.dir,width*.5);
   const b=a.clone(),c=d.clone();b[dim]+=depth*sign;c[dim]+=depth*sign;
   const full=r.corners.slice();full.splice(idx,0,a,b,c,d);
   const via=full.slice(1,-1).map(p=>p.toArray());
   if(!validPipeSpec({...r.run.spec,via}))continue;
   const label=({x:['East','West'],z:['South','North'],y:['Up','Down']})[dim][sign===1?0:1];
   if(dim==='y'&&sign<0&&b.y<r.diameter*.5)continue;
   options.push({label,via,idx,depth,width,point:b.clone().lerp(c,.5),length:leg.length,k})
  }
  if(options.length)break
 }
 return options
}
