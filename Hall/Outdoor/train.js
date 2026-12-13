// Shared machine-shop geometry. Axial X follows the rotor. Y is height above deck.
const machineMeshes=new Map();
function section(name){
 if(!machineMeshes.has(name)){
  const [id,sides,points]=machineSections[name],g=new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),sides);
  g.userData.turned=id;machineMeshes.set(name,g)
 }
 return machineMeshes.get(name)
}
function isWaterEquipment(p){return ['cw','pump','open','closed'].includes(p.k)}
function sampleRows(k){return k==="lp"?5:k==="ip"?6:7}
function waterSectionLabel(p){
 if(p.bank?.units.length>1)return '';
 return ({hp:'Blade rows',ip:'Blade rows',lp:'Blade rows',gen:'Rotor & stator',cond:'Tube banks',rh:'Reheat coils',pump:'Impeller stack',cw:'Impeller',open:'Spray & trays',closed:'U-tube bundle'})[p.k]||''
}
function plantEquipment(p,g){
 const [w,d]=dims(p),k=p.k,F=finishColors,lp=k==='lp',ip=k==='ip',generator=k==='gen';
 const {enamel,lip,deep,lag,zinc,silver,black,iron:cast,joint,gen,ocher,ivory,blue,tide,bronze,tube,safety,rubber,plinth}=F;
 const detailed=model.parts.length<65,full=model.parts.length<32;
 const b=(...args)=>box(...args,g),rod=(co,a,z,r)=>beam(g,co,a,z,r,true);
 function orient(t,axis){
  if(axis==='x')t.rotation.z=-Math.PI/2;
  if(axis==='z')t.rotation.x=Math.PI/2;
  if(axis==='-z')t.rotation.x=-Math.PI/2;
  if(axis==='-x')t.rotation.z=Math.PI/2;
  return t
 }
 const cyl=(co,x,y,z,diam,len,axis)=>orient(cy(co,x,y,z,diam,len,g),axis);
 const turn=(name,co,x,y,z,diam=1,len=1,axis='x')=>orient(mesh(section(name),co,x,y,z,diam,len,diam,g),axis);
 const band=(co,x,y,z,diam,len,axis='x')=>turn('band',co,x,y,z,diam,len,axis);
 const nut=(x,y,z,s,axis='y',co=silver)=>turn('nut',co,x,y,z,s,s*.75,axis);
 function circle(x,y,z,r,count,s,axis='x',co=silver){
  if(!detailed)return;
  for(let i=0;i<count;i++){
   const a=(i+.5)*2*Math.PI/count,u=r*Math.cos(a),v=r*Math.sin(a);
   nut(x+(axis==='x'?0:u),y+(axis==='y'?0:axis==='x'?u:v),z+(axis==='z'?0:v),s,axis,co)
  }
 }
 function line(co,diam,...points){
  for(let j=1;j<points.length;j++){
   rod(co,points[j-1],points[j],diam);
   if(j<points.length-1)mesh(sphere,co,...points[j],diam,diam,diam,g)
  }
 }
 function gauge(x,y,z,diam=.36){
  if(!detailed)return;
  cyl(bronze,x,y-.23,z,.05,.45);
  cyl(black,x,y,z,diam,.15,'z');cyl(silver,x,y,z+.08,diam*.94,.035,'z');
  cyl(ivory,x,y,z+.103,diam*.83,.016,'z');
  rod(safety,[x,y,z+.12],[x+diam*.16,y+diam*.27,z+.12],.022);
  cyl(joint,x,y,z+.126,.044,.015,'z');
  if(full)for(let i=0;i<9;i++){
   const a=(i-4)*.56;rod(black,[x+diam*.32*Math.sin(a),y+diam*.32*Math.cos(a),z+.12],[x+diam*.39*Math.sin(a),y+diam*.39*Math.cos(a),z+.12],.013)
  }
 }
 function badge(x,y,z,len=.67){
  b(silver,x,y,z,len,.32,.04);b(black,x,y,z+.024,len-.034,.281,.02);
  for(const [a,l] of [[.076,.76],[0,.51],[-.066,.63]])b(ice,x-(.76-l)*len/2,y+a,z+.039,l*len,a===.076?.042:.021,.009)
 }
 function handle(x,y,z,r){
  turn('wheel',safety,x,y,z,r,r,'z');cyl(black,x,y,z-.1,.06,.29,'z');
  for(const sign of [-1,1])rod(safety,[x-r*.31,y+sign*r*.31,z],[x+r*.31,y-sign*r*.31,z],r*.055)
 }
 function bearing(x,r,co){
  b(black,x,.46,0,.99,.32,2.55);b(co,x,1.69,0,.84,2.23,1.55);
  b(cast,x,2.54,0,.99,.29,1.94);
  b(co,x,3.24,0,.88,1.36,r*1.75);
  cyl(co,x,4,0,r*2,.93,'x');b(co,x,4,0,1.01,.165,2*r+.3);
  for(const a of [-1,1]){
   cyl(black,x+a*.48,4,0,1.17,.1,'x');
   cyl(silver,x+a*.55,4,0,1,.105,'x');
   for(const j of [-.28,.28])nut(x+j,4.12,a*(r+.025),.135)
  }
  if(detailed){
   cyl(silver,x,4+r+.05,0,.27,.15);cyl(black,x,4+r+.155,0,.32,.1);
   cyl(black,x,3.18,r*.87,.36,.09,'z');cyl(bronze,x,3.18,r*.87+.06,.23,.04,'z');
   line(bronze,.072,[x,3.18,r*.94],[x,3.18,r+.32],[x,.7,r+.32],[x,.7,1.18])
  }
 }
 const shaftPart=o=>moving(o,p,0,1,[0,4,0]);
 function supports(){
  for(const a of [-1,1]){
   b(plinth,0,.16,a*(d/2-.57),w-.24,.32,.91);
   b(black,0,.37,a*(d/2-.57),w-.12,.17,.93);
   b(cast,0,.53,a*(d/2-.57),w-.38,.17,.77);
   for(const j of [-1,1]){
    const x=j*(w/2-1.15);
    b(cast,x,.27,0,1.72,.47,d-.52);
    if(detailed)for(const u of [-.53,.53])nut(x+u,.68,a*(d/2-.54),.18)
   }
  }
  shaftPart(cyl(silver,0,4,0,.68,w,'x'));
  for(const a of [-1,1]){
   const x=a*(w/2-.88);
   if(!generator||a<0)bearing(x,.79,generator?ocher:deep);
   if(generator&&a>0)continue;
   shaftPart(cyl(cast,a*(w/2-.19),4,0,.89,.24,'x'));
   shaftPart(cyl(silver,a*(w/2-.055),4,0,1.05,.11,'x'));
   const start=g.children.length;
   circle(a*(w/2+.015),4,0,.428,10,.076);
   g.children.slice(start).forEach(shaftPart);
   shaftPart(b(safety,a*(w/2-.127),4.48,0,.24,.124,.158));
   shaftPart(b(black,a*(w/2-.127),3.52,0,.24,.124,.158))
  }
 }
 function valveChest(){
  const x=-2.1;
  // Steam chest with a pair of governor actuators beside the admission neck.
  cyl(deep,x,5.96,0,1.36,1.38);turn('reducer',cast,x,6.67,0,1.36,.74,'y');
  cyl(silver,x,7,0,1.16,.13);cyl(black,x,7.09,0,.76,.07);
  circle(x,7.089,0,.502,12,.078,'y');
  for(const a of [-1,1]){
   const z=a*1.21;
   cyl(enamel,x,5.61,z*.66,.76,1.8,'z');
   cyl(deep,x,5.69,z,.81,.93);
   for(const y of [5.41,6.06])cyl(zinc,x,y,z,.98,.106);
   cyl(silver,x,6.39,z,.2,.57);cyl(black,x,6.75,z,.52,.52);
   cyl(ocher,x,6.99,z,.56,.085);
   if(detailed){
    for(const u of [-.26,.26])cyl(cast,x+u,6.36,z,.07,.57);
    circle(x,6.14,z,.419,8,.073,'y')
   }
  }
 }
 function turbine(){
  const body=ip?'ip':'hp',base=ip?2.02:1.56,max=ip?2.54:2.05;
  // The turned body and its split line share a radius at each axial station.
  turn(body,enamel,0,4,0);
  for(const a of [-1,1]){
   for(const [x,l,r] of [[-2,2.42,base],[1.09,3.96,max]]){
    const z=a*(r+.075);
    b(deep,x,4,z,l,.39,.48);b(joint,x,4,z,l+.02,.038,.504);
    b(lip,x,4.19,z,l,.066,.53);
    if(detailed)for(let j=0;j<Math.floor(l/.28);j++){
     const u=x-l/2+.15+j*.28;
     nut(u,4.3,z,.176,'y',cast);
     if(full)cyl(silver,u,4.39,z,.09,.068)
    }
   }
   const pts=[[-2.58,base],[-1.5,base],[.22,max],[1.8,max]];
   for(const [x,r] of pts){
    b(cast,x,1.48,a*(r-.21),.46,1.82,.76);
    b(deep,x,2.83,a*(r-.19),.43,1.96,.61);
    b(zinc,x,2.18,a*(r-.19),.58,.18,.88);
    b(lip,x,3.48,a*(r+.083),.185,.85,.17)
   }
   line(silver,.094,[-3.7,1.37,a*1.04],[-3.7,1.37,a*(max+.42)],[3.61,1.37,a*(max+.42)],[3.61,1.37,a*1.1]);
   line(bronze,.063,[-3.36,1.07,a*1.03],[-3.36,1.07,a*(max+.42)],[3.35,1.07,a*(max+.42)],[3.35,1.07,a*1.1]);
   for(const x of [-2.67,0,2.7])b(cast,x,.98,a*(max+.42),.088,.95,.18)
  }
  for(const [x,r] of [[-2.38,base],[-1.47,base],[.31,max],[1.08,max],[1.91,max]]){
   band(lip,x,4,0,2*r+.18,.154);
   band(deep,x-.082,4,0,2*r+.08,.052)
  }
  for(const x of [-3.17,3.14])cyl(deep,x,4,0,2.03,.29,'x');
  for(const x of [.34,1.86])for(const a of [-1,1]){
   const y=4+max*.88,z=a*max*.51;
   b(deep,x,y,z,.32,.28,.42);turn('wheel',cast,x,y+.21,z,.404,.82,'z')
  }
  valveChest();
  if(ip){
   cyl(deep,2.1,6.21,0,1.64,1.4);
   cyl(zinc,2.1,6.95,0,1.59,.8);cyl(silver,2.1,7.27,0,1.99,.17);
   circle(2.1,7.39,0,.864,16,.108,'y')
  }else{
   cyl(deep,2.12,3.5,-2.49,1.09,1.8,'z');cyl(zinc,2.12,3.5,-3.3,1.37,.16,'z')
  }
  const z=d/2;
  cyl(deep,1.08,3.46,z-.88,.55,1.74,'z');cyl(zinc,1.08,3.46,z-.1,.77,.155,'z');
  cyl(joint,1.08,3.46,z,.42,.056,'z');circle(1.08,3.46,z+.015,.323,8,.077,'z');
  badge(-1.88,3.39,base+.035);gauge(-2.81,1.83,max+.42)
 }
 function exhaust(){
  for(const a of [-1,1]){
   // Opposed exhaust hoods expand from the central admission casing.
   turn('hood',lag,0,4,0,1,1,a>0?'x':'-x');
   for(const x of [2.2,2.78,3.35])band(x===2.78?zinc:cast,x*a,4,0,6.84,.077);
   band(cast,a*4.19,4,0,3.52,.157);
   cyl(zinc,4.23*a,4,0,2.66,.14,'x');circle(4.32*a,4,0,1.18,20,.134);
   b(deep,a*2.09,2.02,0,4.18,3.79,6.79);
   b(enamel,a*2.05,3.93,0,4.14,.275,7.26);
   for(const sign of [-1,1]){
    for(let i=0;i<5;i++){
     const x=a*(i*.821+.39);
     b(lip,x,2.11,sign*3.43,.139,3.53,.16);
     if(detailed)for(const dx of [-.19,.19])nut(x+dx,4.143,sign*3.505,.132)
    }
    b(cast,a*2.01,1,sign*3.42,4.05,.16,.23);
    b(zinc,a*2.63,3.98,sign*3.65,1.47,.098,.126);
    if(detailed)for(const t of [.54,1.06]){
     const y=4+3.39*Math.cos(t),z=sign*3.39*Math.sin(t);
     rod(zinc,[a*2.13,y,z],[a*3.47,y,z],.041)
    }
    cyl(tide,a*2.48,2.47,sign*3.449,1.27,.21,'z');
    cyl(zinc,a*2.48,2.47,sign*3.58,1.06,.09,'z');
    circle(a*2.48,2.47,sign*3.59,.57,12,.102,'z');
    b(cast,a*2.48,2.47,sign*3.68,.51,.09,.12)
   }
   for(const x of [2.14,3.39]){
    const y=7.39;
    b(cast,a*x,y,0,.25,.15,.45);turn('wheel',cast,a*x,y+.2,0,.42,1,'z')
   }
  }
  cyl(enamel,0,4,0,4.07,1.74,'x');
  for(const x of [-.76,.76])band(lip,x,4,0,4.33,.18);
  turn('reducer',deep,0,6.38,0,2.62,2.05,'y');
  cyl(lag,0,7.64,0,1.53,.95);cyl(cast,0,7.97,0,2.05,.192);
  circle(0,8.107,0,.906,16,.129,'y');
  cyl(black,1.08,3.46,3.7,.46,.61,'z');cyl(silver,1.08,3.46,3.91,.7,.14,'z');
  if(p.y>=12)b(zinc,0,.12,0,7.47,.24,6.34);
  else {cyl(cast,0,2.5,-3.62,3.38,.76,'z');cyl(zinc,0,2.5,-3.89,3.76,.18,'z')}
  badge(-.07,2.69,3.44,.99)
 }

 function alternator(){
  turn('stator',ivory,0,4,0);
  for(const sign of [-1,1]){
   const a=sign;
   // End shields, retaining rings, and the bearing oil housing.
   band(ocher,a*3.49,4,0,5.18,.29);
   band(gen,a*3.44,4,0,5.23,.16);
   cyl(gen,a*4.14,4,0,3.63,.28,'x');cyl(black,a*4.3,4,0,2.59,.15,'x');
   turn('dish',zinc,a*4.46,4,0,2.31,.47,a>0?'x':'-x');
   circle(a*4.315,4,0,1.626,24,.127);
   for(const x of [-2.72,2.72]){
    b(black,x,.57,a*1.87,1.44,.31,2.33);
    b(gen,x,1.36,a*1.62,1.14,1.46,1.75);
    b(ocher,x,.81,a*1.66,1.37,.19,2.12);
    for(const offset of [-.41,.41]){
     nut(x+offset,.967,a*2.55,.189,'y',cast);
     b(ocher,x+offset,1.55,a*2.35,.115,1.38,.66)
    }
   }
   // Removable cooler assemblies with replaceable fin packs and separate headers.
   b(cast,0,5.67,a*2.11,6.69,2.04,1.18);
   for(const x of [-2.14,0,2.14]){
    b(ivory,x,5.71,a*2.49,2.09,2.02,.77);
    b(joint,x,5.78,a*2.892,1.83,1.51,.07);
    for(let i=0;i<13;i++)b(i%3?zinc:cast,x,5.115+i*.111,a*2.927,1.77,.043,.132).rotation.x=a*.22;
    for(const dx of [-.88,0,.88])b(iron,x+dx,5.77,a*2.98,.047,1.48,.082);
    b(gen,x,6.75,a*2.42,2.04,.099,1.15);
    for(const dx of [-.78,.78])turn('wheel',cast,x+dx,6.85,a*2.46,.28,.58,'z')
   }
   for(const y of [4.51,4.87]){
    cyl(ocher,0,y,a*3.08,.247,7.42,'x');
    for(const x of [-3.3,-1.08,1.08,3.3])cyl(silver,x,y,a*3.08,.34,.088,'x')
   }
   for(const x of [-2.93,-.77,.77,2.93]){
    b(black,x,4.68,a*2.92,.115,.71,.57);
    cyl(gen,x,4.9,a*2.95,.193,.38,'z')
   }
   line(zinc,.235,[-3.63,4.53,a*3.07],[-3.63,2.31,a*3.07],[-2.74,2.31,a*3.07],[-2.74,2.31,a*1.72]);
   line(zinc,.235,[3.63,4.88,a*3.08],[3.63,2.78,a*3.08],[2.83,2.78,a*3.08],[2.83,2.78,a*1.61]);
   b(gen,0,3.36,a*2.49,5.21,1.29,.54);b(ocher,0,3.36,a*2.77,5.03,1.14,.063);
   for(const x of [-1.62,0,1.62]){
    b(gen,x,3.36,a*2.82,1.55,1.048,.089);
    for(const u of [-.62,.62])for(const dh of [-.39,.39])nut(x+u,3.36+dh,a*2.90,.091,'z',cast)
   }
  }
  for(const x of [-2.37,-1.18,0,1.18,2.37])band(zinc,x,4,0,5.044,.061);
  b(gen,0,6.43,0,5.24,.44,1.61);b(ivory,0,6.7,0,5.02,.15,1.43);
  // Three insulated terminal bushings and a cable trunk below the stator.
  b(black,0,.59,0,4.04,.82,2.84);
  for(const u of [-1.34,0,1.34]){
   cyl(bronze,u,1.37,0,.28,1.51);
   for(let t=0;t<6;t++)cyl(rubber,u,1.08+t*.143,0,.636,.081)
  }
  cyl(gen,5,4,0,2.1,1.31,'x');
  for(let i=0;i<7;i++)band(ocher,4.645+.127*i,4,0,2.194,.069);
  turn('dish',ocher,5.56,4,0,2.14,.398);
  cyl(cast,5.74,4,0,.907,.106,'x');circle(5.81,4,0,.366,10,.086);
  b(black,5,1.62,0,.87,2.3,1.7);b(ocher,5,2.78,0,1.05,.46,1.84);
  badge(0,3.36,2.894,.97);gauge(-3.63,3.27,3.09)
 }
 const sectionOpen=inspection?.id===p.id&&inspection.section;
 function condenser(){
  // Structural skids straddle a recessed hotwell. Panels and ribs are outside the tube clearance.
  for(const a of [-1,1]){
   for(const sign of [-1,1]){
    const x=a*4.25,z=sign*3.59;
    b(plinth,x,.47,z,1.42,.88,1.37);b(black,x,1,z,1.28,.15,1.2);
    b(cast,x,1.49,z,.87,.9,.78);
    b(tide,x,1.84,z,1.24,.19,1.27);
    for(const u of [-.46,.46])nut(x+u,1.1,z,.122)
   }
   b(tide,0,1.96,3.82*a,10.22,.27,.66);
   b(cast,0,.49,2.58*a,10.09,.22,.28)
  }
  b(blue,0,1.25,0,9.94,1.49,5.28);
  for(const sign of [-1,1]){
   for(let i=-4;i<=4;i++)b(tide,i,1.19,sign*2.67,.067,1.24,.15);
   b(tide,0,1.13,sign*2.66,9.95,.09,.11)
  }
  cyl(tide,-5.88,1.35,0,.85,1.92,'x');
  b(blue,-5.86,1.36,0,1.82,.96,4.17);
  for(const v of sockets(p))if(v.service==='water'){
   cyl(blue,-6.49,v.y,v.z,.56,.94,'x');cyl(zinc,-6.93,v.y,v.z,.82,.12,'x');
   circle(-7.01,v.y,v.z,.344,8,.077)
  }
  // Horizontal shell with stiffened inspection sides, sloping transition and expansion joint.
  if(!cutShell&&!sectionOpen){
   b(zinc,0,4.486,0,9.89,4.99,8.068);
   for(const sign of [-1,1]){
    for(const y of [2.1,3.37,5.67,6.9]){
     b(cast,0,y,sign*4.135,9.98,.091,.21);
     b(zinc,0,y,sign*4.23,9.97,.142,.048)
    }
    for(let j=-3;j<=3;j++){
     const x=j*1.327;
     b(cast,x,4.49,sign*4.147,.081,5.02,.235);
     b(lag,x,4.49,sign*4.276,.153,5.04,.049)
    }
    for(const x of [-2,2]){
     cyl(tide,x,4.51,sign*4.113,1.143,.16,'z');
     cyl(blue,x,4.51,sign*4.213,1.023,.111,'z');
     circle(x,4.51,sign*4.275,.468,12,.077,'z');
     b(black,x,4.51,sign*4.35,.557,.073,.138)
    }
    line(zinc,.14,[-4.81,6.39,sign*4.41],[4.82,6.39,sign*4.41],[4.82,3.05,sign*4.41]);
    for(const x of [-3.19,-.71,.71,3.19])b(tide,x,6.39,sign*4.22,.14,.32,.49)
   }
   b(blue,0,7,0,9.99,.21,8.4);
   b(cast,0,8.43,0,7.83,3.03,5.99);
   for(const sign of [-1,1]){
    // Each transition wall runs from a wide top tube sheet to the narrower neck.
    b(lag,0,8.42,sign*3.5,9.62,2.97,.137).rotation.x=-sign*.349;
    b(lag,sign*4.37,8.42,0,.148,2.98,6.94).rotation.z=sign*.31;
    for(let j=-3;j<=3;j++)beam(g,cast,[j*1.387,7.04,sign*4.094],[j*1.102,9.87,sign*3.085],.126);
    for(let j=-2;j<=2;j++)beam(g,cast,[4.89*sign,7.06,j*1.46],[4.006*sign,9.9,j*1.28],.105)
   }
   b(black,0,9.84,0,8.25,.236,6.48);b(rubber,0,10.41,0,7.18,1.06,5.55);
   for(let i=0;i<6;i++)b(i===5?blue:zinc,0,10.01+i*.181,0,7.61,.092,5.86);
   for(const sign of [-1,1])for(let i=-3;i<=3;i++)cyl(silver,i,10.42,sign*3,.057,1.07)
  }else{
   // A reduced count of representative tubes keeps the cutaway interactive.
   b(black,0,1.97,0,10.01,.1,7.75);
   for(const x of [-4.87,-3.1,-1.05,1.05,3.1,4.87]){
    b(Math.abs(x)>4?bronze:cast,x,4.39,0,.113,4.42,7.57);
    for(const z of [-3.69,3.69])b(zinc,x,4.43,z,.2,4.59,.117)
   }
   for(const a of [-1,1]){
    const rows=detailed?16:8,cols=detailed?12:7;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
     if((j===0||j===rows-1)&&(i===0||i===cols-1))continue;
     const z=a*(.38+3*(i+.5*(j%2))/cols);
     const height=2.51+j*3.7/(rows-1),diam=detailed?.139:.227;
     const tubeMesh=cyl(a>0?tube:bronze,0,height,z,diam,9.85,'x');
     if(!airOnly11(model)&&((i===cols-1&&j%3===1)||(j===rows-1&&i%3===1))){
      tubeMesh.userData.pickOnly=true;
      const paths=g.userData.cwPaths??=[];
      paths.push([services[a>0?'cool':'warm'][2],diam,new V(4.925*a,height,z),new V(-4.925*a,height,z)])
     }
    }
   }
  }
  for(const a of [-1,1]){
   // Split inlet and return water boxes. Inspection covers and studs are separate geometry.
   b(tide,a*5.019,4.45,0,.245,5.31,8.47);
   b(joint,a*5.168,4.45,0,.083,5.16,8.36);
   b(blue,a*5.745,4.45,0,1.12,4.87,8.01);
   for(const z of [-3.89,0,3.89])b(tide,a*5.792,4.45,z,1.22,5.06,.165);
   for(const y of [2.05,6.85])b(tide,a*5.78,y,0,1.21,.201,8.11);
   for(const z of [-2,2]){
    const ax=a>0?'x':'-x';
    turn('dish',blue,6.461*a,4.36,z,3.831,.567,ax);
    band(tide,6.318*a,4.36,z,3.991,.26);
    circle(6.48*a,4.36,z,1.914,26,.117);
    const nozzle=a>0&&sockets(p).some(v=>v.service==='cool'||v.service==='warm');
    if(nozzle){
     cyl(tide,a*6.73,4.2,z,2.173,.495,'x');cyl(zinc,6.92*a,4.2,z,2.496,.144,'x');
     circle(7.033*a,4.2,z,1.166,20,.1)
    }else{
     cyl(cast,a*6.79,4.41,z,1.431,.23,'x');cyl(blue,a*6.93,4.41,z,1.303,.087,'x');
     circle(6.997*a,4.41,z,.58,14,.088);b(zinc,a*7.014,4.41,z,.118,.107,.721)
    }
   }
   for(const sign of [-1,1]){
    const z=sign*4.03;
    for(const y of [2.88,3.83,5.99])b(tide,a*5.75,y,z,1.13,.12,.152);
    if(detailed)for(let i=0;i<17;i++)nut(a*5.192,2.09+i*.294,sign*4.132,.113,'x')
   }
   line(tide,.165,[a*5.65,6.92,2.12],[a*5.65,7.54,2.12],[a*5.65,7.54,-2.12],[a*5.65,6.92,-2.12]);
   if(detailed){
    line(bronze,.091,[a*5.7,2.28,4.08],[a*5.7,2.28,4.33],[a*5.7,6.66,4.33],[a*5.7,6.66,4.08]);
    handle(a*5.7,3.33,4.47,.449);gauge(a*5.7,5.74,4.349,.449)
   }
  }
  if(!cutShell&&!sectionOpen)badge(.66,4.481,4.086,.84)
 }
 if(!sectionOpen)serviceWork(p,g);
 /*WATER_EQUIPMENT*/
 if(k==='cond'){condenser();return}
 supports();
 if(sectionOpen){rotorDisplay(p,g);return}
 if(generator)alternator();else if(lp)exhaust();else turbine()
}
