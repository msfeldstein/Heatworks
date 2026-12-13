// Interference between separate assemblies in the same physical yard.
// Keep a bounded geometry cache. Solving the siblings reuses the same WASM
// instance, so always restore the active solution before returning.
const segmentCache=new Map();
function blockSurvey(row,paths){
 const shapes=row.unit.parts.map(p=>({id:p.id,box:workBounds(p)}));
 const segments=[];
 for(const [line,l] of row.unit.links.entries()){
  const route=paths?.get(lineTag(l));
  if(!route||route.service==='air'||!route.pts?.length)continue;
  const radius=isShaft(l)?.29:route.diameter*.5;
  for(let k=1;k<route.pts.length;k++){
   const a=route.pts[k-1],b=route.pts[k];if(a.distanceToSquared(b)<1e-9)continue;
   segments.push({a,b,line,radius,service:route.service,box:capsuleBounds(a,b,radius)})
  }
 }
 const bounds=new T.Box3();
 for(const o of [...shapes,...segments])bounds.union(o.box);
 return {segments,shapes,bounds}
}
function blockGeometry(rows,active=0,paths=null){
 let touched=false;
 const result=rows.map(r=>{
  if(r.id===active&&paths)return {...blockSurvey(r,paths),id:r.id};
  const sig=JSON.stringify(r.unit);
  let shape=segmentCache.get(sig);
  if(!shape){
   touched=true
   const prev=model,heat=dispatchHeat;
   try{
    model=clone(r.unit);dispatchHeat=1;
    shape=blockSurvey(r,calculate().paths)
   }finally{model=prev;dispatchHeat=heat}
   if(segmentCache.size>=14)segmentCache.delete(segmentCache.keys().next().value);
   segmentCache.set(sig,shape)
  }
  return {...shape,id:r.id}
 });
 if(touched&&model)solution=calculate();
 return result
}
function campusPipes(units,margin=.18){
 const found=new Map();
 function touch(k,o){
  const existing=found.get(k);
  if(!existing||o.gap<existing.gap)found.set(k,o)
 }
 for(let i=0;i<units.length;i++){
  const left=units[i];
  for(const right of units.slice(i+1)){
   if(!left.bounds.clone().expandByScalar(margin).intersectsBox(right.bounds))continue;
   const pair=left.id+'-'+right.id;
   for(const a of left.segments){
    const padded=a.box.clone().expandByScalar(margin);
    if(!padded.intersectsBox(right.bounds))continue;
    for(const b of right.segments){
     if(!b.box.intersectsBox(padded))continue;
     const near=closestLines(a.a,a.b,b.a,b.b),gap=near.distance-a.radius-b.radius;
     if(gap>=margin)continue;
     touch(pair+' P'+a.line+'-'+b.line,{a:left.id,b:right.id,i:a.line,j:b.line,gap,block:gap<-.01,
      point:near.x.clone().lerp(near.y,.5),r:a,s:b})
    }
   }
   for(const [source,dest] of [[left,right],[right,left]])for(const s of source.segments){
    const box=s.box.clone().expandByScalar(margin);
    if(!box.intersectsBox(dest.bounds))continue;
    for(const t of dest.shapes){
     if(!box.intersectsBox(t.box))continue;
     const hit=intersectsBox(s.a,s.b,t.box.clone().expandByScalar(s.radius+margin));
     if(!hit)continue;
     touch(source.id+'/'+dest.id+' E'+s.line+'-'+t.id,{a:source.id,b:dest.id,i:s.line,j:null,pid:t.id,
      gap:t.box.distanceToPoint(hit)-s.radius,block:false,point:hit,r:s,s:null})
    }
   }
  }
 }
 return Array.from(found.values()).sort((a,b)=>+b.block-+a.block||a.gap-b.gap)
}
function neighborObstacles(buffer){
 if(!model.district?.others.length)return [];
 const spans=blockGeometry(model.district.others);
 return spans.flatMap(group=>group.segments.map(p=>({
  a:p.a,b:p.b,w2:(p.radius+buffer)**2,box:p.box.clone().expandByScalar(buffer),type:1
 })))
}
function neighborIssues(paths,focus){
 if(!model.district?.others.length||!paths)return [];
 const id=model.district.focus;
 const issues=campusPipes(blockGeometry(unitEntries(model),id,paths));
 return issues.flatMap(o=>{
  if(o.a!==id&&(o.b!==id||o.j===null))return [];
  const local=o.a===id?o.i:o.j;
  if(focus!=null&&local!==focus)return [];
  const other=o.a===id?o.b:o.a;
  const desc=o.j===null?'equipment '+o.pid:'line '+((o.a===id?o.j:o.i)+1);
  return [{kind:o.j===null?'part':'line',line:local,other:null,point:o.point,severe:o.block,gap:o.gap,
   msg:'L'+(local+1)+(o.block?' intersects ':' near ')+'unit '+other+' '+desc}]
 })
}
