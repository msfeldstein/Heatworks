// The main road runs along the downstream edge. Grades and chainage agree
// with DistrictGrade.inl. Local X points across the river, +Z downstream.
const riverRoad=777,spanStart=264,spanEnd=570;
function routeHeight(x){
 const rise=t=>(t=clamp(t,0,1),t*t*(3-2*t));
 return 12*rise((x+148)/396)+23*rise((x-986)/474)
}
function riverCrossing(owner){
 const F=finishColors,navy=0x34534f,rail=0x4a6961,concrete=0x989f9f,block=0xa6a9a5;
 const {group}=civilKit(owner);
 const root=group(264,12,riverRoad),{b,c,rod}=civilKit(root);
 const beam=(u,v,t=.334,color=rail)=>rod(color,u,v,t,false);
 for(let p=0;p<=3;p++){
  const x=p*102;
  if(p===1||p===2){
   b(concrete,x,-11.5,0,3.302,18.32,13.84);
   for(const side of [-1,1]){
    c(block,x,-11.49,side*6.913,3.341,18.31);
    c(concrete,x,-15.5,side*6.913,3.688,10.43)
   }
   b(concrete,x,-2.08,0,4.43,1.012,16.15);
   b(block,x,-2.688,0,4.062,.356,15.79)
  }else{
   const k=p===0?-1:1;
   b(block,x+k*1.369,-6.883,0,5.137,13.59,16.594);
   for(const s of [-1,1]){
    b(concrete,x+k*6,-4.2,8.36*s,11.77,8.523,.576);
    b(block,x+k*6,-.029,8.36*s,11.837,.398,.784)
   }
  }
  b(F.iron,x,.014,0,.173,.036,13.15);
  for(const s of [-1,1])for(const k of [-1,1]){
   b(F.iron,x+.85*k,-1.272,6.376*s,.77,.612,1.389);
   b(navy,x+.85*k,-1.109,6.376*s,.954,.27,1.557)
  }
 }
 b(concrete,153,-.302,0,306,.591,14.641);
 for(const s of [-1,1]){
  b(navy,153,-.976,s*6.365,305.91,.951,.438);
  b(rail,153,-1.402,s*6.365,306,.15,.702);
  b(F.iron,153,-.918,s*2.432,306,.69,.395);
  b(block,153,.109,s*5.421,306,.289,1.433);
  b(concrete,153,.453,s*4.711,306,.915,.364);
  b(rail,153,.844,s*4.71,306,.176,.413);
  b(F.zinc,153,1.309,s*6.02,306,.086,.096);
  b(F.zinc,153,.718,s*6.02,306,.058,.096);
  for(let j=0;j<=108;j++)b(rail,j*306/108,.785,6.023*s,.079,1.147,.105)
 }
 for(let p=0;p<3;p++){
  // Polygonal upper chord with paired braces and built-up portal frames.
  const point=(i,s,t=0)=>[102*p+.49+i*101.02/12,t?8.9+6*Math.sin(Math.PI*(i-1)/10):-.635,6.36*s];
  for(let j=0;j<=12;j++){
   const x=point(j,1)[0];
   b(navy,x,-.936,0,.534,1.093,14.632);
   if(j===0||j===12)continue;
   const h=point(j,1,1)[1];
   const portal=j===1||j===11;
   for(const s of [-1,1]){
    const top=point(j,s,1),bot=point(j,s);
    beam(bot,top,.313,navy);
    b(rail,x,h/2-.312,s*6.547,.443,h+.527,.115);
    const other=point(j<6?j+1:j-1,s);
    if(j!==6)beam(other,top,.273,rail);
    if(portal){
     beam(top,point(j===1?0:12,s),.601,navy);
     beam([x,h-2.75,s*6.36],[x,h,s*3.12],.323,navy);
     for(const dir of [-1,1]){
      b(0xffefc4,x+dir*.338,2.8,s*6.322,.12,.334,.32);
      b(F.safety,x+dir*.364,h-.09,4.64*s,.13,.569,1.939)
     }
    }
    b(rail,x,h,s*6.36,1.379,.963,.642);
    b(navy,x,.163,s*6.36,1.163,1.746,.589);
    if(j<11){
     beam(top,point(j+1,s,1),.567,navy);
     beam(top,point(j+1,-s,1),.162,rail)
    }
   }
   beam(point(j,-1,1),point(j,1,1),portal?.595:.309,navy);
   if(j%3===1){
    b(F.joint,x,h-.248,0,.904,.32,1.759);
    b(0xfaf2d9,x,h-.41,0,.625,.09,1.32)
   }
  }
 }
 batch(root)
}


