let walking=false,walkPoint=new V(),walkKeys=new Set(),walkStamp=0;
function walkMode(on){
 walking=on;walkKeys.clear();walkStamp=0;
 $('walkY').classList.toggle('on9',on);cam.fov=on?65:36;toolbar();
 if(on){
  const p=find(sel)||model.parts.find(p=>p.k==='cond')||{x:0,z:0,y:0};
  walkPoint.set(p.x+6,1.72,p.z+(p.k?size(p)[1]/2:0)+16);
  angle=.28;elevation=-.28;
  notice('Walk · WASD to move · drag to look · Esc to return');applyCamera()
 }else notice()
}
function walkTick(time){
 const dt=Math.min(.08,Math.max(0,(time-walkStamp)*.001));walkStamp=time;
 if(!walkKeys.size||files.open)return;
 const f=(+walkKeys.has('w')-walkKeys.has('s'))*dt*8,r=(+walkKeys.has('d')-walkKeys.has('a'))*dt*8;
 walkPoint.x=clamp(walkPoint.x-f*Math.sin(angle)+r*Math.cos(angle),estate.west,estate.east);
 walkPoint.z=clamp(walkPoint.z-f*Math.cos(angle)-r*Math.sin(angle),estate.north,estate.south);
 applyCamera()
}
function fitParts(ps){
 const aspect=stage.clientWidth/Math.max(1,stage.clientHeight),corners=[],bounds=new T.Box3();
 for(const p of ps){
  const [w,d,h]=size(p);
  for(const i of [-1,1])for(const j of [-1,1])for(const y of [0,h]){
   const v=new V(p.x+i*w/2,p.y+y,p.z+j*d/2);bounds.expandByPoint(v);corners.push(v)
  }
 }
 if(!corners.length){center.set(0,1,0);range=122;applyCamera();return}
 bounds.getCenter(center);
 const back=new V(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation)),
 right=new V(Math.cos(angle),0,-Math.sin(angle)),vertical=back.clone().cross(right),slope=Math.tan(cam.fov*Math.PI/360);
 const projection=corners.map(v=>v.clone().sub(center)).map(v=>[v.dot(right),v.dot(vertical),v.dot(back)]);
 let distance=0,dx=0,dy=0;
 function half(axis,off){return Math.max(...projection.map(v=>Math.abs(v[axis]-off)/(slope*(axis===0?aspect*.83:.73))+v[2]))}
 for(let pass=0;pass<3;pass++){
  distance=Math.max(half(0,dx),half(1,dy),8);
  const adjust=(axis,off)=>{const a=projection.map(v=>(v[axis]-off)/(distance-v[2]));return (Math.max(...a)+Math.min(...a))*.48*distance};
  dx+=adjust(0,dx);dy+=adjust(1,dy)
 }
 range=clamp(Math.max(half(0,dx),half(1,dy),9),4,6500);
 center.addScaledVector(right,dx).addScaledVector(vertical,dy);
 applyCamera()
}
// Fit the rendered silhouette at this orbit angle, including small fittings.
// Each vertex imposes four linear limits on camera range and pan. The QA
// camera frames the whole render target, the interactive camera the work area.
function frameEquipment(p,photo=false){
 const item=objects.get(p.id),rect=stage.getBoundingClientRect();
 if(!item||!rect.height||!rect.width){fitParts([p]);return}
 const pixel=2*Math.tan(cam.fov*Math.PI/360)/rect.height;
 const ox=photo?((rect.left+rect.right)-innerWidth)*.5*pixel:0;
 const oy=photo?(innerHeight-rect.top-rect.bottom)*.5*pixel:0;
 const wx=.42*pixel*(photo?innerWidth:rect.width),wy=.42*pixel*(photo?innerHeight:rect.height);
 const right=new V(Math.cos(angle),0,-Math.sin(angle));
 const back=new V(Math.sin(angle)*Math.cos(elevation),Math.sin(elevation),Math.cos(angle)*Math.cos(elevation));
 const vertical=back.clone().cross(right),pt=new V();
 let left=-Infinity,east=-Infinity,top=-Infinity,bottom=-Infinity;
 center.set(p.x,p.y+dims(p)[2]*.5,p.z);
 item.updateWorldMatrix(true,true);
 function includePosition(v){
  const x=right.dot(v),y=vertical.dot(v),z=back.dot(v);
  left=Math.max(left,-x+(wx+ox)*z);east=Math.max(east,x+(wx-ox)*z);
  bottom=Math.max(bottom,-y+(wy+oy)*z);top=Math.max(top,y+(wy-oy)*z)
 }
 item.traverseVisible(o=>{
  if(!o.isMesh||o.userData.pickOnly)return;
  const verts=o.geometry.attributes.position;
  for(let i=0;i<verts.count;i++)includePosition(pt.fromBufferAttribute(verts,i).applyMatrix4(o.matrixWorld).sub(center))
 });
 // The cover and steam chest can be absent while the flow to their
 // connection planes remains visible.
 if(inspection?.section&&inspection.id===p.id){
  for(const v of sockets(p))includePosition(socketLoc(p,v).sub(center))
 }
 range=clamp(Math.max((left+east)/(2*wx),(top+bottom)/(2*wy)),4,6500);
 center.addScaledVector(right,(east-left)/2+ox*range).addScaledVector(vertical,(top-bottom)/2+oy*range);
 applyCamera()
}
// Two inspection presets keep the tower's much taller discharge and
// the narrow space below the fill accessible at any equipment rotation.
function towerView(p,basin){
 const natural=p.k==='wet'&&!p.cells;
 const aspect=stage.clientWidth/Math.max(1,stage.clientHeight);
 if(basin){
  const [x,z]=natural?offset(p,10,30):offset(p,-8.06,6.23);
  center.set(p.x+x,p.y+(natural?3.5:3.28),p.z+z);
  angle=(natural?.37:.28)-p.r*Math.PI/2;
  elevation=natural?.06:.035;range=natural?26:14.8
 }else{
  angle=natural?-.54:-.41-p.r*Math.PI/2;
  elevation=natural?.19:.25;
  range=natural?Math.max(398,225/aspect):Math.max(111,193/aspect);
  center.set(p.x+(natural?14:3),p.y+(natural?100:16),p.z-(natural?5:1))
 }
 applyCamera()
}
// Visibility only. Keep the real machine in place and retain the operating state.
function endInspection(){
 if(!inspection)return;
 const previous=inspection;inspection=null;
 center.copy(previous.center);angle=previous.angle;elevation=previous.elevation;range=previous.range;
 drawPlant();display()
}
function inspectPart(p){
 if(inspection){endInspection();return}
 if(walking)walkMode(false);
 inspection={id:p.id,center:center.clone(),angle,elevation,range};
 angle=(({atom:.54,wet:-.56,dry:-.62,river:.88,gas:-.63,fire:.74,geo:.48,hybrid:-.42,gen:.78,cond:.86,open:.56,closed:.65,pump:-.54,cw:.947})[p.k]??-.56)-p.r*Math.PI/2;
 if(p.bank?.units.length>1)angle=.41-p.r*Math.PI/2;
 elevation=p.k==='river'?.55:p.k==='dry'||p.k==='hybrid'||p.cells?.425:p.k==='cond'?.235:p.k==='cw'?.379:.29;
 drawPlant();display('Inspecting '+title(p)+' · drag to orbit · Esc returns to the plant');
 frameEquipment(p)
}
function frame(full=true){
 endInspection();
 if(walking)walkMode(false);
 if(full){angle=.34;elevation=.42}
 fitParts(model.parts)
}
function aim(p){
 if(!p)return;
 if(walking)walkMode(false);
 fitParts([p]);zoomBy(1.18)
}
function zoomBy(factor){
 if(walking){cam.fov=clamp(cam.fov*factor,32,82);applyCamera();return}
 range=clamp(range*factor,.75,6500);applyCamera()
}
function setCut(on){
 cutShell=on;$('cutY').classList.toggle('on9',on);
 resetPick();drawPlant();display(on?'Cutaway · LP casing and condenser shell hidden · schematic tube bundles':'')
}
function houseMode(on){
 showHouse=on;$('houseY').classList.toggle('on9',on);drawPlant();dirty=true
}
function unitView(){
 endInspection();
 if(showHouse)houseMode(false);
 if(walking)walkMode(false);
 const island=model.parts.filter(p=>turbines.includes(p.k)||['gen','cond'].includes(p.k));
 angle=.52;elevation=.32;fitParts(island.length?island:model.parts)
}
function setupYard(){
 $('houseY').onclick=()=>{endInspection();if(cutShell)setCut(false);houseMode(!showHouse)};
 $('unitY').onclick=()=>{if(cutShell)setCut(false);unitView()};
 $('gridY').onclick=()=>{showGrid=!showGrid;$('gridY').classList.toggle('on9',showGrid);applyCamera()};
 $('cutY').onclick=()=>{
  if(walking)walkMode(false);
  setCut(!cutShell);
  if(cutShell){angle=.65;elevation=.26;aim(model.parts.find(p=>p.k==='cond'))}
  else unitView()
 };
 $('walkY').onclick=()=>{if(walking)unitView();else{resetPick();display();walkMode(true)}};
 $('valleyY').onclick=()=>{
  endInspection();if(walking)walkMode(false);
  angle=-.93;elevation=.105;center.set(32,42,0);range=Math.max(384,384/cam.aspect);applyCamera()
 };
 $('wideY').onclick=()=>{endInspection();if(walking)walkMode(false);angle=0;elevation=1.563;center.set(estate.mid,0,0);range=Math.min(6500,Math.max(2210,3360/cam.aspect));applyCamera()};
 window.addEventListener('keyup',e=>walkKeys.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>walkKeys.clear())
}
async function importHall(){
 try{
  const saved=await disk.readslot(4);
  if(!saved)throw Error('There is no Assembly Hall draft yet.');
  const b=convertLayout(upgrade11(JSON.parse(saved)));
  if(!validBay(b))throw Error('This Hall draft could not be converted.');
  replace(b);notice('Imported a copy · check port clearances, overlaps and pump curves. Undo restores the outdoor draft.')
 }catch(e){files.close();notice(e.message)}
}
