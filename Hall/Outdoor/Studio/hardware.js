// Spool accessories are oriented by actual tangent and station, not by
// the direction of the nearest world axis. The same plan feeds costing.
function barrel(g,p,t,d,l,color,offset=0){
 const c=p.clone().addScaledVector(t,offset);
 return cy(color,c.x,c.y,c.z,d,l,g).quaternion.setFromUnitVectors(up,t)
}
function siteFrame(group,origin,axis){
 const frame=new T.Group();group.add(frame);
 frame.position.copy(origin);
 const side=axis.clone().cross(Math.abs(axis.y)<.94?up:new V(0,0,1)).normalize();
 const sky=side.clone().cross(axis).normalize();
 frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,sky,side));
 return frame
}
function handwheel(g,x,y,r,color){
 const v=a=>[x+Math.sin(a)*r,y,Math.cos(a)*r];
 for(let i=0;i<16;i++){
  const p=v(i*Math.PI/8),q=v((i+1)*Math.PI/8);
  beam(g,color,p,q,.109*r,true);
  if(!(i%4))beam(g,color,p,[x,y,0],r*.086)
 }
 cy(mill.iron,x,y,0,r*.38,.22*r,g);
 cy(mill.silver,x,y+.145*r,0,r*.18,.19*r,g)
}
function mountAccessory(g,r,fixture){
 const [kind,,state]=fixture.item;
 const {p,dir,half}=fixture;
 const a=siteFrame(g,p,dir),D=r.diameter,h=half,M=mill;
 a.userData.fitting=fixture.i;
 const tone=state===2?M.red:state===1?M.safety:kind===2?M.blue:kind===4?M.brass:M.paint;
 const b=(color,x,y,z,w,l,d)=>box(color,x,y,z,w,l,d,a);
 const c=(color,x,y,z,w,l)=>cy(color,x,y,z,w,l,a);
 const t=(color,x,w,l)=>{const k=c(color,x,0,0,w,l);k.rotation.z=Math.PI*.5;return k};
 const flange=Math.min(h*.125,.095);
 const bolts=D<.32?6:D<1?8:12;
 for(const side of [-1,1]){
  const x=side*(h-flange*1.15);
  t(M.iron,x,1.48*D,flange*2.22);
  for(const z of [-1,1])t(z===side?M.plate:tone,x+z*flange*.59,D*1.54,flange);
  const n=Math.min(.087,D*.10);
  for(let j=0;j<bolts;j++){
   const theta=(j+.5)*2*Math.PI/bolts;
   const bolt=c(M.silver,x,Math.cos(theta)*D*.672,Math.sin(theta)*D*.672,n,2.32*flange);
   bolt.rotation.z=Math.PI/2
  }
 }
 t(tone,0,D*1.1,h*1.77);
 const scale=Math.max(.26,Math.min(1.35,D));
 if(kind===4){
  t(M.iron,0,D*1.34,h*1.22);t(M.brass,0,D*1.37,h*.83);
  c(M.silver,0,D*.65,0,.18*scale,D*.49);
  b(M.blue,0,D*.88,0,.65*scale,.54*scale,.31*scale);
  b(M.seal,0,D*.88,.16*scale,.54*scale,.39*scale,.04*scale);
  b(0x84cac7,0,D*.9,.186*scale,.42*scale,.18*scale,.025*scale);
  return
 }
 if(kind===3){
  const v=new V(.47,-.88,0).normalize();
  barrel(a,new V(0,0,0),v,D*.87,D*1.12,tone,D*.66);
  barrel(a,new V(0,0,0),v,D*1.07,D*.12,M.plate,D*1.24);
  barrel(a,new V(0,0,0),v,D*.18,D*.18,M.brass,D*1.38);
  return
 }
 mesh(sphere,tone,0,.11*D,0,h*1.4,1.44*D,1.34*D,a);
 c(tone,0,D*.57,0,D*.94,D*.52);
 c(M.iron,0,D*.794,0,D*1.078,D*.13);
 c(tone,0,D*.887,0,D*1.07,D*.084);
 if(kind===1){
  c(M.plate,0,D*.95,0,D*.47,D*.094);
  const pivot=c(M.brass,-h*.25,D*.5,0,D*.146,D*1.42);pivot.rotation.x=Math.PI/2;
  return
 }
 const y=D*.93,travel=scale*.64;
 c(M.brass,0,y+.35*travel,0,.17*scale,.87*travel);
 for(const z of [-1,1])beam(a,tone,[0,y,z*scale*.35],[0,y+travel,z*scale*.19],.105*scale);
 c(M.plate,0,y+travel,0,scale*.52,.12*scale);
 const wh=y+travel+.18*scale;
 const extra=(2-state)*.144*scale;
 c(M.silver,0,wh+extra*.5,0,scale*.087,.47*scale+extra);
 if(D<1.25)handwheel(a,0,wh,.53*scale,state===2?M.red:M.safety);
 else{
  b(M.seal,0,wh,0,.56,.52,.96);
  const drive=c(tone,0,wh,1.02,.51,1.21);drive.rotation.x=Math.PI/2;
  for(let i=0;i<6;i++)c(M.plate,0,wh,.71+i*.11,.54,.041).rotation.x=Math.PI/2;
  b(M.brass,0,wh+.33,0,.28,.17,.46)
 }
}
function supportSteel(g,r,post){
 const {p,dir}=post,D=r.diameter,M=mill;
 const root=siteFrame(g,new V(p.x,0,p.z),new V(dir.x,0,dir.z).normalize());
 const b=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,root),base=p.y-D*.51-.1;
 const wide=post.wide,height=base-.14,leg=Math.min(.61,.145+.04*D+.012*base);
 const span=wide?Math.max(1.55,D+1.04,Math.min(4.35,base*.13)):Math.max(.67,D+.27);
 const width=Math.min(.52,.125+.08*D);
 const steel=M.plate;
 b(M.iron,0,base-.1,0,width+.11,.22,span);
 b(M.plate,0,base+.048,0,width+.14,.076,span+.04);
 for(const v of [-1,1])b(M.iron,0,base+.166,v*D*.35,width,.24,.057);
 barrel(g,p,dir,D*1.046,width,steel);
 barrel(g,p,dir,D*1.054,width*.7,M.iron);
 const ends=wide?[-1,1]:[0];
 for(const sign of ends){
  const z=sign*(span*.5-.24);
  b(M.concrete,0,.17,z,leg+.63,.36,leg+.63);
  b(M.seal,0,.398,z,leg+.32,.092,leg+.32);
  b(steel,0,height/2+.175,z,.55*leg,height-.35,leg);
  for(const s of [-1,1])b(M.iron,s*leg*.38,height/2+.175,z,.23*leg,height-.35,leg);
  if(height>2.5)b(M.safety,0,1.29,z,leg*1.04,.19,leg*1.04)
 }
 if(wide&&height>2.7){
  const stages=Math.ceil((height-.35)/4.6),pole=span*.5-.24;
  for(let j=0;j<stages;j++){
   const y=.42+j*(height-.53)/stages,top=y+(height-.53)/stages;
   if(j)b(steel,0,y,0,.15,.18,2*pole);
   for(let s of [-1,1])beam(root,steel,[.04*s,y,s*pole],[.04*s,top,-s*pole],.079)
  }
 }
}
function dressPipe(group,r,index){
 const {run,diameter:D}=r;
 group.userData.skin=run.jacket>0?4:run.spec.finish||0;
 const plan=hardwarePlan(r);
 for(const item of plan.placed)mountAccessory(group,r,item);
 if(!run.hood&&r.len>.22)for(const j of [0,r.pts.length-1]){
  const p=r.pts[j],toward=r.pts[j?j-1:1].clone().sub(p).normalize();
  const step=Math.min(D*.112,.155,r.len*.1);
  barrel(group,p,toward,D*1.198,step*2.05,mill.iron,step);
  barrel(group,p,toward,D*1.22,step*.67,mill.plate,step*1.45);
  barrel(group,p,toward,D*1.24,step*.68,mill.plate,step*.42)
 }
 for(const stub of standPlan(r,plan))supportSteel(group,r,stub)
}


