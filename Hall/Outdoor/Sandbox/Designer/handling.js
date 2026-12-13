// Maintenance space is a geometric screen. It does not evaluate handling
// capacity or rigging. Positive/negative directions refer to machine axes.
const serviceTypes=['cond','gen','lp','ip','hp','closed','pump','cw','rh'];
function handlingSpace(p,direction=p.pullSide||1){
 const [w,d,h]=dims(p),f=frameFactor(p),vertical=['lp','ip','hp','rh'].includes(p.k);
 const len=p.k==='cond'?10*f:p.k==='gen'?w+f:p.k==='closed'?w*.92:Math.max(2,w*.72);
 const height=p.k==='cond'?4*f:p.k==='gen'?4*f:h*.5;
 const gap=p.k==='cond'?1.3*f:p.k==='gen'?1.5*f:Math.min(3,h*.44);
 const [ux,uz]=offset(p,direction,0),cx=p.x+ux*(w+len)/2,cz=p.z+uz*(w+len)/2;
 const halfX=ux?len/2:gap,halfZ=uz?len/2:gap;
 const a=vertical?workBounds(p).min.clone().setY(p.y+h):new T.Vector3(cx-halfX,p.y+height-gap,cz-halfZ);
 const b=vertical?workBounds(p).max.clone().setY(p.y+h+Math.max(3,h*.52)):new T.Vector3(cx+halfX,p.y+height+gap,cz+halfZ);
 const box=new T.Box3(a,b);
 return {box,vertical,len:vertical?b.y-a.y:len,label:vertical?'Casing lift':p.k==='cond'?'Tube pull':p.k==='gen'?'Rotor pull':p.k==='closed'?'Bundle pull':'Service pull'}
}
function serviceStudy(b,p,paths=null,direction=p.pullSide||1){
 const {box,vertical,len,label}=handlingSpace(p,direction);
 const obstructions=[],point=box.getCenter(new T.Vector3()),add=(note,at=point)=>obstructions.push({note,at});
 const min=box.min,max=box.max;
 if(min.x<estate.west||min.z<estate.north||max.x>estate.east||max.z>estate.south)add('Outside site boundary');
 for(const row of [b,...(b.district?.others||[]).map(r=>r.unit)]){
  for(const q of row.parts){
   if(q===p)continue;
   const qbox=workBounds(q).expandByScalar(-.005);
   if(qbox.intersectsBox(box))add((row===b?'':row.name+' · ')+title(q),qbox.intersect(box).getCenter(new T.Vector3()))
  }
  for(const g of row.grades||[]){
   const q=gradeBox(g);
   if(g.y<0&&min.y<0&&max.y>g.y&&min.x<q.e&&max.x>q.w&&min.z<q.s&&max.z>q.n&&
      (min.x<q.w+.35||max.x>q.e-.35||min.z<q.n+.35||max.z>q.s-.35))add('Retaining wall');
   if(g.y>0&&min.y<g.y&&max.y>0&&min.x<q.e&&max.x>q.w&&min.z<q.s&&max.z>q.n)add('Raised foundation')
  }
  for(const {v,i} of shopEntries(row)){
   const label=(row===b?'':row.name+' · ')+'Hall '+(i+1);
   if(min.x>=v.x+v.w/2||max.x<=v.x-v.w/2||min.z>=v.z+v.depth/2||max.z<=v.z-v.depth/2||max.y<=0||min.y>=v.h)continue;
   if(min.x<v.x-v.w/2+.6||max.x>v.x+v.w/2-.6||min.z<v.z-v.depth/2+.6||max.z>v.z+v.depth/2-.6)add(label+' wall');
   if(max.y>v.h-.55)add(label+' roof');
   else if(v.crane&&max.y>v.h-v.cross)add(label+' crane travel')
  }
 }
 if(paths)for(const [i,l] of b.links.entries()){
  if(l[0]===p.id||l[2]===p.id)continue; // remove the machine's own detachable lines
  const r=paths.get(lineTag(l));if(!r?.pts)continue;
  const envelope=box.clone().expandByScalar((r.diameter||.3)/2);
  for(let j=1;j<r.pts.length;j++){
   const hit=intersectsBox(r.pts[j-1],r.pts[j],envelope);
   if(hit){add('Line '+(i+1)+' · '+r.service,hit);break}
  }
 }
 return {box,obstructions,point,label,len,vertical,direction}
}
function allowanceForPull(b,g,p){
 const m=handlingSpace(p).box,l=gradeBox(g),margin=1;
 const a=Math.min(l.w,m.min.x-margin),c=Math.max(l.e,m.max.x+margin);
 const n=Math.min(l.n,m.min.z-margin),s=Math.max(l.s,m.max.z+margin);
 return {...g,x:designNumber((a+c)*.5),z:designNumber((s+n)*.5),w:designNumber(c-a),d:designNumber(s-n)}
}
