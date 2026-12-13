function pavingAround(b,x,z,w,d,top,t){
 for(const q of trimApron({w:x-w/2,n:z-d/2,e:x+w/2,s:z+d/2},model.grades)){
  b(0xb0b4ae,(q.w+q.e)/2,top,(q.n+q.s)/2,q.e-q.w,t,q.s-q.n)
 }
}
function retainedGrade(deck,g){
 const {x,z,w,d,y,slab}=g,H=Math.abs(y),cast=0x989f9f,coping=0xc9c8b9,safety=0xffb732,steel=0x556469;
 const b=(...args)=>box(...args,deck);
 b(cast,x,y-slab*.5,z,w,slab,d);
 const q=gradeBox(g);
 // Saw-cut joints and perimeter drainage.
 for(let a=5;a<w-.38;a+=5)b(0x626969,q.w+a,y+.002,z,.023,.006,d-.74);
 for(let a=5;a<d-.38;a+=5)b(0x626969,x,y+.002,q.n+a,w-.74,.006,.023);
 if(!H)return;
 for(const edge of [0,1,2,3]){
  const width=edge%2?d:w,dir=edge>1?-1:1;
  const place=(co,u,v,h,len,high,wide)=>edge%2?
   b(co,x+dir*(w*.5-h),v,z+u,wide,high,len):b(co,x+u,v,z+dir*(d*.5-h),len,high,wide);
  const top=Math.max(y,0);
  place(cast,0,y*.5,.175,width-(edge%2?.7:0),H,.35);
  place(coping,0,top+.07,.175,width,.14,.39);
  const bays=Math.ceil(width/2.3);
  for(let j=0;j<bays;j++){
   const u=-width*.5+(j+.5)*width/bays;
   const h=.175;
   place(steel,u,top+.17,h,.126,.08,.126);
   place(safety,u,top+.683,h,.045,1.08,.045);
   if(j%3===0)place(steel,u,y*.5,y<0?.351:-.002,.038,H,.012)
  }
  for(const up of [.67,1.18])place(safety,0,top+up,.175,width,.044,.044);
  if(y<0){
   place(steel,0,y+.012,.51,width-.74,.027,.21);
   for(let i=1;i<width-1;i+=3.2)place(coping,i-width/2,y+.025,.52,.034,.029,.22);
   if(width>6)for(const a of [-1,1]){
    const u=a*(width/2-1.35);
    place(steel,u,-.6,.4,1.04,.224,.138);place(0xfaf2d9,u,-.65,.49,.88,.136,.08)
   }
  }
 }
 if(y<0){
  // Recessed ladder on the north wall.
  const z0=q.n+.47;
  for(const dx of [-.31,.31])b(steel,x+dx,y*.5+.55,z0,.06,H+1.1,.07);
  for(let i=y+.28;i<.3;i+=.30)b(safety,x,i,z0,.67,.04,.042)
 }else if(y>slab)b(0x846953,x,(y-slab)*.5,z,w-.7,y-slab,d-.7)
}
