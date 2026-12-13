function msArt(p,g,cut){
 const {F,b,pipe:line,spin,fine}=fabrication(p,g),t=p.msr,q=msShape(p);
 const pipe=(tone,radius,...points)=>line(tone,2*radius,...points);
 const {k,r,l,y}=q,H=y+r+.75*k,L=l/2,X=q.width/2,A=.84*L,D=q.depth/2,dr=msDrain(p);
 const leg=Math.min(.53*k,r*.3),header=leg*1.19,d=t.drain*k*.0005;
 const bead=(x,z,width,dia,tone)=>spin('band',tone,x,y,z,dia,width,'x');
 // Common cold and hot crossover manifolds, isolation flanges and condensate return.
 for(const sign of [-1,1]){
  const x=A*sign,tone=sign<0?F.tide:F.safety;
  pipe(F.lag,header,[X*sign,H,0],[x,H,0]);
  if(t.shells>1)pipe(F.lag,header,[x,H,q.z(0)],[x,H,q.z(t.shells-1)]);
  for(const a of [0,.2,.78,1.15]){
   spin(a<.5?'machineCan':'band',a===.78?tone:F.iron,(X-header*(.12+a))*sign,H,0,header*(a<.5?2.45:2.06),a===.78?.24*k:.087*k,'x')
  }
  if(fine)for(let j=0;j<12;j++){
   const a=Math.PI*j/6;
   spin('nut',F.silver,(X-.41*header)*sign,H+1.12*header*Math.sin(a),1.12*header*Math.cos(a),.118*header,.18*header,'x')
  }
 }
 pipe(F.tide,d*1.42,[dr.x,dr.y,q.z(0)],[dr.x,dr.y,dr.z]);
 spin('machineCan',F.iron,dr.x,dr.y,D-.09*k,d*3.6,.17*k,'z');
 for(let i=0;i<t.shells;i++){
  const z=q.z(i),open=cut&&i===t.shells-1;
  for(const sign of [-1,1]){
   const x=sign*L*.66;
   b(F.plinth,x,.29*k,z,1.02*k,.58*k,r*1.74);
   b(F.iron,x,.63*k,z,.95*k,.1*k,r*1.68);
   for(const side of [-1,1]){
    b(F.enamel,x,1.64*k,z+side*r*.48,.75*k,2*k,.32*k);
    b(F.iron,x,1.63*k,z+side*r*.48,.11*k,2*k,.5*k);
    for(const a of [-1,1])spin('nut',F.zinc,x+a*k*.32,.741*k,z+side*r*.71,.115*k,.14*k)
   }
   b(F.enamel,x,2.21*k,z,.87*k,.44*k,r*1.45);
   pipe(F.lag,leg,[sign*A,H,z],[sign*A,y+r*.68,z]);
   for(const h of [.12,.22])spin('machineCan',F.iron,sign*A,y+r+k*h,z,leg*2.54,.073*k);
   // Dished closures, bolted tube sheets and manways.
   const end=sign*L;
   spin('machineCan',F.iron,end,y,z,2.09*r,.22*k,'x');
   const steps=fine?16:6;
   for(let j=0;j<steps;j++){
    const u=(j+.5)/steps;
    spin('machineCan',j===0?F.zinc:F.lag,end+sign*(.12*k+u*.57*r),y,z,1.96*r*Math.sqrt(1-u*u),r*.61/steps,'x')
   }
   for(let j=0;j<(fine?24:8);j++){
    const a=j*2*Math.PI/(fine?24:8);
    spin('nut',F.silver,end+sign*.14*k,y+r*.986*Math.cos(a),z+r*.986*Math.sin(a),.093*k,.082*k,'x')
   }
   spin('machineCan',F.blue,end+sign*.65*r,y,z,.7*r,.32*r,'x');
   spin('band',F.iron,end+sign*.815*r,y,z,.77*r,.1*k,'x');
   for(const a of [-1,1]){
    const h=y+r*.2*a;
    pipe(F.zinc,r*.054,[end+sign*.8*r,h,z],[end+sign*r,h,z],[end+sign*r,h,z-r*.72],[end+sign*r,y-r*.6,z-r*.72])
   }
  }
  pipe(F.tide,d,[dr.x,y-r*.66,z],[dr.x,dr.y,z]);
  spin('machineCan',F.zinc,dr.x,1.62*k,z,2.97*d,.72*k);
  spin('machineCan',F.iron,dr.x,1.07*k,z,2.54*d,.17*k);
  if(!open){
   spin('machineCan',F.lag,0,y,z,2*r,l,'x');
   const n=Math.ceil(l/(1.38*k));
   for(let j=1;j<n;j++)bead(l*(j/n-.5),z,.052*k,2*r+.044*k,F.zinc);
   for(const a of [-1,1]){
    bead(.66*L*a,z,.18*k,2*r+.1*k,F.iron);
    bead(.87*L*a,z,.085*k,2*r+.042*k,a<0?F.tide:F.safety);
    b(F.deep,0,y,z+a*(r+.03*k),1.3*k,.53*k,.075*k);
    for(const s of [-1,1])b(F.silver,0,y+s*.084*k,z+a*(r+.078*k),.9*k,.043*k,.022*k)
   }
   continue
  }
  // A lower cradle remains below the exposed chevron banks.
  for(let j=0;j<13;j++){
   const a=(j-6)*.172;
   b(F.zinc,0,y-r*Math.cos(a),z+r*Math.sin(a),l,.092*k,.181*r).rotation.x=-a
  }
  b(F.tide,dr.x,y-r*.74,z,.44*l,.11*r,1.1*r);
  if(t.capture)for(let j=0;j<10;j++){
   const x=-.76*L+j*.047*L;
   for(const s of [-1,1])b(j%2?F.silver:F.iron,x,y+s*.36*r,z,.037*k,.77*r,1.24*r).rotation.z=s*.29
  }
  for(let j=0;j<t.stages;j++){
   const span=1.19*L/t.stages,center=-.29*L+span*(j+.5);
   const tone=j?F.bronze:F.tube,lanes=Math.min(10,Math.max(3,Math.floor(Math.sqrt(t.tubes)*.15)));
   for(const s of [-1,1]){
    const x=center+s*span*.46;
    b(F.iron,x,y,z,.083*k,1.36*r,1.25*r);
    b(F.zinc,x,y+.69*r,z,.105*k,.075*k,1.29*r)
   }
   for(let u=0;u<lanes;u++)for(let v=0;v<lanes;v++){
    const cy=(u/(lanes-1)-.5)*1.2,cz=(v/(lanes-1)-.5)*1.14;
    if(cy*cy+cz*cz>.59)continue;
    spin('machineCan',tone,center,y+cy*r,z+cz*r,Math.min(.75*r/lanes,t.od*.003*k),span*.94,'x')
   }
  }
 }
}
