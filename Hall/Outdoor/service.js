// Exhibition sections use the configured number of blade pairs. The LP
// section mirrors one steam path across the central admission ring.
function rotorDisplay(p,g){
 const {F,b,spin,bar}=fabrication(p,g);
 const shaft=o=>moving(o,p,0,1,[0,4,0]);
 const gen=p.k==='gen',lp=p.k==='lp',ip=p.k==='ip';
 const len=gen?7.17:lp?8.02:5.79,r=gen?2.44:lp?3.31:ip?2.44:1.96;
 // Lower casing as open longitudinal staves with a machined split joint.
 for(let i=0;i<26;i++){
  const a=Math.PI*(i+.5)/26;
  b(gen?F.ocher:F.deep,0,4-r*Math.sin(a),r*Math.cos(a),len,.127*r,.17).rotation.x=a
 }
 for(const s of [-1,1]){
  b(gen?F.gen:F.lip,0,4,s*r,len,.21,.52);
  for(let j=0;j<18;j++)spin('nut',F.silver,len*((j+.5)/18-.5),4.17,s*r,.147,.14);
  for(const x of [-.38,.38])b(F.iron,len*x,2.04,s*(r-.21),.54,3.66,.46)
 }
 if(gen){
  shaft(spin('machineCan',F.iron,0,4,0,2.36,7.9,'x'));
  for(let j=0;j<32;j++){
   const a=j*Math.PI/16;
   shaft(b(j===0?F.ivory:j%8<2?F.zinc:F.bronze,0,4+1.151*Math.cos(a),1.151*Math.sin(a),6.1,.13,.17)).rotation.x=a;
   const v=(j+.5)*Math.PI/32;
   b(F.black,0,4-1.89*Math.sin(v),1.89*Math.cos(v),6.43,.177,.91).rotation.x=v;
   b(F.bronze,0,4-1.51*Math.sin(v),1.51*Math.cos(v),6.88,.089,.31).rotation.x=v;
   for(const s of [-1,1])bar(F.bronze,[3.29*s,4-1.52*Math.sin(v),1.52*Math.cos(v)],[3.79*s,4-1.96*Math.sin(v+.21),1.96*Math.cos(v+.21)],.099)
  }
  for(const s of [-1,1]){
   shaft(spin('machineCan',F.silver,3.27*s,4,0,2.56,.66,'x'));
   shaft(b(F.safety,3.27*s,5.274,0,.54,.047,.153));
   for(let j=0;j<5;j++)shaft(spin('band',F.bronze,(3.61+j*.068)*s,4,0,2.27-j*.11,.056,'x'))
  }
  return
 }
 const n=p.rows.length||sampleRows(p.k),pitch=(len/(lp?2:1)-.27)/n;
 shaft(spin('machineCan',F.iron,0,4,0,1.54,len+.17,'x'));
 for(const s of lp?[-1,1]:[1])for(let j=0;j<n;j++){
  const t=(j+1)/n,tip=.97+(r-1.14)*Math.pow(t,lp?1.6:1.05);
  const x=s*((lp?.13:-len/2+.13)+pitch*(j+.57)),th=Math.min(.29,pitch*.45);
  const hub=.83+(lp?.22:.09)*t;
  const disk=spin('machineCan',F.zinc,x,4,0,hub*2,th,'x');
  shaft(disk).userData.rotorRow=j+1;
  shaft(spin('lockRing',F.silver,x,4,0,hub*2.04,th*.57,'x'));
  const blades=lp?26:32;
  for(let i=0;i<blades;i++){
   const a=2*Math.PI*(i+j*.37)/blades,mid=(tip+hub)/2;
   const foil=b(i%3===0?F.tube:F.silver,x,4+mid*Math.cos(a),mid*Math.sin(a),th*.81,tip-hub+.02,.079);
   shaft(foil).rotation.set(a,.45*s,0,'XYZ');
   if(i<blades/2){
    const v=(i+.5)*2*Math.PI/blades+Math.PI/2;
    b(F.bronze,x-s*th*1.12,4+mid*Math.cos(v),mid*Math.sin(v),th*.62,tip-hub,.069).rotation.set(v,-s*.38,0,'XYZ')
   }
  }
  if(!lp||j<n-1)shaft(spin('fanCollar',F.zinc,x,4,0,tip*2,th*.79,'x'));
  shaft(b(F.safety,x,4+tip,0,th*.84,.044,.13))
 }
}
function serviceWork(p,g){
 const {F,b,c,spin,pipe,bar,fine}=fabrication(p,g),k=p.k;
 if(!fine||p.bank?.units.length>1)return;
 // Local instrument panels, analog dials, gland flush and oil supply skids.
 function controls(x,y,z,r){
  b(F.iron,x,y,z,1.13*r,1.35*r,.39*r);
  b(F.ivory,x,y,z+.207*r,1.07*r,1.29*r,.063*r);
  for(const s of [-1,1]){
   const u=x+s*.256*r;
   spin('machineCan',F.black,u,y+.27*r,z+.27*r,.428*r,.113*r,'z');
   spin('machineCan',F.ivory,u,y+.27*r,z+.331*r,.348*r,.024*r,'z');
   b(F.safety,u+.031*r*s,y+.332*r,z+.347*r,.022*r,.171*r,.019*r).rotation.z=-s*.46;
   bar(F.iron,[u,.14,z],[u,y-.44*r,z],.066*r);
   for(const dx of [-.086,.086])spin('machineCan',dx<0?F.enamel:F.safety,u+dx*r,y-.33*r,z+.28*r,.122*r,.13*r,'z')
  }
  b(F.black,x,y-.107*r,z+.24*r,.88*r,.094*r,.021*r)
 }
 function duplex(x,y,z,r){
  b(F.iron,x,y+.13*r,z,1.48*r,.26*r,.91*r);
  for(const s of [-1,1]){
   const u=x+s*.33*r;
   spin('machineCan',F.enamel,u,y+.97*r,z,.53*r,1.45*r);
   for(const h of [.47,1.46,1.64])spin('lockRing',F.zinc,u,y+h*r,z,.593*r,.072*r);
   spin('nut',F.silver,u,y+1.74*r,z,.191*r,.12*r)
  }
  pipe(F.bronze,.113*r,[x-.33*r,y+1.28*r,z],[x-.33*r,y+1.28*r,z+.4*r],[x+.33*r,y+1.28*r,z+.4*r],[x+.33*r,y+1.28*r,z])
 }
 if(k==='pump'||k==='cw'){
  const feed=k==='pump',x=feed?.91:2.87,y=feed?.478:.534,z=feed?1.167:-1.41,s=feed?.47:1.05;
  duplex(x,y,z,s);controls(feed?1.57:3.08,feed?1.51:2.43,feed?1.2:-1.38,s*.89);
  for(let i=0;i<2;i++){
   const a=x+(.33-i*.66)*s,u=feed?-.21-i*1.65:.44-i*.88,h=y+s*(.62+i*.26);
   pipe(F.bronze,.076*s,[a,h,z],[a,h,z-.37*s],[u,h,z-.37*s],[u,feed?1.53:3.08,z-.37*s],[u,feed?1.53:3.08,feed?.19:-.96])
  }
 }else if(k==='cond'){
  for(const s of [-1,1]){
   const x=s*3.86;
   pipe(F.zinc,.19,[x,5.85,4],[x,5.85,4.31],[x,7.61,4.31],[x,7.61,3.55]);
   for(const y of [6.28,6.55,7.28])spin('lockRing',F.iron,x,y,4.31,.324,.113);
   b(F.blue,x,6.86,4.31,.49,.42,.34);
   for(const z of [-2.5,2.5])for(let j=0;j<8;j++){
    const u=s*(4.69-.11*j),y=7.31+j*.309;
    b(F.zinc,u,y,z,.16,.063,1.05)
   }
   for(const j of [-2,0,2])spin('wheel',F.iron,s*4.68,7.14,j,.41,.74,'z')
  }
  controls(-2.33,1.31,3.41,.83)
 }else if(k==='closed'||k==='open'){
  const open=k==='open',x=open?-2.32:-2.56,y=open?2.8:3.54,z=open?2.33:2.18;
  controls(x,1.43,z,.69);
  for(const s of [-1,1]){
   const u=x+s*.23;
   pipe(F.bronze,.063,[u,1.48,z],[u,1.48,z-.41],[u,y+s*.49,z-.41],[u,y+s*.49,.96]);
   spin('lockRing',F.iron,u,1.93,z-.41,.127,.064)
  }
  // Twin relief assemblies on the upper shell.
  for(const s of [-1,1]){
   const a=open?-1.72+s*.29:-1.14+s*.29,h=open?4.27:4.85;
   c(F.tide,a,h+.33,0,.218,.95);
   for(const v of [.15,.28,.67])spin('lockRing',F.zinc,a,h+v,0,.339,.083);
   spin('machineCan',F.blue,a,h+.88,0,.316,.48);
   spin('nut',F.iron,a,h+1.17,0,.18,.136);
   pipe(F.lag,.179,[a,h+.53,0],[a,h+.53,-.72],[a,h+1.53,-.72])
  }
 }else{
  const gen=k==='gen',lp=k==='lp',x=gen?3.57:lp?3.16:2.36,z=dims(p)[1]/2-.62;
  duplex(x,.61,z,.86);controls(-x,1.77,z+.11,.79);
  for(const s of [-1,1]){
   const y=1.34+s*.163,u=x+s*.28,ax=s*(dims(p)[0]/2-.88);
   pipe(F.bronze,.089,[u,y,z],[u,y,z-.39],[ax,y,z-.39],[ax,y,.87],[ax,3.88,.87],[ax,3.88,.46]);
   for(const h of [1.81,2.38,2.92])b(F.zinc,ax,h,.79,.188,.053,.31)
  }
  if(gen)for(const s of [-1,1]){
   b(F.ocher,s*1.73,2.04,2.49,1.67,1.26,.88);
   b(F.coolingFin,s*1.73,2.04,2.94,1.43,.96,.059);
   for(let j=0;j<6;j++)b(F.gen,s*1.73,1.66+j*.15,2.99,1.43,.059,.12)
  }
 }
}
