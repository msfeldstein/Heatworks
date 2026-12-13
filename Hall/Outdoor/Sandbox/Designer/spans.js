// Signed offsets in metres between equipment base centres. Each axis has a
// separate forest. A single point can drive a whole chain in either direction.
function spanGroup(edges,k,id,cut=null){
 const connected=new Set([id]);
 for(let count=-1;count!==connected.size;){
  count=connected.size;
  for(const r of edges)if(r!==cut&&r.k===k&&(connected.has(r.a)||connected.has(r.b))){
   connected.add(r.a);connected.add(r.b)
  }
 }
 return connected
}
function validSpans(b){
 if(b.spans===undefined)return true;
 if(!Array.isArray(b.spans)||b.spans.length>360)return false;
 const parts=new Map(b.parts.map(p=>[p.id,p])),seen=[];
 for(const r of b.spans){
  if(!r||!['x','z','y'].includes(r.k)||!parts.has(r.a)||!parts.has(r.b)||!Number.isFinite(r.d))return false;
  if(Math.abs(parts.get(r.b)[r.k]-parts.get(r.a)[r.k]-r.d)>.00011||spanGroup(seen,r.k,r.a).has(r.b))return false;
  seen.push(r)
 }
 return true
}
function pruneSpans(b){
 if(!b.spans)return;
 const ids=new Set(b.parts.map(p=>p.id));
 b.spans=b.spans.filter(r=>ids.has(r.a)&&ids.has(r.b));
 if(!b.spans.length)delete b.spans
}
function copySpans(from,to,map){
 for(const r of [...from.spans||[]])if(map.has(r.a)&&map.has(r.b)){
  (to.spans??=[]).push({...r,a:map.get(r.a),b:map.get(r.b)})
 }
}
function turnSpans(b,ids,turn){
 if(!turn||!b.spans)return;
 for(const r of b.spans)if(r.k!=='y'&&ids.has(r.a)&&ids.has(r.b)){
  const [x,z]=offset({r:turn},r.k==='x'?1:0,r.k==='z'?1:0);
  r.k=x?'x':'z';r.d=designNumber((x||z)*r.d)
 }
}
// Only relocate pinned waypoints when both machines move together.
function followRuns(b,moves){
 for(const l of b.links){
  const start=moves.get(l[0]),end=moves.get(l[2]),spec=b.pipework?.[lineTag(l)];
  if(!start||!end||!spec?.via||start.some((v,i)=>Math.abs(v-end[i])>.00001))continue;
  spec.via=spec.via.map(p=>p.map((v,i)=>designNumber(v+start[i])))
 }
}
function followSpans(b,was){
 if(!b.spans)return '';
 const now=new Map(b.parts.map(p=>[p.id,p])),extras=new Map();
 for(const k of ['x','z','y']){
  const checked=new Set();
  for(const r of b.spans){
   if(r.k!==k||checked.has(r.a))continue;
   const ids=spanGroup(b.spans,k,r.a);let delta=0;
   for(const id of ids){
    checked.add(id);
    if(!was.has(id))continue;
    const d=designNumber(now.get(id)[k]-was.get(id)[k]);
    if(!d)continue;
    if(delta&&Math.abs(delta-d)>.00011)return 'Conflicting moves along '+k.toUpperCase()+'. Release the driving dimension first.';
    delta=d
   }
   if(!delta)continue;
   for(const id of ids){
    const p=now.get(id);
    if(!was.has(id))continue;
    if(was.get(id).fixed)return title(p)+' is locked. Release its dimension or unlock in Index.';
    if(p[k]===was.get(id)[k]){
     if(!extras.has(id))extras.set(id,[0,0,0]);
     extras.get(id)['xyz'.indexOf(k)]=delta;
     p[k]=designNumber(p[k]+delta)
    }
   }
  }
 }
 followRuns(b,extras);
 return validSpans(b)?'':'These dimensions conflict. Release a dimension first.'
}
function driveSpan(base,a,b,k,d){
 if(!['x','z','y'].includes(k)||!Number.isFinite(d)||Math.abs(d)>2400)return {error:'Choose a signed offset within 2,400 m.'};
 const trial=clone(base),findPart=id=>trial.parts.find(p=>p.id===id),p=findPart(a),q=findPart(b);
 if(!p||!q||a===b)return {error:'Choose two different machines.'};
 const rules=trial.spans??=[],prior=rules.find(r=>r.k===k&&(r.a===a&&r.b===b||r.a===b&&r.b===a));
 const followers=spanGroup(rules,k,b,prior);
 if(followers.has(a))return {error:'Already constrained by a chain. Release a dimension in the chain first.'};
 if(!prior&&rules.length>=360)return {error:'This unit has 360 driving dimensions.'};
 const distance=designNumber(d),delta=designNumber(p[k]+distance-q[k]);
 const moves=new Map();
 for(const id of followers){
  const t=findPart(id);
  if(delta&&t.fixed)return {error:title(t)+' is locked. Reverse the selection or unlock in Index.'};
  t[k]=designNumber(t[k]+delta);
  moves.set(id,['x','y','z'].map(c=>c===k?delta:0))
 }
 followRuns(trial,moves);
 const edge={a,b,k,d:distance};
 if(prior)Object.assign(prior,edge);else rules.push(edge);
 if(!validBay(trial))return {error:'This offset would move equipment or pipe bends outside the build limits.'};
 return {trial,followers,delta}
}
