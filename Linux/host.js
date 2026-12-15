// Linux stand-in for the Unreal CEF host. Injected before yard.html runs.
// Implements window.ue.hall and draws the submitted scene layers with three.js
// into a canvas behind the page, the way Unreal composites the CEF overlay.
(()=>{
const config=window.heatworksHost||{};
const slots=new Map(Object.entries(config.slots||{}).map(([k,v])=>[+k,v]));
const layers=new Map();
let lastPush=0,world=null,pendingCapture=null;

const decode=packet=>{
 if(!packet)return new Float32Array(0);
 const bin=atob(packet),bytes=new Uint8Array(bin.length);
 for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
 return new Float32Array(bytes.buffer)
};
const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));

window.ue={hall:{
 async push(layer,packet){
  layer=String(layer);
  if(layer==='capture')return capture(decode(packet)[0]);
  if(layer==='sandboxVerified'){window.__heatworksSignal?.(JSON.stringify({kind:'done'}));return true}
  if(layer==='camera')lastPush=performance.now();
  layers.set(layer,decode(packet));
  world?.receive(layer);
  return true
 },
 async survey(){return null},
 async readslot(i){return slots.get(+i)??''},
 async writeslot(i,contents){slots.set(+i,String(contents??''));return true},
 async exportstates(){return true}
}};

// The page resolves the capture once the driver has stored the frame.
// Animated layers stream every frame, so only the camera pose gates a capture.
async function capture(n){
 if(n===0)window.__heatworksDesign=slots.get(0)||'';
 await frame();await frame();
 while(performance.now()-lastPush<20)await frame();
 world?.draw();
 return new Promise(resolve=>{
  pendingCapture=resolve;
  window.__heatworksSignal?.(JSON.stringify({kind:'capture',n}))
 })
}
window.__heatworksCaptured=()=>{const r=pendingCapture;pendingCapture=null;r?.(true)};

const shapeSpecs=()=>{
 const legacy=[{p:[[4.34,1.85],[4.34,2.1],[4.2,2.2],[3.50,5],[3.15,7],[2.95,9],[2.84,11],[2.82,12],[2.85,13],[3.02,15],[3.1,15.5],[2.99,15.5],[2.9,15],[2.71,12],[2.84,9],[3.4,5],[4.16,1.85]]},
  {p:[[0,-.5],[.44,-.5],[.485,-.47],[.5,-.41],[.5,.41],[.485,.47],[.44,.5],[0,.5]]}];
 for(const t of [.35,.32,.245])legacy.push({p:[[0,-.5],[t-.04,-.5],[t,-.46],[t,-.2],[t+.025,0],[.43,.24],[.49,.34],[.5,.42],[.48,.48],[.43,.5],[0,.5]]});
 legacy.push({p:[[40,7],[40,7.7],[39.4,8],[36.7,17],[33.1,30],[30.3,42],[28,54],[26.45,67],[25.8,78],[25.65,85],[25.85,94],[26.55,103],[28.15,115],[28.5,115.3],[28.5,116],[27.7,116],[26.18,103],[25.5,94],[25.3,85],[25.45,78],[26.1,67],[27.65,54],[29.95,42],[32.75,30],[36.35,17],[39,7]]});
 return legacy.concat(config.sections||[])
};

