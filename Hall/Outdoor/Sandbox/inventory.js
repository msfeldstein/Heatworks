// View filters never remove a process object from the engineering model.
// Equipment tags and position locks are design attributes. Visibility is a
// local viewport preference, cleared when another station or unit is opened.
const viewport={mask:new Set(),mute:new Set(),term:'',scope:'all',dimension:false,labels:false,local:false};
const familyLabels={heat:'Heat supply',shaft:'Turbine deck',feed:'Feedwater',sink:'Heat rejection'};
const familyOf=p=>sources.includes(p.k)?'heat':turbines.includes(p.k)||p.k==='gen'||p.k==='rh'?'shaft':coolers.includes(p.k)||['cw','cond'].includes(p.k)?'sink':'feed';
function clearMasks(all=false){
 viewport.mask.clear();viewport.mute.clear();viewport.local=false;
 if(all){viewport.term='';viewport.scope='all';viewport.labels=false}
}
function masksActive(){
 return (viewport.local||viewport.mute.size||viewport.mask.size)&&inSandbox()&&!inspection&&!cutShell
}
function masked(p){
 return masksActive()&&viewport.mask.has(p.id)
}
function mutedLine(l){
 return masksActive()&&(viewport.mute.has(portAt(find(l[0]),l[1])?.service)||masked(find(l[0]))||masked(find(l[2])))
}
function lockedDelta(before,after){
 if(!inSandbox()||before!==after&&before.district?.focus!==after.district?.focus)return null;
 const next=new Map(after.parts.map(o=>[o.id,o]));
 return before.parts.find(p=>{
  if(!p.fixed)return false;
  const t=next.get(p.id);
  return !t||['x','y','z','r'].some(k=>Math.abs(t[k]-p[k])>.00001)
 })
}
function viewportRefresh(){
 S.probe=null;
 for(const id of viewport.mask)if(!find(id))viewport.mask.delete(id);
 drawPlant();display('',true);markLayer()
}
function inventoryList(){
 const term=viewport.term.trim().toLowerCase(),scope=viewport.scope;
 return model.parts.filter(p=>{
  const family=familyOf(p);
  const txt=[title(p),card(p.k),p.id,p.k].join(' ').toLowerCase();
  return txt.includes(term)&&(scope==='all'||scope===family||scope==='fixed'&&p.fixed||scope==='hidden'&&masked(p)||
   scope==='issues'&&solution.faults.some(q=>q.id===p.id))
 })
}
function inventoryRows(){
 const items=inventoryList();
 const head=label('Machines',items.length+' / '+model.parts.length);
 const rows=Object.entries(familyLabels).map(([k,name])=>{
  const group=items.filter(p=>familyOf(p)===k);
  if(!group.length)return '';
  return '<section class="sxGroup">'+row(btn('treeGroup',name,k,'sxGroupBtn'),btn('treeHideGroup',group.every(masked)?'Show':'Hide',k,'sxMini'))+
   group.map(p=>{
    const picked=S.ids.includes(p.id),inactive=masked(p),fault=solution.faults.some(o=>o.id===p.id);
    const label='<b>'+(fault?'⚠ ':'')+txt(title(p))+'</b><span>'+(p.alias?txt(card(p.k))+' · ':'')+'Y '+fmt(p.y,1)+' m</span>';
    return '<div class="sxMachine'+(inactive?' sxOff':'')+'">'+
     btn('treePick',label,p.id,picked?'sdOn':'','Select · Shift adds to the set')+
     btn('treeFrame',icon('focus',14),p.id,'sxIcon','Frame machine')+
     btn('treeLock',p.fixed?icon('lock',14):icon('unlock',14),p.id,'sxIcon '+(p.fixed?'sdOn':''),p.fixed?'Unlock position':'Lock position')+
     btn('treeHide',icon('view',15),p.id,'sxIcon '+(inactive?'sxDim':''),inactive?'Show machine':'Hide machine')+'</div>'
   }).join('')+'</section>'
 }).join('');
 return head+(rows||help('No matching equipment.'))
}
function inventoryPanel(){
 const selectedCount=S.ids.length;
 const controls=label('Equipment index',String(selectedCount)+' picked')+
  '<input id="sxSearch" aria-label="Filter machines" type="search" placeholder="Name, tag or number" value="'+txt(viewport.term)+'">'+
  list('tree.scope',viewport.scope,[['all','All families'],...Object.entries(familyLabels),['issues','Startup issues'],['fixed','Position locked'],['hidden','Hidden']])+
  row(btn('treeMatch','Select list'),btn('treeShow','Show all'))+
  row(btn('treeIsolate','Isolate','','','Keep selected equipment visible',!selectedCount),btn('treeNames',viewport.labels?'Tags on':'Tags','',viewport.labels?'sdOn':''),btn('treeLocal','Solo unit','',viewport.local?'sdOn':'','Hide other units',!model.district?.others.length));
 const picked=selectedCount?section('Selection',row(btn('treeArrange','Adjust'),btn('treeName','Tag','','','',selectedCount!==1),btn('treeLockSet',selected().every(o=>o.fixed)?'Unlock':'Lock'))+
   row(btn('treeFrameAll','Frame set'),btn('planSave','Save plan'))):'';
 const servicesShown=Object.entries(services).filter(([k])=>model.links.some(l=>portAt(find(l[0]),l[1])?.service===k));
 return controls+picked+'<div id="sxInventory">'+inventoryRows()+'</div>'+
   (servicesShown.length?section('Visible services','<div class="sdNodes">'+servicesShown.map(([k,t])=>btn('treeService',t[0],k,viewport.mute.has(k)?'':'sdOn')).join('')+'</div>'):'')+
   help('Shift-click to select a set. H hides the selection. Shift + H restores visibility. Locks protect placement, rotation and deletion. All equipment remains in the cycle.')
}
function chooseTree(ids){
 for(const id of ids)viewport.mask.delete(id);
 sdSelect(ids);S.page='tree';syncUI()
}
function treeName(){
 const p=main();if(!p)return;
 const body='<label class="sxName">Equipment tag<input maxlength="24" id="sxTag" value="'+txt(p.alias||'')+'" placeholder="'+txt(card(p.k))+'"></label>'+
  help('Use letters, digits, spaces, hyphens, underscores or dots. Clear the tag to restore the default label.')+
  '<span id="sxTagError" class="sxErr"></span>'+row(btn('closeDialog','Cancel'),btn('treeTag','Apply',p.id,'sdAccent'));
 modal('Tag '+card(p.k)+' '+p.id,'<div class="sxPlanDialog">'+body+'</div>','Equipment');
 const field=$('sxTag');field.focus();field.select();
 field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();command('treeTag',String(p.id))}}
}
function treeCommands(k,v){
 const id=Number(v);
 switch(k){
 case 'treeTag':{
  const p=find(id),tag=$('sxTag').value.trim();
  if(tag&&!validPartTag(tag)){$('sxTagError').textContent='Check characters and length.';break}
  $('sdModal').close();edit(()=>{if(tag)p.alias=tag;else delete p.alias},'Equipment tag updated',true);break
 }
 case 'treeGroup':chooseTree(inventoryList().filter(p=>familyOf(p)===v).map(o=>o.id));break;
 case 'treeMatch':chooseTree(inventoryList().map(p=>p.id));break;
 case 'treePick':chooseTree(S.treeShift?S.ids.includes(id)?S.ids.filter(n=>n!==id):[...S.ids,id]:[id]);break;
 case 'treeFrame':chooseTree([id]);aim(find(id));break;
 case 'treeFrameAll':fitParts(selected());break;
 case 'treeName':treeName();break;
 case 'treeLockSet':case 'treeLock':{
  const items=k==='treeLock'?[find(id)]:selected(),on=!items.every(o=>o.fixed);
  edit(()=>{for(const p of items)if(on)p.fixed=true;else delete p.fixed},on?'Position locked':'Position unlocked',true);
  break
 }
 case 'treeLocal':viewport.local=!viewport.local;viewportRefresh();break;
 case 'treeArrange':setPage('layout');break;
 case 'treeNames':viewport.labels=!viewport.labels;syncUI();break;
 case 'treeHideGroup':case 'treeHide':case 'treeHideSet':case 'treeIsolate':{
  const ps=k==='treeHideGroup'?inventoryList().filter(p=>familyOf(p)===v):k==='treeHide'?[find(id)]:k==='treeIsolate'?model.parts.filter(p=>!S.ids.includes(p.id)):selected();
  const hide=k==='treeIsolate'||!ps.every(masked);
  if(k==='treeIsolate')clearMasks();
  for(const p of ps)if(hide)viewport.mask.add(p.id);else viewport.mask.delete(p.id);
  const remaining=S.ids.filter(id=>!viewport.mask.has(id));
  if(line>=0||remaining.length!==S.ids.length)sdSelect(remaining);else viewportRefresh();break
 }
 case 'treeShow':clearMasks();viewportRefresh();break;
 case 'treeService':if(viewport.mute.has(v))viewport.mute.delete(v);else viewport.mute.add(v);viewportRefresh();break;
 default:return false
 }
 return true
}


