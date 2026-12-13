function axisDistance(e,origin,k){
 rayAt(e);
 const dir=caster.ray.direction,dot=dir[k];
 const base=caster.ray.origin.clone().sub(origin);
 if(Math.abs(dot)>.9996)return null;
 return (base[k]-dot*base.dot(dir))/(1-dot*dot)
}
function planeDistance(e,at){
 rayAt(e);const target=new V();
 return caster.ray.intersectPlane(new T.Plane(up,-at.y),target)
}
function activeControl(){
 return S.page==='layout'&&!carry&&mode==='move'&&enabled()
}
function startGrip(e,id){
 const [kind,k]=id.split(':');
 if(kind==='part'&&!main())return;
 const item=main(),isVia=kind==='via';
 const origin=isVia?waypointPosition():new V(item.x,item.y+size(item)[2]*.55,item.z);
 if(!origin)return;
 const initial=k==='floor'?planeDistance(e,origin):axisDistance(e,origin,k);
 if(initial==null){inform('Rotate the view slightly to move on this axis.');return}
 S.drag={kind,pointer:e.pointerId,k,origin,initial,objects:selected(),start:stagePoint(e)};
 if(e.isTrusted)root.setPointerCapture(e.pointerId);e.stopPropagation();e.preventDefault();markLayer()
}
function deltaFromGrip(e,g){
 const v=new V(),step=e.altKey?.01:snap?S.step:.05;
 if(g.k==='floor'){
  const p=planeDistance(e,g.origin);if(!p)return null;v.copy(p).sub(g.initial);v.y=0
 }else{
  const u=axisDistance(e,g.origin,g.k);if(u===null)return null;
  v[g.k]=u-g.initial
 }
 for(const k of axes)v[k]=designNumber(Math.round(v[k]/step)*step);
 return v
}
function surveyHit(e){
 const p=pick9(e),o=find(p.id);
 if(o&&e.altKey)return new V(o.x,o.y,o.z);
 if(o&&e.shiftKey){
  let distance=Infinity,point;
  for(const v of sockets(o)){
   const a=socketLoc(o,v),d=a.distanceToSquared(p.point);
   if(d<distance){distance=d;point=a}
  }
  if(point)return point
 }
 if(p.point)return p.point.clone();
 const pos=onPlane(e,0);if(!pos)return null;
 if(snap&&!e.altKey){pos.x=Math.round(pos.x/S.step)*S.step;pos.z=Math.round(pos.z/S.step)*S.step}
 return parcelFits(pos.x,pos.z)?pos:null
}
function pinDistance(p){
 if(!p)return;
 if(!S.measureA){S.measureA=p;markLayer();return}
 if((model.dimensions?.length||0)>=48){inform('Remove a prior dimension to make room.');return}
 const a=S.measureA;S.measureA=null;
 if(p.distanceTo(a)<.01){markLayer();return}
 S.showRulers=true;
 edit(()=>{(model.dimensions??=[]).push({a:a.toArray().map(designNumber),b:p.toArray().map(designNumber)})},'Dimension saved · '+units(a.distanceTo(p)),true)
}
function onDown(e){
 if(S.tour)return;
 if(S.drag&&e.pointerId!==S.drag.pointer){e.stopPropagation();return}
 if(!safe()||e.button!==0||grab||S.drag||carry||!enabled()||mode!=='move')return;
 const hit=e.target.closest('[data-grip]');
 if(hit){startGrip(e,hit.dataset.grip);return}
 if(e.target!==surface)return;
 if(S.tool==='civil'){startBrush(e);return}
 if(S.tool==='tape'||S.tool==='via'){
  e.stopPropagation();e.preventDefault();
  if(S.tool==='tape')pinDistance(surveyHit(e));else placeWaypoint(e);
  return
 }
 if(S.tool==='box'||e.shiftKey){
  const start=stagePoint(e);
  if(S.tool!=='box'&&!pick9(e).id)return; // Shift + empty left drag remains pan.
  const kind=S.tool==='box'?'box':'add';
  S.drag={kind,pointer:e.pointerId,start,end:start,extend:e.shiftKey,e0:{clientX:e.clientX,clientY:e.clientY}};
  if(e.isTrusted)root.setPointerCapture(e.pointerId);e.stopPropagation();e.preventDefault();return
 }
 if((S.ids.length>1||activeControl())&&(moveTool||e.ctrlKey)){
  const id=pick9(e).id;if(id&&S.ids.includes(id)){startGrip(e,'part:floor');return}
 }
}
function onMove(e){
 const g=S.drag;
 if(!g){
  if(e.target!==surface||grab||carry||!enabled())return;
  if(S.tool==='civil'){S.cursor=siteCursor(e);markLayer()}
  if(S.tool==='tape'){S.cursor=surveyHit(e);markLayer()}
  if(S.tool==='via'){S.cursor=pointOnWorkingPlane(e);markLayer()}
  return
 }
 if(e.pointerId!==g.pointer)return;
 e.preventDefault();e.stopPropagation();
 const pt=stagePoint(e);g.end=pt;
 if(!g.moved&&Math.hypot(pt.x-g.start.x,pt.y-g.start.y)<3)return;
 g.moved=true;
 if(g.kind==='civil'){extendBrush(e,g);return}
 if(g.kind==='part'||g.kind==='via'){
  const delta=deltaFromGrip(e,g);if(!delta)return;
  if(g.kind==='via'){
   const v=g.origin.clone().add(delta);
   v.x=clamp(v.x,estate.west,estate.east);v.y=clamp(v.y,-18,150);v.z=clamp(v.z,estate.north,estate.south);
   g.via=v
  }else g.move=checkMove(g.objects,delta,0,g.k==='floor'?null:g.k,e.altKey)
  updatePreview(g);
 }else if(g.kind==='add'){
  if(!g.startCenter)g.startCenter=center.clone();
  const basis=currentAxes(),scale=depthScale(center);
  center.copy(g.startCenter).addScaledVector(basis.right,(g.start.x-pt.x)*scale).addScaledVector(basis.vertical,(pt.y-g.start.y)*scale);
  applyCamera()
 }
 markLayer()
}
function finishGesture(e){
 const g=S.drag;
 if(!g||e.pointerId!==g.pointer)return;
 endPreview(g);S.drag=null;e.stopPropagation();e.preventDefault();
 if(root.hasPointerCapture(g.pointer))root.releasePointerCapture(g.pointer);
 if(g.kind==='civil'){commitBrush(g);markLayer();return}
 if(g.kind==='box'){
  const {start:a,end:b}=g;
  const hits=g.moved?model.parts.filter(p=>{
   const pt=screen(new V(p.x,p.y+size(p)[2]*.5,p.z));
   return pt.inside&&pt.x>=Math.min(a.x,b.x)&&pt.x<=Math.max(a.x,b.x)&&pt.y>=Math.min(a.y,b.y)&&pt.y<=Math.max(a.y,b.y)
  }).map(p=>p.id):[pick9(e).id].filter(Boolean);
  S.tool='select';sdSelect(g.extend?[...S.ids,...hits]:hits)
 }else if(g.kind==='add'&&!g.moved){
  const id=pick9(g.e0).id;
  if(id){setPage('layout',false);sdSelect(S.ids.includes(id)?S.ids.filter(i=>i!==id):[...S.ids,id])}
 }else if(g.moved&&g.via)updateWaypoint(g.via);
 else if(g.moved&&g.move){
  if(g.move.inside)shiftParts(g.move.delta);
  else inform('Movement stayed outside the site. Original position retained.','warn')
 }
 markLayer()
}
function cancelGesture(){
 if(!S.drag)return false;
 const id=S.drag.pointer;endPreview(S.drag);S.drag=null;
 if(root.hasPointerCapture(id))root.releasePointerCapture(id);
 markLayer();return true
}
function handleEdit(k){
 if(S.job&&k==='send'){inform('Save a copy and return to the sandbox first.');return true}
 if(!enabled()||carry||mode!=='move')return false;
 if(S.ids.length>=2){
  if(k==='rotate')return shiftParts(new V(),1),true;
  if(k==='copy')return duplicateSelection(),true;
  if(k==='remove')return removeSet(),true;
  if(k==='down'||k==='up')return shiftParts(new V(0,k==='up'?1:-1,0)),true
 }
 return false
}
function keyboard(e){
 if(S.tour){cinemaKeys(e);return}
 if(!active||operator||e.target.closest?.('input,select,textarea,[contenteditable]'))return;
 if($('sdModal').open){e.stopImmediatePropagation();return}
 if(!safe())return;
 const k=e.key.toLowerCase(),comb=e.metaKey||e.ctrlKey;
 const stop=()=>{e.preventDefault();e.stopImmediatePropagation()};
 if(k==='escape'&&cancelGesture()){stop();return}
 if(S.drag){stop();return}
 if(!carry&&bearingKey(e)){stop();return}
 if(S.sheet&&k!=='escape'){if(!walking)stop();return}
 if(k==='tab'&&!comb&&!e.altKey){stop();command('fold','');return}
 if(!enabled()||carry)return;
 if(k==='escape'&&S.tool!=='select'){stop();setTool('select');syncUI();return}
 if(k==='escape'&&(S.focusPoint||S.probe)){stop();S.probe=null;S.focusPoint=null;redraw();return}
 if(k==='a'&&comb){stop();setPage('layout',false);sdSelect(model.parts.map(p=>p.id));return}
 if(k==='d'&&comb&&sel){stop();duplicateSelection();return}
 if(comb||e.altKey)return;
 const jog={arrowup:'z-',arrowdown:'z+',arrowleft:'x-',arrowright:'x+',pageup:'y+',pagedown:'y-'}[k];
 if(jog&&main()&&S.page==='layout'){stop();layoutAction('jog',jog);return}
 if(k==='f'&&S.ids.length>1){stop();fitParts(selected());return}
 if(k==='f'&&line>=0){stop();focusLine(line);return}
 const action={b:'box',m:'tape',j:'arrange',v:'overlay',l:'lines',i:'inspect'}[k];
 if(action){stop();command(action,'')}
}
