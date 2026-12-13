// Shared fabrication details in metres. Keep each part in its own picking group.
function fabrication(p,g){
 const F=finishColors, fine=model.parts.length<=32||inspection?.id===p.id;
 const b=(...args)=>box(...args,g), c=(...args)=>cy(...args,g);
 const bar=(co,a,z,r)=>beam(g,co,a,z,r);
 const tube=(co,a,z,r)=>beam(g,co,a,z,r,true);
 const spin=(name,co,x,y,z,d=1,h=1,axis='y')=>{
  const m=mesh(section(name),co,x,y,z,d,h,d,g);
  if(axis==='x')m.rotation.z=-Math.PI/2;
  if(axis==='z')m.rotation.x=Math.PI/2;
  return m
 };
 function pipe(co,r,...pts){
  for(let i=1;i<pts.length;i++){
   tube(co,pts[i-1],pts[i],r);
   if(i>1)mesh(sphere,co,...pts[i-1],r*1.03,r*1.03,r*1.03,g)
  }
 }
 function rail(x,y,z,l,alongZ=false,step=2.6,color=F.gen){
  const at=(s,h)=>[x+(alongZ?0:s),y+h,z+(alongZ?s:0)];
  const n=Math.ceil(l/step);
  for(let i=0;i<=n;i++)b(color,...at(l*(i/n-.5),.54),.058,1.08,.058);
  for(const h of [.57,1.07])bar(color,at(-l/2,h),at(l/2,h),.056);
  bar(F.iron,at(-l/2,.055),at(l/2,.055),.106)
 }
 function deck(x,y,z,w,d,ends=true){
  b(F.iron,x,y-.14,z,w,.24,d);b(F.zinc,x,y-.03,z,w+.04,.06,d+.04);
  for(const s of [-1,1]){
   rail(x,y,z+s*(d/2-.07),w-.14);
   if(ends)rail(x+s*(w/2-.07),y,z,d-.14,true)
  }
 }
 function ladder(x,y,z,h){
  for(const s of [-1,1])b(F.gen,x+s*.32,y+h/2+.51,z,.062,h+1.02,.073);
  for(let u=.27;u<h;u+=fine?.31:.62)b(F.zinc,x,y+u,z,.64,.041,.062);
  for(let u=.46;u<h;u+=2.2)for(const s of [-1,1])b(F.iron,x+s*.32,y+u,z-.18,.06,.07,.39)
 }
 function braced(x,y,z,w,h,r=.2){
  for(const s of [-1,1])bar(F.iron,[x+s*w/2,y,z],[x-s*w/2,y+h,z],r);
  b(F.iron,x,y+h,z,w,.28,.32)
 }
 function face(v,d,depth){
  const axis=direction({...p,r:0},v),point=new V(v.x,v.y,v.z);
  const at=a=>point.clone().addScaledVector(axis,-a);
  const fit=(off,len,mul,co)=>{
   const a=at(off),m=c(co,a.x,a.y,a.z,d*mul,len);
   m.quaternion.setFromUnitVectors(up,axis);return m
  };
  fit((depth+.14)/2,depth-.14,.95,F.zinc);
  fit(.35,.24,1.13,F.iron);fit(.154,.188,1.31,services[v.service][2]);
  fit(.03,.06,.93,F.joint).userData.nozzle=v.key;
  if(fine)for(let j=0;j<12;j++){
   const a=j*Math.PI/6,u=at(.048).add(new V(Math.cos(a),0,Math.sin(a)).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis)).multiplyScalar(.565*d));
   spin('nut',F.silver,...u.toArray(),.077*d,.075).quaternion.setFromUnitVectors(up,axis)
  }
 }
 return {F,fine,b,c,bar,tube,spin,pipe,rail,deck,ladder,braced,face}
}
