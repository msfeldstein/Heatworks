// Obstacle-aware piping. Search a compressed Cartesian grid of rack levels,
// equipment faces, usable pipe offsets, and nozzle projections. Each state
// remembers its incoming direction for turn cost and U-turn exclusion.
// Accepted paths are rebuilt by the same elbow and weld routine as hand edits.
function corridorObstacles(i,margin){
 const l=model.links[i],r=route(l),items=[],ends=new Set([l[0],l[2]]);
 const buffer=r.diameter*.5+margin;
 for(const p of model.parts)if(!ends.has(p.id))items.push({box:workBounds(p,buffer),type:0});
 for(const rec of model.district?.others||[])for(const p of rec.unit.parts)items.push({box:workBounds(p,buffer),type:0});
 for(const [j,other] of model.links.entries()){
  if(j===i||sharedHeader(l,other))continue;
  const run=route(other),w=buffer+(isShaft(other)?.53:run.diameter*.5);
  for(let k=1;k<run.pts.length;k++){
   const p=run.pts[k-1],q=run.pts[k];
   items.push({box:capsuleBounds(p,q,w),type:1,a:p,b:q,w2:w*w})
  }
 }
 return items.concat(neighborObstacles(buffer))
}
function corridorHeap(){
 const q=[];
 return {
  push(row){
   let i=q.length;
   while(i>0){
    const j=(i-1)>>1;
    if(q[j].priority<=row.priority)break;
    q[i]=q[j];i=j
   }
   q[i]=row
  },
  pop(){
   if(!q.length)return;
   const item=q[0],last=q.pop();
   if(q.length){
    let i=0;
    while(i*2+1<q.length){
     let j=2*i+1;
     if(j+1<q.length&&q[j+1].priority<q[j].priority)j++;
     if(last.priority<=q[j].priority)break;
     q[i]=q[j];i=j
    }
    q[i]=last
   }
   return item
  }
 }
}
function corridorTrace(i,rule={}){
 const l=model.links[i];
 if(!l||isShaft(l))return null;
 const base=route(l),{run}=base;
 if(!run||run.hood||run.service==='air')return null;
 const p=base.pts[0],q=base.pts.at(-1);
 const lead=(id,k)=>direction(find(id),portAt(find(id),k));
 const u=lead(l[0],l[1]),v=lead(l[2],l[3]);
 const D=run.diameter,radius=D*run.bend.ratio,stub=Math.max(1.15,radius)*1.22;
 const x=p.clone().addScaledVector(u,stub),z=q.clone().addScaledVector(v,stub);
 const margin=clamp(rule.clearance??.25,.18,5);
 const tunnel=rule.kind==='trench',high=rule.kind==='rack';
 const pitch=Math.max(2,2.3*radius,1.4*D);
 const ceiling=clamp(rule.ceiling??Math.max(x.y,z.y)+Math.max(20,pitch*3),3,150);
 const floor=tunnel?-18:Math.min(x.y,z.y,.4+D/2);
 const at=rule.level??(tunnel?-D*.6-2:Math.max(x.y,z.y)+pitch);
 const obstacles=corridorObstacles(i,margin);
 const window=new T.Box3().setFromPoints([x,z,p,q]).expandByScalar(Math.max(21,pitch*4));
 window.min.y=floor;window.max.y=ceiling;
 const local=obstacles.filter(o=>o.box.intersectsBox(window));
 const axes=['x','y','z'];
 const bounds=[[estate.west+D*.5,estate.east-D*.5],[floor,ceiling],[estate.north+D*.5,estate.south-D*.5]];
 const grids=axes.map((k,index)=>{
  const [lo,hi]=bounds[index],points=[x[k],z[k]];
  const add=n=>{
   if(!Number.isFinite(n)||n<lo||n>hi||points.some(l=>Math.abs(l-n)<.001))return;
   points.push(n)
  };
  if(k==='y')add(at);
  for(const h of [x[k],z[k]])for(const j of [1,-1,2,-2])add(h+j*pitch);
  add((x[k]+z[k])*.5);
  const candidates=[];
  for(const {box,type} of local){
   for(const n of [box.min[k]-radius*.43-.055,box.max[k]+radius*.43+.055]){
    const cost=Math.min(Math.abs(n-x[k]),Math.abs(n-z[k]))+type*3;
    candidates.push({n,cost})
   }
  }
  candidates.sort((a,b)=>a.cost-b.cost);
  for(const {n} of candidates){
   if(points.length>=(k==='y'?15:22))break;
   if(!points.some(v=>Math.abs(n-v)<Math.max(.35,radius*.5)))add(n)
  }
  return Array.from(new Set(points)).sort((a,b)=>a-b)
 });
 if(bounds.some(([lo,hi],j)=>x[axes[j]]<lo||x[axes[j]]>hi||z[axes[j]]<lo||z[axes[j]]>hi))return null;
 const [xs,ys,zs]=grids;
 const ny=ys.length,nz=zs.length,offset=[ny*nz,nz,1];
 const point=id=>new T.Vector3(xs[Math.floor(id/offset[0])],ys[Math.floor(id/nz)%ny],zs[id%nz]);
 const number=w=>axes.reduce((n,k,j)=>n+grids[j].indexOf(w[k])*offset[j],0);
 const axisCode=d=>{
  for(let i=0;i<3;i++)if(Math.abs(d[axes[i]])>.9)return 2*i+(d[axes[i]]>0?1:0);
  return 6
 };
 const initial=number(x),end=number(z),startAxis=axisCode(u),goalAxis=axisCode(v);
 const edges=new Map(),known=new Map(),pq=corridorHeap();
 const free=(a,b,from,to)=>{
  const key=Math.min(from,to)*8192+Math.max(from,to);
  if(edges.has(key))return edges.get(key);
  const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y),minZ=Math.min(a.z,b.z),maxZ=Math.max(a.z,b.z);
  let ok=true;
  for(const obj of local){
   const {min,max}=obj.box;
   if(max.x<minX||max.y<minY||max.z<minZ||min.x>maxX||min.y>maxY||min.z>maxZ)continue;
   if(obj.type&&closestLines(a,b,obj.a,obj.b).distance**2>=obj.w2)continue;
   ok=false;break
  }
  edges.set(key,ok);return ok
 };
 const put=(pos,h,dir,cost,prev,len,turns)=>{
  const key=pos*8+dir;
  if((known.get(key)??Infinity)<=cost)return;
  known.set(key,cost);
  pq.push({pos,h,dir,cost,key,prev,len,turns,priority:cost+h.manhattanDistanceTo(z)})
 };
 put(initial,x,startAxis,0,null,stub,0);
 let visits=0;
 while(visits++<17500){
  const node=pq.pop();if(!node)return null;
  const {pos,h,dir,turns}=node;
  if(node.cost>known.get(node.key))continue;
  if(pos===end&&dir!==goalAxis){
   const points=[q];
   for(let r=node;r;r=r.prev)points.push(r.h);
   const via=cleanBends([p,...points.reverse()]).slice(1,-1).map(o=>o.toArray().map(n=>Math.round(n*1000000)/1e6));
   const spec={...run.spec,axis:'direct',via};
   if(!validPipeSpec(spec))return null;
   const r=manualRun({...run,spec},p,q,u,v,stub);
   if(r.flaws.length)continue;
   return {r,spec,visits}
  }
  for(let d=0;d<6;d++){
   if(d===(dir^1))continue;
   const j=d>>1,k=axes[j],step=(d&1)?1:-1;
   const idx=Math.floor(pos/offset[j])%grids[j].length;
   if(idx+step<0||idx+step>=grids[j].length)continue;
   const to=pos+step*offset[j],b=point(to),len=Math.abs(b[k]-h[k]),bend=d!==dir;
   if(bend&&turns>=21)continue;
   if(!free(h,b,pos,to))continue;
   const short=bend&&node.prev?Math.max(0,radius*2.04-node.len):0;
   const detour=j!==1&&(tunnel||high)?Math.min(5,Math.abs(h.y-at)*.21):0;
   const rise=j===1&&step>0&&h.y>=Math.max(x.y,z.y);
   const weight=1+detour+(rise&&find(l[2]).k==='pump'?6:0);
   const penalty=bend?Math.max(1.6,D*1.65)+short*9:0;
   put(to,b,d,node.cost+len*weight+penalty,node,bend?len:node.len+len,turns+Number(bend))
  }
 }
 return null
}
