function exportPanel(p,r){
 const e=powerSpec(p),layout=spanDesign(p),state=r?.connection;
 return cap('Interconnection')+
  list('grid.tie',e.tie,[[0,'At station fence'],[1,'North corridor']])+
  btn('spanEdit',layout?'Edit export route':'Route to grid','','sdFull')+
  (layout?mk('Route',fmt(layout.length/1000,3)+' km')+mk('Supports',layout.posts.length)+
    mk('Line budget',dollars(layout.cost))+(state?mk('Loss',fmt(state.loss*1000,2)+' kW'):'')+
    row(btn('spanFrame','Frame line'),btn('spanPlan','Plan view'))+towerControl(p,layout):'')+
  help('The local connection costs nothing beyond the yard. North corridor mode adds the overhead circuit, losses and clearance checks.')
}
function lineFrame(plan){
 const p=main(),layout=p&&spanDesign(p);
 if(!layout)return;
 if(inspection)endInspection();
 if(plan)setView('plan');else{projectionMode(false);angle=.71;elevation=.47}
 const bounds=new T.Box3().setFromPoints(layout.stations);
 const span=bounds.getSize(new V());bounds.getCenter(center);
 range=Math.max(140,(plan?2.96:1.86)*Math.hypot(span.x,span.z));
 S.powerMarks=true;S.spanAt=null;applyCamera();display('',true)
}
function openRightOfWay(){
 const p=main();if(!p||p.k!=='bay')return;
 if(inspection)endInspection();
 S.span={id:p.id,points:clone(p.rightOfWay||[]),e:{...powerSpec(p),tie:1},base:JSON.stringify(model),undo:[],redo:[],index:-1};
 drawRightOfWay()
}
function spanCandidate(job){
 const trial=clone(model),p=trial.parts.find(p=>p.id===job.id);
 if(!p)return null;
 p.electrical=clone(job.e);
 return rightOfWayEdit(trial,p.id,job.points)
}
function trialSpan(job){
 const result=spanCandidate(job);if(!result)return;
 job.result=result;
 const {route,issues}=result;
 const {lines,stations,posts}=route;
 const a=stations[0],last=stations.at(-1);
 const coords=pts=>pts.map(p=>p.x+','+p.z).join(' ');
 const part=(p,col)=>{
  const [w,d]=size(p);
  return '<rect x="'+(p.x-w/2)+'" y="'+(p.z-d/2)+'" width="'+w+'" height="'+d+'" rx="3" fill="'+col+'" fill-opacity=".65" stroke="'+col+'" stroke-width="2"><title>'+txt(title(p))+'</title></rect>'
 };
 const ink=issues.length?'#ff896f':'#75fbd2';
 let svg='<defs><pattern id="sxRange" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M0 100V0H100" stroke="#344f5e" fill="none" stroke-width="2"/></pattern></defs>'+
   '<rect x="-1500" y="-600" width="1800" height="1200" fill="url(#sxRange)" stroke="#62879c" stroke-width="3"/>'+
   '<path d="M-1510 -707H310" stroke="#89abc3" stroke-width="6"/>';
 for(const x of northGrid.slice(1,14))svg+='<circle cx="'+x+'" cy="-707" r="12" fill="#8aaeba"/>';
 svg+='<text x="-1494" y="-642" fill="#9ebdce" font-size="27">NORTH CORRIDOR</text>'+
   '<text x="-1479" y="541" fill="#9ebdce" font-size="29">100 m grid</text><path d="M-1480 559h100" stroke="#9ebdce" stroke-width="5"/>';
 for(const row of unitEntries(model))for(const p of row.unit.parts)svg+=part(p,p.id===job.id&&row.id===focusId()?'#c6a0fb':unitInk(row.id));
 svg+='<polyline points="'+coords(stations)+'" stroke="#081721" stroke-width="13" fill="none"/>'+
  '<polyline points="'+coords(stations)+'" stroke="'+ink+'" stroke-width="7" fill="none"/>';
 for(const p of posts)svg+='<rect x="'+(p.x-9)+'" y="'+(p.z-9)+'" width="18" height="18" fill="#0d1c24" stroke="'+ink+'" stroke-width="4"/>';
 for(const v of [a,last])svg+='<circle cx="'+v.x+'" cy="'+v.z+'" r="20" fill="#102e3d" stroke="#fbdb8b" stroke-width="6"/>';
 for(const [j,[x,z]] of job.points.entries())svg+='<g transform="translate('+x+' '+z+')" data-angle="'+j+'" class="sxAngle"><circle r="24" fill="#193743" stroke="'+(j===job.index?'#ffc378':ink)+'" stroke-width="6"/><text text-anchor="middle" y="11" font-size="31" fill="white">'+(j+1)+'</text></g>';
 $('sxTraceMap').innerHTML=svg;
 const arc=solution.grid?.devices.get(job.id),loss=arc?3*arc.amps**2*(route.conductorLength*.001*[.092,.078,.063,.043,.033][job.e.voltage]/job.e.paths)/1000:NaN;
 $('sxTraceFacts').innerHTML=mk('Line distance',units(route.length,1))+mk('New masts',String(posts.length))+mk('Construction',dollars(route.cost))+mk('Delivery loss',fmt(loss,2)+' kW')+
  '<span class="'+(issues.length?'sdWarn':'sdPass')+'">'+(issues.length?txt(issues[0]):'No detected intersections')+'</span>';
 $('sxTraceDots').innerHTML=job.points.map((p,i)=>btn('spanPoint',String(i+1),i,i===job.index?'sdOn':'',p.join(' / '))).join('');
 const coordsBox=$('sxTracePoint'),loc=job.points[job.index];
 coordsBox.innerHTML=loc?field('span.x',loc[0],'X east',estate.west,estate.east,1)+field('span.z',loc[1],'Z south',estate.north,estate.south,1)+btn('spanRemove','Remove turn',job.index,'sdDanger'):'';
 const apply=root.querySelector('[data-sd="spanApply"]');if(apply)apply.textContent=issues.length?'Keep with warning':'Install route'
}
function chooseSpanPoint(e,job){
 const plot=$('sxTraceMap'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse());
 let x=Math.round(p.x),z=Math.round(p.y);
 if(e.shiftKey){
  const last=job.points[job.index-1]||[find(job.id).x,find(job.id).z];
  if(Math.abs(x-last[0])<Math.abs(z-last[1]))x=Math.round(last[0]);else z=Math.round(last[1])
 }
 return [clamp(x,estate.west,estate.east),clamp(z,estate.north,estate.south)]
}
function keepRouteHistory(job){
 job.undo.push({points:clone(job.points),e:clone(job.e)});
 if(job.undo.length>48)job.undo.shift();
 job.redo=[]
}
function drawRightOfWay(){
 const job=S.span;if(!job)return;
 const props=label('Line design')+
  list('span.gridX',job.e.gridX,[[0,'Nearest grid tie'],...northGrid.slice(1,14).map((x,j)=>[j+1,'Tie '+(j+1)+' · X '+x+' m'])])+
  field('span.height',job.e.height,'Height · m',22,56,1)+field('span.span',job.e.span,'Max span · m',100,320,1)+
  '<div class="sxTraceInfo" id="sxTraceFacts"></div>'+row(btn('spanUndo','Undo'),btn('spanRedo','Redo'),btn('spanReset','Direct'))+
  btn('spanSearch','Find clear route','','sdFull')+label('Turning points')+'<div id="sxTraceDots"></div><div id="sxTracePoint"></div>';
 const plot='<svg id="sxTraceMap" viewBox="-1550 -771 1910 1418"></svg>';
 modal('Export route','<div class="sxROW"><div>'+plot+help('Click to add turns. Drag a numbered support to move it. Shift locks to a compass axis. Squares are intermediate masts. The estimate excludes detailed survey and easements.')+'</div>'+
  '<div class="sxTraceInfo">'+props+'</div></div>'+row(btn('closeDialog','Cancel'),btn('spanApply','Install route','','sdAccent')),'Electrical   /   North corridor');
 trialSpan(job);
 const map=$('sxTraceMap');
 map.onpointerdown=e=>{
  if(e.button!==0)return;e.preventDefault();
  const handle=e.target.closest('[data-angle]');
  if(!handle&&job.points.length>=16)return;
  keepRouteHistory(job);job.index=handle?+handle.dataset.angle:job.points.length;
  if(!handle)job.points.push(chooseSpanPoint(e,job));
  if(e.isTrusted)map.setPointerCapture(e.pointerId);
  job.drag=e.pointerId;trialSpan(job)
 };
 map.onpointermove=e=>{
  if(job.drag!==e.pointerId)return;
  job.points[job.index]=chooseSpanPoint(e,job);
  trialSpan(job)
 };
 map.onpointerup=map.onpointercancel=map.onlostpointercapture=()=>job.drag=null
}


