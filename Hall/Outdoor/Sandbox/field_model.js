// Alternate outdoor heat islands. A heliostat patch is a separate, movable
// plan item. Prices are relative to the reference installation, see Heat.md.
const fieldSettings={
 5:{water:45,tonne:42,hhv:19.8},
 6:{flux:940,store:10,height:140,start:11,sun:0},
 mirror:{rows:11,cols:11,pitch:21,clean:95,track:1}
};
const fieldLimits={water:[20,60,1],tonne:[0,300,1],hhv:[16,22,.1],
 flux:[100,1100,5],store:[0,18,1],height:[80,220,5],start:[0,23,1],sun:[0,2,1],
 rows:[2,14,1],cols:[2,14,1],pitch:[18,32,1],clean:[45,100,1],track:[0,1,1]};
function fieldOptions(p){return {...fieldSettings[p.furnace||p.k],...p.field}}
function validField(p){
 if(p.furnace!==undefined&&(p.k!=='fire'||![5,6].includes(p.furnace)))return false;
 if(p.field===undefined)return true;
 const spec=fieldSettings[p.furnace||p.k];
 return !!spec&&!!p.field&&typeof p.field==='object'&&!Array.isArray(p.field)&&
  Object.entries(p.field).every(([k,v])=>{
   if(!Object.hasOwn(spec,k))return false;
   const [a,b,s]=fieldLimits[k];return Number.isFinite(v)&&v>=a&&v<=b&&Math.abs((v-a)/s-Math.round((v-a)/s))<1e-6
  })
}
function thermalSize(p){
 if(p.furnace===5)return [48,36,58];
 if(p.furnace===6)return [78,61,fieldOptions(p).height+9];
 const e=fieldOptions(p);
 return [e.pitch*e.cols,e.pitch*e.rows,15]
}
function fieldSource(b=model){return b.parts.find(p=>p.furnace)}
function woodBalance(p){
 const e=fieldOptions(p),water=e.water*.01;
 const heat=194.89,energy=e.hhv*(1-water); // GJ / delivered metric tonne
 const rate=heat*3.6/energy;
 // HHV efficiency referenced to 45% water. Incremental water is warmed
 // and evaporated. A small dry-fuel loss remains in all cases.
 const efficiency=clamp(.775-2.62*(water/(1-water)-.45/.55)/e.hhv,.62,.855);
 const fuel=e.tonne*1.05505585/energy;
 const steam=heat*efficiency;
 return {heat,steam,fuel,rate,energy,efficiency,aux:Math.max(-.29,(rate-64.43)*.009),hours:8760,cost:0}
}
function receiverCenter(source){
 const [a,b]=offset(source,-21,-6);
 return new T.Vector3(source.x+a,source.y+fieldOptions(source).height,source.z+b)
}
function sunVector(t,condition){
 const daylight=[13.6,11.8,9.3][condition];
 const u=(t-12)/daylight;
 const noon=[65,51,32][condition]*Math.PI/180;
 const altitude=noon*Math.max(0,Math.cos(u*Math.PI));
 const azimuth=u*[3.84,3.21,2.31][condition];
 return new T.Vector3(-Math.sin(azimuth)*Math.cos(altitude),altitude>0&&Math.abs(u)<.5?Math.sin(altitude):0,Math.cos(azimuth)*Math.cos(altitude))
}
function mirrorMetrics(p,target){
 const {rows,cols,clean,pitch,track}=fieldOptions(p);
 const direction=target.clone().sub(new T.Vector3(p.x,p.y+7.7,p.z)),distance=direction.length();
 direction.normalize();
 const count=rows*cols,area=120*count;
 // Simple geometric intercept + atmospheric screen. The cosine term
 // is the bisector between the solar and reflected directions.
 const atmo=Math.exp(-distance*.00023),aim=1/(1+(distance/1420)**2);
 const block=clamp(.67+direction.y*.58+(pitch-21)*.012,.48,.975);
 const ideal=track*atmo*aim*block*.93*(clean/100)*.895;
 return {id:p.id,area,count,distance,ideal,direction,pitch}
}
function collectorAt(f,sun,flux){
 if(sun.y<=0)return 0;
 const cosine=Math.sqrt(clamp((1+f.direction.dot(sun))*.5,0,1));
 const shade=clamp(sun.y*f.pitch*.084,0,1);
 return flux*f.area*1e-6*f.ideal*shade*cosine
}
function saltDay(supply,store,start,power){
 // A cyclic-storage calculation, warm up until midnight energy repeats.
 // Hour blocks dispatch in the selected daily window. Continuous shortfall
 // counts in full-load equivalents, it does not trigger a fresh turbine solve.
 const capacity=store*50,step=.9975,loss=.9992;
 let state=0,lower=0,upper=capacity,day=[],summary;
 for(let turn=0;turn<42;turn++){
  const initial=state;
  day=[];summary={heat:0,waste:0,charge:0,use:0,leak:0,direct:0,fromTank:0,initial};
  for(let t=0;t<24;t++){
   const q=supply[t],t0=(t+24-start)%24,request=t0<16?power:0;
   const direct=Math.min(q,request),standby=state*(1-loss);
   state-=standby;
   const take=Math.min(state,(request-direct)/step);
   state-=take;
   const charge=Math.max(0,Math.min(q-direct,(capacity-state)/step));
   state+=charge*step;
   const use=direct+take*step,waste=Math.max(0,q-direct-charge),leak=standby+(charge+take)*(1-step);
   summary.heat+=q;summary.waste+=waste;summary.charge+=charge;summary.use+=use;
   summary.leak+=leak;summary.direct+=direct;summary.fromTank+=take*step;
   day.push({t,q,request,charge,take,direct,use,state,waste,leak})
  }
  if(Math.abs(initial-state)<.0000001||turn===41)break;
  if(state>initial)lower=initial;else upper=initial;
  if(turn>0)state=(lower+upper)*.5
 }
 return {capacity,day,...summary,end:state,hours:summary.use/power}
}


