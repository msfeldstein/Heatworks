// Finished levels relative to the plant survey datum, in metres. A retained
// cut removes both terrain and paving. A raised pad occupies the same plan.
function gradeBox(g){
 return {w:g.x-g.w/2,e:g.x+g.w/2,n:g.z-g.d/2,s:g.z+g.d/2}
}
function gradeWithin(g,x,z,pad=0){
 return Math.abs(x-g.x)<=g.w/2-pad&&Math.abs(z-g.z)<=g.d/2-pad
}
function findGrade(b,p){
 const [w,d]=size(p);
 return (b.grades||[]).find(a=>Math.abs(a.x-p.x)+w/2<=a.w/2-.42+.00001&&Math.abs(a.z-p.z)+d/2<=a.d/2-.42+.00001)
}
function gradeList(b){
 return [...(b.grades||[]),...(b.district?.others||[]).flatMap(r=>r.unit?.grades||[])]
}
function gradeOverlap(g,h){
 return Math.abs(g.x-h.x)<(g.w+h.w)/2-.0001&&Math.abs(g.z-h.z)<(g.d+h.d)/2-.0001
}
function validGrades(b){
 const items=b.grades;
 if(items!==undefined&&(!Array.isArray(items)||items.length>16))return false;
 if(items?.some((g,i)=>!g||!['x','z','w','d','y','slab','soil','concrete'].every(k=>Number.isFinite(g[k]))||
  g.w<3||g.w>320||g.d<3||g.d>320||g.y< -18||g.y>12||g.slab<.12||g.slab>4||
  g.soil<0||g.soil>1e5||g.concrete<0||g.concrete>1e6||!parcelFits(g.x,g.z,g.w,g.d)||
  items.slice(0,i).some(t=>gradeOverlap(t,g))))return false;
 for(const p of b.parts)if(p.y<0){
  const grade=findGrade(b,p);
  if(!grade||p.y<grade.y-.0001)return false
 }
 return true
}
function gradeQuantities(g){
 const area=g.w*g.d,base=g.y-g.slab;
 const soil=area*Math.abs(base),perimeter=2*(g.w+g.d),wall=.35;
 const concrete=area*g.slab+(perimeter-4*wall)*wall*Math.abs(g.y);
 return {area,cut:base<0?soil:0,fill:base>0?soil:0,concrete,cost:soil*g.soil+g.concrete*concrete}
}
function fitGrade(b,ids,gap=3){
 const pieces=b.parts.filter(p=>ids.includes(p.id));
 if(!pieces.length)return null;
 const box=layoutBounds(pieces),mid=box.getCenter(new T.Vector3()),extent=box.getSize(new T.Vector3());
 return {x:designNumber(mid.x),z:designNumber(mid.z),w:Math.ceil(extent.x+2*gap),d:Math.ceil(extent.z+2*gap),y:-6,slab:.75,soil:32,concrete:390}
}
function reviseGrade(b,record,index,ids=[]){
 const trial=clone(b),list=trial.grades??=[];
 if(!Number.isInteger(index)||index< -1||index>=list.length||!record&&index<0)return {error:'Select an excavation or pad.'};
 if(record){
  if(index===-1)list.push(clone(record));else list[index]=clone(record);
  if(gradeList(trial).some(g=>g!==list[index===-1?list.length-1:index]&&gradeOverlap(g,record)))return {error:'Earthworks overlap. Shift or resize the footprint.'}
 }else{
  list.splice(index,1);if(!list.length)delete trial.grades
 }
 const changed=new Map();
 for(const id of ids){
  const p=trial.parts.find(q=>q.id===id);if(!p)return {error:'Selection changed. Reopen Site.'};
  if(record&&findGrade(trial,p)!==list[index===-1?list.length-1:index])return {error:title(p)+' does not fit inside the walls.'};
  const y=record?.y??0;
  if(p.fixed&&p.y!==y)return {error:title(p)+' is locked. Unlock it in Index first.'};
  changed.set(id,[0,y-p.y,0]);p.y=y
 }
 followRuns(trial,changed);
 const conflict=followSpans(trial,new Map(b.parts.map(p=>[p.id,p])));
 if(conflict)return {error:conflict};
 if(!validBay(trial))return {error:'Check plot limits and that all below-grade bases fit above a slab. Lift occupants before removing the pit.'};
 return {trial}
}
// Partition a rectangle around several cuts. Non-overlapping output also
// keeps material seams from flickering where adjacent pours meet.
function trimApron(rect,grades){
 let pieces=[rect];
 for(const g of grades||[]){
  const cut=gradeBox(g);
  pieces=pieces.flatMap(b=>{
   const w=Math.max(b.w,cut.w),e=Math.min(b.e,cut.e),n=Math.max(b.n,cut.n),s=Math.min(b.s,cut.s);
   if(w>=e||n>=s)return [b];
   return [{...b,e:w},{...b,w:e},{w,e,n:b.n,s:n},{w,e,n:s,s:b.s}].filter(q=>q.e-q.w>.00001&&q.s-q.n>.00001)
  })
 }
 return pieces
}
function gradeFrame(b,xf,turn){
 for(const g of b.grades||[]){
  const p=xf({x:g.x,y:0,z:g.z});g.x=p.x;g.z=p.z;
  if(turn%2)[g.w,g.d]=[g.d,g.w]
 }
}
function gradeCost(b){return (b.grades||[]).reduce((n,g)=>n+gradeQuantities(g).cost,0)}
