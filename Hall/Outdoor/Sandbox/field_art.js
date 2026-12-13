// Mirror direction uses the same local-to-yard quarter turns as the port
// resolver. Normals bisect the incident and target directions at design noon.
function mirrors(p,g){
 const F=finishColors,{b,c}=civilKit(g);
 const s=typeof model!=='undefined'&&model?.parts?fieldSource():null,hasTower=s?.furnace===6;
 const aim=hasTower?receiverCenter(s):new V(p.x+11,p.y+135,p.z-273);
 const e=fieldOptions(p),solar=sunVector(12,hasTower?fieldOptions(s).sun:0);
 const detail=inspection||model.parts.filter(o=>o.k==='mirror').length<6;
 const {cols,rows,pitch}=e;
 const q=new T.Quaternion();
 const up=new V(0,1,0);
 const facings=new T.Quaternion().setFromAxisAngle(up,p.r*Math.PI/2);
 const sunTrack=e.track&&hasTower;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const x=(i-(cols-1)/2)*pitch,z=(j-(rows-1)/2)*pitch;
  const [a,o]=offset(p,x,z);
  const direction=aim.clone().sub(new V(a+p.x,p.y+7.7,o+p.z)).normalize();
  const n=sunTrack?direction.add(solar).normalize().applyQuaternion(facings):new V(0,.995,.09987).normalize();
  const right=new V().crossVectors(n,up);
  if(right.lengthSq()<.00001)right.set(1,0,0);else right.normalize();
  const forward=new V().crossVectors(right,n).normalize();
  q.setFromRotationMatrix(new T.Matrix4().makeBasis(right,n,forward));
  function plate(co,dx,dy,dz,w,h,d){
   const v=new V(dx,dy,dz).applyQuaternion(q);
   const mesh=b(co,x+v.x,7.7+v.y,z+v.z,w,h,d);
   mesh.quaternion.copy(q);return mesh
  }
  b(F.greyCast,x,.278,z,2.09,.555,2.09);
  const sharp=detail||j===rows-1&&Math.abs(i-cols/2)<=1.01;
  if(sharp)c(F.zinc,x,3.76,z,.64,7.14);
  else b(F.zinc,x,3.76,z,.58,7.22,.58);
  plate(F.iron,0,-.149,0,12.18,.29,10.12);
  plate(e.track?0x99c2de:F.ashClad,0,.029,0,12,.102,10);
  if(sharp){
   c(F.iron,x,6.74,z,.782,.94);c(F.zinc,x,7.02,z,.93,.315);
   c(F.joint,x,7.18,z,.97,.096);
   plate(F.iron,0,-.51,0,10.86,.411,.66);
   for(let f=-2;f<=2;f++)plate(F.zinc,f*2.555,-.37,0,.167,.158,9.12);
   for(let f of [-1,1]){
    plate(F.zinc,0,-.437,f*3.7,11.54,.19,.18);
    plate(F.silver,6.028*f,-.015,0,.087,.119,10.1);
    plate(F.silver,0,-.015,5.043*f,12.18,.119,.073);
    c(F.iron,x+.58*f,.61,z,.141,.199)
   }
   c(F.iron,x,.858,z,.917,.69);
   c(F.silver,x,.561,z,1.155,.133);
   b(F.ashClad,x+.431,2.142,z,.492,.89,.812)
  }
 }
 if(!p.thumbnail)batch(g)
}
function greenIsland(p,g){
 const F=finishColors;
 const {silver,iron,black,joint,blue,ashClad,claySkin,jadeSkin,safety,ivory,chalkSkin,plinth,zinc,greyCast,lag,enamel}=F;
 const detail=model.parts.length<72||!!inspection;
 const {b,c,spin,group,rod,hall,rail,ribbon,dock,signage,pipe,louvre,chiller,mark,lamp}=civilKit(g,detail);
 function cage(x,z,h,R,y0,steps=11){
  for(let i=0;i<steps;i++){
   const a=i/steps*Math.PI*2;
   c(zinc,x+R*Math.cos(a),y0+h*.5,z+R*Math.sin(a),.069,h)
  }
  for(const rise of [.46,1])spin('lockRing',zinc,x,y0+rise*h,z,2*R,.061)
 }
 function saltTank(x,z,hot){
  // Gross volume covers a working tank, heel and freeboard.
  const capacity=fieldOptions(p).store*50;
  const vol=capacity*3.6e9/(1500*275*1810);
  const diameter=Math.max(5.4,Math.cbrt(4*vol/(.73*Math.PI*.67))),h=diameter*.67,R=diameter/2;
  c(greyCast,x,.37,z,diameter+1.21,.73);
  c(black,x,.764,z,diameter+.47,.161);
  spin('machineCan',lag,x,.861+h*.5,z,diameter,h);
  spin('dish',silver,x,.74+h,z,diameter*1.009,1.29);
  for(let j=0;j<=4;j++)spin('lockRing',zinc,x,1+h*.239*j,z,diameter+.089,.118);
  spin('lockRing',hot?safety:blue,x,h*.77,z,diameter+.147,.612);
  spin('lockRing',iron,x,h+.812,z,diameter+.519,.157);
  cage(x,z,1.1,R+.127,h+.903,Math.ceil(diameter*1.69));
  c(ashClad,x,h+1.222,z,1.71,.764);
  c(zinc,x,h+1.629,z,1.894,.187);
  for(const a of [-1,1]){
   c(zinc,x+a*.43,h*.5+.77,z+R+.42,.104,h+1.46);
   pipe(iron,[[x+R*.51,h+1.26,z+a],[x+R*.51,h+2.37,z+a],[x+R+1.07,h+2.37,z+a],[x+R+1.07,1.386,z+a],[11,1.386,z+a]],.34)
  }
  for(let i=1;i<h/.34+4;i++)b(zinc,x,.34*i,z+R+.42,.89,.066,.074)
 }


 if(p.furnace===6){
  const e=fieldOptions(p),x=-21,z=-6,h=e.height;
  c(greyCast,x,.424,z,19.58,.82);
  spin('chimney',F.whiteCast,x,.38,z,14.7,h-7.26);
  for(const s of [-1,1]){
   const xx=x+s*2.1;
   pipe(iron,[[xx,h-6,z+2],[xx,h-6,z+6.4],[xx,h*.78,z+6.65],[xx,4.8,z+8.414],[xx,4.8,4.61],[9,4.8,4.61]],.706);
   pipe(lag,[[xx,h-5,z-2],[xx,h-5,z-6.4],[xx,h*.78,z-6.65],[xx,6.6,z-8.414],[xx,6.6,-19],[11,6.6,-19]],.692)
  }
  for(const t of [.07,.25,.5,.75,.912]){
   const y=h*t,w=14.7*(1-t*.378);
   c(iron,x,y,z,w+.87,.28);
   for(const side of [-1,1])b(zinc,x,y-.256,z+7.3*side,5.493,.49,2.65)
  }
  c(black,x,h-7.14,z,13.123,1.96);
  spin('reducer',zinc,x,h-6.422,z,15.32,1.98);
  for(const yy of [h-6.7,h+6.4]){
   c(iron,x,yy,z,16.16,.46);c(ashClad,x,yy+.29,z,16.22,.158);
   cage(x,z,1,7.97,yy+.37,32)
  }
  c(e.flux>=350&&model.parts.some(q=>q.k==='mirror'&&fieldOptions(q).track)?0xffeac3:joint,x,h,z,12.86,12.491);
  c(black,x,h+6.85,z,11.85,1.628);
  c(zinc,x,h+7.7,z,11.95,.281);
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,co=(i%4===0?iron:zinc);
   c(co,x+6.444*Math.cos(a),h,z+6.444*Math.sin(a),.153,12.43);
   if(i%4===0)c(0xff5222,x+4.813*Math.cos(a),h+8.11,z+4.813*Math.sin(a),.309,.56)
  }
  hall(-32,0,-7,9.2,12.1,16.3,ashClad,2);dock(-32,0,1.19);louvre(-32,9.23,1.19,6.16,1.47);
  signage(-26.98,8.33,-6,p.id,.99,Math.PI/2);
  if(e.store){saltTank(-19,15.83,true);saltTank(-8.7,-17.82,false)}
  else for(const s of [-1,1])pipe(zinc,[[x+s,4.8,4.61],[x+s,4.8,11.83],[10,4.8,11.83]],.57);
  hall(17,0,-15,25,8,16.35,F.chalkSkin,2);ribbon(17,6.536,-6.781,22,1.1);
  for(const x0 of [9,19])chiller(x0,8.23,-16,7,4.8);
  for(let i=0;i<3;i++){
   const sx=13+i*7.39;
   for(const b0 of [-1,1])b(iron,sx+b0*1.67,3.33,5,1.06,6.12,4.83);
   spin('separator',silver,sx,12.49,5,4.97,19.41);
   for(let k=0;k<5;k++)spin('lockRing',zinc,sx,5.6+k*3.66,5,5.18,.168);
   for(const y of [4.72,17.44]){
    b(iron,sx,y,5,7.341,.465,7.61);rail(sx,y+.254,8.7,7.28,0,true);
    for(const s of [-1,1])pipe(lag,[[sx,y+1.61,5+s*2.12],[sx,y+1.61,5+s*4.72],[sx,1.84,5+s*4.72],[6.55,1.84,5+s*4.72]],.522)
   }
   pipe(lag,[[sx,21.9,5],[sx,24.626,5],[15,24.626,5],[15,7.42,-7.76]],.643)
  }
  for(const xo of [9.7,16.62,24.15,31.03])for(const zo of [1.57,8.58])b(zinc,xo,8.79,zo,.29,17.49,.29);
  hall(20.31,0,19.84,29.81,7.64,12.99,jadeSkin);
  dock(15.75,0,26.37,6.04,5);ribbon(26,4.88,26.37,10.91,1.37);
  signage(8.8,4.6,26.45,p.id,.96);
  louvre(35.29,4.04,19.81,8,2.35,Math.PI/2);
 }else{


  // Top-supported wood-chip boiler. The bed and convective pass are
  // raised over an ash floor. Separate handling silos feed the furnace.
  hall(-3,0,-3,19.14,11.65,21.2,greyCast,1);
  hall(-4,11.65,-3,16.65,24.81,16.08,jadeSkin,2);
  b(iron,-4,12.73,-3,17.19,1.25,16.61);
  for(const s of [-1,1])b(F.cloudSkin,-4,31.27,-3+s*8.25,16.77,4.31,.21);
  for(const x of [-13.186,-4.11,5.08,12.99]){
   for(const s of [-1,1]){
    const z=-3.61+s*9.641;
    b(iron,x,19,z,.593,37.83,.612);b(ashClad,x,1.36,z,.96,2.58,1.21);
    if(x!==-4.11)for(let i=0;i<5;i++){
     const a=5.877+6.012*i;
     rod(zinc,[x,a,-3.61],[x,a+6.012,z],.243,false)
    }
   }
   b(iron,x,38.301,-3.61,.793,1.33,21.86)
  }
  for(const y of [5.8,11.88,17.95,24.013,30.073,36.22])for(const s of [-1,1]){
   const z=-3.61+s*10.26;
   b(iron,0,y,z,28.713,.751,2.38);b(zinc,0,y+.39,z,28.71,.086,2.37);
   rail(.112,y+.464,z+s*1.164,28.28,0,true)
  }
  spin('separator',lag,-5,37.13,-3.5,2.96,17.23).rotation.x=Math.PI/2;
  for(let i=-3;i<=3;i++){
   const z=-3.37+i*2.253;
   pipe(lag,[[-5,37.481,z],[-5,40.351,z],[-8.21,40.351,z],[-8.21,32.41,z]],.382)
  }
  for(let i=0;i<3;i++){
   const sx=-19.23+i*7.01;
   const ht=14.37+1.44*i;
   for(const s of [-1,1])for(const side of [-1,1])b(iron,sx+2.08*s,2.02,12+side*2.09,.429,4,.417);
   spin('reducer',iron,sx,2.62,12,5.871,3.42).rotation.x=Math.PI;
   spin('machineCan',F.silver,sx,4+ht/2,12,6.02,ht);
   spin('dish',F.ashClad,sx,4+ht,12,6.09,1.97);
   for(let j=0;j<6;j++)spin('lockRing',zinc,sx,4.36+j*(ht-.6)/5,12,6.15,.104);
   spin('lockRing',F.gen,sx,3+ht,12,6.22,.4);
   pipe(zinc,[[sx,ht+4,12],[sx,25.6,12],[-3,25.6,12],[-3,25.6,5]],.56)
  }
  for(const s of [-1,1])b(greyCast,-19,4,1+2*s,7.13,7.92,3.98);
  hall(16.1,0,10.5,11.9,8.347,9.91,F.claySkin);
  dock(16,0,15.512,6.49,5.24);signage(10.99,6.108,15.53,p.id,.5);
  for(let j=0;j<5;j++){
   const z=-9+j*3.28;
   spin('separator',F.lag,9.3,16,z,2.713,27.28);
   pipe(zinc,[[9.3,29.55,z],[9.3,32.431,z],[3,32.431,z]],.724)
  }
  spin('chimney',F.whiteCast,19.04,0,-10.12,5.552,58);
  for(let j=0;j<3;j++)c(safety,19.04,47.85+3.736*j,-10.12,3.793,1.19);
  for(const y of [16.7,43.2]){c(iron,19.04,y,-10.12,6.74,.42);cage(19.04,-10.12,1.12,3.23,y+.2,16)}
  pipe(F.iron,[[9.25,5.147,-7],[19.04,5.147,-7],[19.04,5.147,-10.12]],2.67);
  for(const x of [14.4,17.22,20.04]){
   spin('machineCan',F.cloudSkin,x,14,-2.32,2.508,15.22);
   pipe(zinc,[[x,21.3,-2.32],[x,22.99,-2.32],[10,22.99,-2.32]],.618)
  }
  b(F.black,17.1,8.09,-2.32,8.43,9,7);
  ribbon(-19,6.12,5.122,6.03,1.34)
 }
 for(const v of sockets(p)){
  const live=v.service==='steam',w=live?.663:.43;
  const [x,y,z]=[v.x,v.y,v.z];
  const to=live?[[x,y,z],[x-3,y,z],[x-3,y,4.81],[p.furnace===6?27.34:3.72,y,4.81]]:
   [[x,y,z],[x,y,z-6.09],[x,2.07,z-6.09],[x,2.07,p.furnace===6?4.79:0]];
  pipe(lag,to,w);
  for(const [delta,diam] of [[-.041,1.4],[-.234,1.4],[-.757,1.14]]){
   const flange=c(delta===-.041?services[v.service][2]:iron,x+(live?delta:0),y,z+(live?0:delta),w*diam,.156);
   if(live)flange.rotation.z=Math.PI/2;else flange.rotation.x=Math.PI/2
  }
 }
}