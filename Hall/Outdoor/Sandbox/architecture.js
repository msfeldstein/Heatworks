// Civil architecture is in metres. Roof equipment, lintels, parapets and
// working floors are distinct geometry with physical depth and self-shadow.
function civilKit(owner,detail=true){
 const F=finishColors;
 const {silver,zinc,joint,plinth,black,iron,roofSkin,felt,ivory,safety,lag,castBay,greyCast,darkClad,ashClad}=F;
 const lamp=0xfaf2d9,glass=0x315064,mark=0xe6ac3d;
 const group=(x=0,y=0,z=0,yaw=0,parent=owner)=>{
  const g=new T.Group();g.position.set(x,y,z);g.rotation.y=yaw;parent.add(g);return g
 };
 const b=(...a)=>box(...a,owner);
 const c=(...a)=>cy(...a,owner);
 const rod=(co,a,d,t=.08,round=true)=>Math.abs(a[0]-d[0])+Math.abs(a[1]-d[1])+Math.abs(a[2]-d[2])>.0001?beam(owner,co,a,d,t,round):null;
 const spin=(shape,color,x,y,z,d,h)=>mesh(section(shape),color,x,y,z,d,h,d,owner);
 function rail(x,y,z,len,angle=0,gold=false,height=1.15){
  const frame=group(x,y,z,angle),col=gold?mark:zinc;
  box(iron,0,.085,0,len,.17,.091,frame);
  for(const dy of [.49,height])box(col,0,dy,0,len,.058,.06,frame);
  const count=Math.ceil(len/1.82);
  for(let j=0;j<=count;j++)box(col,len*(j/count-.5),height/2,0,.058,height,.058,frame)
 }
 function letter(frame,col,num,x,y,z,scale=1){
  const mask=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][num%10];
  for(const [k,a,h,f] of [['a',0,1,1],['b',.53,.5,0],['c',.53,-.5,0],['d',0,-1,1],['e',-.53,-.5,0],['f',-.53,.5,0],['g',0,0,1]]){
   if(mask.includes(k))box(col,x+a*scale,y+h*scale,z,(f?1.12:.172)*scale,(f?.176:1)*scale,.052,frame)
  }
 }
 function signage(x,y,z,n,scale=1,yaw=0){
  const r=group(x,y,z,yaw);
  box(black,0,0,0,4.4*scale,3.27*scale,.15,r);
  box(mark,-1.96*scale,0,.097,.47*scale,3.25*scale,.075,r);
  for(const t of [-1,1])box(zinc,0,t*1.62*scale,.083,4.4*scale,.073,.083,r);
  letter(r,ivory,Math.floor(n/10),-.55*scale,0,.116,scale);
  letter(r,ivory,n,.97*scale,0,.116,scale);
  box(zinc,0,1.87*scale,.39,2.18*scale,.165,.77,r);box(lamp,0,1.79*scale,.69,2.12*scale,.056,.14,r)
 }
 function dock(x,y,z,w=5.6,h=6.5,yaw=0){
  const r=group(x,y,z,yaw),part=(...a)=>box(...a,r);
  part(greyCast,0,h*.5,.13,w+.75,h+.64,.42);
  part(joint,0,h*.5,.372,w+.16,h+.12,.096);
  part(ashClad,0,h*.5,.434,w,h,.083);
  if(detail)for(let a=.23;a<h;a+=.23)part(iron,0,a,.498,w,.031,.057);
  for(const f of [-1,1]){
   part(black,(w*.5+.08)*f,h/2,.49,.15,h,.28);
   part(mark,(w*.5+.074)*f,.88,.651,.15,1.76,.08);
   for(const j of [0,1,2,3])part(joint,(w*.5+.074)*f,.21+j*.44,.7,.156,.19,.059);
   cy(mark,(w*.5+.57)*f,.64,1.06,.16,1.27,r);
   cy(black,(w*.5+.57)*f,1.12,1.06,.164,.145,r);
   part(glass,.233*w*f,h*.46,.507,.28*w,.57,.041);
   for(let j=-1;j<2;j++)part(zinc,.233*w*f+w*j*.099,h*.46,.54,.035,.57,.056);
   beam(r,iron,[f*w*.45,h+1.53,0],[f*w*.45,h+.51,1.42],.074)
  }
  part(iron,0,h+.46,.86,w+1.12,.16,1.77);
  part(lamp,0,h+.35,1.41,w*.5,.096,.16)
 }
 function louvre(x,y,z,w,h,yaw=0){
  const r=group(x,y,z,yaw);
  box(iron,0,0,.058,w+.2,h+.2,.19,r);
  box(joint,0,0,.17,w,h,.079,r);
  if(detail)for(let j=-h*.5+.11;j<h*.5;j+=.22)box(zinc,0,j,.245,w,.054,.235,r).rotation.x=.41;
  for(const side of [-.5,0,.5])box(ashClad,w*side,0,.32,.084,h,.112,r)
 }
 function ribbon(x,y,z,w,h=1.42,yaw=0){
  const r=group(x,y,z,yaw);box(joint,0,0,.089,w+.18,h+.29,.16,r);
  box(iron,0,-h*.5-.14,.194,w+.38,.16,.46,r);
  const n=Math.max(1,Math.round(w/1.73)),pitch=w/n;
  for(let j=0;j<n;j++){
   const dx=(j+.5)*pitch-w*.5;
   box((j*17+n)%15===1?lamp:(j+n)%4===0?0x4e6873:glass,dx,0,.189,pitch-.122,h,.082,r);
   if(detail)box(black,dx+pitch*.5,0,.245,.088,h+.22,.174,r)
  }
  box(iron,0,h*.13,.26,w,.059,.084,r)
 }
 function downpipes(x,y,z,w,h,yaw=0){
  const r=group(x,y,z,yaw);
  for(const a of [-1,1]){
   const dx=(w/2-.64)*a;
   cy(zinc,dx,h*.5,.252,.208,h,r);
   for(let j=.57;j<h;j+=4.14)cy(iron,dx,j,.252,.278,.127,r);
   box(iron,dx,h-.16,.244,.56,.63,.584,r);
   box(black,dx,.27,.318,.59,.5,.553,r)
  }
 }
 function hall(x,y,z,w,h,d,co,style=0){
  const top=y+h,base=y+Math.min(1.21,h*.15),face=z+d/2;
  b(co,x,y+h*.5,z,w,h,d);
  b(greyCast,x,y+(base-y)/2,z,w+.28,base-y,d+.28);
  b(black,x,base,z,w+.21,.145,d+.21);
  b(felt,x,top+.071,z,w-.16,.14,d-.16);
  for(const side of [-1,1]){
   b(iron,x,top+.31,z+side*(d*.5-.066),w,.641,.158);
   b(iron,x+(w*.5-.066)*side,top+.31,z,.16,.641,d);
   b(roofSkin,x,top+.66,z+side*d*.5,w+.31,.087,.388);
   b(roofSkin,x+w*.5*side,top+.66,z,.388,.087,d+.31);
   for(const [span,axis] of [[w,0],[d,1]]){
    const bays=Math.max(2,Math.ceil(span/(style===2?7.3:5.61)));
    const out=axis?w/2:d/2;
    for(let i=0;i<=bays;i++){
     const u=(i/bays-.5)*(span-.34);
     const trim=style===1?greyCast:style===2?F.cloudSkin:zinc;
     const a=axis?x+side*(out+.06):x+u,o=axis?z+u:z+side*(out+.06);
     const width=style===1?.397:style===2?.28:.115;
     b(trim,a,y+h*.5,o,axis?.157:width,h,axis?width:.157);
     if(style&&detail&&i<bays){
      const mid=u+.5*(span-.34)/bays;
      const a=axis?x+side*(out+.021):x+mid,o=axis?z+mid:z+side*(out+.021);
      b(style===2?zinc:castBay,a,y+h*.5,o,axis?.045:.063,h-.19,axis?.063:.045)
     }
    }
   }
  }
  if(style!==1)for(let j=top-5.56;j>base+.9;j-=5.56)b(iron,x,j,z,w+.095,.093,d+.095);
  if(detail){downpipes(x,y,face,w,h);downpipes(x+w/2,y,z,d,h,Math.PI/2)}
  return top
 }
 function chiller(x,y,z,w,d,n=2){
  const height=1.48,dx=w/n;
  b(black,x,y+.21,z,w-.3,.42,d-.35);
  b(ashClad,x,y+height*.5+.35,z,w,height,d);
  for(const a of [-1,1])louvre(x,y+1.12,z+d*.5*a,w-.3,.84,a>0?0:Math.PI);
  for(let i=0;i<n;i++){
   const xx=x-w/2+(i+.5)*dx,r=Math.min(dx,d)*.73;
   c(iron,xx,y+1.938,z,r,.26);c(joint,xx,y+2.07,z,r*.91,.034);
   for(let j=-3;j<=3;j++)b(zinc,xx,y+2.112,z+r*.103*j,Math.sqrt(.232-j*j*.0106)*r*2,.043,.037)
  }
 }
 function pipe(co,points,d,collars=true){
  for(let j=1;j<points.length;j++){
   const a=new V(...points[j-1]),c=new V(...points[j]),l=a.distanceTo(c);
   if(l<.002)continue;
   const dir=c.clone().sub(a).normalize();
   rod(co,a.toArray(),c.toArray(),d,true);
   if(j>1)mesh(sphere,co,a.x,a.y,a.z,d,d,d,owner);
   if(collars&&l>d*3)for(const f of [.12,.88]){
    const m=a.clone().lerp(c,f);
    cy(iron,m.x,m.y,m.z,d*1.187,Math.min(.24,.195*d),owner).quaternion.setFromUnitVectors(up,dir)
   }
  }
 }
 function stairs(x,y,z,span,angle=0){
  const g=group(x,y,z,angle);
  const n=Math.max(1,Math.ceil(span/3.6)),h=span/n;
  for(const side of [-1,1])for(const a of [-1,1])box(iron,side*2.89,span/2,a*1.445,.214,span,.214,g);
  for(let i=0;i<n;i++){
   const side=i%2?1:-1;
   const step=Math.ceil(h/.192);
   box(zinc,-2.34*side,i*h,0,1.32,.19,3.05,g);
   for(let j=0;j<step;j++)box(zinc,side*((j+.5)/step-.5)*3.6,i*h+h*(j+1)/step,side*.68,3.6/step+.04,.072,1.19,g);
   for(const e of [-1,1]){
    const a=side*.68+e*.58;
    for(const height of [-.1,1.13])beam(g,height>0?mark:iron,[-1.8*side,i*h+height,a],[1.8*side,(i+1)*h+height,a],height>0?.071:.155);
    for(let k=0;k<=3;k++)box(mark,side*(k/3-.5)*3.6,i*h+h*k/3+.56,a,.056,1.15,.056,g)
   }
  }
  box(iron,0,span,0,6,.18,3.13,g)
 }
 return {b,c,rod,spin,group,rail,signage,dock,louvre,ribbon,hall,chiller,pipe,stairs,mark,lamp}
}
