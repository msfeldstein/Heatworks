const bayScene=new T.Scene(),hall=new T.Group(),rig=new T.Group(),pipes=new T.Group(),stage=$('floor9'),surface=$('canvas9');
const V=T.Vector3,up=new V(0,1,0),cam=new T.PerspectiveCamera(36,1,.18,255),caster=new T.Raycaster();
const gpu=new T.WebGLRenderer({canvas:surface,antialias:true,alpha:true,preserveDrawingBuffer:true});
gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.shadowMap.autoUpdate=false;
bayScene.background=new T.Color(0xa4c9dc);bayScene.fog=new T.FogExp2(0xb1c7d5,.0068);bayScene.add(hall,rig,pipes);
const light=new T.DirectionalLight(0xfff0d6,2.6);light.position.set(-35,65,35);light.castShadow=true;
Object.assign(light.shadow.camera,{left:-52,right:52,top:42,bottom:-42,near:1,far:165});light.shadow.mapSize.set(2048,2048);light.shadow.bias=-.00024;light.shadow.normalBias=.037;
const rim=new T.DirectionalLight(0x88ceff,1.15);rim.position.set(5,10,-20);
bayScene.add(light,rim,new T.HemisphereLight(0xeef8ff,0x8694ab,1.78));
const iron=0x324556,ink=0x1c2c37,cream=0xe5e8e2,steel=0x819aa7,ice=0xb5c9d2,green=0x138d89,gold=0xffb01a,safety=0xe75b30,sky=0x3295b3;
const rings=new T.TorusGeometry(.5,.043,8,32),disc=new T.PlaneGeometry(),texCache=new Map();
function plate(root,text,x,y,z,w,h,fg='#ebf4f7',bg='#233747',rot=0,flat=false){
 const key=[text,fg,bg,(w/h).toFixed(1)].join('|');
 if(!texCache.has(key)){
  const cv=document.createElement('canvas');cv.width=512;cv.height=Math.max(48,Math.round(512*h/w));const g=cv.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);g.fillStyle=fg;g.font='900 '+Math.floor(cv.height*.72)+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,cv.height*.54,478);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
  texCache.set(key,new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}))
 }
 const q=new T.Mesh(disc,texCache.get(key));q.position.set(x,y,z);q.rotation.y=rot;if(flat)q.rotation.x=-Math.PI/2;q.scale.set(w,h,1);root.add(q);return q
}
function beam(root,color,a,b,r,roundPost=false){
 const start=new V(...a),end=new V(...b),mid=start.clone().lerp(end,.5);
 const line=mesh(roundPost?round:cube,color,mid.x,mid.y,mid.z,r,start.distanceTo(end),r,root);
 line.quaternion.setFromUnitVectors(up,end.sub(start).normalize());return line
}
function batch(root){
 const items=new Map();
 for(const a of [...root.children]){
  if(!a.isMesh||a.material.map)continue;
  const key=a.geometry.uuid+a.material.uuid;
  if(!items.has(key))items.set(key,[]);items.get(key).push(a)
 }
 for(const arr of items.values()){
  if(arr.length<3)continue;
  const group=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length);
  arr.forEach((a,i)=>{a.updateMatrix();group.setMatrixAt(i,a.matrix);root.remove(a)});
  group.castShadow=arr[0].castShadow;group.receiveShadow=true;root.add(group)
 }
}
function backdrop(){
 const b=(...a)=>box(...a,hall),rod=(...a)=>beam(hall,...a);
 const map=document.createElement('canvas');map.width=map.height=768;const g=map.getContext('2d');
 g.fillStyle='#7d8a91';g.fillRect(0,0,768,768);
 for(let i=0;i<33000;i++){g.fillStyle=i%2?'#324b5814':'#f9f8f312';g.fillRect(rand()*768,rand()*768,1+rand()*4,1+rand()*4)}
 for(let i=0;i<=8;i++){g.fillStyle=i%4?'#e1e9f827':'#263a4663';g.fillRect(i*96,0,i%4?2:3,768);g.fillRect(0,i*96,768,i%4?2:3)}
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle='#eaf6ff80';g.fillRect(i*96-6,j*96,14,2);g.fillRect(i*96,j*96-6,2,14)}
 const tx=new T.CanvasTexture(map);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(6,4);tx.anisotropy=8;
 const floor=new T.Mesh(disc,new T.MeshStandardMaterial({map:tx,roughness:.86}));floor.scale.set(96,64,1);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;hall.add(floor);
 const walls=[];
 for(let i=0;i<4;i++){
  const wall=new T.Group();walls.push(wall);hall.add(wall);
  const ext=i%2?32:48,dist=i%2?48:32;
  wall.rotation.y=i*Math.PI/2;wall.translateZ(-dist);
  const bar=(...a)=>box(...a,wall);
  bar(0x607785,0,8,-.6,ext*2,16,.8);bar(iron,0,1.8,0,ext*2,3.6,.6);
  bar(cream,0,3.8,.35,ext*2,.22,.14);bar(gold,0,3.45,.35,ext*2,.15,.14);
  for(let x=-ext;x<ext;x+=8){
   bar(iron,x,9,.3,.5,18,1.3);
   for(let j=0;j<3;j++){
    bar(0xc6e7f5,x+1.48+j*2.5,11,.1,2.36,7,.24).castShadow=false;
    bar(steel,x+.26+j*2.5,10.8,.3,.11,7,.16)
   }
   for(let t=0;t<4;t++)bar(iron,x+4,7.5+t*2.35,.31,8,.11,.26);
   beam(wall,iron,[x,6,1],[x+2.2,8.7,1],.24);
   bar(ink,x+4,5.4,.28,7.3,2.4,.14);
   for(let t=0;t<6;t++)bar(0x455e70,x+4,4.5+t*.36,.4,7.2,.14,.12);
   bar(0xfff7d9,x+4,3.25,.55,2,.13,.15)
  }
  bar(iron,0,8,1.25,ext*2,.76,.74);bar(gold,0,8.34,1.3,ext*2,.14,.82);
  for(let j=-1;j<=1;j++){
   const x=j*16;
   plate(wall,'BAY   0'+(j+2),x+4,5.48,.6,5.1,1.65,'#fcdf88','#1e3445');
   bar(ink,x,2.1,.84,4.7,4.2,.34);
   for(let t=0;t<12;t++)bar(slate,x,.18+t*.32,1.08,4.1,.295,.13)
  }
  wall.traverse(o=>{o.castShadow=false});batch(wall)
 }
 for(const sign of [-1,1]){
  b(0x344553,0,.006,sign*21,90,.025,.49);b(gold,0,.026,sign*20.4,89,.018,.13);
  b(gold,sign*31,.02,0,.15,.02,40.8);
  for(let j=-21;j<=21;j++)b(cream,j*2,.02,sign*20.05,.92,.012,.1);
  for(let j=-12;j<=12;j++){
   b(0x435260,j*3.4,.015,sign*24,3.1,.03,1.3);
   for(let k=-3;k<=3;k++)b(steel,j*3.4+k*.41,.041,sign*24,.09,.018,1.3)
  }
 }
 for(const x of [-28,28])for(const z of [-17,17]){
  b(gold,x,.026,z,2.8,.018,.24);b(gold,x+Math.sign(x)*1.3,.026,z-Math.sign(z)*1.32,.24,.018,2.8)
 }
 plate(hall,'02   /   ASSEMBLY',-17,.036,17,13,1.65,'#ecefe2aa','#0000',0,true);
 plate(hall,'HEATWORKS',0,.035,-16,18,2.4,'#f4f3e68a','#0000',0,true);
 const crane=new T.Group();hall.add(crane);
 for(const x of [-33,33]){
  b(iron,x,5,-20,.65,10,.72);b(ink,x,1,-20,1,2,1);b(gold,x,1.9,-20,1.1,.4,1.1);
  rod(iron,[x,5,-20],[x-Math.sign(x)*5,10,-20],.38)
 }
 box(gold,0,10.5,-20,67,1.35,1.2,crane);box(ink,0,9.74,-20,67,.18,1.2,crane);
 box(iron,14,9.4,-20,3,.73,2,crane);for(const x of [13.55,14.45])box(ink,x,7,-20,.07,5,.07,crane);
 box(gold,14,4.4,-20,1.35,1.2,.7,crane);mesh(rings,ink,14,3.34,-20,1.3,1.3,2,crane);
 plate(crane,'HEATWORKS    //    40 t',0,10.52,-19.38,12,1.12,'#20313a','#e8ab26');
 for(let i=-4;i<=4;i++){
  const x=i*7;
  b(iron,x,1.3,-27,4.8,2.6,2.8);b(i%2?green:steel,x,1.5,-26.86,4.7,2.1,2.9);
  for(let j=-2;j<=2;j++)b(ink,x+j*.8,1.46,-25.36,.13,1.98,.1);
  if(i%2)for(let j=0;j<3;j++)cy(ice,x-1.3+j*1.3,3.3,-27,1.05,2.7,hall).rotation.x=Math.PI/2
 }
 batch(hall);
 return ()=>{walls.forEach((wall,i)=>wall.visible=(i%2?cam.position.x:cam.position.z)*(i===1||i===2?-1:1)>-25);crane.visible=cam.position.z>-18}
}
const visibility=backdrop();
function module9(p){
 const root=new T.Group(),k=p.k,[name,w,d,h]=types[k],x=w/2,z=d/2;
 const b=(...a)=>box(...a,root),c=(...a)=>cy(...a,root),bar=(...a)=>beam(root,...a),ax=(co,u,y,v,diam,len)=>{const t=c(co,u,y,v,diam,len);t.rotation.z=Math.PI/2;return t};
 const vent=(x,y,z,l,n)=>{b(ink,x,y,z,l,.93,.08);for(let j=0;j<n;j++)b(steel,x-l*.45+l*.9*j/(n-1),y,z+.05,.07,.82,.08)};
 const rail=(x1,x2,y,v)=>{for(let i=0;i<=4;i++)b(gold,x1+(x2-x1)*i/4,y+.43,v,.065,.91,.065);for(const h of [.44,.87])b(gold,(x1+x2)/2,y+h,v,x2-x1,.06,.07)};
 const ladder=(u,v,y,h)=>{for(let j of [-.29,.29])b(gold,u+j,y+h/2,v,.064,h,.064);for(let j=0;j<h;j+=.38)b(cream,u,y+j,v,.56,.055,.055)};
 const trim=turbines.includes(k)?green:heaters.includes(k)?sky:sources.includes(k)?safety:gold;
 b(ink,0,.15,0,w,.3,d);b(steel,0,.35,0,w-.16,.17,d-.16);b(trim,0,.45,z-.09,w-.18,.12,.14);
 for(const u of [x-.3,-x+.3])for(const v of [z-.3,-z+.3])c(iron,u,.49,v,.27,.14);
 if(k==='fire'||k==='gas'){
  const H=k==='fire'?7.9:5.4;
  b(cream,.36,H/2+.5,-.25,3.95,H,3.36);
  for(let i=0;i<6;i++)b(ice,-1.22+i*.61,H/2+.5,1.46,.045,H,.08);
  for(const y of [1,H*.53,H+.45]){
   b(iron,.36,y,-.2,4.4,.23,3.94);b(steel,.35,y,1.8,4.65,.15,.82);
   rail(-1.94,2.64,y+.06,2.16)
  }
  for(const i of [-1.6,2.36])for(const v of [-1.87,1.6])b(iron,i,H/2+.5,v,.18,H,.19);
  ladder(1.97,2.26,.53,H+.16);vent(.1,H*.32,1.57,2.38,10);
  for(let i=0;i<5;i++)b(safety,-1+i*.64,H+.82,-.25,.37,.63,2.93);
  const ch=k==='gas'?6.4:10.3;
  c(iron,-2.28,ch/2+.4,-.78,1.26,ch);c(ice,-2.28,ch*.65,-.78,1.3,ch*.68);
  for(let j=0;j<3;j++)c(safety,-2.28,ch-.46-j*.82,-.78,1.39,.43);
  c(ink,-2.28,ch+.27,-.78,1.37,.34);
  for(let i=0;i<3;i++)c(gold,-2.2+i*.29,2.34,1,.22,3.9);
  plate(root,k==='fire'?'B • 01':'HRSG',.22,H*.81,1.54,2.56,1.11,'#152b35','#ffb937');
  if(k==='gas')for(let j=0;j<12;j++)ax(j%3?green:iron,-2.85+j*.49,1.23,1.7,1.46,.5)
 }else if(k==='atom'||k==='geo'){
  if(k==='atom'){
   c(cream,0,3.25,0,5.2,5.5);mesh(sphere,cream,0,6,0,5.2,5.1,5.2,root);
   for(const y of [1.3,4.5,5.94])c(y===4.5?sky:steel,0,y,0,5.28,.31);
   b(iron,-.15,1.8,2.15,2,2.8,1.3);vent(0,2.3,2.86,1.6,5);ladder(-1.68,2.22,.5,5.5)
  }else for(const u of [-1.42,1.42]){
   c(ice,u,2.75,-.5,2.18,4.7);mesh(sphere,cream,u,5.1,-.5,2.18,1.4,2.18,root);
   for(const y of [1,3,4.8])c(green,u,y,-.5,2.29,.2);
   c(safety,u,1.46,1.36,.5,2.14);ax(gold,u,2.38,1.36,.41,2.46)
  }
 }else if(turbines.includes(k)){
  const i=turbines.indexOf(k),shade=[0x128179,0x158999,0x297591][i];
  b(iron,0,.81,0,w-.5,.7,d-.58);
  for(const j of [-1,1]){b(steel,j*x*.75,1.47,0,.62,1.24,d-.72);b(ice,j*x*.75,1.08,0,.79,.23,d-.43)}
  ax(ink,0,2,0,.94,w);
  for(let j=0;j<10;j++){
   const rad=1.38+j*(.076+i*.053),a=(j-4.5)*w*.071;
   ax(j%4===0?iron:shade,a,2,0,rad,w*.076);
   if(j%4===0)ax(steel,a-.085,2,0,rad+.02,.045)
  }
  b(shade,0,2,0,w*.76,.13,2.33+.42*i);
  for(let j=0;j<7;j++)c(ice,(j-3)*.45,2.1,1+i*.2,.11,.12);
  for(const v of [-1,1])ax(gold,0,1.35,v*(z-.37),.12,w*.83);
  // The ends carry the rotor. Live steam and crossover pipes use steam chests.
  for(const j of [-1,1]){
   ax(steel,j*(x-.27),2,0,.81,.64);ax(ink,j*(x-.07),2,0,1.02,.13);
   b(steel,j*(x-.29),1.38,0,.47,.92,.87)
  }
  if(k==='lp'){
   c(shade,0,3.4,0,1.28,1.21);c(steel,0,3.86,0,1.5,.18);
   b(0x387394,0,1.25,p.y>=5?0:-.78,3.4,1.46,p.y>=5?2.83:2.15);
   if(p.y>=5){b(iron,0,.28,0,3.35,.53,2.74);c(steel,0,.11,0,2.37,.28)}
   else b(iron,0,1.3,-1.83,2.89,1.56,.24)
  }else{
   b(shade,-1.05,2.85,0,1.14,.88,1.15);c(steel,-1.05,3.24,0,1,.52);
   if(k==='ip'){c(shade,1.05,3,0,1.08,1.18);c(steel,1.05,3.53,0,1.17,.13)}
   else b(shade,1.06,1.75,-1.08,.88,.89,1.28)
  }
  plate(root,k.toUpperCase(),-.7,.95,z-.25,1.05,.52)
 }else if(k==='gen'){
  b(iron,0,.86,0,5.4,.89,3.2);
  ax(steel,-2.28,2,0,.68,1.24);
  ax(0xd7a13b,.05,2.08,0,2.84,4.21);
  for(const j of [-1,1]){
   ax(iron,j*2.07,2,0,2.49,.38);ax(ice,j*2.27,2,0,1.58,.22);
   ax(steel,j*2.43,2,0,1.15,.26);b(steel,j*2.4,1.24,0,.52,1.2,1.2)
  }
  for(let j=-3;j<=3;j++)ax(j%3?0xe9b94e:iron,j*.58,2.08,0,2.98,.088);
  ax(ink,2.64,2,0,.82,.47);b(steel,0,3.56,0,3.75,.65,1.84);
  vent(0,3.42,.94,3.4,15);b(ice,0,3.92,0,3.96,.14,1.92);
  b(iron,.03,2.03,1.46,2.9,.86,.25);plate(root,'GEN',.03,2.03,1.6,2.63,.72,'#ffe293','#1b303e');
  for(let j=-1;j<=1;j++){c(iron,j*.47,3.04,-1.18,.24,.86);c(gold,j*.47,3.51,-1.18,.32,.11)}

 }else if(k==='rh'){
  b(ink,0,2.45,0,w-.8,4,d-.8);
  for(let j=0;j<8;j++){ax(j%2?gold:safety,0,1+j*.46,1.43,.28,2.7);c(safety,j%2?1.25:-1.25,1.15+j*.46,1.43,.3,.5)}
  for(const j of [-1.46,1.46])b(steel,j,2.47,0,.25,4.12,d-.6);
  b(ice,0,4.56,0,3.3,.28,3);rail(-1.46,1.46,4.61,1.35)
 }else if(k==='cond'||heaters.includes(k)){
  const big=k==='cond',r=big?2.86:1.85;
  for(const j of [-1,1])b(iron,j*x*.57,1,0,.46,1.2,d-.76);
  ax(big?0x4885a6:k==='open'?cream:0x5aa4ae,0,2,0,r,w-.75);
  for(let j of [-1,-.55,.55,1])ax(Math.abs(j)===1?iron:steel,j*(x-.45),2,0,r+.13,.18);
  if(big){b(0x316d90,x-.3,1.92,0,.55,2.4,2.44);b(steel,0,3.28,-.13,3.45,.92,1.81);vent(0,3.35,.81,2.8,12)}
  else if(k==='open'){c(green,.42,3.39,0,1.15,1.67);c(iron,.42,4.13,0,1.23,.17);ladder(-1.2,1.19,.53,2.7)}
  else for(let j=-1;j<=1;j++)ax(cream,0,2+j*.23,1,.13,2.85);
  for(const u of [-1,1])c(sky,x*.65*u,1.13,z-.3,.32,1.41)
 }else if((k==='pump'||k==='cw')&&p.bank?.units.length>1){
  // Sectional bank with a suction manifold at the front and separate
  // delivery header behind the motors. Colours show the dispatch result.
  const bank=solution?.banks?.get(p.id),feed=k==='pump',n=p.bank.units.length;
  const pitch=3.38/n,diam=Math.min(1.04,pitch*.8),front=feed?1.21:1.25,back=-1.14;
  const pipe=(a,q,r=.42,color=green)=>bar(color,a,q,r,true);
  const supply=feed?sky:0x0b938b;
  b(iron,0,.66,0,3.85,.38,d-.28);
  ax(supply,0,1.46,front,.54,3.68);ax(supply,0,1.46,back,.54,3.68);
  if(feed){
   pipe([-.48,1.66,z],[-.48,1.46,front],.59,sky);
   c(sky,-1.44,2.05,back,.45,1.21);pipe([-1.44,2.65,back],[-1.44,2.65,0],.45,sky);c(sky,-1.44,2.83,0,.45,.4)
  }else for(const end of [-1,1]){
   const dz=end===1?front:back;
   ax(supply,end*1.93,1.46,.55,.66,.46);
   pipe([end*1.79,1.46,.55],[end*1.79,1.46,dz],.54,supply);
   for(const off of [.55,dz])mesh(sphere,supply,end*1.79,1.46,off,.55,.55,.55,root)
  }
  p.bank.units.forEach((u,i)=>{
   const x=(i-(n-1)/2)*pitch,active=bank?.ids.includes(i),color=u.mode===3?safety:active?0x15bf9b:u.mode===1?gold:steel;
   pipe([x,1.46,back],[x,1.46,front],Math.min(.38,diam*.58),supply);
   for(const side of [-1,1])c(iron,x,1.46,side*.79,diam*.69,.11).rotation.x=Math.PI/2;
   c(supply,x,1.34,0,diam*1.15,.85);
   c(steel,x,1.69,0,diam*1.23,.12);
   c(ink,x,1.92,0,diam*.58,.42);c(gold,x,1.88,0,diam*.78,.16);
   c(color,x,2.46,0,diam,.9);
   for(const y of [2.1,2.36,2.62,2.89])c(iron,x,y,0,diam*1.06,.07);
   c(color,x,2.97,0,diam*.86,.12);
   plate(root,'P'+(i+1),x,2.52,diam*.52,diam*.92,diam*.43,'#fff','#1a3542');
   b(color,x,.74,z-.12,pitch*.82,.14,.15)
  });
 }else if(k==='pump'){
  b(iron,0,.76,0,w-.34,.63,d-.6);
  // Driver on the right, barrel on the left. A short guard covers the coupling.
  ax(green,1.18,1.66,0,1.49,1.42);
  for(let i=0;i<8;i++)ax(0x165765,.63+i*.16,1.66,0,1.65,.07);
  b(green,1.24,2.4,0,.72,.41,.79);ax(steel,1.94,1.66,0,1.26,.18);
  ax(gold,.23,1.66,0,.62,.63);
  ax(sky,-.97,1.66,0,1.45,1.9);
  for(let i=0;i<5;i++)ax(i===0||i===4?iron:steel,-1.86+i*.435,1.66,0,1.54,.105);
  c(sky,-1.44,2.52,0,.6,.99);c(steel,-1.44,2.84,0,.82,.12);
  c(sky,-.48,1.66,1.01,.8,1.12).rotation.x=Math.PI/2;
  c(steel,-.48,1.66,1.42,.88,.15).rotation.x=Math.PI/2;
  plate(root,'BFP',.82,.8,1.32,1.29,.42)
 }else if(k==='cw'){
  // Horizontal split-case circulating pump. Both nozzle flanges are in
  // the lower casing and the motor shaft runs across the pipe axis.
  const shaft=(col,y,z,dia,len)=>{c(col,0,y,z,dia,len).rotation.x=Math.PI/2};
  b(iron,0,.64,0,3.6,.37,3.38);
  shaft(0x15576a,1.61,-1.08,1.52,1.33);
  for(let i=0;i<7;i++)shaft(i===0?iron:green,1.61,-1.72+.19*i,1.66,.085);
  b(green,0,2.44,-1.16,.92,.38,.7);shaft(gold,1.58,-.19,.65,.61);
  ax(0x099d91,0,1.46,.55,.99,4.12);
  for(const j of [-1,1]){
   ax(iron,j*1.55,1.46,.55,1.24,.13);
   b(steel,j*1.49,.92,.55,.28,.48,.66)
  }
  shaft(green,1.72,.73,2.07,1.25);
  b(steel,0,1.76,.78,2.39,.13,1.52);
  for(const x of [-1.08,1.08])for(const z of [.23,.76,1.31])c(ice,x,1.86,z,.135,.14);
  shaft(iron,1.72,1.39,1.78,.12);shaft(0x14ac99,1.72,1.48,1.48,.12);
  shaft(steel,1.72,1.61,.76,.2);shaft(iron,1.72,1.72,.55,.1);
  b(ink,0,.85,1.76,2,.54,.17);plate(root,'CW PUMP',0,.85,1.86,1.95,.49,'#8ef6de');
 }else if(k==='wet'||k==='hybrid'){
  mesh(towerShape,cream,0,.95,0,.58,(h-1.15)/15.5,.58,root);
  c(steel,0,.68,0,5.65,.45);c(iron,0,h-.17,0,3.68,.24);c(ink,0,h-.1,0,3.39,.19);
  for(let j=0;j<18;j++)b(iron,2.44*Math.cos(j*.349),1.26,2.44*Math.sin(j*.349),.16,1.37,.16).rotation.z=.22;
  c(k==='hybrid'?gold:green,0,h-1,0,3.67,.35);
  ax(0x099d91,-2.23,1.46,1.1,.88,1.56);
  ax(0xe86d46,-2.1,3.95,-1.1,.85,1.82);
  ax(steel,-2.5,3.95,-1.1,1.06,.12);
  b(steel,-2.62,2.44,-1.1,.15,2.76,.28);
  if(k==='hybrid')for(const a of [-1,1])vent(a*1.12,1.2,2.42,1.82,7)
 }else if(k==='dry'){
  b(steel,0,1.93,0,4.6,2.61,3.52);vent(0,1.78,1.77,4.23,16);
  for(const u of [-1.12,1.12]){c(iron,u,3.2,0,2.1,.37);for(let i=0;i<3;i++)b(ice,u,3.46,0,1.82,.1,.23).rotation.y=i*Math.PI/3}
 }else{
  b(steel,0,1.83,0,4.45,2.71,3.8);b(cream,0,3.27,0,4.64,.23,4.13);vent(0,2,1.94,3.84,14);
  for(let u of [-1.26,1.26])c(sky,u,3.47,0,1.26,.37)
 }
 for(const v of sockets(p)){
  const a=new V(v.x,v.y,v.z),dir=direction({...p,r:0},v),rad=['cool','warm'].includes(v.service)?.91:['tap','drain'].includes(v.service)?.36:k==='lp'&&v.key==='s'?1.35:k==='lp'||k==='cond'&&v.service==='steam'?1.05:v.service==='shaft'?.66:.62;
  for(const [l,len,r,col] of [[-.29,.66,rad,iron],[0,.14,rad*1.35,services[v.service][2]],[.08,.05,rad*.83,ink]]){
   const pos=a.clone().addScaledVector(dir,l);c(col,pos.x,pos.y,pos.z,r,len).quaternion.setFromUnitVectors(up,dir)
  }
 }
 root.userData.id=p.id;return root
}