function towerBalance(b,p){
 const e=fieldOptions(p),target=receiverCenter(p),m=b.parts.filter(q=>q.k==='mirror').map(q=>mirrorMetrics(q,target));
 let count=0,area=0;
 for(const item of m){count+=item.count;area+=item.area}
 const at=t=>{
  const sun=sunVector(t,e.sun);
  const normalized=sun.y/sunVector(12,e.sun).y;
  const flux=e.flux*Math.pow(Math.max(0,normalized),.37);
  const gross=m.reduce((a,q)=>a+collectorAt(q,sun,flux),0);
  return {gross,flux,net:clamp(gross-2.35,0,120)}
 };
 const noon=at(12),heat=clamp(noon.net,5,50);
 const supply=Array.from({length:24},(_,i)=>at(i+.5).net);
 const r=saltDay(supply,e.store,e.start,heat);
 r.defocus=Array.from({length:24},(_,j)=>Math.max(0,at(j+.5).gross-122.35)).reduce((a,b)=>a+b,0);
 for(const f of m)f.noon=collectorAt(f,sunVector(12,e.sun),e.flux);
 // The 10h ATB-style reference field uses 310,000 m² aperture. Field
 // procurement and thermal storage deltas only, no per-kW double count.
 const cost=(area-310000)*139+(e.store-10)*50*1000*24+(e.height-140)*93000;
 const aux=count*.000033+noon.net*.00085;
 return {type:'tower',heat,steam:heat*.98,fuel:0,aux,hours:Math.max(1,r.hours*365),cost,m,count,area,target,noon,r}
}
function fireArgs(b,p,result,fail){
 const mirrors=b.parts.filter(q=>q.k==='mirror');
 if(p.furnace!==6&&mirrors.length)fail('Add a salt tower to receive the heliostat field.',mirrors[0]);
 if(!p.furnace)return [p.variant||0,0,0,0,0,0,0];
 const v=p.furnace===5?woodBalance(p):towerBalance(b,p);
 result.green=v;
 if(p.furnace===6){
  if(v.noon.net<5)fail('The solar field cannot support the steam cycle. Add tracking mirrors or increase sun.',p);
  else if(v.r.hours<.01)fail('No collected energy reaches this dispatch window. Change storage or starting hour.',p);
  for(const q of mirrors)if(q.y!==0){fail('Mirror pedestals must stand at grade.',q);break}
 }
 return [p.furnace,v.heat,v.steam,v.fuel,v.cost,v.hours,v.aux]
}
function greenRating(key,fallback,b=model){
 const p=fieldSource(b);if(!p)return fallback;
 const field={5:{sink:107,cw:1.25,flow:55,main:[104.44,510],unit:50},6:{sink:34,cw:.81,flow:16,main:[116,540],unit:19.9}};
 return field[p.furnace][key]??fallback
}
function sawmill(){
 const b=demo();b.name='Sawmill · Wood chips';
 const part=id=>b.parts.find(p=>p.id===id);
 b.parts=b.parts.filter(p=>p.k!=='rh');
 b.links=b.links.filter(l=>l[0]!==3&&l[2]!==3);b.links.push([2,'s',4,'i']);
 part(1).furnace=5;part(1).x=-64;part(1).z=-13;
 part(2).p=24;part(4).p=5;
 part(2).eta=86;part(4).eta=83;part(5).eta=80;b.cfg.pressure=3;
 part(10).rating=70;part(11).rating=2;
 Object.assign(part(9),{cells:true,x:94,z:-34});
 b.cfg.capital=1;
 return smallSet(b,80,4)
}
function helios(){
 const b=demo();b.name='Solstice · Salt tower';b.cfg.capital=1;b.cfg.duty=2;
 const part=id=>b.parts.find(p=>p.id===id);
 part(1).furnace=6;part(1).x=-77;part(1).z=-19;
 part(2).p=27;part(4).p=5;part(10).rating=26;part(11).rating=1;
 Object.assign(part(9),{cells:true,x:94,z:-35});
 for(const p of b.parts)p.x-=610;
 for(let r=-2;r<=2;r++){
  const ids=[];
  for(let j=-2;j<=2;j++){
   if(!r&&[0,1].includes(j))continue;
   const patch=make('mirror',-710+238*j,238*r+4*Math.sign(r),b.next++);
   b.parts.push(patch);ids.push(patch.id)
  }
  (b.groups??=[]).push({name:'Field row '+(r+3),ids})
 }
 b.sitePlan={auto:true,props:true,runs:[[1,-810,77,-360,77],[2,-773,-93,-423,-93]]};
 b.views=[{name:'Receiver',at:[-708,120,-25],range:146,yaw:.84,tilt:.22,ortho:false},{name:'Steam block',at:[-635,12,-4],range:233,yaw:.68,tilt:.28,ortho:false}];
 return smallSet(b,65,2)
}

