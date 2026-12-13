// Inspection lives in the viewport. Never serialize an exploded pose or
// mutate a hydraulic endpoint to display one.
const inspectionCAD={mode:'solid',yaw:90,pitch:0,slide:0,flip:1,fade:16,gap:7,axis:'x',poses:new Map(),last:'',ids:[],at:new V()};
function cadPlane(){
 const c=inspectionCAD,a=c.yaw*Math.PI/180,b=c.pitch*Math.PI/180;
 const n=new V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)).multiplyScalar(c.flip);
 return {n,level:c.at.dot(n)+c.slide*c.flip}
}
function cadSend(){
 const c=inspectionCAD,{n,level}=cadPlane();
 const packet=[c.mode==='section'?1:c.mode==='ghost'?2:0,n.x,n.y,n.z,c.mode==='ghost'?4500:level,c.fade/100];
 const key=packet.join(',');
 if(c.last!==key){projection.designView(packet);c.last=key}
}
function cadHidden(point){
 if(inspectionCAD.mode!=='section')return false;
 const {n,level}=cadPlane();return point.dot(n)>level+.0005
}
function closeReview(rebuild=true){
 if(!S.reviewCAD)return;
 const c=inspectionCAD,apart=c.mode==='apart';
 c.mode='solid';c.poses.clear();S.reviewCAD=false;cadSend();markLayer();
 if(rebuild)drawPlant()
}
function cadPositions(){
 const c=inspectionCAD;
 c.poses.clear();
 if(c.mode!=='apart')return;
 const axis=c.axis,parts=c.ids.map(find).filter(Boolean).sort((a,b)=>a[axis]-b[axis]||a.id-b.id);
 let prior=null;
 const moved=parts.map(p=>{
  const q={...p},a=workBounds(p);
  if(prior)q[axis]+=prior.max[axis]+c.gap-a.min[axis];
  prior=workBounds(q);return q
 });
 if(!moved.length)return;
 const offset=layoutBounds(parts).getCenter(new V())[axis]-layoutBounds(moved).getCenter(new V())[axis];
 for(const q of moved){
  q[axis]+=offset;
  if(Math.abs(q[axis])>1900)return false;
  c.poses.set(q.id,q)
 }
 return true
}
function reviewPanel(){
 const c=inspectionCAD,mode=c.mode;
 const on=(label,v)=>btn('designMode',label,v,v===mode?'sdOn':'');
 const control=(label,k,min,max,step,suffix)=>'<div class="hwRange">'+
  '<label><span>'+label+'</span><b id="hwRead'+k+'">'+c[k]+suffix+'</b></label>'+
  '<input type="range" data-inspect="'+k+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+c[k]+'"></div>';
 const active=c.ids.map(find).filter(Boolean);
 return section('Inspect · '+active.length+' selected',row(on('Slice','section'),on('X-ray','ghost'),on('Spread','apart'))+
  btn('designClose','Restore solid view','','sdFull sdAccent','Exit inspection · Esc'))+
  (mode==='section'?section('Cut plane',row(...['x','z','y'].map(k=>btn('designAxis',axisLabels[k],k)))+
   btn('designFace','Face camera','','sdFull')+
   control('Azimuth','yaw',-180,180,1,'°')+control('Slope','pitch',-90,90,1,'°')+
   control('Offset','slide',-Math.max(30,c.radius),Math.max(30,c.radius),.05,' m')+
   row(btn('designFlip','Reverse'),btn('designReset','Centre'))+
   help('Slice through equipment and pipes. Orange shows the cut edge. Set zero at the centre of the selected equipment.')):
   mode==='ghost'?section('Transparent equipment',control('Opacity','fade',2,60,1,'%')+
   help('Look through casings and pipe runs. Use machine cutaways to inspect detailed internal assemblies.')):
   section('Spread equipment',row(...axes.map(k=>btn('designAxis',axisLabels[k],k,c.axis===k?'sdOn':'')))+
    control('Spacing','gap',.5,40,.25,' m')+btn('designFrame','Frame spread','','sdFull')+
    help('Machines separate along the chosen axis. Lines to each base show the installed locations. Piping is hidden until you leave this view.')))+
  section('Reference',label('East',units(c.at.x))+label('South',units(c.at.z))+label('Height',units(c.at.y))+
   help('Orbit, pan or zoom. Inspection leaves saved positions and plant calculations unchanged.'))
}
function inspectChange(e){
 const t=e.target,k=t.dataset.inspect;if(!k||!S.reviewCAD)return;
 e.stopPropagation();
 if(!['yaw','pitch','slide','gap','fade'].includes(k)||!Number.isFinite(t.valueAsNumber))return;
 const c=inspectionCAD;c[k]=t.valueAsNumber;
 const out=$('hwRead'+k);if(out)out.textContent=c[k]+(k==='fade'?'%':k==='yaw'||k==='pitch'?'°':' m');
 if(k==='gap'){
  if(c.queued)return;
  c.queued=true;requestAnimationFrame(()=>{c.queued=false;if(c.mode==='apart')reviewUpdate(true)})
 }else{cadSend();markLayer()}
}
function reviewUpdate(rebuild=false){
 const c=inspectionCAD;
 if(c.mode==='apart'){
  rebuild=true;
  if(!cadPositions()){
   c.mode='section';c.poses.clear();inform('Spread exceeds view bounds. Use fewer parts or a smaller spacing.','warn');syncUI()
  }
 }else c.poses.clear();
 cadSend();if(rebuild)drawPlant();markLayer()
}
function reviewButtons(k,v){
 const c=inspectionCAD;
 if(k==='designOpen'){
  if(!enabled()||!inSandbox()||!model.parts.length||carry||mode!=='move')return true;
  const ids=(S.ids.length?selected():model.parts).filter(p=>!masked(p));
  if(!ids.length){inform('Show at least one machine first.','warn');return true}
  const box=layoutBounds(ids);box.getCenter(c.at);
  c.radius=Math.ceil(box.getSize(new V()).length()*.55);c.slide=0;c.flip=1;c.ids=ids.map(p=>p.id);
  drawing.open=false;setTool('select');S.reviewCAD=true;c.mode='section';
  $('sdPage').scrollTop=0;reviewUpdate(true);syncUI();return true
 }
 if(!S.reviewCAD)return false;
 let rebuild=c.mode==='apart';
 switch(k){
 case 'designMode':
  if(!['section','ghost','apart'].includes(v))return true;
  if(v==='apart'&&c.ids.length<2){inform('Select at least two machines before opening Spread.','warn');return true}
  c.mode=v;break;
 case 'designAxis':
  if(!axes.includes(v))return true;
  if(c.mode==='apart')c.axis=v;
  else{c.yaw=v==='z'?90:0;c.pitch=v==='y'?90:0;c.flip=1;c.slide=0}break;
 case 'designFace':c.yaw=Math.round(Math.atan2(Math.cos(angle),Math.sin(angle))*180/Math.PI);c.pitch=Math.round(elevation*180/Math.PI);c.flip=1;break;
 case 'designFlip':c.flip*=-1;break;
 case 'designReset':c.slide=0;break;
 case 'designFrame':if(c.poses.size)fitParts([...c.poses.values()]);return true;
 case 'designClose':closeReview();syncUI();return true;
 default:
  if(!['projection','bearing','sound','light','fold'].includes(k)){closeReview();syncUI()}
  return false
 }
 reviewUpdate(rebuild);syncUI();
 if(c.mode==='apart'&&c.poses.size)fitParts([...c.poses.values()]);
 return true
}
function reviewOverlay(){
 const c=inspectionCAD;
 if(c.mode==='ghost')return '';
 if(c.mode==='apart'){
  let svg='';
  for(const [id,q] of c.poses){
   const p=find(id),a=new V(p.x,p.y,p.z),b=new V(q.x,q.y,q.z);
   svg+=worldLine(a,b,'#ffcb80',1.4,'5 4')+marker(a,'#ffcb80')+chip(projected(b),title(p),'#d0eef7',15)
  }
  return svg
 }
 const {n,level}=cadPlane(),p=c.at.clone().addScaledVector(n,level-c.at.dot(n));
 const u=n.clone().cross(Math.abs(n.y)>.99?new V(0,0,1):new V(0,1,0)).normalize(),v=u.clone().cross(n);
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.clone().addScaledVector(u,x*c.radius).addScaledVector(v,y*c.radius));
 let svg='';
 for(let i=0;i<4;i++)svg+=worldLine(corners[i],corners[(i+1)%4],'#f3bf6e',1.5,'5 4');
 return svg+marker(p,'#ffce85')+chip(projected(p),'Section  '+bare(c.slide)+' m','#ffd79e',-22)
}
