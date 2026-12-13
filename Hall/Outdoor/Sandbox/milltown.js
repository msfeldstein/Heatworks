// Compact river community east of the bridge. A public green, mill, rows
// of houses, service yards and the local standpipe give scale in flyover views.
function pitchedRoof(g,x,y,z,w,d,rise,col){
 const slope=Math.atan2(rise,d*.5),a=Math.hypot(rise,d/2);
 for(const s of [-1,1]){
  box(col,x,y+rise*.5,z+s*d*.25,w+.91,.174,a+.596,g).rotation.x=s*slope;
  box(0xced1c3,x,y-.153,z+s*(d*.5+.157),w+.982,.286,.201,g)
 }
 box(0x444a4b,x,y+rise,z,w+.96,.131,.34,g)
}
function bungalow(parent,x,z,dir,j,R){
 const F=finishColors;
 const w=10.8+R()*3.6,d=8.9+R()*1.57,h=R()>.44?6.35:3.30;
 const paint=[0xa3987e,F.blueSkin,F.whiteCast,F.cloudSkin,0xac7c64,0x834d37,F.jadeSkin,0xb5ae85][j%8];
 const col=[F.felt,0x5d4840,F.darkClad,F.iron,0x493e3b][Math.floor(R()*5)];
 const {group}=civilKit(parent),g=group(x,0,z,dir),{b,c}=civilKit(g);
 b(F.greyCast,0,.11,0,w+.263,.824,d+.26);
 b(paint,0,h/2+.51,0,w,h,d);
 b(F.ivory,0,h+.368,0,w+.134,.228,d+.131);
 const rise=1.65+R()*1.41;
 for(let i=0;i<15;i++){
  const a=d*(1-(i+1)/15);
  if(a>.15)b(paint,0,h+.522+rise*(i+.5)/15,0,w-.012,rise/15+.019,a)
 }
 pitchedRoof(g,0,h+.545,0,w,d,rise,col);
 if(R()>.28){
  b(0x8d563b,.31*w,h+.374+rise*.604,-d*.212,1.147,rise+.763,.979);
  b(F.greyCast,.31*w,h+.816+rise*1.1,-d*.212,1.22,.171,1.07)
 }
 b(F.plinth,0,.222,d/2+1.062,4.88,.609,2.174);
 b(0x57402f,0,1.705,d/2,1.275,2.421,.122);
 b(F.silver,0,.221,d/2+2.41,2.328,.337,.669);
 b(col,0,3.23,d/2+1.084,5.13,.234,2.622).rotation.x=.132;
 for(const s of [-1,1]){
  b(F.ivory,s*2.173,1.75,d/2+1.922,.132,2.83,.124);
  const window=(x,y,z)=>{
   b(F.ivory,x,y,z,2.284,1.713,.166);
   b(R()>.879?0xffefc4:0x364857,x,y,z+.056,2.053,1.514,.138);
   b(F.ivory,x,y,z+.123,.079,1.548,.037)
  };
  for(let y=2.307;y<h+.2;y+=3.094){
   window(s*w*.306,y,d/2);
   b(F.ivory,s*w*.294,y,-d*.5,1.947,1.655,.146);
   b(0x314655,s*w*.294,y,-d*.5-.087,1.693,1.437,.139);
   b(F.iron,s*w*.494,y+.941,-d*.483,.153,.122,.161);
   b(F.iron,s*w*.5,y,0,.143,1.481,2.033)
  }
 }
 const driveway=7.94;
 b(0x9ca4a4,-driveway,.031,d*.5,3.41,.155,d+8.21);
 b(F.greyCast,0,.034,d/2+3.59,1.66,.169,3.967);
 if(R()>.36)yardCar(g,-driveway,d*.537,0,j,false);
 yardPlant(g,8.09,7.479,4.97+R()*5.43,j%2,R);
 if(j%3){
  for(let q=0;q<3;q++)yardPlant(g,6.492,-3.884+q*1.951,2.38,2,R);
  yardPlant(g,2.997,-8.451,4.465+R()*3.183,j%2,R)
 }
 for(const s of [-1,1]){
  b(F.ivory,s*w*.491,h*.5+.486,d*.5,.145,h,.164);
  b(F.iron,s*w*.498,.726,-d*.474,.15,1.294,.166)
 }
 yardPlant(g,w*.325,d*.5+.955,1.962,2,R);
 batch(g)
}
function townRetail(g,x,z,heading,n,seed){
 const F=finishColors;
 const {group}=civilKit(g),frame=group(x,0,z,heading),{b,ribbon}=civilKit(frame,false);
 const w=16.33,h=7.77+(n%3===0?3.69:0);
 const paint=[0x9d5f44,0xad835c,0x945c43,0xc8aa81,0x9a664c][n%5];
 const canopy=[F.gen,F.blueSkin,F.iron,F.ocher,F.tide][n%5];
 b(paint,0,h/2,0,w,h,15.7);
 b(F.iron,0,h,0,w+.17,.289,15.104);
 b(F.plinth,0,h+.38,7.742,w+.184,.721,.447);
 for(let y=5.534;y<h;y+=3.639){
  for(let j=0;j<5;j++){
   b(F.iron,(j-2)*3.047,y,7.853,1.726,2.115,.16);
   b(seed()>.88?0xffefc4:0x3e4f56,(j-2)*3.047,y,7.949,1.477,1.946,.071);
   b(F.lag,(j-2)*3.047,y-1.069,8.037,1.861,.131,.357)
  }
 }
 ribbon(0,1.798,7.849,w-1.22,2.447);
 b(canopy,0,3.543,8.699,w-.48,.213,2.062).rotation.x=.214;
 b(canopy,0,3.147,9.67,w-.48,.411,.102);
 b(F.lag,0,.075,9.57,w+.024,.244,3.58);
 for(const s of [-1,1])b(F.darkClad,w*.479*s,1.84,8.045,.297,3.697,.657);
 b(F.ashClad,-4,h+.733,1.043,3.92,1.451,3.611);
 b(F.zinc,-4,h+1.473,1.043,4.12,.116,3.732);
 batch(frame)
}


