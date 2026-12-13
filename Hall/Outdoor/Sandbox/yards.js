function wagon(g,x,z,type,fill,detail=true){
 const {iron,zinc,black,ashClad,tide,safety,greyCast,joint,silver,plinth}=finishColors;
 const {b,c,rod}=civilKit(g);
 const col=[0x803d2d,0x73453b,0x47535b,tide,0x955034][type];
 const trim=type===3?zinc:iron;
 b(joint,x,1.44,z,14.64,.389,2.81);
 b(black,x,1.282,z,15.642,.278,.419);
 for(const end of [-1,1]){
  b(iron,x+end*7.11,3.13,z,.172,3.21,3.09);
  b(col,x+end*6.734,3.33,z,.21,3.82,2.836).rotation.z=-end*.376;
  b(black,x+end*7.553,1.3,z,.628,.362,.417);
  for(const side of [-1,1]){
   const a=x+end*5.132+side*.963;
   c(iron,a,.989,z,.213,2.32).rotation.x=Math.PI/2;
   for(const f of [-1,1]){
    c(joint,a,.994,z+f*.738,.916,.189).rotation.x=Math.PI/2;
    if(detail)c(zinc,a,.994,z+f*.816,.762,.081).rotation.x=Math.PI/2
   }
   b(iron,x+end*5.137,.92,z+side*.979,2.611,.435,.307)
  }
  const xx=x+end*7.327;
  if(detail){
   for(const z0 of [-1.09,-.5])c(iron,xx,3.133,z+z0,.075,3.781);
   for(let j=0;j<11;j++)b(zinc,xx,1.285+.348*j,z-.795,.079,.066,.63)
  }
 }
 for(const s of [-1,1]){
  b(col,x,3.255,z+s*1.454,14.32,3.403,.133);
  for(const y of [1.731,4.929])b(trim,x,y,z+s*1.476,14.56,.172,.175);
  const n=detail?14:5;
  for(let j=0;j<=n;j++)b(trim,x+(j/n-.5)*14.112,3.311,z+s*1.563,.104,3.25,.135);
  for(const k of [-1,1])b(0xecddad,x+k*5.691,2.14,z+1.561*s,.61,.143,.04);
  if(detail)for(let j=0;j<4;j++)b(0xd1b69a,x+4.524,3.682+j*.121,z+s*1.548,1.49-j*.148,.077,.059)
 }
 if(fill){
  b(0x292d30,x,4.63,z,13.96,.32,2.88);
  for(let j=0;j<6;j++)mesh(sphere,j%2?0x222528:0x292d30,x-5.62+j*2.23,4.733,z,3.21,1.27-(j%3)*.16,2.77,g)
 }else for(let j=0;j<6;j++)b(iron,x-5.2+j*2.1,4.46,z,.112,.15,2.813)
}
function siding(g,length,loaded,detail){
 const F=finishColors;
 const {b,c,rod}=civilKit(g);
 const n=Math.max(1,Math.floor(length/(detail?.64:1.18)));
 b(0x747470,0,.06,0,length,.24,4.46);
 b(0x626969,0,.166,0,length,.137,3.286);
 for(let j=0;j<n;j++)b(j%3===0?0x63584b:0x554939,length*((j+.5)/n-.5),.221,0,.249,.171,2.794);
 for(const s of [-1,1]){
  for(const [w,h,y,col] of [[.107,.176,.364,F.iron],[.161,.103,.483,F.silver]])b(col,0,y,s*.755,length,h,w);
  if(detail)for(let i=1;i<n;i+=3)b(F.iron,length*((i+.5)/n-.5),.343,s*.755,.17,.095,.582)
 }
 if(loaded){
  const count=Math.floor(length/15.714);
  for(let j=0;j<count;j++)wagon(g,(j-(count-1)*.5)*15.714,0,(j*17+6)%5,j%8!==7,detail&&j%2===0)
 }
}
function yardCar(root,x,z,angle,id,detail=true){
 const {iron,zinc,joint,black,ivory,tide,blue,gen,ashClad}=finishColors;
 const shell=[ivory,tide,0x7c3029,ashClad,blue,0xb2b9b6,0x173537,0x2e414c,0xe6e8df][id%9];
 const car=new T.Group();car.position.set(x,0,z);car.rotation.y=angle;root.add(car);
 const {b,c}=civilKit(car);const truck=id%4===3;
 b(black,0,.371,0,1.836,.305,4.56);
 b(shell,0,.727,0,1.91,.626,4.473);
 b(0x263740,0,1.186,truck?.182:-.099,1.718,.534,truck?1.72:2.73);
 b(shell,0,1.479,truck?.164:-.142,1.745,.121,truck?1.729:2.452);
 for(const s of [-1,1]){
  for(const f of [-1,1]){
   c(black,.913*s,.405,1.459*f,.68,.287).rotation.z=Math.PI/2;
   if(detail){
    c(zinc,1.059*s,.405,1.459*f,.402,.038).rotation.z=Math.PI/2;
    b(f>0?ivory:0xbd392c,.628*s,.741,2.241*f,.484,.18,.046)
   }
  }
  b(shell,.841*s,1.208,0,.082,.509,.124);
  b(0x365062,0,1.195,(truck?.897:1.478)*s+(truck?.182:-.099),1.611,.083,.779).rotation.x=s*.793
 }
 if(truck)b(iron,0,1.05,-1.48,1.72,.08,1.323);
 batch(car)
}


