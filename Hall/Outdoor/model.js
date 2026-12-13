// Dimensions in metres, local X, Z, Y. Reference envelopes, not supplier drawings.
const envelope={fire:[32,28,68],atom:[68,56,59],gas:[44,25,42],geo:[28,22,13],
 hp:[9.2,6.8,6.8],ip:[9.6,7.2,7.4],lp:[10.8,8,8.4],gen:[11.6,7.6,8.2],rh:[7.2,6.8,10.4],
 cond:[14,9,11],open:[8,6.8,9],closed:[8,6.4,7.4],pump:[5.04,3.84,3.6],cw:[8.4,7.6,6.5],
 wet:[80,80,116],hybrid:[98.75,16.5,17],dry:[78,45,26],river:[22,16,8]};
const frameSizes=[100,125,165];
function canFrame(p){return ['hp','ip','lp','gen','cond','rh','pump','cw','open','closed'].includes(p.k)}
function frameFactor(p){return canFrame(p)&&frameSizes.includes(p.frameSize)?p.frameSize*.01:1}
function frameBase(p){const f=frameFactor(p);return f===1?p:{...p,frameSize:100,y:p.y/f,fabrication:f}}
function dims(p){
 const f=frameFactor(p);
 if(f!==1)return envelope[p.k].map(q=>Math.round(q*f*1000)/1000);
 return p.k==='wet'&&p.cells?[98.75,16.5,15.55]:envelope[p.k]}
// Y is vertical, Z runs south. The original plant examples stay near the
// east edge of the parcel. Widen to the west without transforming earlier yard coordinates.
const estate=Object.freeze({west:-1500,east:300,north:-600,south:600,mid:-600,width:1800,depth:1200});
const parcelFits=(x,z,w=0,d=0)=>x-w/2>=estate.west&&x+w/2<=estate.east&&z-d/2>=estate.north&&z+d/2<=estate.south;
function insideSite(p){const [w,d]=size(p);return parcelFits(p.x,p.z,w,d)}
// A pre-upgrade model may fit the former reactor pad right at the fence.
 // Keep its original coordinates and links. New placements always use insideSite.
function savedEnvelopeFits(p){
 if(insideSite(p))return true;
 if(p.k!=='atom')return false;
 const [w,d]=p.r%2?[46,52]:[52,46];
 return Math.abs(p.x)+w/2<=300&&Math.abs(p.z)+d/2<=200
}
function sockets(p,q,dry){
 const f=frameFactor(p);
 if(f!==1)return sockets(frameBase(p),q,dry).map(t=>({...t,x:f*t.x,y:f*t.y,z:f*t.z}));
 const [w,d,h]=dims(p),[,ow,od,oh]=types[p.k];
 return localSockets(p,q,dry).map(v=>{
  const t={...v,x:v.x*w/ow,y:v.y*h/oh,z:v.z*d/od};
  if(p.k==='cond'){
   if(v.service==='steam'){t.y=11;t.z=0}
   else if(v.service==='water'){t.y=1.35;t.z=v.z*1.45}
   else {t.z=v.key==='ret'?-2:2;t.y=4.2}
  }else if(coolers.includes(p.k)){
   t.x=-w/2;t.z=v.key==='hot'?-3:3;t.y=v.key==='hot'?(p.k==='river'?2:10):p.k==='dry'?14:1.85
  }else if(sources.includes(p.k)){
   if(v.service==='steam'){t.y={fire:38,gas:23,atom:22,geo:8}[p.k];t.z=v.z*2}
   else {t.x=v.x*2;t.y=4.2}
  }
  return t
 })
}
function positionSet(b,coords){
 for(const p of b.parts)if(coords[p.id])[p.x,p.z,p.y=0,p.r=0]=coords[p.id];
 return b
}
function riverbend(b){
 return positionSet(b,{1:[-57,-5],2:[-22,0,12],3:[-25,-17,3],4:[-10,0,12],5:[2,0,12],6:[2,0],7:[-11,14],8:[-28,14],9:[97,-48],10:[15.2,0,12],11:[39,1]})
}
function convertLayout(b,site=false){
 // Preserve joined shaft centre distances. Spread out the large shared equipment.
 for(const p of b.parts){p.x*=2;p.z*=2;p.y=p.y===5?12:p.y*2}
 const source=b.parts.find(p=>sources.includes(p.k)),sink=b.parts.find(p=>coolers.includes(p.k)),cw=b.parts.find(p=>p.k==='cw'),cond=b.parts.find(p=>p.k==='cond');
 if(site){
  if(source)Object.assign(source,{x:-94,z:0});
  if(sink)Object.assign(sink,{x:155,z:-52,r:0});
  if(cw)Object.assign(cw,{x:92,z:2,r:0});
  if(cond)Object.assign(cond,{x:74,z:0,r:0})
 }else{
  for(const p of [source,sink,cw])if(p){
   if(p===sink){p.x=110;p.z=-50}
   if(p===source){p.x=-85;p.z=-5}
   if(p===cw){p.x=50;p.z=0}
  }
 }
 return b
}
function cwDiameter(){
 const src=model.parts.find(p=>sources.includes(p.k))?.k;
 const normal={atom:5.6,fire:2,gas:1.9,geo:1.65}[src]||2;
 return normal*(model.parts.some(p=>p.k==='river')?1.3:1)
}
// Screening allowance for cost beyond the included length. The rates are
// assumptions. Hydraulic head is calculated independently of capital.
function yardCost(){
 const rates={steam:8000,water:3500,tap:1800,drain:1400,cool:5000,warm:5000,air:5500};
 const spans=new Map();
 let metres=0,cost=0;
 for(const l of model.links){
  if(isShaft(l))continue;
  const path=route(l),water=['cool','warm'].includes(path.service);
  const run=installedLength(l,path,spans);metres+=run;cost+=run*rates[path.service]*(water?path.diameter/2:1)
 }
 return metres>260?cost*(metres-260)/metres:0
}
function lineHead(q){
 let head=0,suction=0,metres=0,fit=0;
 for(const l of model.links){
  if(!['k','del','ret'].includes(l[1]))continue;
  const r=route(l),v=q/(Math.PI*r.diameter**2/4),dynamic=v*v/(2*9.81);
  let angle=0,prev;
  for(let i=1;i<r.pts.length;i++){
   const u=r.pts[i].clone().sub(r.pts[i-1]);
   if(u.length()<1e-5)continue;
   if(prev)angle+=prev.angleTo(u);
   prev=u
  }
  const fittings=.3*angle/(Math.PI/2)*dynamic;
  const loss=.017*r.len/r.diameter*dynamic+fittings;
  fit+=fittings;head+=loss;metres+=r.len;
  if(l[1]==='k')suction+=loss
 }
 return {head,suction,metres,fit}
}
function tubeClearance(p){
 const f=frameFactor(p),[dx,dz]=offset(p,12*f,0),zone={...p,x:p.x+dx,z:p.z+dz};
 const collision=model.parts.filter(o=>o.id!==p.id&&segmentHits(new T.Vector3(zone.x-dx*5/12,p.y+4*f,zone.z-dz*5/12),new T.Vector3(zone.x+dx*5/12,p.y+4*f,zone.z+dz*5/12),o,1.3));
 return collision.length?'<p class="warn12">Tube removal path obstructed by '+collision.map(title).join(', ')+'. Maintenance advisory only.</p>':pair('Tube removal axis','Clear')
}
