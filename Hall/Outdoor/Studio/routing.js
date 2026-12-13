const stepOrder=['xyz','xzy','yxz','yzx','zxy','zyx','direct','curve'];
const lineTitle=i=>{
 const l=model.links[i];if(!l)return '';
 const a=find(l[0]),b=find(l[2]);
 return title(a)+' → '+title(b)
};
function editableLine(i){
 const l=model.links[i];return !!(l&&!isShaft(l)&&routeAt(i).service!=='air')
}
function writeSpec(i,fn,message='Updated pipe'){
 S.probe=null;
 const l=model.links[i];if(!l)return;
 const spec=clone(pipeSpec(l));fn(spec);
 if(!validPipeSpec(spec)){inform('Pipe settings are outside the supported range.','warn');return}
 const oldMW=solution.solved&&!solution.faults.length?s(0):null;
 const oldCost=solution.bill?.total;
 edit(()=>storeSpec(model,l,spec),message,true);
 const r=solution.runs?.get(i);
 if(solution.faults.length)inform(solution.faults[0].msg,'warn');
 else if(oldMW!=null&&r)inform(message+' · '+(s(0)>=oldMW?'+':'')+fmt(s(0)-oldMW,3)+' MW · '+dollars(solution.bill.total-oldCost)+' capital change')
}
function lineRows(entries=model.links.map((_,i)=>i)){
 return '<div class="sdRoutes">'+entries.map(i=>{
  const l=model.links[i];if(!l||isShaft(l))return '';
  const r=routeAt(i),marker=services[r.service],spec=pipeSpec(l);
  if(S.filter!=='all'&&S.filter!==r.service)return '';
  const hasIssue=solution.faults.some(o=>o.line===i);
  return btn('pickLine','<span class="sdTag" style="--sdTint:'+marker[1]+'">'+lineName(i)+'</span><span><b>'+lineTitle(i)+'</b><small>'+marker[0]+' · '+fmt(r.len,1)+' m'+(spec.via?' · pinned':'')+(hasIssue?' · check':'')+'</small></span>',i,'sdPipeRow '+(line===i?'sdActive':'')+(hasIssue?' sdDanger':''),lineTitle(i))
 }).join('')+'</div>'
}
function sideField(k,value,name,items){return '<label><span>'+name+'</span>'+list(k,value,items.map((x,i)=>[i,x]))+'</label>'}
function pinRun(i){
 const r=routeAt(i);if(!r||!editableLine(i))return;
 const way=r.corners.slice(1,-1).map(p=>p.toArray().map(designNumber));
 // Preserve the nozzle tangents and directed elbows of the existing route.
 if(!way.length)way.push(pointAlong(r,.5).p.toArray().map(designNumber));
 S.selectedPoint=0;
 writeSpec(i,spec=>{spec.via=way.slice(0,24);spec.axis=r.offset?'curve':'direct'},'Waypoints pinned')
}
function waypointPosition(){
 const a=pipeSpec(model.links[line])?.via?.[S.selectedPoint];
 return a?new V(...a):null
}
function focusLine(i){
 const r=routeAt(i);if(!r?.pts.length)return;
 const box=new T.Box3().setFromPoints(r.pts),p=box.getCenter(new V()),span=box.getSize(new V());
 const dist=Math.max(span.y*2,span.x,span.z,4);
 moveView(p,Math.max(8,dist*1.7/Math.min(1,cam.aspect)))
}
function pipesPage(){
 const l=model.links[line],r=routeAt(line),spec=l?pipeSpec(l):{};
 if(!l||isShaft(l)||!r||r.service==='air'){
  return label('Lines',String(model.links.filter(l=>!isShaft(l)).length))+
   list('service',S.filter,[['all','All services'],...Object.keys(services).filter(k=>k!=='shaft').map(k=>[k,services[k][0]])])+
   help('Select a line here or on the plant to edit its centreline, bore and fittings. Gold shafts use the coupling tools.')+
   lineRows()
 }
 const flow=solution.runs?.get(line)?.flow,manual=!!spec.via,run=r.run;
 const tabs=row(btn('pipeTab','Shape','shape',S.pipeTab==='size'||S.pipeTab==='items'?'':'sdOn'),btn('pipeTab','Size','size',S.pipeTab==='size'?'sdOn':''),btn('pipeTab','Fittings','items',S.pipeTab==='items'?'sdOn':''));
 let html=row(btn('pipeList','‹ Lines'),btn('focusLine',icon('focus',16)+' Frame',line))+
   '<div class="sdSection">'+label(lineName(line),services[r.service][0])+'<b>'+lineTitle(line)+'</b>'+
   row('<strong class="sdValue">'+units(r.len,1)+'</strong>','<span>'+fmt(r.turns,1)+' × 90°</span>')+
   (!run.hood&&solution.runs?.has(line)?btn('metal','Growth & wall section',line,'sdFull'):'')+
   (flow?mk('Pressure drop',fmt(flow.dp*100,2)+' kPa'):help('Complete the circuit to see losses.'))+tabs+'</div>';
 if(S.pipeTab==='size'){
  html+=section('Internal diameter',
   field('run.id',run.id,'Bore · mm',25,7500,1)+field('run.count',run.count,'Parallel runs',1,24,1)+
   sideField('run.finish',spec.finish??0,'Material',lineStyles.map(p=>p.name))+
   field('run.wallMM',Math.round(run.wall*1000),'Wall · mm',2,240,1)+
   field('run.fitTemp',spec.fitTemp??15,'Fit-up · °C',-10,45,1)+
   mk('Roughness',run.finish.rough+' mm')+
   sideField('run.elbow',spec.elbow??1,'Elbows',elbowFamily.map(p=>p.name))+
   btn('designSize','Restore design sizing','','sdFull'))+
   section('Thermal protection',field('run.jacket',run.jacket,'Insulation · mm',0,320,1)+sideField('run.lag',spec.lag??0,'Material',lagging.map(p=>p.name))+
    mk('Conductivity',run.lag.k+' W/m·K')+
    mk('Outside Ø',Math.round(run.od*1000)+' mm')+
    (run.count>1?help('Equal barrels share total flow. The display groups them in one corridor.'):''))+
   btn('sizeStudy','Compare bore sizes →','','sdFull sdAccent','Compare with the live plant',!solution.runs)
 }else if(S.pipeTab==='items'){
  html+=section('Fittings',help('A valve adds resistance. Closing it blocks the circuit. Location follows the nearest usable straight.')+
   '<div class="sdAddFittings">'+fittings.map((v,j)=>btn('addItem','+ '+v.name,j,'','Add '+v.name,run.items.length>=8||run.hood)).join('')+'</div>'+
   (run.hood?help('Exhaust hoods cannot accept inline fittings.'):'')+
   sideField('run.support',spec.support??0,'Supports',['Auto','Pipe rack','None']));
  const plan=hardwarePlan(r);
  for(const [j,item] of run.items.entries()){
   const h=plan.placed.find(o=>o.i===j);
   html+=section(fittings[item[0]].name+' '+(j+1),
    row(btn('itemLook',h?'At '+units(h.at,1):'No space',j,'','Frame fitting',!h),btn('itemDelete','Remove',j,'sdDanger'))+
    field('itemAt.'+j,item[1],'Target %',1,99,1)+
    ([0,2].includes(item[0])?sideField('itemState.'+j,item[2],'Position',['Open','Throttle','Closed']):'')+
    mk('Local K',item[2]===2?'Closed':fmt(fittingK(item),2)))
  }
 }else{
  let shape=manual?btn('autoRun','Return to automatic','','sdFull'):btn('pin','Pin editable waypoints','','sdAccent sdFull');
  if(!run.hood)shape+=btn('routeStudy','Compare paths ↗','','sdFull');
  if(manual){
   S.selectedPoint=clamp(S.selectedPoint,0,Math.max(0,spec.via.length-1));
   const p=waypointPosition();
   shape+=sideField('runAxis',stepOrder.indexOf(spec.axis||'yxz'),'Join points',stepOrder.map(a=>a==='direct'?'Direct · allow slope':a==='curve'?'Tangent curve':a.toUpperCase()))+
    '<div class="sdNodes">'+spec.via.map((_,i)=>btn('pickBend',i+1,i,i===S.selectedPoint?'sdOn':'','Select waypoint '+(i+1))).join('')+'</div>';
   if(p)shape+=label('Waypoint '+(S.selectedPoint+1))+
    vectorInput('via',p)+row(btn('lookBend','Frame'),btn('dropBend','Remove','','sdDanger'))+
    row(btn('prevBend','‹ Previous','','','Previous',S.selectedPoint===0),btn('nextBend','Next ›','','','Next',S.selectedPoint===spec.via.length-1));
   shape+=btn('splitBend','+ Insert midway','','sdFull','Insert after selection',spec.via.length>=24)+
    field('plane',S.plane??p?.y??0,'Work plane · m',-18,150,.05)+
    btn('via',S.tool==='via'?'Finish routing':'Pick point in 3D','',S.tool==='via'?'sdFull sdOn':'sdFull sdAccent','Insert from the viewport',spec.via.length>=24)+
    help('Drag the colored axes or centre handle. Insert points after the selected waypoint. Nozzle stubs stay connected as equipment moves.')
  }else shape+=help('Automatic routing compares elevations and alternate lanes. Pin waypoints to control the route in 3D.');
  html+=section('Centreline',shape)
 }
 return html+section('Line checks',mk('Flow area',fmt(run.area,3)+' m²')+
  (flow?.profile&&flow.profile.length>1?btn('steamTrace','Steam profile',line,'sdFull sdAccent'):'')+
  (solution.runs?.get(line)?.grade?btn('grade','Pressure profile',line,'sdFull sdAccent'):'')+
   mk('Straight lengths',String(hardwarePlan(r).straight.length))+
  (r.flaws?.length?'<p class="sdWarn">'+txt(r.flaws[0])+'</p>':'')+
  row(btn('scanLine','Clearance check'),btn('resetLine','Reset','','sdDanger','Remove all custom routing and hardware')))
}
function updateWaypoint(v){
 const at=S.selectedPoint;
 writeSpec(line,spec=>{spec.via[at]=[v.x,v.y,v.z].map(designNumber)},'Waypoint moved')
}
function pointOnWorkingPlane(e){
 if(!model.links[line])return null;
 const h=S.plane??waypointPosition()?.y??0;
 const pt=onPlane(e,h);if(!pt)return null;
 for(const k of ['x','z'])pt[k]=designNumber(Math.round(pt[k]/(snap?S.step:.05))*(snap?S.step:.05));
 return parcelFits(pt.x,pt.z)?pt:null
}
function insertWaypoint(p){
 const l=model.links[line],via=pipeSpec(l).via;
 if(!p||!via||via.length>=24)return;
 S.selectedPoint=Math.min(via.length,S.selectedPoint+1);
 writeSpec(line,spec=>spec.via.splice(S.selectedPoint,0,p.toArray().map(designNumber)),'Waypoint inserted')
}
function placeWaypoint(e){
 const pt=pointOnWorkingPlane(e);
 if(!pt){inform('Aim toward a point on the work plane within the plot.','warn');return}
 insertWaypoint(pt)
}
function routingAction(k,v){
 const i=Number(v),l=model.links[line];
 switch(k){
 case 'pickLine':sdLine(i);break;
 case 'focusLine':focusLine(i);break;
 case 'pipeList':S.tool='select';sdSelect([]);break;
 case 'pipeTab':S.pipeTab=v;setTool('select');syncUI();break;
 case 'pin':pinRun(line);break;
 case 'routeStudy':showPaths(line);break;
 case 'pathOption':drawPaths(i);break;
 case 'applyPath':acceptPath(i);break;
 case 'autoRun':S.tool='select';writeSpec(line,o=>{delete o.via;delete o.axis},'Automatic path');break;
 case 'resetLine':S.tool='select';edit(()=>storeSpec(model,l,{}),'Automatic settings restored.',true);break;
 case 'designSize':writeSpec(line,o=>{delete o.count;delete o.id;delete o.elbow;delete o.finish;delete o.wallMM},'Design sizes restored');break;
 case 'steamTrace':steamSheet(i);break;
 case 'steamVar':steamSheet(S.steamInspect.i,i);break;
 case 'steamSpot':case 'steamMax':findSteamPoint(i,k==='steamMax');break;
 case 'metal':openPipeStudy(line);break;
 case 'makeLoop':makeLoop(i);break;
 case 'sizeStudy':boreStudy(line);break;
 case 'addItem':{
  const current=pipeSpec(l).items||[];
  if(current.length>=8)return true;
  const positions=[50,25,75,12,88,40,60,33];
  writeSpec(line,o=>(o.items??=[]).push([i,positions[current.length],0]),'Fitting installed');
  break
 }
 case 'itemLook':{
  const r=routeAt(line),item=hardwarePlan(r).placed.find(o=>o.i===i);
  if(item)moveView(item.p,Math.max(4,r.diameter*7));break
 }
 case 'itemDelete':writeSpec(line,o=>o.items.splice(i,1),'Fitting removed');break;
 case 'via':setTool(S.tool==='via'?'select':'via');syncUI();break;
 case 'lookBend':moveView(waypointPosition(),Math.max(6,routeAt(line).diameter*9));break;
 case 'pickBend':case 'prevBend':case 'nextBend':
  S.selectedPoint=k==='pickBend'?i:S.selectedPoint+(k==='prevBend'?-1:1);syncUI();break;
 case 'dropBend':writeSpec(line,o=>o.via.splice(S.selectedPoint,1),'Waypoint removed');break;
 case 'splitBend':{
  const spec=pipeSpec(l),r=routeAt(line);
  const p=waypointPosition()||r.pts[0],next=spec.via[S.selectedPoint+1];
  insertWaypoint(p.lerp(next?new V(...next):r.pts.at(-1),.5));break
 }
 case 'scanLine':openReview('clash',line);break;
 default:return false
 }
 return true
}
function routingChange(k,v){
 const [a,b]=k.split('.');
 if(a==='service'){S.filter=v;syncUI();return true}
 if(a==='plane'){S.plane=+v;markLayer();return true}
 if(!model.links[line])return false;
 if(a==='run')writeSpec(line,spec=>spec[b]=+v,'Line specification updated');
 else if(a==='runAxis')writeSpec(line,spec=>spec.axis=stepOrder[+v],'Axis order changed');
 else if(a==='itemAt'||a==='itemState')writeSpec(line,spec=>spec.items[+b][a==='itemAt'?1:2]=+v,'Fitting adjusted');
 else return false;
 return true
}
function routeOverlay(){
 if(line<0||!model.links[line]||isShaft(model.links[line]))return '';
 const spec=pipeSpec(model.links[line]),r=routeAt(line);
 const probe=S.probe;
 let svg=probe?.i===line?marker(probe.point,'#fa9263',7)+chip(projected(probe.point),'Profile · '+lineName(line),'#ffba8f',-26):'',manual=S.page==='lines'&&spec.via&&(!S.pipeTab||S.pipeTab==='shape');
 if(manual){
  const g=S.drag;
  if(g?.via||S.tool==='via'&&S.cursor){
   const s=clone(spec);
   if(g?.via)s.via[S.selectedPoint]=g.via.toArray();else s.via.splice(S.selectedPoint+1,0,S.cursor.toArray());
   const l=model.links[line],a=find(l[0]),b=find(l[2]);
   const preview=manualRun({...r.run,spec:s},r.pts[0],r.pts.at(-1),direction(a,portAt(a,l[1])),direction(b,portAt(b,l[3])),Math.max(1.15,r.diameter*r.run.bend.ratio),true);
   for(let j=1;j<preview.pts.length;j++)svg+=worldLine(preview.pts[j-1],preview.pts[j],'#67ffcd',3.4,'8 2');
   svg+=chip(projected(pointAlong(preview,.5).p),units(preview.len),'#67ffcd',-24)
  }
  for(const [j,pos] of spec.via.entries()){
   const p=new V(...pos),a=screen(p);
   if(a.inside&&j!==S.selectedPoint)svg+='<g data-sd="pickBend" data-val="'+j+'" class="sdGrip"><circle cx="'+a.x+'" cy="'+a.y+'" r="10" fill="#172c39" stroke="#ffd378" stroke-width="2"/><text x="'+a.x+'" y="'+(a.y+4)+'" text-anchor="middle" fill="#ffd378">'+(j+1)+'</text></g>'
  }
  const pos=g?.via||waypointPosition();
  if(pos)svg+=harness(pos,'via')
 }
 if(!manual&&S.page==='lines'){
  svg+=chip(projected(pointAlong(r,.5).p),lineName(line)+' · '+units(r.len,1),'#ffda8d',-23);
  for(const ob of hardwarePlan(r).placed)svg+=chip(projected(ob.p),fittings[ob.item[0]].name,ob.item[2]===2?'#ffa487':'#c1fff1',19)
 }
 return svg
}
