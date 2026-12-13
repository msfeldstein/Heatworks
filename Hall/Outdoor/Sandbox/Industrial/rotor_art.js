// The proxy only participates in picking. The native renderer instances a
// tapered, cambered airfoil at this transform in place of the bounding box.
const rtFoils=new Map();
function rtFoil(angle){
 const shape=69+Math.round(clamp(angle,-50,50)/10);
 if(!rtFoils.has(shape)){
  const geom=new T.BoxGeometry(1,1,.22);
  geom.userData.turned=shape;rtFoils.set(shape,geom)
 }
 return rtFoils.get(shape)
}
function rtBuild(p,g,opened,internals=false){
 const {F,b,c,spin,bar,pipe,fine}=fabrication(p,g);
 const q=rtShape(p),t=p.rotor,H=q.shaft,R=q.outer,X=q.width/2;
 const m=q.scale*.001,shaft=o=>moving(o,p,0,1,[0,H,0]);
 const tag=(x,y,z,a,r)=>spin('nut',F.silver,x,y,z,r,r*.78,a);
 const ring=(x,diam,width,tone=F.zinc)=>spin('band',tone,x,H,0,diam,width,'x');
 const disk=(x,diam,width,tone=F.zinc)=>spin('machineCan',tone,x,H,0,diam,width,'x');
 const faces=t.flows===2?[-1,1]:[1];
 const wheel=(co,x,y,z,rad,thick)=>spin('wheel',co,x,y,z,rad,thick,'z');
 const shell=t.shell?F.zinc:q.lp?F.lag:F.enamel;
 const length=q.length+(t.flows===2?.44:0)+.48;
 if(!opened){
  // Ribbed roll-formed shell. Multiple annular stations follow the last
  // stage instead of stretching the generator bearing and the whole skid.
  disk(0,2*q.radius,length,F.enamel);
  for(const s of faces){
   for(let i=0;i<q.pairs;i++){
    const x=s*(q.left+q.space*(i+.5)),a=i/q.pairs;
    const r=q.radius+(R-q.radius)*a;
    disk(x,r*2+.1,q.space*1.015,shell);
    ring(x+s*q.space*.42,r*2+.21,.087,t.shell?F.iron:F.lip)
   }
   const end=s*(q.left+q.arc);
   disk(end,2*R,.52,shell);ring(end+s*.23,2*R+.075,.103,F.iron);
   ring(end+s*.301,1.62*R,.11,F.zinc);disk(end+s*.324,1.53*R,.11,F.deep);
   if(fine)for(let j=0;j<28;j++){
    const a=j*Math.PI/14;tag(end+s*.39,H+.773*R*Math.cos(a),.773*R*Math.sin(a),'x',.088)
   }
  }
  for(const s of [-1,1]){
   b(F.deep,0,H,R*s,length,.275,.54);b(F.joint,0,H+.011,R*s,length,.031,.56);
   const N=Math.max(9,Math.ceil(length/.315));
   for(let i=0;i<N;i++)tag(length*((i+.5)/N-.5),H+.197,s*(R+.116),'y',.135);
   for(const sign of [-1,1]){
    const x=sign*length*.364;
    b(F.iron,x,H*.535,s*(R-.22),.48,H*.88,.52);
    b(F.zinc,x,H*.33,s*(R-.22),.6,.14,.61);
    b(F.lip,x,H*.83,s*(R-.22),.51,H*.26,.6)
   }
   pipe(F.silver,.085,[-length*.46,1.34,s*(R-.17)],[-length*.46,1.34,s*(R+.38)],[length*.44,1.34,s*(R+.38)],[length*.44,H-1,s*(R+.38)],[length*.44,H-1,s*(R-.27)]);
   if(q.lp)for(const sign of [-1,1]){
    const x=length*.295*sign;
    spin('machineCan',F.tide,x,H-1.08,s*(R-.14),.96,.32,'z');
    spin('machineCan',F.zinc,x,H-1.08,s*(R+.042),.82,.092,'z');
    for(let i=0;i<12;i++)tag(x+.34*Math.sin(i*Math.PI/6),H-1.08+.34*Math.cos(i*Math.PI/6),s*(R+.113),'z',.069)
   }
  }
  for(const v of sockets(p)){
   if(v.service==='shaft')continue;
   const [ax,ay,az]=v.axis,axis=ay?'y':'z';
   const top=v.key==='i',tap=v.key==='b',dia=tap?.46:q.lp?(top?1.58:2.27):1.09;
   if(ay<0){
    const width=Math.min(length*.88,t.flows===2?length:Math.max(1,q.arc*.48));
    b(F.deep,v.x,H*.42,0,width,H*.84,1.66*R);
    for(const s of [-1,1])for(let i=0;i<6;i++)b(F.lip,v.x+width*(i/5-.5),H*.41,s*R*.83,.102,H*.79,.13);
    b(F.iron,v.x,.18,0,width+.18,.23,1.69*R);
    b(F.zinc,v.x,.05,0,width+.25,.1,1.71*R)
   }
   const at=(name,col,back,diam,len)=>spin(name,col,v.x-ax*back,v.y-ay*back,v.z-az*back,diam,len,axis);
   at('machineCan',F.deep,1.14,dia,2.26);
   at('band',F.zinc,.196,dia*1.26,.195);at('lockRing',F.silver,.045,dia*1.18,.09);
   for(let j=0;j<16;j++){
    const a=j*Math.PI/8;
    tag(v.x+dia*.554*Math.cos(a),v.y+(az?dia*.554*Math.sin(a):-.095*ay),v.z+(ay?dia*.554*Math.sin(a):-.095*az),axis,.078)
   }
   if(top)for(const s of [-1,1]){
    const z=s*(dia*.5+.32);
    spin('machineCan',F.deep,v.x,v.y-.91,z*.57,.49,Math.abs(z),'z');
    c(F.enamel,v.x,v.y-.79,z,.58,.72);c(F.zinc,v.x,v.y-.45,z,.7,.099);
    c(F.iron,v.x,v.y-.23,z,.31,.35);c(F.ocher,v.x,v.y-.064,z,.385,.115)
   }
  }
 }
 if(opened||internals){
  if(opened){
   for(let j=0;j<36;j++){
    const a=(j+.5)*Math.PI/36;
    b(F.deep,0,H-R*Math.sin(a),R*Math.cos(a),length,.092*R,.147).rotation.x=a
   }
   for(const side of [-1,1]){
    b(F.lip,0,H,R*side,length,.24,.45);b(F.silver,0,H+.132,R*side,length,.035,.39);
    for(let i=0;i<18;i++)tag(length*((i+.5)/18-.5),H+.19,side*R,'y',.12);
    for(const x of [-length*.39,length*.39])b(F.iron,x,H*.52,side*(R-.25),.4,H*.84,.43)
   }
  }
  for(const s of faces)for(let i=0;i<q.pairs;i++){
   const z=rtBlade(p,i),len=z.span*m,tip=q.hub+len,rx=s*(q.left+q.space*(i+.68)),gx=rx-s*q.space*.436;
   const width=Math.min(.33,q.space*.34);
   const disc=shaft(disk(rx,q.hub*2,width,F.iron));disc.userData.rotorRow=i+1;
   shaft(ring(rx,q.hub*2.025,width*.81,F.zinc));
   // Stationary diaphragms and nozzle carriers are separated from the
   // moving wheels. The upper half lifts away in the inspector.
   const pieces=18,guideTip=tip+.025;
   for(let j=0;j<pieces;j++){
    const a=(j+.5)*Math.PI/pieces;
    const h=(guideTip+R)/2;
    b(F.iron,gx,H-h*Math.sin(a),h*Math.cos(a),width*.63,Math.PI*h/pieces*1.06,Math.max(.025,R-guideTip)).rotation.x=a;
    b(F.bronze,gx,H-guideTip*Math.sin(a),guideTip*Math.cos(a),width*.8,Math.PI*guideTip/pieces*1.01,.037).rotation.x=a
   }
   for(const fixed of [false,true]){
    const count=fixed?z.guides:z.blades;
    const chord=Math.min(q.space*.368,2*Math.PI*(q.hub+.45*len)/count*1.31);
    for(let j=0;j<count;j++){
     const a=(j+i*.37)*Math.PI*2/count;
     if(fixed&&Math.cos(a)>0)continue;
     const r=q.hub+len*.5,angle=(fixed?-s:s)*z.angle;
     const tone=fixed?F.bronze:t.material?F.tube:j%5?F.silver:F.zinc;
     const foil=mesh(rtFoil(angle),tone,fixed?gx:rx,H+r*Math.cos(a),r*Math.sin(a),chord,len+.012,chord,g);
     foil.rotation.set(a,(fixed?-.53:.46)*s,0,'XYZ');
     if(!fixed)shaft(foil);
     foil.userData[fixed?'guideVane':'movingBlade']=i+1
    }
   }
   if(!q.lp||i<q.pairs-1)shaft(spin('fanCollar',F.zinc,rx,H,0,2*tip,width*.78,'x'));
   shaft(b(F.safety,rx,H+tip,0,width*.8,.029,.054))
  }
 }
 for(const sign of [-1,1]){
  const ax=sign*(length/2+.25);
  const rings=[6,3,5][t.seal];
  for(let i=0;i<rings;i++)ring(ax+sign*(i-rings/2)*.045,q.bore+.19+.022*(i%2),.033,
    t.seal===1||t.seal===2&&i%2?F.bronze:F.zinc);
  const x=sign*(X-.88);
  for(let j=0;j<2+t.bearing;j++)ring(x+(j-1)*.12,1.68,.075,F.iron);
  pipe(F.bronze,.053,[x,H-.25,.68],[x,H-.25,1.05],[x,.89,1.05],[x-sign*.6,.89,1.05])
 }
 if(t.turn){
  const x=X-1.32;
  shaft(ring(x,1.31,.146,F.iron));
  for(let j=0;j<32;j++){
   const a=j*Math.PI/16;
   shaft(b(F.zinc,x,H+.69*Math.cos(a),.69*Math.sin(a),.149,.104,.06)).rotation.x=a
  }
  spin('machineCan',t.turn===1?F.ocher:F.blue,x,H+.12,1.08,.76,.69,'x');
  for(let j=0;j<5;j++)spin('band',F.iron,x-.22+j*.11,H+.12,1.08,.799,.031,'x');
  b(F.iron,x,H-.41,1.09,.78,.31,.8);wheel(F.safety,x,H+.21,1.55,.28,.53)
 }
}
