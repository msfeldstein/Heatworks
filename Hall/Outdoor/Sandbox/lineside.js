// A branch line and a small works entrance. The access lane crosses the
// track on a flush deck between the rails and continues to the perimeter.
function lineside(owner){
 const F=finishColors,{group}=civilKit(owner),seed=parcelSeed(17284);
 const root=group(0,0,668),{b,c,rod,hall,dock,signage,ribbon,chiller}=civilKit(root,false);
 const gravel=0x747470;
 for(let j=0;j<4;j++){
  const line=group(-1686+j*540,0,0,0,root);
  siding(line,540,false,false);batch(line)
 }
 const crossing=x=>{
  const dir=x===-746?1:-1;
  b(gravel,x,.184,0,10.75,.469,7.151);
  for(const sign of [-1,1]){
   b(F.greyCast,x,.424,sign*1.881,10.576,.221,1.938);
   b(0x515961,x,.281,sign*7.324,9.527,.307,9.166).rotation.x=sign*.0517;
   const u=x+sign*5.956,z=sign*5.327;
   c(F.zinc,u,2.648,z,.155,5.552);
   for(const d of [-1,1]){
    b(F.ivory,u,4.929,z,2.329,.227,.145).rotation.z=d*.521;
    c(F.black,u+d*.394,3.021,z,.567,.271).rotation.x=Math.PI/2;
    c(0x701716,u+d*.394,3.021,z+.152*sign,.359,.071).rotation.x=Math.PI/2
   }
   for(let j=0;j<5;j++)b(j%2?F.safety:F.ivory,u,.319+j*.274,z,.205,.281,.205)
  }
  b(F.greyCast,x,.417,0,10.596,.235,1.208);
  for(const s of [-1,1])b(F.silver,x,.535,.755*s,10.82,.016,.131)
 };
 crossing(-746);crossing(-1580);
 for(const x of [-1947,195]){
  const k=x>0?1:-1;
  b(F.black,x,.981,0,.491,.653,2.816);
  for(const s of [-1,1])rod(F.iron,[x,.916,s*.765],[x+k*1.16,.154,s*1.171],.335,false);
  for(let j=0;j<7;j++)b(j%2?F.safety:F.black,x-k*.266,1.172,j*.371-1.11,.117,.396,.257).rotation.x=.542
 }
 b(0x515961,-539,.021,32,280,.134,53);
 b(0x515961,-716,.017,44,83,.143,8);
 hall(-548,.091,45,145,11,21,F.ashClad);
 for(let j=0;j<11;j++)dock(-611+j*12.6,.08,34.497,5.8,6.16,Math.PI);
 for(let j=0;j<4;j++){
  signage(-606+j*39,8.412,34.464,j+11,1,Math.PI);
  chiller(-577+21*j,11.21,45,5.5,5.7,2)
 }
 hall(-644,.1,42,28,9,24,F.claySkin,1);
 ribbon(-644,6.84,29.992,22,1.42,Math.PI);
 for(let j=0;j<12;j++)if(seed()>.23)yardCar(root,-668+j*3.364,23,0,j,false);
 for(let j=0;j<13;j++){
  const u=-662+j*18.151;
  b(F.silver,u,.122,18,.131,.029,13.56);
  if(seed()>.47){
   const trailer=group(u,.214,17,Math.PI/2,root);
   routeTruck(trailer,1,j)
  }
 }
 // Outside line lighting and a conductor yard at the far side of dispatch.
 for(const x of [-673,-584,-519,-462,-413]){
  c(F.greyCast,x,.861,7,1.273,1.722);
  c(F.zinc,x,8.793,7,.273,14.722);
  b(F.iron,x,16.247,7,4.345,.249,.306);
  for(const side of [-1,1]){
   const y=x+1.421*side;
   b(F.iron,y,16.423,7.168,1.22,1.097,.38).rotation.x=.689;
   b(0xffefc4,y,16.351,7.391,.972,.846,.12).rotation.x=.689
  }
 }
 batch(root);
 const hut=group(-746,0,633),kit=civilKit(hut);
 kit.b(0x515961,0,.014,0,31,.154,42);
 kit.hall(-9.791,.087,0,9.75,4.725,12,F.darkClad,1);
 kit.ribbon(-9.791,2.84,6,7.402,1.574);
 kit.ribbon(-4.911,2.84,0,10.257,1.574,Math.PI/2);
 kit.chiller(-10,4.88,-1,4,4,2);
 kit.b(F.ivory,.251,5.884,0,31.5,.563,14.87);
 kit.b(F.tide,.251,5.723,0,31.523,.271,14.896);
 for(const x of [-4.711,4.1,12.35]){
  kit.b(F.greyCast,x,.194,0,1.5,.327,18.153);
  for(const s of [-1,1]){
   kit.b(F.iron,x,3.079,s*4.263,.516,5.877,.52);
   kit.c(F.safety,x,.968,s*8.123,.248,1.846);
   kit.c(F.joint,x,1.526,s*8.123,.261,.202)
  }
 }
 for(const x of [-.38,8.09]){
  kit.b(0xffefc4,x,5.561,0,2,.097,8.1);
  kit.b(0x3d8773,x,4.94,7.344,5.93,1.035,.219);
  for(let j=0;j<2;j++)kit.b(F.ivory,x-1.39,4.943+(j-.5)*.139,7.468,1,.109,.064).rotation.z=(j-.5)*.654;
  kit.b(F.ivory,x+.85,4.948,7.467,2.252,.175,.067)
 }
 for(let j=0;j<8;j++)yardCar(hut,17+j*3.01,5,0,j,false);
 kit.b(0x515961,27,.012,0,24,.147,19);
 batch(hut)
}
