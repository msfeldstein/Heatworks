const estate={west:-1500,east:300,north:-600,south:600};
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const sandbox={console};sandbox.window=sandbox;sandbox.self=sandbox;
vm.runInNewContext(fs.readFileSync('../Game/Preview/build/three.min.js','utf8'),sandbox);
const T=sandbox.THREE,V=T.Vector3;
const cam=new T.PerspectiveCamera(36,1.7,.1,4500),stage={clientWidth:1536,clientHeight:900};
const gpu={setSize(){},setPixelRatio(){}},devicePixelRatio=1,visibility=()=>{};
const controls={},$=id=>controls[id]??={style:{},classList:{toggle(){}}},window={addEventListener(){}};
const clamp=(n,m,M)=>Math.min(M,Math.max(m,n)),center=new V();
const find=()=>null,model={parts:[{x:0,z:0,y:0,k:'test'}]},size=()=>[80,80,116],notice=()=>{},importStub=()=>{};
let lastWidth,lastHeight,inspection=null,sel=null,angle,elevation,range,dirty=false;

const page=fs.readFileSync('Content/Controls/yard.html','utf8');
function between(a,b){
 const start=page.lastIndexOf(a),end=page.indexOf(b,start+a.length);
 assert(start>=0&&end>start,a);
 return page.slice(start,end)
}
const source=between('const visitBounds=Object.freeze(','const thumbnails=')+'\n'+
 between('function rayAt(e){','function onPlane(e,y)')+'\n'+
 between('surface.onpointerdown=startNavigation;',"window.addEventListener('keydown'");
const caster=new T.Raycaster(),root={setPointerCapture(){},addEventListener(){}},surface={getBoundingClientRect:()=>({left:100,top:60,width:lastWidth,height:lastHeight,right:100+lastWidth,bottom:60+lastHeight})};
const studio={inSandbox:()=>!operator,projectionUpdate(){}},active=true,files={open:false},mode='move',ghost=null;
const toolbar=()=>{},pick9=()=>({point:pivot.clone(),id:9});
let pivot,grab,operator=null;
// Exercise the generated pointer handlers, including drag thresholds and release.
eval(source);
for(operator of [null,{paused:false}])for(const [width,height] of [[920,610],[1300,780],[1900,1020],[2530,1090]]){
 stage.clientWidth=width;stage.clientHeight=height;
 for(const dist of [1.8,3,6,35,135]){
  for(const tilt of [.08,.42,1.49]){
   angle=-.52;elevation=tilt;range=dist;center.set(12,50,-5);applyCamera();
   const e={pointerId:4,button:0,ctrlKey:!!operator,clientX:100+.64*width,clientY:60+.55*height,preventDefault(){}};
   rayAt(e);pivot=caster.ray.at(dist,new V());
   const screen=()=>{const v=pivot.clone().project(cam);return new T.Vector2(v.x*width/2,-v.y*height/2)};
   const a=screen(),old=cam.position.clone(),move={...e,clientX:e.clientX+84,clientY:e.clientY-55};
   surface.onpointerdown(e);root.onpointermove(move);root.onpointerup(move);
   assert(!grab&&$('pivotY').hidden);
   assert(old.distanceTo(cam.position)>.08&&screen().distanceTo(a)<.001,'orbit pivot');
   surface.onwheel({...e,deltaY:-100});
   assert(screen().distanceTo(a)<.001,'cursor zoom');
   const mid={...e,button:1};
   surface.onpointerdown(mid);root.onpointermove(move);root.onpointerup(move);
   const delta=screen().sub(a);
   assert(delta.x>=83.99&&delta.y<=-54.99&&Math.abs(delta.x/84+delta.y/55)<1e-6,'pan axes')
  }
 }
}
operator=null;
console.log('PASS 120 pan, zoom and orbit sequences across 4 viewport sizes, including control-room Ctrl-drag')

// Frame an off-centre object with the HUD visible, then in the full QA output.
const objects=new Map(),dims=p=>p.extent,innerWidth=1920,innerHeight=1080;
const rect={left:240,right:1580,top:100,bottom:1020,width:1340,height:920};
Object.assign(stage,{getBoundingClientRect:()=>rect,clientWidth:rect.width,clientHeight:rect.height});
for(const extent of [[80,80,116],[98.75,16.5,15.55],[5.04,3.84,3.6]]){
 const p={extent,id:1,x:-40,y:6,z:4},[w,d,h]=extent;
 const m=new T.Mesh(new T.BoxGeometry(w,h,d));
 objects.set(1,m);
 m.position.set(p.x+.5,p.y+h*.48,p.z-.2);m.rotation.y=Math.PI/2;
 for(const photo of [false,true])for(const yaw of [-1.21,.46])for(const pitch of [.24,.68]){
  angle=yaw;elevation=pitch;frameEquipment(p,photo);
  cam.updateMatrixWorld(true);
  for(let i=0;i<m.geometry.attributes.position.count;i++){
   const pt=new V().fromBufferAttribute(m.geometry.attributes.position,i).applyMatrix4(m.matrixWorld).project(cam);
   const xx=(pt.x+1)*.5*rect.width,yy=(1-pt.y)*.5*rect.height;
   const u=photo?(xx+rect.left)/innerWidth:xx/rect.width,v=photo?(yy+rect.top)/innerHeight:yy/rect.height;
   assert(u>=.079&&v>=.079&&u<=.921&&v<=.921,'clipped inspection frame')
  }
 }
}
console.log('PASS 24 inspection and gallery framing cases')
