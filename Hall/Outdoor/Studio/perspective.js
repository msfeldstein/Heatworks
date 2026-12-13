const perspective=cam;
const ortho=new T.OrthographicCamera(-1,1,1,-1,.2,18000);
ortho.fov=36;
function projectionMode(flat){
 if(walking)walkMode(false);
 cam=flat?ortho:perspective;
 applyCamera();S.compassYaw=null;markLayer()
}
function projectionUpdate(){
 if(cam.isOrthographicCamera){
  const half=Math.tan(cam.fov*Math.PI/360)*range;
  cam.left=-half*cam.aspect;cam.right=-cam.left;cam.bottom=-half;cam.top=half;
  // Zoom by width, keeping tall roofs and upper decks in front of the eye.
  cam.position.copy(center).addScaledVector(cameraAxes(angle,elevation).back,Math.max(500,range));
  cam.lookAt(center)
 }
 S.layerDirty=true
}
function orthoWheel(e){
 if(!cam.isOrthographicCamera||walking||grab||ghost)return false;
 e.preventDefault();rayAt(e);
 const old=range,from=caster.ray.origin.clone().sub(cam.position);
 range=clamp(range*Math.exp(clamp(e.deltaY*(e.deltaMode===1?32:1),-450,450)*.00145),.75,6500);
 center.addScaledVector(from,1-range/old);applyCamera();
 return true
}
function orthoAnchor(e,hit,axes){
 rayAt(e);
 if(hit.point)return {point:hit.point.clone(),depth:cam.position.distanceTo(center)};
 return {point:center.clone(),depth:range}
}
function orthoDrag(g,dx,dy){
 if(!cam.isOrthographicCamera||g.kind!=='orbit')return false;
 angle=g.a-dx*.0055;elevation=clamp(g.tilt+dy*.005,.015,1.57079);
 const next=cameraAxes(angle,elevation);
 center.copy(g.pivot).addScaledVector(next.right,-g.side).addScaledVector(next.vertical,-g.rise);
 const pt=g.pivot.clone().project(cam);
 pivotMark.style.left=(1+pt.x)*50+'%';pivotMark.style.top=(1-pt.y)*50+'%';pivotMark.hidden=false;
 applyCamera();return true
}
function setView(which){
 if(walking)walkMode(false);
 const target={plan:[0,Math.PI/2-1e-6],west:[-Math.PI/2,0],east:[Math.PI/2,0],
  north:[Math.PI,0],south:[0,0],iso:[Math.PI/4,Math.atan(1/Math.sqrt(2))]}[which];
 if(!target)return;
 angle=target[0];elevation=target[1];
 if(which!=='iso')projectionMode(true);else applyCamera()
}
function updateCompass(){
 const key=[S.sheet,walking,inspection?.id,range.toFixed(2),Math.round(angle*100),Math.round(elevation*100),cam.isOrthographicCamera].join(':');
 if(S.compassYaw===key)return;S.compassYaw=key;
 const az=angle*180/Math.PI;
 const axis=currentAxes(),origin=[39,39];
 const cardinal=[['N',0,-1,'north'],['E',1,0,'east'],['S',0,1,'south'],['W',-1,0,'west']];
 $('sdCompass').innerHTML='<svg viewBox="0 0 78 78" width="74" height="74" aria-label="View compass">'+
  '<circle cx="39" cy="39" r="37" fill="#0d2230eb" stroke="#608191"/><circle cx="39" cy="39" r="23" stroke="#627a87" fill="none"/>'+
  cardinal.map(([name,x,z,k])=>{
   const v=new V(x,0,z),right=v.dot(axis.right),vertical=x*Math.sin(angle)+z*Math.cos(angle);
   const a=39+right*28,b=39+vertical*28;
   return '<g data-sd="bearing" data-val="'+k+'"><title>Look from '+k+'</title><circle cx="'+a+'" cy="'+b+'" r="9" fill="#172d3b"/><text x="'+a+'" y="'+(b+4)+'" text-anchor="middle" fill="'+(name==='N'?'#ffbf69':'#bdd6e4')+'">'+name+'</text></g>'
  }).join('')+
  '<g data-sd="bearing" data-val="plan"><title>Plan view</title><circle cx="39" cy="39" r="17" fill="#2b4854"/><path d="M39 25l-7 17 7-3 7 3Z" fill="#ffd17f" transform="rotate('+az+' 39 39)"/></g></svg>';
 $('sdCamera').innerHTML=btn('projection',cam.isOrthographicCamera?'Ortho':'Persp','','','Toggle parallel projection · 5')+btn('bearing','Iso','iso','','Isometric direction')+
  (S.job||avWork?'':btn('showcase','Tours','','','Animated plant gallery'))+btn('sound',icon(S.volume?'sound':'mute',16)+(S.volume?'<span>'+S.volume+'%</span>':''),'',S.volume?'sdOn':'','Plant ambience · '+S.volume+'% · click to change')+btn('light',icon('sun',16)+'<span>'+['Day','Sunset','Night','Cloud'][S.time]+'</span>','','','Change lighting · Shift + L')+btn('photo',icon('camera',16),'','','Hide interface · H');
 if(!walking&&!inspection){
  const span=depthScale(center)*110;
  const unit=10**Math.floor(Math.log10(span)),step=[5,2,1].find(k=>k*unit<=span)||1;
  const m=step*unit;
  $('sdScale').innerHTML='<span style="width:'+Math.max(14,m/depthScale(center))+'px"></span>'+bare(m)+' m'
 }
}
function togglePhoto(){
 S.sheet=!S.sheet;
 root.classList.toggle('sdPhoto',S.sheet);applyCamera();
 if(S.sheet){$('sdStatus').hidden=true}
}
function bearingKey(e){
 if(e.ctrlKey||e.metaKey||e.altKey)return false;
 const key=e.key.toLowerCase();
 if(key==='h'||key==='escape'&&S.sheet){togglePhoto();return true}
 if(key==='l'&&e.shiftKey){command('light','');return true}
 if(S.sheet)return false;
 if(key==='5'){projectionMode(!cam.isOrthographicCamera);return true}
 if(e.code==='Numpad7'){setView('plan');return true}
 if(e.code==='Numpad3'){setView(e.shiftKey?'west':'east');return true}
 if(e.code==='Numpad1'){setView(e.shiftKey?'north':'south');return true}
 return false
}
