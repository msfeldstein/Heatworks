// Camera geometry lives in the same Y-up metres as the assembly and picker.
let moveTool=false;
const pivotMark=$('pivotY');
function chooseDragTool(move){
 if(walking)unitView();
 if(ghost||mode==='pipe'||(move&&inspection))act('move');
 moveTool=move;
 toolbar();notice()
}
function cameraAxes(yaw,pitch){
 const back=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 const right=new V(Math.cos(yaw),0,-Math.sin(yaw));
 return {back,right,vertical:back.clone().cross(right)}
}
function currentAxes(){
 const back=cam.position.clone().sub(center).normalize();
 return cameraAxes(Math.atan2(back.x,back.z),Math.asin(clamp(back.y,-1,1)))
}
function pointerAnchor(e,hit,axes){
 // A hit carries its real depth. Empty space keeps the existing focal plane.
 const eye=cam.position,depth=eye.distanceTo(center);
 if(hit.point){
  const at=eye.clone().sub(hit.point).dot(axes.back);
  if(at>.35&&at<6500)return {point:hit.point.clone(),depth:at}
 }
 rayAt(e);
 const t=depth/Math.max(.05,-caster.ray.direction.dot(axes.back));
 return {point:caster.ray.at(t,new V()),depth}
}
function prepareNavigation(e){
 const pan=e.button!==0||e.shiftKey;
 if(pan)e.preventDefault();
 const hit=walking||ghost?{}:pick9(e);
 const moving=(typeof operator==='undefined'||!operator)&&mode==='move'&&!inspection&&!walking&&!ghost&&hit.id&&(moveTool||e.ctrlKey)&&!e.altKey;
 const kind=walking?(pan?'walkPan':'look'):pan?'pan':ghost?'place':moving?'part':'orbit';
 const part=kind==='part'?find(hit.id):null,v=part?onPlane(e,part.y):null;
 const g={kind,pointer:e.pointerId,x:e.clientX,y:e.clientY,a:angle,tilt:elevation,
  center:center.clone(),hit:mode==='pipe'||inspection||walking?{}:hit,dx:v?part.x-v.x:0,dz:v?part.z-v.z:0};
 if(kind==='pan'||kind==='orbit'){
  const axes=currentAxes(),anchor=pointerAnchor(e,hit,axes);
  const offset=anchor.point.clone().sub(cam.position);
  Object.assign(g,{axes,pivot:anchor.point,depth:anchor.depth,
   side:offset.dot(axes.right),rise:offset.dot(axes.vertical),tilt:Math.asin(axes.back.y)});
  // Units per CSS pixel at the working plane. Keep a useful minimum travel
  // when zoomed into a fitting. Shift + middle/right is a fast traverse.
  const scale=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,lastHeight);
  g.units=scale*Math.max(Math.min(6,g.depth*2.4),g.depth)*(e.shiftKey&&e.button!==0?4:1);
  if(!hit.point&&kind==='orbit'){
   g.pivot.copy(center);g.side=g.rise=0
  }
 }
 if(kind==='walkPan')g.startWalk=walkPoint.clone();
 return g
}
function startNavigation(e){
 if(grab||e.button>2)return;
 grab=prepareNavigation(e);
 if(grab.kind==='place')preview9(e);
 root.setPointerCapture(e.pointerId)
}
function dragCamera(g,dx,dy){
 if(g.kind==='pan'){
  center.copy(g.center).addScaledVector(g.axes.right,-dx*g.units).addScaledVector(g.axes.vertical,dy*g.units);
  center.x=clamp(center.x,estate.west,estate.east);center.z=clamp(center.z,estate.north,estate.south);
  center.y=clamp(center.y,Math.max(-8,.4-range*Math.sin(elevation)),230)
 }else if(g.kind==='walkPan'){
  const speed=21/Math.max(1,lastHeight);
  walkPoint.x=clamp(g.startWalk.x-speed*(dx*Math.cos(g.a)+dy*Math.sin(g.a)),estate.west,estate.east);
  walkPoint.z=clamp(g.startWalk.z-speed*(-dx*Math.sin(g.a)+dy*Math.cos(g.a)),estate.north,estate.south)
 }else if(g.kind==='look'){
  angle=g.a-dx*.006;elevation=clamp(g.tilt+dy*.005,-1.47,1.47)
 }else{
  // Rotate the eye and orientation by the same amount. The grabbed point
  // keeps its original pixel even when it was off the centre of the view.
  angle=g.a-dx*.0055;
  range=g.depth;
  const clearance=(.4-g.pivot.y)/Math.hypot(range,g.rise);
  const low=Math.asin(clamp(clearance,-1,1))+Math.atan2(g.rise,range);
  elevation=clamp(g.tilt+dy*.0045,Math.max(-1.42,low),1.563);
  const axes=cameraAxes(angle,elevation);
  center.copy(g.pivot).addScaledVector(axes.right,-g.side).addScaledVector(axes.vertical,-g.rise);
  const pt=g.pivot.clone().project(cam);
  pivotMark.style.left=(1+pt.x)*50+'%';pivotMark.style.top=(1-pt.y)*50+'%';pivotMark.hidden=false
 }
 applyCamera()
}
function wheelCamera(e){
 e.preventDefault();
 if(grab&&['orbit','pan','look','walkPan'].includes(grab.kind))return;
 const units=e.deltaMode===1?32:e.deltaMode===2?lastHeight:1;
 const factor=Math.exp(clamp(e.deltaY*units,-450,450)*.00145);
 if(walking||ghost||grab||!e.deltaY){
  zoomBy(factor);if(ghost)preview9(e);return
 }
 const axes=currentAxes(),hit=pick9(e);
 const {point,depth}=pointerAnchor(e,hit,axes);
 // Dolly toward the cursor. An off-centre valve stays under the pointer.
 const distance=clamp(depth*factor,Math.min(depth,.75),6500);
 const nextEye=cam.position.clone().lerp(point,1-distance/depth);
 const nextCenter=nextEye.addScaledVector(axes.back,-distance);
 if(nextCenter.y+distance*axes.back.y<.4)return;
 center.copy(nextCenter);elevation=Math.asin(axes.back.y);range=distance;
 applyCamera()
}
function setupNavigation(){
 $('orbitY').onclick=()=>chooseDragTool(false);
 $('move9').onclick=()=>chooseDragTool(true);
 surface.onauxclick=e=>{if(e.button===1)e.preventDefault()};
 function release(){
  pivotMark.hidden=true;
  if(grab&&['pan','orbit','look','walkPan'].includes(grab.kind))grab=null
 }
 root.addEventListener('lostpointercapture',e=>{if(!grab||e.pointerId===grab.pointer)release()});
 window.addEventListener('blur',release)
}
