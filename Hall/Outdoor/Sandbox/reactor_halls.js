function fissionHall(p,g){
 const d=reactorFor(p),F=finishColors,k=d.id;
 const {castDrum,ashClad,cloudSkin,whiteCast,greyCast,chalkSkin,blueSkin,jadeSkin,claySkin,bronzeCrown,
  black,joint,safety,zinc,iron,lag,ivory,plinth,roofSkin,silver}=F;
 const detail=model.parts.length<75||!!inspection;
 const {b,c,rod,spin,group,rail,signage,dock,louvre,ribbon,hall,chiller,pipe,stairs,mark,lamp}=civilKit(g,detail);
 const [w,depth,h]=d.envelope,fw=w*.5,fd=depth*.5;
 const n=model.district?.focus||1+model.parts.filter(o=>o.k==='atom'&&o.id<p.id).length;
 const antenna=(x,y,z,H)=>{
  c(iron,x,y+H*.5,z,.164,H);
  for(let j=0;j<3;j++)c(ivory,x,y+(.2+.27*j)*H,z,.187,.39);
  c(black,x,y+H,z,.34,.219);c(0xff5222,x,y+H+.177,z,.175,.221)
 };
 const exhaust=(x,y,z,count)=>{
  for(let i=0;i<count;i++){
   const xx=x+i*1.86;
   c(iron,xx,y+.32,z,1.59,.65);c(zinc,xx,y+1.59,z,1.18,2.36);
   c(black,xx,y+2.76,z,1.41,.228);c(joint,xx,y+2.88,z,1.1,.027)
  }
 };
 const band=(x,y,z,w,h,d,col)=>{
  b(col,x,y,z,w,h,d);b(iron,x,y-h/2,z,w+.07,.078,d+.061)
 };
 if(k==='abwr'){
  // Deep-set reinforced base with a lighter, metal-clad high bay.
  hall(-4,0,-3,57,35.7,49,whiteCast,1);
  hall(-4,35.7,-3,52,21.84,46.7,chalkSkin,2);
  band(-4,36.48,-3,57.42,1.87,49.56,blueSkin);
  band(-4,39.1,-3,52.48,1.48,47.16,cloudSkin);
  band(-4,53.86,-3,52.47,1.58,47.06,blueSkin);
  band(-4,55.27,-3,52.54,.34,47.12,jadeSkin);
  for(const side of [-1,1]){
   for(let j=0;j<3;j++)ribbon(-21.2+17.2*j,51.77,-3+side*23.34,14.76,1.6,side<0?Math.PI:0);
   ribbon(-4+side*26,51.77,-3,36,1.6,side*Math.PI/2);
   b(greyCast,-4+side*25.7,18.12,21.97,2.25,36.24,1.34);
   for(const x of [-24.24,16.24])antenna(x,57.71,side*18,3.58)
  }
  for(let j=0;j<4;j++)hall(-19+j*9.7,57.61,-3,4.16,1.39,31.73,cloudSkin,0);
  hall(30.2,0,-1,11.84,29.8,46,greyCast,1);
  hall(-6,0,24.7,55,14.42,6.1,cloudSkin,0);
  hall(30,0,18,12.18,19.3,17,whiteCast,1);
  hall(-32,0,0,9.45,23.4,28,ashClad,0);
  dock(-21,.19,27.86,6.75,8.6);dock(8,.19,27.86);
  ribbon(-6.6,11.87,27.83,49.7);
  signage(12.9,26.4,21.88,n,2.18);
  for(const y of [21.44,25.27,29.1])for(const x of [-20.48,-9.33])louvre(x,y,21.79,8.13,2.56);
  for(let j=0;j<4;j++)chiller(-25.6+j*8.3,14.67,24.96,6.75,3.53);
  if(detail)stairs(25.37,.16,22.71,20.1,Math.PI/2);
  rail(-5,14.7,27.54,52);exhaust(27.92,30.22,9,3)
 }else if(k==='small'){
  // A lower, compact power block with a stepped blue roof lantern.
  hall(-2,0,-1.1,31.9,19.8,28.4,greyCast,1);
  hall(-3,19.8,-2,26,11.61,24,cloudSkin,2);
  hall(-4,31.42,-2,16.8,2.65,18.73,blueSkin,0);
  hall(16.1,0,-1,5.78,16.7,26.4,chalkSkin,2);
  hall(3,0,12.76,29.48,8.43,5.64,chalkSkin,0);
  band(-3,21.25,-2,26.52,2.16,24.52,blueSkin);
  band(-3,24.1,-2,26.5,.31,24.5,jadeSkin);
  for(const side of [-1,1]){
   ribbon(-3,29.22,-2+12*side,22,1.52,side<0?Math.PI:0);
   ribbon(-3+13*side,29.22,-2,20.64,1.52,side*Math.PI/2)
  }
  for(const x of [-14.8,11.8])hall(x,0,10.8,4.7,20.66,7.14,blueSkin,0);
  signage(-14.85,15.9,14.54,n,1);
  dock(6.82,.14,15.75,4.71,5.44);ribbon(4.43,7.27,15.71,16,.95);
  for(const x of [-7.49,1.73])louvre(x,15.26,13.11,6.86,2.48);
  chiller(-7,8.78,13.63,5.49,3.32);chiller(6,8.78,13.63,6,3.35);
  rail(3,8.94,15.63,27.3);antenna(-13,31.7,-11,3.7);
  for(const s of [-1,1])pipe(s>0?zinc:silver,[[-17.52,1.2,-7+s*.32],[-18.57,1.2,-7+s*.32],[-18.57,13,-7+s*.32],[-17.8,13,-7+s*.32]],.28)
 }


 else if(k==='heavy'){
  // Shallow concrete dome on a 41.5 m internal drum.
  const x=-7.86,r=21.91;
  spin('pwrDrum',castDrum,x,0,0,r/22.4,38.1/45.6);
  spin('capDome',F.castBay,x,37.9,0,44.1,8.15);
  for(const [y,dia,t,col] of [[.67,44.52,1.32,greyCast],[2.05,44.17,.39,ashClad],[35.2,44.1,.24,iron],[36.02,44.29,1.117,whiteCast],[37.48,45.07,1.18,greyCast],[38.13,45.14,.18,zinc]]){
   spin('pwrRim',col,x,y,0,dia,t)
  }
  const polar=(a,rad,y)=>[x+Math.sin(a)*rad,y,Math.cos(a)*rad];
  for(let j=0;j<72;j++){
   const a=j*Math.PI/36,next=a+Math.PI/36;
   rod(zinc,polar(a,22.43,39.17),polar(next,22.43,39.17),.081);
   rod(zinc,polar(a,22.43,38.19),polar(a,22.43,39.17),.072);
   if(j%6===0){
    b(ashClad,...polar(a,21.88,18.87),.42,37.42,.36).rotation.y=a;
    if(detail)for(let e=0;e<12;e++){
     const cap=k=>polar(a,22.05*Math.cos(k*.127),38+8.15*Math.sin(k*.127));
     rod(zinc,cap(e),cap(e+1),.068)
    }
   }
  }
  c(iron,x,46.01,0,2.62,.25);c(zinc,x,46.31,0,1.42,.46);
  for(const n of [0,1,2,3]){const a=(n+.5)*Math.PI/2;c(0xff5222,...polar(a,22.38,39.37),.162,.39)}
  hall(22.3,0,-.45,17,20.44,45.14,whiteCast,1);
  hall(18,20.51,-3,15.3,8.46,29,ashClad);
  hall(4.5,0,21.25,44.6,9.6,6.34,greyCast);
  hall(-9.46,0,21.38,12,19.12,6.74,whiteCast,1);
  for(const i of [0,1,2])louvre(30.97,14,-14+8.7*i,5.76,2.94,Math.PI/2);
  dock(-9.46,.15,24.76);signage(-9.46,14.22,24.99,n,1.38);
  ribbon(12.68,7.52,24.49,22.3,1.09);
  for(const z of [-8.53,1.51])chiller(18,29.25,z,8,4);
  rail(13,9.99,24.26,24);
  if(detail)stairs(28.58,.02,22.87,20.36,Math.PI/2)
 }else{
  // Pale, stepped gas-cooled station, deep folded aluminum fascias.
  hall(-9,0,-6.36,47.26,45.6,44,whiteCast,1);
  hall(-9,45.7,-6.36,47.54,13.8,44.37,chalkSkin,2);
  hall(22,0,-2.6,22.2,35.01,49.89,cloudSkin,2);
  hall(20.9,35.15,-4.2,15.8,13.7,35,chalkSkin,0);
  hall(-10,0,19.8,48.3,22.73,13.68,cloudSkin,2);
  hall(-4,0,25.86,31,12.2,6.7,chalkSkin);
  band(-9,43.6,-6.36,47.91,3.13,44.53,greyCast);
  for(const [y,t] of [[47.8,1.12],[57.19,1.52]])band(-9,y,-6.36,48.04,t,44.85,ashClad);
  for(const side of [-1,1]){
   ribbon(-9,54.1,-6.36+side*22.24,44.3,1.65,side<0?Math.PI:0);
   ribbon(-9+side*23.83,54.1,-6.36,42.2,1.61,side*Math.PI/2);
   for(const x of [-26,-17,-8,1,10])b(chalkSkin,x,33.05,side*22-6.36,1.55,22.4,2.05);
   antenna(-8.44+side*20.54,59.95,13,2.49)
  }
  for(let j=0;j<6;j++)hall(-28.1+j*7.65,59.64,-6.34,3.4,1.46,31.5,cloudSkin);
  for(const x of [-21,-11,-1,9])chiller(x,23,20.65,8.16,4.68);
  for(const j of [0,1,2])louvre(20.87,26.46+j*2.74,22.51,14.5,2.16);
  dock(-12,.15,29.24,6.4,7.1);dock(7.34,.15,29.24,6.4,7.1);
  signage(24.64,20.19,22.65,n,1.63);
  ribbon(-9,18.83,26.79,43.6,1.54);
  rail(-9,23.21,26.5,46);exhaust(16.1,49.15,-7.5,5);
  if(detail)stairs(-29,.19,28.46,22.9)
 }
 // External steam sleeves and feed lines terminate at the game sockets.
 for(const v of sockets(p)){
  const a=new V(v.x,v.y,v.z),dir=direction({...p,r:0},v),main=v.service==='steam';
  const dia=main?1.08:.86;
  const inner=a.clone().addScaledVector(dir,main?-6:-10);
  pipe(lag,[inner.toArray(),a.toArray()],dia);
  for(const [offset,diam,len,col] of [[-1.77,1.57,.27,iron],[-1.41,1.45,.17,silver],[-.42,1.25,.18,black]]){
   const q=a.clone().addScaledVector(dir,offset);c(col,q.x,q.y,q.z,dia*diam,len).quaternion.setFromUnitVectors(up,dir)
  }
  if(!main){
   b(greyCast,v.x,3.88,fd-2.62,2.41,3.71,2.14);
   b(black,v.x,4.18,fd-1.51,1.97,2.24,.19);
   for(const t of [-1,1]){
    b(iron,v.x+t*.84,1.72,fd-1.65,.24,3.44,.43);
    b(zinc,v.x+t*.84,.27,fd-1.65,.58,.28,.77);
    b(mark,v.x+t*.84,3.71,fd-1.35,.14,.86,.092)
   }
  }
  if(main){
   b(greyCast,fw-3.36,v.y,v.z,2.16,3.26,3.56);
   b(iron,fw-2.07,v.y,v.z,.46,2.71,2.97)
  }
 }
}