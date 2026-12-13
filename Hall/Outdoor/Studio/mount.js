function command(k,v){
 if(S.drag||operator)return;
 if(tourAction(k,v))return;
 const d=$('sdModal');
 if(k==='pickLine'&&d.open)d.close();
 switch(k){
 case 'page':if(carry)clearCarry();if(mode==='pipe')act('move');setPage(v);break;
 case 'fold':
  S.expanded=!S.expanded;root.classList.toggle('rackClosed',!S.expanded);syncRibbon();applyCamera();break;
 case 'arrange':if(carry)clearCarry();if(mode==='pipe')act('move');setPage('layout');break;
 case 'lines':case 'inspect':setPage(k);break;
 case 'projection':projectionMode(!cam.isOrthographicCamera);break;
 case 'bearing':setView(v);break;
 case 'sound':
  S.volume=(S.volume+25)%100;projection.ambience(S.volume/100);S.compassYaw=null;redraw();break;
 case 'light':
  S.time=v===''?(S.time+1)%4:+v;
  projection.yardLight(S.time);S.compassYaw=null;redraw();break;
 case 'photo':togglePhoto();break;
 default:if(!yearAction(k,v)&&!wireAction(k,v)&&!siteAction(k,v)&&!jobAction(k,v)&&!dutyAction(k,v)&&!layoutAction(k,v)&&!routingAction(k,v))reviewCommand(k,v)
 }
}
function onChange(e){
 const t=e.target;
 if(!t.dataset.sdfield||operator)return;
 e.stopPropagation();
 if(!t.reportValidity())return;
 const k=t.dataset.sdfield,v=t.value;
 if(k.startsWith('year.')){S.year[k.slice(5)]=+v;yearSheet(k==='year.plan')}
 else if(k==='pitch'){S.step=+v;snap=true;toolbar();syncUI()}
 else if(k==='aisle'){S.aisle=+v}
 else if(k==='approach'){const p=find(sel);if(p?.k==='cond')edit(()=>p.approach10=Math.round(+v*10),'Tower approach revised',true)}
 else if(k==='labels'){S.labels=v;if(v==='clash')refreshCheck();syncUI()}
 else routingChange(k,v)
}
function mounted(){
 bindCinema();
 $('sdTabs').innerHTML=[['parts','Parts'],['layout','Layout'],['lines','Pipes'],['site','Site'],['inspect','Checks']].map(([k,t])=>btn('page',icon(k,19)+'<span>'+t+'</span>',k,'',t)).join('');
 stage.insertAdjacentHTML('beforeend','<div id="sdScale"></div>');
 $('sdFold').dataset.sd='fold';
 const dock=[['orbitY','orbit','Orbit'],['move9','layout','Move'],['pipe9','lines','Connect'],['rotate9','rotate','Turn'],['copy9','duplicate','Copy'],['snap9','magnet','Snap'],['delete9','trash','Remove']];
 for(const [id,g,name]of dock){
  const el=$(id);el.innerHTML=icon(g,17)+'<span>'+name+'</span>';
  if(!el.title)el.title=name;el.setAttribute('aria-label',el.title)
 }
 $('home9').innerHTML=icon('home',16);
 $('sdModal').addEventListener('close',()=>{markLayer()});
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-sd]');
  if(!el||el.disabled||operator)return;
  e.stopPropagation();command(el.dataset.sd,el.dataset.val||'')
 },true);
 root.addEventListener('change',onChange,true);
 root.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.dataset.coordinate){e.preventDefault();e.stopPropagation();layoutAction('submitXYZ',e.target.dataset.coordinate)}
 },true);
 root.addEventListener('pointerdown',onDown,true);
 root.addEventListener('pointermove',onMove,true);
 root.addEventListener('pointermove',socketHover,true);
 root.addEventListener('pointerup',finishGesture,true);
 root.addEventListener('pointercancel',cancelGesture,true);
 root.addEventListener('lostpointercapture',e=>{if(S.drag?.pointer===e.pointerId)cancelGesture()},true);
 window.addEventListener('blur',cancelGesture);
 window.addEventListener('keydown',keyboard,true);
 window.addEventListener('resize',()=>{S.compassYaw=null;redraw()});
 $('sdLayer').addEventListener('wheel',wheelCamera,{passive:false});
 $('sdPalette').addEventListener('dblclick',e=>e.stopPropagation());
}
mounted();
return {S,runCinema,bankInspector,wirePanel,wireMatch,admissionInspector,draftChange,portfolio,writeComplete:()=>writes,syncUI,handleEdit,carryAlignment,drawOverlay,projectionMode,projectionUpdate,orthoAnchor,orthoDrag,orthoWheel,
 syncRibbon,pipeInspector,shellInspector,panelSummary,keyboard,command,setPage,sdSelect,sdLine,shiftParts,force:markLayer,screen}
})();
