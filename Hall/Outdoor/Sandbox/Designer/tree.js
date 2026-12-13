const layerUI={open:false,fold:new Set()};
function assemblyTree(){
 if(!inSandbox())return '';
 const layers=model.layers||[],selectedIds=S.ids,tree=layerUI.open;
 const toggle=row(btn('layerList','Layers · '+layers.length,'',tree?'sdOn':''),
  btn('layerNew','New layer','','','Group selected machines or make an empty folder',layers.length>=96));
 if(!tree)return toggle;
 const machines=ids=>ids.map(id=>{
  const p=find(id),linked=model.patterns?.find(g=>g.includes(id));
  return row(btn('treePick',txt(title(p))+(linked?' · ×'+linked.length:''),id,selectedIds.includes(id)?'sdGrow sdOn':'sdGrow'),
   btn('layerMask',viewport.mask.has(id)?'Show':'Hide','m'+id,'','Toggle machine visibility'))
 }).join('');
 const branch=(parent,depth)=>layers.filter(g=>g.parent===parent).map(g=>{
  const ids=layerParts(model,g.id),open=!layerUI.fold.has(g.id);
  return '<div class="hwFolder" style="margin-left:'+Math.min(4,depth)*4+'px">'+
   row(btn('layerFold',open?'−':'+',g.id,'','Expand or collapse'),btn('layerPick',txt(g.name)+' · '+ids.length,g.id,'sdGrow','Select layer and descendants',!ids.length))+
   (open?row(btn('layerEdit','Edit',g.id),btn('layerAssign','Assign',g.id,'','Move selection here',!selectedIds.length),
    btn('layerMask',ids.every(id=>viewport.mask.has(id))?'Show':'Hide',g.id,'','Show or hide this branch',!ids.length)):'')+
   '</div>'+(open?machines(g.ids)+branch(g.id,depth+1):'')
 }).join('');
 const loose=model.parts.filter(p=>!layers.some(g=>g.ids.includes(p.id))).map(p=>p.id);
 return toggle+help('Assign moves the selection into a layer. Hiding a layer leaves its equipment in the calculation.')+
  '<div class="hwTree">'+branch(0,0)+(loose.length?label('Unassigned',loose.length)+machines(loose):'')+'</div>'+
  (selectedIds.length?btn('layerAssign','Unassign selection',0,'sdFull'):'')
}
function layerDialog(g){
 const blocked=g?layerDesc(model,g.id):new Set();
 const choices=[[0,'Unit root'],...(model.layers||[]).filter(q=>!blocked.has(q.id)).map(q=>[q.id,q.name+' · '+q.id])];
 const name=g?.name||('Layer '+newLayerID(model));
 const body='<label class="sxName">Name<input id="hwLayerName" value="'+txt(name)+'" maxlength="24"></label>'+
  label('Inside')+list('layerParent',g?.parent||0,choices)+
  help(g?'Dissolving a layer keeps its machines and moves its contents to the parent.':S.ids.length+' machines will move to the new layer.')+
  '<span id="hwLayerErr" class="sxErr"></span>'+row(btn('closeDialog','Cancel'),g?btn('layerDelete','Dissolve',g.id,'sdDanger'):'',btn('layerSubmit','Save',g?.id||0,'sdAccent'));
 modal(g?'Layer settings':'Create a layer','<div class="sxPlanDialog">'+body+'</div>','Index');
 const el=$('hwLayerName');el.focus();el.select();el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();command('layerSubmit',String(g?.id||0))}}
}
function assignLayer(b,key,ids){
 const chosen=new Set(ids);
 for(const g of b.layers||[]){
  g.ids=g.ids.filter(id=>!chosen.has(id));
  if(g.id===key)g.ids.push(...ids)
 }
}
function organizationCommands(k,v){
 const key=+v,layer=model.layers?.find(q=>q.id===key);
 switch(k){
 case 'layerList':layerUI.open=!layerUI.open;syncUI();break;
 case 'layerNew':layerDialog(null);break;
 case 'layerEdit':if(layer)layerDialog(layer);break;
 case 'layerFold':if(layerUI.fold.has(key))layerUI.fold.delete(key);else layerUI.fold.add(key);syncUI();break;
 case 'layerSubmit':{
  const name=$('hwLayerName').value.trim(),parent=+root.querySelector('[data-sdfield="layerParent"]').value;
  if(!validPartTag(name)){$('hwLayerErr').textContent='Use letters, numbers, spaces, dot, dash or underscore.';break}
  $('sdModal').close();layerUI.open=true;layerUI.fold.delete(parent);
  edit(()=>{
   if(layer)Object.assign(layer,{name,parent});
   else {
    const id=newLayerID(model);layerUI.fold.delete(id);
    (model.layers??=[]).push({name,parent,id,ids:[]});assignLayer(model,id,S.ids)
   }
  },'Assembly tree updated.',true);break
 }
 case 'layerDelete':{
  if(!layer)break;
  $('sdModal').close();
  edit(()=>{
   const parent=model.layers.find(g=>g.id===layer.parent);
   if(parent)parent.ids.push(...layer.ids);
   for(const g of model.layers)if(g.parent===key)g.parent=layer.parent;
   model.layers=model.layers.filter(g=>g!==layer);
   if(!model.layers.length)delete model.layers
  },'Layer dissolved. Equipment retained.',true);break
 }
 case 'layerAssign':edit(()=>assignLayer(model,key,S.ids),'Membership updated.',true);break;
 case 'layerPick':chooseTree(layerParts(model,key));break;
 case 'layerMask':{
  const ids=v.startsWith('m')?[+v.slice(1)]:layerParts(model,key);
  const hidden=ids.every(i=>viewport.mask.has(i));
  for(const i of ids)if(hidden)viewport.mask.delete(i);else viewport.mask.add(i);
  viewportRefresh();break
 }
 case 'cadLinked':{
  const plan=selectedPlan();if(!plan)return true;
  const members=S.ids.slice();beginStamp(plan);
  if(S.stamp){S.stamp.linkSource=members;syncUI();redrawStamp(true)}
  break
 }
 case 'cadFamily':sdSelect([...new Set(S.ids.flatMap(id=>model.patterns?.find(g=>g.includes(id))||[id]))]);break;
 case 'cadDetach':edit(()=>{
  const ids=new Set(S.ids);
  model.patterns=model.patterns.map(g=>g.filter(id=>!ids.has(id))).filter(g=>g.length>=2);
  if(!model.patterns.length)delete model.patterns
 },'Selection now has independent specifications.',true);break;
 default:return false
 }
 return true
}
function linkedActions(){
 if(!inSandbox()||!S.ids.length)return '';
 const links=model.patterns?.filter(g=>g.some(id=>S.ids.includes(id)))||[];
 return btn('cadLinked','Place linked copy…','','sdFull','Place a duplicate that shares equipment specifications')+
  (links.length?row(btn('cadFamily','Select linked'),btn('cadDetach','Detach'))+help('Linked copies share specifications. Their locations, tags and pipe connections stay independent.'):'')
}
function stampOptions(o){
 if(o.unit)return '';
 return row(btn('stampMirror','Mirror X','x',o.mx?'sdOn':''),btn('stampMirror','Mirror Z','z',o.mz?'sdOn':''))+
  (o.linkSource?help('Linked to '+o.linkSource.length+' originals. Changes to machine specifications apply to the corresponding copies.'):
   o.rows*o.cols>1?btn('stampBinding',o.linkArray?'Linked specifications':'Independent copies','',o.linkArray?'sdFull sdOn':'sdFull'):'')+
  (o.mx||o.mz?help('Reflects installation points and shaft directions. Machines retain their handedness. Review nozzle alignment.'):'')
}
function flipStamp(o,k){
 const flipped=reflectedPlan(o.plan,k);
 if(!flipped){inform('No space for this reflection at the source location.','warn');return}
 o.plan=flipped;o.ports=portalList(flipped);o.anchor=-1;o.pair=null;o.loose=false;
 o['m'+k]=!o['m'+k]
}
