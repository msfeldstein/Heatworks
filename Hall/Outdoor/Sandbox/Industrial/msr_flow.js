}else if(p.k==='rh'&&p.msr&&a){
  const base=frameBase(p),q=msShape(base),t=p.msr,d=msDrain(base),left=port('i'),right=port('s');
  const A=.42*q.l,H=left[1],y=q.y,r=q.r;
  for(let i=0;i<t.shells;i++){
   const z=q.z(i);
   for(const j of [-1,0,1]){
    const v=z+j*.51*r;
    const wet=[left,[-A,H,0],[-A,H,z],[-A,y+r*.49,v],[d.x,y+.1*r,v]];
    const hot=[[d.x,y+.1*r,v],[-.13*q.l,y+.72*r,v],[.29*q.l,y+.72*r,v],[A,y+r*.49,v],[A,H,z],[A,H,0],right];
    trace(steam,.17*q.k,a.inlet/(3*t.shells),soften(wet));
    trace(steam,.17*q.k,a.outlet/(3*t.shells),soften(hot))
   }
   if(a.drain>0)trace(drain,t.drain*.00081*q.k,a.drain/t.shells,soften([[d.x,y,z],[d.x,d.y,z],[d.x,d.y,d.z]]))
  }
 