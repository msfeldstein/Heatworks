const headerKnuckle=new T.SphereGeometry(.5,12,8);
function headerArt(group,b){
 const rows=unitEntries(b),h=b.headers,ports=new Map();
 const g=new T.Group();g.name='Circulating water transfer';group.add(g);
 for(const n of h.nodes){
  const a=utilityDatum(n,rows),back=utilityDatum(n,rows,true);
  if(!a||!back)continue;
  ports.set(n.id,{...n,pos:a,back});
  if(n.unit)continue;
  const rack=utilityRack(h,n);
  for(const [j,p] of [a,back].entries()){
   const {x,y,z}=p,c=j?0xb37356:0x3c8597;
   const L=rack.length,w=rack.width;
   if(n.kind==='tank'){
    cy(0x9ba7a6,x,y,z,7.5,6.4,g);
    for(let i=0;i<5;i++)cy(c,x,y-2.6+1.3*i,z,7.61,.13,g);
    continue
   }
   beam(g,c,[x-L/2,y,z],[x+L/2,y,z],w,true);
   for(const sign of [-1,1]){
    const end=x+sign*L/2;
    beam(g,0x66727a,[end-sign*.3,y,z],[end,y,z],w+.34,true);
    beam(g,0x96a6a5,[end,y,z],[end+sign*.11,y,z],w-.06,true);
    for(let i=0;i<16;i++){
     const dy=Math.cos(i*Math.PI/8)*(w*.5+.07),dz=Math.sin(i*Math.PI/8)*(w*.5+.07);
     beam(g,0xd6c79f,[end,y+dy,z+dz],[end+sign*.08,y+dy,z+dz],.095,true)
    }
   }
   const sets=Math.ceil(L/7);
   for(let i=0;i<=sets;i++){
    const sx=x+(L-2)*(i/sets-.5);
    beam(g,0x55646a,[sx-.12,y,z],[sx+.12,y,z],w+.14,true);
    if(y>w*.4)box(0x827e73,sx,y*.5,z,1.1,y,w*.87,g)
   }
   for(const dx of rack.places.values()){
    cy(0x677379,x+dx,y+w*.49,z,.2,.94,g);
    cy(0xd9a444,x+dx,y+w*.49+.52,z,.52,.2,g)
   }
  }
 }
 for(const e of h.lines){
  if(!ports.has(e.a)||!ports.has(e.b))continue;
  for(const j of [0,1]){
   const pts=utilityPipe(h,rows,ports.get(e.a),ports.get(e.b),e,!!j);
   const c=!e.open?0x9a4f42:j?0xb0785e:0x478ca0,w=e.mm*.001*Math.sqrt(e.n);
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],len=a.distanceTo(b);if(len<.01)continue;
    beam(g,c,a.toArray(),b.toArray(),w,true);
    if(i===1&&len>.7){
     const start=a.clone().lerp(b,.16),end=a.clone().lerp(b,.3);
     beam(g,!e.open?0xcd5839:!j&&e.head?0x49606b:0x979f9a,start.toArray(),end.toArray(),w*1.24,true);
     if(!j){
      const p=start.lerp(end,.5);
      box(e.open?0xecb649:0xd34336,p.x+w*.62,p.y,p.z,w*.35,.45,.52,g)
     }
    }
    if(i<pts.length-1)mesh(headerKnuckle,c,b.x,b.y,b.z,w,w,w,g);
    if(len>5)for(const d of [.11,.89])beam(g,0x566469,a.clone().lerp(b,d).toArray(),a.clone().lerp(b,d+.18/len).toArray(),w*1.08,true)
   }
  }
 }
}
