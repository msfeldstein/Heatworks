'use strict';
const $=id=>document.getElementById(id);
const game=(await WebAssembly.instantiate(Uint8Array.from(atob(wasm),v=>v.charCodeAt(0)))).instance.exports;
const {get,stat:s}=game;
game.reset(0);
const devices=['Boiler','HP turbine','IP turbine','LP turbine','Condenser','Feed pump','Cooling'];
const short=['Boiler','HP','IP','LP','Condenser','Pump','Cooling','Pipe','Remove'];
const ends=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[4,6],[0,2],[0,3],[1,3],[1,4],[2,4],[0,4],[0,6],[1,5],[1,6],[2,5],[2,6],[3,5],[3,6],[5,6]];
const cols=[0xffa342,0x54dbbc,0x5acafd];
const T=THREE, scene=new T.Scene(),view=$('view'),canvas=$('site'),camera=new T.OrthographicCamera(-90,90,60,-60,.5,900);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0x92b5bc);scene.fog=new T.Fog(0xacc4c5,365,630);
const sun=new T.DirectionalLight(0xffedd1,2.18);sun.position.set(-95,180,70);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-140,right:140,top:140,bottom:-140,far:450});
sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.09;
scene.add(sun,new T.HemisphereLight(0xe1f3ff,0x8ba1a0,1.85));
const world=new T.Group(),plant=new T.Group();scene.add(world,plant);
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,24),sphere=new T.SphereGeometry(.5,10,8),mats=new Map();
const metal=0x54707a,dark=0x203c48,ivory=0xe6e4d7,red=0xc4533e,mint=0x259b91,ochre=0xf2aa40,slate=0x697c82;
function mesh(g,c,x,y,z,w,h,d,root=plant){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.82,metalness:.08}));
 const o=new T.Mesh(g,mats.get(c));o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=true;o.castShadow=true;root.add(o);return o
}
const box=(...a)=>mesh(cube,...a),cy=(c,x,y,z,w,h,r)=>mesh(round,c,x,y,z,w,h,w,r);
const land=(c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,world);
let seed=98934;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
land(0x6a9174,0,-2.4,0,850,3,850);
land(0x398ca5,120,-1.3,0,56,1.8,800);
for(let k=0;k<65;k++)land(0x76bbbf,97+rand()*44,-.37,rand()*300-150,.15,.1,rand()*9+2).castShadow=false;
for(let k=0;k<80;k++)mesh(sphere,k%2?0x657a71:0x8b9784,92-rand()*2,-.6,rand()*280-140,2+rand()*5,1+rand()*3,3+rand()*5,world);
for(let j=0;j<55;j++){
 const a=j*2.399,r=170+rand()*100;
 mesh(sphere,j%2?0x628871:0x567966,Math.sin(a)*r,-12,Math.cos(a)*r,75+rand()*125,36+rand()*74,90,world)
}
const pine=new T.ConeGeometry(.5,1,7);
for(let j=0;j<540;j++){
 const x=rand()*420-210,z=rand()*345-175;
 if((Math.abs(x)<91&&Math.abs(z)<70)||x>89&&x<151||Math.abs(z-61)<5||Math.abs(x+86)<5)continue;
 const h=rand()*7+3;
 mesh(pine,[0x2e604d,0x437d5c,0x365e52,0x508365][j%4],x,h*.4,z,h*.62,h,h*.62,world)
}
land(0x48575b,0,-.55,61,800,1.4,7);land(0x48575b,-86,-.66,0,7,1,620);
for(let i=-21;i<22;i++)land(0xe6d7ab,i*8,.18,61,3,.05,.13);
for(let i=-8;i<=8;i++)land(0xe6d7ab,-86,-.13,8*i,.14,.08,3);
land(0x677b78,0,-.57,0,161,1,111);
for(let i=0;i<176;i++)land((i+Math.floor(i/16))%2?0x97a8a3:0x9baaa7,i%16*10-75,-.12,Math.floor(i/16)*10-50,9.8,.24,9.8);
for(let i=-10;i<=10;i++){
 land(dark,i*8,1,-55,.19,2,.19);land(metal,i*8,1.6,-55,8,.12,.16);
}
for(let j=0;j<6;j++){
 const x=-65+j*25;
 land(metal,x,7,-68,.6,15,.6);land(metal,x,13,-68,1,.5,6);
 for(let z of [-70,-66])land(dark,x+12.5,13.5,z,25,.08,.08)
}
for(let k=0;k<3;k++){
 const x=-79+k*16;
 land(dark,x,1.2,59,6.6,1.3,2.1);land(k?ivory:ochre,x-2.1,2,59,2,2,2.2);
 land(k?metal:mint,x+1.1,2.2,59,4.3,2.3,2.2)
}
const coords=i=>[i%16*10-75,Math.floor(i/16)*10-50],cell=d=>get(12+d),linked=i=>!!(get(19)&(1<<i));
// Static site scenery shares just one draw call per geometry and finish.
const batches=new Map();
for(const obj of world.children){
 const key=obj.geometry.uuid+obj.material.uuid+obj.castShadow;
 if(!batches.has(key))batches.set(key,[]);
 batches.get(key).push(obj)
}
world.clear();
for(const items of batches.values()){
 const firstItem=items[0],batch=new T.InstancedMesh(firstItem.geometry,firstItem.material,items.length);
 items.forEach((obj,j)=>{obj.updateMatrix();batch.setMatrixAt(j,obj.matrix)});
 batch.castShadow=firstItem.castShadow;batch.receiveShadow=true;world.add(batch)
}
batches.clear();
const plume=Array.from({length:14},()=>{
 const material=new T.MeshBasicMaterial({color:0xf4fafb,transparent:true,opacity:0,depthWrite:false});
 const puff=new T.Mesh(sphere,material);scene.add(puff);return puff
});
const height=[21,8,8,9,7,8,19],tags=devices.map((n,j)=>{
 let el=document.createElement('button');el.className='tag';el.innerText=n;el.onclick=()=>interact(cell(j));$('tags').append(el);return el
});
let anim=[],fans=[],anchors=[],showTags=true,running=false,tool=7,first=-1,tab=0,edits=[],scenario=0;
const river=()=>get(8)>=3&&!(get(24)>=5&&(get(23)>=4||custom7()));
const riverTags=['Intake','Outfall'].map((label,i)=>{
 const tag=document.createElement('span');tag.className='tag';tag.style.pointerEvents='none';tag.style.color=i?'var(--amber)':'var(--blue)';tag.hidden=true;
 $('tags').append(tag);return tag
});
const rock=new T.DodecahedronGeometry(.5),towerShape=new T.LatheGeometry([[4.6,0],[4.2,2],[3.5,5],[2.95,9],[2.82,12],[3.02,15],[3.1,15.5]].map(a=>new T.Vector2(...a)),36);
function build(){
 plant.clear();anim=[];fans=[];anchors=[];
 renderer.shadowMap.needsUpdate=true;
 for(let d=0;d<7;d++){
  if(cell(d)<0)continue;
  const [x,z]=coords(cell(d)),root=new T.Group();root.position.set(x,0,z);plant.add(root);
  const b=(c,u,y,v,w,h,l)=>box(c,u,y,v,w,h,l,root),c=(co,u,y,v,w,h)=>cy(co,u,y,v,w,h,root);
  b(first===d?ochre:dark,0,.3,0,9.5,.6,9.5);b(slate,0,.69,0,9.2,.2,9.2);
  if(d===0&&source()===1){
   c(ivory,0,5.4,-.7,7.5,9.2);
   mesh(sphere,ivory,0,10,-.7,7.5,7.5,7.5,root);
   for(const y of [1.35,8.9,9.8])c(y===8.9?mint:metal,0,y,-.7,7.68,.25);
   b(metal,0,2.75,3,8,4,2.8);b(ivory,0,4.85,3,8.3,.3,3.1);
   for(let i=-3;i<=3;i++)b(dark,i,3.5,4.43,.7,.8,.13);
   c(ochre,3.85,3,1,.63,4.8);
  }else if(d===0&&source()===2){
   b(slate,-1,4.8,-1.9,6,8,4.6);b(metal,-1,9,-1.9,6.4,.6,5);
   for(let y=2;y<9;y+=1.6)b(ivory,-1,y,-1.9,6.3,.24,4.9);
   c(metal,3.23,7,-2,2.1,12.8);c(ochre,3.23,12,-2,2.15,.6);c(dark,3.23,13.45,-2,1.84,.2);
   b(ivory,0,1.45,2.48,8.5,1.34,3.2);
   for(let j=0;j<9;j++)c(j%3?mint:metal,j*.82-3.4,3,2.48,2.4+.1*j,.86).rotation.z=Math.PI/2;
   b(ochre,-3.6,3,1.54,1.3,1.9,3.5);
  }else if(d===0&&flash()){
   for(const u of [-2.4,2.4]){
    c(metal,u,3.7,-1.6,3.2,5.9);mesh(sphere,ivory,u,6.65,-1.6,3.2,1.6,3.2,root);
    for(let j=1;j<4;j++)c(mint,u,1+j*1.5,-1.6,3.3,.22);
    c(ochre,u,1.7,1,.61,5).rotation.x=Math.PI/2;
    c(metal,u,2,3.3,1.2,2.65);c(red,u,3.5,3.3,1.49,.3);
   }
   c(ochre,0,5.7,-1.6,.73,5).rotation.z=Math.PI/2;
  }else if(d===0){
   b(ivory,.9,8.7,0,6.7,15.8,7.3);b(metal,.9,17,0,7.3,1,8);
   for(let k=0;k<4;k++){b(k===3?ochre:metal,.9,3.8+4*k,0,7.2,.6,7.6);b(dark,.9,3.3+4*k,3.7,6.7,.55,.1)}
   for(let v of [-3.6,3.6])for(let u of [-2.45,4.25])b(metal,u,9,v,.4,16,.4);
   c(red,-3.4,12,-2.6,2.25,23);for(let j=0;j<3;j++)c(ivory,-3.4,22.4-2.5*j,-2.6,2.28,1.2);c(dark,-3.4,23.55,-2.6,1.9,.2);
   for(let i=0;i<5;i++)c(ochre,-3.55,5+i*.2,i*.75, .55,9+i*.4);
   if(reheat7())for(let i=0;i<5;i++)b(ochre,i-1,17.8,0,.7,1.1,4.6);
  }else if(d<=3&&count8()>1){
   const trains=branches8().filter(u=>Array.from({length:game.branchGet(u,0)},(_,i)=>game.branchGet(u,5+4*i)).includes(d));
   const step=8.2/Math.max(1,trains.length);
   b(metal,0,1.35,0,8.6,1.2,8.7);
   trains.forEach((u,k)=>{
    const z8=(k-(trains.length-1)*.5)*step,co=[mint,ochre,0x85baff][u];
    b(co,0,2,z8,8.4,.15,step*.95);
    const pairs=Array.from({length:game.branchGet(u,0)},(_,i)=>game.branchGet(u,5+4*i)===d?game.branchGet(u,114+33*i):0).reduce((a,b)=>a+b,0);
    const discs=Math.min(24,8+2*pairs);
    for(let j=0;j<discs;j++)c(j%2?co:dark,-3.7+5.1*j/discs,3.45,z8,Math.min(3.9,step)*(.48+.4*j/discs),5.2/discs).rotation.z=Math.PI/2;
    const dia=Math.min(3.4,step*.85);
    c(ochre,3.17,3.45,z8,dia,2.2).rotation.z=Math.PI/2;
    for(const dx of [2.08,4.25])c(dark,dx,3.45,z8,dia+.08,.22).rotation.z=Math.PI/2;
    c(ivory,0,3.45,z8,.78,9.1).rotation.z=Math.PI/2;
   });
   for(const u of [-2.65,.48])c(metal,u,3.45,0,.9,8.5).rotation.x=Math.PI/2;
  }else if(d<=3){
   b(metal,0,1.8,0,8.3,2.1,6);b(ochre,0,2.92,0,8.6,.3,6.3);
   for(let j=0;j<10;j++){const dia=2+d*.78+j*.23;
    c(j%3?mint:dark,j*.52-3.6,4.15,0,dia,.56).rotation.z=Math.PI/2}
   c(ochre,3.17,4.15,0,3.35,2.47).rotation.z=Math.PI/2;
   for(const dx of [1.95,4.35])c(dark,dx,4.15,0,3.48,.24).rotation.z=Math.PI/2;
   b(metal,3.17,5.86,0,1.75,.46,2);
   c(ivory,0,4.15,0,1.3,9.2).rotation.z=Math.PI/2;
   for(let j=-1;j<=1;j++)b(ivory,j*2.6,1.8,3.14,1.9,.9,.3);
  }else if(d===4&&back6()){
   b(metal,0,1.6,0,8,1.6,6);
   for(let i=-1;i<=1;i++){
    c(i?ochre:ivory,0,3.6,i*2.4,2.1,7.9).rotation.z=Math.PI/2;
    c(metal,-3.85,3.6,i*2.4,2.35,.3).rotation.z=Math.PI/2
   }
   for(let i of [-1,1])c(i===1?red:mint,3.1,4,i*2.4,.78,4.2);
  }else if(d===4){
   b(metal,0,2.9,0,8,4.3,6.8);for(let j=-3;j<=3;j++)b(ivory,j*1.12,5.38,0,.61,.6,6.9);
   for(let j of [-1,1])c(0x3189ab,j*2.15,3,3.8,2.3,1).rotation.x=Math.PI/2;
  }else if(d===5){
   c(ivory,0,2.35,1.7,.72,7).rotation.z=Math.PI/2;
   c(0x448bac,-1.95,2.35,1.7,3.3,3.85).rotation.z=Math.PI/2;
   c(ochre,.35,2.35,1.7,1.36,.66).rotation.z=Math.PI/2;
   c(mint,2.35,2.35,1.7,3.12,3.2).rotation.z=Math.PI/2;
   for(const dx of [-3.56,-.38,.88,3.77])c(dark,dx,2.35,1.7,3.44,.23).rotation.z=Math.PI/2;
   c(metal,-1.32,2.35,3.39,1.45,1.2).rotation.x=Math.PI/2;c(metal,-2.64,4.08,1.7,1.25,1.16);
   for(let j=0;j<heater7();j++){const u=(j-(heater7()-1)/2)*gap7(),h=open7(j)?6.4:4.7;const width7=Math.min(1.53,gap7()*.91);
    c(open7(j)?ivory:ochre,u,h/2+.7,-1.7,width7,h);c(dark,u,h+.4,-1.7,width7+.04,.35);c(ochre,u,h+.85,-1.7,Math.min(.6,width7),.48)}
  }else if(river()){
   // Screened intake upstream, separate warm return downstream.
   const reach=99-x;
   b(ivory,0,2.65,0,7.9,3.8,8.4);b(dark,0,4.66,0,8.5,.4,8.9);
   for(const side of [-1,1]){
    const col=side<0?0x53cbfa:0xff9a47, offset=side*1.8, end=offset+side*6;
    c(col,0,5.5,offset,2.65,1.4);c(metal,0,6.29,offset,2.16,.3);
    c(col,reach/2,1.35,offset,1.28,reach).rotation.z=Math.PI/2;
    c(col,reach,1.35,offset+3*side,1.28,6).rotation.x=Math.PI/2;
    c(col,reach,.26,end,1.32,2.2);
    for(let i=6;i<reach-2;i+=8)b(dark,i,.43,offset,.56,1.47,1.66);
    for(const v of [offset,end])mesh(sphere,col,reach,1.35,v,1.4,1.4,1.4,root);
    b(metal,reach,.04,end,5.6,.66,5.6);
    if(side<0){
     b(dark,reach+1.9,.54,end,1.55,.8,5.4);
     for(let j=-2;j<=2;j++)b(ivory,reach+1.9,1,end+j,1.7,.12,.36)
    }else{
     c(col,reach+2.6,.7,end,1.38,5.2).rotation.z=Math.PI/2;
     b(0x9cc8bf,reach+6,-.35,end,4,.13,2.4)
    }
    const ball=mesh(sphere,0xf4ffff,x,1.35,z+offset,1.6,1.6,1.6);
    anim.push({ball,x1:side<0?99:x,z1:z+offset,x2:side<0?x:99,z2:z+offset,len:reach});
   }
   for(let k=-2;k<=2;k++)b(0x407284,k*1.35,2.9,4.25,.97,1.38,.16);
  }else if(get(8)!==2){
   mesh(towerShape,ivory,0,.8,0,1,1,1,root);
   c(dark,0,16.1,0,6,.12);c(get(8)?ochre:mint,0,15.65,0,6.17,.6);
   c(metal,0,1.4,0,9.2,1.1);
   for(let i=0;i<18;i++)b(dark,4.42*Math.sin(i*.349),1.4,4.42*Math.cos(i*.349),.36,1.1,.36)
  }else{
   b(metal,0,3,0,9,4.4,9);
   for(const u of [-2.2,2.2])for(const v of [-2.2,2.2]){
    c(dark,u,5.25,v,4,.4);for(const angle of [0,Math.PI/2]){let fan=b(ivory,u,5.57,v,3.62,.2,.54);fan.rotation.y=angle;fans.push(fan)}
   }
  }
  anchors[d]=new T.Vector3(x,d===6&&get(8)>=2?8:height[d],z);
 }
 // Extraction plumbing is part of the heater package. It follows the feed pump.
 if(heater7()&&cell(5)>=0){
  const [x,z]=coords(cell(5));
  for(let j=0;j<heater7();j++){
   const d=group7(port7(j));if(port7(j)<0||!d||cell(d)<0)continue;
   const [u,v]=coords(cell(d)),tx=x+(j-(heater7()-1)/2)*gap7(),tz=z-1.7;
   const rack=tz+(v-tz)*.46+j*gap7()*.36,level=3.35+j*gap7()*.19;
   const pts=[[u-1,4.1,v],[u-1,4.1,v+4.5],[u-1,level,v+4.5],[u-1,level,rack],[tx,level,rack],[tx,level,tz],[tx,open7(j)?7.55:5.85,tz]];
   for(let i=1;i<pts.length;i++){
    const a=new T.Vector3(...pts[i-1]),b=new T.Vector3(...pts[i]),mid=a.clone().lerp(b,.5);
    const pipe=cy(ochre,mid.x,mid.y,mid.z,.3,a.distanceTo(b));
    pipe.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
    mesh(sphere,ochre,a.x,a.y,a.z,.38,.38,.38)
   }
  }
 }
 ends.forEach(([a,b],j)=>{
  if(!linked(j))return;
  const [x,z]=coords(cell(a)),[u,v]=coords(cell(b)),col=!(s(80)&(1<<j))?0xff4964:cols[j<4||j>=7?0:j===6?2:1],y=1.25+j*.23;
  if(j===6&&get(8)!==2&&(s(80)&64)){
   // The cooling connection is a paired supply and return, represented by
   // one selectable route. The circulation station is integral on site.
   for(const side of [-1,1]){
    const shade=river()?(side<0?0x53cbfa:0xff9a47):(side<0?0x00b59c:0xfa573c);
    const h=river()?1.35:side<0?1.6:3.75;
    const path=[[x+side*1.8,z+side*1.8],[x+side*1.8,v+side*1.8],[x===u?u+side*1.8:u,v+side*1.8]];
    if(side<0)path.reverse();
    for(let k=0;k<2;k++){
     const [x1,z1]=path[k],[x2,z2]=path[k+1],len=Math.abs(x2-x1)+Math.abs(z2-z1);
     if(!len)continue;
     cy(shade,(x1+x2)/2,h,(z1+z2)/2,1.12,len).rotation[x1===x2?'x':'z']=Math.PI/2;
     const ball=mesh(sphere,0xffffed,x1,h,z1,1.4,1.4,1.4);
     anim.push({ball,x1,z1,x2,z2,len})
    }
    mesh(sphere,shade,x+side*1.8,h,v+side*1.8,1.3,1.3,1.3);
    if(!river()&&side<0){
     // Short inline motor package on the first cold-water segment.
     const [a,b]=path[0],[c,d]=x===u?path[2]:path[1],step=Math.min(.52,5.4/Math.hypot(c-a,d-b));
     const px=a+(c-a)*step,pz=b+(d-b)*step;
     box(dark,px,.54,pz,2.65,.84,2.65);
     cy(0x00877d,px,1.62,pz,2.4,1.65);cy(ochre,px,2.47,pz,2.55,.2);
     cy(metal,px,3.21,pz,1.8,1.35);cy(dark,px,3.97,pz,1.98,.24)
    }
   }
   return
  }
  // Outdoor tiles aggregate each group into a packaged turbine-generator.
  // Preserve axial room for the alternator and route steam via the casing.
  if((s(80)&(1<<j))&&j!==6){
   const steam=j!==4&&j!==5,level=steam?9+(a%3)*1.33:j===4?2.35:5.8;
   const plane=count8()>1?3.45:4.15;
   const start=a===0?[[x+2,5,z],[x+4.7,5,z]]:a===4?[[x,2.35,z],[x,2.35,z+4.45]]:a===5?[[x-2.64,4.5,z+1.7]]:a===2?[[x+.48,plane,z]]:[[x+.48,plane,z],[x+.48,plane,z-4.5]];
   const end=b===0?[[u-1,2.2,v+4.6],[u-1,2.2,v+2]]:b===4?[[u,5,v]]:b===5?[[u-1.32,2.35,v+4.6],[u-1.32,2.35,v+3.9]]:[[u-2.65,plane,v]];
   const [sx,,sz]=start.at(-1),[ex,,ez]=end[0],dia=b===4?1.67:j===4?1.05:j===5?.72:.89;
   const path=[...start,[sx,level,sz],[ex,level,sz],[ex,level,ez],...end];
   for(let k=1;k<path.length;k++){
    const [x1,y1,z1]=path[k-1],[x2,y2,z2]=path[k],len=Math.hypot(x2-x1,y2-y1,z2-z1);
    if(len<.001)continue;
    const pipe=cy(col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,dia,len);
    if(y1===y2){
     pipe.rotation[x1===x2?'x':'z']=Math.PI/2;
     if(len>3){
      const ball=mesh(sphere,0xfffae3,x1,y1,z1,dia*1.3,dia*1.3,dia*1.3);
      anim.push({ball,x1,z1,x2,z2,len});
     }
     for(let n=6;n<len-2;n+=10){
      const px=x1+(x2-x1)*n/len,pz=z1+(z2-z1)*n/len;
      if(anchors.some(t=>t&&Math.abs(t.x-px)<4.6&&Math.abs(t.z-pz)<4.6))continue;
      box(metal,px,y1/2,pz,.42,y1,.42);
      cy(dark,px,y1,pz,dia*1.18,.32).rotation[x1===x2?'x':'z']=Math.PI/2
     }
    }
    mesh(sphere,col,x2,y2,z2,dia,dia,dia)
   }
   return
  }
  const pts=[[x,z],[x,v],[u,v]];
  for(let k=0;k<2;k++){
   const [x1,z1]=pts[k],[x2,z2]=pts[k+1],len=Math.abs(x2-x1)+Math.abs(z2-z1);if(!len)continue;
   let p=cy(col,(x1+x2)/2,y,(z1+z2)/2,.93,len);
   p.rotation[x1===x2?'x':'z']=Math.PI/2;
   for(let n=5;n<len;n+=10){
    const l=x1+(x2-x1)*n/len,m=z1+(z2-z1)*n/len;
    box(metal,l,y/2,m,.5,y,.5);cy(dark,l,y,m,1.11,.27).rotation[x1===x2?'x':'z']=Math.PI/2;
   }
   let ball=mesh(sphere,0xfffae3,x1,y,z1,1.15,1.15,1.15);anim.push({ball,x1,z1,x2,z2,len});
  }
  mesh(sphere,col,x,y,v,1.09,1.09,1.09);
 });
}
const settings=[
 ['Reheat','Off','540 °C'],['Heater train','None','Open','Open + 1 LP','Open + 2 LP','Open + 3 LP','Open + 4 LP'],
 ['HP outlet','20 bar','30 bar','40 bar','50 bar'],['IP outlet','4 bar','7 bar','10 bar'],['Weather','Mild','Cold','Heatwave'],
 ['HP efficiency','86%','90%'],['IP efficiency','88%','92%'],['LP efficiency','84%','88%'],['Heat sink','Wet tower','Hybrid','Air-cooled','Direct river'],
 ['Run time','20%','42.4%','85%'],['Power sale / MWh','$40','$55','$80','$65','$120','$180','$250'],['Coal / MMBtu','$1.50','$2.51','$5.00']
];
settings[20]=['Heat source','Coal','Nuclear','Natural gas','Geothermal'];
settings[21]=['Investment','Retrofit','New build'];
settings[22]=['Steam class','Subcritical','Supercritical','Ultra-supercritical'];
const names=['Coal','Nuclear','Natural gas','Geothermal'];
const titles=['Coal steam','Nuclear · PWR','Gas · combined cycle','Geothermal · flash'];
const plantNames=['Boiler','Reactor','Gas + HRSG','Wellfield'];
const houseLabels=[
 ['Coal, mills & ash','Boiler air & draft fans','Emissions controls','Plant services & HVAC'],
 ['Reactor coolant pumps','Secondary water systems','Water treatment','Plant services & HVAC'],
 ['Combustion turbine auxiliaries','Boiler draft','Catalyst system','Steam turbine & services'],
 ['Brine reinjection','Boiler draft','Gas extraction','Wellfield & services']
];
const fuels=[['Coal / MMBtu','$1.50','$2.51','$5.00'],['Fuel / ref. MWh','$4.00','$6.40','$10.00'],['Gas / MMBtu','$2.00','$2.80','$6.00'],['Purchased fuel','None','None','None']];
const source=()=>get(20),flash=()=>source()===3,project=()=>get(21)===1;
const displayCap=v=>Math.abs(v)>=1000?'$'+fixed(v/1000,2)+'B':money(v);
const sourceSelect='<button id="sourceCompare">Compare new plants ↗</button>';
function setupSource(){
 devices[4]=back6()?'Process HX':'Condenser';devices[6]=back6()?'Cooling · idle':'Cooling';
 const k=source();
 devices[0]=plantNames[k];devices[5]=flash()?'Reinjection':'Feed pump';
 for(const i of [0,5]){
  const tool=$('tools').children[i];tool.innerHTML='<small>'+(i+1)+'</small>'+(i===0?plantNames[k]:flash()?'Inject':'Pump');tool.title='Place or move '+devices[i];
 }
 settings[0]=['Reheat',k===1?'Separator only':'Off',[s(61).toFixed(0)+' °C','258 °C','585 °C','Off'][k]];
 settings[2]=['HP outlet',...(k===1?[8,11,14,17]:flash()?[2,2.5,3,4]:[20,30,40,50]).map(v=>v+' bar')];
 settings[3]=['IP outlet',...(k===1?[2,3,5]:flash()?[.6,.9,1.2]:[4,7,10]).map(v=>v+' bar')];
 settings[11]=fuels[k];
 [1,.75,1.25].forEach((ratio,i)=>coolingNames[3+i]='River · '+s(69)*ratio+' m³/s');
 $('basisTitle').textContent=project()?'New build':'Retrofit';
}
function sourceCard(){
 const info=[get(22)?'Once-through boiler · 90%':'Pulverized coal · 90% boiler','Saturated steam · moisture separator','Gas turbine + heat recovery boiler','240 °C brine · single flash'][source()];
 return section('Generation')+option(20)+option(21)+(source()===0?option(22):'')+'<div class="box sourceInfo">'+info+
  '<strong>'+s(60)+' bar &nbsp;·&nbsp; '+fixed(s(61),1)+' °C</strong>'+
  '<span>'+fixed(s(57),1)+' MW thermal'+(flash()?' extracted':source()===1?' reactor':' HHV')+'</span></div>'+
  (source()===2?line('Gas turbine',mw(s(59)))+line('Steam turbine',mw(s(3)-s(59))):'')+
  (flash()?line('Brine → steam',s(71)+' → '+fixed(s(4),1)+' kg/s')+'<p class="tip">Separated brine and condensed steam return to the wells. This plant has no boiler reheat or feedwater train.</p>':'')+
  line('Full installation',displayCap(s(63)))+sourceSelect
}
function compareSources(){
 const rows=names.map((_,k)=>{
  game.sourceQuote(k);const v=game.quoted;
  if(v(74)&4096)return '<tr><td>'+titles[k]+'</td><td colspan="6" class="warn">Custom train incompatible with this source</td><td><button data-source="'+k+'">Build</button></td></tr>';
  const warning=!v(75)?'Blocked':!v(33)?'River limit':v(20)>v(67)?'Water limit':v(0)<v(52)?'Low output':'';
  const cell=(a,b,cls='')=>'<td class="'+cls+'">'+a+'<span>'+b+'</span></td>';
  return '<tr class="'+(source()===k?'selected':'')+'">'+cell(k===0&&source()===0?'Coal · '+settings[22][get(22)+1]:titles[k],warning||fixed(v(1),1)+'% net',warning?'warn':'good')+
   cell(v(60)+' bar',fixed(v(61),1)+' °C')+cell(displayCap(v(63)),fixed(v(68),0)+' MW ref.')+
   cell(money(v(10)),money(v(11))+' O&M')+cell(fixed(v(14)),fixed(v(3))+' gross')+
   cell(fixed(v(0)),fixed(v(0)*v(49)/1000,0)+' GWh/yr')+
   cell('$'+fixed(v(65))+'/MWh',money(v(64))+'/yr',v(64)>0?'good':'warn')+
   '<td><button data-source="'+k+'">'+(source()===k&&project()?'Active':'Build')+'</button></td></tr>'
 }).join('');
 modal('New construction   /   Source comparison',
  '<p>'+settings[4][get(4)+1]+' · '+(back6()?'Process heat':settings[8][(river()?3:get(8))+1])+' · '+fixed(s(49),0)+' h/yr · $'+s(50)+'/MWh · 2023 USD</p>'+
  '<div class="summary">Compare <b class="good">cost per MWh</b> across different plant sizes. Annual results include the full installation over 20 years at 7% real.</div>'+
  '<div class="matrix"><table><thead><tr><th>Heat source</th><th>Main steam</th><th>Installed</th><th>Fuel/yr</th><th>House MW</th><th>Grid MW</th><th>Cost & result</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
  '<p class="tip">Build selects the source and full construction budget. These forecasts keep your site, cooling type, turbine settings, run time and price tier. Pressure and flow choices scale to each plant. Flash uses no heaters or reheat. Thermal efficiency uses HHV for fossil plants, reactor heat for nuclear and extracted fluid heat for flash.</p>'+
  '<p class="tip">Orange warnings flag design limits or losses. Check Site before commissioning. For capital-intensive plants try 85% run time and a higher sale price under Finance.</p><button id="details">Sources & assumptions</button>',true);
 $('details').onclick=methods;
 $('message').querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{
   if(source()!==+b.dataset.source||!project()){
    record(snapshot());game.switchSource(+b.dataset.source);if(!project())game.edit(21,1);
    $('scroll').scrollTop=0;refresh('Full construction selected. Finance shows the break-even price.')
   }
   $('dialog').close()
 });
}
/*ENGINEERING*/
/*WORKSHOP*/
const tabs=['Design','Finance','Site','Test'];
function button(p,name,fn){let b=document.createElement('button');b.innerText=name;b.onclick=fn;$(p).append(b);return b}
tabs.forEach((t,j)=>button('tabs',t,()=>{tab=j;$('scroll').scrollTop=0;ui()}));
short.forEach((n,j)=>{let b=button('tools',n,()=>select(j));b.innerHTML='<small>'+(j+1)+'</small>'+n;b.title=j<7?'Place or move '+devices[j]:n});
function select(j){tool=j;first=-1;refresh(j<7?'Click a clear tile to place or move the '+devices[j].toLowerCase()+'.':j===7?'Choose any two machines. Repeat the pair to remove a line.':'Click a machine to remove it and its pipes.')}
function snapshot(){return {v:Array.from({length:29},(_,i)=>get(i)),train:plan7(),extra:extra8(),existing:game.existingGet(),running,scenario}}
function restore(o){
 if(!Array.isArray(o?.v)||![20,22,23,29].includes(o.v.length)||!o.v.every((x,i)=>Number.isInteger(x)&&x>=-1&&x<(i===19?2097152:200)))return false;
 if(o.v.length<29)o={...o,v:o.v.concat(Array(29-o.v.length).fill(0))};
 if(!load8(o)||![0,1,2].includes(o.existing??0))return false;
 game.existingPut(o.existing??0);
 o.v.forEach((v,i)=>game.put(i,v));if(!game.commit())return false;
 running=!!o.running&&!!s(21);scenario=o.scenario===1?1:0;first=-1;return true
}
function record(old){if(edits.length>59)edits.shift();edits.push(old);running=false}
function interact(c){
 const d=devices.findIndex((_,i)=>cell(i)===c);
 if(c<0)return;
 const old=snapshot();let ok=false,note='';
 if(tool===7){
  if(d<0){$('notice').textContent='Select a machine or its name tag.';return}
  if(first<0){first=d;refresh(devices[d]+' selected. Choose any other tile to add or remove a pipe.');return}
  ok=game.link(first,d);first=-1;note=ok?(s(74)&2?'Extra piping marked red. See Test for diagnostics.':'Pipe updated.'):'Choose two different machines.'
 }else if(tool===8){ok=game.place(d,-1);note=ok?'Machine removed.':'Choose a machine.'}
 else {ok=game.place(tool,c);note=ok?devices[tool]+' placed. Existing pipes follow the new route.':'Choose an empty tile.'}
 if(ok)record(old);refresh(note)
}
const fixed=(v,d=2)=>v.toFixed(d),money=v=>(v<0?'−':'')+'$'+fixed(Math.abs(v))+'M';
function line(name,value,cls=''){return '<div class="row line"><span>'+name+'</span><b class="'+cls+'">'+value+'</b></div>'}
function section(name){return '<div class="cap section">'+name+'</div>'}
function option(k){
 const choice=k===8&&river()?3:get(k);
 const order=k===10?[0,1,3,2,4,5,6]:settings[k].slice(1).map((_,i)=>i);
 return '<label class="row line">'+settings[k][0]+'<select data-k="'+k+'">'+order.map(i=>'<option value="'+i+'" '+(choice===i?'selected':'')+'>'+settings[k][i+1]+'</option>').join('')+'</select></label>'
}
const recovery=.0943929257432557, mw=n=>fixed(n)+' MW', energy=n=>Math.round(n*s(49)).toLocaleString('en-US')+' MWh';
const compareButton='<button id="compare">Compare cooling systems ↗</button>';
const coolingNames=['Wet tower','Hybrid','Air-cooled','River · 8 m³/s','River · 6 m³/s','River · 10 m³/s'];
function houseLoads(){
 const rows=['Cooling pumps','Cooling fans','Feedwater & condensate',...houseLabels[source()],'Transformer losses','Extra pipe length'];
 modal('House loads & electrical losses',
  '<p>'+mw(s(3))+' gross − '+mw(s(14))+' internal = <b class="good">'+mw(s(0))+' exported</b></p>'+
  rows.map((name,i)=>s(40+i)>0?line(name,mw(s(40+i))):'').join('')+
  line('Total · '+fixed(100*s(14)/s(3),1)+'% of gross',mw(s(14)),'good')+
  line('Internal use / yr',energy(s(14)))+line('Sales forgone / yr',money(s(14)*s(49)*s(50)/1e6))+
  '<p class="tip">Only net output earns $'+s(50)+'/MWh. The value above is already reflected in sales. House loads apply for '+fixed(s(49),0)+' operating hours per year. Offline loads are excluded.</p>')
}
function compareCooling(){
 const modes=[0,4,3,5,1,2];
 const quotes=modes.map(mode=>{
  game.quote(mode);
  return {mode,a:Array.from({length:90},(_,k)=>game.quoted(k))}
 });
 const wet=quotes[0].a;
 const signed=n=>(n>0?'+':'')+money(n);
 modal('Cooling systems   /   Investment comparison',
  '<div class="row compareHead"><span>'+settings[4][get(4)+1]+' weather · '+fixed(s(49),0)+' h/yr · $'+s(50)+'/MWh · 2023 USD</span>'+
  '<label>Cost case <select id="basis"><option value="0">New systems</option><option value="1">Costly new intake</option><option value="2">Keep existing tower</option></select></label></div>'+
  '<div id="study"></div><button id="details">Sources & assumptions</button>',true);
 function render(){
  const basis=Number($('basis').value), reuse=basis===2;
  const result=quotes.map(({mode,a})=>{
   const equal=basis===1&&mode>=3, kept=reuse&&mode===0;
   const cap=kept?0:equal?wet[35]:a[35],service=a[38]+a[39],annual=a[9]+(a[35]-cap)*recovery;
   const range=kept?'In service':money(equal?wet[36]:a[36])+' – '+money(equal?wet[37]:a[37]);
   const problem=!a[75]?'Equipment':!a[33]?(a[29]>a[30]?'Withdrawal':a[28]>34?'Outfall':'Water rise'):a[20]>s(67)?'Water use':sandbox6()?'':a[0]<a[52]?'Low MW':a[8]-a[35]+cap>a[53]?'Budget':annual<=0?'Loss':!a[26]?'Open pipes':'';
   return {mode,a,cap,range,service,annual,problem}
  });
  const base=result[0].annual,best=result.filter(r=>!r.problem).sort((a,b)=>b.annual-a.annual)[0];
  const td=(v,detail,cls='')=>'<td class="'+cls+'">'+v+'<span>'+detail+'</span></td>';
  const rows=result.map(({mode,a,cap,range,service,annual,problem})=>{
   if(a[74]&4096)return '<tr><td>'+coolingNames[mode]+'</td><td colspan="7" class="warn">Custom train cannot run at this pressure</td></tr>';
   const cooling=a[40]+a[41],chosen=get(8)===mode;
   return '<tr class="'+(chosen?'selected':'')+'">'+td(coolingNames[mode],problem||'Meets targets',problem?'warn':'good')+
    td(money(cap),range)+td(money(service),money(a[39])+' water')+
    td(fixed(cooling),money(cooling*a[49]*a[50]/1e6)+'/yr power')+td(fixed(a[14]),fixed(a[3])+' gross')+
    td(fixed(a[0]),fixed(a[1])+'% net')+td(money(annual),mode?signed(annual-base)+' vs wet':'Reference',best?.mode===mode?'good':'')+
    '<td>'+(chosen?'Selected':basis?'—':'<button data-apply="'+mode+'">Use</button>')+'</td></tr>'
  }).join('');
  const note=['The game prices each new system at the midpoint of its range.','What-if only. A new intake brings total river construction up to wet tower cost.','What-if only. The existing wet tower needs no new capital and still incurs regular O&M.'][basis];
  const summary=best?'<b class="good">'+coolingNames[best.mode]+'</b> leads among designs meeting all targets'+(best.mode?' by '+money(best.annual-base)+'/yr versus wet.':'.'):'No option meets every target. Check the limits below.';
  $('study').innerHTML='<div class="summary">'+summary+'</div><div class="matrix"><table><thead><tr><th>Heat sink</th><th>Cooling build</th><th>Cooling O&M/yr</th><th>Pumps + fans MW</th><th>House MW</th><th>Grid MW</th><th>Plant result/yr</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
   '<p class="tip">'+note+' All options use your current cycle, site and fuel price. The annual plant result deducts fuel, O&M and capital recovery over 20 years at 7% real.</p>'+
   '<p class="tip">Cooling O&M includes service and water. Cooling electricity is part of house load and reduces grid revenue once. Orange rows show forecasts that miss a target.</p>';
  $('study').querySelectorAll('[data-apply]').forEach(b=>b.onclick=()=>{
   record(snapshot());const mode=Number(b.dataset.apply);
   while(get(8)!==mode)game.edit(8,1);
   $('dialog').close();refresh(coolingNames[mode]+' selected. See Site for all targets.')
  });
 }
 $('basis').onchange=render;$('details').onclick=methods;render()
}
function riverPanel(){
 if(!river())return '';
 return '<label class="row line">Intake flow<select data-k="8" id="flow">'+[[4,.75*s(69)],[3,s(69)],[5,1.25*s(69)]].map(([v,q])=>'<option value="'+v+'" '+(get(8)===v?'selected':'')+'>'+q+' m³/s</option>').join('')+'</select></label>'+
 '<div class="box">'+section('Once-through cooling')+
 line('Intake → outfall',s(27)+' → '+fixed(s(28),1)+' °C',s(28)<=34?'good':'warn')+
 line('Rise · max 10 °C',fixed(s(28)-s(27),2)+' °C',s(28)-s(27)<=10?'good':'warn')+
 line('Withdrawal / limit',s(29)+' / '+s(30)+' m³/s',s(29)<=s(30)?'good':'warn')+
 line('Pump load',fixed(s(31))+' MW')+line('River pipes',s(34)+' m')+
 '<p class="tip">'+(s(33)?'Pass · water returns downstream.':'Outside contract limits. '+(get(4)===2?'Try hybrid cooling.':s(29)>s(30)?'Reduce intake flow.':'Increase intake flow.'))+' Maximum outfall 34 °C.</p></div>'
}
function goals(){
 const checks=[[s(75),'Pass equipment and routing checks'],[s(0)>=s(52),'Net export ≥ '+s(52)+' MW'],[s(8)<=s(53),'Investment ≤ $'+fixed(s(53),1)+'M'],[s(9)>0,'Positive annual result'],[s(20)<=s(67),'Consumption ≤ '+fixed(s(67),1)+' m³/h']];
 if(river())checks.push([s(29)<=s(30),'Withdrawal ≤ '+s(30)+' m³/s'],[s(28)<=34,'Outfall ≤ 34 °C'],[s(28)-s(27)<=10,'Temperature rise ≤ 10 °C']);
 return checks
}
function ui(){
 setupSource();
 const checks=goals(),failure=checks.find(([ok])=>!ok),count=ends.filter((_,i)=>linked(i)).length;
 $('chapter').textContent=(scenario?'02   /   Dry summer':'01   /   River Bend')+'    •    '+(running?'Online':names[source()]+' / '+fixed(s(57),0)+' MW thermal');
 const problem=warnings6()[0];
 $('brief').textContent=running?(sandbox6()?'Sandbox online · '+fixed(s(78),1)+' MWth useful heat':'Contract met. Review your dispatch report.'):problem?problem[0]+' · See Test.':!s(76)?'Water limit exceeded · See Test.':s(21)?'Ready to start.':failure?.[1]+' · Review Finance or try Sandbox.';
 $('mwtitle').textContent=running?'Grid export':!s(75)?'Offline':'Forecast net';
 $('mw').textContent=s(75)?fixed(s(0))+' MW':'0.00 MW';$('mw').className=s(75)&&s(0)>=s(52)?'good':'warn';
 $('eff').textContent=s(75)?fixed(s(1))+'%':'—';$('capex').textContent=displayCap(s(8));$('profit').textContent=s(75)?money(s(9)):'—';$('profit').className=s(9)>0?'good':'warn';
 $('status').textContent=running?'Online':s(21)?'Ready':!s(75)?'Blocked':!s(76)?'Water limit':'Unmet';$('status').className=s(21)?'good':'warn';
 $('pipes').textContent=count+' pipes · '+s(19)+' m';
 $('go').textContent=running?'View dispatch report':!s(21)?'Attempt start':sandbox6()?'Start sandbox':'Commission station';
 $('undo').disabled=!edits.length;
 [...$('tools').children].forEach((b,i)=>b.classList.toggle('active',tool===i));
 [...$('tabs').children].forEach((b,i)=>b.classList.toggle('active',tab===i));
 tags.forEach((e,j)=>{e.classList.toggle('here',j===first);e.innerText=j===5&&heater7()?'Pump + '+heater7()+' FWH':custom7()&&j>=1&&j<=3&&route6().includes(j)?devices[j]+' · '+Array.from({length:total8(0)},(_,i)=>group7(i)).filter(g=>g===j).length+' sec':j===6&&river()?'River pumps':devices[j]+(j>=1&&j<=3&&!route6().includes(j)?' · idle':'')});
 riverTags.forEach((e,j)=>e.textContent=(j?'Outfall '+fixed(s(28),1):'Intake '+s(27))+' °C');
 let pane='';
 if(!tab){
  pane=button7()+(s(89)?'<div class="labNote6">'+(count8()>1?'High moisture on at least one train':'Exhaust moisture '+fixed(100-s(6),1)+'%')+' · review wear in Test</div>':'')+sourceCard()+section('Steam cycle')+line('Train',settings[23][get(23)+1])+ (custom7()?line('Custom',desc7()):(flash()?[]:[0,1]).concat(single6()?[]:!get(23)?[2,3]:get(23)===3?[3]:[2]).map(option).join(''))+section('Cooling & weather')+(back6()?line('Process header',s(15)/100+' bar'):option(8))+option(4)+(back6()?'':compareButton+riverPanel())+line('Backpressure',s(15)+' kPa')+line('Site consumption',fixed(s(20),0)+' m³/h',checks[4][0]?'good':'warn')+
  section('Turbine groups')+ (custom7()?'':route6().map(i=>option(4+i)).join(''))+line('Shaft MW · HP / IP / LP',[23,24,25].map(k=>fixed(s(k),1)).join(' / '))+
  section('Thermal balance')+line('Process heat',fixed(s(78))+' MWth')+line('Total useful',fixed(s(79))+'%')+line('Steam',fixed(s(4),1)+' kg/s')+line('Extraction',fixed(s(7))+'%')+line('Cycle efficiency',fixed(s(2))+'%')+line('Exhaust',s(6)<0?fixed(-s(6)/100,1)+' K SH':fixed(s(6),1)+'% dry')+line('Gross output',fixed(s(3))+' MW')+line('Internal load',fixed(s(14))+' MW')+line('Heat rejected',fixed(s(5))+' MW')+line('Heat rate',fixed(s(13),0)+' kJ/kWh')
 }else if(tab===1){
  pane=section('Dispatch assumptions')+option(20)+option(21)+(flash()?[9,10]:[9,10,11]).map(option).join('')+
  line('Full installation',displayCap(s(63)))+line('New build cost / MWh','$'+fixed(s(65)))+line('New build result / yr',money(s(64)),s(64)>0?'good':'warn')+sourceSelect+(back6()?'':compareButton)+
  '<p class="tip">'+(project()?'New build includes the entire plant.':'Retrofit assumes the selected plant exists. Cooling, heaters, long pipes and added steam hardware are financed.')+'</p>'+
  section((project()?'New build':'Retrofit')+' · annual USD 2023')+line('Grid sales',money(s(12)))+line('Fuel',money(s(10)))+line('Total O&M',money(s(11)))+line('Capital recovery',money(s(8)*recovery))+line('Annual result',money(s(9)),s(9)>0?'good':'warn')+
  section('Turbines & reheat')+(project()?'':'<label class="row line">Already installed<select id="existing8" style="width:157px">'+['Turbine + reheat','Turbine only','Neither'].map((v,i)=>'<option value="'+i+'" '+(game.existingGet()===i?'selected':'')+'>'+(flash()&&!i?'Flash turbine':v)+'</option>').join('')+'</select></label>')+line('Turbine & blade change',money(s(90)))+line('Reheater change',money(s(91)))+line('Added recovery / yr',money(s(96)*recovery))+line('Train O&M change / yr',money(s(92)))+'<p class="tip">The reference turbine has three sections. Flash has no reheat. Retrofit gives no credit for removed hardware. The new-build price replaces the reference allowance.</p>'+section('Electricity balance')+line('Gross power',mw(s(3)))+line('House load & losses',mw(s(14)))+line('Grid export',mw(s(0)),'good')+'<button id="house">Inspect house loads</button>'+
  section('Cooling investment')+line('Installed estimate',money(s(35)))+line('Recovery / yr',money(s(54)))+line('Pumps + fans',mw(s(40)+s(41)))+line('Cooling energy / yr',energy(s(40)+s(41)))+line('Makeup water',fixed(s(51),0)+' m³/h')+
  section('Inside annual O&M')+line('Plant excluding upgrades',money(s(56)))+line('Heater upkeep',money(s(55)))+line('Train O&M change',money(s(92)))+line(river()?'Intake screen service':'Cooling upkeep',money(s(38)))+line('Makeup purchases',money(s(39)))+
  '<p class="tip">House power reduces grid sales once. '+(river()?'Move Cooling closer to the bank to shorten the pipes.':'Makeup includes evaporation and blowdown.')+'</p>'+
  (custom7()?section('Feedwater investment')+line('Heater capital',money(s(70)))+button7()+'<p class="tip">Compare custom designs in the workshop. Heater cost scales by type and count. See Turbines & reheat above for hardware changes.</p>':flash()||single6()?'':section('Feedwater investment')+option(1)+line('Heater capital',money(s(70)))+line('Best before limits',s(18))+line('Heater NPV',money(s(22)))+line('Next heater / yr',get(1)===5?'Max train':(s(16)>=0?'+':'−')+'$'+fixed(Math.abs(s(16)),1)+'k',get(1)<5&&s(16)<0?'warn':'good'))+
  '<p class="tip">20 years at 7% real. Annual result includes capital recovery. Heater NPV uses a no-heater reference where applicable.</p><button id="methods">Cost and model notes</button>';
 }else if(tab===3){pane=panel6()
 }else{
  pane=section('Acceptance test')+checks.map(([ok,n])=>'<div class="check '+(ok?'good':'warn')+'">'+(ok?'✓':'○')+' &nbsp; '+n+'</div>').join('')+
  section('Pipe checklist')+ends.map((pair,i)=>s(80)&(1<<i)?line(pipeName6(pair),linked(i)?'Linked':'Open',linked(i)?'good':'warn'):linked(i)?line(pipeName6(pair),'Extra','warn'):'').join('')+
  '<p class="tip">Choose Pipe and click each required pair in either order. Use Test for alternate routes. Long routes cost more beyond 260 m.</p>'+section('Scenarios')+'<button id="summer">Dry summer · restart with coal</button><button id="intro">Restart River Bend</button><button id="blank">Clear for free build</button>'
 }
 if(tab<2&&!s(75))pane='<div class="labNote6">Reference forecast only · no dispatch. See Test for faults.</div>'+pane;
 if(tab===1&&get(24))pane='<div class="labNote6">Power-only ledger · process heat sales and customer installation excluded.</div>'+pane;
 $('scroll').innerHTML=pane;
 if(tab===3)bind6();
 if($('existing8'))$('existing8').onchange=e=>{
  const old=snapshot();restore({...old,existing:+e.target.value});record(old);refresh('Retrofit allowance changed. New-build costs are independent of existing equipment.')
 };
 if($('train7'))$('train7').onclick=editor7;
 if($('quick7'))$('quick7').onclick=()=>{const old=snapshot();restore({...old,train:null});record(old);refresh('Restored the standard controls. Undo restores your custom train.')};
 if(broken7()&&tab<2){
  $('scroll').innerHTML='<div class="labNote6">'+issue7().join(' · ')+'</div>'+button7()+option(20)+(source()===0?option(22):'')+option(8)+option(4)+'<p class="tip">Performance and costs unavailable until this train solves. You can save your design and repair it later.</p><button id="standard7">Return to standard controls</button>';
  $('train7').onclick=editor7;$('standard7').onclick=()=>{const old=snapshot();restore({...old,train:null});record(old);refresh()};
  $('capex').textContent='—';
 }
 if($('sourceCompare'))$('sourceCompare').onclick=compareSources;
 if($('compare'))$('compare').onclick=compareCooling;
 if($('house'))$('house').onclick=houseLoads;
 if(scenario&&tab===0){const weather=$('scroll').querySelector('[data-k="4"]');weather.disabled=true;weather.title='Dry summer has fixed weather. Restart River Bend in Site to unlock.'}
 if($('methods'))$('methods').onclick=methods;
 if(tab===2){
  $('intro').onclick=()=>preset(0);$('blank').onclick=()=>preset(2);$('summer').onclick=()=>preset(1)
 }
}
function preset(p){
 record(snapshot());scenario=p===1?1:0;game.reset(p);if(p===2)game.edit(27,1);first=-1;
 if(p===1){game.edit(4,-1);game.edit(1,1);game.edit(9,1)}
 tool=p===2?0:7;refresh(p===2?'Sandbox · place equipment, choose your train in Test and connect pipes.':p===1?'Switch to a water-saving cooler.':'Use Pipe and select Feed pump and Boiler.')
}
function refresh(msg){build();ui();$('notice').textContent=msg||'Drag to orbit  ·  Shift-drag to pan  ·  Wheel to zoom'}
$('scroll').onchange=e=>{
 if(e.target.dataset.k==null)return;
 let k=Number(e.target.dataset.k);record(snapshot());
 if(k===23)game.wire(+e.target.value);
 else if(k===20)game.switchSource(+e.target.value);
 else for(let i=0;i<8&&get(k)!==Number(e.target.value);i++)game.edit(k,1);
 refresh(k>=23?'Test settings updated. Attempt a start to see the result.':k===20?names[source()]+' selected. '+(project()?'Full construction costs apply.':'Retrofit assumes an existing plant. Choose New build to finance construction.'):k===8&&river()?'Blue intake → condenser → orange outfall. Check flow and discharge limits.':'Updated '+settings[k][0].toLowerCase()+'. Check Finance for the annual effect.')
};
function modal(title,body,wide=false){$('dialog').classList.toggle('wide',wide);$('dialogTitle').textContent=title;$('message').innerHTML=body;if(!$('dialog').open)$('dialog').showModal();$('dialog').scrollTop=0}
$('dismiss').onclick=()=>$('dialog').close();
$('help').onclick=()=>modal('River Bend • field guide','<p>Open Design → Build turbine & heaters. Click + beside a section to split it. Use Parallel train to copy a branch, then change its live steam share. Click Rows beside a turbine section to edit stators and rotors. Choose a turbine in the diagram, then add a heater or click an existing heater to redirect its steam. Tick Rewire site when the set of casings changes. Apply stores the edit, even when the design fails. Test → Return to standard controls switches back.</p><p>Under Test you can route steam through different turbine casings, supply process heat, or try a deliberately failed start. Sandbox waives commercial targets. Choose your heat source under Design. Open Cycle charts to inspect steam states. On coal, pin a reference and switch Steam class to compare boilers. Select New build to include plant construction or Retrofit for an existing station. Connect the pump to the heat source with Pipe. For geothermal, connect Reinjection to Wellfield. Review the annual result in Finance. Click Commission when all checks pass. For once-through cooling, pick Direct river under Heat sink. The blue intake supplies the condenser and the orange pipe returns warm water downstream. Adjust intake flow to meet the river limits.</p><p>Click any equipment tool and then an empty tile to place or relocate it. Pipe toggles a connection. The Site tab lists the valid pairs, a blank site and the summer challenge. Heater packages live on the feed pump tile. The source tile contains any reheater. Geothermal uses neither heater type.</p><p>Drag to orbit, Shift-drag to pan, wheel to zoom. Keys 1–9 select tools. Z undoes an edit. Home resets the camera. Save stores one design in this browser. Values are forecasts until commissioned.</p>');
function methods(){
 modal('Engineering assumptions',`
 <p><b>Heat sources.</b> <a target="_blank" rel="noopener" href="https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24">EIA capital and O&M</a> · <a target="_blank" rel="noopener" href="https://netl.doe.gov/projects/files/CostandPerformanceBaselineFossilEnergyPlantsVolume1BituminousCoalNaturalGastoElectricity_052125.pdf#page=352">NETL combined cycle</a> · <a target="_blank" rel="noopener" href="https://sai.inl.gov/content/uploads/29/2024/12/nuclear_to_support_net_final.pdf#page=47">INL nuclear cycle</a> · <a target="_blank" rel="noopener" href="https://atb.nlr.gov/electricity/2024/geothermal">NREL geothermal</a> · <a target="_blank" rel="noopener" href="https://www.eia.gov/electricity/Annual/table.php?t=epa_08_04.html">EIA nuclear fuel</a> · <a target="_blank" rel="noopener" href="https://www.eia.gov/TODAYinEnergy/detail.php?id=64504">EIA gas price</a>. Standard prices use 2023 benchmarks. Nuclear fuel is tied to reference generation at full thermal power. Flash has zero purchased fuel and pays for wellfield operation. Equipment splits and scaling are estimates.</p>
 <p><b>Cooling construction.</b> <a target="_blank" rel="noopener" href="https://www.mcilvainecompany.com/Decision_Tree/subscriber/Tree/DescriptionTextLinks/EPRIlarge.pdf#page=49">EPRI, slide 49</a> gives system cost ranges for a coal plant. The game scales these by design heat rejection to 275 MW thermal, assumes 2013 prices and uses <a target="_blank" rel="noopener" href="https://www.bls.gov/cpi/tables/supplemental-files/historical-cpi-u-202312.pdf#page=4">CPI-U</a> to convert to 2023 dollars. These are planning estimates. River pipe length adjusts the estimate using a <a target="_blank" rel="noopener" href="https://netl.doe.gov/projects/files/CostAndPerformanceImpactofDryandHybridCoolingSystemsFinalReport_061919.pdf#page=56">NETL piping share</a> as a proxy.</p>
 <p><b>Once-through river.</b> <a target="_blank" rel="noopener" href="https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-4_tdd_2014.pdf#page=239">EPA freshwater screens</a> cost $1.60 per design gpm per year in 2009 dollars. The model assigns 40% fixed and 60% proportional to operating time. <a target="_blank" rel="noopener" href="https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-1_tdd_2001.pdf#page=63">EPA pump assumptions</a> give 15.24 m head and 70% combined efficiency at the reference route. No river withdrawal fee is assumed. All intake returns on site. The game checks a 6 K condenser approach and fictional discharge and flow limits.</p>
 <p><b>Towers and air cooling.</b> Wet service uses 2% of capital per year for routine work and chemicals under the <a target="_blank" rel="noopener" href="https://www.epa.gov/sites/default/files/2015-04/documents/cooling-water_phase-1_tdd_2001.pdf">EPA tower model</a>. <a target="_blank" rel="noopener" href="https://www.cmu.edu/epp/iecm/rubin/PDF%20files/2016/Anderson%20et%20al%20IECM%20water%20report%202016.pdf#page=17">Carnegie Mellon IECM</a> supplies a 1.5% hybrid service assumption, also used for dry cooling, and $0.30/m³ makeup water in 2012 dollars. Four cycles of concentration set makeup at 4/3 of modeled evaporation. Water use and pressure bins are simplified.</p>
 <p><b>House power.</b> <a target="_blank" rel="noopener" href="https://netl.doe.gov/projects/files/CostandPerformanceBaselineFossilEnergyPlantsVolume1BituminousCoalNaturalGastoElectricity_052125.pdf#page=198">NETL B12A, exhibit 3-66</a> supplies coal auxiliaries and wet cooling power, scaled by gross generation. Pump work comes from the cycle. Hybrid cooling takes 2% of gross and air cooling uses EPRI fan and cell midpoints. Only grid exports earn revenue.</p>
 <p>34,412 IF97 design points across four plants. Coal starts at 140 bar / 540 °C main steam, 90% boiler, 98.5% generator, 82% pumps and 96% motors. Coal uses 500 MW HHV fuel. Standard closed heaters draw from the last casing. The workshop solves each section and heater using interpolated IF97 steam states. Steam is tapped before separation and reheat. The hardware estimates use <a href="https://netl.doe.gov/projects/files/DevelopmentofAdvancedUltraSupercriticalAUSCPulverizedCoalPCPlants_111120.pdf" target="_blank" rel="noopener">NETL AUSC cases 1 and 5 and account 8.1</a>. We allocate 25% of the total plant cost difference to a reheat loop. Row, section, train and annual upkeep factors are game assumptions. See Game/Parallel.md.</p><p>Coal costs use <a target="_blank" href="https://www.eia.gov/analysis/studies/powerplants/capitalcost/pdf/capital_cost_AEO2025.pdf#page=24">EIA case 1</a> as a proxy for 180 MW. Heater costs use <a target="_blank" href="https://netl.doe.gov/sites/default/files/2020-05/0513202089243319CFE000017-HGCC-Final-Cost-Results-Report_04302020_public.pdf#page=52">DOE project accounts</a>, CPI adjustment, 1.25× retrofit and 1.5% service.</p>
 <p>The station O&M rate excludes an estimated reference wet cooling allowance before the selected costs are added. Capital recovery covers cooling, heaters and long routes. New build adds the cost of the underlying plant. Estimates omit major overhauls, special environmental works, shutdown loads and site-specific fees. See Game/Diagrams.md, Game/Sources.md and Game/Cooling.md for calculations.</p>`)
}
$('go').onclick=()=>{
 if(!s(21)){tab=3;$('scroll').scrollTop=0;ui();$('notice').textContent='Start refused. Edit your design and try again.';report6();return}
 running=true;ui();$('notice').textContent='Station commissioned · edit any setting to return to design mode.';
 if(custom7()||sandbox6()||get(24)||single6()){report6();return}
 modal('Contract met • '+(scenario?'Dry summer':'River Bend'),'<p class="good">'+fixed(s(0))+' MW delivered at '+fixed(s(1))+'% net efficiency.</p>'+line('Annual result',money(s(9)))+(river()?line('River withdrawal',s(29)+' m³/s')+line('Intake → outfall',s(27)+' → '+fixed(s(28),1)+' °C')+line('Pump load',fixed(s(31))+' MW'):line('Water use',fixed(s(20),0)+' m³/h'))+(flash()?'':line('Heater investment NPV',money(s(22))))+'<p>'+(flash()?'Flash plant online.':get(1)===s(18)?'This train maximizes heater NPV.':'Try '+s(18)+' heaters to maximize heater NPV.')+' '+(scenario?'Test a different run time in Finance.':'Open Site and try Dry summer.')+'</p>')
};
$('undo').onclick=()=>{if(edits.length&&restore(edits.pop()))refresh('Last change undone.')};
$('save').onclick=()=>{try{localStorage.setItem('heatworks.riverbend.1',JSON.stringify(snapshot()));$('notice').textContent='Saved locally in this browser.'}catch{$('notice').textContent='Storage unavailable. Allow local storage to save.'}};
$('load').onclick=()=>{try{const old=snapshot();if(!restore(JSON.parse(localStorage.getItem('heatworks.riverbend.1'))))throw Error();edits.push(old);refresh('Design restored.')}catch{$('notice').textContent='No valid local design found.'}};
let yaw=.41,pitch=.68,zoom=1,cx=3,cz=-4,width=0,heightPx=0,drag=null;
const hover=mesh(cube,0x61e7bc,0,.36,0,9.7,.28,9.7,world);hover.visible=false;
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
function pick(e){
 const b=canvas.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/width*2-1,1-(e.clientY-b.top)/heightPx*2),camera);
 let v=ray.ray.intersectPlane(plane,new T.Vector3());if(!v)return -1;
 if(tool>=7){
  const hits=ray.intersectObjects(plant.children.filter(o=>o.isGroup),true);
  if(hits.length){
   let item=hits[0].object;while(item.parent!==plant)item=item.parent;
   v=item.position
  }
 }
 const x=Math.floor(v.x/10+8),z=Math.floor(v.z/10+5.5);
 return x>=0&&x<16&&z>=0&&z<11?x+z*16:-1
}
function frameCamera(){
 width=view.clientWidth;heightPx=view.clientHeight;
 renderer.setSize(width,heightPx,false);
 const span=Math.max(172,140*width/heightPx)/zoom;
 camera.left=-span/2;camera.right=span/2;camera.top=span*heightPx/width/2;camera.bottom=-camera.top;
 camera.position.set(cx+300*Math.cos(pitch)*Math.sin(yaw),300*Math.sin(pitch),cz+300*Math.cos(pitch)*Math.cos(yaw));
 camera.lookAt(cx,3,cz);camera.updateProjectionMatrix();camera.updateMatrixWorld();
}
const clamp=(n,a,b)=>Math.min(b,Math.max(n,a));
canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,cx,cz,pan:e.shiftKey||e.button!=0};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(drag){
  let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(drag.pan){
   let scale=(camera.right-camera.left)/width;
   cx=clamp(drag.cx-scale*(dx*Math.cos(yaw)+dy*Math.sin(yaw)/Math.sin(pitch)),-95,95);
   cz=clamp(drag.cz-scale*(-dx*Math.sin(yaw)+dy*Math.cos(yaw)/Math.sin(pitch)),-70,70)
  }else{yaw=drag.yaw-dx*.006;pitch=clamp(drag.pitch+dy*.004,.26,1.46)}
  frameCamera();hover.visible=false
 }else{
  const c=pick(e);hover.visible=c>=0;
  if(c>=0){const [x,z]=coords(c);hover.position.set(x,.25,z)}
 }
};
canvas.onpointerleave=()=>hover.visible=false;
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerup=e=>{if(drag&&!drag.pan&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)interact(pick(e));drag=null};
canvas.onpointercancel=()=>drag=null;
function magnify(v){zoom=clamp(zoom*v,.6,3.7);frameCamera()}
canvas.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))};
$('zoomin').onclick=()=>magnify(1.18);$('zoomout').onclick=()=>magnify(1/1.18);
$('home').onclick=()=>{yaw=.41;pitch=.68;zoom=1;cx=3;cz=-4;frameCamera()};
$('labels').onclick=()=>{showTags=!showTags;$('labels').classList.toggle('active',showTags)};
window.onresize=frameCamera;
window.onkeydown=e=>{
 if($('bay9')&&!$('bay9').hidden||$('builder7').open||$('dialog').open||$('diagrams').open||e.target.tagName==='SELECT')return;
 if(e.key>='1'&&e.key<='9'&&e.key.length===1)select(Number(e.key)-1);
 if(e.key.toLowerCase()==='z')$('undo').click();
 if(e.key==='Home')$('home').click();
 if(e.key==='Escape')select(7)
};
let last=0;
function animate(time){
 if(!$('bay9').hidden){hall9.render(time);requestAnimationFrame(animate);return}
 if(!last||time-last>=32){
  const dt=Math.min(.1,(time-last)*.001);last=time;
  riverTags.forEach((tag,i)=>{
   tag.hidden=!showTags||!river()||cell(6)<0;
   if(tag.hidden)return;
   const p=new T.Vector3(99,3,coords(cell(6))[1]+(i?7.8:-7.8)).project(camera);
   tag.hidden=Math.abs(p.x)>1||Math.abs(p.y)>1;
   tag.style.left=clamp((p.x+1)*width/2,48,width-50)+'px';tag.style.top=(1-p.y)*heightPx/2-12+'px'
  });
  tags.forEach((tag,d)=>{
   let show=showTags&&!!anchors[d];tag.hidden=!show;
   if(show){
    const p=anchors[d].clone().project(camera);
    tag.style.left=(p.x+1)*width/2+'px';tag.style.top=(1-p.y)*heightPx/2-12+'px';
   }
  });
  anim.forEach(({ball,x1,z1,x2,z2,len})=>{ball.visible=running;const f=time*.011/len%1;ball.position.x=x1+(x2-x1)*f;ball.position.z=z1+(z2-z1)*f});
  if(running&&!back6())fans.forEach(o=>o.rotation.y+=dt*3);
  plume.forEach((o,i)=>{
    o.visible=running&&!back6()&&get(8)<2&&cell(6)>=0;
    if(!o.visible)return;
    const t=(time/5600+i/plume.length)%1,[x,z]=coords(cell(6)),r=4+9*t;
    o.position.set(x+t*t*13+Math.cos(i*2)*.85,16.8+13*t,z+Math.sin(i*4)*1.3);
    o.scale.set(r,r*.82,r);
    o.material.opacity=.19*Math.sin(t*Math.PI)*(get(8)===1?.55:1);
  });
  renderer.render(scene,camera);
 }
 requestAnimationFrame(animate)
}
renderer.shadowMap.autoUpdate=false;
frameCamera();refresh('Pipe selected   ·   Choose Feed pump, then Boiler');animate(0);
