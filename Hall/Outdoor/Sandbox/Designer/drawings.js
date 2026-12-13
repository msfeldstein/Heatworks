// Linked plan and elevations. Orthographic construction views use the actual
// equipment extents, terminal coordinates and pipe centre lines. No GPU readback.
const viewsCAD=[
 {id:'plan',name:'Plan',u:'x',v:'z',sign:1,depth:'y'},
 {id:'south',name:'South',u:'x',v:'y',sign:-1,depth:'z'},
 {id:'east',name:'East',u:'z',v:'y',sign:-1,depth:'x',flip:-1}
];
const drawing={open:false,frames:new Map(),pan:null,edit:null,cache:''};
function drawingsAllowed(){
 return inSandbox()&&S.page==='layout'&&enabled()&&!S.stamp&&!S.bench&&!S.datum&&!carry&&mode==='move'
}
function cadControls(){
 return row(btn('cadToggle',icon('view',15)+(drawing.open?' Close views':' Three views'),'',drawing.open?'sdOn':'','Open linked plan and elevations'),
  drawing.open?btn('cadFit','Fit','','','Fit drawings to selection or unit'):btn('cadFine','Fine','','','Set a 10 mm grid'))
}
function cadButtons(k,v){
 switch(k){
 case 'cadToggle':
  drawing.open=!drawing.open;drawing.frames.clear();drawing.cache='';syncUI();markLayer();return true;
 case 'cadFine':S.step=.01;snap=true;toolbar();syncUI();return true;
 case 'cadFit':drawing.frames.clear();drawing.cache='';markLayer();return true;
 case 'cadCam':setView(v);if(model.parts.length)fitParts(selected().length?selected():model.parts);return true
 }
 return false
}
function drawViewport(svg,view,items,paths){
 const w=svg.clientWidth,h=svg.clientHeight;
 if(!w||!h)return;
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 const {u,v,sign,flip=1}=view;
 let state=drawing.frames.get(view.id);
 if(!state){
  const chosen=items.filter(p=>S.ids.includes(p.id));
  const box=layoutBounds(chosen.length?chosen:items),ctr=box.getCenter(new V()),span=box.getSize(new V());
  const scale=Math.max(.008,Math.max(span[u]/w,span[v]/h)*1.28);
  state={x:ctr[u],y:ctr[v],scale:items.length?scale:1};drawing.frames.set(view.id,state)
 }
 const {x,y,scale}=state,X=a=>w/2+flip*(a-x)/scale,Y=a=>h/2+sign*(a-y)/scale;
 const point=p=>[X(p[u]),Y(p[v])],pitch=10**Math.floor(Math.log10(46*scale)),
  tick=[1,2,5,10].map(n=>n*pitch).find(n=>n/scale>=33)||pitch*10;
 let grid='',blocks='',lines='',marks='';
 const selectedIds=new Set(S.ids);
 for(let i=Math.ceil((x-w*scale/2)/tick);i<=(x+w*scale/2)/tick;i++){
  const px=X(i*tick);grid+=pixelLine([px,0],[px,h],i?'#223947':'#42667a')
 }
 for(let i=Math.ceil((y-h*scale/2)/tick);i<=(y+h*scale/2)/tick;i++){
  const py=Y(i*tick);grid+=pixelLine([0,py],[w,py],i?'#223947':'#42667a')
 }
 const order=items.slice().sort((a,b)=>a[view.depth]-b[view.depth]);
 for(const p of order){
  const box=workBounds(p),a=point(box.min),b=point(box.max);
  const left=Math.min(a[0],b[0]),top=Math.min(a[1],b[1]);
  const dx=Math.abs(a[0]-b[0]),dy=Math.abs(a[1]-b[1]);
  if(left>w||left+dx<0||top>h||top+dy<0)continue;
  const hot=selectedIds.has(p.id),ink=hot?'#ffcf76':p.fixed?'#e59877':'#79a3b6';
  const cx=left+dx/2,cy=top+dy/2;
  const round=(view.id==='plan'&&['wet','open','atom'].includes(p.k));
  blocks+='<g data-machine="'+p.id+'"><title>'+txt(title(p))+' · '+coordinate(p)+'</title>'+
    '<rect x="'+(cx-Math.max(5,dx)/2)+'" y="'+(cy-Math.max(5,dy)/2)+'" width="'+Math.max(5,dx)+'" height="'+Math.max(5,dy)+'" rx="'+(round?Math.min(dx,dy)/2:1.5)+'" fill="'+(hot?'#634d29':'#1b3543')+'" fill-opacity=".88" stroke="'+ink+'" stroke-width="'+(hot?1.7:1)+'"/>';
  if(dx>25&&dy>16&&!order.slice(order.indexOf(p)+1).some(other=>{
   const q=workBounds(other);
   return Math.abs(cx-X((q.min[u]+q.max[u])/2))<(q.max[u]-q.min[u])/scale/2+9&&Math.abs(cy-Y((q.min[v]+q.max[v])/2))<(q.max[v]-q.min[v])/scale/2+6
  }))marks+='<text pointer-events="none" text-anchor="middle" paint-order="stroke" stroke="#102632" stroke-width="3" fill="'+ink+'" x="'+cx+'" y="'+(cy+4)+'">#'+p.id+'</text>';
  blocks+='</g>';
  if(hot&&dx+dy>60)for(const socket of sockets(p)){
   const a=point(socketLoc(p,socket));marks+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="2.3" fill="#ffdd8f" stroke="#0a1b25"/>'
  }
 }
 for(const path of paths){
  const {pts,service}=path;if(!pts?.length)continue;
  const col=service==='steam'?'#f7b779':service==='shaft'?'#edd695':isCWLine(service)?'#65c5f6':'#81dbbb';
  lines+='<polyline points="'+pts.map(p=>point(p).join(',')).join(' ')+'" stroke="'+col+'" fill="none" stroke-width="1.2" opacity=".8"/>'
 }
 svg.innerHTML='<g pointer-events="none">'+grid+'</g>'+blocks+'<g pointer-events="none">'+lines+marks+
  '<rect x="0" y="'+(h-17)+'" width="'+w+'" height="17" fill="#0b1e29e6"/><text x="7" y="'+(h-5)+'" fill="#92b3c3">'+
  (flip<0?'−':'')+u.toUpperCase()+' →  '+v.toUpperCase()+(sign>0?' ↓':' ↑')+'</text><text x="'+(w-6)+'" text-anchor="end" y="'+(h-5)+'" fill="#92b3c3">Grid '+bare(tick)+' m</text></g>'
}
function drawCAD(){
 const dock=$('hwViews');
 if(!dock)return;
 dock.hidden=!drawing.open||!drawingsAllowed();
 if(dock.hidden){drawing.pan=null;drawing.cache='';return}
 const probe=S.drag?.move?.probe,items=(probe||model).parts.filter(p=>!masked(p));
 const cache=[dock.clientWidth,dock.clientHeight,S.ids.join(','),S.drag?.lastKey,model.district?.focus].join('|');
 if(!S.drag&&!drawing.pan&&drawing.cache===cache&&drawing.scene===solution)return;
 drawing.cache=cache;drawing.scene=solution;
 const paths=[];
 const prior=model;
 try{
  if(probe)model=probe;
  for(const [i,l] of model.links.entries()){
   if(mutedLine(l))continue;
   paths.push(probe?route(l):routeAt(i))
  }
 }finally{model=prior}
 for(const view of viewsCAD)drawViewport($('hwView'+view.id),view,items,paths)
}
function setupCAD(){
 const dock=$('hwViews');
 dock.innerHTML='<div class="hwViewHead"><b>Drawings</b>'+btn('cadFit','Fit')+btn('cadToggle','×','','','Close drawings')+'</div>'+
  viewsCAD.map(view=>'<div class="hwPane">'+btn('cadCam',view.name+' ↗',view.id,'','Use this direction in the main viewport')+
   '<svg id="hwView'+view.id+'" data-plane="'+view.id+'" aria-label="'+view.name+' drawing"></svg></div>').join('')+
   '<div class="hwFoot">Drag to pan · Wheel to zoom<br>Click to select · Shift to add</div>';
 const change=()=>{drawing.cache='';markLayer()};
 dock.addEventListener('wheel',e=>{
  const svg=e.target.closest('[data-plane]');if(!svg)return;
  const view=viewsCAD.find(v=>v.id===svg.dataset.plane),f=drawing.frames.get(view.id);
  if(!f)return;
  e.preventDefault();e.stopPropagation();
  const old=f.scale,rect=svg.getBoundingClientRect();
  f.scale=clamp(old*Math.exp(clamp(e.deltaY,-450,450)*.00165),.002,25);
  f.x+=(view.flip||1)*(e.clientX-rect.left-rect.width/2)*(old-f.scale);
  f.y+=view.sign*(e.clientY-rect.top-rect.height/2)*(old-f.scale);change()
 },{passive:false});
 dock.addEventListener('pointerdown',e=>{
  const svg=e.target.closest('[data-plane]');if(!svg||e.button>1||S.drag)return;
  const view=viewsCAD.find(v=>v.id===svg.dataset.plane),f=drawing.frames.get(view.id);
  if(!f)return;
  e.preventDefault();e.stopPropagation();
  drawing.pan={f,view,px:e.clientX,py:e.clientY,x:f.x,y:f.y,pointer:e.pointerId,id:+e.target.closest('[data-machine]')?.dataset.machine,shift:e.shiftKey,select:e.button===0};
  if(e.isTrusted)dock.setPointerCapture(e.pointerId)
 });
 dock.addEventListener('pointermove',e=>{
  const g=drawing.pan;if(!g||g.pointer!==e.pointerId)return;
  const dx=e.clientX-g.px,dy=e.clientY-g.py;
  if(!g.moved&&Math.hypot(dx,dy)<3)return;
  g.moved=true;g.f.x=g.x-(g.view.flip||1)*dx*g.f.scale;g.f.y=g.y-g.view.sign*dy*g.f.scale;change()
 });
 dock.addEventListener('pointerup',e=>{
  const g=drawing.pan;if(!g||g.pointer!==e.pointerId)return;
  drawing.pan=null;
  if(!g.moved&&g.id&&g.select){
   sdSelect(!g.shift?[g.id]:S.ids.includes(g.id)?S.ids.filter(id=>id!==g.id):S.ids.concat(g.id))
  }
 });
 dock.addEventListener('lostpointercapture',()=>drawing.pan=null);
 dock.addEventListener('pointercancel',()=>drawing.pan=null)
}