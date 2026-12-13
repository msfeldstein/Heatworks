// Local coordinates of the fabricated assemblies match the cladding and crane.
function workSteel(root,v,paths,sparse){
 const k=v.fit;if(!k)return;
 const b=(...args)=>box(...args,root);
 const {iron,zinc,ivory,safety,tide,black}=finishColors;
 const W=v.len/2,D=v.span/2,y=k.y;
 const beamX=(x,h,z,len,depth=.46)=>{
  b(iron,x,h,z,len,depth,.068);
  for(const sign of [-1,1])b(zinc,x,h+sign*depth*.49,z,len,.081,.265)
 };
 const beamZ=(x,h,z,len,depth=.47)=>{
  b(iron,x,h,z,.069,depth,len);
  for(const sign of [-1,1])b(zinc,x,h+sign*depth*.49,z,.27,.075,len)
 };
 const cuts=[];
 for(const p of model.parts){
  const a=shopCoord(v,p),[w,d,h]=size(p);
  if(p.y>y+.51||p.y+h<y-.51)continue;
  const x=(v.r%2?d:w)/2+.21,z=(v.r%2?w:d)/2+.21;
  cuts.push([a.x-x,a.z-z,a.x+x,a.z+z])
 }
 if(paths)for(const r of paths.values()){
  for(let i=1;i<r.pts.length;i++){
   const start=r.pts[i-1],end=r.pts[i];
   if((start.y-y)*(end.y-y)>0||Math.abs(start.y-end.y)<1e-5)continue;
   const t=(y-start.y)/(end.y-start.y),pt=shopCoord(v,start.clone().lerp(end,t));
   const radius=.5*(r.diameter||.3)+.18;
   cuts.push([pt.x-radius,pt.z-radius,pt.x+radius,pt.z+radius])
  }
 }
 for(let i=0;i<=k.bays;i++){
  const x=-W+.64+i*k.grid;
  for(const sign of [-1,1]){
   const z=sign*(D-.751);
   b(0x989f9f,x,.123,z,1.82,.322,1.615);
   b(iron,x,.316,z,1.375,.14,1.365)
  }
 }
 if(k.floor){
  const sections=notchedSurface(-W+1,-D+1,W-1,D-1,cuts);
  for(const [a,b0,c,d] of sections){
   const w=c-a,z=d-b0,m=(a+c)*.5,n=(b0+d)*.5;
   if(w<.025||z<.025)continue;
   b(k.floor===1?0x70adba:0x989f9f,m,y-.11,n,w,.22,z);
   if(!sparse&&w>1.4&&z>.6)for(const sign of [-1,1])b(safety,m,y+.012,n+sign*(z*.5-.09),w-.1,.012,.074);
   if(w>.36&&z>.4){
    for(let i=0;i<=k.bays;i++){
     const x=-W+.64+i*k.grid;
     if(x>=a-.38&&x<=c+.38)beamZ(x,y-.52,n,z,.58)
    }
    if(!sparse)for(let j=0;j<Math.ceil(z/3.1);j++)beamX(m,y-.315,b0+(j+.5)*z/Math.ceil(z/3.1),w,.19)
   }
  }
 }
 if(k.lift){
  const x=-W+3,z=-D+3;
  for(const dx of [-1.41,1.41])for(const dz of [-1.27,1.27])b(iron,x+dx,(y+3.9)/2,z+dz,.15,y+3.9,.15);
  for(let i=0;i<y+3;i+=2.7){
   b(zinc,x,i+.32,z-1.27,2.85,.12,.14);
   for(const sign of [-1,1])b(zinc,x+sign*1.41,i+.32,z,.136,.13,2.55)
  }
  for(const l of [0,y]){
   b(tide,x,l+2.686,z+1.26,2.76,.47,.24);
   for(const s of [-1,1])b(safety,x+1.09*s,l+1.236,z+1.26,.125,2.458,.24);
   b(0xfaf2d9,x,l+2.678,z+1.41,1.06,.125,.09);
   b(0x626e75,x,l+.034,z,2.78,.08,2.5)
  }
  b(zinc,x,y+3.33,z,3.09,.45,2.89);b(iron,x,y+3.72,z,1.71,.46,1.04)
 }
 if(k.store>0){
  const a=y+.03,l=v.len-4,w=k.store,z=D-1.88-w/2;
  b(0x516067,0,a,z,l,.047,w);
  for(const s of [-1,1]){
   b(safety,0,a+.033,z+s*(w-.16)/2,l,.039,.16);
   b(safety,(l-.16)*s/2,a+.033,z,.16,.039,w)
  }
  if(!sparse)for(let i=0;i<l-1;i+=1.1)b(safety,i-l*.5+.52,a+.045,z-w*.5+.295,.21,.037,.44)
 }
 const y0=k.floor?y-1.5:2.8;
 for(let i=0;i<k.trays;i++){
  const h=y0+i*.39,z=D-1.53;
  b(iron,0,h,z,v.len-3,.066,.64);
  for(const side of [-1,1])b(zinc,0,h+.091,z+.316*side,v.len-3,.152,.032);
  if(!sparse)for(let j=0;j<5;j++)b(j===2?0x8d4429:black,0,h+.087,z-.236+.114*j,v.len-3,.088,.084)
 }
 for(let j=0;j<k.ducts;j++)beam(root,j%2?tide:zinc,[-W+1.5,y0+j*.18,-D+1.405],[W-1.5,y0+j*.18,-D+1.405],.099,true);
 for(let i=0;i<k.vents;i++){
  const x=(i+.5)*((v.len-4)/k.vents)-W+2,z=-D+.06,h=v.h-3.15;
  b(tide,x,h,z,1.85,2.1,1.72);
  b(black,x,h,z-1,1.67,1.84,.29);
  for(let j=0;j<11;j++)b(zinc,x,h-.8+j*.164,z-1.174,1.64,.046,.18);
  b(zinc,x,h,z+1.63,1.72,1.21,1.65)
 }
 const hatch=hallHatch(v);
 if(hatch&&!v.cover){
  const [a,n,c,d]=hatch;
  for(const side of [-1,1]){
   b(safety,(a+c)/2,v.h+.134,side<0?n:d,c-a,.245,.28);
   b(safety,side<0?a:c,v.h+.134,0,.28,.245,d-n)
  }
 }
}