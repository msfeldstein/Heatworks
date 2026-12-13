function acYardArt(group,b){
 const g=new T.Group();group.add(g);g.name='Station switchyard';
 const {nodes,edges}=acConfiguration(b.stationGrid,unitEntries(b));
 const steel=0x72838b,porcelain=0x785442,copper=0xb67b4d,ceramic=0xbbd1d2;
 for(const n of nodes){
  if(n.unit||!n.pos)continue;
  const {x,y,z}=n.pos;
  const low=['load','motor'].includes(n.kind);
  box(0x8d8b7e,x,.14,z,17,.32,10,g);
  if(low){
   box(0x59717b,x,2.14,z,10,3.85,5,g);
   box(0xb3b7ab,x,4.1,z,10.4,.26,5.4,g);
   for(let j=-4;j<=4;j+=2){
    box(0x929c9a,x+j,2.12,z+2.54,1.92,3.36,.11,g);
    box(0x253740,x+j,2.6,z+2.64,.76,.5,.09,g);
    box(0xedb24a,x+j+.62,1.68,z+2.64,.17,.44,.08,g)
   }
  }else for(const end of [-6,6]){
   box(0x5c6264,x+end,.65,z,1.8,1.18,5.4,g);
   for(const dz of [-2,2])box(steel,x+end,y*.48,z+dz,.24,y-.76,.24,g);
   box(steel,x+end,y-1.8,z,.41,.43,6.6,g);
   const count=Math.ceil((y-3)/2);
   for(let j=0;j<count;j++){
    const z0=z+2*(j%2?1:-1);
    beam(g,steel,[x+end,1+j*2,z0],[x+end,3+j*2,2*z-z0],.14)
   }
  }
  for(const dz of [-2,0,2]){
   if(low){cy(porcelain,x,y-.38,z+dz,.26,.84,g);continue}
   for(const dx of [-6,6]){
    cy(porcelain,x+dx,y-.89,z+dz,.29,1.76,g);
    for(let k=0;k<7;k++)cy(ceramic,x+dx,y-1.38+.185*k,z+dz,.54,.085,g);
   }
   beam(g,copper,[x-6.2,y,z+dz],[x+6.2,y,z+dz],.14,true);
   cy(steel,x,y*.5,z+dz,.21,y,g);
   cy(porcelain,x,y*.54,z+dz,.58,2.05,g);
   cy(ceramic,x,y*.54+1.04,z+dz,.61,.16,g)
  }
  box(0x405358,x+7,1.22,z+3,1,2.05,.93,g);
  box(0xedbc56,x+7,1.62,z+3.48,.64,.29,.06,g)
 }
 for(const e of edges){
  if(!e.pts.length)continue;
  for(let i=1;i<e.pts.length;i++){
   const a=e.pts[i-1],b=e.pts[i];if(a.distanceToSquared(b)<.001)continue;
   beam(g,e.closed?0x485961:0x954f43,a.toArray(),b.toArray(),.17*Math.sqrt(e.copies),true)
  }
  if(e.xf){
   const p=e.pts[1].clone().lerp(e.pts[2],.5),{x,z}=p;
   box(0x88877e,x,.23,z,12,.49,8,g);
   box(0x637475,x,2.58,z,8,4.3,4.4,g);
   for(let i=-7;i<=7;i++)for(const side of [-1,1])box(steel,x+i*.47,2.5,z+side*2.48,.13,3.92,1.46,g);
   for(let i=-1;i<=1;i++){
    cy(porcelain,x+i*2.8,5.83,z,.43,2.42,g);
    for(let j=0;j<8;j++)cy(ceramic,x+i*2.8,5.1+j*.23,z,.71,.12,g)
   }
  }
 }
}
