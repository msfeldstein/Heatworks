// Keep packed instance data rather than another scene graph. Editing one
// assembly never retransmits a static neighbor. Operating points also carry
// motion, flow and cooling packets, with independent identities.
const stationCache=new Map();
let stationStamp='';
function peerMeshes(unit,op){
 const sweeps=[],groups=[];
 const group=new T.Group(),floor=new T.Group();
 group.add(floor);groundWorks(floor);
 for(const p of unit.parts){
  const m=module9(p);pose(m,p);group.add(m);
  if(p.k==='river')shoreWorks(p,group)
 }
 unit.links.forEach((l,i)=>{
  const r=solution.paths?.get(lineTag(l))||route(l),{pts,service,diameter}=r;
  if(service==='shaft'&&r.straight&&r.len>.01)deckJoint(group,pts[0],pts[1],find(l[0]).y,frameFactor(find(l[0])));
  const col=service==='shaft'?steel:services[service][2];
  if(op&&service!=='shaft'){
   const line=new T.Group();line.userData.index=i;
   line.userData.route={c:col,pts,diameter};
   dressPipe(line,r,i);group.add(line);groups.push(line);
   const tint=service==='cool'?0x37c110+op.slot:service==='warm'?0x37c120+op.slot:col;
   if(pts.length>=2){
    sweeps.push(tint,pts.length,diameter,line.userData.skin||0);
    for(const v of pts)sweeps.push(v.x,v.y,v.z)
   }
   return
  }
  for(let j=1;j<pts.length;j++){
   const a=pts[j-1],b=pts[j];
   if(a.distanceToSquared(b)<1e-7)continue;
   const d=service==='shaft'?.57:diameter;
   const member=beam(group,col,a.toArray(),b.toArray(),d,true);
   if(op&&service==='shaft'&&r.straight){
    const host=find(l[0]);
    moving(member,host,0,1,a.toArray());
    for(const rise of [-.31,.31]){
     const A=a.clone(),B=b.clone();A.y+=rise;B.y+=rise;
     moving(beam(group,rise>0?finishColors.safety:finishColors.black,A.toArray(),B.toArray(),.09),host,0,1,a.toArray())
    }
   }
   if(j>1)mesh(sphere,col,a.x,a.y,a.z,d*1.01,d*1.01,d*1.01,group)
  }
  if(service!=='shaft'){
   const details=new T.Group();dressPipe(details,r,i);group.add(details)
  }
 });
 return projection.bake(group)
}
function renderStation(){
 const peers=!inspection&&!cutShell&&!avWork&&!operator&&model.district?.others||[];
 const sim=studio.S.stationLive;
 const signal=r=>sim?.rows.find(a=>a.id===r.id);
 const stamp=r=>{const a=signal(r);return a?[a.slot,a.on,a.load,sim.weather]:null};
 const key=peers.length?JSON.stringify(peers.map(r=>[r.id,r.unit,stamp(r)])):'';
 if(key===stationStamp)return;
 if(!peers.length){
  if(!model.district)stationCache.clear();
  projection.neighbors([]);projection.station([]);stationStamp='';return
 }
 const current=model,prior=dispatchHeat,was=live;
 const valid=new Set(peers.map(r=>r.id));valid.add(model.district.focus);
 for(const id of stationCache.keys())if(!valid.has(id))stationCache.delete(id);
 const buffers=[],machines=[];let changed=false;
 try{
  for(const r of peers){
   const signature=JSON.stringify([r.unit,stamp(r)]),op=signal(r);
   let item=stationCache.get(r.id);
   if(item?.key!==signature){
    changed=true;model=clone(r.unit);
    if(op&&sim.weather>=0)model.cfg.weather=sim.weather;
    dispatchHeat=op?.load?op.load/100:1;solution=calculate();
    live=!!(op?.on&&solution.solved&&!solution.faults.length);
    item={key:signature,batch:peerMeshes(model,op)};stationCache.set(r.id,item)
   }
   if(op){buffers.push(item.batch.static);machines.push(item.batch)}else buffers.push(item.batch)
  }
 }finally{model=current;dispatchHeat=prior;live=was;if(changed)solution=calculate()}
 projection.neighbors(machines);projection.station(buffers);stationStamp=key
}
