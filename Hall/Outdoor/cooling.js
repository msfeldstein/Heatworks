function coolingWorks(p,g){
 const {F,fine,b,c,bar,tube,spin,pipe,rail,deck,ladder,braced,face}=fabrication(p,g);
 const [w,d,h]=dims(p),hybrid=p.k==='hybrid';
 let fanIndex=0;
 function fan(x,y,z,r,n){
  const slot=fanIndex++;
  if(p.k!=='dry')c(F.joint,x,y-.39,z,2*r,.17); // recessed shadow below fan
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n+x*.14;
   const blade=b(F.ivory,x+.55*r*Math.sin(a),y,z+.55*r*Math.cos(a),.198*r,.04*r,.83*r);
   blade.rotation.set(0,a,.35,'YXZ');
   moving(blade,p,slot,2,[x,y,z]);blade.userData.fan=true
  }
  spin('machineCan',F.zinc,x,y,z,r*.43,.65);spin('dish',(p.fanOff||0)&(1<<slot)?F.safety:F.gen,x,y+.38,z,r*.29,.25);
  moving(b(F.black,x,y+.51,z+r*.068,r*.038,.043,r*.127),p,slot,2,[x,y,z]);
  if(fine)for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   c(F.iron,x+.161*r*Math.sin(a),y+.35,z+.161*r*Math.cos(a),.091,.079)
  }
 }
 if(p.k==='wet'&&!p.cells){
  for(const [m,co] of [['stackShell',F.towerCast],['stackLining',F.castDrum],['stackFoot',F.castBay],['stackLip',F.castBay]])spin(m,co,0,0,0);
  spin('towerPool',F.castBay,0,0,0,80,1.42);c(F.basinBlue,0,1.14,0,77.17,.21);
  c(F.coolingFin,0,6.57,0,67.6,4.8);
  c(F.joint,0,8.97,0,67.25,.05);
  const point=(a,y,r)=>[r*Math.sin(a),y,r*Math.cos(a)];
  for(let i=0;i<48;i++){
   const a=i*Math.PI/24;
   c(F.castBay,...point(a,1.36,38.1),2.27,1.15);
   for(const s of [-1,1])bar(F.castDrum,point(a+s*.006,1.73,38.1),point(a+s*.063,7.23,39.33),.68);
   bar(F.castBay,point(a,1,33.6),point(a,9.37,33.6),.46);
   bar(F.zinc,point(a,9.06,33.75),point(a,9.06,39),.25);
   if(i%6===2){
    b(F.iron,...point(a,115.13,28.19),.46,.67,.49);
    c(F.safety,...point(a,115.59,28.23),.35,.33)
   }
  }
  for(let j=-32;j<=32;j+=2){
   const l=2*Math.sqrt(33.4**2-j*j);
   b(F.iron,j,9.14,0,.41,.32,l);
   if(j%4===0)b(F.zinc,0,9.46,j,l,.32,.33)
  }
  for(const s of [-1,1])b(F.castBay,s*1.44,3.94,37.37,.59,7.36,3.78);
  deck(0,7.63,37.42,3.8,3.67);ladder(0,.15,39.69,7.54);
  pipe(F.zinc,2,[-38,10,-3],[-32,10,-3],[31,10,-3]);
  for(const z of [-3,3])b(F.castBay,-37.1,1.32,z,4.8,2.64,3.65)
 }else if(p.k==='river'){
  // Separated channels with coarse inclined racks, travelling screens and stoplog gantry.
  for(const z of [-7.65,0,7.65]){
   b(F.castBay,0,1.34,z,22,2.63,.64);b(F.plinth,0,2.72,z,22,.19,.7);
   rail(1,2.82,z,18)
  }
  for(const sign of [-1,1]){
   const z=sign*3.83;
   b(F.basinBlue,0,1.04,z,21.95,.26,7.01);
   b(F.castBay,-8.8,1.53,z,2.1,3.04,7.3);
   b(F.castBay,-5.1,2.89,z,7.7,.58,7.54);
   for(let i=0;i<3;i++){
    const u=z+(i-1)*2.2;
    b(F.iron,-4.8,3.18,u,3.1,.13,1.94);
    for(let j=-7;j<=7;j++)b(F.zinc,-4.8,3.26,u+j*.119,3.02,.07,.051);
    if(sign>0){
     b(F.coolingFin,-2.49,3.46,u,1.09,4,1.93);
     spin('machineCan',F.tide,-2.49,5.38,u,1.14,2,'z');
     for(const v of [-.96,.96])b(F.blue,-2.49,3.37,u+v,1.26,4.45,.142);
     b(F.gen,-1.79,5.19,u,.57,.63,.82);
     for(let j=-8;j<=8;j++)bar(F.zinc,[4,1,u+j*.12],[2.1,3.5,u+j*.12],.076)
    }else{
     b(F.castBay,3,1.26,u,4,1.38,.42);b(F.plinth,7.6,1.04,u,1.37,1.24,1.37)
    }
   }
  }
  for(const z of [.47,7.21]){
   for(const x of [.4,3.4])b(F.blue,x,5.03,z,.31,4.72,.31);
   braced(1.9,2.82,z,3,4.4,.128)
  }
  for(const x of [.4,3.4])b(F.gen,x,7.43,3.84,.43,.53,7.63);
  b(F.ocher,1.9,7.72,3.55,3.66,.46,1.41);
  for(const x of [1.69,2.11])tube(F.black,[x,7.55,3.55],[x,5.21,3.55],.041);
  b(F.safety,1.9,5.22,3.55,.63,.49,.53);
  deck(1.25,3.53,3.82,1.55,7.62,false);
  for(const z of [-5.2,-3,-.8]){
   b(F.enamel,-6.93,3.96,z,.78,1.64,1.43);
   b(F.ivory,-6.93,4.81,z,.9,.14,1.51)
  }
 }else if(p.k==='dry'){
  // Forced-draft A-frame bundles. Five bays across, three parallel steam headers.
  for(let i=0;i<=5;i++)for(let j=0;j<=3;j++){
   const x=(i-2.5)*15.3,z=(j-1.5)*14.6;
   b(F.castBay,x,6.1,z,1,12,1);
   b(F.plinth,x,.51,z,1.41,.89,1.17);
   b(F.iron,x,12,z,1.22,1.7,1.2);
   if(i<5&&j%3===0)braced(x+7.65,1,z,15.3,10.4,.3);
   if(i%5===0&&j<3)for(const s of [-1,1])bar(F.iron,[x,1,z+7.3+s*7.3],[x,11.4,z+7.3-s*7.3],.31)
  }
  for(let j=-1;j<=1;j++){
   const z=j*14.6;
   for(const s of [-1,1]){
    b(F.iron,0,12,z+s*7.11,77.5,1.75,.37);
    tube(F.zinc,[-38,14,z+s*6.63],[38,14,z+s*6.63],.55)
   }
   for(let i=-2;i<=2;i++){
    const x=i*15.3;
    for(const side of [-1,1])b(F.iron,x+side*6.96,12,z,1.32,.36,14.55);
    b(F.iron,x,12,z,.64,.57,14.28);c(F.tide,x,12.38,z,1.43,1.25);
    spin('fanCollar',F.lag,x,13,z,12.6,1.7);fan(x,13,z,6,7);
    for(const s of [-1,1]){
     const a=-s*Math.atan2(6.44,10.31);
     b(F.coolingFin,x,19.27,z+s*3.59,15.24,12.18,.49).rotation.x=a;
     for(let t=-3;t<=3;t++)b(Math.abs(t)===3?F.iron:F.lag,x+t*2.53,19.27,z+s*3.59,.145,12.28,.63).rotation.x=a;
     for(const dy of [-3,0,3])b(F.zinc,x,19.27+dy,z+s*(3.91-dy*.625),15.23,.14,.17)
    }
   }
   tube(F.lag,[-38,24.61,z],[38,24.61,z],1.82);
   for(let n=-7;n<=7;n++)spin('lockRing',F.zinc,n*5.14,24.61,z,1.93,.18,'x');
   for(const s of [-1,1])b(F.ashClad,s*38.32,17.02,z,.22,6.32,13.7)
  }
  pipe(F.zinc,1.68,[-36,14,3],[-36,10,3],[-36,10,-14.6],[-36,23.94,-14.6]);
  tube(F.zinc,[-36,10,3],[-36,10,14.6],1.68);
  for(const z of [0,14.6])c(F.zinc,-36,17.26,z,1.68,14.5)
 }else{
  const pitch=16.12,roof=h-3.16;
  b(F.castBay,0,.86,0,w-.08,1.7,16.44);b(F.basinBlue,0,1.75,0,w-.54,.12,15.95);
  for(let i=0;i<6;i++){
   const x=(i-2.5)*pitch;
   b(F.coolingFin,x,7.43,0,16,6.46,12.9);
   b(hybrid?F.darkClad:F.ashClad,x,(roof+9.2)/2,0,16.1,roof-9.2,14.45);
   b(F.roofSkin,x,roof-.14,0,pitch,.28,14.82);
   spin('fanBell',F.ivory,x,roof+1.57,0,12.1,3.14);
   for(const [y,d] of [[.23,11.94],[1.35,11.28],[3.05,12.21]])spin('fanCollar',F.zinc,x,roof+y,0,d,.19);
   fan(x,roof+1.14,0,5.46,8);
   b(F.iron,x,roof+1.91,0,12.07,.25,.51);
   b(F.enamel,x+5.97,roof+2.15,0,1,.69,1.16);
   for(const s of [-1,1]){
    const z=s*7.23;
    rail(x,roof,z,pitch, false,3.23);
    for(let j=0;j<10;j++)b(F.ashClad,x,2.37+j*.69,z,pitch-.15,.2,1.11).rotation.x=.39*s;
    if(hybrid){
     b(F.coolingFin,x,11.34,z,15.78,4.05,.5);
     for(let j=-3;j<=3;j++)b(F.zinc,x+j*2.5,11.34,z,.17,4.35,.64);
     tube(F.lag,[x-7.9,13.5,s*7.67],[x+7.9,13.5,s*7.67],.43)
    }
    for(const dx of [-7.93,-2.66,2.66,7.93]){
     b(F.castBay,x+dx,5.25,s*7.92,.32,7.86,.36);
     b(F.iron,x+dx,(roof+9.2)/2,z,.23,roof-9.2,.47)
    }
    braced(x,2,s*8.086,15.8,7.1,.122)
   }
  }
  for(const s of [-1,1]){
   b(F.ashClad,s*48.48,roof/2+.72,0,.56,roof-1.46,14.68);
   rail(s*48.54,roof,0,14.6,true);ladder(s*47.11,.14,7.8,roof-.14)
  }
  tube(F.zinc,[-48,10,-3],[47,10,-3],1.88)
 }
 for(const v of sockets(p))face(v,p.k==='dry'?1.8:2,p.k==='dry'?3.24:p.k==='river'?2:8)
}
