// Persistent design annotations live inside a single assembly. No external
// IDs: a copied train always owns fresh equipment and endpoint identities.
function validLayout(b){
 if(!b.parts.every(p=>p.frameSize===undefined||canFrame(p)&&frameSizes.includes(p.frameSize)))return false;
 const ids=new Set(b.parts.map(p=>p.id));
 const named=o=>o&&typeof o.name==='string'&&o.name.length>0&&o.name.length<=42;
 const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<=12000);
 return (b.groups===undefined||Array.isArray(b.groups)&&b.groups.length<=48&&b.groups.every(o=>named(o)&&
  Array.isArray(o.ids)&&o.ids.length>=2&&new Set(o.ids).size===o.ids.length&&o.ids.every(i=>ids.has(i))))&&
 (b.dimensions===undefined||Array.isArray(b.dimensions)&&b.dimensions.length<=48&&b.dimensions.every(o=>o&&xyz(o.a)&&xyz(o.b)))&&
 (b.views===undefined||Array.isArray(b.views)&&b.views.length<=24&&b.views.every(o=>named(o)&&xyz(o.at)&&
  Number.isFinite(o.yaw)&&Number.isFinite(o.tilt)&&o.tilt>=-1.57&&o.tilt<=1.571&&o.range>=.75&&o.range<=6500&&typeof o.ortho==='boolean'))
}
function pruneLayout(b){
 prunePipework(b);
 if(!b.groups)return;
 const ids=new Set(b.parts.map(p=>p.id));
 for(const g of b.groups)g.ids=g.ids.filter(id=>ids.has(id));
 b.groups=b.groups.filter(g=>g.ids.length>=2);
 if(!b.groups.length)delete b.groups
}
function matchingTrain(b,id,kind){
 const found=new Set([id]);
 for(let changed=true;changed;){
  changed=false;
  for(const l of b.links){
   if((kind==='shaft'&&!isShaft(l))||found.has(l[0])===found.has(l[2]))continue;
   found.add(l[0]);found.add(l[2]);changed=true
  }
 }
 return [...found]
}
const designNumber=n=>Math.abs(n)<1e-7?0:Math.round(n*10000)/10000;
function rigidMove(pivot,delta,turn=0){
 const r=(turn+4)%4;
 return pos=>{
  const [x,z]=offset({r},pos.x-pivot.x,pos.z-pivot.z);
  return {x:designNumber(pivot.x+x+delta.x),z:designNumber(pivot.z+z+delta.z),
   y:designNumber(pos.y+delta.y),r:((pos.r||0)+r)%4}
 }
}
function changeLayout(b,ids,xf,duplicate=false){
 const chosen=new Set(ids),parts=b.parts.filter(o=>chosen.has(o.id)),links=b.links.filter(l=>chosen.has(l[0])&&chosen.has(l[2]));
 if(!parts.length||parts.length!==chosen.size)return null;
 if(duplicate&&(b.parts.length+parts.length>160||b.links.length+links.length>500))return null;
 const result=parts.map(p=>({...p,...xf(p)}));
 if(!result.every(p=>insideSite(p)&&p.y>=0&&p.y<=80))return null;
 const moved=links.map(l=>{
  const spec=b.pipework?.[lineTag(l)];
  if(!spec)return null;
  const copy=clone(spec);
  if(copy.via)copy.via=copy.via.map(([x,y,z])=>{const v=xf({x,y,z});return [v.x,v.y,v.z]});
  if(copy.axis&&xf({x:0,z:0,y:0}).r%2)copy.axis=copy.axis.replace(/[xz]/g,c=>c==='x'?'z':'x');
  return copy
 });
 if(moved.some(o=>o&&!validPipeSpec(o)))return null;
 const remap=new Map();
 result.forEach((p,i)=>{
  const id=duplicate?b.next++:p.id;
  remap.set(p.id,id);
  if(duplicate)b.parts.push({...clone(p),id});else Object.assign(parts[i],p)
 });
 links.forEach(([a,ak,c,ck],i)=>{
  const l=[remap.get(a),ak,remap.get(c),ck];
  if(duplicate)b.links.push(l);
  if(moved[i])storeSpec(b,l,moved[i])
 });
 return ids.map(id=>remap.get(id))
}
function layoutBounds(objects){
 const bounds=new T.Box3();
 objects.forEach(p=>bounds.union(workBounds(p)));
 return bounds
}
function setArrangement(parts,alignment){
 const anchor=parts[0],dim=alignment.at(-1);
 const layouts=new Map(parts.map(p=>[p.id,{x:p.x,y:p.y,z:p.z}]));
 if(alignment.startsWith('space')){
  const sorted=parts.slice().sort((p,q)=>p[dim]-q[dim]),key=dim==='x'?0:1;
  const run=sorted.reduce((sum,p)=>sum+size(p)[key],0);
  const bounds=layoutBounds(sorted);
  const gap=(bounds.max[dim]-bounds.min[dim]-run)/(sorted.length-1);
  if(gap<0)return null;
  let next=bounds.min[dim];
  for(const p of sorted){
   const len=size(p)[key];layouts.get(p.id)[dim]=designNumber(next+len/2);next+=len+gap
  }
 }else if(alignment.startsWith('edge')){
  const dir=alignment.includes('Max')?1:-1,source=workBounds(anchor),extreme=dir===1?'max':'min';
  for(const p of parts){
   const edge=workBounds(p)[extreme][dim];
   layouts.get(p.id)[dim]=designNumber(p[dim]+source[extreme][dim]-edge)
  }
 }else{
  for(const p of parts)layouts.get(p.id)[dim]=anchor[dim]
 }
 return layouts
}
// Return the smallest translation that lines up either an axis, centre, face
// or maintenance aisle with a neighboring part. Only the moving axis changes.
function layoutGuide(active,rest,dim,tolerance,aisle){
 let score=tolerance,best=null;
 const centers=parts=>parts.map(o=>{
  const box=workBounds(o);
  return {part:o,lo:box.min[dim],hi:box.max[dim],mid:(box.min[dim]+box.max[dim])*.5}
 });
 const both=centers(rest);
 for(const a of centers(active))for(const b of both){
  const pairs=[['mid','mid',0],['lo','lo',0],['hi','hi',0],['lo','hi',aisle],['hi','lo',-aisle]];
  for(const [ka,kb,gap] of pairs){
   const shift=b[kb]-a[ka]+gap;
   if(Math.abs(shift)<score){
    score=Math.abs(shift);
    best={shift,from:a.part,to:b.part,value:b[kb]+gap,gap,dim,center:ka==='mid'}
   }
  }
 }
 return best
}
