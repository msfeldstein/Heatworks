// All handles live in camera space, using the exact same projection as
// the native game. Damage a single overlay when dragging, never rebuild a
// machine to show a dimension. A failed placement stays editable.
function depthScale(p){
 const slope=2*Math.tan(cam.fov*Math.PI/360)/Math.max(1,lastHeight);
 return slope*(cam.isOrthographicCamera?range:Math.max(.1,cam.position.clone().sub(p).dot(currentAxes().back)))
}
function projected(p){const a=screen(p);return a.visible?[+a.x.toFixed(2),+a.y.toFixed(2)]:null}
const pixelLine=(a,b,color,w=1,dash='')=>!a||!b?'':'<path d="M'+a.join(' ')+'L'+b.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const worldLine=(p,q,c,w=1,dash='')=>pixelLine(projected(p),projected(q),c,w,dash);
function chip(point,text,color='#effaff',dy=-8,move=0){
 if(!point)return '';
 const [x,y]=point,l=Math.max(36,text.length*7+14);
 return '<g transform="translate('+(x+move)+' '+(y+dy)+')" class="sdChip"><rect x="'+(-l/2)+'" y="-11" width="'+l+'" height="22" rx="5"/><text y="4" text-anchor="middle" fill="'+color+'">'+txt(text)+'</text></g>'
}
function marker(v,color='#ffcf75',r=4){
 const p=projected(v);return p?'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+color+'" stroke="#0b202a" stroke-width="2"/>':''
}
function dimension(a,b,color='#f7dda1',tag='',dy=-18){
 const mid=a.clone().lerp(b,.5);
 return worldLine(a,b,'#0b1c26bc',4)+worldLine(a,b,color,1.7)+marker(a,color)+marker(b,color)+
 chip(projected(mid),tag+units(a.distanceTo(b)),color,dy)
}
function frameBox(obj,color='#ffd177',dims=false,ghosting=false){
 const box=workBounds(obj),{min:a,max:b}=box,pt=(x,y,z)=>new V(x?b.x:a.x,y?b.y:a.y,z?b.z:a.z);
 const corners=[pt(0,0,0),pt(1,0,0),pt(1,0,1),pt(0,0,1),pt(0,1,0),pt(1,1,0),pt(1,1,1),pt(0,1,1)];
 let path='';
 for(let i=0;i<4;i++){
  const from=corners[i],to=corners[(i+1)%4],top=corners[i+4];
  path+=worldLine(from,to,color,2)+worldLine(top,corners[4+(i+1)%4],color,1.3,'7 4')+worldLine(from,top,color,1.4,'5 3')
 }
 if(ghosting){
  const floor=corners.map(v=>projected(v.clone().setY(.05)));
  if(floor.slice(0,4).every(Boolean)){
   path+='<polygon fill="'+color+'" fill-opacity=".16" points="'+floor.slice(0,4).map(p=>p.join(',')).join(' ')+'"/>';
   for(let i=0;i<4;i++)path+=pixelLine(floor[i],projected(corners[i]),color,1,'3 4')
  }
 }
 if(dims&&depthScale(a)<Math.max(b.x-a.x,b.z-a.z)/65){
  const pts=[[3,2],[2,1],[1,5]];
  for(const [i,j]of pts){
   const p=corners[i],q=corners[j],u=projected(p),v=projected(q);
   if(u&&v&&Math.hypot(u[0]-v[0],u[1]-v[1])>48)path+=chip(projected(p.clone().lerp(q,.5)),units(p.distanceTo(q)),color,0)
  }
 }
 return path
}
function harness(at,object){
 const origin=projected(at);if(!origin)return '';
 const [x,y]=origin,offset=depthScale(at);
 let svg='';
 for(const k of axes){
  const v=at.clone();v[k]+=offset*92;
  const end=projected(v);if(!end)continue;
  const dx=end[0]-x,dy=end[1]-y,mag=Math.hypot(dx,dy);
  if(mag<10)continue;
  const n=clamp(mag,59,96)/mag;
  const e=[x+dx*n,y+dy*n],angle=Math.atan2(dy,dx)*180/Math.PI;
  const color=colors[k],target=object+':'+k;
  svg+='<g class="sdGrip" data-grip="'+target+'"><title>'+axisLabels[k]+' · drag, hold Alt for 1 cm</title>'+
    pixelLine(origin,e,'#061722a0',6)+pixelLine(origin,e,color,3)+pixelLine(origin,e,'transparent',19)+
    '<g transform="translate('+e.join(' ')+')"><path d="M-11 -6L6 0L-11 6Z" fill="'+color+'" transform="rotate('+angle+')"/>'+
    '<circle cx="'+dx*18/mag+'" cy="'+dy*18/mag+'" r="11" fill="#10222e" stroke="'+color+'" stroke-width="2"/>'+
    '<text x="'+dx*18/mag+'" y="'+(dy*18/mag+4.3)+'" fill="'+color+'" text-anchor="middle">'+names[k]+'</text></g></g>'
 }
 return svg+'<g class="sdGrip" data-grip="'+object+':floor"><title>Drag on the horizontal plane</title><circle cx="'+x+'" cy="'+y+'" r="12" fill="#10212d" stroke="#ffd373" stroke-width="2.4"/><path transform="translate('+x+' '+y+')" d="M-6 0H6M0 -6V6" stroke="#ffd373" stroke-width="2"/></g>'
}
function instrumentSelection(){
 const objects=selected(),g=S.drag,p=objects[0];
 const draft=g?.move,preview=draft?.trial;
 const show=preview||objects;
 const color=draft?draft.inside&&!draft.collision?'#82ffca':'#ff916f':'#ffd079';
 let svg='';
 if(S.page==='layout'||show.length>1||draft){
  for(const o of show)svg+=frameBox(o,color,show.length===1,!!draft);
  if(show.length){
   const pivot=show[0];
   const at=new V(pivot.x,pivot.y+size(pivot)[2]*.55,pivot.z);
   if(S.tool==='select')svg+=harness(at,'part')
  }
 }
 if(draft){
  for(const guide of draft.contacts){
   const {dim,to,from,value}=guide;
   const a=new V(from.x,from.y,from.z),b=new V(to.x,to.y,to.z);
   a[dim]=b[dim]=value;
   svg+=worldLine(a,b,'#a1ffdf',2,'6 4')+marker(b,'#a1ffdf')+
     chip(projected(b),guide.gap?'Gap '+units(Math.abs(guide.gap)):guide.center?'Axis aligned':'Face aligned','#a1ffdf',-15)
  }
  if(p&&preview?.[0]){
   const a=new V(p.x,p.y,p.z),b=new V(preview[0].x,preview[0].y,preview[0].z);
   if(a.distanceTo(b)>.03)svg+=dimension(a,b,color,'Δ ')
  }
 }
 return svg
}
function instrumentMeasures(){
 let svg='';
 if(S.showRulers)for(const d of model.dimensions||[])svg+=dimension(new V(...d.a),new V(...d.b),'#d6f8ff');
 if(S.tool==='tape'){
  if(S.cursor)svg+=marker(S.cursor,'#68f1c8',6);
  if(S.measureA&&S.cursor){
   const a=S.measureA,b=S.cursor,c=new V(b.x,a.y,b.z);
   svg+=dimension(a,b);
   if(Math.abs(a.y-b.y)>.05&&a.distanceTo(c)>.05)svg+=worldLine(a,c,'#cfe3ee',1,'4 3')+worldLine(c,b,colors.y,1,'4 3')+chip(projected(c),'Rise '+units(b.y-a.y),colors.y,12)
  }
 }
 if(S.drag?.kind==='box'){
  const {start,end}=S.drag;
  svg+='<rect x="'+Math.min(start.x,end.x)+'" y="'+Math.min(start.y,end.y)+'" width="'+Math.abs(start.x-end.x)+'" height="'+Math.abs(start.y-end.y)+'" fill="#81e4c4" fill-opacity=".15" stroke="#9bffde" stroke-width="1.5" stroke-dasharray="5 2"/>'
 }
 return svg
}
function instrumentCarry(){
 if(!ghost?.visible||!carry)return '';
 const p={...carry,y:hotSpot?.height??carry.y};
 const overlap=model.parts.some(q=>p.id!==q.id&&hit(p,q));
 const c=!validSpot||overlap?'#ff957b':'#75ffd0';
 let svg=frameBox(p,c,true,true);
 for(const guide of S.carryGuides||[]){
  const a=new V(p.x,p.y,p.z),q=guide.to,b=new V(q.x,q.y,q.z);
  a[guide.dim]=b[guide.dim]=guide.value;
  svg+=worldLine(a,b,c,1.6,'5 3')+marker(b,c)
 }
 if(hotSpot?.q)svg+=marker(hotSpot.q,'#f9c950',8);
 return svg
}
function drawOverlay(){
 if(!active||!S.layerDirty)return;
 S.layerDirty=false;
 const no=operator||inspection||walking||cutShell;
 const layer=$('sdLayer');layer.hidden=!!no;
 updateCompass();
 if(no)return;
 const wire=mode==='pipe'?wireLayer():null;
 let svg=wire?wire.svg:carry?instrumentCarry():instrumentMeasures()+instrumentSelection()+routeOverlay()+previewIssues(S.drag)+siteLayer()+dataOverlay();
 $('sdOverlay').innerHTML=svg;
 const out=$('sdReadout'),g=S.drag;
 let readout=wire?.summary||'',warn=false;
 if(carry&&ghost?.visible)readout=title(carry)+' &nbsp; '+coordinate({...carry,y:hotSpot?.height??carry.y});
 else if(g?.move){
  const v=g.move.trial[0];readout=coordinate(v);
  if(g.move.collision||!g.move.inside){
   warn=true;readout+=g.move.inside?' &nbsp; · &nbsp; Overlap':' &nbsp; · &nbsp; Outside plot'
  }
 }else if(S.tool==='tape')readout=(S.measureA?'End':'Start')+' &nbsp; · &nbsp; '+(S.cursor?coordinate(S.cursor):'Click a surface');
 else if(S.tool==='civil')readout='Drag to place '+siteKinds[S.brush].name.toLowerCase()+' · 1 m grid · Esc finishes';
 else if(S.tool==='box')readout='Drag a box around equipment · Shift adds to the selection';
 else if(g?.via)readout='Bend '+(S.selectedPoint+1)+' &nbsp; · &nbsp; '+coordinate(g.via);
 else if(S.tool==='via')readout='Click to add a waypoint on the working plane · Esc ends routing';
 if(g?.estimate){readout+='<div class="sdPrediction">'+txt(g.estimate)+'</div>';warn=warn||g.bad}
 out.hidden=!readout;out.classList.toggle('sdWarning',warn);out.innerHTML=readout
}
function markLayer(){S.layerDirty=true;dirty=true}
function carryAlignment(p){
 S.carryGuides=[];
 if(!snap||!S.snapAlign||hotSpot)return;
 const rest=model.parts.filter(a=>a.id!==p.id);
 for(const k of ['x','z']){
  const guide=layoutGuide([p],rest,k,Math.min(.4,Math.max(.08,range*.004)),S.aisle);
  if(guide){p[k]=designNumber(p[k]+guide.shift);S.carryGuides.push(guide)}
 }
}
