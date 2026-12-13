// Ground-scale details for the construction parcel. Keep all placement
// deterministic so returning to a unit never shuffles parked vehicles.
function parcelSeed(code){
 let s=(Math.abs(Math.round(code))+87139)>>>0;
 return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
// Retained woodland on unused land. The sample field is fixed in valley
// coordinates. Construction removes only the stands intersecting the buffer.
function coverSetting(b){
 return b.sitePlan?.cover??2
}
function coverInputs(b){
 if(!b.parts.length&&!b.district)return null;
 const units=unitEntries(b).map(q=>q.unit);
 const style=coverSetting(b);
 if(!style)return null;
 const zones=[];
 for(const u of units){
  const pad=u.sitePlan?.auto===false?null:plantApron(u);
  if(pad){
   zones.push([pad.a-34,pad.b-30,pad.c+43,pad.d+40]);
   zones.push([pad.a-57,pad.b-46,pad.a+7,pad.d+53]);
   zones.push([pad.a-46,pad.d-9,pad.c+67,pad.d+21])
  }
  for(const p of u.parts){
   const [w,d]=size(p),gap=p.k==='mirror'?18:coolers.includes(p.k)?34:22;
   zones.push([p.x-w/2-gap,p.z-d/2-gap,p.x+w/2+gap,p.z+d/2+gap]);
   if(p.k==='river')zones.push([p.x-18,p.z-34,315,p.z+34])
  }
  // Preserve both the layout and the swept projection of manually
  // positioned pipe legs, including high lines and buried runs.
  const points=u.parts.map(p=>[p.x,p.z]);
  for(const a of Object.values(u.pipework||{}))for(const [x,,z] of a.via||[])points.push([x,z]);
  if(points.length){
   const X=points.map(p=>p[0]),Z=points.map(p=>p[1]);
   zones.push([Math.min(...X)-19,Math.min(...Z)-19,Math.max(...X)+19,Math.max(...Z)+19])
  }
  for(const p of u.sitePlan?.runs||[]){
   const m=patchInfo(p),gap=m.k===1?11:17;
   zones.push([m.x-m.w/2-gap,m.z-m.depth/2-gap,m.x+m.w/2+gap,m.z+m.depth/2+gap])
  }
 }
 return {style,zones}
}
const coverFields=[];
function naturalStand(style){
 if(coverFields[style])return coverFields[style];
 const land=[],rnd=parcelSeed(572793+17*style);
 function place(x,z,ht,kind){
  if(x>290||x< -1491||z< -591||z>591)return;
  // Keep the main gate, utility access and existing bank clear.
  if(Math.abs(x+746)<12||Math.abs(z-36)<14||Math.abs(z+35)<12)return;
  land.push([x,z,ht,kind,rnd()*6.283])
 }
 function clump(x,z,n,s,mix){
  for(let i=0;i<n;i++){
   const a=rnd()*6.283,r=Math.sqrt(rnd())*s,shrub=rnd()<.27;
   const ht=shrub?1.22+rnd()*3.68:6.3+rnd()*9.16+6.7*(1-r/s);
   place(x+Math.cos(a)*r,z+Math.sin(a)*r,ht,shrub?2:rnd()<mix?1:0)
  }
 }
 const fallow=style===1;
 for(let i=0;i<(fallow?36:96);i++){
  const x=-1480+1750*rnd(),z=-590+1180*rnd();
  const size=23+rnd()*53;
  clump(x,z,Math.floor(size*(fallow?.38:.72)),size,rnd()*.62)
 }
 // Narrow and somewhat interrupted belts along old field boundaries.
 for(let i=0;i<(fallow?14:19);i++){
  const north=i%2===0,axis=(north?-1440:-560)+rnd()*(north?1670:1020);
  const offset=(north?-575:-1440)+rnd()*(north?837:1337);
  const len=106+400*rnd(),type=rnd()>.63?1:0;
  for(let j=0;j<len;j+=5.6+rnd()*7.43){
   const a=axis+Math.sin(j*.014)*4.17+rnd()*4.27;
   const v=offset+j;
   if(rnd()>.144)place(north?a:v,north?v:a,6.61+rnd()*6.48,type);
   if(rnd()>.68)place(north?a+2:v+3,north?v+3:a+2,1.73+rnd()*2.77,2)
  }
 }
 return coverFields[style]=land
}
function clearStand(cover){
 if(!cover)return [];
 return naturalStand(cover.style).filter(([x,z])=>!cover.zones.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d))
}
function autoLanes(u){
 const pad=u.sitePlan?.auto===false?null:plantApron(u);
 if(!pad)return [];
 const {a,b,c,d}=pad,lanes=[];
 if(d<estate.south-11)lanes.push([1,Math.max(estate.west,a-36),d+7,Math.min(estate.east,c+54),d+7]);
 if(a>estate.west+11)lanes.push([1,a-7,Math.max(estate.north,b-36),a-7,Math.min(estate.south,d+42)]);
 return lanes
}


