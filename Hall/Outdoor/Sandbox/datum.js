function datumStart(train=false){
 if(!inSandbox()||!sel||S.drag||!enabled())return;
 const p=main();
 if(train&&!model.links.some(l=>isShaft(l)&&(l[0]===p.id||l[2]===p.id))){inform('Pick a shaft member or generator first.','warn');return}
 if(live){live=false;drawPlant();display()}
 if(train)sdSelect(matchingTrain(model,p.id,'shaft'));
 const ids=S.ids.slice(),fixed=model.parts.filter(o=>!ids.includes(o.id)&&!masked(o));
 if(!train&&!fixed.length){inform('Leave one machine visible outside the selection.','warn');return}
 const first=fixed.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
 const c=S.datum={train,ids,sourceId:p.id,sourceKey:'base',targetId:first?.id,targetKey:'base',turn:0,gap:train?1.5:0,face:false,
  link:false,slide:new V(),axes:'xyz',baseline:JSON.stringify(model),kind:'part',clock:0};
 S.page='layout';setTool('select');
 startPreview(c);datumUpdate(c);
 $('sdPage').scrollTop=0
}
function datumEnd(){
 const c=S.datum;if(!c)return;
 S.datum=null;clearTimeout(c.clock);endPreview(c);redraw()
}
function datumUpdate(c){
 if(!c||c!==S.datum)return;
 const result=c.train?shaftLayout(model,c.sourceId,c.gap):fixturePlacement(model,c);
 c.trial=result;c.note='';clearTimeout(c.clock);
 const proposal=result.b,lock=proposal&&lockedDelta(model,proposal);
 if(lock){result.error=title(lock)+' is locked in Index.';delete result.b}
 const view=result.b||model,parts=view.parts.filter(o=>c.ids.includes(o.id)),changed=[];
 c.visible=parts;
 c.clashes=parts.filter(p=>view.parts.some(q=>p!==q&&hit(p,q))||view.district?.others.some(r=>r.unit.parts.some(q=>hit(p,q))));
 // Emit the existing meshes at their candidate poses without allocating a
 // second set of moving parts or altering the saved hierarchy.
 try{
  for(const p of parts){
   const n=objects.get(p.id);if(!n)continue;
   n.visible=true;pose(n,p);changed.push(n)
  }
  projection.startDrag(changed);projection.translate(new V());
  const before=c.saved.affected.length;
  if(view.links.length>model.links.length)c.saved.affected.push(view.links.length-1);
  sendProposal(c,view);c.saved.affected.length=before
 }finally{
  for(const n of changed){n.visible=false;pose(n,find(n.userData.id))}
 }
 syncUI();markLayer();
 if(result.b)c.clock=setTimeout(()=>{
  if(c!==S.datum||c.trial!==result)return;
  const old=model;
  try{
   model=result.b;
   const r=calculate();
   c.note=r.faults[0]?.msg||(r.solved?fmt(s(0),3)+' MW  ·  '+fmt(r.length,1)+' m pipe':'Incomplete circuit')
  }finally{model=old;solution=calculate()}
  const out=$('sxMateNote');if(out)out.textContent=c.note;markLayer()
 },145)
}
function datumCancel(){
 const c=S.datum;
 datumEnd();if(c)sdSelect(c.ids)
}
function datumPanel(){
 const c=S.datum,eligible=model.parts.filter(o=>!c.ids.includes(o.id)&&!masked(o));
 const select=(key,caption,items)=>'<label><span>'+caption+'</span>'+list('datum.'+key,c[key],items)+'</label>';
 const point=(key,id)=>list('datum.'+key,c[key],fixtureMarks(find(id)).map(m=>[m.key,m.name]));
 const parts=ps=>ps.map(p=>[p.id,title(p)]);
 const result=c.trial;
 const feedback=result.error||(!c.clashes.length?'Clear envelopes':c.clashes.length+' overlapping · placement allowed');
 const set=c.train?section('Shaft line',select('sourceId','Anchor',parts(selected()))+field('datum.gap',c.gap,'Gap · m',.12,3.5,.01)+
   help('The anchor stays put. Casings and the generator on either side move into line. Review pinned pipes and the condenser after alignment.')):
  section('Moving reference',list('datum.sourceId',c.sourceId,parts(selected()))+point('sourceKey',c.sourceId))+
  section('Fixed reference',list('datum.targetId',c.targetId,parts(eligible))+point('targetKey',c.targetId)+
   row(btn('datumFace','Oppose','',c.face?'sdOn':''),btn('datumLink','Connect','',c.link?'sdOn':''))+
   help('Click a visible target in the yard to sample its nearest port or face. Connect also joins compatible sockets.'))+
  section('Placement',select('axes','Align',['xyz','xz','xy','yz','x','z','y'].map(x=>[x,x.toUpperCase()]))+
    row(btn('datumTurn','↶',-1),'<b>'+((result.angle??c.turn)*90)+'°</b>',btn('datumTurn','↷',1))+
    field('datum.gap',c.gap,'Normal gap · m',-100,100,.01)+
    label('World offset')+vectorInput('datum',c.slide,false)+btn('datumShift','Set offset','','sdFull'));
 return label(c.train?'Fit shaft train':'Align references',c.ids.length+' parts')+
   row(btn('datumApply','Apply','','sdAccent sdGrow','',!result.b),btn('datumExit','Cancel'))+
   '<div class="'+(result.error||c.clashes.length?'sdWarn':'sdPass')+'">'+txt(feedback)+'</div>'+
   '<span id="sxMateNote">'+txt(c.note)+'</span>'+
   row(btn('datumFocus','Frame trial'),btn('datumOld','Original'))+set
}
function datumSample(e){
 const c=S.datum;if(!c||c.train)return;
 const hit=pick9(e),q=hit?.id&&find(hit.id);
 if(!q||c.ids.includes(q.id)){inform('Choose a machine outside the selection.');return}
 const candidates=fixtureMarks(q).sort((a,b)=>hit.point.distanceToSquared(a.where)-hit.point.distanceToSquared(b.where));
 c.targetId=q.id;c.targetKey=candidates[0].key;
 datumUpdate(c)
}
function datumChange(key,value){
 const c=S.datum;if(!c)return;
 if(key==='axes'||key.endsWith('Key'))c[key]=value;
 else c[key]=Number(value);
 if(key==='targetId')c.targetKey='base';
 if(key==='sourceId')c.sourceKey='base';
 datumUpdate(c)
}
function datumButtons(k,v){
 if(k==='datum'||k==='shaftLayout'){datumStart(k==='shaftLayout');return true}
 const c=S.datum;if(!c)return false;
 switch(k){
 case 'datumApply':{
  if(!c.trial.b)return true;
  const {ids,b}=c.trial;
  if(JSON.stringify(model)!==c.baseline){datumCancel();inform('The design changed. Start alignment again.','warn');return true}
  datumEnd();sel=ids[0];S.ids=ids;
  edit(()=>model=b,'Aligned '+ids.length+' parts. Ctrl + Z to undo',true);return true
 }
 case 'datumExit':datumCancel();return true;
 case 'datumFocus':fitParts(c.visible);return true;
 case 'datumOld':fitParts(selected());return true;
 case 'datumFace':c.face=!c.face;break;
 case 'datumLink':c.link=!c.link;break;
 case 'datumTurn':c.turn=(c.turn+4+Number(v))%4;c.face=false;break;
 case 'datumShift':{
  const v=inputsXYZ('datum');if(!v)return true;
  c.slide.set(v.x,v.y,v.z);break
 }
 default:if(!['projection','fold','bearing','light','sound'].includes(k)){datumEnd();syncUI()}return false
 }
 datumUpdate(c);return true
}
function datumOverlay(){
 const c=S.datum,o=c.trial,ink=c.clashes.length?'#ffc078':'#84f2cf';
 let svg=c.visible.map(p=>frameBox(p,ink,false,true)).join('');
 if(o.target){
  const h=o.target.where,p=o.source.where,x=new V(o.where.x,o.where.y,o.where.z);
  svg+=marker(h,'#ffdb7c',7)+chip(projected(h),o.target.name,'#ffdb7c',28)+marker(x,ink,6)+chip(projected(x),o.source.name,ink,-28)+worldLine(x,h,ink,3,'7 4')+worldLine(p,x,'#a3ccdb',2,'4 6')
 }
 $('sdOverlay').innerHTML=svg;
 const out=$('sdReadout');out.hidden=false;out.classList.toggle('sdWarning',!!o.error||!!c.clashes.length);
 out.textContent=o.error||c.note||'Proposed placement   ·   Enter to apply   Esc to cancel'
}
