// Cutaway-only service steel. Working surfaces sit behind the exposed
// flows, with the closest edge left open for the camera.
function accessSteel(){
 const baseTop=.76,steelFloor=group(0,baseTop,0);
 const platform=(x,y,z,len,D,back=true)=>{
  b(iron,x,y-.164,z,len,.24,D);b(zinc,x,y-.017,z,len,.077,D-.11);
  for(const a of [-1,1]){
   b(black,x,y-.282,z+a*D*.422,len,.297,.146);
   b(iron,x,y-.061,z+a*D*.478,len,.151,.118)
  }
  for(let i=-len*.5+.44;i<len*.5;i+=1.32)b(black,x+i,y+.035,z,.035,.037,D);
  if(back)rail(x,y+.065,z+D*.5,len,0,true)
 };
 // Foundations, tie beams and a cutaway floor around the steam bridges.
 const ex=w/2-(compact?3.6:5.61),ez=oz;
 const rise=Math.min(headerY,d.port)-1.65;
 for(const z of [-3.61,ez+1.48]){
  for(const x of [ex-1.43,ex+1.42]){
   b(greyCast,x,1.16,z,1.09,1.03,1.19);b(black,x,1.69,z,1.02,.11,1.04);
   b(iron,x,rise*.5+.88,z,.25,rise-1.71,.37);
   for(const dir of [-1,1])b(zinc,x,rise*.5+.88,z+dir*.173,.38,rise-1.73,.082)
  }
  for(let u=2;u<rise-4;u+=4.76){
   b(black,ex,u,z,3.27,.128,.216);
   rod(zinc,[ex-1.36,u,z],[ex+1.36,u+4.7,z],.131,false);
   rod(zinc,[ex+1.36,u,z],[ex-1.36,u+4.7,z],.131,false)
  }
  b(black,ex,rise-.53,z,3.77,.423,.619)
 }
 platform(ex,rise,1.4,3.86,ez+6);
 rail(ex-1.92,rise+.06,1.5,ez+5.74,Math.PI/2,true);
 b(iron,ex,d.port-.62,0,2.93,.22,2.61);
 const panelH=Math.min(top*.64,rise-1.22);
 if(w>52){
  const wallX=w*.5-1.53,deep=depth*.325;
  b(F.ashClad,wallX,panelH*.5,-depth*.193,.28,panelH,deep);
  for(let i=0;i<=6;i++)b(zinc,wallX+.18,panelH*.5,-depth*.356+i*deep/6,.17,panelH,.131);
  for(let h=2.42;h<panelH;h+=3.71)b(black,wallX+.17,h,-depth*.193,.127,.139,deep)
 }
 const distance=Math.abs(ex-ox);
 if(distance>3.4){
  for(const z of [oz-1.11,oz+1.06])b(iron,(ex+ox)*.5,headerY-.811,z,distance+.4,.319,.22);
  {
   for(let x=ox+.45;x<ex;x+=3.25)b(zinc,x,headerY-.586,oz,1.01,.142,2.54)
  }
  if(distance>9){
   const mid=(ex+ox)*.5;
   for(const z of [oz-1.09,oz+1.03]){
    b(iron,mid,headerY*.5,z,.246,headerY-1.33,.271);
    rod(zinc,[mid,headerY-2.73,z],[mid+2,headerY-.84,z],.139,false);
    rod(zinc,[mid,headerY-2.73,z],[mid-2,headerY-.84,z],.139,false)
   }
  }
 }
 const reach=depth*.5-3.48;
 for(const z of [7.84,reach]){
  for(let x=inX+.9;x<.01;x+=4.9){
   b(castBay,x,1.11,z,.73,.83,1.39);b(iron,x,fy*.5+.64,z,.187,fy-1.41,.17);
   b(iron,x,fy-.46,z,.73,.191,1.12);b(black,x,fy-.324,z,.59,.168,.716)
  }
 }
 if(!compact){
  platform(4.11,deck,depth*.276,9.31,2.68);
  for(const x of [.51,7.65])for(const z of [depth*.276-1.12,depth*.276+1.12]){
   b(iron,x,deck*.5,z,.15,deck,.214);b(black,x,.853,z,.431,.16,.388)
  }
  const deckCrew=group(0,deck+.064,0);
  staff(deckCrew,6.17,depth*.28,-.83);staff(deckCrew,5.55,depth*.257,1.76);
  stairs(6.13,baseTop,depth*.351,deck-baseTop);
  staff(steelFloor,w*.267,depth*.225,-1.37);
  {
   const t=3;
   for(let i=0;i<t;i++){
    const z=-depth*.334+2.6*i;
    b(blue,w*.39,1.89,z,3.01,2.51,1.72);
    b(zinc,w*.39,3.22,z,3.47,.18,1.98)
   }
  }
 }
 for(const x of [inX+(compact?3.5:5.4),w*.241])staff(steelFloor,x,depth*.39,2.34);
 // Machined concrete opening lines and illuminated upper landings.
 for(let i=1;i<4;i++){
  const y=deck+(crane-deck)*i/4;
  for(const side of [-1,1]){
   const x=cx+side*(radius-2.41);
   b(lamp,x,y-.18,1.75,1.66,.14,.17);
   for(const x1 of [-.34,.34])c(iron,x+x1,y-1.42,-3.731,.086,2.85);
   for(let h=0;h<2.9;h+=.34)b(zinc,x,y-h,-3.68,.758,.065,.082);
   for(let a=0;a<4;a++)b(mark,x+side*1.2,y-1.11+a*.24,-.73,.085,.071,5.34)
  }
 }
}
accessSteel();