function treeOverlay(){
 if(!inSandbox()||!viewport.labels||S.page==='units'||S.drag||S.stamp||S.bench||mode!=='move'||carry)return '';
 const tags=model.parts.filter(o=>!masked(o)&&sel!==o.id).map(p=>{
  const point=new V(p.x,p.y+size(p)[2],p.z),at=screen(point);
  return {p,point,at}
 }).filter(t=>t.at.inside).sort((a,b)=>a.point.distanceToSquared(cam.position)-b.point.distanceToSquared(cam.position));
 const placed=[];let svg='';
 for(const {p,point,at} of tags){
  const label=title(p),w=Math.max(86,label.length*7+18),x=clamp(at.x,w/2+8,lastWidth-w/2-8);
  let y=clamp(at.y-22,82,lastHeight-108);
  while(placed.some(t=>Math.abs(t.x-x)<(w+t.w)/2+4&&Math.abs(t.y-y)<25))y+=26;
  if(y>lastHeight-72||Math.abs(y-at.y)>105)continue;
  placed.push({x,y,w});
  const color=p.fixed?'#ffce83':'#bedee9';
  svg+='<g class="sxUnitPin" data-sd="treePick" data-val="'+p.id+'">'+
   pixelLine([x,y],[at.x,at.y],color,1)+'<rect x="'+(x-w/2)+'" y="'+(y-11)+'" width="'+w+'" height="22" rx="4" fill="#0b1c28ef" stroke="#587888"/>'+
   '<text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="'+color+'">'+txt(label)+'</text></g>'
 }
 return svg
}
function inventoryMount(){
 root.addEventListener('input',e=>{
  if(e.target.id==='sxSearch'){viewport.term=e.target.value;$('sxInventory').innerHTML=inventoryRows();$('sdPage').scrollTop=0}
 },true);
 root.addEventListener('click',e=>{S.treeShift=e.shiftKey},true)
}
function beforeDraw(){
 const token=model.district?.focus||1;
 if(S.visibleUnit!==token){clearMasks(true);S.visibleUnit=token}
 if(!inSandbox()&&(viewport.mask.size||viewport.mute.size||viewport.local||viewport.labels))clearMasks(true);
 if(S.page==='tree'&&!inSandbox())S.page='parts'
}
function leaveMasks(){clearMasks(true)}