function spanChange(k,v){
 const job=S.span;if(!job)return;
 const pt=job.points[job.index],location=k==='x'||k==='z';
 if(!Number.isFinite(+v)||location&&!pt)return;
 keepRouteHistory(job);
 if(location)pt[k==='x'?0:1]=+v;
 else job.e[k]=+v;
 if(!spanCandidate(job))Object.assign(job,job.undo.pop());
 trialSpan(job)
}
function searchSpan(job){
 const current=clone(job.points);
 let best=null;
 const test=pts=>{
  job.points=pts;
  const result=spanCandidate(job);
  if(!result||result.issues.length)return;
  if(!best||result.route.cost<best.cost)best={cost:result.route.cost,pts};
 };
 test([]);
 if(!best){
  const a=job.result.route.stations[0];
  for(const d of [39,68,120,180,280]){
   for(let i=0;i<16;i++){
    const x=Math.round(a.x+d*Math.cos(i*Math.PI/8)),z=Math.round(a.z+d*Math.sin(i*Math.PI/8));
    if(parcelFits(x,z))test([[x,z]])
   }
  }
 }
 if(!best){
  const [a,b]=[job.result.route.stations[0],job.result.route.stations.at(-1)];
  for(const d of [65,130,230,370])for(const s of [-1,1]){
   const x=Math.round(a.x+s*d),z=Math.round(a.z);
   if(parcelFits(x,z)&&z>-535)test([[x,z],[x,-566]]);
   if(parcelFits(x,z)&&parcelFits(b.x,z)&&z>-535)test([[x,z],[x,-523],[b.x,-523]])
  }
 }
 job.points=current;
 if(!best){trialSpan(job);$('sxTraceFacts').insertAdjacentHTML('beforeend','<b class="sdWarn">No clear shortcut found. Try a different tie or add turns.</b>');return}
 keepRouteHistory(job);job.points=best.pts;job.index=job.points.length-1;trialSpan(job)
}
function spanCommands(k,v){
 if(k==='spanVisit'){towerFrame(...String(v).split(',').map(Number));return true}
 if(k==='spanEdit'){openRightOfWay();return true}
 if(k==='spanFrame'||k==='spanPlan'){lineFrame(k==='spanPlan');return true}
 const job=S.span;if(!job||!k.startsWith('span'))return false;
 if(k==='spanApply'){
  if(job.base!==JSON.stringify(model)||!job.result){
   $('sdModal').close();S.span=null;inform('Layout changed. Reopen the line editor.','warn');return true
  }
  $('sdModal').close();S.span=null;
  edit(()=>model=job.result.b,'Export line installed · '+fmt(job.result.route.length,1)+' m',true);
  lineFrame(false);
  if(job.result.issues.length)inform(job.result.issues[0],'warn');
  return true
 }
 if(k==='spanSearch'){searchSpan(job);return true}
 if(k==='spanUndo'||k==='spanRedo'){
  const next=k==='spanUndo'?job.undo:job.redo,reverse=k==='spanUndo'?job.redo:job.undo;
  if(!next.length)return true;
  reverse.push({e:job.e,points:job.points});Object.assign(job,next.pop());job.index=job.points.length-1;drawRightOfWay();return true
 }
 if(k==='spanReset'){keepRouteHistory(job);job.points=[];job.index=-1}
 if(k==='spanPoint')job.index=+v;
 if(k==='spanRemove'){keepRouteHistory(job);job.points.splice(+v,1);job.index=job.points.length-1}
 trialSpan(job);return true
}

