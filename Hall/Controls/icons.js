// Isometric parts-bin images drawn from the same model geometry on a small 2D canvas.
function icons(){
 if(thumbnails.size)return;
 const cv=document.createElement('canvas');cv.width=180;cv.height=128;
 const ctx=cv.getContext('2d'),v=new V(),sunDir=new V(-.45,.82,.56).normalize();
 for(const k of Object.keys(types)){
  const item=module9(make(k,0,0,1)),faces=[],bounds=new T.Box3().setFromObject(item),target=bounds.getCenter(new V());
  const view=new T.OrthographicCamera(-1,1,1,-1,.1,85);view.position.copy(target).add(new V(8,6,14));view.lookAt(target);view.updateMatrixWorld();
  const limits=new T.Box3();
  item.traverseVisible(o=>{
   if(!o.isMesh||o.material.map||o.scale.length()<.31)return;
   const g=o.geometry,verts=[],idx=g.index?.array,coords=g.attributes.position;
   const transform=new T.Matrix4().multiplyMatrices(view.matrixWorldInverse,o.matrixWorld);
   for(let n=0;n<coords.count;n++){
    const point=new V().fromBufferAttribute(coords,n).applyMatrix4(transform);
    limits.expandByPoint(point);verts.push(point)
   }
   for(let i=0;i<(idx?.length??verts.length);i+=3){
    const a=verts[idx?idx[i]:i],b=verts[idx?idx[i+1]:i+1],c=verts[idx?idx[i+2]:i+2];
    const normal=v.subVectors(b,a).cross(new V().subVectors(c,a)).normalize();
    if(normal.z<=0)continue;
    const color=o.material.color.clone().multiplyScalar(.53+.74*Math.max(0,normal.dot(sunDir)));
    faces.push([a,b,c,color.getStyle(),a.z+b.z+c.z])
   }
  });
  const span=limits.getSize(new V()),off=limits.getCenter(new V()),s=Math.min(165/span.x,115/span.y);
  ctx.clearRect(0,0,180,128);ctx.save();ctx.translate(90,64);ctx.scale(s,-s);ctx.translate(-off.x,-off.y);ctx.lineWidth=.65/s;
  for(const [a,b,c,color] of faces.sort((a,b)=>a[4]-b[4])){
   ctx.fillStyle=ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.fill();ctx.stroke()
  }
  ctx.restore();thumbnails.set(k,cv.toDataURL())
 }
}
