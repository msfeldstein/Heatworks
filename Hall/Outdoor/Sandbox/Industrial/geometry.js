// Detailed tube bank drawn in the machine's local frame. Tubes are
// sampled for the cutaway, with representative lanes marked for flow.
 function hxWorkshop(){
  const t=p.tubePack,a=hxShape(p),L=a.L/2,D=a.depth/2,open=cutShell||sectionOpen;
  const bx=1.19,cap=L+bx,coat=blue,skin=zinc;
  const tone=[zinc,tube,bronze,0xaf8461][t.mat];
  const ports=sockets(p),flowPaths=g.userData.cwPaths??=[];
  const steps=Math.min(18,Math.max(4,Math.round(L*.95)));
  const ribs=Math.min(24,Math.max(4,Math.ceil(D*1.33)));
  const mid=(zone)=>D-a.zone*(zone+.5);
  const wellDepth=Math.min(a.depth-.48,Math.max(.85,t.well/((p.fabrication||1)**3*1.4*a.L)));
  const neck=Math.max(.72,Math.min(3.68,L*.79)),throat=Math.min(2.61,.72*D);
  // Foundation seats, compression plates, longitudinal skids and hotwell.
  b(coat,0,1.25,0,a.L,1.45,wellDepth);
  b(deep,0,.48,0,a.L+.15,.13,wellDepth+.1);
  if(open)b(0x2d797e,0,1.99,0,a.L-.22,.11,wellDepth-.16);
  for(const side of [-1,1]){
   const z=side*(D-.58);
   b(tide,0,1.93,z,a.L+.48,.27,.59);
   for(const x of [-L*.84,0,L*.84]){
    b(plinth,x,.43,z,1.16,.85,.94);b(black,x,.893,z,1.03,.115,.91);
    b(cast,x,1.38,z,.65,.89,.68);b(tide,x,1.76,z,.96,.11,.88);
    for(const dx of [-.44,.44])nut(x+dx,.98,z,.112)
   }
   for(let i=0;i<=steps;i++)b(tide,-L+i*a.L/steps,1.24,side*(wellDepth/2+.035),.065,1.46,.115)
  }
  for(const v of ports.filter(v=>v.service==='water')){
   line(coat,.59,[v.x,v.y,v.z],[-L+.08,v.y,v.z],[-L+.08,v.y,0]);band(tide,v.x+.09,v.y,v.z,.78,.115);circle(v.x+.024,v.y,v.z,.325,10,.061)
  }
  if(!open){
   b(skin,0,4.45,0,a.L,4.92,a.depth-.7);
   for(const sign of [-1,1]){
    const z=sign*(D-.3);
    for(const y of [2.12,3.33,5.74,6.86])b(cast,0,y,z,a.L,.113,.22);
    for(let i=0;i<=steps;i++){
     const x=-L+i*a.L/steps;
     b(cast,x,4.47,z,.092,4.86,.31);b(lag,x,4.47,z+sign*.15,.18,4.86,.05)
    }
    for(const x of [-L*.53,L*.53]){
     cyl(tide,x,4.48,z+.122*sign,1.29,.22,'z');cyl(coat,x,4.48,z+.243*sign,1.115,.066,'z');
     circle(x,4.48,z+.287*sign,.49,16,.062,'z');b(black,x,4.48,z+.31*sign,.59,.063,.125)
    }
    line(silver,.107,[-L,6.42,z+.21*sign],[L,6.42,z+.21*sign],[L,3.35,z+.21*sign]);
    const span=D-.39-throat,slope=Math.hypot(3,span);
    b(lag,0,8.42,sign*(throat+span/2),a.L,slope,.12).rotation.x=-sign*Math.atan2(span,3);
    b(skin,sign*(L+neck)/2,8.42,0,.16,Math.hypot(3,L-neck),throat*2).rotation.z=sign*Math.atan2(L-neck,3);
    for(let j=0;j<=steps;j++){
     const u=2*j/steps-1;rod(cast,[L*u,6.94,sign*(D-.33)],[neck*u,9.89,sign*(throat+.04)],.13)
    }
    // Corner cheek plates close the transition to the flexible joint.
    if(sign===1)for(let j=0;j<10;j++){
     const v=(j+.5)*.1;
     b(skin,0,6.92+v*3,0,2*(L+(neck-L)*v),.32,2*(D-.4-span*v))
    }
   }
   b(tide,0,6.93,0,a.L+.28,.18,a.depth-.39);
   b(rubber,0,10.36,0,neck*2,1.1,throat*2);
   for(let j=0;j<7;j++)b(j===6?coat:lag,0,9.91+.17*j,0,neck*2+.34,.076,throat*2+.3);
   badge(0,5.19,D-.294,.86)
  }
  for(let z=0;z<t.zones;z++){
   const axis=mid(z),bay=a.zone-.19;
   for(const side of [-1,1]){
    const x=side*(L+.6);
    b(tide,L*side,4.38,axis,.176,4.98,bay);
    b(joint,side*(L+.124),4.38,axis,.083,4.89,bay-.04);
    b(coat,x,4.38,axis,1.04,4.67,bay-.14);
    for(const y of [2.07,6.68])b(tide,x,y,axis,1.17,.155,bay);
    for(const edge of [-1,1])b(tide,x,4.38,axis+edge*(bay/2-.08),1.21,4.69,.115);
    for(let j=0;j<t.boxes;j++){
     const lane=axis+bay*((j+.5)/t.boxes-.5),dia=Math.min(3.62,bay/t.boxes-.24);
     const blind=t.out&&j===0;
     turn('dish',blind?cast:coat,(cap+.09)*side,4.32,lane,dia,.33,side>0?'x':'-x');
     band(tide,cap*side,4.32,lane,dia+.12,.168);
     circle(side*(cap+.118),4.32,lane,dia*.472,20,.1);
     if(blind)b(safety,side*(cap+.3),4.32,lane,.06,.15,dia*.78)
    }
    if(t.boxes===2)b(tide,x,4.38,axis,1.24,4.64,.123);
    for(let j=1;j<t.passes;j++)b(cast,side*(cap+.019),2.12+j*4.5/t.passes,axis,.14,.095,bay-.26);
    for(let j=0;j<=ribs;j++)nut((cap+.11)*side,6.65,axis+bay*(j/ribs-.5)*.92,.084,'x');
    line(silver,.103,[x,6.72,axis-.3],[x,7.31,axis-.3],[x,7.31,axis+.36],[x,6.72,axis+.36]);
    if(full)gauge(x,7.42,axis+.41,.38)
   }
   if(z>0){
    const side=(t.passes*z)%2?-1:1,zc=axis+a.zone/2;
    line(tide,.49,[side*cap,5.79,zc+.57],[side*(cap+.45),5.79,zc+.57],[side*(cap+.45),5.79,zc-.57],[side*cap,5.79,zc-.57])
   }
   if(!open)continue;
   const cols=clamp(Math.floor(bay/.224),6,34),rows=16;
   const radius=Math.min(.16,bay/(cols+1)*.77);
   const plates=Math.min(10,Math.max(3,Math.round(t.length/2300)));
   for(let i=1;i<plates;i++){
    const x=-L+i*a.L/plates;
    b(cast,x,4.36,axis,.072,4.17,bay-.18);
    b(tide,x,2.22,axis,.2,.12,bay-.09)
   }
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    if((i===0||i===cols-1)&&(j<2||j>rows-3))continue;
    const Z=axis+((i+.5+.23*(j%2))/cols-.5)*(bay-.28),Y=2.48+3.76*j/(rows-1);
    const pass=Math.floor(j*t.passes/rows),forward=(z*t.passes+pass)%2===0?1:-1;
    const blind=t.out&&i<cols/2||((i*67+j*29+z*31)%100)<t.plug;
    const tubeMesh=cyl(blind?cast:(i+j*5)%8? tone:silver,0,Y,Z,radius,2*L,'x');
    if(blind&&detailed)cyl(safety,L-.14,Y,Z,radius*1.08,.19,'x');
    if(!blind&&!airOnly11(model)&&(i%5===1&&j%4===2||j===rows-1&&i%3===0||(i===0||i===cols-1)&&j%3===0)){
     tubeMesh.userData.pickOnly=true;
     const cold=(z*t.passes+pass)<t.zones*t.passes*.5;
     const start=new V(forward*L,Y,Z),end=new V(-forward*L,Y,Z);
     if(t.zones*t.passes===1){
      flowPaths.push([services.cool[2],radius*(p.fabrication||1),start,new V(0,Y,Z)],[services.warm[2],radius*(p.fabrication||1),new V(0,Y,Z),end])
     }else flowPaths.push([services[cold?'cool':'warm'][2],radius*(p.fabrication||1),start,end])
    }
   }
  }
  for(const v of ports.filter(v=>['cool','warm'].includes(v.service))){
   const side=Math.sign(v.x),dia=Math.min(2.06,a.zone*.51);
   cyl(coat,v.x-.48*side,v.y,v.z,dia,1.04,'x');
   band(tide,v.x-.13*side,v.y,v.z,dia*1.17,.2);
   band(silver,v.x-.026*side,v.y,v.z,dia*1.12,.052);
   circle(v.x,v.y,v.z,dia*.529,20,.078)
  }
  // Vacuum takeoffs and check valves on the service end.
  for(let i=0;i<t.air;i++){
   const z=-D+.41+i*.41;
   line(bronze,.129,[L-.43,6.42,z],[L-.43,7.5,z],[L+.95,7.5,z],[L+.95,6.46,z]);
   cyl(cast,L+.95,7.04,z,.253,.52);
   cyl(safety,L+.95,7.33,z,.288,.08)
  }
 }