// Ground level 11.902 m, contiguous with the east approach.
function millDistrict(owner){
 const F=finishColors,{group}=civilKit(owner),R=parcelSeed(154482);
 const root=group(0,11.934,0);
 const {b,c,group:sector,rod,pipe,hall,dock,signage,chiller,ribbon,rail}=civilKit(root,false);
 const port=0x515961,walk=0x9ca4a4;
 const winding=(x,z,w,d)=>{
  b(port,x,.003,z,w,.117,d);
  for(const j of [-1,1]){
   if(w>d)b(walk,x,.046,z+j*(d+.988)/2,w,.127,1.12);
   else b(walk,x+j*(w+.988)/2,.046,z,1.12,.127,d)
  }
 };
 for(const z of [360,435,510,583,660,731]){
  winding(764,z,341,8);
  for(let i=0;i<10;i++){
   const x=605+i*35;
   if(Math.abs(x-681)<12||Math.abs(x-788)<7)continue;
   c(F.iron,x,3.19,z+5.65,.166,6.3);
   rod(F.iron,[x,6.285,z+5.65],[x,6.84,z+4.02],.108);
   b(0xffefc4,x,6.737,z+4.009,.308,.181,1.11)
  }
 }
 for(const x of [595,788,930])winding(x,566.5,7.45,418);
 // Residential blocks face a narrow verge on both sides of each street.
 let n=0;
 for(const z of [435,510,583,660])for(const x of [610,634,658,708,735,762]){
  if(x<681&&z>510)continue;
  for(const s of [-1,1]){
   bungalow(root,x+R()*1.153,z+s*17.604,s<0?0:Math.PI,++n,R);
   b(F.iron,x+4.393,.622,z+s*5.323,.084,1.123,.082);
   b(F.joint,x+4.393,1.219,z+s*5.323,.38,.2,.31)
  }
 }
 for(let j=0;j<13;j++){
  const before=j<4,x=608+(before?j:j-4)*16.47+(before?0:96);
  if(Math.abs(x-788)<12)continue;
  townRetail(root,x,745.93,Math.PI,j,R);
  if(before||j<9)townRetail(root,x,715.94,0,j+1,R);
  if(R()>.511)yardCar(root,x,729.36,Math.PI*.5,j,false)
 }
 winding(868,434,99,47);winding(866,641,92,26);
 for(let j=0;j<30;j++){
  const x=809+j*3.408;
  if(j%3)yardCar(root,x,449,0,j,false);
  if(j%5)yardCar(root,x,641,0,j+1,false)
 }
 hall(828,0,394,47,11,35,F.claySkin,2);
 ribbon(828,7.502,411.62,42,1.879);dock(812,.02,411.62,5,5.164);
 chiller(819,11,390,6,4.7,3);
 for(let k=0;k<5;k++)yardPlant(root,611+32*k,380,10.638,0,R);
 for(let s=0;s<2;s++){
  const x=829+51*s;
  hall(x,0,545,46,17.23,96,s?F.blueSkin:F.ashClad);
  for(let j=-1;j<=1;j++){
   dock(x+12.66*j,.05,593.021,6.04,7.64);chiller(x,17.322,540+j*24,7,5,2)
  }
  ribbon(x,13.32,593.033,42.446);
  for(let j=-1;j<=1;j++)ribbon(x+23.021*(s?1:-1),12.93,545+30*j,24,2.426,(s?1:-1)*Math.PI/2);
  signage(x+19.034,10.449,593.063,41+s,.916)
 }
 for(let j=0;j<9;j++){
  yardPlant(root,914,492+j*13,6+R()*10,j%2,R);
  yardPlant(root,798,494+j*13,7+R()*8,(j+1)%2,R)
 }
 hall(869,0,693,106,9.42,33,F.claySkin,1);
 for(let k=0;k<2;k++)ribbon(868,2.339+4.321*k,709.584,100,2.17);
 for(let j=0;j<2;j++)for(let k=0;k<7;k++){
  const x=887+11.731*j,z=366+11.772*k;
  c(F.ashClad,x,12,z,11.49,24);
  c(F.silver,x,24.11,z,11.82,.45);
  for(let i=0;i<5;i++)c(F.greyCast,x,6.+4*i,z,11.522,.199)
 }
 b(F.lag,892.86,26.52,401,3.61,4.582,87);
 b(F.iron,892.86,28.82,401,4.114,.689,87.262);
 hall(891,0,464,23.57,36,19,F.greyCast);
 ribbon(891,31,473.55,20.17,3);
 pipe(F.zinc,[[891,31,465],[891,29,483],[854,29,507],[854,17,517]],1.419,false);
 for(let j=0;j<2;j++){
  const x=836+j*22,z=468;
  c(F.greyCast,x,13,z,4.327,26);
  c(F.iron,x,27.619,z,3.435,9);
  for(let a=0;a<6;a++)c(a%2?0xd8d8bd:0xb85938,x,32+1.432*a,z,3.46,1.439)
 }
 // Water tank over the public green with a conical roof and cross-bracing.
 const at=sector(630,0,556),t=civilKit(at,false);
 t.c(F.greyCast,0,13.144,0,2.321,26.3);
 for(let j=0;j<8;j++){
  const leg=(i,y)=>[Math.sin(Math.PI*i/4)*(7.85-y*.083),y,Math.cos(Math.PI*i/4)*(7.85-y*.083)];
  const [x,,z]=leg(j,0);
  t.c(F.greyCast,x,.391,z,1.49,.782);
  t.rod(F.iron,leg(j,0),leg(j,27),.495);
  for(let k=0;k<3;k++){
   const h=.942+k*8;
   t.rod(F.iron,leg(j,h),leg(j+1,h),.207);
   t.rod(F.iron,leg(j,h),leg(j+1,h+8),.148);
   t.rod(F.iron,leg(j+1,h),leg(j,h+8),.148)
  }
 }
 mesh(sphere,F.cloudSkin,0,26.257,0,14.73,8.873,14.73,at);
 t.c(F.cloudSkin,0,29.96,0,14.68,7.875);
 t.c(F.blueSkin,0,29.89,0,14.89,1.899);
 for(const h of [25.92,33.96])t.c(F.silver,0,h,0,15.28,.354);
 mesh(sphere,F.silver,0,33.913,0,14.903,4.107,14.903,at);
 t.c(0xff5222,0,36.17,0,.56,.447);
 t.c(F.zinc,0,37.89,0,.142,3.952);
 for(let i=0;i<43;i++){
  const x=609+52*R(),z=536+158*R();
  if(Math.hypot(x-630,z-556)<15||Math.abs(z-583)<8||Math.abs(z-660)<9)continue;
  yardPlant(root,x,z,6+R()*11,i%2,R)
 }
 for(let j=0;j<10;j++){
  const x=601.5+R()*3.421,z=369+j*38;
  yardPlant(root,x,z,8+R()*6,0,R)
 }
 for(const s of [609,642])b(walk,s,.008,621,2.89,.136,63.524);
 b(walk,625.5,.007,622,33,.126,2.89);
 batch(at);batch(root)
}