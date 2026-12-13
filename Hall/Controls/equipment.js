// Additional mechanical detail in local equipment coordinates (metres).
const stainless=0xc3ced3,gunmetal=0x405563,brass=0xe1a23d;
// Brace the elevated machine decks without running through the LP exhaust hood.
if(p.y>=2){
 const level=-p.y;
 for(const sign of [-1,1]){
  const v=sign*(z-.35),span=x-.35;
  if(k!=='lp'){
   b(iron,0,-.13,v,w-.2,.29,.23);
   for(const j of [-1,1]){
    bar(gunmetal,[j*span,level+.77,v],[-j*span,-.24,v],.115);
    b(steel,span*j,level+.075,v,.63,.15,.63)
   }
  }
  b(steel,0,.16,v,.76*w,.12,.28)
 }
 if(turbines.includes(k)||k==='gen'){
  b(gunmetal,0,.27,z+.265,w,.19,.64);
  for(let i=-10;i<=10;i++)b(steel,i*w/21,.384,z+.265,w/28,.042,.63);
  for(const side of [-1,1]){
   for(const j of [.72,1.24])ax(brass,side*x*.67,j,z+.52,.047,w*.29);
   for(const j of [.38,.95])c(brass,side*x*j,.78,z+.52,.053,.98)
  }
 }
}
function boltCircle(u,y,v,r,count,diam=.084){
 for(let n=0;n<count;n++){
  const theta=n*Math.PI*2/count;
  ax(stainless,u,y+r*Math.sin(theta),v+r*Math.cos(theta),diam,.077)
 }
}
function gauge(u,y,v){
 const dial=(color,r,off)=>c(color,u,y,v+off,r,.046).rotation.x=Math.PI/2;
 c(gunmetal,u,y-.24,v,.048,.45);dial(ink,.32,0);dial(cream,.264,.032);
 bar(safety,[u-.07,y-.075,v+.066],[u+.071,y+.067,v+.066],.023)
}
if(turbines.includes(k)){
 const i=turbines.indexOf(k),radius=[1.19,1.38,1.56][i];
 // A smooth barrel with flanged parting plane, stud rows and drain piping.
 const barrel=round.clone();barrel.userData.turned=6+i;
 mesh(barrel,[0x167e76,0x18859b,0x356989][i],0,2,0,2*radius,w*.734,2*radius,root).rotation.z=-Math.PI/2;
 for(const [f,r] of [[-.40,[.35,.32,.245][i]],[-.22,[.35,.32,.245][i]],[.24,.43],[.38,.5]]){
  ax(gunmetal,f*w*.734,2,0,4*radius*r+.062,.079);
  ax(stainless,f*w*.734-.046,2,0,4*radius*r+.074,.02)
 }
 for(const side of [-1,1]){
  b(iron,0,1.959,side*radius*.74,w*.714,.085,.44);
  b(steel,0,2.063,side*radius*.74,w*.712,.107,.44);
  for(let n=-6;n<=6;n++){
   c(ink,n*w*.052,2.12,side*(radius*.74+.125),.117,.033);
   c(stainless,n*w*.052,2.175,side*(radius*.74+.125),.082,.105)
  }
  ax(gunmetal,side*w*.392,2,0,.91,.17);boltCircle(side*w*.413,2,0,.36,10,.069);
  ax(brass,.05,1.19,side*(z-.28),.072,w*.84)
 }
 for(let s of [-1,1]){
  const u=s*w*.31;
  bar(steel,[u,.65,z-.24],[u,1.48,z-.24],.11,true);
  ax(gunmetal,u,1.31,z-.24,.176,.18)
 }
 gauge(-w*.32,1.77,z-.25);
}else if(k==='gen'){
 for(let side of [-1,1]){
  boltCircle(side*2.284,2.08,0,1.09,22,.10);
  for(let j=-3;j<=3;j++)ax(gunmetal,j*.5,2.71,side*1.32,.12,.4)
 }
 for(let n=0;n<16;n++){
  const a=n*Math.PI/8;
  ax(0xc18b32,0,2.08+1.424*Math.sin(a),1.424*Math.cos(a),.065,3.96)
 }
 for(const u of [-.8,0,.8])for(let j=0;j<4;j++)c(brass,u,3.28+j*.105,-1.17,.23,.047);
}else if(k==='cond'||heaters.includes(k)){
 const r=k==='cond'?1.394:.905;
 for(const side of [-1,1]){
  const u=side*(x-.312);
  ax(steel,u,2,0,r*2.08,.098);boltCircle(u+side*.075,2,0,r*.934,k==='cond'?24:18,.073);
  ax(iron,u+side*.10,2,0,r*1.72,.105);
  ax(sky,u+side*.17,2,0,r*1.63,.091)
 }
 gauge(-.6,2.76,r+.09);
 for(const side of [-1,1])c(gunmetal,side*.89,1.41,r+.08,.085,1.61);
 ax(brass,0,1.13,r+.08,.075,1.91)
}else if((k==='pump'||k==='cw')&&!(p.bank?.units.length>1)){
 if(k==='pump'){
  boltCircle(-1.94,1.66,0,.61,14);
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ax(stainless,-.97,1.66+.739*Math.sin(a),.739*Math.cos(a),.045,1.82)}
  gauge(.75,2.47,.71)
 }else{
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6;c(steel,.666*Math.sin(a),1.72+.666*Math.cos(a),1.57,.083,.08).rotation.x=Math.PI/2
  }
  gauge(1.14,2.42,.64)
 }
}else if(k==='wet'||k==='hybrid'){
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18,t=a+.135;
  bar(steel,[2.64*Math.sin(a),.65,2.64*Math.cos(a)],[2.43*Math.sin(t),1.96,2.43*Math.cos(t)],.087,true);
  c(brass,1.83*Math.sin(a),h-.012,1.83*Math.cos(a),.039,.325)
 }
 c(stainless,0,h-.18,0,3.76,.12);
 c(ink,0,h-.083,0,3.55,.11)
}else if(k==='fire'||k==='gas'){
 const y=k==='fire'?5.65:4.16;
 for(const a of [2.3,y]){
  b(iron,.01,a,1.83,4.62,.14,.78);rail(-2.19,2.23,a+.04,2.16);
  for(let j=-2;j<=2;j++)bar(steel,[j*.87,a-.53,1.43],[j*.87,a,2.13],.083)
 }
 for(let j=-2;j<=2;j++)c(steel,j*.37,1.38,1.64,.112,1.7)
}
