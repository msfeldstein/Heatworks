// Steel portal frames, bridge runway and cut sheet cladding. Openings
// subtract rectangles in each wall's local plane. A pipe can enter at any
// point on any side without a solid wall passing through its center.
function notchedSurface(a,b,c,d,holes){
 let panels=[[a,b,c,d]];
 for(const [l,h,r,t] of holes){
  const result=[];
  for(const [x,y,u,v] of panels){
   if(l>=u||h>=v||r<=x||t<=y){result.push([x,y,u,v]);continue}
   if(l>x+.01)result.push([x,y,l,v]);
   if(r<u-.01)result.push([r,y,u,v]);
   if(h>y+.01)result.push([Math.max(l,x),y,Math.min(r,u),h]);
   if(t<v-.01)result.push([Math.max(l,x),t,Math.min(r,u),v])
  }
  panels=result
 }
 return panels
}
function shopBuilding(scene,v,paths,number=1,quick=false){
 const length=v.len,span=v.span,W=length*.5,D=span*.5,h=v.h;
 const root=new T.Group();root.position.set(v.x,0,v.z);root.rotation.y=-v.r*Math.PI/2;scene.add(root);
 const F=finishColors;
 const {iron,joint,black,zinc,lag,greyCast,ashClad,chalkSkin,blueSkin,cloudSkin,jadeSkin,claySkin,whiteCast,tide,roofSkin,gen,safety,ivory,silver}=F;
 const skin=[chalkSkin,cloudSkin,ashClad,whiteCast,claySkin][v.style];
 const band=[blueSkin,jadeSkin,claySkin,tide,chalkSkin][v.style];
 const {b,c,rod,group,rail,pipe,chiller,signage,lamp,mark}=civilKit(root,!quick);
 const high=v.h-v.cross,show=v.cover,open=show!==0,cut=show===2;
 const cuts=parseWallLines(model,paths,v);
 const sparse=quick||model.parts.length>83||(model.sitePlan?.runs?.filter(o=>o[0]===6).length||0)>4;
 const sheet=[0x526f80,0x476272,0x547888,0x385463];
 const along=show===2;
 const truss=clamp(span*.065,1.39,3.72);
 const eaves=h-truss;
 const step=v.pitch;
 const note=0xedd081;
 // Foundation haunches and indexed workshop columns.
 function column(x,z){
  b(greyCast,x,1.79,z,1.06,3.55,1.14);
  b(iron,x,3.65,z,1.14,.19,1.19);
  b(iron,x,h*.5,z,.196,h,.631);
  for(const side of [-1,1])b(zinc,x,h*.5,z+side*.32,.615,h,.093);
  if(v.crane){
   const f=Math.sign(z);
   b(tide,x,high-.465,z-f*.348,.65,.47,1.68);
   rod(iron,[x,high-1.996,z],[x,high-.385,z-f*1.135],.28,false)
  }
  if(!sparse){
   for(const i of [-1,1])for(const j of [-1,1])c(zinc,x+i*.447,3.789,z+j*.471,.094,.149);
   for(let y=5.6;y<eaves-.74;y+=5.4)b(black,x,y,z,.74,.22,.855)
  }
 }
 function upright(x,front){
  if(!cut||!front)column(x,front?D-.751:-D+.751);
  if(open&&show!==3)return;
  const segments=Math.max(5,Math.ceil(span/3.65)),sz=(span-1.36)/segments;
  for(const dy of [eaves,h-.17])b(iron,x,dy,0,.372,.33,span-1);
  for(let i=0;i<segments;i++){
   const za=-D+.68+i*sz;
   rod(zinc,[x,i%2===0?eaves:h-.22,za],[x,i%2===0?h-.22:eaves,za+sz],.157,false)
  }
 }
 for(let j=0;j<=v.columns;j++){
  const x=-W+.64+j*(length-1.28)/v.columns;
  upright(x,true);
  column(x,-D+.751);
  if(j===v.columns||sparse)continue;
  for(const s of [-1,1]){
   if(cut&&s>0)continue;
   const z=s*(D-.74);
   if(j===0||j===v.columns-1){
    for(const a of [-1,1])rod(iron,[x,a<0?3.77:eaves,z],[x+(length-1.28)/v.columns,a<0?eaves:3.77,z],.127,false)
   }
  }
 }
 // Crane rails, hoist gearbox, reeved hook and service handrails.
 if(v.crane){
  const big=v.crane===2,spread=big?1.31:.918;
  const station=(length-8)*(v.travel*.01-.5),top=high+.81,side=D-1.38;
  for(const f of [-1,1]){
   b(iron,0,high-.041,f*side,length-.41,.657,.46);
   b(silver,0,high+.338,f*side,length-.542,.149,.125);
   b(black,station,high+.708,f*side,5.89,.562,.83);
   for(const s of [-1,1]){
    b(gen,station+2.055*s,high+.624,side*f,1.36,.95,.999);
    c(iron,station+2.055*s,high+.553,side*f,.685,1.15).rotation.x=Math.PI/2
   }
   b(0xeaae34,station+spread*f,top+.447,0,.734,big?1.65:1.112,span-1.619);
   for(const u of [-1,1])b(iron,station+spread*f,top+.447+(big?.814:.55)*u,0,.85,.126,span-1.422);
   const n=Math.ceil(span/2.7);
   for(let k=1;k<n;k++)b(F.ocher,station+f*(spread+.39),top+.4,(k/n-.5)*span,.071,big?1.45:1,.146)
  }
  const lift=top+(big?1.46:1.148),street=station+spread+1;
  b(iron,street,lift-.174,0,1,.245,span-2);
  rail(street+.455,lift,0,span-2,Math.PI/2,true);
  b(black,station,lift+.126,0,spread*2+1,.63,3.43);
  c(lag,station,lift+.883,.18,.951,2.28).rotation.x=Math.PI/2;
  for(const s of [-1,1]){
   b(gen,station,lift+.963,1.29*s,2.69,.881,.65);
   for(const dz of [-.25,.25])c(black,station+.369*s,high+.23,dz,.059,3.42)
  }
  b(F.gen,station,high-1.366,0,1.24,.528,.687);
  for(let j=-1;j<=1;j++)b(black,station+j*.336,high-1.362,.36,.168,.584,.084).rotation.z=-.28;
  pipe(iron,[[station,high-1.52,0],[station,high-2.075,0],[station+.315,high-2.3,0],[station+.55,high-1.979,0]],.148,false);
  b(gen,station-spread-.97,high-.226,-D+3.593,1.76,1.74,2.44);
  b(0x2f4b5b,station-spread-1,high+.072,-D+3.593,1.92,.814,2.498)
 }


 // Dark mullions sit in real openings, separated by portal bays.
 for(let k=0;k<4&&show!==3;k++){
  if(cut&&k<2)continue;
  const w=k%2?span:length,axis=w/2;
  const [X,Z]=[[0,D],[W,0],[0,-D],[-W,0]][k];
  const side=group(X,0,Z,k*Math.PI/2);
  const {b,c,rod,signage,dock,louvre}=civilKit(side,!sparse);
  const run=k%2?Math.max(2,Math.round(w/9.9)):v.columns,dist=w/run;
  const openings=cuts.cuts[k].map(({u,y,r})=>[u-r,y-r,u+r,y+r]);
  const stripe=Math.max(h-5.3,h*.819),daylight=Math.min(2.44,h*.103);
  const sill=stripe-daylight-.65;
  const free=(x,y,x2,y2)=>!openings.some(([a,b,c,d])=>a<x2&&b<y2&&c>x&&d>y);
  const cutOut=(x,y,u,t)=>{if(free(x,y,u,t)){openings.push([x,y,u,t]);return true}return false};
  // Each end has a truck bay. A removable front wall exposes the drive.
  if(k===1||k===3){
   const w0=Math.min(7.2,w*.43),ht=Math.min(h*.52,7.8);
   for(const offset of [0,.265,-.265]){
    const x=offset*w;
    if(!cutOut(x-w0/2,0,x+w0/2,ht))continue;
    if(v.door===0||v.door===1&&k!==1)dock(x,0,0,w0,ht);
    else{
     b(iron,x,ht+.352,0,w0+.971,.56,.65);
     b(roofSkin,x,ht+.177,1.081,w0+1.2,.284,2.583);
     for(const sign of [-1,1]){
      b(zinc,x+sign*(w0*.5+.12),ht*.5,0,.371,ht,.583);
      c(mark,x+sign*(w0*.5+.413),.682,1.14,.19,1.36);
      for(let j=0;j<4;j++)b(mark,x+sign*(w0*.5+.12),.364+j*.639,.31,.361,.343,.081)
     }
     b(lamp,x,ht+.018,1.769,w0*.75,.069,.122)
    }
    break
   }
  }
  for(let i=0;i<run;i++){
   const a=-axis+dist*i,x=a+.5*dist,span=dist-1.28;
   for(const y of h>20?[Math.min(h*.318,6.33),sill]:[sill]){
    const height=y===sill?daylight:1.691;
    if(!cutOut(x-span*.5,y,x+span*.5,y+height))continue;
    b(black,x,y+height/2,0,span+.16,height+.19,.139);
    const count=sparse?2:Math.ceil(span/1.63);
    for(let f=0;f<count;f++){
     const lit=(i*13+k*17+f*11+number)%21===2;
     const dx=x+span*((f+.5)/count-.5);
     b(lit?0xffefc4:sheet[(f*5+i+k)%4],dx,y+height*.5,.101,span/count-.079,height-.138,.091)
    }
    b(zinc,x,y-.028,.153,span+.327,.16,.378);
    if(!sparse)b(iron,x,y+height*.53,.177,span,.059,.061);
    b(iron,x,y+height+.067,.231,span+.435,.181,.592)
   }
   if(i===0&&k%2===0&&free(x-1.7,1,x+1.7,5))signage(x,3.366,.17,number,.714);
   if(i===run-1&&k%2===0&&free(x-2,1,x+2,4))louvre(x,2.687,.16,3.77,1.804);
   const xx=x+dist*.5;
   if(free(xx-.078,0,xx+.078,h))b(zinc,xx,h*.5,.122,.172,h,.179);
   if(!sparse&&i%3===2&&free(xx-.242,0,xx+.242,h)){
    c(zinc,xx,h*.5,.39,.263,h);
    for(let t=1;t<h;t+=4.83)c(iron,xx,t,.39,.367,.197);
    b(iron,xx,h-.173,.336,.52,.71,.639)
   }
  }
  for(const [from,to,col] of [[0,1.37,greyCast],[1.37,stripe,skin],[stripe,stripe+.51,iron],[stripe+.51,h,band]]){
   for(const [x,y,u,t] of notchedSurface(-axis,from,axis,to,openings)){
    if(u-x>.01&&t-y>.01)b(col,(x+u)*.5,(y+t)*.5,0,u-x,t-y,.241)
   }
  }
  for(const {u,y,r} of cuts.cuts[k])for(const s of [-1,1]){
   b(iron,u,y+r*s,.122,r*2+.326,.154,.278);
   b(zinc,u+r*s,y,.12,.16,2*r,.31)
  }
  for(const edge of [-1,1]){
   b(iron,axis*edge,h*.5,.114,.435,h,.291);
   b(iron,0,h-.293,edge*.168,w+.271,.546,.299)
  }
  b(zinc,0,h+.064,0,w+.54,.164,.881);
  batch(side)
 }
 if(!open){
  const holes=cuts.roof.map(o=>[o.x-o.r,o.z-o.r,o.x+o.r,o.z+o.r]);
  for(const [x,z,u,t] of notchedSurface(-W-.06,-D-.06,W+.06,D+.06,holes)){
   if(u-x>.01&&t-z>.01)b(roofSkin,(x+u)*.5,h-.29,(z+t)*.5,u-x,.367,t-z)
  }
  for(let i=1;i<length/2;i++)b(zinc,i*2-W,h-.101,0,.053,.056,span-.678);
  const fans=Math.max(1,Math.floor(length/20));
  for(let j=0;j<fans;j++){
   const x=((j+.5)/fans-.5)*length;
   if(!sparse){
    chiller(x,h-.083,-D+4.12,6.05,3.964);
    for(const u of [-1,1])b(iron,x,h-.021,-D+4.12+u*1.682,7.11,.224,.176)
   }
   for(const s of [-1,1]){
    b(zinc,x,h+.172,span*.16*s,6.78,.419,2.9);
    b(0x7192a2,x,h+.46,span*.16*s,6.41,.126,2.596);
    for(let k=-2;k<=2;k++)b(iron,x+k*1.182,h+.539,span*.16*s,.081,.068,2.66)
   }
  }
 }
 batch(root)
}
function shopLayer(root,unit=model,peer=false){
 const list=shopEntries(unit);
 if(!list.length||!peer&&showHouse)return;
 for(const [j,o] of list.entries())shopBuilding(root,o.v,solution.paths,j+1,peer)
}
function autoShop(root){
 const record=fitShop(model,[],solution.paths);
 if(!record)return false;
 shopBuilding(root,houseInfo(record),solution.paths);return true
}