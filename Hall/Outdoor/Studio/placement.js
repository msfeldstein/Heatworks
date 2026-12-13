function vectorInput(prefix,p,withButton=true){
 return '<div class="sdXYZ">'+axes.map(k=>'<label><i style="color:'+colors[k]+'">'+names[k]+'</i><input aria-label="'+axisLabels[k]+' metres" data-coordinate="'+prefix+'" data-dim="'+k+'" type="number" step="any" required value="'+bare(p[k])+'"></label>').join('')+'</div>'+
 (withButton?btn('submitXYZ','Apply coordinates',prefix,'sdFull'):'')
}
function inputsXYZ(prefix){
 const values={};
 for(const e of root.querySelectorAll('[data-coordinate="'+prefix+'"]')){
  if(!e.reportValidity()||!Number.isFinite(e.valueAsNumber))return null;
  values[e.dataset.dim]=e.valueAsNumber
 }
 return axes.every(k=>Number.isFinite(values[k]))?values:null
}
function infoPlacement(p){
 const [w,d,h]=size(p);
 return label('Envelope',w+' × '+d+' × '+h+' m')+vectorInput('part',p)+
 (canFrame(p)?label('Frame · selection')+row(...frameSizes.map((v,i)=>btn('frameClass',['Std','L','XL'][i],v,selected().filter(canFrame).every(o=>(o.frameSize||100)===v)?'sdOn':'')))+
 help('Scales equipment and nozzle locations together. Ratings are set in the inspector.'):'')+
 row(btn('turn',icon('rotate',15)+' Turn',1,'','Rotate around anchor · R'),
 btn('focusSelection','Frame','','','Fit selection · F'))+
 '<div class="sdSteps">'+axes.map(k=>row(btn('jog','−',k+'-','','Nudge '+k.toUpperCase()+' back'),'<b style="color:'+colors[k]+'">'+axisLabels[k]+'</b>',btn('jog','+',k+'+','','Nudge '+k.toUpperCase()+' forward'))).join('')+'</div>'
}
function layoutPage(){
 const objs=selected(),p=main(),n=objs.length;
 const selection=label('Selection',n?n+' / '+model.parts.length:'')+
 row(btn('box',icon('box')+' Box','',S.tool==='box'?'sdOn':''),btn('selectAll','All'),btn('deselect','Clear'))+
 (p?row(btn('train','Shaft train'),btn('network','Circuit')):help('Click a machine, Shift-click to add another, or press B and drag a selection box.'))+
 (n?'<div class="sdTokens">'+objs.slice(0,18).map(a=>btn('anchor',title(a),a.id,p===a?'sdOn':'','Use '+title(a)+' as anchor')).join('')+(n>18?' + '+(n-18):'')+'</div>':'');
 const snapOptions=label('Placement')+row(btn('snap',snap?'Snap on':'Snap off','',snap?'sdOn':''),list('pitch',S.step,[.05,.1,.25,.5,1,2,5].map(v=>[v,v+' m'])))+
 row(btn('alignSnap','Align','',S.snapAlign?'sdOn':''),btn('portSnap','Sockets','',S.portSnap?'sdOn':''))+
 field('aisle',S.aisle,'Aisle gap · m',0,25,.05);
 let pick=section('Arrange',selection)+section('Grid & guides',snapOptions);
 if(n){
  const align=n>1?label('Align to anchor')+row(...axes.map(k=>btn('align',axisLabels[k],k)))+
  row(btn('align','West','edgeMinx'),btn('align','East','edgeMaxx'))+
  row(btn('align','North','edgeMinz'),btn('align','South','edgeMaxz'))+
  (n>2?row(btn('align','Space X','spacex'),btn('align','Space Z','spacez')):''):'';
  pick+=section('Anchor · '+title(p),infoPlacement(p)+align+row(btn('duplicate','Duplicate'),btn('deleteSet','Remove','','sdDanger'))+
    (n>1?btn('saveGroup','Save selection set','','sdFull sdAccent'):''))
 }
 const saved=(model.groups||[]).map((g,i)=>row(btn('recall',txt(g.name)+' · '+g.ids.length,i,'sdGrow'),btn('forget','×',i,'','Forget group'))).join('');
 if(saved)pick+=section('Selection sets',saved);
 return pick+section('Survey',row(btn('tape','Measure','',S.tool==='tape'?'sdOn':''),btn('rulers',S.showRulers?'Hide dims':'Show dims'))+
  help('Measure between surfaces. Hold Alt for a footprint centre or Shift for a nearby nozzle. Press Esc to finish.')+
  (model.dimensions||[]).map((d,i)=>row(btn('dimension',units(new V(...d.a).distanceTo(new V(...d.b))),i,'sdGrow'),btn('removeDim','×',i,'','Remove dimension'))).join(''))+
  section('Saved views',btn('saveView','Bookmark camera','','sdFull')+(model.views||[]).map((v,i)=>row(btn('view',txt(v.name),i,'sdGrow'),btn('removeView','×',i,'','Remove view'))).join(''))
}
function shiftParts(delta,turn=0,duplicate=false){
 const p=main(),ids=S.ids.slice();
 if(!p||!ids.length)return;
 const xf=rigidMove(p,delta,turn),probe=clone(model);
 const next=changeLayout(probe,ids,xf,duplicate);
 if(!next||!validBay(probe)){inform('Outside the plot or equipment limit. No changes made.','warn');return false}
 if(duplicate){S.ids=next;sel=next[0]}
 edit(()=>model=probe,duplicate?'Duplicated equipment and internal links.':'Layout saved · Undo restores the previous position.',true);
 return true
}
function duplicateSelection(){
 const a=selected(),span=layoutBounds(a).getSize(new V()),gap=S.aisle;
 for(let j=1;j<=12;j++)for(const [dx,dz] of [[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,-1]]){
  const delta=new V(j*(span.x+gap)*dx,0,j*(span.z+gap)*dz);
  const xf=rigidMove(main(),delta);
  if(a.every(p=>{
   const q={...p,...xf(p)};return insideSite(q)&&!model.parts.some(b=>hit(b,q))
  }))return shiftParts(delta,0,true)
 }
 inform('No adjacent space. Move the set or reduce the aisle first.','warn')
}
function removeSet(){
 const ids=S.ids.slice();if(!ids.length)return;
 resetPick();S.ids=[];
 edit(()=>{model.parts=model.parts.filter(p=>!ids.includes(p.id));model.links=model.links.filter(l=>!ids.includes(l[0])&&!ids.includes(l[2]))},'Removed selection · Ctrl+Z restores equipment and links.')
}
function alignSet(key){
 if(S.ids.length<2)return;
 const plan=setArrangement(selected(),key);
 if(!plan){inform('The parts cannot fit between the outside edges.','warn');return}
 if(!selected().every(p=>insideSite({...p,...plan.get(p.id)}))){inform('The alignment would cross the plot boundary.','warn');return}
 edit(()=>{for(const p of selected())Object.assign(p,plan.get(p.id))},'Aligned to '+title(main()),true)
}
function saveNamed(kind){
 const group=kind==='groups',current=model[kind]||[];
 if(current.length>=(group?48:24)){inform('Remove a saved entry first.','warn');return}
 const item=group?{ids:S.ids.slice()}:{at:center.toArray(),yaw:angle,tilt:elevation,range,ortho:!!cam.isOrthographicCamera};
 if(group&&item.ids.length<2)return;
 const fallback=group?'Set':'View';
 dialog9('Save '+(group?'selection':'view'),'<label>Name<input id="sdName" maxlength="42"></label><button class="mint9" id="sdNameOK">Save</button>');
 const v=$('sdName');v.value=fallback+' '+(current.length+1);v.select();
 $('sdNameOK').onclick=()=>{
  item.name=v.value.trim();if(!item.name){v.focus();return}
  files.close();edit(()=>{(model[kind]??=[]).push(item)},fallback+' stored with this assembly.',true)
 };
 v.onkeydown=e=>{if(e.key==='Enter')$('sdNameOK').click()}
}
function layoutAction(k,v){
 const id=Number(v),p=main();
 switch(k){
 case 'frameClass':{
  if(!p||!frameSizes.includes(id))break;
  const selectedIds=new Set(S.ids),probe=clone(model);
  const peers=probe.parts.filter(q=>selectedIds.has(q.id)&&canFrame(q));
  const ratio=id/(p.frameSize||100);
  for(const q of peers){
   for(const key of ['x','y','z'])q[key]=designNumber(p[key]+(q[key]-p[key])*ratio);
   if(id===100)delete q.frameSize;else q.frameSize=id
  }
  if(!validBay(probe)){inform('The scaled machines extend beyond the build area.','warn');break}
  edit(()=>model=probe,'Equipment frame updated. Check nozzles and deck height.',true);break
 }
 case 'box':case 'tape':
  if(inspection)endInspection();
  if(cutShell)setCut(false);
  setPage('layout',false);setTool(S.tool===k?'select':k);syncUI();break;
 case 'selectAll':sdSelect(model.parts.map(o=>o.id));break;
 case 'deselect':sdSelect([]);break;
 case 'train':case 'network':if(p)sdSelect(matchingTrain(model,p.id,k==='train'?'shaft':'connected'));break;
 case 'anchor':sdSelect([id,...S.ids.filter(i=>i!==id)]);break;
 case 'focusSelection':if(S.ids.length)fitParts(selected());break;
 case 'submitXYZ':{
  const pos=inputsXYZ(v);if(!pos)return;
  if(v==='part'&&p)shiftParts(new V(pos.x-p.x,pos.y-p.y,pos.z-p.z));
  else if(v==='via')updateWaypoint(pos);
  break
 }
 case 'turn':shiftParts(new V(),id);break;
 case 'jog':{
  const delta=new V();delta[v[0]]=(v[1]==='+'?1:-1)*(snap?S.step:.05);shiftParts(delta);break
 }
 case 'align':alignSet(v);break;
 case 'snap':act('snap');syncUI();break;
 case 'alignSnap':S.snapAlign=!S.snapAlign;syncUI();break;
 case 'portSnap':S.portSnap=!S.portSnap;syncUI();break;
 case 'rulers':S.showRulers=!S.showRulers;syncUI();break;
 case 'saveGroup':saveNamed('groups');break;
 case 'saveView':saveNamed('views');break;
 case 'recall':sdSelect(model.groups[id].ids);fitParts(selected());break;
 case 'view':{
  const a=model.views[id];projectionMode(a.ortho);
  center.set(...a.at);angle=a.yaw;elevation=a.tilt;range=a.range;applyCamera();break
 }
 case 'dimension':{
  const d=model.dimensions[id],a=new V(...d.a),b=new V(...d.b);
  S.showRulers=true;moveView(a.clone().lerp(b,.5),Math.max(7,a.distanceTo(b)*2.4));break
 }
 case 'forget':case 'removeDim':case 'removeView':{
  const key={forget:'groups',removeDim:'dimensions',removeView:'views'}[k];
  edit(()=>{model[key].splice(id,1);if(!model[key].length)delete model[key]},'Removed saved entry',true);break
 }
 case 'duplicate':duplicateSelection();break;
 case 'deleteSet':removeSet();break;
 default:return false
 }
 return true
}
function checkMove(objects,delta,turn=0,dim=null,free=false){
 const fixed=model.parts.filter(p=>!S.ids.includes(p.id)),pivot=objects[0],contacts=[];
 let xf=rigidMove(pivot,delta,turn),trial=objects.map(p=>({...p,...xf(p)}));
 if(S.snapAlign&&snap&&!free&&!turn){
  const tolerance=Math.min(.6,Math.max(.08,.008*range));
  for(const k of dim?[dim]:['x','z']){
   const guide=layoutGuide(trial,fixed,k,tolerance,S.aisle);
   if(guide){delta[k]+=guide.shift;contacts.push(guide)}
  }
  xf=rigidMove(pivot,delta,turn);trial=objects.map(p=>({...p,...xf(p)}))
 }
 const inside=trial.every(p=>insideSite(p)&&p.y>=0&&p.y<=80);
 const collision=trial.some(p=>fixed.some(q=>hit(p,q)));
 return {delta,trial,turn,contacts,inside,collision}
}
