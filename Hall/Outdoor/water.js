// Inserted inside plantEquipment, using the same section library and PBR swatches.
// Each machine stays inside its saved footprint. The local socket is the gasket face.
function waterEquipment(){
 const feed=k==='pump',cw=k==='cw',open=k==='open';
 const station=(feed||cw)?solution?.banks?.get(p.id):null;
 const units=p.bank?.units||station?.b?.units||[{mode:0,stages:feed?6:1}];
 const cut=inspection?.id===p.id&&inspection.section;
 const ports=sockets(p),half=Math.PI/2,tau=Math.PI*2;
 const rot=(o,i=0)=>moving(o,p,i,feed?1:3,[0,feed?socket('f').y:3.183,0]);
 const count=detailed?12:4;
 const coord=v=>[v.x,v.y,v.z];
 const socket=key=>ports.find(a=>a.key===key);
 const axisName=v=>v.axis?.[1]?'y':Math.abs(v.x)>Math.abs(v.z)?'x':'z';
 function flange(key,bore,co,reach=.32){
  const v=socket(key),axis=axisName(v),idx={x:0,y:1,z:2}[axis],out=Math.sign(coord(v)[idx]);
  const point=t=>{const a=coord(v);a[idx]-=t*out;return a};
  const t=Math.min(.155,bore*.19),outer=bore*1.36;
  cyl(co,...point((reach+.027)/2),bore,reach-.027,axis);
  cyl(cast,...point(t*1.04),outer,t*1.18,axis);
  cyl(silver,...point(t*.34),outer*.952,t*.35,axis);
  const face=cyl(joint,...point(.004),bore*.94,.008,axis);face.userData.nozzle=key;
  band(zinc,...point(.02),bore*1.04,.034,axis);
  circle(...point(t*.15),bore*.568,bore>1?20:count,Math.min(.108,bore*.125),axis);
 }
 // Filleted elbows stay in the actual pipe plane, including vertical offsets.
 function pipe(co,r,...knots){
  const pts=knots.map(a=>new V(...a)),all=[pts[0]];
  for(let j=1;j<pts.length-1;j++){
   const mid=pts[j],a=pts[j-1],z=pts[j+1],s=Math.min(r*1.55,mid.distanceTo(a)*.46,mid.distanceTo(z)*.46);
   if(s<.0001)continue;
   const u=mid.clone().lerp(a,s/mid.distanceTo(a)),v=mid.clone().lerp(z,s/mid.distanceTo(z));
   const n=detailed?5:2;
   for(let t=0;t<=n;t++){const f=t/n;all.push(u.clone().multiplyScalar((1-f)**2).addScaledVector(mid,2*f*(1-f)).addScaledVector(v,f*f))}
  }
  all.push(pts.at(-1));
  for(let i=1;i<all.length;i++){
   const u=all[i-1],v=all[i],dir=v.clone().sub(u).normalize().multiplyScalar(r*.03);
   rod(co,u.clone().sub(dir).toArray(),v.clone().add(dir).toArray(),r);
   if(i<all.length-1)mesh(sphere,co,...v.toArray(),r,r,r,g)
  }
 }
 function pad(width,depth,height){
  b(plinth,0,height*.39,0,width,height*.78,depth);
  b(rubber,0,height*.795,0,width-.09,.05,depth-.09);
  b(cast,0,height*.92,0,width-.11,height*.16,depth-.1);
  for(const f of [-1,1])for(const sign of [-1,1]){
   const x=f*(width/2-.27),z=sign*(depth/2-.26);
   cyl(zinc,x,height+.029,z,.21,.049);nut(x,height+.089,z,.143,'y',black)
  }
 }
 function status(i,x,y,z,s){
  const mode=units[i].mode,online=station?.ids?.includes(i);
  const color=mode===3?safety:mode===2?zinc:online?0x15bf9b:mode===1?gold:0x71838b;
  b(black,x,y,z,s*1.45,s*.55,.075);
  const light=cyl(color,x-s*.424,y,z+.074,s*.31,.09,'z');
  light.userData.pumpNumber=i+1;light.userData.mode=mode;
  for(let j=0;j<=i;j++)b(ivory,x+s*(-.09+.128*j),y,z+.042,s*.061,s*.245,.019)
 }
 function motorHousing(x,y,z,diam,len,axis,finish=enamel){
  // Map rotor coordinate, height and radial offset to the motor's local frame.
  const pt=(a,h,v)=>axis==='x'?[x+a,y+h,z+v]:[x+v,y+h,z-a];
  const dims=(a,h,v)=>axis==='x'?[a,h,v]:[v,h,a];
  const disk=(co,a,w,l)=>cyl(co,...pt(a,0,0),w,l,axis);
  disk(finish,0,diam*.893,len);
  for(let f of [-1,1]){
   disk(deep,len*.454*f,diam*.96,len*.078);
   disk(zinc,len*.495*f,diam*.818,len*.026);
   disk(finish,len*.517*f,diam*.731,len*.04);
   const loc=pt(len*.547*f,0,0);
   if(full)circle(...loc,diam*.31,12,diam*.047,axis)
  }
  for(let i=0,n=detailed?36:14;i<n;i++){
   const a=i*tau/n,h=diam*.47*Math.cos(a),v=diam*.47*Math.sin(a);
   const fin=b(i%3===0?lip:finish,...pt(0,h,v),...dims(.83*len,diam*.094,diam*.02));
   if(axis==='x')fin.rotation.x=a;else fin.rotation.z=-a
  }
  // Motor fan shroud and louvres.
  disk(deep,.59*len,diam*.937,.164*len);disk(black,.681*len,diam*.802,.026*len);
  // Moving ventilation blades behind a fixed, open grille.
  for(let i=0;i<7;i++){
   const a=i*tau/7;
   const blade=rot(b(i?zinc:gen,...pt(.711*len,diam*.227*Math.cos(a),diam*.227*Math.sin(a)),...dims(len*.024,diam*.28,diam*.069)));
   if(axis==='x')blade.rotation.x=a;else blade.rotation.z=-a
  }
  disk(cast,.718*len,diam*.197,len*.045);
  band(deep,...pt(.721*len,0,0),diam*.856,len*.104,axis);
  for(let i=-5;i<=5;i++)b(zinc,...pt(.753*len,i*diam*.063,0),...dims(len*.014,.012*diam,diam*Math.sqrt(.636-(i*.126)**2)));
  const boxPos=pt(-len*.074,diam*.565,diam*.105);
  b(deep,...boxPos,...dims(len*.44,diam*.37,diam*.495));
  b(lip,...pt(-len*.074,diam*.761,diam*.105),...dims(len*.491,diam*.055,diam*.535));
  for(const a of [-.25,.106])for(const v of [-.093,.29])nut(...pt(len*a,diam*.806,diam*v),diam*.046);
  for(const a of [-.29,.29]){
   const base=pt(a*len,-diam*.394,0);
   b(deep,...base,...dims(len*.183,diam*.34,diam*.79));
   b(cast,...pt(a*len,-diam*.566,0),...dims(len*.242,diam*.08,diam*.968));
   for(const sign of [-1,1])nut(...pt(a*len,-diam*.48,sign*.426*diam),.081*diam)
  }
  for(const a of [-.355,.355])turn('wheel',cast,...pt(a*len,.534*diam,0),diam*.148,diam*.42,axis);
  disk(silver,-len*.637,diam*.224,len*.24)
 }
 function guard(x,y,z,r,length,axis){
  const at=t=>axis==='x'?[x+t,y,z]:[x,y,z+t];
  // The stationary open grille exposes the marked coupling underneath.
  rot(cyl(black,...at(0),r*.74,length,axis));
  for(const f of [-1,1]){
   band(gen,...at(f*length*.472),r*1.12,.061,axis);
   const side=axis==='x'?[length,.069,.072]:[.072,.069,length];
   rot(b(f>0?ivory:safety,x,y+f*r*.37,z,...side))
  }
  for(let j=0;j<5;j++)band(gen,...at((j-2)*length*.16),r*1.026,length*.06,axis);
  for(let i=0;i<8;i++){
   const h=.51*r*Math.cos(i*tau/8),v=.51*r*Math.sin(i*tau/8);
   if(axis==='x')b(ocher,x,y+h,z+v,length,.034,.034);
   else b(ocher,x+v,y+h,z,.034,.034,length)
  }
 }
 function feedMachine(){
  const y=socket('f').y,neck=socket('w').x,inlet=socket('f').x;
  pad(4.94,2.97,.467);
  for(const sign of [-1,1]){
   b(black,-.06,.565,sign*.65,4.54,.209,.264);
   b(iron,-.06,.68,sign*.65,4.6,.059,.341);
   for(const x of [-1.94,-.45,1.22]){
    b(cast,x,.834,0,.413,.319,1.72);
    for(const z of [-.77,.77])nut(x,.998,z,.09)
   }
  }
  motorHousing(1.368,y,0,1.59,1.489,'x');
  b(black,1.33,.96,0,1.448,.173,1.603);
  guard(.244,y,0,.65,.707,'x');
  pipe(rubber,.089,[1.28,2.92,.552],[1.28,2.92,1.079],[1.985,2.92,1.079],[1.985,.685,1.079]);
  for(const a of [1.26,2.31])b(zinc,1.985,a,.937,.119,.065,.396);
  // Barrel pump, rigid end covers, gland housings, and external balance return.
  for(const x of [-2.12,-.293]){
   b(tide,x,1.332,0,.338,.89,1.076);
   b(blue,x,1.075,0,.522,.141,1.372);
   cyl(tide,x,y,0,1.351,.302,'x');
   const f=x< -1?-1:1;
   cyl(silver,x+f*.146,y,0,1.32,.053,'x');
   cyl(blue,x+f*.21,y,0,.902,.11,'x');
   circle(x+f*.204,y,0,.558,16,.102);
   cyl(black,x+f*.305,y,0,.498,.167,'x')
  }
  const stages=Math.max(1,Math.min(40,Math.round(units[0].stages||1)));
  if(cut){
   rot(cyl(silver,-1.19,y,0,.168,1.76,'x'));
   const pitch=1.466/stages;
   for(let j=0;j<stages;j++){
    const x=-.473-(j+.5)*pitch;
    rot(turn('dish',bronze,x,y,0,.822,.51*pitch,'-x'));
    rot(cyl(ocher,x-.185*pitch,y,0,.887,.15*pitch,'x'));
    rot(cyl(silver,x+.33*pitch,y,0,.283,.21*pitch,'x'));
    band(cast,x-.36*pitch,y,0,1.074,.147*pitch);
    // Witness stripe on the back shroud and shaft sleeve.
    rot(b(safety,x-.185*pitch,y+.441,0,.22*pitch,.032,.132));
    rot(b(ivory,x+.33*pitch,y+.141,0,.21*pitch,.027,.084));
    for(let mark=0;mark<6;mark++){
     const a=tau*mark/6;
     const tab=rot(b(mark?ocher:ivory,x+.041*pitch,y+.401*Math.cos(a),.401*Math.sin(a),.29*pitch,.046,.081));
     tab.rotation.x=a
    }
    if(stages<=10)for(let n=0;n<7;n++){
     const a=n*tau/7;
     rot(rod(bronze,[x+.16*pitch,y+.21*Math.cos(a),.21*Math.sin(a)],[x+.13*pitch,y+.411*Math.cos(a+.56),.411*Math.sin(a+.56)],.043))
    }
   }
  }else{
   cyl(blue,-1.205,y,0,1.177,1.727,'x');
   for(const x of [-1.99,-1.488,-.97,-.419])band(tide,x,y,0,1.234,.068);
   for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8;
    cyl(zinc,-1.191,y+.612*Math.cos(a),.612*Math.sin(a),.049,1.564,'x')
   }
   cyl(blue,neck,2.752,0,.546,1.35);band(tide,neck,2.619,0,.633,.079,'y');
   flange('w',.5,cast,.39);
   cyl(blue,inlet,y,.935,.64,1.265,'z');
   flange('f',.598,tide,.449);
   band(blue,inlet,y,.99,.722,.12,'z');
   pipe(bronze,.052,[-2.136,y+.23,.446],[-2.136,2.884,.446],[-.325,2.884,.446],[-.325,y+.31,.446]);
   for(const x of [-1.491,-.97])b(cast,x,2.729,.435,.047,.373,.074);
   pipe(zinc,.056,[neck,2.906,0],[neck,2.906,.864],[neck,3.04,.864]);gauge(neck,3.132,.864,.321);
   badge(-1.26,2.077,.601,.49)
  }
  pipe(bronze,.04,[-2.099,1.69,.515],[-2.099,1.69,1.153],[-2.099,.786,1.153],[-.237,.786,1.153],[-.237,1.686,1.153],[-.237,1.686,.47]);
  cyl(cast,-1.22,.79,1.15,.168,.283,'x');handle(-1.22,.79,1.339,.245);
  b(black,1.245,.78,1.23,.874,.486,.217);status(0,1.245,.849,1.364,.485)
 }
 function circulatingMachine(){
  const y=3.183,z=socket('suc').z,mainY=socket('suc').y;
  pad(7.74,7.28,.523);
  for(const sign of [-1,1]){
   b(black,sign*1.269,.74,0,.54,.442,6.69);
   b(cast,sign*1.269,.963,0,.641,.093,6.774);
   for(const a of [-1,1])nut(sign*1.269,1.089,a*3.14,.202)
  }
  motorHousing(0,y,-2.038,2.89,2.263,'z');
  b(tide,0,1.217,-2.12,2.947,.462,1.96);
  guard(0,y,-.481,1.047,.801,'z');
  for(const x of [-.47,.366])pipe(rubber,.144,[x,4.819,-2.476],[x,4.819,-3.34],[1.816,4.819,-3.34],[1.816,.622,-3.34]);
  for(const sign of [-1,1]){
   const key=sign>0?'suc':'del',r=sign>0?2:1.957;
   flange(key,r,enamel,.72);
   cyl(enamel,sign*2.445,mainY,z,r,2.411,'x');
   band(deep,sign*3.293,mainY,z,r*1.069,.135);
   b(deep,sign*2.685,1.32,z,.478,1.63,1.322);
   b(cast,sign*2.685,.65,z,.88,.23,1.704);
   for(const f of [-1,1])nut(sign*2.685,.834,z+f*.725,.16);
   for(const h of [.93,1.778])b(lip,sign*2.685,h,z,.601,.108,1.397)
  }
  // The split line and suction/discharge lie below the upper cover.
  if(!cut){
   cyl(enamel,0,y,z,3.834,1.88,'z');
   for(const f of [-1,1]){
    turn('dish',enamel,0,y,z+f*.924,3.645,.979,f>0?'z':'-z');
    band(deep,0,y,z+f*.816,3.903,.103,'z');
    b(deep,0,y+.07*f,z,4.576,.136,2.429);
    for(let j=0;j<8;j++)nut(-1.962+j*.556,y+.231,z+1.096*f,.161,'y',silver);
    for(let j=0;j<5;j++)nut(f*2.132,y+.231,z+(j-2)*.39,.163);
    turn('wheel',cast,f*.958,y+1.766,z,.398,.89,'z');
    b(deep,f*.958,y+1.57,z,.386,.315,.272)
   }
   for(const f of [-1,1]){
    const x=f*1.705;
    for(const j of [-1,1]){
     const z1=z+j*.521;
     b(deep,x,y+.605,z1,.241,1.134,.118).rotation.z=f*.301;
     b(lip,x,y+.176,z1,.383,.104,.193)
    }
   }
   cyl(tide,0,y,2.423,2.295,.226,'z');
   cyl(lip,0,y,2.562,2.083,.127,'z');
   circle(0,y,2.651,.971,18,.143,'z');
   cyl(black,0,y,2.738,1.093,.318,'z');
   band(zinc,0,y,2.856,1.17,.091,'z');
   cyl(enamel,0,y,2.951,.844,.13,'z');
   circle(0,y,3.023,.343,8,.086,'z');
   pipe(bronze,.077,[-1.04,3.893,1.9],[-1.04,4.698,2.116],[.072,4.698,2.116],[.072,5.115,2.116]);
   gauge(.072,5.231,2.116,.404);
   cyl(deep,0,5.136,z,.36,.369);nut(0,5.381,z,.227)
  }else{
   rot(cyl(silver,0,y,1.245,.416,3.363,'z'));cyl(cast,0,y,2.823,.86,.38,'z');
   rot(cyl(bronze,0,y,.78,3.231,.208,'z'));rot(band(ocher,0,y,1.343,3.275,.17,'z'));
   for(let i=0;i<9;i++)for(let j=0;j<13;j++){
    const blade=t=>{
     const r=.555+.079*t,a=i*tau/9+.025*t+.00194*t*t;
     return [r*Math.cos(a),y+r*Math.sin(a)]
    };
    const [u,v]=blade(j),[m,h]=blade(j+1);
    rot(b(bronze,(u+m)/2,(v+h)/2,1.211,Math.hypot(m-u,h-v)+.011,.073,.761)).rotation.z=Math.atan2(h-v,m-u)
   }
   rot(cyl(ocher,0,y,1.364,1.198,1.114,'z'));
   rot(b(ivory,0,y+1.635,1.343,.196,.044,.178));
   rot(turn('dish',bronze,0,y,1.994,1.23,.56,'z'))
  }
  b(cast,0,1.69,2.788,1.018,2.169,.653);
  b(tide,0,2.643,2.783,1.541,.237,.947);
  b(deep,0,.801,2.788,1.871,.536,1.183);
  for(const f of [-1,1])nut(f*.598,2.817,2.78,.152);
  pipe(zinc,.077,[.314,2.543,3.107],[.314,2.283,3.352],[.314,1.037,3.352],[.314,1.037,3.062]);
  status(0,-.072,1.951,3.135,.546)
 }

 function bank(){
  // A manifold skid shares its exterior flanges for all dispatch configurations.
  const n=units.length,pitch=(feed?4.39:5.48)/n,diam=Math.min(pitch*.793,feed?1.137:2.138);
  const depth=feed?1.271:2.516,header=feed?.504:1.405,level=feed?1.188:1.931;
  const finish=feed?blue:enamel,mount=feed?.396:.557;
  const branch=Math.min(header*.67,diam*.576),occ=feed?2.217:3.027;
  pad(w-.12,d-.149,mount);
  for(const sign of [-1,1]){
   const z=depth*sign;
   cyl(finish,0,level,z,header,2*occ,'x');
   for(const end of [-1,1]){
    cyl(cast,end*occ,level,z,header*1.177,.091,'x');
    cyl(zinc,end*(occ+.057),level,z,header*.978,.041,'x');
    if(full)circle(end*(occ+.088),level,z,header*.487,8,header*.087);
    const x=end*occ*.786;
    b(cast,x,mount+(level-mount)*.46,z,.22,(level-mount)*.92,header*.65);
    band(zinc,x,level,z,header*1.058,.135)
   }
  }
  if(feed){
   const x=socket('f').x,v=socket('w').x;
   pipe(blue,.443,[x,level,depth],[x,1.992,depth],[x,1.992,1.741]);
   flange('f',.447,tide,.301);
   pipe(blue,.324,[v,level,-depth],[v,3.129,-depth],[v,3.129,0],[v,3.49,0]);
   flange('w',.354,tide,.211)
  }else{
   for(const sign of [-1,1]){
    const key=sign===1?'suc':'del',v=socket(key),x=sign*3.22;
    pipe(enamel,1.27,[sign*2.73,level,depth*sign],[x,level,depth*sign],[x,level,v.z],[x,v.y,v.z],[3.942*sign,v.y,v.z]);
    flange(key,1.69,deep,.693)
   }
  }
  units.forEach((unit,i)=>{
   const x=(i-(n-1)/2)*pitch,caseR=.526*diam,driverY=feed?2.798:4.883,driverH=feed?.974:2.068;
   const motorD=diam*.86;
   b(black,x,mount+.123,0,pitch*.862,.234,diam*1.22);
   const height=level-mount;
   cyl(cast,x,mount+height*.45,0,diam*.747,height*.87);
   cyl(finish,x,level,0,diam*1.036,diam*.81);
   for(const a of [-1,1]){
    const mid=depth*.5*a;
    cyl(finish,x,level,mid,branch,depth,'z');
    for(const z of [.588,.79])cyl(cast,x,level,a*depth*z,branch*1.39,branch*.18,'z');
    cyl(zinc,x,level,depth*.682*a,branch*1.137,branch*.284,'z');
    cyl(cast,x,level+branch*.636,mid*1.376,.085,branch*.972);
    const y=level+branch*1.095,z=mid*1.376;
    turn('wheel',safety,x,y,z,branch*.85,branch*.85,'y');
    for(const j of [-1,1])b(safety,x,y,z,branch*.77,.04,.043).rotation.y=j*.785;
    nut(x,y+.036,z,branch*.179)
   }
   const base=level+diam*.33,cap=driverY-driverH/2;
   cyl(cast,x,base,0,diam*1.059,.093);
   const drive=o=>moving(o,p,i,2,[x,0,0]);
   drive(cyl(silver,x,(base+cap)/2,0,diam*.211,cap-base));
   drive(cyl(gen,x,(base+cap)/2,0,diam*.408,(cap-base)*.56));
   drive(b(black,x,(base+cap)/2,diam*.204,diam*.085,(cap-base)*.55,.029));
   for(const sign of [-1,1])b(deep,x+sign*diam*.329,(base+cap)/2,0,diam*.131,cap-base,diam*.342);
   if(detailed)circle(x,base+.061,0,diam*.447,8,.058,'y');
   cyl(deep,x,cap,0,motorD*1.18,.146);
   cyl(enamel,x,driverY,0,motorD,driverH);
   const fins=detailed?18:8;
   for(let j=0;j<fins;j++){
    const a=tau*j/fins;
    b(lip,x+.508*motorD*Math.sin(a),driverY,motorD*.508*Math.cos(a),motorD*.044,driverH*.741,motorD*.097).rotation.y=a
   }
   cyl(cast,x,driverY+driverH*.436,0,motorD*1.105,driverH*.093);
   turn('dish',deep,x,driverY+driverH*.514,0,motorD*1.04,driverH*.111,'y');
   const fanY=driverY+driverH*.575;
   cyl(joint,x,fanY,0,motorD*.79,.044);
   band(deep,x,fanY+.075,0,motorD*.878,.21,'y');
   for(let j=0;j<6;j++){
    const a=j*tau/6;
    drive(b(j?zinc:gen,x+.227*motorD*Math.sin(a),fanY+.063,.227*motorD*Math.cos(a),.096*motorD,.047,.287*motorD)).rotation.y=a
   }
   cyl(iron,x,fanY+.063,0,motorD*.23,.08);
   for(const t of [-.28,-.14,0,.14,.28])b(cast,x,fanY+.156,t*motorD,motorD*Math.sqrt(.681-4*t*t),.026,.027);
   b(deep,x,driverY,caseR*.884,motorD*.755,driverH*.543,.199);
   status(i,x,driverY,caseR*.884+.122,Math.min(.745,diam*.434));
   if(full){
    const h=driverY+driverH*.579;
    for(const f of [-1,1])turn('wheel',cast,x+f*diam*.238,h,0,diam*.139,diam*.274,'z')
   }
  })
 }
 function vesselBase(y,diam){
  pad(7.779,4.735,.365);
  for(const sign of [-1,1]){
   const x=sign*2.062;
   b(tide,x,.481,0,.969,.227,3.156);b(zinc,x,.627,0,.858,.074,3.057);
   const foot=.654,low=y-diam*.5;
   b(blue,x,(foot+low)/2,0,.493,low-foot+.06,diam*.788);
   for(const f of [-1,1]){
    const h=y-diam*.337;
    b(tide,x,(h+foot)/2,f*diam*.36,.713,h-foot,.133);
    b(tide,x,(h+low)/2-.06,f*diam*.204,.536,.115,diam*.392).rotation.x=-f*.431;
    b(cast,x,.918,f*1.097,.096,.649,.448).rotation.x=f*-.59;
    for(const a of [-1,1])nut(x+a*.331,.717,f*1.387,.116)
   }
   if(open||!cut)band(tide,x,y,0,diam+.095,.485)
  }
 }
 function levelColumn(x,y,z,height){
  const bot=y-height*.5;
  for(const h of [bot,bot+height]){
   cyl(cast,x,h,z-.209,.143,.596,'z');
   cyl(bronze,x,h,z+.102,.217,.126,'z')
  }
  b(black,x,y,z,.227,height,.145);
  b(ivory,x,y,z+.085,.131,height-.171,.032);
  b(safety,x,bot+height*.289,z+.111,.101,height*.402,.036);
  if(detailed)for(let i=1;i<16;i++)b(cast,x+.029,bot+height*i/16,z+.135,i%5===0?.115:.055,.017,.009)
 }
 function manway(x,y,z,diam){
  cyl(cast,x,y,z-.145,diam*.871,.541,'z');
  cyl(blue,x,y,z+.124,diam*1.084,.119,'z');
  cyl(zinc,x,y,z+.211,diam,.082,'z');
  turn('dish',tide,x,y,z+.259,diam*.781,.205,'z');
  circle(x,y,z+.278,diam*.448,14,diam*.084,'z');
  b(silver,x,y,z+.365,diam*.43,.066,.061);
  for(const f of [-1,1])b(cast,x+diam*.188*f,y,z+.311,.072,.068,.169)
 }
 function access(){
  // Service platform, kick plate, safety rail and ladder adjacent to the deaerating head.
  const y=4.841;
  b(black,-.16,y,1.567,6.266,.148,1.343);
  b(zinc,-.16,y+.083,1.567,6.236,.043,1.313);
  b(gen,-.16,y+.174,2.239,6.262,.146,.068);
  for(let j=0;j<=6;j++)b(gen,-3.25+j*1.028,y+.637,2.24,.056,1.196,.056);
  for(const h of [.653,1.212]){
   b(gen,-.16,y+h,2.24,6.27,.057,.057);
   b(gen,2.93,y+h,1.568,.057,.057,1.361)
  }
  b(gen,2.93,y+.637,.916,.058,1.196,.058);
  for(const x of [-2.523,-.27,2.596]){
   beam(g,cast,[x,3.332,1.076],[x,y-.078,2.11],.119);
   b(cast,x,4.218,1.014,.124,1.1,.217)
  }
  for(const z of [1.186,1.929])b(gen,-3.419,3.16,z,.062,5.744,.072);
  for(let j=0;j<15;j++)rod(zinc,[-3.419,.583+j*.289,1.186],[-3.419,.583+j*.289,1.929],.046);
  if(detailed){
   for(let y=2.476;y<4.853;y+=.711)turn('wheel',gen,-3.539,y,1.561,.78,.522,'y');
   for(const z of [1.213,1.919])b(gen,-3.612,3.662,z,.043,2.431,.043)
  }
 }
 function openHeater(){
  const y=2.8;
  vesselBase(y,3.035);
  if(!cut)cyl(lag,0,y,0,3.035,5.995,'x');
  else{
   // Leave the saddle bands and end caps intact. Remove the near half
   // of the centre span to reveal the downcomer and storage inventory.
   for(const side of [-1,1]){
    cyl(lag,side*2.49,y,0,3.035,1.015,'x');
    cyl(cast,side*1.974,y,0,2.967,.038,'x')
   }
   for(let i=0;i<32;i++){
    const r=(i+.5)*Math.PI/32;
    b(cast,0,y+1.46*Math.cos(r),-1.46*Math.sin(r),4.01,.095,.148).rotation.x=-r
   }
   for(const s of [-1,1])b(silver,0,y+s*1.469,0,3.99,.105,.083);
   // Layer horizontal strips against the circular tank wall.
   for(let i=0;i<15;i++){
    const h=.118+i*.084,z=Math.sqrt(1.415**2-h*h);
    b(i===0?lip:tide,0,y-h,0,3.94,.085,2*z)
   }
   b(blue,0,1.549,0,3.92,.227,1.19);
   for(let i=-3;i<=3;i++)cyl(tide,i*.164,3.95,0,.109,.58)
  }
  for(const f of [-1,1]){
   turn('dish',lag,3.206*f,y,0,3.035,1.114,f===1?'x':'-x');
   band(zinc,2.963*f,y,0,3.066,.156);
   for(const j of cut?[2.656]:[.597,1.419,2.656])band(zinc,j*f,y,0,3.08,.055);
   b(cast,f*2.261,4.318,0,.436,.128,.246);turn('wheel',cast,f*2.261,4.495,0,.339,.788,'z')
  }
  // Feed inlet climbs to a spray header. The outlet draws from the lower reservoir.
  flange('f',.452,blue,.325);
  pipe(blue,.414,[3.795,y,0],[3.787,y,-1.789],[3.066,y,-1.789],[3.066,7.607,-1.789],[.312,7.607,-1.789],[.312,7.607,-.72]);
  for(const top of [3.462,5.953,7.107])cyl(tide,3.066,top,-1.789,.589,.103);
  pipe(blue,.422,[-3.811,y,0],[-3.811,y,-1.754],[-3.811,1.126,-1.754],[-1.364,1.126,-1.754],[-1.364,1.126,0],[-1.364,1.707,0]);
  flange('w',.454,blue,.307);
  pipe(tide,.416,[0,5,-3.213],[0,5,-.741]);
  flange('t',.457,cast,.386);
  cyl(tide,1.7,2.4,2.155,.297,1.969,'z');flange('h',.339,cast,.52);
  b(cast,1.7,1.22,2.873,.172,2.261,.175);b(black,1.7,.132,2.873,.442,.264,.471);
  // Removable tray stack, spray nozzles and vent.
  cyl(tide,0,4.342,0,1.664,.862);
  cyl(cast,0,4.636,0,2.248,.192);circle(0,4.766,0,1.019,20,.093,'y');
  if(!cut){
   cyl(enamel,0,6.168,0,1.931,3.196);
   for(const h of [4.986,6.041,7.121,7.739])band(deep,0,h,0,2.042,.109,'y');
   manway(.059,6.729,.936,.764);
   pipe(bronze,.073,[-.465,7.318,.812],[-1.189,7.318,.812],[-1.189,5.482,.812],[-.518,5.482,.812]);
   handle(-1.187,6.039,.996,.317)
  }else{
   for(let i=0;i<6;i++){
    const h=4.934+.371*i;
    cyl(zinc,0,h,0,1.726,.074);band(cast,0,h+.04,0,1.775,.142,'y');
    for(let j=-3;j<=3;j++)b(tube,0,h+.144,j*.191,1.338,.168,.042).rotation.x=i%2?.334:-.334
   }
   for(const f of [-1,1])for(const a of [-1,1])cyl(cast,f*.627,6.202,a*.628,.058,3.138);
   cyl(blue,0,7.593,0,.167,1.702,'x');cyl(blue,.312,7.598,-.421,.194,.902,'z');
   for(const x of [-.663,-.34,0,.34,.663])turn('reducer',bronze,x,7.349,0,.221,.373,'y')
  }
  turn('dish',deep,0,7.869,0,1.992,.826,'y');
  cyl(silver,0,8.438,0,.216,.525);cyl(cast,0,8.672,0,.467,.126);
  for(const f of [-1,1])turn('wheel',cast,f*.736,8.194,0,.267,.68,'z');
  levelColumn(-2.435,2.779,1.648,1.911);
  if(!cut){manway(.237,2.804,1.507,1.234);badge(-1.236,2.766,1.574,.84)}
  cyl(bronze,1.459,4.119,.696,.078,.499);gauge(1.459,4.489,.696,.373);
  if(!cut)access()
 }

 function closedHeater(){
  const y=3.537,r=1.36;
  vesselBase(y,2*r);
  // Water enters the lower channel and returns through the upper channel.
  // The outlet runs beneath the shell to the existing left hand connection.
  cyl(blue,2.823,y,0,2.547,1.104,'x');
  turn('dish',blue,3.378,y,0,2.547,.661,'x');
  for(const x of [2.251,2.461,3.294])cyl(tide,x,y,0,2.987,.153,'x');
  for(const x of [2.359,3.385])band(silver,x,y,0,2.912,.053);
  circle(2.581,y,0,1.389,24,.107);
  circle(3.422,y,0,1.367,24,.107);
  b(tide,2.938,y,0,1.185,.157,2.699);b(cast,3.653,y,0,.117,.157,2.121);
  pipe(blue,.409,[3.862,2.8,0],[3.219,2.8,0]);flange('f',.434,tide,.299);
  pipe(blue,.398,[2.898,4.397,-.323],[2.898,4.397,-1.889],[2.898,1.295,-1.889],[-3.676,1.295,-1.889],[-3.676,2.8,-1.889],[-3.676,2.8,0],[-3.914,2.8,0]);
  flange('w',.425,cast,.284);
  for(const x of [-2.044,1.89]){
   b(cast,x,.801,-1.869,.25,.934,.359);band(zinc,x,1.295,-1.889,.472,.117)
  }
  cyl(bronze,2.138,y,0,2.771,.124,'x');
  if(!cut){
   cyl(lag,-.337,y,0,2*r,4.983,'x');
   turn('dish',lag,-2.914,y,0,2*r,.948,'-x');
   for(const x of [-2.69,-1.54,-.712,.108,.928,1.703])band(zinc,x,y,0,2*r+.047,.055);
   for(const s of [-1,1]){
    rod(zinc,[-2.826,y+.048,s*r],[2.112,y+.048,s*r],.05);
    b(tide,s*1.394,4.912,0,.336,.156,.269);turn('wheel',cast,s*1.394,5.139,0,.403,.821,'z')
   }
   // Extraction steam reaches the top through an isolation valve.
   pipe(tide,.438,[0,5,-3.04],[0,5,-1.577],[0,5.477,-1.577],[0,5.477,0],[0,4.536,0]);
   cyl(blue,0,5.013,0,.661,.324);circle(0,5.224,0,.274,8,.071,'y');flange('t',.462,cast,.347);
   cyl(cast,0,5.458,-1.083,.681,.528,'z');cyl(blue,0,5.875,-1.083,.309,.721);
   cyl(silver,0,6.348,-1.083,.089,.379);turn('wheel',safety,0,6.514,-1.083,.758,.919,'y');
   for(let j=0;j<3;j++)b(safety,0,6.515,-1.083,.657,.043,.048).rotation.y=Math.PI*j/3;
   levelColumn(-2.511,3.48,1.387,1.563);
   badge(.541,3.778,1.37,.739);gauge(1.635,4.952,.731,.417);
   pipe(bronze,.061,[1.636,4.536,.74],[1.636,4.536,.415],[1.636,4.811,.415]);
   for(const s of [-1,1]){
    const x=1.7*s;
    pipe(tide,.268,[x,2.798,.523],[x,2.4,.976],[x,2.4,3.032]);
    flange(s>0?'h':'d',.292,cast,.319);
    cyl(blue,x,2.4,2.234,.396,.443,'z');
    cyl(cast,x,2.644,2.234,.202,.356);turn('wheel',safety,x,2.912,2.234,.489,.633,'y');
    for(const a of [-1,1])rod(safety,[x-.149,2.912,2.234+a*.149],[x+.149,2.912,2.234-a*.149],.042);
    b(cast,x,1.193,2.693,.146,2.259,.147);b(black,x,.138,2.693,.486,.269,.486)
   }
  }else{
   // Representative U-bends, divided tube sheet, support plates and drain cooler tray.
   const cols=full?9:5,rows=full?5:4;
   for(let j=0;j<cols;j++){
    const z=(j-(cols-1)/2)*1.981/(cols-1);
    for(let t=0;t<rows;t++){
     const u=.191+t*.89/(rows-1);
     if(Math.hypot(z,u)>1.204)continue;
     const color=t%2?bronze:tube,diam=full?.089:.121;
     for(const f of [-1,1])rod(color,[-1.829,y+u*f,z],[2.112,y+u*f,z],diam);
     const bends=full?12:7;
     // Record a visible subset for the moving tube-side overlay.
     if((j%2===0||j===cols-1)&&t%2===0)(g.userData.feedBends??=[]).push({z,u,diam,steps:bends});
     const pt=i=>[-1.829-u*Math.sin(i*Math.PI/bends),y+u*Math.cos(i*Math.PI/bends),z];
     for(let i=0;i<bends;i++)rod(color,pt(i),pt(i+1),diam*1.02)
    }
   }
   for(const x of [-1.486,-.388,.759,1.682])cyl(cast,x,y,0,2.516,.067,'x');
   b(tide,.04,2.381,0,4.286,.079,1.324);
   for(const f of [-1,1])b(blue,.04,2.568,f*.632,4.294,.334,.069);
   for(const x of [-2.062,2.062])b(black,x,y-1.311,0,.663,.12,2.371)
  }
 }
 if(open)openHeater();
 else if(k==='closed')closedHeater();
 else if(units.length>1)bank();
 else if(feed)feedMachine();
 else circulatingMachine()
}
if(isWaterEquipment(p)){waterEquipment();return}
