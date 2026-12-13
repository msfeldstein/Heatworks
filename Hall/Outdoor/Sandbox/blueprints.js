// A plan is an ordinary valid assembly with a subset of the machines.
// Preserve endpoint identity until *commit*, then allocate fresh IDs in
// the destination. No pointer or file write is retained from the source.
const yardLimit=160,unitLimit=8;
function unitOnly(b){
 const {district,...single}=b;
 return single
}
function copySelection(b,ids,includeSite=false){
 const chosen=new Set(ids),all=chosen.size===b.parts.length;
 const source=clone(unitOnly(b));
 if(!chosen.size||source.parts.filter(p=>chosen.has(p.id)).length!==chosen.size)return null;
 source.parts=source.parts.filter(p=>chosen.has(p.id)).sort((a,c)=>ids.indexOf(a.id)-ids.indexOf(c.id));
 source.links=source.links.filter(l=>chosen.has(l[0])&&chosen.has(l[2]));
 if(!includeSite||!all){
  delete source.sitePlan;delete source.dimensions;delete source.views
 }
 if(!all)source.name=source.parts.length===1?title(source.parts[0]):source.parts.length+' part assembly';
 pruneLayout(source);
 return validBay(source)?source:null
}
function portalList(b){
 const full=new Set(b.links.flatMap(l=>[l[0]+'.'+l[1],l[2]+'.'+l[3]]));
 return b.parts.flatMap(p=>sockets(p,b.cfg.qty,airOnly11(b)).filter(v=>!full.has(p.id+'.'+v.key)).map(v=>({p,v})))
}
function siteTransform(b,xf,turn){
 const coord=([x,y,z])=>{const p=xf({x,y,z});return [p.x,p.y,p.z]};
 if(b.sitePlan){
  b.sitePlan.runs=b.sitePlan.runs.map(([k,x1,z1,x2,z2])=>{
   const a=xf({x:x1,y:0,z:z1}),c=xf({x:x2,y:0,z:z2});
   return [k,Math.round(a.x),Math.round(a.z),Math.round(c.x),Math.round(c.z)]
  })
 }
 for(const d of b.dimensions||[]){d.a=coord(d.a);d.b=coord(d.b)}
 for(const v of b.views||[]){v.at=coord(v.at);v.yaw-=turn*Math.PI/2}
}
function blueprintPose(plan,pos,turn){
 const a=plan.parts[0];
 return rigidMove(a,new T.Vector3(pos.x-a.x,pos.y-a.y,pos.z-a.z),turn)
}
function layoutPlan(plan,pos,turn=0){
 const placed=clone(plan),xf=blueprintPose(plan,pos,turn);
 siteTransform(placed,xf,turn);
 if(!changeLayout(placed,placed.parts.map(p=>p.id),xf))return null;
 return validBay(placed)?placed:null
}
function stampSelection(target,plan,opt){
 const {origin,turn=0,rows=1,cols=1,dx=0,dz=0,pair}=opt;
 const copies=rows*cols;
 if(!Number.isInteger(rows)||!Number.isInteger(cols)||rows<1||cols<1||copies>48)return {error:'Choose between 1 and 48 copies.'};
 if(target.parts.length+copies*plan.parts.length>yardLimit||target.links.length+copies*plan.links.length>500)
  return {error:'The selection would exceed this unit’s part or connection limit.'};
 if(pair&&copies!==1)return {error:'Mate one copy at a time.'};
 const b=clone(target),ids=[],groups=[],clashes=new Set();
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const pos={x:origin.x+c*dx,z:origin.z+r*dz,y:origin.y};
  const o=layoutPlan(plan,pos,turn);
  if(!o)return {error:'Parts or waypoints outside the estate. Check the position and height.'};
  if(!b.parts.length&&!ids.length){
   const {name,district,sitePlan,views,dimensions}=b;
   Object.assign(b,o,{name});
   if(district)b.district=district;
   if(sitePlan&&!o.sitePlan)b.sitePlan=sitePlan;
   if(views&&!o.views)b.views=views;if(dimensions&&!o.dimensions)b.dimensions=dimensions;
   const all=o.parts.map(p=>p.id);ids.push(...all);groups.push(all);continue
  }
  const remap=new Map(),all=[];
  for(const p of o.parts){
   const id=b.next++;remap.set(p.id,id);
   if(b.parts.some(q=>hit(p,q)))clashes.add(id);
   all.push(id)
  }
  b.parts.push(...o.parts.map(p=>({...p,id:remap.get(p.id)})));
  for(const l of o.links){
   const next=[remap.get(l[0]),l[1],remap.get(l[2]),l[3]];
   b.links.push(next);
   const spec=o.pipework?.[lineTag(l)];
   if(spec)storeSpec(b,next,spec)
  }
  if(pair){
   const old=b.parts.find(p=>p.id===pair.to),incoming=b.parts.find(p=>p.id===remap.get(pair.from));
   const port=(p,k)=>p&&sockets(p,b.cfg.qty,airOnly11(b)).find(v=>v.key===k);
   const a=port(old,pair.target),z=port(incoming,pair.source);
   const next=join(a,z);
   if(!next)
    return {error:'This socket is occupied or incompatible.'};
   b.links.push(next)
  }
  if(all.length>1&&(b.groups?.length||0)<48)(b.groups??=[]).push({name:(plan.name+(copies>1?' '+(r*cols+c+1):'')).slice(0,42),ids:all.slice()});
  ids.push(...all);groups.push(all)
 }
 if(!validBay(b))return {error:'Port layout differs. Check cooler type and number of trains, or add a separate unit.'};
 return {b,ids,groups,clashes:[...clashes]}
}
// Align two connector faces by solving a right-handed rigid transform.
// A horizontal mate chooses its own quarter turn. A vertical pair keeps
// the user's yaw. The same socket positions feed the cycle and renderer.
function matePlan(plan,from,onto,target,turn=0,gap=1.5){
 const a=plan.parts[0],ref=plan.parts.find(p=>p.id===from.id);
 if(!ref||!onto||!target||!join({...from,id:-1},target))return null;
 const out=direction(onto,target),dest=socketLoc(onto,target).addScaledVector(out,gap);
 for(let j=0;j<4;j++){
  const yaw=(turn+j)%4;
  const xf=blueprintPose(plan,a,yaw),o={...ref,...xf(ref)};
  const u=direction(o,from);
  if(out.dot(u)>-.9999)continue;
  const pos=socketLoc(o,from);
  const origin={x:designNumber(a.x+dest.x-pos.x),y:designNumber(a.y+dest.y-pos.y),z:designNumber(a.z+dest.z-pos.z)};
  const pair={from:from.id,to:onto.id,source:from.key,target:target.key};
  return {origin,turn:yaw,pair}
 }
 return null
}
function blueprintHash(s){
 let a=2166136261;for(let i=0;i<s.length;i++)a=Math.imul(a^s.charCodeAt(i),16777619);
 return (a>>>0).toString(16).padStart(8,'0')
}
function shelfPacket(plans,g){
 const data=JSON.stringify(plans),hash=blueprintHash('BP2/'+g+'/'+data);
 return JSON.stringify({v:2,g,data,hash})
}
function unpackShelf(raw){
 try{
  const {v,g,data,hash}=JSON.parse(raw);
  if(v!==2||typeof data!=='string'||!Number.isSafeInteger(g)||g<1||hash!==blueprintHash('BP2/'+g+'/'+data))return null;
  const plans=JSON.parse(data);
  if(!Array.isArray(plans)||plans.length>120||!plans.every(p=>p&&[undefined,true].includes(p.wholeUnit)&&!p.district&&p.parts?.length&&validBay(p)))return null;
  return {plans,g}
 }catch{return null}
}
