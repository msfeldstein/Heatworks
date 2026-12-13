// Called only on an assembly revision. Submit the immutable blade / rotor
// transforms separately from stationary steel and from the live flow overlay.
function rotorPacket(models,plan,exclude){
 const out=[],v=new T.Vector3(),unit=new T.Vector3();
 models.updateMatrixWorld(true);
 models.traverseVisible(o=>{
  const m=o.userData.motion;
  if(!m||!o.isMesh)return;
  const train=plan.shaft.get(m.id);
  v.fromArray(m.pivot).applyMatrix4(o.parent.matrixWorld);
  unit.set(0,0,0).setComponent(m.axis-1,1).transformDirection(o.parent.matrixWorld);
  const axis=train?train[1]:Math.round(unit.x+2*unit.y+3*unit.z);
  const start=out.length;
  emit(out,o,o.matrixWorld);
  if(start!==out.length){
   exclude.add(o);
   out.push(train?train[0]:m.id,m.slot,axis,v.x,v.y,v.z)
  }
 });
 return out
}