// Search user-selected spacing and pitch for complete fields at grade.
// Delete nothing. Honor equipment, other units, roads and existing piping.
function arraySolar(b,count=6,perSide=10,pitch=21){
 const source=fieldSource(b);if(source?.furnace!==6)return {error:'Place a salt tower first.'};
 const target=receiverCenter(source),sun=sunVector(12,fieldOptions(source).sun);
 const size=perSide*pitch,gap=size+6;
 const obstacles=[...b.parts,...(b.district?.others||[]).flatMap(r=>r.unit.parts)].map(p=>workBounds(p,1.26));
 for(const item of unitEntries(b))for(const run of item.unit.sitePlan?.runs||[]){
  const box=patchInfo(run);obstacles.push(new T.Box3().setFromCenterAndSize(new T.Vector3(box.x,1,box.z),new T.Vector3(box.w,3,box.depth)))
 }
 if(model===b)for(const l of b.links){
  const r=route(l);
  for(let i=1;i<(r?.pts?.length||0);i++)obstacles.push(new T.Box3().setFromPoints([r.pts[i-1],r.pts[i]]).expandByScalar(1.6))
 }
 let best=null;
 const width=estate.east-estate.west,depth=estate.south-estate.north;
 const nx=Math.floor(width/gap),nz=Math.floor(depth/gap);
 const timing=fieldOptions(source).flux;
 for(const i of [0,.25,.5,.75,1])for(const j of [0,.25,.5,.75,1]){
  const list=[];
  for(let a=0;a<nx;a++)for(let c=0;c<nz;c++){
   const x=Math.round(estate.west+(a+.5)*gap+i*(width-nx*gap));
   const z=Math.round(estate.north+(c+.5)*gap+j*(depth-nz*gap));
   const patch={...make('mirror',x,z,1),field:{rows:perSide,cols:perSide,pitch}};
   const box=workBounds(patch);
   if(obstacles.some(o=>o.intersectsBox(box)))continue;
   const output=collectorAt(mirrorMetrics(patch,target),sun,timing);
   list.push({patch,output})
  }
  list.sort((a,b)=>b.output-a.output);
  const use=list.slice(0,count),mw=use.reduce((n,p)=>n+p.output,0);
  if(!best||use.length>best.use.length||use.length===best.use.length&&mw>best.mw)best={use,mw}
 }
 if(!best?.use.length)return {error:'No free grid at this patch size. Try smaller fields.'};
 const v=clone(b),ids=[];
 for(const {patch} of best.use){
  patch.id=v.next++;v.parts.push(patch);ids.push(patch.id)
 }
 if((v.groups?.length||0)<48)(v.groups??=[]).push({name:'Collector grid',ids:ids.slice()});
 if(!validBay(v))return {error:'Not enough space in the assembly. Reduce the number of fields.'};
 return {b:v,ids,green:towerBalance(v,source)}
}