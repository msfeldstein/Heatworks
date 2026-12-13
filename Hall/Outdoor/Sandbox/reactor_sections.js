// Illustrative heat paths. These sections use common diagram proportions
// inside original station architecture and do not model reactor operation.
function reactorInterior(p,g){
 const d=reactorFor(p),k=d.id,F=finishColors;
 const {silver,zinc,lag,joint,iron,black,blue,bronze,gen,rubber,ivory,plinth,
  castDrum,castBay,whiteCast,greyCast,roofSkin,bronzeCrown,safety,enamel,tube}=F;
 const {b,c,spin,group,rail,pipe,rod,mark,lamp,stairs,signage,louvre}=civilKit(g);
 const compact=k==='small',hot=k==='agr',direct=k==='abwr'||compact,heavy=k==='heavy',round=heavy||k==='pwr';
 const [w,depth,H]=d.envelope,cx=round?-7.5:hot?-8:compact?-3:-4;
 const top=heavy?38:round?45.4:compact?29:hot?51:50;
 const radius=heavy?21.96:round?22.4:compact?14.85:hot?22.15:24.78;
 const deck=compact?2.53:4.25,crane=top-(compact?2:4);
 const marks=g.userData.lecture=[],streams=g.userData.reactorFlows=[];
 const point=(label,note,pos,r=16,color='#ffd07a')=>marks.push({label,note,pos,r,color});
 const fluid=(code,path,dia=.34,style=1,share=1)=>streams.push({code,path,dia,style,share});
 const conduit=(col,path,dia,trace=null,share=1)=>{
  pipe(col,path,dia);
  if(trace!==null)fluid(trace,path,dia*1.25,2,share)
 };
 const radiusAt=(t,r,h)=>[cx+r*Math.sin(t),h,r*Math.cos(t)];
 const boltRing=(x,y,z,r,count,cut=true,col=joint)=>{
  const phi=cut?Math.PI:Math.PI*2;
  for(let i=0;i<count;i++){
   const t=(cut?Math.PI/2:0)+(i+.5)*phi/count;
   spin('nut',col,x+Math.sin(t)*r,y,z+Math.cos(t)*r,.154,.168)
  }
 };
 const halfBand=(x,y,z,D,thick,col)=>spin('flangeCut',col,x,y,z,D,thick);
 function cutWall(){
  b(greyCast,0,.27,0,w-.4,.57,depth-.4);
  b(iron,0,.58,0,w-.71,.083,depth-.78);
  b(plinth,0,.667,0,w-.87,.08,depth-.87);
  b(black,cx,deck*.47,-.42,radius*2,deck*.94,.84);
  for(let j=-radius+.8;j<radius;j+=3.8){
   b(iron,cx+j,deck*.5,0,.26,deck,.37);
   b(zinc,cx+j,deck*.5,.215,.51,deck,.08)
  }
  if(round){
   spin('wallCut',castDrum,cx,0,0,radius*2,top);
   spin('deckCut',castBay,cx,deck-.32,0,radius*2,.73);
   for(const y of [deck,top*.52,crane-2])halfBand(cx,y-.2,0,radius*1.92,.45,greyCast);
   for(let i=0;i<=24;i++){
    const a=Math.PI/2+i*Math.PI/24;
    b(iron,...radiusAt(a,radius-1.19,top*.5),.256,top,.25).rotation.y=a;
    if(i%4===1)for(const y of [deck+6,top-9])b(lamp,...radiusAt(a,radius-1.44,y),1.71,.24,.23).rotation.y=a
   }
   if(k==='pwr'){
    spin('wallCut',bronzeCrown,cx,top,0,51.2,10.34);
    halfBand(cx,45.5,0,51.4,.44,iron);halfBand(cx,55.66,0,51.4,.42,black);
    spin('domeCut',roofSkin,cx,55.61,0,51.2,1.48)
   }else{
    spin('domeCut',whiteCast,cx,top,0,44.14,8.15);
    halfBand(cx,top-.48,0,45.04,1.03,greyCast)
   }
  }else{
   const wallTop=H-3.67;
   b(whiteCast,cx,wallTop*.5,-radius*.8,radius*2.09,wallTop,1.18);
   for(const side of [-1,1]){
    b(whiteCast,cx+side*radius,wallTop*.5,-radius*.4,1.38,wallTop,radius*.8);
    b(iron,cx+side*radius,wallTop*.5,.01,1.44,wallTop,.153)
   }
   b(castBay,cx,deck-.34,-radius*.36,radius*2,.72,radius*.84);
   b(roofSkin,cx,wallTop,-radius*.42,radius*2.12,.49,radius*.91);
   for(let x=-radius+1;x<radius;x+=3.5){
    b(zinc,cx+x,wallTop*.5,-radius*.8+.71,.24,wallTop,.4);
    b(iron,cx+x,wallTop-.33,-radius*.39,.173,.47,radius*.82);
    b(lamp,cx+x,wallTop-1.62,-radius*.8+.965,2.25,.44,.16)
   }
   for(const h of [crane-2.13,crane-7.55,deck+6])b(iron,cx,h,-radius*.8+.88,radius*2,.32,.23);
   spin('wallCut',greyCast,cx,deck,1,compact?17.75:34.45,top*.68);
   halfBand(cx,deck+top*.68,1,compact?18.2:35.32,.69,black)
  }
  for(const side of [-1,1]){
   const x=cx+side*(radius-2.41);
   b(castBay,x,deck/2+.29,2,3.46,deck-.18,5.8);
   b(iron,x,deck,2,3.74,.22,6.06);
   rail(x,deck+.14,4.97,3.56,0,true);
   for(const j of [1,2,3]){
    const h=deck+j*(crane-deck)/4;
    b(zinc,x,h,-1.42,2.62,.2,6.75);
    b(iron,x,h-.28,1.93,2.86,.37,.24);
    rail(x,h+.11,1.91,2.73,0,true);
    for(const sign of [-1,1])rod(iron,[x+sign*1.2,h-.4,1.96],[x+sign*1.2,h-2.5,-.21],.131,false)
   }
  }
  // Polar crane bridge, truss web and traveling trolley.
  const z=-4.1,len=1.7*radius;
  for(const h of [crane,crane+1.77])for(const f of [-1,1])b(mark,cx,h,z+f*1.29,len,.43,.52);
  const bays=18;
  for(let j=0;j<bays;j++){
   const x=cx+(j/bays-.5)*len;
   for(const f of [-1,1])rod(gen,[x,crane+1.77*(j%2),z+1.29*f],[x+len/bays,crane+1.77*((j+1)%2),z+1.29*f],.21,false)
  }
  b(iron,cx,crane+1.98,z,len,.19,3.37);rail(cx,crane+2.09,z+1.51,len,0,true);
  b(black,cx+4.5,crane+2.37,z,4.55,.68,4.27);
  for(const x of [3.3,5.75]){
   spin('machineCan',gen,cx+x,crane+3.22,z,1.24,2.55).rotation.x=1.57;
   rod(joint,[cx+x,crane,z],[cx+4.49,crane-2.79,z],.058)
  }
  b(mark,cx+4.5,crane-2.93,z,1.33,.73,.85);
  for(const t of [-1,1])b(lamp,cx+t*radius*.64,crane-.24,z+1.29,2.17,.156,.42)
 }
 cutWall();


 const zx=1.15;
 // Nested barrels show heat input and bulk flow at a glance. Bands, section
 // edges and the supporting trunnions are separate from the pressure shell.
 function vessel(x,y,z,D,h,light=false){
  spin('barrelCut',light?lag:iron,x,y,z,D,h);
  spin('barrelCut',light?iron:lag,x,y+.09,z,D-.23,h-.18);
  for(const t of [.138,.3,.65,.802,.829]){
   halfBand(x,y+h*t,z,D+(t>.79?.64:.191),t>.79?.412:.174,t>.79?black:zinc)
  }
  boltRing(x,y+.829*h+.239,z,D*.5+.11,34);
  for(const side of [-1,1]){
   b(gen,x+side*(D*.5-.14),y+.497*h,z,D*.047,h*.746,.137);
   b(iron,x+side*(D*.5+.45),y+h*.322,z-.75,1.65,.68,1.69);
   b(black,x+side*(D*.5+.7),y+h*.322-.41,z-.75,1.55,.18,1.6)
  }
  c(iron,x,y+h-.06,z,.9,.67);
  c(silver,x,y+h+.23,z,1.12,.124)
 }
 function thermalBand(x,y,z,d,h,gas=false){
  // Stylized heating surface. No operative channel map.
  const w=d*.725;
  spin('barrelCut',gas?joint:enamel,x,y,z,d*.87,h*1.12);
  const strips=gas?11:17;
  for(let i=0;i<strips;i++){
   const t=i/(strips-1)-.5,xx=x+t*w;
   const depth=Math.sqrt(1-t*t*3.15)*w*.18;
   b(i%3?bronze:gen,xx,y+h*.5,z-depth*.5,w/(strips+2),h*.82,depth);
   if(gas)for(let j=0;j<6;j++)b(iron,xx,y+h*(.14+j*.143),z+.032,w/strips,.09,.11)
  }
  for(let j=0;j<=4;j++)b(black,x,y+h*(.083+j*.211),z+.079,w+.31,.14,.2);
  for(const t of [-1,1])b(silver,x+t*(w*.5+.07),y+h*.51,z+.043,.116,h*.92,.25)
 }
 function separators(x,y,z,D,h){
  for(const side of [-1,1]){
   c(iron,x+side*D*.32,y+h*.49,z-.75,.19,h);
   c(zinc,x+side*D*.32,y+h*.49,z-.75,.22,h*.64)
  }
  for(let j=-2;j<=2;j++){
   const px=x+j*D*.144;
   c(silver,px,y+h*.269,z-.28,D*.098,h*.47);
   spin('reducer',tube,px,y+h*.53,z-.28,D*.14,h*.184);
   c(iron,px,y+h*.641,z-.28,D*.127,h*.084)
  }
  for(let j=0;j<5;j++)b(j%2?zinc:silver,x,y+h*(.719+.05*j),z-.583,D*.685,.103,1.65);
  b(joint,x,y,z-.622,D*.777,.215,2.06)
 }
 function steamDrum(x,y,z,D,h,cut=true){
  const r=D*.411;
  spin(cut?'waistCut':'waist',lag,x,y,z,D,h);
  if(cut){
   for(let j=0;j<9;j++){
    const dx=D*(.096+j*.029),t=y+h*(.345+j*.011);
    const zz=z-.062-j*.059;
    c(bronze,x-dx,(y+h*.12+t)*.5,zz,.114,t-y-h*.12);
    c(bronze,x+dx,(y+h*.12+t)*.5,zz,.114,t-y-h*.12);
    const hoop=spin('headerTurn',bronze,x,t,zz,dx/.395,.612);
    hoop.rotation.x=Math.PI/2
   }
   for(let j=0;j<4;j++)b(iron,x,y+h*(.127+j*.07),z+.026,D*.732,.098,.138);
   for(const side of [-1,1]){
    b(safety,x+side*(r-.05),y+h*.281,z,.131,h*.462,.132);
    b(safety,x+side*(D*.5-.057),y+h*.773,z,.14,h*.215,.131)
   }
   separators(x,y+h*.589,z,D,.297*h)
  }
  for(const t of [.114,.519,.676,.877]){
   const dia=D*(t>.57?1.054:.875);
   spin(cut?'flangeCut':'lockRing',iron,x,y+h*t,z,dia,.249);
   if(t===.676)boltRing(x,y+h*t+.131,z,dia*.485,24,cut)
  }
  c(iron,x,y+h,z,1.21,.4);
  for(const a of [-1,1]){
   b(zinc,x+a*(r+.17),y+h*.35,z-.6,.41,h*.49,.44);
   b(black,x+a*(r+.29),y+h*.16,z-.62,.42,.63,.68)
  }
 }
 function supportBlock(x,y,z,w,d){
  for(const n of [-1,1]){
   b(castBay,x+n*w*.5,y/2,z-.9,1.14,y,d);
   b(iron,x+n*w*.5,y,z-.9,1.49,.45,d+.3)
  }
  b(black,x,y,z-.4,w+2.35,.52,d+.4)
 }
 const steamPorts=sockets(p).filter(v=>v.service==='steam'),feedPorts=sockets(p).filter(v=>v.service==='water');
 const outputs=[],inputs=[];
 if(direct){
  const D=compact?5.38:8.6,height=compact?19.27:28.5,y=deck+1.49;
  vessel(cx,y,zx,D,height,true);thermalBand(cx,y+height*.151,zx,D,height*.374);
  supportBlock(cx,y+1.06,zx,D+1.24,3.75);
  separators(cx,y+height*.576,zx,D,height*.251);
  for(let i=-1;i<=1;i++){
   const xx=cx+D*i*.233;
   fluid(1,[[xx,y+height*.166,zx+.43],[xx,y+height*.352,zx+.43]],.242,1,.333);
   fluid(0,[[xx,y+height*.364,zx+.43],[xx,y+height*.545,zx+.43],[cx+i*D*.19,y+height*.812,zx+.43],[cx,y+height*.885,zx+.43]],.318,1,.333)
  }
  const sy=y+height*.859,wy=y+height*.564;
  outputs.push([cx+D*.34,sy,zx+.03]);inputs.push([cx-D*.386,wy,zx+.02]);
  for(const side of [-1,1]){
   const xx=cx+side*D*.409;
   const path=[[cx+side*D*.327,wy,zx+.341],[xx,wy-1,zx+.341],[xx,y+height*.125,zx+.341],[cx+side*D*.22,y+height*.123,zx+.341],[cx,y+height*.14,zx+.341]];
   fluid(1,path,.27,2,.5);
   if(!compact){
    spin('barrel',enamel,xx,y+height*.101,zx+.19,1.25,3.47);
    spin('trimBand',black,xx,y+height*.156,zx+.19,1.45,.25)
   }
   const gap=D/2+1.83;
   const h=height*(compact?.539:.438);
   const region=cx+side*gap;
   b(iron,region,y+h,-.48,2.94,.33,6.9);
   rail(region,y+h+.17,2.94,2.87,0,true);
   for(const a of [-1,1])rod(iron,[region+1.3*a,y+h-.21,2.59],[region+1.3*a,y+h-2.47,-.44],.11)
  }
  point('Boiling vessel','Steam forms in the same water that returns from the feed circuit.',[cx,y+height*.33,zx+.39],height*1.06);
  point('Dryer','The dryer removes droplets before the steam enters the turbine.',[cx,y+height*.785,zx+.38],D*1.86,'#a1eee1');
  point(compact?'Natural circulation':'Recirculation',compact?'Density differences drive circulation in the compact vessel.':'Internal drives assist circulation through the heating region.',[cx-D*.417,y+height*.18,zx+.64],D*1.8,'#80ccff')
 }


 else{
  const sy=hot?11.95:heavy?14.93:10.35;
  const sh=hot?22.55:heavy?15.63:20.67,D=hot?5.66:heavy?4.82:5.46;
  const sx=hot?12.55:heavy?11.64:10.67;
  if(heavy){
   const y=13.05;
   const frame=group(cx,y,zx);frame.rotation.z=Math.PI/2;
   mesh(section('barrelCut'),lag,0,-5.45,0,9.62,10.9,9.62,frame);
   for(const a of [-1,1]){
    mesh(section('flangeCut'),iron,0,a*4.54,0,9.99,.45,9.99,frame);
    cy(iron,0,a*5.2,0,7.03,.26,frame);
    cy(zinc,0,a*5.42,0,6.5,.22,frame);
    b(whiteCast,cx+a*5.75,8.49,zx-.65,1.13,8.65,6.11);
    b(iron,cx+a*5.75,12.71,zx-.65,1.48,.31,6.53);
    c(blue,cx+a*6.78,14.51,zx+1.16,.77,7.1)
   }
   for(let j=-6;j<=6;j++){
    const z=zx-.32+Math.cos(.23*j)*.3,x=cx-5.15;
    const yy=y+j*.47;
    rod(iron,[x,yy,z],[x+10.3,yy,z],.364);
    rod(j%2?bronze:gen,[x+.19,yy,z+.225],[x+10.11,yy,z+.225],.173);
    for(const s of [-1,1])conduit(zinc,[[cx+s*5.43,yy,z],[cx+s*6.15,yy,z+.14],[cx+s*6.78,yy+.77,zx+1.17]],.148)
   }
   point('Horizontal tube bank','The heat source and the steam system exchange heat through a separate heavy-water loop.',[cx,y,zx+.45],20)
  }else if(hot){
   const y=deck+2.24;
   spin('barrelCut',greyCast,cx,y,zx,16.11,26.71);
   halfBand(cx,y+3.26,zx,16.42,1.08,iron);
   halfBand(cx,y+22.36,zx,16.51,1.16,iron);
   thermalBand(cx,y+5.26,zx,13.11,12.2,true);
   supportBlock(cx,y+1.66,zx,14.6,5.67);
   b(iron,cx,y+18.63,zx-.16,12.35,.72,1.45);
   for(let j=-4;j<=4;j++){
    c(zinc,cx+1.19*j,y+20.93,zx-.11,.61,4.1);
    c(black,cx+1.19*j,y+20.11,zx-.11,.78,.439)
   }
   point('Gas-cooled heat source','Heated carbon dioxide carries energy to boiler banks. The steam is a separate fluid.',[cx,y+10.91,zx+.38],31)
  }else{
   const y=deck+1.47;
   supportBlock(cx,y+1.38,zx,6.7,3.5);
   vessel(cx,y,zx,6.48,16.88);
   thermalBand(cx,y+2.23,zx,6.55,7.89);
   for(let j=-4;j<=4;j++){
    c(zinc,cx+j*.51,y+11.87,zx-.28,.32,4.08);
    c(iron,cx+j*.51,y+12.36,zx-.28,.45,.38)
   }
   for(let j=0;j<4;j++)b(black,cx,y+10.41+.45*j,zx-.37,4.84,.112,.63);
   const px=cx+5.71;
   spin('barrel',silver,px,21.3,-4.42,3.03,10.64);
   for(const h of [22.6,25.44,30.72])spin('trimBand',iron,px,h,-4.42,3.16,.216);
   conduit(zinc,[[px,21.29,-4.42],[px,19.13,-4.42],[cx+2.97,19.13,-4.42],[cx+2.97,17.52,zx]],.47);
   b(iron,px,20.92,-4.42,4.18,.556,4.38);rail(px,21.22,-2.18,4.24,0,true);
   point('Pressurized vessel','The primary circuit remains liquid. Heat reaches the steam through tube walls.',[cx,y+6.15,zx+.53],21.65)
  }
  for(const side of [-1,1]){
   const x=cx+sx*side,pz=2.68;
   const fromX=cx+side*(hot?6.6:heavy?6.73:2.91),fromY=hot?24.43:heavy?17.65:17.19;
   const toX=x-side*D*.26;
   supportBlock(x,sy+.36,pz,D*.79,3.86);
   if(hot){
    vessel(x,sy,pz,D,sh,true);
    for(let j=0;j<14;j++){
     b(j%3===0?gen:bronze,x,sy+3.73+j*1.04,pz-.15,D*.724,.55,1.44);
     for(const a of [-1,1])b(iron,x+a*D*.342,sy+3.73+j*1.04,pz+.49,.154,.59,.132)
    }
   }else{
    steamDrum(x,sy,pz,D,sh);
    const rear=cx+side*6.97;
    steamDrum(rear,sy-1.13,-11.9,D*.98,sh,false);
    supportBlock(rear,sy-1.11,-11.9,D*.64,3.21)
   }
   const high=hot?sy+sh*.737:sy+sh*.31,low=sy+sh*.119;
   const hotPath=[[fromX,fromY,zx+.68],[fromX+side*1.65,fromY,zx+.68],[toX,high,pz+.12],[x,high,pz+.12]];
   const coldPath=[[x,low,pz+.07],[toX,low,pz+.07],[fromX+side*2,low,pz+.07],[fromX+side*2,hot?11.5:heavy?11.9:13.93,zx+1.4],[fromX,hot?11.5:heavy?11.9:13.93,zx+.87]];
   conduit(hot?bronze:safety,hotPath,hot?1.25:.68,2,.5);
   conduit(blue,coldPath,hot?1.05:.65,3,.5);
   if(!hot&&!heavy){
    const mx=fromX+side*2;
    spin('machineCan',enamel,mx,low+1.38,pz+.07,1.69,2.87);
    spin('barrel',blue,mx,low+2.7,pz+.07,1.57,2.79);
    for(let j=0;j<4;j++)spin('trimBand',iron,mx,low+.73+j*.67,pz+.07,1.77,.171)
   }
   const wy=sy+sh*(hot?.193:.535);
   inputs.push([x+side*D*.34,wy,pz]);
   outputs.push([x,sy+sh,pz]);
   for(let i=-1;i<=1;i++){
    const dx=x+i*D*.2;
    fluid(1,[[x+side*D*.34,wy,pz],[dx,wy,pz+.66],[dx,low+.43,pz+.66]],.206,1,.1667);
    fluid(0,[[dx,low+.43,pz+.66],[dx,sy+sh*.678,pz+.66],[x+i*.75,sy+sh*.87,pz+.66],[x,sy+sh,pz]],.286,1,.1667)
   }
  }
  point(hot?'Boiler banks':'Steam generators',hot?'Boiler banks produce superheated steam for the steam turbine.':'Feedwater absorbs heat on the secondary side of the tube bundle.',[cx+sx,sy+sh*.61,3.41],sh*1.24,'#9cf3d6');
  point(hot?'CO₂ return':'Primary circuit',hot?'Cooler gas returns to the source. Circulators contribute to house load.':'Hot and cold legs transfer heat without mixing the two fluids.',[cx-sx*.62,hot?18:14,3.14],18,'#ffa26f')
 }


 // A single stylized header branches to the actual design sockets. Only
 // the outer steam and return traces carry train-specific solved mass flow.
 const headerY=Math.max(...outputs.map(t=>t[1]))+(compact?1.1:2.67);
 const ox=Math.max(...outputs.map(t=>t[0]))+2.31,oz=compact?3.2:4.91,fy=deck+.76;
 const inX=Math.min(...inputs.map(t=>t[0]))-1.48;
 for(const [x,y,z] of outputs)conduit(lag,[[x,y,z],[x,headerY,z],[x,headerY,oz],[ox,headerY,oz]],.83,0,1/outputs.length);
 for(const [x,y,z] of inputs){
  const reach=x+(x>cx?1.69:-1.69);
  conduit(enamel,[[inX,fy,7.84],[reach,fy,7.84],[reach,y,7.84],[reach,y,z],[x,y,z]],.54,1,1/inputs.length)
 }
 for(const [i,a] of steamPorts.entries()){
  const h=headerY+.97*i,z=oz+i*1.23,edge=w/2-(compact?3.6:5.61)-i*1.52;
  const way=[[ox,headerY,oz],[ox+1.25,h,z],[edge,h,z],[edge,a.y,z],[edge,a.y,a.z],[a.x,a.y,a.z]];
  pipe(lag,way,.95);streams.push({code:0,path:way,dia:1.14,style:2,branch:i});
  const v=feedPorts[i],xx=inX-(compact?1:1.53)*i;
  const wv=[[v.x,v.y,v.z],[v.x,v.y,v.z-3.4],[v.x,fy+i*.85,v.z-3.4],[xx,fy+i*.85,v.z-3.4],[xx,fy+i*.85,7.84],[inX,fy,7.84]];
  pipe(enamel,wv,.63);streams.push({code:1,path:wv,dia:.845,style:2,branch:i});
  for(const edge of [w/2-2.1,w/2-3.01]){
   b(iron,edge,a.y/2,a.z,.251,a.y-.71,.34);
   b(zinc,edge,a.y-.56,a.z,.38,.33,1.76);
   b(greyCast,edge,.959,a.z,.898,.85,.98)
  }
 }
 // ACCESS STEEL
 const edge=w/2-6.14;
 for(let j=0;j<3;j++){
  const h=deck+5.45*j;
  b(greyCast,edge,h,-depth*.19,8.81,.45,depth*.32);
  rail(edge,h+.22,-depth*.032,8.68,0,true);
  for(let i=0;i<3;i++){
   const x=edge-2.37+2.41*i;
   b(blue,x,h+1.58,-depth*.07,1.69,2.65,1.78);
   b(iron,x,h+1.58,-depth*.07+.94,1.54,2.44,.12);
   b(lamp,x,h+2.17,-depth*.07+1.061,.67,.138,.143)
  }
 }
 for(const v of [-1,1])for(const z of [-depth*.047,-depth*.338]){
  b(iron,edge+v*4.17,(deck+11.46)*.5,z,.29,deck+11.46,.27)
 }
 if(!compact)stairs(edge,.72,-depth*.239,deck+10.32);
 for(let j=-1;j<=1;j++)b(mark,j*4.5,.727,depth*.358,3.09,.058,.132);
 point('Steam outlet',d.main+' steam enters the turbine circuit here.',[w/2-4.05,steamPorts[0].y,steamPorts[0].z],18,'#b8e9ee');
 point('Feedwater return',direct?'Pressurized feedwater returns to the same vessel.':'The feed pumps supply the secondary steam circuit.',[feedPorts[0].x,feedPorts[0].y,depth/2-2.23],18,'#64dbf7')
}
