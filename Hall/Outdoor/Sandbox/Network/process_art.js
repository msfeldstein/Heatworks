function pxShown(){
 return !avWork&&!studio.S.job&&!inspection&&!cutShell&&(studio.S.stationLive||studio.S.pxPage)
}
function pxHidden(g,unit,l){
 if(!g||!pxShown())return false;
 const tag=l.slice(0,4).join(':');
 const a=g.nodes.find(n=>n.unit===unit&&n.part===l[0]);
 const b=g.nodes.find(n=>n.unit===unit&&n.part===l[2]);
 return a&&b&&!['R','L','drive'].includes(l[1])&&!g.edges.some(e=>e.a===a.id&&e.b===b.id&&e.native===tag)
}
function pxArt(group,b){
 const g=new T.Group();g.name='Steam and feed headers';group.add(g);
 const rows=unitEntries(b),{nodes,edges}=pxConfigure(b.processNet,rows);
 const zinc=0x778890,bronze=0xc98142,teal=0x347778,lag=0xcacbc1;
 for(const n of nodes){
  if(n.part||!n.pos)continue;
  const {x,y,z}=n.pos;
  const hx=['process','district','closed','reheat'].includes(n.kind);
  const L=hx?9.8:n.kind==='valve'?1.6:5.7,w=hx?2.8:n.kind==='valve'?1.15:1.86;
  const color=n.kind==='water'||n.kind==='pump'?teal:hx?lag:0x987957;
  if(y>0)box(0x817d73,x,.14,z,L+2,.28,w+2,g);
  if(n.kind==='valve'){
   cy(zinc,x,y+1.28,z,.14,2.4,g);cy(bronze,x,y+2.28,z,1.4,.55,g)
  }
  for(const dx of [-1,1]){
   if(y>0)box(zinc,x+dx*L*.33,y*.5,z,.41,y,w*.89,g);
   const end=x+dx*L/2;
   beam(g,zinc,[end-.18,y,z],[end+.18,y,z],w+.22,true);
   for(let j=0;j<10;j++){
    const u=y+Math.cos(j*.6283)*w*.51,v=z+Math.sin(j*.6283)*w*.51;
    beam(g,bronze,[end-.22,u,v],[end+.22,u,v],.087,true)
   }
  }
  beam(g,color,[x-L/2,y,z],[x+L/2,y,z],w,true);
  for(let j=-2;j<=2;j++){
   const q=x+j*L*.17;beam(g,zinc,[q-.05,y,z],[q+.05,y,z],w+.06,true)
  }
  if(hx){
   for(const sign of [-1,1]){
    const q=x+sign*L*.35;
    cy(teal,q,y+w*.58,z,.72,1.8,g);
    cy(zinc,q,y+w*.58+.82,z,.93,.16,g);
    beam(g,sign<0?bronze:teal,[q,y+w*.58+.82,z],[q,y+w*.58+.82,z+2.8],.48,true);
    beam(g,teal,[q,y+w*.58+.82,z+2.8],[q,y*.5,z+2.8],.48,true)
   }
   box(0x3c535e,x,y+.36,z+1.56,2.4,.75,.18,g);
   box(0xe8ae4c,x,y+.36,z+1.68,1.85,.18,.08,g)
  }
 }
 for(const e of edges)if(!e.native){
  const c=!e.open?0xb35339:e.port==='tap'?bronze:e.port==='drain'?0x657e8f:lag;
  const w=e.mm*.001*Math.sqrt(e.count);
  for(let j=1;j<e.path.length;j++){
   const a=e.path[j-1],b=e.path[j],len=a.distanceTo(b);if(len<.001)continue;
   beam(g,c,a.toArray(),b.toArray(),w,true);
   if(j>1)mesh(sphere,c,a.x,a.y,a.z,w,w,w,g);
   const count=Math.floor(len/13);
   for(let k=1;k<=count;k++){
    const pos=k/(count+1),pt=a.clone().lerp(b,pos);
    beam(g,zinc,pt.toArray(),a.clone().lerp(b,pos+.16/len).toArray(),w+.12,true);
    if(pt.y>0&&a.y===b.y&&k%2)box(zinc,pt.x,pt.y*.5,pt.z,.21,pt.y,.21,g)
   }
  }
 }
}