function createWorld(T){
 const canvas=document.createElement('canvas');
 canvas.id='linuxViewport';
 canvas.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:-1;pointer-events:none';
 document.documentElement.prepend(canvas);
 const style=document.createElement('style');
 style.textContent='html,body{background:transparent!important}';
 document.head.append(style);
 const gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});
 gl.setPixelRatio(1);
 gl.outputColorSpace=T.SRGBColorSpace;
 gl.toneMapping=T.ACESFilmicToneMapping;
 gl.toneMappingExposure=1.05;
 gl.shadowMap.enabled=config.shadows!==false;
 gl.shadowMap.type=T.PCFShadowMap;
 // Software GL: redraw the shadow map only when static geometry changes.
 gl.shadowMap.autoUpdate=false;

 const scene=new T.Scene();
 const persp=new T.PerspectiveCamera(50,1,.25,9000);
 const ortho=new T.OrthographicCamera(-1,1,1,-1,.25,20000);
 let camera=persp,valley=false;

 const moods=[
  {sky:0x9fc3d6,fog:0xb7cdd4,sun:0xfff2dc,sunI:2.6,hemi:[0xcfe3ef,0x6d6a55,1.1]},
  {sky:0xd9a477,fog:0xd8b192,sun:0xffb070,sunI:1.9,hemi:[0xf2c9a4,0x5a4a3c,.8]},
  {sky:0x16202e,fog:0x1b2635,sun:0x8fa6d6,sunI:.35,hemi:[0x334766,0x15151a,.45]},
  {sky:0x9aa6ad,fog:0xa9b3b8,sun:0xe6ecf0,sunI:1.1,hemi:[0xc9d2d8,0x5d5d58,1.2]}];
 const hemi=new T.HemisphereLight(0xffffff,0x444444,1);
 const sun=new T.DirectionalLight(0xffffff,2.5);
 sun.castShadow=gl.shadowMap.enabled;
 sun.shadow.mapSize.set(2048,2048);
 sun.shadow.bias=-.0004;
 scene.add(hemi,sun,sun.target);
 const setMood=i=>{
  const m=moods[Math.max(0,Math.min(3,i|0))];
  scene.background=new T.Color(m.sky);scene.fog=new T.Fog(m.fog,900,5200);
  sun.color.setHex(m.sun);sun.intensity=m.sunI;
  hemi.color.setHex(m.hemi[0]);hemi.groundColor.setHex(m.hemi[1]);hemi.intensity=m.hemi[2]
 };
 setMood(0);

 const ground=new T.Mesh(new T.PlaneGeometry(12000,12000),new T.MeshStandardMaterial({color:0x5f7346,roughness:1}));
 ground.rotation.x=-Math.PI/2;ground.position.y=-.45;ground.receiveShadow=true;
 scene.add(ground);

 // Tessellation follows the macOS renderer, which is tuned for the same scenes.
 const geometries=[new T.BoxGeometry(1,1,1),new T.CylinderGeometry(.5,.5,1,16),new T.SphereGeometry(.5,14,9),new T.ConeGeometry(.5,1,16)];
 for(const s of shapeSpecs()){
  const n=s.sides??48,sweep=s.sweep??1;
  const sides=s.tower?Math.min(n,72):n>48?Math.min(Math.floor(n*2/3),64):Math.min(n,28);
  const pts=s.p.map(([x,y])=>new T.Vector2(Math.max(x,0),y));
  // Unreal lathes start on -Z; partial sweeps are centred there.
  geometries.push(new T.LatheGeometry(pts,sides,Math.PI-Math.PI*sweep,2*Math.PI*sweep))
 }
 const materials=new Map();
 const material=hex=>{
  if(!materials.has(hex)){
   const lamp=hex===0xfaf2d9||hex===0xffefc4||hex===0xff5222;
   materials.set(hex,new T.MeshStandardMaterial({color:hex,roughness:.62,metalness:.08,side:T.DoubleSide,
    emissive:lamp?hex:0x000000,emissiveIntensity:lamp?.8:0}))
  }
  return materials.get(hex)
 };

 // Site plant tints are foliage placeholders; Unreal and macOS swap in tree meshes.
 const fit=(g,y,sy=1)=>g.scale(1,sy,1).translate(0,y,0);
 const trunk={geometry:fit(new T.CylinderGeometry(.05,.07,.4,7),-.3),material:new T.MeshStandardMaterial({color:0x5b4633,roughness:1})};
 const crowns=[[fit(new T.ConeGeometry(.42,.85,9),.08),0x35552c],[fit(new T.IcosahedronGeometry(.46,1),.1,.8),0x4a7236],[fit(new T.IcosahedronGeometry(.5,1),-.05,.7),0x5d8442]]
  .map(([geometry,hex])=>({geometry,material:new T.MeshStandardMaterial({color:hex,roughness:.95,flatShading:true})}));
 const plants=new Map([[0x71bd42,0],[0x71bd43,1],[0x71bd44,2]]);
 const groups=new Map();
 const m4=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scl=new T.Vector3();
 function replaceGroup(key,group){
  const old=groups.get(key);
  if(old){scene.remove(old);old.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.ownGeometry)o.geometry.dispose()})}
  if(group){scene.add(group);groups.set(key,group)}else groups.delete(key)
 }
 function instanced(F,stride){
  const buckets=new Map();
  for(let i=0;i+11<F.length;i+=stride){
   const shape=F[i]|0,color=F[i+1]>>>0;
   if(!geometries[shape])continue;
   const k=shape*16777216+color;
   (buckets.get(k)??buckets.set(k,[]).get(k)).push(i)
  }
  const group=new T.Group();
  for(const [k,list] of buckets){
   const shape=Math.floor(k/16777216),color=k%16777216;
   const parts=plants.has(color)?[trunk,crowns[plants.get(color)]]:[{geometry:geometries[shape],material:material(color)}];
   for(const part of parts){
    const mesh=new T.InstancedMesh(part.geometry,part.material,list.length);
    list.forEach((i,j)=>{
     pos.set(F[i+2],F[i+3],F[i+4]);quat.set(F[i+5],F[i+6],F[i+7],F[i+8]).normalize();scl.set(F[i+9],F[i+10],F[i+11]);
     mesh.setMatrixAt(j,m4.compose(pos,quat,scl))
    });
    mesh.castShadow=mesh.receiveShadow=gl.shadowMap.enabled;
    mesh.frustumCulled=false;
    group.add(mesh)
   }
  }
  return group
 }
 function sweeps(F,trace){
  const header=trace?6:4,group=new T.Group(),up=new T.Vector3(0,1,0),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3();
  const segments=new Map();
  for(let at=0;at+header<=F.length;){
   const color=F[at++]|0,n=F[at++]|0,radius=F[at++]*.5;
   at+=header-3;
   if(n<2||at+n*3>F.length||!(radius>0))break;
   const hex=trace?[0xff7a3d,0x63c7ff,0xf3e27a,0xa4f2c6][color]??0xffffff:color;
   for(let j=1;j<n;j++){
    a.fromArray(F,at+(j-1)*3);b.fromArray(F,at+j*3);
    const len=a.distanceTo(b);if(len<1e-4)continue;
    d.subVectors(b,a).normalize();
    pos.addVectors(a,b).multiplyScalar(.5);quat.setFromUnitVectors(up,d);scl.set(radius*2,len,radius*2);
    (segments.get(hex)??segments.set(hex,[]).get(hex)).push(new T.Matrix4().compose(pos,quat,scl))
   }
   at+=n*3
  }
  for(const [hex,list] of segments){
   const mesh=new T.InstancedMesh(geometries[1],material(hex),list.length);
   list.forEach((m,j)=>mesh.setMatrixAt(j,m));
   mesh.castShadow=mesh.receiveShadow=gl.shadowMap.enabled&&!trace;
   mesh.frustumCulled=false;
   group.add(mesh)
  }
  return group
 }
 function applyCamera(F){
  if(F.length!==11)return;
  const w=innerWidth,h=innerHeight;
  if(F[6]<0){
   camera=ortho;
   const half=-F[6]/2,vert=half/F[9];
   Object.assign(ortho,{left:-half,right:half,top:vert,bottom:-vert})
  }else{
   camera=persp;
   const tanH=Math.tan(F[6]*Math.PI/360);
   persp.fov=2*Math.atan(tanH/F[9])*180/Math.PI;persp.aspect=F[9]
  }
  camera.position.set(F[0],F[1],F[2]);
  camera.up.set(0,1,0);
  camera.lookAt(F[0]+F[3],F[1]+F[4],F[2]+F[5]);
  camera.updateProjectionMatrix();
  // Off-centre viewport: shift the principal point instead of cropping.
  const e=camera.projectionMatrix.elements;
  if(camera.isPerspectiveCamera){e[8]=F[7];e[9]=F[8]}else{e[12]-=F[7];e[13]-=F[8]}
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  valley=F[10]>=.5;
  gl.setSize(w,h,false)
 }
 let lightDirty=true;
 function placeSun(){
  const box=new T.Box3();
  for(const k of ['equipment','station','hall'])if(groups.has(k))box.expandByObject(groups.get(k));
  const c=box.isEmpty()?new T.Vector3():box.getCenter(new T.Vector3()),r=box.isEmpty()?300:Math.min(1400,box.getSize(new T.Vector3()).length()*.6);
  sun.position.set(c.x+r*.55,c.y+r*.9,c.z+r*.4);sun.target.position.copy(c);
  Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:r*4});
  sun.shadow.camera.updateProjectionMatrix();
  gl.shadowMap.needsUpdate=true;lightDirty=false
 }
 function receive(layer){
  const F=layers.get(layer);
  if(['hall','equipment','station','district','freight','routes','rotors','dragset'].includes(layer))lightDirty=true;
  switch(layer){
   case 'camera':applyCamera(F);return;
   case 'light':setMood(F[0]);return;
   case 'routes':replaceGroup('routes',F.length>1?sweeps(F,false):null);return;
   case 'streams':replaceGroup('streams',F.length?sweeps(F,true):null);return;
   case 'rotors':replaceGroup('rotors',instanced(F,18));return;
   case 'traffic':replaceGroup('traffic',instanced(F,13));return;
   case 'dragset':case 'hall':case 'equipment':case 'flow':case 'station':case 'district':case 'freight':
    replaceGroup(layer,instanced(F,12));return;
  }
 }
 function draw(){
  if(lightDirty)placeSun();
  gl.render(scene,camera)
 }
 for(const k of layers.keys())receive(k);
 const loop=()=>{draw();requestAnimationFrame(loop)};
 if(config.live!==false)requestAnimationFrame(loop);
 return {receive,draw,get valley(){return valley}}
}

const boot=()=>{
 if(world)return;
 if(!window.THREE||!document.head)return setTimeout(boot,30);
 world=createWorld(window.THREE)
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
