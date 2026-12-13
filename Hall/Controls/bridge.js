// The embedded UI computes the same poses for picking and for Unreal.
// Do not create WebGL contexts here. All world geometry is submitted to the game.
const viewportStub=()=>({shadowMap:{},setSize(){},setPixelRatio(){}});
const projection=(()=>{
 let previous='',backdrop='',lastCamera='',revision=0,lastBuild=-1,lastFlow='',lastRoute='';
 const queue=new Map();
 let waiting=false,started=false;
 function pack(rows){
  const floats=new Float32Array(rows),bytes=new Uint8Array(floats.buffer);
  let out='';
  for(let i=0;i<bytes.length;i+=8192)out+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(out)
 }
 async function flush(){
  if(waiting||!window.ue?.hall?.push||!queue.size)return;
  waiting=true;
  const batch=[...queue];queue.clear();
  try{
   await Promise.all(batch.map(([layer,packet])=>window.ue.hall.push(layer,packet)));
   if(!started){started=true;document.getElementById('loading').remove();console.log('Unreal renderer connected')}
  }catch(e){console.error('Scene submission: '+e);for(const [k,v] of batch)if(!queue.has(k))queue.set(k,v)}
  finally{waiting=false}
 }
 setInterval(flush,90);
 function send(key,rows){queue.set(key,pack(rows))}
 const pos=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),matrix=new T.Matrix4(),tmp=new T.Matrix4();
 function emit(rows,obj,mat){
  const geom=obj.geometry;
  let shape=geom.userData.turned??({BoxGeometry:0,CylinderGeometry:1,SphereGeometry:2,DodecahedronGeometry:2,ConeGeometry:3,LatheGeometry:4}[geom.type]);
  if(shape==null)return;
  mat.decompose(pos,quat,scale);
  const color=obj.material.color.getHex();
  if(shape===1&&scale.y>scale.x*.45&&scale.x>1.18)shape=5;
  rows.push(shape,color,pos.x,pos.y,pos.z,quat.x,quat.y,quat.z,quat.w,scale.x,scale.y,scale.z)
 }
 function collect(rows,root,skip){
  if(!root)return;
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>{
   if(!o.isMesh||o.userData.pickOnly||skip?.has(o))return;
   if(o.isInstancedMesh){
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,tmp);matrix.multiplyMatrices(o.matrixWorld,tmp);emit(rows,o,matrix)}
   }else emit(rows,o,o.matrixWorld)
  })
 }
 function render(isHall,area,cam,room,models,lines,extras,dots,puffs,hovering,fanList){
  const r=area.getBoundingClientRect(),w=innerWidth,h=innerHeight;
  if(!r.width||!r.height)return;
  const dir=cam.getWorldDirection(new T.Vector3());
  const fov=cam.isPerspectiveCamera?Math.atan(Math.tan(cam.fov*Math.PI/360)*w/r.height)*360/Math.PI:-(cam.right-cam.left)*w/r.width;
  const view=[...cam.position.toArray(),...dir.toArray(),fov,1-(r.left+r.right)/w,(r.top+r.bottom)/h-1,w/h,Number(isHall)];
  const key=view.join(',');
  if(lastCamera!==key){send('camera',view);lastCamera=key}
  const walls=isHall?room.children.map(o=>+o.visible).join(''):'site';
  if(backdrop!==walls||previous!==isHall){
   const rows=[];
   if(isHall)rows.push(0,0x778693,0,-.105,0,0,0,0,1,96,.20,64,0,0x536370,0,-.36,0,0,0,0,1,450,.28,450);
   collect(rows,room,isHall?null:new Set([hovering]));
   send('hall',rows);backdrop=walls
  }
  if(previous!==isHall||lastBuild!==revision){
   const rows=[],exclude=new Set([...dots,...fanList]);
   collect(rows,models,exclude);collect(rows,lines,exclude);
   const paths=[];
   if(lines)for(const group of lines.children){
    if(!group.userData.route)continue;
    const {c,pts,diameter}=group.userData.route;
    if(pts.length<2)continue;
    paths.push(c,pts.length,diameter);
    for(const v of pts)paths.push(v.x,v.y,v.z)
   }
   const routes=paths.join(',');
   if(lastRoute!==routes){send('routes',paths.length?paths:[0]);lastRoute=routes}
   send('equipment',rows);lastBuild=revision;
  }
  const flow=[];
  for(const o of [...extras,...dots,hovering,...fanList])collect(flow,o);
  const flowKey=flow.join(',');
  if(flowKey!==lastFlow||previous!==isHall){send('flow',flow);lastFlow=flowKey}
  // Soft steam sprites stay in the composited overlay, clear of picking.
  let steam=area.querySelector('.steam');
  if(!steam){steam=document.createElement('div');steam.className='steam';area.insertBefore(steam,area.children[1]);for(const p of puffs)steam.append(document.createElement('i'))}
  puffs.forEach((p,i)=>{
   const el=steam.children[i];el.hidden=!p.visible;if(!p.visible)return;
   const v=p.position.clone().project(cam),sz=p.scale.x*r.width*cam.projectionMatrix.elements[0]/2/(cam.isPerspectiveCamera?p.position.distanceTo(cam.position):1);
   el.style.cssText='left:'+((1+v.x)*50)+'%;top:'+((1-v.y)*50)+'%;width:'+sz+'px;height:'+sz+'px;opacity:'+p.material.opacity
  });
  previous=isHall;flush()
 }
 return {render,changed(){revision++}}
})();