function towerFrame(id,i){
 const p=find(id),d=p&&spanDesign(p);
 const m=d?.posts[i];if(!m)return;
 if(main()?.id!==id)choosePart(id);
 projectionMode(false);
 const tangent=d.tangent[i+1];
 angle=Math.atan2(tangent.x,tangent.z)+.81;
 elevation=.19;range=(m.y+7)*2.32;center.copy(m);center.y=m.y*.57;
 S.spanAt=[id,i];S.powerMarks=false;applyCamera();display('',true)
}
function drawExport(rec){
 const d=rec.connection;if(!d)return '';
 const color=d.problems.length?'#ff8c67':'#c79afb',ink='#152538';
 let result='';
 for(let i=1;i<d.stations.length;i++){
  const a=d.stations[i-1],b=d.stations[i];
  result+=worldLine(a,b,ink,4.5)+worldLine(a,b,color,2.3)
 }
 const end=projected(d.stations.at(-1));
 result+=chip(end,'Grid '+fmt(busKV[rec.e.voltage],0)+' kV',color,-24);
 for(const [i,x] of d.posts.entries()){
  const pt=screen(x);if(!pt.inside)continue;
  result+='<g data-sd="spanVisit" data-val="'+rec.p.id+','+i+'" transform="translate('+pt.x+' '+pt.y+')" class="sxUnitPin"><title>Inspect mast '+(i+1)+'</title><circle r="10" fill="'+ink+'" stroke="'+color+'" stroke-width="2"/><text y="4" font-size="11" fill="white" text-anchor="middle">'+(i+1)+'</text></g>'
 }
 return result
}
function towerControl(p,d){
 if(!d.posts.length)return '';
 const n=d.posts.length,i=S.spanAt?.[0]===p.id?clamp(S.spanAt[1],0,n-1):0;
 const go=(j,text)=>btn('spanVisit',text,p.id+','+((j+n)%n));
 return row(go(i-1,'‹'),go(i,'Mast '+(i+1)+' / '+n),go(i+1,'›'))
}