function roadScene(b,paths,selected=-1){
 const rows=unitEntries(b),focus=b.district?.focus||1;
 const survey=blockGeometry(rows,focus,paths);
 const blocks=[],roads=[],starts=[],bounds=estate;
 const reserve=(a,z,c,d)=>blocks.push([a,z,c,d]);
 for(const {unit,id} of rows){
  const add=(lane,i)=>{
   const v=patchInfo(lane);
   roads.push({v,id,i});
   if(id===focus&&(i===selected||selected<0))starts.push(v)
  };
  for(const v of autoLanes(unit))add(v,-1);
  for(const [i,raw] of (unit.sitePlan?.runs||[]).entries()){
   const m=patchInfo(raw);
   if(m.k===1){add(raw,i);continue}
   if([0,2,4,14].includes(m.k))continue;
   reserve(m.x-m.w/2,m.z-m.depth/2,m.x+m.w/2,m.z+m.depth/2)
  }
 }
 for(const s of survey)for(const {box:o} of s.shapes.concat(s.segments)){
  if(o.min.y>4.96||o.max.y<-.12)continue;
  reserve(o.min.x,o.min.z,o.max.x,o.max.z)
 }
 return {blocks,roads,starts,focus,bounds}
}
// Compressed orthogonal grid. All centerline points have a 4.8 m buffer
// either side. Obstacles are marked as rectangles once per search.
function connectRoad(scene,key){
 const {blocks,roads,starts,focus}=scene;
 const {west:W,north:N,east:E,south:S}=estate;
 const which=Number(key),other=roads.filter(r=>r.id===which&&r.id!==focus).map(r=>r.v);
 if(!starts.length||which&&!other.length)return null;
 const xs=new Set([W+6,E-6]),zs=new Set([N+6,S-6]);
 for(let x=W+15;x<=E-15;x+=10)xs.add(x);
 for(let z=N+15;z<=S-15;z+=10)zs.add(z);
 // Preserve narrow aisles between adjacent mirror blocks.
 for(const [a,b,c,d] of blocks)if(c-a>=110&&d-b>=110){
  for(const x of [Math.floor(a-5.01),Math.ceil(c+5.01)])if(x>=W+6&&x<=E-6)xs.add(x);
  for(const z of [Math.floor(b-5.01),Math.ceil(d+5.01)])if(z>=N+6&&z<=S-6)zs.add(z)
 }
 for(const v of starts.concat(other)){
  for(const x of [v.a,v.c])if(x>=W+5&&x<=E-5)xs.add(x);
  for(const z of [v.b,v.d])if(z>=N+5&&z<=S-5)zs.add(z)
 }
 const X=[...xs].sort((a,b)=>a-b),Z=[...zs].sort((a,b)=>a-b);
 const w=X.length,h=Z.length,len=w*h;
 const walls=new Uint8Array(len),scores=new Float64Array(len*2).fill(Infinity);
 const parent=new Int32Array(len*2).fill(-1);
 for(const [a,b,c,d] of blocks){
  const x1=X.findIndex(v=>v>=a-5),z1=Z.findIndex(v=>v>=b-5);
  if(x1<0||z1<0)continue;
  let x2=x1;while(x2<w&&X[x2]<=c+5)x2++;
  for(let i=z1;i<h&&Z[i]<=d+5;i++)walls.fill(1,w*i+x1,w*i+x2)
 }
 const covers=(rows,x,z)=>rows.some(v=>v.along?v.z===z&&Math.abs(v.x-x)<=v.w*.5:v.x===x&&Math.abs(v.z-z)<=v.depth*.5);
 const heap=corridorHeap();
 const target=(x,z)=>which?covers(other,x,z):key==='east'?x===E-6:key==='north'?z===N+6:key==='west'?x===W+6:key==='south'?z===S-6:x===E-6||x===W+6||z===N+6||z===S-6;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a=i+w*j;
  if(walls[a]||!covers(starts,X[i],Z[j]))continue;
  for(const n of [a,a+len]){scores[n]=0;heap.push({priority:0,n})}
 }
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 let found=-1,visits=0;
 for(let item;(item=heap.pop());){
  const {priority,n}=item;
  if(scores[n]!==priority)continue;
  const i=n%w,j=Math.floor((n%len)/w),axis=n>=len?1:0;
  visits++;
  if(target(X[i],Z[j])){found=n;break}
  for(const [dx,dz] of dirs){
   const u=i+dx,v=j+dz;
   if(u<0||u>=w||v<0||v>=h)continue;
   const a=u+w*v;if(walls[a])continue;
   const next=a+(dz?len:0);
   const cost=priority+Math.abs(X[i]-X[u])+Math.abs(Z[j]-Z[v])+(axis!==Math.abs(dz)?21:0);
   if(cost<scores[next]){
    scores[next]=cost;parent[next]=n;
    heap.push({priority:cost,n:next})
   }
  }
 }
 if(found<0)return null;
 let path=[];
 for(let n=found;n>=0;n=parent[n])path.unshift([X[n%w],Z[Math.floor((n%len)/w)]]);
 if(!which){
  const [x,z]=path.at(-1);
  const test=key==='near';
  path.push((key==='east'||test&&x===E-6)?[E,z]:(key==='west'||test&&x===W+6)?[W,z]:(key==='north'||test&&z===N+6)?[x,N]:[x,S])
 }
 const bends=path.filter(([x,z],i)=>i===0||i===path.length-1||!(path[i-1][0]===path[i+1][0]||path[i-1][1]===path[i+1][1]));
 const runs=bends.slice(1).map((q,i)=>[1,...bends[i],...q]);
 const lanes=runs.map(patchInfo);
 if(lanes.some(v=>!v.valid))return null;
 return {runs,bends,visits,metres:lanes.reduce((n,r)=>n+r.length,0),price:lanes.reduce((n,r)=>n+r.cost,0)}
}