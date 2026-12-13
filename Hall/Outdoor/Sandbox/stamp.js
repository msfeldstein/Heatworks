function stampControls(){
 const o=S.stamp,ref=o.plan;
 const qty=o.rows*o.cols;
 const ports=o.ports.map(({v,p},i)=>[String(i),title(p)+' · '+v.label]);
 const allow=!o.unit&&qty===1;
 const mate=allow&&ports.length>0;
 const choices=mate?[['-1','Free placement'],...ports]:[];
 const picked=o.anchor>=0&&mate;
 const portal=picked?o.ports[o.anchor].v:null;
 const targets=picked?model.parts.flatMap(p=>sockets(p).filter(v=>freeGrowth(v,o.ports[o.anchor].p,portal)).map(v=>[wireCode(v),title(p)+' · '+v.label])):[];
 const lock=!!o.pair&&!o.loose;
 return label(o.unit?'Add generating unit':'Place blueprint',qty+' ×')+
  '<div class="sxTile sxPlate">'+sketchPlan(ref)+'<b>'+txt(ref.name)+'</b><small>'+planBasic(ref)+'</small></div>'+
  row(btn('stampCommit',o.unit?'Install unit':'Place here','','sdAccent sdGrow'),btn('stampCancel','Cancel'))+
  '<div id="sxStampRead"></div>'+
  (o.pair?btn('stampLoose',o.loose?'Snap faces together':'Move with connection','','sdFull'):'')+
  section('Anchor · '+title(ref.parts[0]),row(btn('stampYaw','↶ 90°',-1),btn('stampFocus','Frame'),btn('stampYaw','90° ↷',1))+
   vectorInput('plan',o.origin,false)+row(btn('stampMove','Set position','','sdGrow'),o.unit?'':btn('stampAgain',o.repeat?'Repeat ✓':'Repeat','',o.repeat?'sdOn':''))+
   help('Place in the yard or enter coordinates. Click to build, R to turn, Q / E for elevation. Middle-drag to pan.'))+
  (mate?section('Mate to socket',list('stamp.anchor',o.anchor,choices)+
    (picked?(targets.length?list('stamp.target',o.pair?o.pair.to+'-'+o.pair.target:'',[['','Select a destination'],...targets])+
     field('stamp.gap',o.gap,'Gap · m',.12,portal.service==='shaft'?3.5:35,.01)+
     help(lock?'Socket aligned. Place here joins the two ports.':'Pick an open port. The assembly turns and lifts to meet it.'):help('No compatible free destination on this unit.')):'')):'')+
  (!o.unit?section('Rectangular array',row(field('stamp.cols',o.cols,'Columns',1,12,1),field('stamp.rows',o.rows,'Rows',1,12,1))+
   field('stamp.dx',o.dx,'X pitch · m',-1000,1000,.01)+field('stamp.dz',o.dz,'Z pitch · m',-1000,1000,.01)+
   help('Pitch is the distance between anchors. All copies share one undo step.')):'')
}
function beginStamp(plan,unit=false,origin=null){
 if(!inSandbox()||!plan?.parts?.length||!validBay(plan))return;
 if(!unit&&model.parts.length+plan.parts.length>yardLimit){inform('No room in this unit.','warn');return}
 if($('sdModal').open)$('sdModal').close();
 if(files.open)files.close();
 if(walking)walkMode(false);
 if(cutShell)setCut(false);
 if(S.stamp)stopStamp();
 resetPick();S.ids=[];mode='move';live=false;showHouse=false;$('houseY').classList.remove('on9');
 drawPlant();display();
 const span=layoutBounds(plan.parts).getSize(new V()),p=plan.parts[0];
 const base=layoutBounds(plan.parts).getCenter(new V());
 const spot=origin||{x:Math.round(center.x+p.x-base.x),z:Math.round(center.z+p.z-base.z),y:p.y};
 S.stamp={plan:clone(plan),unit,origin:spot,turn:0,cols:1,rows:1,dx:Math.ceil(span.x+4),dz:Math.ceil(span.z+4),
   anchor:-1,pair:null,gap:1.5,ports:portalList(plan),repeat:false,queue:0};
 S.tool='select';S.measureA=S.cursor=null;
 setPage('plans');redrawStamp(true)
}
function stopStamp(){
 const o=S.stamp;if(!o)return;
 clearTimeout(o.delay);S.stamp=null;
 projection.endDrag();root.classList.remove('sxPlacing');markLayer()
}
function stampGhost(o){
 const prev=model,oldResults=solution;
 // Build a local-space preview and send it once. The pointer stream only
 // changes a translation. Large arrays fall back to full-size envelopes.
 const node=new T.Group(),n=o.rows*o.cols;
 const boxOnly=o.plan.parts.length*n>36||o.plan.parts.length*n>yardLimit||n>8;
 const pivot=o.plan.parts[0];
 try{
  model=o.plan;solution={banks:new Map()};
  const xy=blueprintPose(o.plan,{x:0,y:o.origin.y,z:0},o.turn);
  const machines=o.plan.parts.map(p=>({...p,...xy(p)}));
  const list=new T.Group();
  if(!boxOnly){
   for(const p of machines){
    const shape=module9(p);pose(shape,p);list.add(shape)
   }
   const oldParts=model.parts;
   model={...model,parts:machines};
   for(const l of model.links){
    const spec=pipeSpec(l);
    if(spec.via){
     const via=spec.via.map(([x,y,z])=>{const u=xy({x,y,z});return [u.x,u.y,u.z]});
     model.pipework={...model.pipework,[lineTag(l)]:{...spec,via}}
    }
    const r=route(l);
    for(let j=1;j<r.pts.length;j++)beam(list,isShaft(l)?gold:0x87f4dd,r.pts[j-1].toArray(),r.pts[j].toArray(),r.diameter||.45,true)
   }
   model.parts=oldParts
  }else{
   for(const q of machines){
    const [w,d,h]=size(q);
    box(0x619c9b,q.x,q.y+h*.5,q.z,w*.98,h,d*.98,list)
   }
  }
  node.add(list);
  for(let i=1;i<Math.min(n,48);i++){
   const c=list.clone();c.position.set((i%o.cols)*o.dx,0,Math.floor(i/o.cols)*o.dz);node.add(c)
  }
  projection.startDrag([node]);o.hasGhost=true
 }finally{model=prev;solution=oldResults}
}
function quickStamp(o){
 const count=o.cols*o.rows,parts=o.plan.parts,trial=[];
 let error=count>48?'Array exceeds 48 copies.':'',clash=false;
 if(count*parts.length+(o.unit?0:model.parts.length)>yardLimit)error='This unit would exceed 160 machines.';
 if(!error)for(let i=0;i<count;i++){
  const origin={...o.origin,x:o.origin.x+(i%o.cols)*o.dx,z:o.origin.z+Math.floor(i/o.cols)*o.dz};
  const xf=blueprintPose(o.plan,origin,o.turn);
  const placed=parts.map(p=>({...p,...xf(p)}));
  for(const p of placed){
   if(!insideSite(p)||p.y<0||p.y>80)error='Outside plot or elevation limit';
   if(model.parts.some(q=>hit(q,p))||trial.some(q=>hit(q,p)))clash=true
  }
  trial.push(...placed)
 }
 return {trial,error,clash}
}
function stampMessage(o){
 const q=o.quick;
 return q.error||o.result?.error||(q.clash?'Overlap · placement allowed':o.pair?o.loose?'Linked · free placement':'Socket aligned':'Ready to place')
}
function stampTrial(o){
 if(o.unit)return campusPlacement(o);
 return stampSelection(model,o.plan,o)
}
function stampReadout(){
 const o=S.stamp,el=$('sxStampRead');if(!el||!o?.quick)return;
 const ready=!(o.quick.error||o.result?.error);
 el.className=ready&&!o.quick.clash?'sdPass':'sdWarn';
 el.textContent=stampMessage(o)+(o.estimate?' · '+o.estimate:'');
 const confirm=root.querySelector('[data-sd="stampCommit"]');
 if(confirm)confirm.disabled=!ready
}
function redrawStamp(mesh=false){
 const o=S.stamp;if(!o)return;
 root.classList.add('sxPlacing');
 const state=quickStamp(o);o.quick=state;
 o.result=null;o.estimate='';
 if(mesh){
  if(!state.trial.length){projection.endDrag();o.hasGhost=false}
  else stampGhost(o)
 }
 projection.translate(new V(o.origin.x,0,o.origin.z));
 clearTimeout(o.delay);
 for(const e of root.querySelectorAll('[data-coordinate="plan"]'))if(document.activeElement!==e)e.value=bare(o.origin[e.dataset.dim]);
 if(!state.error)o.delay=setTimeout(()=>{
  if(o!==S.stamp||o.quick!==state)return;
  o.result=stampTrial(o);
  if(o.result.b){
   const old=model;
   try{
    model=o.result.b;
    const cost=calculate();
    o.estimate=cost.solved&&!cost.faults.length?fmt(s(0),2)+' MW':(cost.faults.length||1)+' startup checks'
   }finally{model=old;solution=calculate()}
  }
  stampReadout();markLayer()
 },165);
 stampReadout();markLayer()
}
function stampHover(e){
 const o=S.stamp;
 if(!o||o.pair&&!o.loose||grab||e.target!==surface)return;
 const point=onPlane(e,o.origin.y);if(!point)return;
 const snapSize=e.altKey?.01:snap?S.step:.05;
 const v=x=>designNumber(Math.round(clamp(x,-4000,4000)/snapSize)*snapSize);
 const x=v(point.x),z=v(point.z);
 if(x===o.origin.x&&z===o.origin.z)return;
 o.origin={...o.origin,x,z};redrawStamp()
}
function stampOverlay(o){
 if(!o.quick)return '';
 const color=o.quick.error?'#ff8974':o.quick.clash?'#ffca72':'#85f2d3';
 let svg=placeWorkOutline(o,color)+marker(new V(o.origin.x,o.origin.y,o.origin.z),color,5);
 for(const p of o.quick.trial)svg+=frameBox(p,color,false,true);
 if(o.pair){
  const pe=wireEnd(o.pair.to+'-'+o.pair.target);
  svg+=previewMate(o);if(pe){const at=socketLoc(find(pe.id),pe);svg+=marker(at,'#ffe292',6)+chip(projected(at),pe.label,'#ffe292',-24)}
 }
 return svg
}
function placePlan(){
 const o=S.stamp;if(!o||o.quick.error)return;
 const result=stampTrial(o);
 if(result.error){inform(result.error,'warn');o.result=result;stampReadout();return}
 const {ids,b}=result;
 stopStamp();setPage('layout',false);resetPick();S.ids=o.unit?[]:ids.slice();sel=S.ids[0]||null;
 edit(()=>model=b,'Installed '+o.plan.name+' · Ctrl + Z to undo',true);
 if(o.repeat&&!o.unit&&!o.pair){
  const shifted={...o.origin,x:o.origin.x+o.cols*o.dx};
  beginStamp(o.plan,false,shifted);
  Object.assign(S.stamp,{turn:o.turn,cols:o.cols,rows:o.rows,dx:o.dx,dz:o.dz,repeat:true});
  syncUI();redrawStamp(true)
 }
}
function aimMate(o,code){
 const token=o.ports[o.anchor],target=wireEnd(code);
 if(!token||!target){o.pair=null;return}
 const next=matePlan(o.plan,token.v,find(target.id),target,o.turn,o.gap);
 if(next)Object.assign(o,next,{loose:false});
 else{o.loose=true;o.pair={from:token.p.id,to:target.id,source:token.v.key,target:target.key};inform('Different nozzle axes. Place to route between them.')}
}
function stampChange(k,v){
 const o=S.stamp;if(!o)return;
 if(k==='target'){o.loose=false;aimMate(o,v)}
 else{
  o[k]=Number(v);
  if(k==='gap'&&o.pair)aimMate(o,o.pair.to+'-'+o.pair.target);
  else o.pair=null;
  if(o.cols*o.rows!==1)o.anchor=-1
 }
 syncUI();redrawStamp(true)
}
function stampButtons(k,v){
 const o=S.stamp;if(!o)return false;
 switch(k){
 case 'stampLoose':toggleMate(o);break;
 case 'stampCommit':placePlan();return true;
 case 'stampCancel':stopStamp();setPage('plans');return true;
 case 'stampAgain':o.repeat=!o.repeat;break;
 case 'stampFocus':stampFrame(o);return true;
 case 'stampMove':case 'submitXYZ':{
  const pos=inputsXYZ('plan');if(!pos)return true;
  o.origin=pos;if(!o.loose)o.pair=null;break
 }
 case 'stampYaw':o.turn=(o.turn+Number(v)+4)%4;if(!o.loose)o.pair=null;break;
 case 'liftPlan':o.origin.y=clamp(designNumber(o.origin.y+Number(v)),0,80);if(!o.loose)o.pair=null;break;
 default:return false
 }
 syncUI();redrawStamp(true);return true
}


