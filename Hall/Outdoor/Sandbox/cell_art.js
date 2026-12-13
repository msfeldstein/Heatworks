function fieldBank(p,g,fan){
 const {wide,deep}=cellSpec(p),[w,d]=cellSize(p),F=finishColors;
 const {b,c,spin,rod,pipe,rail,louvre,signage}=civilKit(g);
 const {greyCast,castBay,coolingFin,black,zinc,iron,ashClad,plinth,tide,blue,ivory,lag,roofSkin,basinBlue}=F;
 const pitch=16.12,W=wide*pitch,half=(wide-1)*.5,x0=3.5-W*.5;
 const fine=wide*deep<=24||!!inspection;
 const cell=(j,i)=>[3.5+(i-half)*pitch,(j-(deep-1)/2)*24.5];
 const stripHeight=7.94;
 for(let j=0;j<deep;j++){
  const z=cell(j,0)[1];
  b(greyCast,3.5,.86,z,W+.72,1.64,16.53);
  b(basinBlue,3.5,1.717,z,W-.47,.119,15.94);
  b(black,3.5,stripHeight-.51,z,W,.83,14.02);
  for(const s of [-1,1]){
   b(iron,3.5,1.706,z+s*8.12,W+.72,.18,.32);
   b(zinc,3.5,7.81,z+s*7.62,W+.42,.344,.53);
   if(fine)rail(3.5,stripHeight,z+s*7.68,W-.1,0,true);
   else b(F.gen,3.5,stripHeight+1,z+s*7.56,W,.065,.074);
   for(let k=0;k<wide*3+1;k++){
    const x=x0+k*pitch/3;
    b(castBay,x,4.732,z+s*7.45,.284,6.07,.32);
    if(k===wide*3)continue;
    rod(zinc,[x,1.85,z+s*7.33],[x+pitch/3,7.651,z+s*7.33],.17,false);
    if(fine)rod(zinc,[x+pitch/3,1.85,z+s*7.33],[x,7.65,z+s*7.33],.119,false)
   }
   const xx=3.5+s*(W*.5+.111);
   b(ashClad,xx,5.76,z,.226,3.94,15.32);
   rail(xx,stripHeight,z,15.42,Math.PI/2,true)
  }
  for(let i=0;i<wide;i++){
   const x=cell(j,i)[0];
   b(coolingFin,x,5.68,z,16.08,3.97,12.64);
   b(roofSkin,x,7.837,z,16.09,.232,15.34);
   for(const s of [-1,1]){
    b(ashClad,x,6.845,z+s*6.687,15.928,1.654,.314);
    b(iron,x,6.115,z+s*6.86,16.013,.09,.32);
    if(fine)for(let k=0;k<5;k++)b(ashClad,x,3.98+.41*k,z+s*6.883,16,.182,.775).rotation.x=.36*s;
    for(const y of [2.34,3.464,4.317,7.448])b(zinc,x,y,z+s*7.54,16.123,.141,.179)
   }
   spin('fanBell',ivory,x,9.914,z,10.316,3.916);
   for(const t of [8.08,9.95,11.81])spin('fanCollar',zinc,x,t,z,t===9.95?9.645:10.384,.18);
   fan(x,9.23,z,4.57,8);
   b(iron,x,10.087,z,10.82,.264,.42);
   b(tide,x+5.863,10.122,z,1.26,.91,1.07);
   for(const dz of [-.469,.469])b(iron,x+5.863,9.028,z+dz,1.19,2.209,.105);
   if(fine){
    for(const s of [-1,1]){
     rod(iron,[x+3.797*s,10.191,z],[x+5.79*s,8,z],.227,false);
     b(black,x+6.82*s,8,z,1.15,.123,1.66);
     for(const dz of [-.545,.545])b(zinc,x+6.82*s,8.09,z+dz,1.21,.072,.075)
    }
    signage(x-4.196,6.89,z+7.03,i+1,.35)
   }
  }
  for(const x of [x0+1.01,x0+W-1.01]){
   for(const sign of [-1,1])c(iron,x+sign*.34,5.217,z+7.893,.087,8.204);
   for(let a=0;a<24;a++)b(zinc,x,1.91+a*.299,z+7.903,.701,.07,.084)
  }
  const from=-w/2;
  pipe(lag,[[from+2.124,8.64,z],[x0+.09,8.64,z],[x0+.09,6.62,z],[x0+W-.51,6.62,z]],1.157);
  pipe(blue,[[from+4.99,1.201,z],[x0+.1,1.201,z]],1.53);
  for(const sign of [-1,1])b(iron,from+2.124,4,z+sign*.847,.19,8.038,.195);
  b(zinc,from+2.124,8.006,z,.66,.28,1.99)
 }
 const last=(deep-1)*12.25+3.73;
 for(const [delta,level,co,diam] of [[2.124,8.64,lag,1.916],[4.99,1.201,blue,1.81]]){
  const x=-w/2+delta;
  rod(co,[x,level,-last],[x,level,last],diam);
  for(const sign of [-1,1])c(iron,x,level,last*sign,diam*1.116,.159).rotation.x=Math.PI/2
 }
 for(const v of sockets(p)){
  const hot=v.key==='hot',dx=hot?2.124:4.99;
  pipe(hot?lag:blue,[[v.x,v.y,v.z],[v.x+dx,v.y,v.z],[v.x+dx,hot?8.64:1.201,v.z]],1.731);
  c(hot?F.safety:blue,v.x+.11,v.y,v.z,2.07,.159).rotation.z=Math.PI/2
 }
}
