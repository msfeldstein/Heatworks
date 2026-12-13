// Layout is independent of site coordinates and never writes back to equipment.
function arrangeProcess(d){
 const nodes=d.nodes,edges=d.edges,by=new Map(nodes.map(n=>[n.id,n])),pos=new Map();
 const source=nodes.find(n=>['fire','atom','gas','geo'].includes(n.k)),cond=nodes.find(n=>n.k==='cond');
 const cool=nodes.find(n=>['wet','dry','hybrid','river'].includes(n.k)),pump=nodes.find(n=>n.k==='cw');
 const stepX=20,stepY=20;
 function put(p,x,y){
  if(!p||pos.has(p.id))return;
  pos.set(p.id,{x:Math.round(x)*stepX,y:y*stepY})
 }
 const claimed=new Set([source,cond,cool,pump].filter(Boolean).map(n=>n.id));
 function trace(start,port,service){
  const seq=[];let cur=start;
  while(cur){
   const e=edges.find(a=>a.source===cur.id&&a.out===port&&a.service===service);
   if(!e||claimed.has(e.target))break;
   cur=by.get(e.target);if(!cur)break;
   claimed.add(cur.id);seq.push(cur);port=service==='steam'?'s':'w'
  }
  return seq
 }
 const rows=Array.from({length:d.qty},(_,i)=>({steam:trace(source,'s'+i,'steam'),water:trace(cond,'w'+i,'water')}));
 // From the other end, recover connected pieces beyond a missing link.
 function recover(start,port,service,path){
  let cur=start;
  const tail=[];
  while(cur){
   const e=edges.find(a=>a.target===cur.id&&a.input===port&&a.service===service);
   if(!e||claimed.has(e.source))break;
   cur=by.get(e.source);if(!cur)break;
   claimed.add(cur.id);tail.push(cur);port=service==='steam'?'i':'f'
  }
  path.push(...tail.reverse())
 }
 rows.forEach((row,i)=>{recover(cond,'i'+i,'steam',row.steam);recover(source,'f'+i,'water',row.water)});
 // Keep all parallel LP casings in the same diagram column. Reserve a
 // separate row for each extra casing before laying out the return loop.
 for(const r of rows){
  r.extra=[];
  for(const parent of r.steam){
   const exits=edges.filter(e=>e.source===parent.id&&e.service==='steam'&&e.out==='s');
   if(exits.length<2)continue;
   const outlets=exits.map(e=>by.get(e.target)).filter(q=>q?.k==='lp');
   const primary=outlets.find(q=>r.steam.includes(q));
   if(!primary)continue;
   for(const q of outlets)if(q!==primary&&!claimed.has(q.id)){
    claimed.add(q.id);r.extra.push({q,primary})
   }
  }
 }
 const span=Math.max(3,...rows.map(r=>Math.max(r.steam.length,r.water.length+1)));
 const sinkX=span+(rows.some(r=>r.extra.length)?1:0);
 put(source,0,0);put(cond,sinkX,1);
 let bottom=0;
 for(const r of rows){
  const y=bottom;
  bottom+=2+r.extra.length;
  const motors=[];
  for(const [j,p] of r.steam.entries()){
   put(p,r.steam.length===1?Math.ceil(span/2):1+j*(span-1)/(r.steam.length-1),y);
   for(const e of edges)if(e.service==='shaft'&&(e.source===p.id||e.target===p.id)){
    const m=by.get(e.target===p.id?e.source:e.target);
    if(m?.k==='gen'&&!pos.has(m.id)&&!motors.includes(m))motors.push(m)
   }
  }
  motors.forEach((m,j)=>put(m,sinkX+1+j,y));
  for(const [offset,{q,primary}] of r.extra.entries()){
   const yy=y+1+offset;
   put(q,pos.get(primary.id).x/stepX,yy);
   const link=edges.find(e=>e.service==='shaft'&&(e.source===q.id||e.target===q.id)&&by.get(e.source===q.id?e.target:e.source)?.k==='gen');
   if(link)put(by.get(link.source===q.id?link.target:link.source),sinkX+1,yy)
  }
  let right=span-1;
  for(const [j,p] of r.water.entries()){
   const tap=edges.find(e=>e.target===p.id&&e.service==='tap');
   const preferred=pos.get(tap?.source)?.x/stepX;
   const x=p.k==='pump'&&j===r.water.length-1?1:Math.max(r.water.length-j,Math.min(right,Number.isFinite(preferred)?Math.round(preferred):right));
   put(p,x,bottom-1);right=x-1
  }
 }

 if(d.qty>1&&cond){
  put(cool,sinkX+(pump?2:1),bottom);put(pump,sinkX+1,bottom)
 }else{put(cool,span,bottom);put(pump,span-1,bottom)}
 const loose=nodes.filter(n=>!pos.has(n.id));
 let cols=Math.max(4,Math.ceil(Math.sqrt(loose.length*1.5)));
 const start=pos.size?Math.max(...[...pos.values()].map(q=>q.y))/stepY+1:0;
 loose.forEach((n,i)=>put(n,i%cols,start+Math.floor(i/cols)));
 return pos
}

