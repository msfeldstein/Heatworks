// Plans are local to Outdoor Works. An older generation stays available if
// the newest file is truncated. They never share a slot with assemblies.
const shelf={plans:[],ready:false,error:'',locked:false,g:0,slot:10,busy:false,clipboard:null};
async function loadShelf(){
 try{
  const raw=await Promise.all([disk.readslot(9),disk.readslot(10)]);
  const ok=raw.map((s,j)=>({info:s&&unpackShelf(s),slot:9+j})).filter(x=>x.info).sort((x,y)=>y.info.g-x.info.g);
  if(ok.length)Object.assign(shelf,ok[0].info,{slot:ok[0].slot});
  if(ok.length<raw.filter(Boolean).length){
   shelf.locked=!ok.length;
   shelf.error=ok.length?'Recovered an earlier plan library.':'Cannot read either plan library. Originals preserved.'
  }
 }catch{ shelf.error='Plan storage could not be opened.';shelf.locked=true }
 shelf.ready=true;
 if(active&&S.page==='plans')syncUI()
}
const shelfReady=loadShelf();
async function changeShelf(plans){
 if(!shelf.ready||shelf.locked||shelf.busy)return false;
 if(plans.length>120){inform('The library is full. Remove an unused plan first.','warn');return false}
 const g=shelf.g+1,slot=shelf.slot===9?10:9,packet=shelfPacket(plans,g);
 if(packet.length>7500000||!unpackShelf(packet)){inform('Cannot save this plan. Check the selection size.','warn');return false}
 shelf.busy=true;
 try{
  if(!await disk.writeslot(slot,packet)||await disk.readslot(slot)!==packet)throw Error();
  Object.assign(shelf,{plans,g,slot,error:''});return true
 }catch{shelf.error='Unable to verify the new plan library. Previous version retained.';inform(shelf.error,'warn');return false}
 finally{shelf.busy=false}
}
function sketchPlan(b,cls=''){
 const bounds=layoutBounds(b.parts),span=bounds.getSize(new V()),center=bounds.getCenter(new V());
 const factor=Math.min(178/Math.max(1,span.x),73/Math.max(1,span.z));
 const x=v=>98+(v-center.x)*factor,z=v=>46+(v-center.z)*factor;
 const ink=p=>sources.includes(p.k)?'#e4b985':coolers.includes(p.k)?'#77b8f2':p.k==='gen'?'#ffd166':turbines.includes(p.k)?'#84e1ce':'#9eacbc';
 const blobs=b.parts.slice().sort((a,d)=>a.y-d.y).map(p=>{
  const [w,d]=size(p),c=ink(p);
  const W=Math.max(w*factor,3),D=Math.max(d*factor,3),u=x(p.x),v=z(p.z);
  const box=(rx=1.6)=>'<rect x="'+(u-W/2)+'" y="'+(v-D/2)+'" width="'+W+'" height="'+D+'" rx="'+rx+'" />';
  const shape=p.k==='wet'&&!p.cells?'<circle cx="'+u+'" cy="'+v+'" r="'+(W/2)+'"/><circle cx="'+u+'" cy="'+v+'" r="'+(W*.29)+'" fill="none"/>':
    box(turbines.includes(p.k)||p.k==='gen'?Math.min(D,W)*.38:1.5);
  return '<g fill="'+c+'" fill-opacity=".27" stroke="'+c+'" stroke-width="1">'+shape+'</g>'
 }).join('');
 const wiring=b.links.map(l=>{
  const a=b.parts.find(p=>p.id===l[0]),c=b.parts.find(p=>p.id===l[2]);
  return '<path d="M'+x(a.x)+' '+z(a.z)+' H'+x(c.x)+' V'+z(c.z)+'" stroke="'+(isShaft(l)?'#f5ce71':'#b0d5eb')+'" opacity=".52" fill="none" stroke-width="1"/>'
 }).join('');
 return '<svg class="sxPlan '+cls+'" viewBox="0 0 196 92" aria-hidden="true">'+wiring+blobs+'</svg>'
}
function planBasic(b){
 const span=layoutBounds(b.parts).getSize(new V());
 return b.parts.length+' parts  ·  '+b.links.length+' links  ·  '+fmt(span.x,1)+' × '+fmt(span.z,1)+' m'
}
function suggestedPlans(){
 if(shelf.stock)return shelf.stock;
 const a=demo(),n=lakeshore(),h=summit(),f=canyon();
 const items=[
  [a,[2,4,5,10],'Condensing shaft set'],
  [n,[4,5,12,10,6],'Triple LP island'],
  [h,[7,8,12],'Feed heating string'],
  [a,[9,11],'Tower and lift pump'],
  [f,[9,11],'Hybrid cooling loop'],
  [a,[5,6,10],'LP and condenser']
 ];
 return shelf.stock=items.map(([b,ids,name])=>{
  const plan=copySelection(b,ids);if(plan)plan.name=name;return plan
 }).filter(Boolean)
}
function planCard(p,key,extra=''){
 if(p.wholeUnit)return '<div class="sxCard">'+btn('planUnitPlace',sketchPlan(p)+'<b>'+txt(p.name)+'</b><small>Unit · '+p.parts.length+' parts · '+(p.sitePlan?.runs.length||0)+' works · '+(p.views?.length||0)+' views</small>',key,'sxTile','Place as a unit')+
   row(btn('planUnitPlace','Place unit',key,'sdAccent'),btn('planUnitOpen','Open copy',key,'','Replace the current yard · Ctrl + Z to undo'))+extra+'</div>';
 return '<div class="sxCard">'+btn('planPlace',sketchPlan(p)+'<b>'+txt(p.name)+'</b><small>'+planBasic(p)+'</small>',key,'sxTile','Place '+p.name)+extra+'</div>'
}
function blueprintPanel(){
 if(S.stamp)return stampControls();
 const count=S.ids.length;
 const plans=shelf.plans.map((p,j)=>planCard(p,j,row(btn('planRename','Rename',j),btn('planRemove','Remove',j,'sdDanger')))).reverse().join('');
 const built=suggestedPlans().map((p,j)=>planCard(p,'b'+j)).join('');
 const clipboard=shelf.clipboard?row(btn('planPaste','Paste   ·   Ctrl + V','','sdFull')):'';
 return label('Plans',shelf.plans.length+' saved')+
  help('Select an assembly, then save a reusable copy with its internal lines. Pick any plan below to place it.')+
  btn('planSave',count?'Save '+count+' selected':'Pick parts in Layout','',count?'sdFull sdAccent':'sdFull')+
  btn('planWhole','Save active unit','','sdFull','Keep parts, site work, unit settings, dimensions and views',!model.parts.length)+
  clipboard+(shelf.error?'<p class="sdWarn">'+txt(shelf.error)+'</p>':'')+
  (shelf.ready?'':help('Opening plan library…'))+
  (plans?label('Your plans')+plans:'')+label('Workshop sets')+built
}
function selectedPlan(){
 return copySelection(model,S.ids.slice(),false)
}
async function managePlan(k,j){
 await shelfReady;
 if(!inSandbox()||shelf.busy||shelf.locked)return;
 if(k==='planSave'&&!S.ids.length){setPage('layout');return}
 const whole=k==='planWhole';
 const p=whole?{...clone(unitOnly(model)),name:model.district?.label||model.name,wholeUnit:true}:k==='planSave'?selectedPlan():shelf.plans[j];
 if(!p){inform('Select a valid group to save.','warn');return}
 const drop=k==='planRemove';
 const body='<div class="sxNameView">'+sketchPlan(p)+'<div><b>'+txt(p.name)+'</b><p>'+planBasic(p)+'</p><p>'+portalList(p).length+' external sockets</p></div></div>'+
  (whole?help('Includes site work, dimensions, camera route and operating settings. Place it as a separate unit or open it as an editable copy.'):'')+
  (drop?help('This removes only the plan from your library. Copies already placed stay in their yards.'):'<label class="sxName">Plan name<input id="sxName" required maxlength="46"></label>')+
  '<div class="sxErr" id="sxNameError"></div>'+row(btn('closeDialog','Cancel'),btn('planConfirm',drop?'Remove plan':'Save plan','',drop?'sdDanger':'sdAccent'));
 modal(whole?'Save active unit':drop?'Remove from library?':k==='planSave'?'Save blueprint':'Rename blueprint','<div class="sxPlanDialog">'+body+'</div>','Local library');
 const editName=$('sxName'),confirm=$('sdModal').querySelector('[data-sd="planConfirm"]');
 const unique=n=>shelf.plans.every((x,i)=>i===j&&k==='planRename'||x.name.toLowerCase()!==n.toLowerCase());
 if(editName){
  let name=p.name.slice(0,40),i=2;while(!unique(name))name=p.name.slice(0,39)+' '+i++;
  editName.value=name;editName.focus();editName.select();
  editName.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();confirm.click()}}
 }
 S.planConfirm=async()=>{
  const plans=shelf.plans.slice(),name=editName?.value.trim();
  if(!drop&&(!name||!unique(name))){$('sxNameError').textContent='Enter an unused name.';return}
  if(drop)plans.splice(j,1);else if(k==='planRename')plans[j]={...p,name};else plans.push({...p,name});
  confirm.disabled=true;
  if(!await changeShelf(plans)){if(confirm.isConnected){$('sxNameError').textContent=shelf.error||'Unable to save.';confirm.disabled=false}return}
  if(!confirm.isConnected)return;
  $('sdModal').close();setPage('plans');inform(drop?'Removed from library.':'Saved '+name)
 }
}