// Road slab, edge bands, reflectors, stop bars and raised shoulders.
// Segment slopes pivot about the centre so the stripe never strips off.
function valleyRoads(owner){
 const F=finishColors,{group}=civilKit(owner),R=parcelSeed(95981);
 const lane=0x515961,edge=0xd9dbd1,stone=0x9ca4a4,centre=0xe5b856;
 const root=group(),{b,c,rod}=civilKit(root);
 function deck(x1,x2,z,y1,y2,width,bridge=false){
  const angle=Math.atan2(y2-y1,x2-x1),d=Math.hypot(x2-x1,y2-y1);
  const strip=(co,o,y,w,t=.016)=>{
   const x=(x1+x2)/2-y*Math.sin(angle);
   b(co,x,(y1+y2)/2+y*Math.cos(angle),z+o,d+.006,t,w).rotation.z=angle
  };
  strip(lane,0,-.129,width,.286);
  for(const s of [-1,1]){
   strip(edge,(width*.5-.71)*s,.024,.127);
   strip(centre,.151*s,.023,.115);
   if(!bridge)strip(stone,(width*.5+.44)*s,-.17,1.01,.218)
  }
 }
 const segments=(u,v,n)=>{
  for(let j=0;j<n;j++){
   const x=u+(v-u)*j/n,X=x+(v-u)/n;
   deck(x,X,riverRoad,routeHeight(x),routeHeight(X),9.288,x>=264&&X<=570)
  }
 };
 for(const [a,d,n] of [[-1985,-148,1],[-148,248,38],[248,264,1],[264,570,1],[570,986,1],[986,1460,48],[1460,1748,1]])segments(a,d,n);
 function cross(x,a,d,y){
  const plus=d>777;
  for(const [u,v] of [[a,772.4],...(plus?[[781.6,d]]:[])]){
   if(v<=u)continue;
   b(lane,x,y-.184,(u+v)/2,9.212,.397,v-u+.033);
   for(const sign of [-1,1]){
    b(edge,x+sign*3.943,y+.022,(u+v)/2,.139,.016,v-u);
    b(stone,x+sign*5.055,y-.15,(u+v)/2,.957,.164,v-u)
   }
   for(let zz=u+6;zz<v-4;zz+=11.5)b(centre,x,y+.024,zz,.169,.016,3.39);
   b(edge,x+(u>777?1:-1)*1.951,y+.028,(u>777?u+1.2:v-1.2),3.799,.012,.31)
  }
 }
 cross(-1580,-864,868,0);
 cross(681,-1278,1284,12);
 cross(-746,606,777,0);
 // Edge poles and lamps at each end. Short reflector panels catch moonlight.
 for(const x of [-1603,-1557,-769,-723,134,188,244,591,643,705,756,860,937]){
  for(const sign of [-1,1]){
   const z=riverRoad+sign*6.819,h=routeHeight(x);
   c(F.greyCast,x,h+.29,z,.752,1.23);
   c(F.zinc,x,h+5.05,z,.207,9.603);
   rod(F.zinc,[x,h+9.763,z],[x,h+10.319,z-2.257*sign],.142);
   b(F.iron,x,h+10.293,z-2.393*sign,.429,.179,1.21);
   b(0xffefc4,x,h+10.177,z-2.394*sign,.37,.068,1.194)
  }
 }
 for(let x=-1960;x<1734;x+=29.2)if((x<252||x>578)&&![681,-1580,-746].some(X=>Math.abs(X-x)<8)){
  const h=routeHeight(x);
  for(const s of [-1,1]){
   const z=riverRoad+s*(5.217+R()*.173);
   b(edge,x,h+.441,z,.108,1.142,.123);
   b(F.iron,x,h+.832,z,.139,.229,.141);
   b(s>0?0xffefc4:0xff5222,x-.073*s,h+.842,z,.036,.077,.091)
  }
 }
 for(const s of [-1,1])for(const [x1,x2] of [[134,264],[570,633]]){
  for(let x=x1;x<x2;x+=3.25){
   const t=Math.min(x+3.25,x2),z=riverRoad+4.941*s;
   b(F.zinc,x,routeHeight(x)+.367,z,.151,1.094,.14);
   for(const off of [.53,.72])rod(F.silver,[x,routeHeight(x)+off,z-.114*s],[t,routeHeight(t)+off,z-.114*s],.163,false)
  }
 }
 batch(root);riverCrossing(owner)
}

// Covered galleries close the driving loop beyond the two cuts.
function portals(owner){
 const F=finishColors,{group}=civilKit(owner);
 for(const d of [-1,1]){
  const x=d<0?-1792:1477;
  const mouth=group(x,routeHeight(x),riverRoad,d===1?0:Math.PI);
  const {b,c,rod}=civilKit(mouth);
  b(0x989f9f,45,8.38,0,90,1.616,17.29);
  b(0x8c918f,43,9.415,0,86,1.227,16.711);
  b(F.joint,72,4.6,0,1.439,9.677,16.123);
  for(const s of [-1,1]){
   b(0x989f9f,45,3.53,7*s,90,8.267,2.46);
   b(0x989f9f,-6,3.85,9*s,15.38,8.124,1.033).rotation.y=.321*s;
   b(F.plinth,0,4.01,s*6.538,2.054,8.735,2.156);
   b(F.zinc,-.235,7.529,s*2.648,1.381,.255,3.028);
   b(0xffefc4,-.237,7.341,s*2.647,.991,.133,2.744);
   b(F.joint,-1.032,3.135,s*6.442,.274,2.738,.864);
   for(let j=0;j<4;j++)b(F.safety,-1.189,2.157+j*.619,s*6.442,.049,.193,.85).rotation.x=-s*.309;
   for(let j=0;j<4;j++)b(0xffefc4,4+j*12,3.967,5.719*s,1.988,.193,.096)
  }
  batch(mouth)
 }
}