// Route on a fine grid with reserved equipment footprints and distinct connection points.
// Sides carry the process connections. Space above each machine is reserved for indicators.
function pipeDrawing(d,positions){
 const sourceIds=new Set(d.nodes.filter(n=>['fire','atom','gas','geo'].includes(n.k)).map(n=>n.id));
 const ob=new Set(),tracks=new Map(),ends=new Map(),edges=d.edges,by=new Map(d.nodes.map(n=>[n.id,n]));
 const key=(x,y)=>y*16384+x;
 for(const p of positions.values()){
  for(let x=-6;x<=6;x++)for(let y=-8;y<=8;y++)ob.add(key(p.x+x,p.y+y))
 }
 const ports=new Map();
 function attach(e,out){
  const id=out?e.source:e.target,peer=out?e.target:e.source,p=positions.get(id),q=positions.get(peer);
  const side=q.x===p.x?1:Math.sign(q.x-p.x);
  let dir=side,dy=0;
  if(e.service==='shaft')dy=-2;
  if(e.service==='tap'){dy=out?2:-2;dir=side===1&&p.x===q.x?-1:side}
  if(e.service==='drain')dy=1;
  if(e.service==='water'&&sourceIds.has(id))dir=-1;
  if(e.service==='cool'&&!out&&by.get(id).k==='cond')dy=p.y===q.y?0:2;
  if((e.service==='cool'||e.service==='water')&&out&&['cw','pump'].includes(by.get(id).k))dir=-1;
  if((e.service==='cool'||e.service==='water')&&!out&&['cw','pump'].includes(by.get(id).k))dir=1;
  if(e.service==='warm'){dy=out?2:0;dir=1}
  if(e.service==='steam'&&out&&sourceIds.has(id))dir=1;
  const name=id+' '+dir;
  if(!ports.has(name))ports.set(name,[]);
  const used=ports.get(name),choices=[dy,0,-2,2,-1,1,-3,3].filter(v=>!used.includes(v));
  const offset=choices[0]??dy;
  used.push(offset);
  return {x:p.x+dir*7,y:p.y+offset,sx:p.x+dir*4,dir,offset}
 }
 const priority={steam:0,water:1,shaft:2,tap:3,cool:4,warm:5,drain:6,air:7};
 const order=edges.slice().sort((a,b)=>priority[a.service]-priority[b.service]||a.i-b.i);
 for(const e of order)ends.set(e.i,[attach(e,true),attach(e,false)]);
 function search(a,b){
  const heap=[],best=new Map();
  function push(v){
   let i=heap.length;heap.push(v);
   while(i>0){const j=(i-1)>>1;if(heap[j].cost<=v.cost)break;heap[i]=heap[j];i=j}heap[i]=v
  }
  function pop(){
   const first=heap[0],last=heap.pop();
   if(heap.length){
    let j=0;
    while(j*2+1<heap.length){
     let u=j*2+1;if(u+1<heap.length&&heap[u+1].cost<heap[u].cost)u++;
     if(heap[u].cost>=last.cost)break;
     heap[j]=heap[u];j=u
    }
    heap[j]=last
   }
   return first
  }
  const neighbors=[[1,0],[0,1],[-1,0],[0,-1]];
  push({x:a.x,y:a.y,dir:a.dir===1?0:2,total:0,cost:0});
  for(let visited=0;heap.length&&visited<38000;visited++){
   const v=pop();
   if(v.x===b.x&&v.y===b.y){
    const pts=[];for(let u=v;u;u=u.prev)pts.push([u.x,u.y]);return pts.reverse()
   }
   if(v.total>best.get(v.index))continue;
   for(let i=0;i<4;i++){
    if(i===(v.dir+2)%4)continue;
    const x=v.x+neighbors[i][0],y=v.y+neighbors[i][1],k=key(x,y);
    if(ob.has(k))continue;
    const lane=tracks.get(k)||0,axis=i%2?2:1,turn=v.dir!==i;
    const total=v.total+1+(turn?4:0)+(lane&axis?29:lane?6:0)+(turn&&tracks.has(key(v.x,v.y))?17:0);
    const index=4*k+i;
    if(total>=(best.get(index)??Infinity))continue;
    best.set(index,total);
    const dist=Math.abs(x-b.x)+Math.abs(y-b.y);
    push({x,y,dir:i,prev:v,index,total,cost:total+dist*1.04})
   }
  }
  // A long return in a very large drawing can exhaust the weighted search.
  // Fall back to an unoccupied exterior trunk with clear side tracks.
  const outer=Math.min(...[...positions.values()].map(v=>v.y))-11;
  return [[a.x,a.y],[a.x,outer],[b.x,outer],[b.x,b.y]]
 }
 const lines=[];
 for(const e of order){
  const [a,b]=ends.get(e.i);
  const raw=[[a.sx,a.y],...search(a,b),[b.sx,b.y]],points=[];
  for(const pt of raw){
   const u=points.at(-2),v=points.at(-1);
   if(v&&v[0]===pt[0]&&v[1]===pt[1])continue;
   if(u&&(u[0]===v[0]&&v[0]===pt[0]||u[1]===v[1]&&v[1]===pt[1]))points.pop();
   points.push(pt)
  }
  for(let j=1;j<points.length;j++){
   const [x,y]=points[j-1],[u,v]=points[j],dx=Math.sign(u-x),dy=Math.sign(v-y);
   for(let i=0;i<=Math.abs(x-u)+Math.abs(y-v);i++){
    const k=key(x+i*dx,y+i*dy);
    tracks.set(k,(tracks.get(k)||0)|(dx?1:2))
   }
  }
  lines[e.i]=points
 }
 return lines
}
