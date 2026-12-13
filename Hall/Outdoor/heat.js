function thermalWorks(p,g){
 const {F,fine,b,c,bar,tube,spin,pipe,rail,deck,ladder,braced,face}=fabrication(p,g);
 const [w,d,h]=dims(p),[X,Z]=[w/2,d/2];
 function stack(x,z,r){
  spin('chimney',F.ashClad,x,0,z,r,h);
  for(const j of [.82,.89,.96])spin('fanCollar',F.safety,x,h*j,z,r*(.686-(j-.82)*.105),h*.033);
  spin('fanCollar',F.iron,x,h-.21,z,r*.678,.38);
  c(F.joint,x,h-.42,z,.62*r,.05);
  for(const v of [.46,.76]){
   const y=h*v,R=r*(v>.5?.51:.55);
   spin('lockRing',F.iron,x,y,z,R*2,.34);
   for(const m of [.53,1.06])spin('fanCollar',F.gen,x,y+m,z,2*R,.065);
   for(let i=0;i<12;i++)c(F.gen,x+R*Math.sin(i*Math.PI/6),y+.56,z+R*Math.cos(i*Math.PI/6),.064,1.14)
  }
 }
 function drum(x,y,z,r,l,axis){
  spin('separator',F.lag,x,y,z,r,l,axis);
  for(let j=-3;j<=3;j++){
   const dx=j*l*.11;
   spin('lockRing',j%2===0?F.zinc:F.iron,x+(axis==='x'?dx:0),y,z+(axis==='z'?dx:0),r*1.047,.11,axis)
  }
 }
 function header(v,at,depth){
  face(v,v.service==='steam'?.97:.73,depth+.07);
  const steam=v.service==='steam',x=steam?X-depth:v.x,z=steam?v.z:Z-depth;
  pipe(F.lag,steam?.91:.68,[x,v.y,z],[x,at[1],z],at);
  for(let y=Math.min(v.y,at[1])+1;y<Math.max(v.y,at[1]);y+=3.5)spin('lockRing',F.iron,x,y,z,steam?1:.77,.13)
 }
 if(p.k==='fire'){
  // Top-supported boiler, suspended furnace hopper, mill row and back pass.
  b(F.ashClad,-3.6,37,0,15.8,36,16.1);
  b(F.paleClad,-3.6,56,0,15.85,9.8,16.2);
  b(F.darkClad,8.44,37.3,-.3,7.8,38.7,15);
  b(F.iron,4.6,51.7,0,9.33,7.61,14.2);
  for(const s of [-1,1]){
   b(F.coolingFin,-3.6+s*4.19,15.08,0,.58,11.17,15.69).rotation.z=-s*.69;
   b(F.iron,-3.6,10.82,s*3.84,2.31,1.64,7.59)
  }
  for(const x of [-12.4,-4.1,4.2,12.5]){
   for(const z of [-8.6,8.6]){
    b(F.iron,x,31.2,z,.62,62.4,.69);b(F.castBay,x,2.21,z,1.43,4.4,1.43);
    for(const y of [14,23,32,41,50,59])b(F.zinc,x,y,z,.96,.3,.99)
   }
   b(F.iron,x,62.41,0,.81,1.98,19.31)
  }
  for(const y of [5,14,23,32,41,50,59]){
   for(const z of [-8.62,8.62]){
    b(F.iron,0,y,z,25.64,.83,.72);
    if(y<59)for(const x of [-8.25,8.35])braced(x,y,z,8.3,9,.27)
   }
   for(const x of [-12.45,12.45]){
    b(F.iron,x,y,0,.7,.74,17.46);
    if(y<59)for(const z of [-4.3,4.3])bar(F.iron,[x,y,z-4.3],[x,y+9,z+4.3],.32)
   }
   if(y!==5)deck(0,y+.33,0,27.88,20.83)
  }
  for(const x of [-11.2,10.93])ladder(x,5.32,10.8,54);
  for(let j=0;j<4;j++){
   const x=-9.3+j*5.92;
   spin('machineCan',F.blue,x,3.54,10.5,4.32,5.83);
   spin('reducer',F.tide,x,7.14,10.5,4.43,2.06);
   for(const y of [1.09,4.66,6.41])spin('lockRing',F.iron,x,y,10.5,4.53,.29);
   for(const dx of [-.89,.89])pipe(F.zinc,.62,[x+dx,7.35,10.53],[x+dx,12.88,10.53],[x+dx,12.88,7],[x+dx,20,7]);
   for(const y of [26,29,36,45,48])b(F.iron,x,y,8.21,5.7,.36,.44)
  }
  for(const z of [-8.54,8.54])b(F.iron,0,63.44,z,26.1,.64,1.25);
  drum(-4,64.77,0,3.06,16.2,'z');
  for(let i=-3;i<=3;i++){
   const z=i*2.1;
   pipe(F.lag,.56,[-4,65,z],[-7.3,65,z],[-7.3,60,z]);
   pipe(F.zinc,.62,[6,56,z],[6,61,z],[1.5,61,z],[1.5,58,z])
  }
  for(const y of [5,16,28,39,51])b(F.iron,0,y,-10.95,24,.59,2.71);
  for(const x of [-10,-5,0,5])c(F.lag,x,30,-10.96,1.44,57);
  stack(12,-10.95,5.33);
  for(const v of sockets(p))header(v,v.service==='steam'?[9,53,v.z]:[v.x,21,6],v.service==='steam'?1.41:2.27)
 }else if(p.k==='gas'){
  // Filter house, acoustic enclosure, exhaust transition and horizontal HRSG.
  b(F.castBay,-9,1.31,-.68,24.73,2.32,13.21);
  b(F.darkClad,-17.5,10.14,-.7,7.67,11.19,15.43);
  for(const z of [-8.1,6.7])for(const x of [-20.75,-14.29])b(F.iron,x,3,z,.64,5.83,.64);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   b(F.coolingFin,-21.4,7.17+i*2.21,-5.71+j*5,.2,2.01,4.65);
   b(F.zinc,-21.58,8.15+i*2.21,-5.71+j*5,.65,.14,4.88)
  }
  b(F.ashClad,-6.46,6,-.61,14.73,8,10.82);
  b(F.roofSkin,-6.49,10.12,-.61,15.18,.37,11.29);
  for(let j=0;j<7;j++){
   const x=-12.91+j*2.16;
   b(F.blue,x,5.41,4.91,1.96,5.14,.26);
   b(F.zinc,x+.56,5.12,5.08,.11,.73,.12);
   b(F.coolingFin,x,8.84,4.94,1.82,1.13,.17);
   b(F.iron,x,10.57,-.48,1.75,.74,2.98)
  }
  deck(-6.55,2.57,5.92,14.36,1.68,false);
  for(const x of [-11.8,-7.8,-3.8])spin('machineCan',F.zinc,x,11.4,-.49,1.45,1.82);
  for(const s of [-1,1])b(F.ashClad,2.21,9.97,s*4.93-.6,6.2,15.42,1.31).rotation.z=.41;
  for(let j=0;j<3;j++){
   const x=6.02+j*4.08,y=24.75-j*1.56;
   b(j===0?F.paleClad:F.ashClad,x,y/2,-.33,4,y,13.83);
   for(const s of [-1,1]){
    const z=s*7.04-.33;
    for(const dx of [-1.95,0,1.95])b(F.iron,x+dx,y/2,z,.21,y,.39);
    for(let a=1;a<y;a+=2.49)b(F.zinc,x,a,z,4,.29,.47);
    for(const dx of [-1.25,1.25])pipe(F.lag,.44,[x+dx,5,z],[x+dx,5,z+s*.71],[x+dx,y+1.42,z+s*.71],[x+dx,y+1.42,s*4.4])
   }
   drum(x,y+1.56,0,2.64,11.8,'z');
   for(let n=-3;n<=3;n++)pipe(F.iron,.26,[x,y+1.38,n*1.28],[x+1.61,y+1.38,n*1.28],[x+1.61,y-.25,n*1.28]);
   for(const z of [0,2.1]){c(F.zinc,x,y+3.12,z,.46,1.06);c(F.safety,x,y+3.62,z,.74,.18)}
  }
  for(const y of [4,11,18,23.62])deck(9.89,y,0,14.32,18.12);
  for(const x of [3.05,16.74])for(const z of [-8.86,8.86])b(F.iron,x,11.96,z,.45,23.9,.48);
  ladder(5.34,0,9.4,23.62);
  b(F.darkClad,17.62,7.4,-4.89,7.31,13.7,7.7);
  stack(17.89,-5.11,7.24);
  for(const v of sockets(p))header(v,v.service==='steam'?[6,25.65,v.z]:[14,6.33,6],2.1)
 }else if(p.k==='geo'){
  tube(F.zinc,[-12,4.2,7.6],[12,4.2,7.6],.94);
  tube(F.lag,[-11,8,.34],[13,8,.34],1.35);
  for(const x of [-10,-3.34,3.34,10]){
   c(F.castBay,x,.48,0,5.4,.86);c(F.tide,x,1.91,0,3.26,2.72);
   spin('separator',F.lag,x,6.27,0,4.26,8.48);
   for(const y of [3.37,4.46,6.14,7.82,9.24])spin('lockRing',F.zinc,x,y,0,4.36,.143);
   for(const dx of [-.96,.96]){
    b(F.iron,x+dx,5.29,2.26,.16,4.11,.23);
    c(F.bronze,x+dx,5.31,2.47,.089,3.92)
   }
   spin('machineCan',F.blue,x,6.45,2.24,1,.77,'z');
   pipe(F.lag,.89,[x,10,0],[x,11.71,0],[x+2.8,11.71,0],[x+2.8,8,0]);
   pipe(F.zinc,.63,[x,1.71,0],[x,1.71,5.7],[x,4.2,5.7],[x,4.2,7.6]);
   b(F.castBay,x,.41,7.6,1.66,.79,1.61);
   c(F.blue,x,3.4,7.6,.82,5.82);
   for(const y of [1.55,2.61,3.42,5.2,6.19])spin('lockRing',F.iron,x,y,7.6,1.07,.17);
   for(const s of [-1,1]){
    const z=7.6+s*1.39;
    tube(F.zinc,[x,3.12,7.6],[x,3.12,z],.34);
    spin('wheel',F.safety,x,3.12,z,.94,.94,'z');
    for(let j=0;j<3;j++)bar(F.safety,[x,3.12,z],[x+.41*Math.cos(j*2.094),3.12+.41*Math.sin(j*2.094),z],.068)
   }
   for(const z of [-3.11,3.11])b(F.iron,x,4.25,z,.24,8.5,.24);
   pipe(F.lag,.69,[x,5,-1.4],[x,5,-6.81],[x,1,-6.81]);
   c(F.enamel,x,1.63,-6.81,1.64,2.79)
  }
  for(const z of [-3.12,3.12])deck(0,8.54,z,25.37,1.52);
  ladder(-11.91,.13,4.16,8.41);
  for(const v of sockets(p)){
   face(v,v.service==='steam'?.94:.7,v.service==='steam'?1.91:3.4);
   if(v.service==='steam'&&v.z!==0)tube(F.lag,[12.25,8,v.z],[12.25,8,.34],.87)
  }
 }else{
  const cut=inspection?.id===p.id&&inspection.section;
  for(const x of [-2.77,2.77])for(const z of [-2.58,2.58]){
   b(F.castBay,x,.44,z,.73,.86,.73);b(F.iron,x,5.11,z,.26,9.36,.26)
  }
  for(const z of [-2.38,2.38])if(z<0||!cut){
   b(F.ashClad,0,5.58,z,5.26,7.93,.21);
   for(const y of [2,4.45,6.9,9.36]){
    b(F.zinc,0,y,z*1.065,5.61,.21,.22);
    if(y<9)braced(0,y,z*1.12,5.32,2.45,.118)
   }
  }
  for(const s of [-1,1]){
   b(F.darkClad,s*2.59,5.62,0,.23,7.98,4.92);
   drum(s*1.98,4,0,.77,4.64,'z');
   tube(F.lag,[s*1.98,4,0],[s*3,4,0],.66)
  }
  if(cut)for(let j=-4;j<=4;j++){
   const z=j*.419;
   for(let i=0;i<11;i++){
    const y=4+i*.421,s=i%2===0?1:-1;
    tube(i%2?F.zinc:F.tube,[-1.39,y,z],[1.39,y,z],.18);
    if(i<10)c(F.tube,s*1.39,y+.21,z,.195,.58)
   }
   tube(F.lag,[-2,4,z],[-1.39,4,z],.195);
   pipe(F.lag,.19,[1.39,8.21,z],[1.98,8.21,z],[1.98,4,z])
  }
  b(F.iron,0,1.49,0,5.84,.41,5.34);
  b(F.roofSkin,0,9.81,0,5.93,.56,5.57);
  if(!cut){deck(0,4.5,2.92,6.51,.86);ladder(-2.41,0,3.35,4.5)}
  for(const v of sockets(p))face(v,.71,1.28)
 }
}
