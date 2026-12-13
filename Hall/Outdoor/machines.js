function platform(p,item){
 const [w,d]=dims(p),y=p.y;
 const b=(...a)=>box(...a,item),rod=(...a)=>beam(item,...a);
 if(!y){
  if(p.k!=='wet'||p.cells)b(0x989f9f,0,.066,0,w,.13,d);
  return
 }
 const train=turbines.includes(p.k)||p.k==='gen',deck=train?6:d/2;
 for(const s of [-1,1]){
  const z=s*deck;
  b(iron,0,-.5,z,w,1,.68);
  b(steel,0,-.122,z,w,.29,train?3.9:1.3);
  for(const f of [-1,1]){
   const x=f*(w/2-.65);
   b(0xa6a9a5,x,-y/2,z,.83,y,.83);b(iron,x,-y+.4,z,1.38,.8,1.38);
   rod(iron,[x,-y+.7,z],[-x,-.8,z],.18);
   if(train)for(let j=4;j<y;j+=4)b(iron,0,-j,z,w,.36,.34)
  }
  if(train){
   for(let i=0;i<6;i++)b(gold,(i/5-.5)*w,.54,z+s*1.85,.062,1.1,.062);
   for(const h of [.55,1.1])b(gold,0,h,z+s*1.85,w,.055,.064)
  }
 }
 if(p.k==='hp'&&y>=4&&y<=24&&p.id&&find(p.id)?.k==='hp'&&!used(p.id,'L').length){
  // Alternating flights at the open end of the shaft. Rise never exceeds 0.2 m.
  const runs=Math.ceil(y/3),rise=y/runs,n=Math.ceil(rise*(p.fabrication||1)/.2),x=-w/2-1.9;
  for(let i=0;i<runs;i++){
   const sign=(runs-i)%2===1?1:-1,u=x+sign*.84;
   const position=(t,dx,dy)=>[u+dx,-y+rise*(i+t)+dy,3.75+sign*(t-.5)*4.35];
   for(let j=1;j<=n;j++)b(steel,...position((j-.5)/n,0,0),1.61,.105,4.35/n+.025);
   for(const f of [-.79,.79]){
    for(const h of [-.13,.52,1.04])rod(h<0?iron:gold,position(0,f,h),position(1,f,h),h<0?.21:.055);
    for(let j=0;j<=4;j++)b(gold,...position(j/4,f,.51),.055,1.12,.055)
   }
   b(iron,x,-y+rise*(i+1)-.12,3.75+sign*2.95,3.84,.24,1.59)
  }
  for(const f of [-1.68,1.68])for(const v of [1.35,6.3])b(iron,x+f,-y/2,v,.16,y,.16)
 }
 if(p.k!=='lp')b(iron,0,-.32,0,w,.64,2*deck);
 else for(const f of [-1,1])b(iron,f*(w/2-.6),-.32,0,1.18,.64,2*deck)
}
function module9(p){
 const scale=frameFactor(p);
 if(scale!==1){
  const base=module9(frameBase(p));base.scale.setScalar(scale);return base
 }
 const [w,d,h]=dims(p),k=p.k,group=new T.Group();
 group.userData.id=p.id;
 if(isWaterEquipment(p)||turbines.includes(k)||k==='gen'||k==='cond')plantEquipment(p,group);
 else if(k==='atom'){
  prairieStation(p,group);
  for(const v of sockets(p)){
   const dir=direction({...p,r:0},v),a=new V(v.x,v.y,v.z);
   for(const [off,len,co,mul] of [[-.65,1.08,iron,1],[-.14,.17,services[v.service][2],1.21],[-.0275,.055,ink,.88]]){
    const q=a.clone().addScaledVector(dir,off);
    cy(co,q.x,q.y,q.z,.86*mul,len,group).quaternion.setFromUnitVectors(up,dir)
   }
  }
 }else if(coolers.includes(k))coolingWorks(p,group);
 else thermalWorks(p,group);
 if(!inspection||sources.includes(k)||coolers.includes(k)||k==='rh')platform(p,group);
 return group
}
// Removable cladding encloses the active turbine deck and its lower bay.
// No simulation parts or sockets are created by this architectural overlay.
function turbineHouse(){
 const parts=model.parts.filter(p=>turbines.includes(p.k)||p.k==='gen'||p.k==='cond');
 if(!parts.length)return;
 const left=Math.min(...parts.map(p=>p.x-size(p)[0]/2))-5,right=Math.max(...parts.map(p=>p.x+size(p)[0]/2))+5;
 const back=Math.min(...parts.map(p=>p.z-size(p)[1]/2))-6,front=Math.max(...parts.map(p=>p.z+size(p)[1]/2))+6;
 const x=(left+right)/2,z=(front+back)/2,width=right-left,depth=front-back;
 const h=Math.max(...parts.map(p=>p.y+size(p)[2]))+6;
 const house=new T.Group(),b=(...args)=>box(...args,house);
 rig.add(house);
 for(const f of [back,front]){
  b(0xbac6ca,x,h*.44,f,width,h*.88,.26);
  b(0x286380,x,h*.94,f,width,h*.12,.3);
  for(const y of [5,h*.66])b(0x486b7b,x,y,f,width,2.6,.38);
  for(let u=left;u<=right;u+=3)b(ice,u,h/2,f,.17,h,.46);
  b(iron,right-7,3.5,f,7,7,.5);
  for(let y=1;y<7;y++)b(steel,right-7,y,f,6.9,.09,.54)
 }
 for(const u of [left,right]){
  b(0xbac6ca,u,h*.44,z,.26,h*.88,depth);
  b(0x286380,u,h*.94,z,.3,h*.12,depth);
  for(let v=back;v<=front;v+=3)b(ice,u,h/2,v,.46,h,.17)
 }
 b(0xe0e5e3,x,h,z,width+1,.48,depth+1);
 for(let u=left+6;u<right-1;u+=6)b(steel,u,h+.35,z,2,.32,depth*.76)
}

// Bridge the actual gap only for aligned, elevated shaft neighbours.
function deckJoint(group,p,q,level,f=1){
 if(level<1)return;
 const u=q.clone().sub(p),len=u.length(),side=new V(-u.z,0,u.x).normalize();
 if(len<.01)return;
 const mid=p.clone().lerp(q,.5),alongX=Math.abs(u.x)>Math.abs(u.z);
 for(const sign of [-1,1]){
  const slab=mid.clone().addScaledVector(side,6*f*sign);
  box(steel,slab.x,level-.122,slab.z,alongX?len:3.9*f,.29*f,alongX?3.9*f:len,group);
  for(const h of [.55,1.1]){
   const rail=mid.clone().addScaledVector(side,7.85*f*sign);
   box(gold,rail.x,level+h*f,rail.z,alongX?len:.065,.06,alongX?.065:len,group)
  }
 }
}