function yardPlant(g,x,z,size,kind,seed){
 // Three plant swatches are replaced by actual native woodland meshes.
 // The placement datum is grade. Native models are normalized to one metre.
 const foliage=[0x71bd42,0x71bd43,0x71bd44][kind];
 const brush=box(foliage,x,0,z,size,size,size,g);brush.rotation.y=seed()*Math.PI*2
}
function civilExtension(group,v,order){
 const {k,w,depth,x,z,length,along}=v,frame=new T.Group();group.add(frame);
 frame.position.set(x,order*.00053,z);
 const R=parcelSeed(x*13+z*17+order*71);
 const {b,c,rod,group:sub}=civilKit(frame),F=finishColors;
 const detail=length<230&&(model.sitePlan?.runs.length||0)<28;
 if(!along&&!v.pad)frame.rotation.y=Math.PI/2;
 if(k===7||k===8)siding(frame,length,k===8,detail);
 if(k===9){
  b(0x515961,0,.013,0,w,.131,depth);
  const across=w>depth,span=across?w:depth,run=across?depth:w;
  const lot=sub(0,.097,0,across?0:Math.PI/2),n=Math.floor((span-3)/2.931),rows=Math.floor(run/16.3);
  for(const side of [-1,1]){
   box(F.greyCast,0,.06,side*(run/2-.1),span,.14,.177,lot);
   box(F.greyCast,side*(span/2-.1),.06,0,.158,.14,run*.92,lot)
  }
  let vehicles=0;
  for(let j=0;j<rows;j++)for(const s of [-1,1]){
   const vz=16.3*(j-(rows-1)*.5)+s*5.25;
   for(let i=0;i<=n;i++){
    const ux=2.931*(i-n*.5);
    box(civLine,ux,.018,vz,.118,.024,5.31,lot);
    if(i===n)continue;
    box(civZinc,ux+1.465,.085,vz+2.37*s,1.86,.132,.214,lot);
    if(R()<.54&&vehicles<(detail?18:26)){
     yardCar(lot,ux+1.465,.01+vz,R()<.25?0:Math.PI,Math.floor(R()*15),detail);vehicles++
    }
   }
  }
  batch(lot)
 }
 if(k===10){
  b(0xb0b4ae,0,.021,0,w,.124,depth);
  const along=w>=depth,n=Math.min(8,Math.floor((along?w:depth)/7)),rows=Math.min(7,Math.floor((along?depth:w)/4.6));
  const rack=sub(0,.081,0,along?0:Math.PI/2);
  const stack=(x,z,j)=>{
   const y=j*2.595;
   const paint=[0x863c2c,0x27556a,0x62726c,0x8c4126,0x486269,0xbfa55c][Math.floor(R()*6)];
   box(paint,x,y+1.297,z,6.06,2.58,2.43,rack);
   box(F.iron,x,y+.068,z,6.062,.125,2.445,rack);
   box(paint,x,y+2.552,z,6.073,.08,2.452,rack);
   for(const s of [-1,1]){
    box(F.iron,x,y+1.35,z+s*1.225,5.729,2.185,.031,rack);
    box(paint,x,y+1.35,z+s*1.248,5.701,2.159,.023,rack);
    if(detail)for(let t=0;t<14;t++)box(paint,x-2.6+.4*t,y+1.354,z+s*1.281,.157,2.169,.048,rack);
    for(const sign of [-1,1])box(F.zinc,x+3.055*s,y+1.305,z+sign*.584,.055,2.265,.065,rack)
   }
  };
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
   const top=R()>.4?1+Math.floor(R()*3):0;
   for(let t=0;t<top;t++)stack((i-(n-1)*.5)*6.52,(j-(rows-1)*.5)*4.055,t)
  }
  batch(rack)
 }
 if(k===11){
  const n=Math.max(1,Math.round(length/3.63));
  for(const h of [.2,2.38])b(civZinc,0,h,0,length,.087,.079);
  for(let i=0;i<=n;i++){
   const x=length*(i/n-.5);
   b(F.zinc,x,1.266,0,.11,2.538,.11);
   if(i<n)for(const sign of [-1,1]){
    rod(F.iron,[x,sign>0?.2:2.38,0],[x+length/n,sign>0?2.38:.2,0],.035,false)
   }
  }
  for(let j=0;j<7;j++)b(F.iron,0,.36+j*.288,0,length,.019,.023)
 }
 if(k===12){
  let n=Math.max(1,Math.floor(length/8.33));
  for(let i=0;i<n;i++)yardPlant(frame,length*((i+.5)/n-.5),R()-.5,9+3.7*R(),0,R)
 }
 if(k===13){
  let step=Math.max(6.7,Math.sqrt(w*depth/500)),nx=Math.max(1,Math.floor(w/step)),nz=Math.max(1,Math.floor(depth/step));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
   const u=w*((i+.25+R()*.5)/nx-.5),v=depth*((j+.25+R()*.5)/nz-.5);
   const q=R(),type=q<.31?0:q<.78?1:2;
   yardPlant(frame,u,v,type===2?1.35+R()*2.67:7.7+R()*9.52,type,R)
  }
 }
 if(k===14)b(0x747470,0,.024,0,w,.106,depth);
 if(k===15){
  let n=Math.ceil(length/1.527);
  for(let i=0;i<n;i++)yardPlant(frame,length*((i+.5)/n-.5),0,1.61+.789*R(),2,R)
 }
 batch(frame)
}