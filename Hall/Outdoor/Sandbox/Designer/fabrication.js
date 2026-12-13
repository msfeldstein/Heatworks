// NPS, outside diameter, Sch 40 wall, Sch 80 wall in mm.
// Dimensional selection only. See PlantDesigner.md for the table reference.
const scheduleRows=[
 [2,60.32,3.91,5.54],[3,88.9,5.49,7.62],[4,114.3,6.02,8.56],[6,168.28,7.11,10.97],
 [8,219.08,8.18,12.70],[10,273,9.27,15.09],[12,323.8,10.31,17.48],[14,355.6,11.13,19.05],
 [16,406.4,12.7,21.44],[18,457.2,14.27,23.83],[20,508,15.09,26.19],[24,609.6,17.48,30.96]
];
const stockSections=scheduleRows.flatMap(([nps,od,a,b])=>[a,b].map((wall,i)=>({
 label:'NPS '+nps+' · Sch '+(i?80:40),bore:Math.round((od-2*wall)*100)/100,od,wall
})));
const jointNames=['Butt weld','Flange pair','Expansion joint','Reducer','Anchor','Hanger'];
// Fractions are stored as tenths of one percent of developed length.
// A reducer affects all later spools until another transition.
function validJoints(js){
 return Array.isArray(js)&&js.length<=24&&js.every((j,i)=>Array.isArray(j)&&j.length===3&&j.every(Number.isInteger)&&
  j[0]>=5&&j[0]<=995&&j[1]>=0&&j[1]<jointNames.length&&j[2]>=25&&j[2]<=7500&&(!i||js[i-1][0]<j[0]))
}
function spoolLayout(r){
 if(!r.run?.spec?.joints?.length||r.run.hood)return [];
 const plan=hardwarePlan(r),rows=[];
 let start=0,mm=r.run.id;
 for(const [index,[fraction,kind,to]] of r.run.spec.joints.entries()){
  const at=fraction*r.len/1000,{p,dir}=pointAlong(r,at/r.len);
  const end=kind===3?to:mm;
  const half=Math.min(1.8,Math.max(.08,r.diameter*[.04,.16,.46,.6,.32,.16][kind]));
  const clear=plan.straight.some(s=>s.start+half<=at&&at<=s.end-half)&&
   !plan.placed.some(t=>Math.abs(t.at-at)<t.half+half)&&(index===0||rows.at(-1).at+rows.at(-1).half<at-half);
  const ratio=mm/end;
  const k=kind===2?.32:kind===3?(end>mm?(1-ratio**2)**2:.42*(1-1/ratio**2)*ratio**4):0;
  rows.push({index,kind,start,at,p,dir,half,mm,end,k,clear,name:jointNames[kind]});
  start=at;mm=end
 }
 return rows
}
function resizedSection(path,mm){
 const bore=mm*.001,outer=bore+path.wall*2,od=outer+path.jacket*.002;
 return {...path,id:mm,bore,outer,od,diameter:od*Math.sqrt(path.count),area:path.count*Math.PI*bore*bore*.25}
}
function spoolSegments(path){
 let start=0,mm=path.id;const spans=[];
 for(const row of path.cuts||[]){
  spans.push({...resizedSection(path,mm),start,len:row.at-start,end:row.at,localK:row.k,cuts:null});
  mm=row.end;start=row.at
 }
 spans.push({...resizedSection(path,mm),start,len:path.len-start,end:path.len,localK:0,cuts:null});
 return spans
}
function sectionAt(path,x){
 if(!path.cuts?.length)return path;
 const last=path.cuts.findLast(r=>r.at<x-.000001);
 return last&&last.end!==path.id?resizedSection(path,last.end):path
}
function spoolFriction(run,q,rho,mu){
 let head=0,pipe=0,minor=0,velocity=0,re=0,factor=0;
 for(const part of spoolSegments(run)){
  const fraction=part.len/Math.max(run.len,.000001);
  // Existing elbow and accessory loss coefficients are apportioned by
  // length in a liquid group. Changes of section use upstream velocity.
  part.k=run.k*fraction+part.localK;
  const h=friction(part,q,rho,mu);
  pipe+=h.pipe;minor+=h.minor;head+=h.head;factor+=h.factor*fraction;
  if(Math.abs(h.velocity)>=Math.abs(velocity)){velocity=h.velocity;re=h.re}
 }
 return {head,pipe,minor,velocity,re,factor,dp:head*rho*lineGravity/100000}
}
function fabricationMoney(path,length){
 const scale=path.len?length/path.len:0;
 const combined={straight:0,cladding:0,bends:0,fittings:0,total:0,shop:0};
 const parts=spoolSegments(path);
 for(const s of parts){
  const local=estimatePipeMoney({...s,items:[],turns:path.turns*s.len/Math.max(.0001,path.len)},s.len*scale);
  for(const k of ['straight','bends','cladding'])combined[k]+=local[k]
 }
 const base=estimatePipeMoney({...path,cuts:null},length);
 combined.shop=path.cuts.reduce((sum,j)=>sum+[290,1270,3900,1800,1300,740][j.kind]*Math.max(.4,(j.mm/350)**.85)*path.count,0);
 combined.fittings=base.fittings+combined.shop;
 combined.total=combined.straight+combined.bends+combined.cladding+combined.fittings;
 return combined
}
function spoolGeometry(r,cuts){
 const pieces=[];let pts=[r.pts[0]],dist=0,j=0,mm=r.run.id;
 const finish=()=>{if(pts.length>=2)pieces.push({pts,diameter:resizedSection(r.run,mm).diameter})};
 for(let i=1;i<r.pts.length;i++){
  const p=r.pts[i-1],q=r.pts[i],end=dist+q.distanceTo(p);
  while(j<cuts.length&&cuts[j].at<=end){
   const cut=cuts[j++];
   if(cut.kind!==3)continue;
   if(pts.at(-1).distanceTo(cut.p)>1e-6)pts.push(cut.p);
   finish();pts=[cut.p];mm=cut.end
  }
  if(pts.at(-1).distanceTo(q)>1e-6)pts.push(q);
  dist=end
 }
 finish();return pieces
}
function autoJoints(r,m,kind=0){
 const n=Math.min(25,Math.ceil(r.len/m)),out=[];
 const plan=hardwarePlan(r),gap=Math.max(.18,r.diameter*(kind===0?.1:.4));
 for(let i=1;i<n;i++){
  const target=r.len*i/n;let best=0,score=Infinity;
  for(const s of plan.straight){
   const low=s.start+gap,high=s.end-gap;if(low>=high)continue;
   const at=clamp(target,low,high);
   if(Math.abs(at-target)>=score||plan.placed.some(t=>Math.abs(t.at-at)<t.half+gap))continue;
   best=at;score=Math.abs(at-target)
  }
  const q=Math.round(1000*best/r.len);
  if(score<Infinity&&q>=5&&q<=995&&(!out.length||out.at(-1)[0]+1000*gap/r.len<q))out.push([q,kind,Math.round(r.run.id)])
 }
 return out
}
