// Hall records use ordinary site anchors and seven extra integers.
// [6, west, north, east, south, height, yaw, skin, crane, opening, cover, trolley]
// Rotating an assembly rotates the access facade and hook station as well.
function houseLine(a,b,h=30){
 const x1=Math.round(Math.min(a.x,b.x)),x2=Math.round(Math.max(a.x,b.x)),z1=Math.round(Math.min(a.z,b.z)),z2=Math.round(Math.max(a.z,b.z));
 const r=x2-x1>=z2-z1?0:1;
 return [6,x1,z1,x2,z2,h,r,0,1,1,0,52]
}
function houseInfo(run){
 const [k,x1,z1,x2,z2,h,r,style,crane,door,cover,travel]=run;
 const w=Math.abs(x2-x1),d=Math.abs(z2-z1),x=(x1+x2)*.5,z=(z1+z2)*.5;
 const span=r%2?w:d,len=r%2?d:w;
 const valid=run.length===12&&run.every(Number.isInteger)&&h>=10&&h<=90&&r>=0&&r<4&&style>=0&&style<=4&&
  crane>=0&&crane<=2&&door>=0&&door<=2&&cover>=0&&cover<=3&&travel>=0&&travel<=100&&
  Math.min(w,d)>=14&&len<=270&&span<=124&&parcelFits(x,z,w,d);
 const area=w*d;
 const cost=area*258+(w+d)*2*h*(style===4?152:122)+(crane?[0,1220000,3880000][crane]+span*(crane===1?19000:37000):0);
 const columns=Math.max(2,Math.round(len/10.6)),pitch=len/columns;
 const cross=crane===2?6.3:4.68;
 return {k,opt:siteKinds[k],x,z,w,depth:d,pad:true,area,cost,valid,h,r,style,crane,door,cover,travel,span,len,columns,pitch,cross}
}
function shopLocal(b,u,v,y=0){
 const [dx,dz]=offset(b,u,v);
 return new T.Vector3(b.x+dx,y,b.z+dz)
}
function shopCoord(b,pt){
 const [x,z]=offset({r:(4-b.r)%4},pt.x-b.x,pt.z-b.z);
 return new T.Vector3(x,pt.y,z)
}
function shopEntries(b=model){return (b.sitePlan?.runs||[]).map((run,i)=>run[0]===6?{run,i,v:houseInfo(run)}:null).filter(Boolean)}
function parseWallLines(b,paths,v){
 const cuts=[[],[],[],[]],roof=[],links=[];
 if(!paths)return {cuts,roof,links};
 const toler=.154;
 const intersects=(a,c,limit)=>{
  if(Math.abs(c-a)<.000001)return -1;
  const u=(limit-a)/(c-a);return u>=0&&u<=1?u:-1
 };
 for(const [i,l] of b.links.entries()){
  if(isShaft(l))continue;
  const r=paths.get(lineTag(l));if(!r?.pts?.length)continue;
  const R=.5*(r.diameter||.51)+toler;
  const pts=r.pts.map(q=>shopCoord(v,q));
  for(let j=1;j<pts.length;j++){
   const a=pts[j-1],c=pts[j];
   if(Math.max(a.y,c.y)<.03)continue;
   for(let s=0;s<4;s++){
    const wide=s%2===0,edge=(s<2?.5:-.5)*(wide?v.span:v.len);
    const f=intersects(wide?a.z:a.x,wide?c.z:c.x,edge);if(f<0)continue;
    const m=a.clone().lerp(c,f),u=[m.x,-m.z,-m.x,m.z][s];
    if(m.y>v.h||m.y<.06||Math.abs(u)>(wide?v.len:v.span)/2)continue;
    cuts[s].push({u,y:m.y,r:R,i});links.push(i)
   }
   const f=intersects(a.y,c.y,v.h);
   if(f>=0){
    const m=a.clone().lerp(c,f);
    if(Math.abs(m.x)<v.len/2&&Math.abs(m.z)<v.span/2)roof.push({x:m.x,z:m.z,r:R,i})
   }
  }
 }
 return {cuts,roof,links:[...new Set(links)]}
}
function shopConflicts(b,v,paths){
 const issues=[],covered=[];
 const left=v.x-v.w/2,right=v.x+v.w/2,far=v.z-v.depth/2,near=v.z+v.depth/2;
 for(const p of b.parts){
  const m=workBounds(p,.16);
  if(m.max.x<=left||m.min.x>=right||m.max.z<=far||m.min.z>=near||m.min.y>=v.h+.67)continue;
  let msg='';
  if(m.min.x<left||m.max.x>right||m.min.z<far||m.max.z>near)msg='wall crosses ';
  else if(m.max.y>v.h-.9)msg='roof too low above ';
  else if(v.crane&&m.max.y>v.h-v.cross-.56)msg='crane envelope over ';
  else if(coolers.includes(p.k)||p.k==='mirror')msg='outdoor equipment inside · ';
  else covered.push(p);
  if(msg)issues.push({label:'Hall '+msg+title(p),point:m.getCenter(new T.Vector3())})
 }
 const lines=parseWallLines(b,paths,v);
 return {issues,covered,lines}
}
function fitShop(b,ids=[],paths=null){
 const choose=new Set(ids);
 const parts=b.parts.filter(p=>ids.length?choose.has(p.id):turbines.includes(p.k)||p.k==='gen'||p.k==='cond');
 if(!parts.length)return null;
 const bounds=layoutBounds(parts);
 bounds.min.x-=5.5;bounds.max.x+=6;bounds.min.z-=6.5;bounds.max.z+=6.5;
 // Nudge the perimeter out for attached water equipment. Leave unrelated
 // buildings outside and report any unavoidable intersections.
 for(const p of b.parts){
  if(parts.includes(p)||!['pump','open','closed','rh'].includes(p.k))continue;
  const q=workBounds(p);
  if(q.intersectsBox(bounds))bounds.union(q.expandByScalar(2.45))
 }
 let ceiling=bounds.max.y;
 if(paths)for(const l of b.links){
  const r=paths.get(lineTag(l));if(!r)continue;
  for(const point of r.pts||[]){
   if(point.x>bounds.min.x&&point.x<bounds.max.x&&point.z>bounds.min.z&&point.z<bounds.max.z)
    ceiling=Math.max(ceiling,point.y+.5*(r.diameter||.5))
  }
 }
 const raw=houseLine(bounds.min,bounds.max,Math.min(90,Math.ceil(ceiling+8.3)));
 return houseInfo(raw).valid?raw:null
}
