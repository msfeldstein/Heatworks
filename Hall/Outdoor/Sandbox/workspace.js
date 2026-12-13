const inSandbox=()=>!avWork&&!S.job&&!operator&&!S.tour;
function modeRibbon(){
 const box=$('sxMode'),show=inSandbox();
 box.hidden=!show;
 if(!show)return;
 const mode=['plans','units'].includes(S.page)?S.page:'parts';
 if(box.dataset.active!==mode){
  box.dataset.active=mode;
  box.innerHTML=[['parts','Build'],['plans','Plans'],['units','Units']].map(([id,t])=>btn('page',t,id,id===mode?'sxOn':'')).join('')
 }
}
function workspaceCommand(k,v){
 if(!inSandbox())return false;
 if(S.stamp){
  if(stampButtons(k,v))return true;
  if(!['projection','fold','bearing','light','sound'].includes(k)){stopStamp();syncUI()}
 }
 switch(k){
 case 'planWhole':managePlan(k,-1);return true;
 case 'planUnitOpen':{
  const b=clone(shelf.plans[+v]);delete b.wholeUnit;
  if(walking)walkMode(false);if(inspection)endInspection();
  projectionMode(false);setPage('parts',false);replace(b);
  inform('Opened a copy · Ctrl + Z returns to the previous design.');return true
 }
 case 'planUnitPlace':beginStamp(shelf.plans[+v],true);return true;
 case 'planSave':case 'planRename':case 'planRemove':managePlan(k,k==='planSave'?-1:+v);return true;
 case 'planConfirm':S.planConfirm?.();return true;
 case 'planPlace':beginStamp(v.startsWith('b')?suggestedPlans()[+v.slice(1)]:shelf.plans[+v]);return true;
 case 'planPaste':beginStamp(shelf.clipboard);return true;
 }
 return campusCommand(k,v)
}
function workspaceKey(e,k,comb){
 if(!inSandbox()||S.drag||carry||!enabled()||S.sheet)return false;
 if(S.stamp){
  if(e.repeat&&['r','enter'].includes(k))return true;
  if(comb&&k==='z'){stopStamp();syncUI();return false}
  if(comb)return true;
  if(k==='q'||k==='e')return stampButtons('liftPlan',(k==='q'?-1:1)*(e.shiftKey?.1:1));
  if(k==='r')return stampButtons('stampYaw',e.shiftKey?-1:1);
  if(k==='f')return stampButtons('stampFocus');
  if(k==='escape')return stampButtons('stampCancel');
  if(k==='enter')return stampButtons('stampCommit');
  return !['tab','1','2','3','4','5','6','7','8','9'].includes(k)
 }
 if(!comb||mode!=='move')return false;
 if(k==='c'&&S.ids.length){
  const plan=selectedPlan();if(!plan)return false;
  shelf.clipboard=plan;syncUI();inform('Copied '+plan.parts.length+' parts and '+plan.links.length+' connections.  Ctrl + V to place.');
  return true
 }
 if(k==='v'&&shelf.clipboard){beginStamp(shelf.clipboard);return true}
 return false
}
function stampReadoutOverlay(){
 const o=S.stamp;
 $('sdOverlay').innerHTML=stampOverlay(o);
 const out=$('sdReadout');out.hidden=false;out.classList.toggle('sdWarning',!!(o.quick?.clash||o.quick?.error||o.result?.error));
 out.textContent=stampMessage(o)+'   ·   '+coordinate(o.origin)+(o.estimate?'   ·   '+o.estimate:'')
}
function workspaceStart(e){
 if(S.stamp&&!e.target.closest('#sdPage,#sxMode,#sdPalette,[data-sd]')&&e.target!==surface){
  stopStamp();syncUI()
 }
}

function districtContents(root){valleyRoads(root);portals(root);lineside(root);millDistrict(root);return [districtTrain(),districtFleet()]}
