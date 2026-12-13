// A single American four-loop PWR exterior, inspired by the Illinois stations.
// Dimensions are in metres. The annexes are original, compact gameplay geometry.
function prairieStation(p,g){
 const F=finishColors,{castDrum,bronzeCrown,castBay,darkClad,paleClad,ashClad,roofSkin,felt,
    zinc,iron:charcoal,black,silver,lag,joint,safety,plinth,ivory}=F;
 const cx=-7,TAU=2*Math.PI,detail=model.parts.length<70||inspection;
 const boxAt=(co,x,y,z,w,h,d,a=0)=>{const o=box(co,x,y,z,w,h,d,g);o.rotation.y=a;return o};
 const tube=(co,x,y,z,d,h)=>cy(co,x,y,z,d,h,g);
 const spin=(name,co,x=cx,y=0,z=0,d=1,h=1)=>mesh(section(name),co,x,y,z,d,h,d,g);
 const bar=(co,a,b,r,round=false)=>beam(g,co,a,b,r,round);
 const rim=(co,y,d,h)=>spin('pwrRim',co,cx,y,0,d,h);
 function polar(a,r,y,u=0){return [cx+r*Math.sin(a)+u*Math.cos(a),y,r*Math.cos(a)-u*Math.sin(a)]}
 function arcBox(co,a,r,y,u,w,h,d){return boxAt(co,...polar(a,r,y,u),w,h,d,a)}
 // The cylindrical pour, soffit, cladding and roof each have their own UV layout.
 spin('pwrDrum',castDrum);spin('pwrEave',charcoal);spin('pwrCrown',bronzeCrown);spin('pwrHead',roofSkin);
 rim(plinth,.52,45.36,.93);rim(zinc,1.01,45.5,.115);
 rim(joint,45.23,51.13,.14);rim(darkClad,45.38,51.47,.18);
 rim(charcoal,55.57,51.36,.19);rim(zinc,55.73,51.45,.126);
 rim(black,54.83,49.75,.14);rim(zinc,54.88,40.1,.15);
 const top=r=>54.77+1.88*(1-(r/19.6)**2);
 // Paired metal-clad uprights with recessed shadow reveals.
 for(let j=0;j<3;j++){
  const a=.19+j*TAU/3;
  for(const f of [-1,1]){
   const u=f*3.53;
   arcBox(darkClad,a,23.12,22.69,u,3.71,45.32,3.16);
   arcBox(charcoal,a,24.74,22.69,u,3.78,45.27,.12);
   arcBox(bronzeCrown,a,24.86,22.99,u,3.66,44.6,.23);
   arcBox(plinth,a,23.39,.39,u,3.95,.69,3.37);
   for(const s of [-1,1])arcBox(zinc,a,24.99,23,u+s*1.81,.068,44.58,.078);
   for(let h=7.84;h<45;h+=7.46)arcBox(darkClad,a,25,h,u,3.7,.095,.081);
   if(detail)for(let n=-6;n<=6;n++)arcBox(darkClad,a,25,23,u+n*.265,.058,44.6,.056)
  }
 }
 for(let i=0;i<96;i++){
  const a=i*TAU/96;
  arcBox(darkClad,a,25.615,50.52,0,.065,10.18,.059);
  if(i%2===0){
   arcBox(charcoal,a,23.92,45.1,0,.16,.41,3.08);
   bar(zinc,polar(a,22.37,44.25),polar(a,24.93,45.17),.105)
  }
  if(i%8===0){
   if(i%16===0){
    const [x,,z]=polar(a,24.67,0);
    tube(zinc,x,55.61,z,.18,.62);
    tube(black,x,55.95,z,.31,.11);
    tube(safety,x,56.096,z,.215,.22)
   }
   arcBox(black,a,24.78,55.09,0,1.16,.48,.43);
   arcBox(zinc,a,24.78,55.36,0,1.32,.106,.6)
  }
  if(detail&&i%2===0){
   for(let k=0;k<4;k++){
    const r=1.6+k*4.5;
    bar(zinc,polar(a,r,top(r)+.018),polar(a,r+4.5,top(r+4.5)+.018),.068)
   }
  }
 }
 rim(silver,56.64,3.28,.14);tube(charcoal,cx,56.71,0,3.12,.17);
 tube(zinc,cx,56.86,0,2.6,.18);tube(zinc,cx,57.87,0,.103,2.04);tube(safety,cx,58.93,0,.137,.14);
 // Lower roofs in staggered tiers. Drainage edges stay readable from the plot.
 function wing(x,z,w,d,h,co,base=.15){
  const y=(h+base)/2;
  boxAt(co,x,y,z,w,h-base,d);
  if(base<.2)boxAt(plinth,x,.56,z,w+.096,1,d+.096);
  boxAt(felt,x,h+.08,z,w+.11,.18,d+.11);
  for(const sign of [-1,1]){
   const X=x+sign*w/2,Z=z+sign*d/2;
   boxAt(zinc,x,h+.26,Z,w+.28,.45,.17);
   boxAt(zinc,X,h+.26,z,.17,.45,d+.24);
   boxAt(lag,x,h+.49,Z,w+.35,.07,.25);
   boxAt(lag,X,h+.49,z,.25,.07,d+.31);
   for(const side of [-1,1])boxAt(zinc,X,y,Z,.21,h-base,.21)
  }
 }
 wing(19,-1,26,35,26.5,castBay);
 wing(17,-8.4,24.8,24,31.2,paleClad,24);
 wing(22.9,-9.5,9.5,12.4,35.5,darkClad,31.45);
 wing(20,19.25,24,13,15.5,paleClad);
 wing(-6.7,22.65,32.8,8.35,9.1,paleClad);
 wing(-10.8,-21.9,24,9.6,15.25,castBay);
 wing(-18.4,-21.7,8,7.6,20.3,ashClad,15.41);
 // Dark ribbon windows recessed below the tan penthouse parapet.
 function ribbon(x,y,z,len,n,a=0){
  const at=(co,u,v,b,w,h,d)=>boxAt(co,x+u*Math.cos(a)+b*Math.sin(a),y+v,z-u*Math.sin(a)+b*Math.cos(a),w,h,d,a);
  at(joint,0,0,0,len,1.82,.19);
  at(0x374854,0,0,.11,len-.18,1.53,.09);
  for(let i=0;i<=n;i++)at(zinc,len*(i/n-.5),0,.17,.094,1.78,.168);
  for(const f of [-1,1])at(lag,0,f*.865,.22,len+.16,.115,.42);
  at(charcoal,0,.16,.185,len,.058,.076)
 }
 ribbon(23,11.56,25.795,15.5,11);
 ribbon(32.04,11.56,20.7,8.1,6,Math.PI/2);
 ribbon(29.46,28.73,-8.9,19,14,Math.PI/2);
 ribbon(18.8,28.73,-20.46,16,11,Math.PI);
 ribbon(23.3,33.36,-3.23,6.7,5);
 ribbon(-11,11.6,-26.76,19,14,Math.PI);
 // Air handling units and raised intake screens on the annex roofs.
 function airBox(x,h,z,w,d){
  boxAt(charcoal,x,h+.2,z,w+.37,.39,d+.38);
  boxAt(ashClad,x,h+1.13,z,w,1.65,d);
  boxAt(zinc,x,h+2,z,w+.19,.13,d+.19);
  for(const side of [-1,1]){
   const u=z+side*d*.505;
   boxAt(black,x,h+1.12,u,w*.83,1.22,.08);
   for(let j=0;j<7;j++)boxAt(charcoal,x,h+.6+j*.17,u+side*.077,w*.84,.083,.14)
  }
  for(const sign of [-1,1]){
   tube(black,x+w*.24*sign,h+2.09,z,d*.79,.14);
   spin('pwrRim',zinc,x+w*.24*sign,h+2.17,z,d*.82,.17);
   if(detail)for(let j=-3;j<=3;j++)boxAt(zinc,x+w*.24*sign+j*d*.09,h+2.24,z,.035,.045,d*.55)
  }
 }
 for(const x of [15.6,23.4])airBox(x,15.7,20,6,3.3);
 airBox(-7.7,15.46,-23.3,7.2,2.9);
 airBox(24,26.67,10.4,7.35,3.2);
 for(const x of [9.4,14.4]){
  boxAt(lag,x,31.98,-15.7,2.33,1.1,4.7);
  boxAt(charcoal,x,32.51,-15.7,2.08,.21,4.45)
 }
 for(let i=0;i<5;i++){
  boxAt(charcoal,32.07,17.64,5.24+i*2.07,.22,4.47,1.88);
  if(detail)for(let j=0;j<13;j++)boxAt(zinc,32.24,15.68+j*.32,5.24+i*2.07,.25,.094,1.84)
 }
 // A protected service apron, individually framed rolling doors and steel bollards.
 function loading(x,z,w,h){
  boxAt(charcoal,x,h/2+.20,z,w+.42,h+.12,.26);
  boxAt(0xbfc3bf,x,h/2,z+.165,w,h,.12);
  for(let j=.35;j<h;j+=.41)boxAt(zinc,x,j,z+.245,w,.039,.046);
  for(const f of [-1,1]){
   boxAt(lag,x+f*(w*.5+.1),h/2+.17,z+.27,.18,h+.08,.25);
   const u=x+f*(w*.5+.33);
   tube(gold,u,.742,z+.78,.221,1.24);
   tube(black,u,1.09,z+.78,.23,.17);
   tube(charcoal,u,.226,z+.78,.39,.17)
  }
  boxAt(charcoal,x,h+.48,z+.37,w+.72,.14,1.03);
  boxAt(ivory,x,h+.77,z+.19,.96,.19,.22);
  for(const f of [-1,0,1])boxAt(0x3d5059,x+f*w*.275,h*.68,z+.264,w*.208,.39,.074)
 }
 loading(-18.36,26.89,5.39,5.74);loading(-11.35,26.89,5.39,5.74);
 loading(20.75,25.82,5.42,6.25);
 for(const x of [12.3,28.55]){
  boxAt(charcoal,x,1.33,25.83,1.43,2.44,.21);boxAt(zinc,x,1.28,25.98,1.24,2.26,.13);
  boxAt(black,x,1.71,26.07,.74,.58,.072);boxAt(lag,x,2.78,26.37,2.26,.13,1.37);
  boxAt(silver,x+.29,1.18,26.113,.34,.056,.073)
 }
 for(const x of [-22.8,-14.85,-7.87,7.86,14.67,31.69]){
  const z=x<8?26.98:25.94,h=x<8?9.04:15.45;
  tube(zinc,x,h/2,z,.176,h);
  for(let j=.69;j<h;j+=2.9)tube(charcoal,x,j,z,.229,.097)
 }
 // Folded drip edges and a short galvanized rail around the rooftop plant.
 function fence(x1,z1,x2,z2,y){
  const n=Math.ceil(Math.hypot(x2-x1,z2-z1)/1.8);
  for(let i=0;i<=n;i++){
   const x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n;
   boxAt(zinc,x,y+.55,z,.065,1.1,.065);
   boxAt(charcoal,x,y+.06,z,.22,.12,.22)
  }
  for(const h of [.56,1.1])bar(zinc,[x1,y+h,z1],[x2,y+h,z2],.069)
 }
 if(detail){
  for(const [x,z,w,d,y] of [[20,24.91,21,6.9,15.7],[22.7,15.34,16,9.7,26.68],[-11,-25.97,20,-2.3,15.45]]){
   fence(x-w/2,z,x+w/2,z,y);
   for(const a of [-1,1])fence(x+a*w/2,z-d,x+a*w/2,z,y)
  }
  for(const x of [12,19.5,27.2]){
   boxAt(zinc,x,16.02,18.86,.44,.43,4.82);
   boxAt(charcoal,x,16.29,17.1,.55,.09,.16)
  }
  // Galvanized conduit rack, weatherproof disconnects and pad-mounted cabinets.
  for(let i=0;i<3;i++){
   const y=7.61+i*.21;
   bar(zinc,[-22.52,y,27.05],[7.36,y,27.05],.104,true);
   tube(zinc,6.98-i*.21,(y+2.19)/2,27.05,.107,y-2.19);
   for(let j=-21;j<7;j+=3.6)boxAt(charcoal,j,y,26.97,.084,.22,.29)
  }
  for(const x of [4.7,5.85,7]){
   boxAt(charcoal,x,1.48,26.98,1.12,1.95,.37);
   boxAt(ashClad,x,1.49,27.185,1.025,1.81,.1);
   boxAt(zinc,x,2.46,27.09,1.14,.088,.46);
   boxAt(joint,x+.36,1.55,27.26,.054,.34,.05);
   boxAt(ivory,x,2.09,27.262,.42,.21,.032);
   boxAt(safety,x,2.151,27.289,.395,.052,.028);
   for(let i=0;i<4;i++)boxAt(charcoal,x,.78+i*.084,27.25,.61,.041,.054)
  }
  for(const x of [10.44,15.78,25.38,30.22]){
   boxAt(zinc,x,8.28,26.05,.24,.42,.61);
   boxAt(charcoal,x,8.49,26.41,.785,.23,.505);
   boxAt(ivory,x,8.349,26.421,.705,.074,.44);
   tube(zinc,x,5.5,25.874,.046,5.78)
  }
  for(const x of [12.3,28.55]){
   for(const f of [-1,1]){
    bar(charcoal,[x+f*.89,2.13,25.85],[x+f*.89,2.72,26.97],.073);
    tube(gold,x+f*1.23,.692,27.14,.149,1.13);
    tube(black,x+f*1.23,1.05,27.14,.154,.12)
   }
  }
  // Unit number placard on the annex. Rendered geometry stays legible in UE.
  const n=1+model.parts.filter(o=>o.k==='atom'&&o.id<p.id).length;
  const digit=(i,x)=>{
   const seg=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'][i];
   for(const [key,u,y,h] of [['a',0,1,1],['b',.54,.5,0],['c',.54,-.5,0],['d',0,-1,1],['e',-.54,-.5,0],['f',-.54,.5,0],['g',0,0,1]]){
    if(seg.includes(key))boxAt(ivory,x+u,11.7+y,26.076,h?1.08:.194,h?.185:1,.061)
   }
  };
  boxAt(zinc,11.75,11.7,25.85,4.41,3.44,.174);
  boxAt(charcoal,11.75,11.7,25.975,4.29,3.32,.141);
  boxAt(gold,11.75,10.24,26.067,4.24,.27,.047);
  digit(Math.floor(n/10)%10,10.98);digit(n%10,12.36);
  for(const x of [-18.36,-11.35,20.75]){
   const z=x<0?27.38:26.36;
   boxAt(black,x,7.08,z-.49,1.52,.4,.13);
   boxAt(ivory,x,7.08,z-.4,1.38,.259,.071);
   for(let i=-2;i<=2;i++)boxAt(charcoal,x+i*.224,7.08,z-.35,.135,.11,.019)
  }
 }
 // Framed sleeves keep the game steam and return pipes attached to the facade.
 for(const v of sockets(p)){
  const a=new V(v.x,v.y,v.z),dir=direction({...p,r:0},v);
  const steam=v.service==='steam';
  for(const [along,dia,len,co] of [[steam?-1.93:-1.14,1.87,.29,charcoal],[-1.01,1.08,1.89,zinc],[-.72,1.26,.13,silver]]){
   const loc=a.clone().addScaledVector(dir,along);
   tube(co,loc.x,loc.y,loc.z,dia,len).quaternion.setFromUnitVectors(up,dir)
  }
 }
}
