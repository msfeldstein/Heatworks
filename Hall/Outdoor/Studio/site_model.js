// Optional earthworks live with a design. Coordinates are snapped to
// plot metres. Base development is included in the station cost. Additional
// paving, barriers and walkways are priced per placement for the sandbox.
const siteKinds=[
 {name:'Apron',unit:'m²',rate:145,style:'pad',color:'#c7d3d6'},
 {name:'Road',unit:'m',rate:1780,style:'linear',width:8,color:'#87aec2'},
 {name:'Walk',unit:'m',rate:330,style:'linear',width:2.4,color:'#fdca73'},
 {name:'Barrier',unit:'m',rate:240,style:'linear',width:.25,color:'#ee9c75'},
 {name:'Drain',unit:'m',rate:410,style:'linear',width:.6,color:'#7b9ba9'},
 {name:'Lights',unit:'m',rate:290,style:'linear',width:.4,color:'#ffea9a'}
];
function sitePatch(k,a,b){
 const style=siteKinds[k],pad=style.style==='pad';
 const along=Math.abs(b.x-a.x)>=Math.abs(b.z-a.z);
 const x=pad||along?b.x:a.x,z=pad||!along?b.z:a.z;
 return [k,a.x,a.z,x,z]
}
function patchInfo(p){
 const [k,a,b,c,d]=p,opt=siteKinds[k],pad=opt.style==='pad',along=b===d;
 const length=Math.hypot(a-c,b-d),width=pad?Math.abs(a-c):opt.width;
 const w=pad||along?Math.abs(a-c):width,depth=pad||!along?Math.abs(b-d):width;
 const area=pad?w*depth:length,cost=area*opt.rate;
 const x=(a+c)/2,z=(b+d)/2;
 const valid=(pad?Math.min(w,depth)>=1:length>=2&&(along||a===c))&&parcelFits(x,z,w,depth);
 return {k,a,b,c,d,opt,pad,along,x,z,length,width,w,depth,area,cost,valid}
}
function validSite(b){
 if(b.sitePlan===undefined)return true;
 const v=b.sitePlan;
 return !!v&&[v.auto,v.props].every(x=>typeof x==='boolean')&&Array.isArray(v.runs)&&v.runs.length<=240&&
  v.runs.every(a=>Array.isArray(a)&&a.length===5&&siteKinds[a[0]]&&a.every(Number.isInteger)&&patchInfo(a).valid)
}
function civilCost(b){return (b.sitePlan?.runs||[]).reduce((s,k)=>s+patchInfo(k).cost,0)}
function plantApron(b){
 const core=b.parts.filter(p=>!coolers.includes(p.k));
 if(!core.length)return null;
 const bounds=layoutBounds(core),snap=x=>Math.round(x/4)*4;
 const a=Math.max(estate.west,snap(bounds.min.x-6)),c=Math.min(estate.east,snap(bounds.max.x+6));
 const z=Math.max(estate.north,snap(bounds.min.z-7)),d=Math.min(estate.south,snap(bounds.max.z+7));
 return {a,b:z,c,d,w:c-a,x:(a+c)/2,depth:d-z,z:(z+d)/2}
}
function siteConflicts(b,paths){
 const conflicts=[],seen=new Set();
 for(const [i,o] of (b.sitePlan?.runs||[]).entries()){
  const v=patchInfo(o);
  if(![1,2,3,5].includes(v.k))continue;
  const roof=[0,4.8,2.25,1.15,0,8][v.k];
  const min=new T.Vector3(v.x-v.w/2,.05,v.z-v.depth/2),max=new T.Vector3(v.x+v.w/2,roof,v.z+v.depth/2);
  const bounds=new T.Box3(min,max);
  for(const p of b.parts){
   if(bounds.intersectsBox(workBounds(p)))conflicts.push({idx:i,label:v.opt.name+' crosses '+title(p),point:new T.Vector3(p.x,0,p.z)})
  }
  if(!paths)continue;
  for(const [j,l] of b.links.entries()){
   const r=paths.get(lineTag(l));
   if(!r?.run)continue;
   const envelope=bounds.clone().expandByScalar(r.diameter*.5+.12);
   for(let k=1;k<r.pts.length;k++){
    const p=intersectsBox(r.pts[k-1],r.pts[k],envelope);
    if(p&&!seen.has(i+'/'+j)){
     conflicts.push({idx:i,line:j,label:v.opt.name+' · L'+(j+1)+' inside '+roof+' m clearance',point:p});
     seen.add(i+'/'+j);break
    }
   }
  }
 }
 return conflicts
}


// Off-plot shore connection. Follow the same low-frequency river alignment
// as the valley renderer. Terminate under water, past the irregular bank.
// The two crossings are measured separately from process headers.
function shorePath(p){
 const [dx,dz]=offset(p,1,0),x=p.x+13*dx,z=p.z+13*dz;
 const centre=423+25*Math.sin(z*.0072+.72)+11*Math.sin(z*.016);
 const shore=centre-(69+8*Math.cos(z*.012)),mouth=shore+19;
 const each=2+(mouth-x)+p.y+4.15;
 return {x,z,shore,mouth,dx,dz,each,total:each*2}
}