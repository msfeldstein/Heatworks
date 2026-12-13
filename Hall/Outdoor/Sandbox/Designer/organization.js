// Per-unit CAD organization. A layer may contain sublayers. A machine belongs
// directly to at most one layer. Visibility stays local to the viewport.
function layerDesc(b,key){
 const ids=new Set([key]);
 for(let n=0;n!==ids.size;){
  n=ids.size;
  for(const g of b.layers||[])if(ids.has(g.parent))ids.add(g.id)
 }
 return ids
}
function layerParts(b,key){
 const keys=layerDesc(b,key);
 return (b.layers||[]).filter(g=>keys.has(g.id)).flatMap(g=>g.ids)
}
function validOrganization(b){
 const items=new Map(b.parts.map(p=>[p.id,p])),used=new Set(),seen=new Set();
 if(b.layers!==undefined){
  if(!Array.isArray(b.layers)||b.layers.length>96)return false;
  for(const g of b.layers){
   if(!g||!Number.isSafeInteger(g.id)||g.id<1||g.id>1000000||seen.has(g.id)||
      !Number.isSafeInteger(g.parent)||typeof g.name!=='string'||!validPartTag(g.name)||!Array.isArray(g.ids))return false;
   seen.add(g.id);
   for(const id of g.ids){
    if(!items.has(id)||used.has(id))return false;
    used.add(id)
   }
  }
  for(const g of b.layers)if(g.parent&&(!seen.has(g.parent)||layerDesc(b,g.id).has(g.parent)))return false
 }
 if(b.patterns===undefined)return true;
 if(!Array.isArray(b.patterns)||b.patterns.length>80)return false;
 used.clear();
 for(const group of b.patterns){
  if(!Array.isArray(group)||group.length<2||group.length>160)return false;
  const type=items.get(group[0])?.k;
  for(const id of group){
   if(!items.has(id)||items.get(id).k!==type||used.has(id))return false;
   used.add(id)
  }
 }
 return true
}
function trimOrganization(b){
 const ids=new Set(b.parts.map(p=>p.id));
 if(b.layers)for(const layer of b.layers)layer.ids=layer.ids.filter(i=>ids.has(i));
 if(b.patterns){
  b.patterns=b.patterns.map(g=>g.filter(i=>ids.has(i))).filter(g=>g.length>1);
  if(!b.patterns.length)delete b.patterns
 }
}
function selectionLayers(b){
 if(!b.layers)return;
 b.layers=b.layers.filter(g=>layerParts(b,g.id).length);
 if(!b.layers.length)delete b.layers
}
function newLayerID(b){
 return 1+Math.max(0,...(b.layers||[]).map(g=>g.id))
}
function mapOrganization(source,dest,map){
 if(source.layers){
  const offset=newLayerID(dest);
  const layers=source.layers.filter(g=>layerParts(source,g.id).some(id=>map.has(id)));
  const keys=new Map(layers.map((g,i)=>[g.id,i+offset]));
  for(const g of layers)(dest.layers??=[]).push({id:keys.get(g.id),name:g.name,parent:keys.get(g.parent)||0,ids:g.ids.filter(i=>map.has(i)).map(i=>map.get(i))})
 }
 for(const group of [...source.patterns||[]]){
  const ids=group.filter(i=>map.has(i)).map(i=>map.get(i));
  if(ids.length>1)(dest.patterns??=[]).push(ids)
 }
}
// Only share machine specifications. Routing, controls, station connections,
// individual tags, pose and operating states are local to each installed machine.
const localSpecKeys=new Set(['id','k','x','y','z','r','alias','fixed','electrical','transmission','towers','waypoints','lpWeight','disabled','tripped','off','share','dispatch','grid','route','target','destination']);
function patternSpec(p){return Object.fromEntries(Object.entries(p).filter(([k])=>!localSpecKeys.has(k)))}
function shareMachineSpec(from,to){
 for(const key of Object.keys(patternSpec(to)))delete to[key];
 Object.assign(to,clone(patternSpec(from)))
}
function patternJoin(b,ids){
 if(ids.length<2)return false;
 const old=b.patterns||[],same=old.filter(g=>ids.some(i=>g.includes(i)));
 const members=[...new Set([...ids,...same.flat()])],parts=members.map(id=>b.parts.find(p=>p.id===id));
 if(parts.some(p=>!p||p.k!==parts[0].k))return false;
 b.patterns=old.filter(g=>!same.includes(g)).concat([members]);
 for(const p of parts.slice(1))shareMachineSpec(parts[0],p);
 return true
}
function patternEdits(before,after){
 if(!after.patterns||before.district?.focus!==after.district?.focus)return '';
 const old=new Map(before.parts.map(p=>[p.id,p])),now=new Map(after.parts.map(p=>[p.id,p]));
 for(const group of after.patterns){
  const changed=group.filter(id=>old.has(id)&&now.has(id)&&JSON.stringify(patternSpec(old.get(id)))!==JSON.stringify(patternSpec(now.get(id))));
  if(!changed.length)continue;
  const reference=now.get(changed[0]),target=JSON.stringify(patternSpec(reference));
  if(changed.some(id=>JSON.stringify(patternSpec(now.get(id)))!==target))return 'Linked machines have conflicting edits. Detach before editing separately.';
  for(const id of group)if(now.has(id)&&!changed.includes(id))shareMachineSpec(reference,now.get(id))
 }
 return ''
}
function reflectedPlan(plan,key){
 // Mirror mounting coordinates and shaft directions. Keep handed equipment
 // intact, as on a second installation with the same machinery.
 if(!['x','z'].includes(key))return null;
 const b=clone(plan),box=layoutBounds(b.parts);
 const pivot=box.getCenter(new T.Vector3())[key],idx=key==='x'?0:2;
 const reflect=n=>designNumber(2*pivot-n);
 for(const p of b.parts){
  p[key]=reflect(p[key]);p.r=((key==='x'?6:4)-p.r)%4
 }
 for(const r of b.spans||[])if(r.k===key)r.d=-r.d;
 for(const spec of Object.values(b.pipework||{}))for(const v of spec.via||[])v[idx]=reflect(v[idx]);
 return validBay(b)?b:null
}
