const mill={iron:0x374853,seal:0x1c2a32,plate:0x73848b,silver:0xb4bdbe,
 concrete:0xa4a8a8,paint:0x28666a,brass:0xbe8547,safety:0xeaaa32,red:0xb23e29,blue:0x335881};
// Walkways, underside stiffeners and modular yard lighting. Work with
// local dimensions so a rotated or copied turbine retains its access side.
function serviceLights(item,x,y,z,height,inset,side=1){
 const b=(...v)=>box(...v,item),c=(...v)=>cy(...v,item);
 const shade=0x374853;
 c(shade,x,y+.21,z,.19,.42);
 c(0x73848b,x,y+.5*height,z,.101,height);
 c(shade,x,y+height*.635,z,.118,height*.73);
 b(shade,x,y+height,z-side*inset*.5,.115,.12,inset+.1);
 b(shade,x,y+height-.08,z-side*inset,.64,.164,.99);
 b(0xfaf2d9,x,y+height-.213,z-side*inset,.581,.13,.948);
 beam(item,0x73848b,[x,y+height-.67,z],[x,y+height,z-side*inset*.75],.052)
}
function foundationWorks(p,item){
 const [w,d]=dims(p),h=p.y,m=mill,b=(...v)=>box(...v,item);
 if(!(h>0)){
  if(['wet','atom','dry','river'].includes(p.k))return;
  // Expansion-jointed perimeter curb and cast anchor strips.
  for(const s of [-1,1]){
   b(m.concrete,0,.071,(d/2-.078)*s,w,.155,.155);
   b(m.concrete,(w/2-.077)*s,.071,0,.15,.155,d);
   const len=Math.max(1,w*.75);
   b(m.seal,0,.146,s*(d/2-.27),len,.04,.179);
   for(let i=0;i<3;i++)b(m.plate,0,.17,s*(d/2-.326+.056*i),len,.026,.023);
   for(let j of [-1,1]){
    b(m.iron,j*(w/2-.32),.16,s*(d/2-.32),.24,.056,.24);
    cy(m.silver,j*(w/2-.32),.23,s*(d/2-.32),.083,.143,item)
   }
  }
  if(['cw','open','cond','pump','closed'].includes(p.k))
   serviceLights(item,w/2-.58,0,-d/2+.18,Math.min(8,d*.66+2.5,dims(p)[2]-.16),1.14,-1);
  if(sources.includes(p.k)){
   for(const s of [-1,1])serviceLights(item,s*(w/2-2.1),0,d/2-.26,9,1.74)
  }
  return
 }
 const shaft=turbines.includes(p.k)||p.k==='gen';
 if(!shaft||h<2)return;
 for(const sign of [-1,1]){
  const z=6*sign;
  // Walkway toe board with inset safety stripe and twin channels.
  b(m.iron,0,.115,sign*7.875,w,.21,.073);
  b(m.safety,0,.189,sign*7.92,w,.046,.017);
  b(m.safety,0,.037,sign*6.92,w,.021,.079);
  b(m.iron,0,-.26,sign*7.81,w,.61,.132);
  for(const off of [-.558,-.05])b(m.plate,0,off,sign*7.84,w,.056,.21);
  for(let x=-w/2+.26;x<w/2;x+=1.37){
   b(m.plate,x,-.293,z+sign*.82,.087,.54,1.92);
   b(m.iron,x,-.566,z+sign*.82,.215,.062,1.94)
  }
  for(const x of [w/2-.65,-w/2+.65]){
   b(m.concrete,x,-h+.28,z,1.82,.57,1.82);
   b(m.plate,x,-h+.81,z,1.23,.126,1.23);
   b(m.concrete,x,-1.09,z,1.09,.52,1.12);
   for(let j=-1;j<=1;j+=2){
    b(m.safety,x,-h+1.56+j*.196,z,.85,.121,.85);
    for(const k of [-1,1])cy(m.silver,x+j*.49,-h+.899,z+k*.49,.086,.136,item)
   }
  }
  // Compact overhead strip lighting in the condenser bay.
  b(m.seal,0,-.71,sign*7.25,2.4,.19,.37);
  b(0xfaf2d9,0,-.83,sign*7.25,2.2,.12,.26);
  serviceLights(item,-w*.31,.07,sign*7.73,4.05,1.18,sign)
 }
 // Short end gates close off open sides of isolated shafts.
 for(const s of [-1,1]){
  const side=s<0?'L':'R';
  if(used(p.id,side).length||p.k==='gen'&&used(p.id,'drive').length&&s<0||p.k==='hp'&&s<0)continue;
  for(const t of [-1,1]){
   const x=s*(w*.5-.05);
   for(let z of [4.15,6,7.79])b(gold,x,.54,z*t,.069,1.08,.068);
   for(let y of [.55,1.1])b(gold,x,y,6*t,.058,.064,3.7)
  }
 }
}