// Only the river-end structures are exposed. Buried conduit markers lead
// from the pump-house rack to two separate concrete headwalls in the river.
function shoreWorks(p){
 const river=shorePath(p),M=mill;
 const group=new T.Group();rig.add(group);
 const b=(...v)=>box(...v,group),c=(...v)=>cy(...v,group);
 const {x,z,mouth,shore}=river;
 const unit=new T.Group();group.add(unit);unit.rotation.y=-p.r*Math.PI/2;unit.position.set(p.x,p.y,p.z);
 for(const side of [-1,1]){
  const color=side===1?0x298d91:0xb6593c;
  box(M.concrete,11.9,.14,3.83*side,2.3,.3,7.61,unit);
  box(M.iron,11.35,1.1,3.83*side,.55,2.06,7.26,unit);
  box(M.concrete,11.95,2.52,3.83*side,2.22,.53,7.52,unit);
  for(let i=0;i<5;i++)box(M.plate,12.8,1.33,3.83*side+(i-2)*1.4,.43,2.69,.23,unit);
  box(color,12.61,2.84,3.83*side,.65,.14,6.24,unit);
  // Queue of covered inspection hatches. Leave the main east perimeter
  // service road flush and preserve the player's full buildable area.
  for(let a=x+8;a<301;a+=30){
   b(M.concrete,a,.014,z+side*3.8,2.04,.095,2.04);
   c(M.iron,a,.083,z+side*3.8,1.6,.055);
   c(color,a,.12,z+side*3.8,1.13,.038)
  }
  const q=z+side*6.8;
  const width=7.5;
  b(M.concrete,mouth-3,-3.67,q,12,1.1,width+.6);
  b(M.concrete,mouth-7.5,-1.02,q,2.8,5.5,width);
  for(const s of [-1,1]){
   b(M.concrete,mouth-1.72,-1.76,q+s*width*.5,11.51,5.45,.53);
   b(M.plate,mouth-1.72,1.03,q+s*width*.5,11.7,.155,.68);
   for(let j=0;j<=5;j++)c(gold,mouth-7.3+j*2.23,1.69,q+s*width*.5,.107,1.21);
   for(const h of [1.67,2.26])b(gold,mouth-1.7,h,q+s*width*.5,11.25,.067,.071)
  }
  b(M.iron,mouth-5,.86,q,4.26,.47,width);
  b(color,mouth-2.91,1.08,q,.18,.14,7.09);
  for(let k=-8;k<=8;k++)beam(group,M.plate,[mouth+.27,-3.29,q+k*.4],[mouth-2.1,.78,q+k*.4],.126);
  c(M.iron,mouth-6.88,3.73,q,.126,4.72);
  c(0xff5222,mouth-6.88,6.13,q,.24,.28)
 }
 const dist=mouth-322;
 if(dist>0){
  b(M.plate,314+dist*.5,1.37,z,dist,.61,3.36);
  for(let j=0;j<=dist;j+=6){
   for(const s of [-1,1])b(M.concrete,314+j,-1.14,z+s*1.24,.58,4.99,.61)
  }
  for(const s of [-1,1]){
   for(const h of [2.24,2.8])b(gold,314+dist*.5,h,z+s*1.54,dist,.068,.065);
   for(let j=0;j<dist;j+=2)c(gold,314+j,2.19,z+s*1.54,.062,1.22)
  }
 }
 b(M.plate,mouth-7.9,1.31,z,2.88,.55,19.5);
 batch(group)
}