// A tall cooling structure can otherwise fill the frame when an entire
// plan is rotated. Prefer an open view of the train with its tower behind.
function stampFrame(o){
 const parts=o.quick.trial;if(!parts.length)return;
 if(o.unit&&!cam.isOrthographicCamera){
  const side=parts.find(p=>p.k==='hp')?.r??o.turn;
  const nearby=unitEntries(model).flatMap(r=>r.unit.parts).filter(p=>p.k!=='mirror');
  const obstacles=[...nearby,...parts.filter(p=>size(p)[2]>35)].map(p=>({p,box:workBounds(p,1)}));
  const follow=parts.filter(p=>['hp','ip','lp','gen','cond','atom','fire','gas','pump'].includes(p.k));
  const box=layoutBounds(parts),at=box.getCenter(new V());
  const ray=new T.Ray(),hit=new V();
  let best=Infinity;
  for(const pitch of [.44,.63,.82])for(const yaw of [-.48,.48,-2.77,2.77]){
   const a=yaw-side*Math.PI/2;
   const eye=at.clone().addScaledVector(shotVector(a,pitch),Math.max(15,box.getSize(new V()).length*1.66));
   let score=Math.abs(yaw)*.07+pitch;
   for(const p of follow){
    const target=workBounds(p).getCenter(new V()),d=eye.distanceToSquared(target);
    ray.origin.copy(eye);ray.direction.copy(target).sub(eye).normalize();
    if(obstacles.some(g=>g.p!==p&&ray.intersectBox(g.box,hit)&&hit.distanceToSquared(eye)<d))score+=2
   }
   if(score<best){best=score;angle=a;elevation=pitch}
  }
 }
 fitParts(parts)
}
function placeWorkOutline(o,color){
 if(!o.unit||!o.plan.sitePlan?.runs.length)return '';
 const move=blueprintPose(o.plan,o.origin,o.turn),transform=(x,z,height)=>{
  const a=move({x,y:0,z});
  return new V(Math.round(a.x),height,Math.round(a.z))
 };
 const paths=[];
 for(const raw of o.plan.sitePlan.runs){
  const [k,x,z,u,v]=raw;
  const y=k===6?raw[5]:accessKind(k)?raw[6]/10:.1;
  const vertices=[transform(x,z,k===17?raw[5]/10:y),transform(u,v,y)];
  if(k===6||siteKinds[k].style==='pad'){
   const outline=[vertices[0],transform(u,z,y),vertices[1],transform(x,v,y)];
   for(let j=0;j<4;j++){
    const a=outline[j],b=outline[(j+1)%4];
    paths.push(worldLine(a,b,color,1.1,'6 3'));
    if(y>1)paths.push(worldLine(a,a.clone().setY(.1),color,1,'3 4'))
   }
  }else paths.push(worldLine(...vertices,k===1?'#ffd37d':color,k===1?3:1.45,k===1?'':'7 3'))
 }
 return '<g class="sxSiteGhost" opacity=".83">'+paths.join('')+'</g>'
}