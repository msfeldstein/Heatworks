const shotNames=['As set','Day','Sunset','Night','Cloud'];
function flightGrab(name){
 const back=shotVector(angle,elevation);
 const at=walking?cam.position.clone().addScaledVector(back,-34):center;
 const lens=walking?cam.fov:36;
 const ride={mode:walking?1:0,light:-1,time:8,hold:1,lens};
 return {at:at.toArray(),yaw:angle,tilt:elevation,range:walking?34:range,name,ortho:false,ride}
}
function flightRecord(){
 if(inspection||carry||S.drag||S.stamp||S.bench||S.datum)return false;
 if(cam.isOrthographicCamera){inform('Switch to perspective to record a flythrough.','warn');return true}
 const n=model.views?.length||0;
 if(n>=24){inform('This unit already has 24 views. Remove one first.','warn');return true}
 const key=flightGrab('Shot '+(n+1));
 edit(()=>{(model.views??=[]).push(key)},key.name+' captured',true);
 inform('Shot '+(n+1)+' saved · Shift + K opens Flythrough');
 return true
}
function flightDiagram(sheet,index){
 if(!sheet.frames.length)return '';
 const records=[],bounds=new T.Box3();
 const parts=unitEntries(model).flatMap(r=>r.unit.parts);
 for(const q of parts)bounds.expandByPoint(new V(q.x,q.y,q.z));
 for(const a of sheet.frames){
  const row=[];
  for(let i=0;i<=64;i++){
   const node=flightPose(sheet,a.start+a.hold+a.time*i/64-.00000001);
   bounds.expandByPoint(node.eye);row.push(node.eye)
  }
  records.push(row)
 }
 const origin=bounds.getCenter(new V()),delta=bounds.getSize(new V()),s=Math.min(524/Math.max(5,delta.x),168/Math.max(5,delta.z));
 const X=x=>284+s*(x-origin.x),Z=z=>106+s*(z-origin.z);
 const equipment=parts.map(p=>{
  const [w,d]=size(p);
  return '<rect x="'+X(p.x-w*.5)+'" y="'+Z(p.z-d*.5)+'" width="'+Math.max(2,s*w)+'" height="'+Math.max(2,s*d)+'" fill="#43616c" stroke="#78939b" stroke-width=".67"/>'
 }).join('');
 const track=records.map((row,i)=>'<polyline points="'+row.map(v=>X(v.x)+','+Z(v.z)).join(' ')+'" stroke="'+(i===index?'#ffd290':'#69e8c2')+'" opacity="'+(i===index?1:.64)+'" stroke-width="2.35" fill="none"/>').join('');
 const ticks=sheet.frames.map(a=>{
  const u=X(a.eye.x),v=Z(a.eye.z),on=index===a.i;
  return '<g data-sd="flightSelect" data-val="'+a.i+'" transform="translate('+u+','+v+')" style="cursor:pointer"><title>'+txt(a.view.name)+'</title><circle r="10" fill="'+(on?'#ffcc79':'#78efd5')+'" stroke="#244754" stroke-width="2"/><text y="4" fill="#152736" font-size="11" font-weight="bold" text-anchor="middle">'+(a.i+1)+'</text></g>'
 });
 ticks.push(ticks.splice(index,1)[0]);
 return '<svg class="sxViewGraph" viewBox="0 0 568 212"><g>'+equipment+track+ticks.join('')+'</g><text font-size="13" x="536" y="17" fill="#99adb8">N ↑</text></svg>'
}
function flightEditor(draft=clone(model.views||[]),index=0){
 if(!inSandbox()||S.stationLive||inspection||S.stamp||S.datum||S.bench||S.drag||carry||pending)return;
 walkKeys.clear();
 index=clamp(index,0,Math.max(draft.length-1,0));
 const n=draft.length,sheet=flightSheet(draft),shot=draft[index],cfg=shot&&flightSpec(shot);
 const order=sheet.frames.map(a=>btn('flightSelect','<em>'+String(a.i+1).padStart(2,'0')+'</em><span>'+txt(a.view.name)+'</span><small>'+flightModes[a.mode]+' · '+fmt(a.time+a.hold,1)+'s</small>',a.i,'sxCue'+(a.i===index?' sdOn':''))).join('');
 const field=(tag,key,min,max,step)=>'<label>'+tag+'<input id="sxView_'+key+'" type="number" step="'+step+'" min="'+min+'" max="'+max+'" required value="'+cfg[key]+'"></label>';
 const list=(tag,key,choices,offset=0)=>'<label>'+tag+'<select id="sxView_'+key+'">'+choices.map((q,i)=>'<option value="'+(i-offset)+'" '+(i-offset===cfg[key]?'selected':'')+'>'+q+'</option>').join('')+'</select></label>';
 const tools=shot?'<div class="sxShotFields"><label>Shot name<input maxlength="42" id="sxView_name" required></label>'+
  list('Move to next','mode',flightModes)+list('Light','light',shotNames,1)+
  field('Move time · s','time',1,120,'any')+field('Hold first · s','hold',0,30,'any')+field('Vertical lens · °','lens',18,82,'any')+'</div>'+
  row(btn('flightMove','↑ Earlier',-1,'','',index===0),btn('flightMove','↓ Later',1,'','',index===n-1),btn('flightFrom','Use current camera','','','Replace just the position and direction',!!cam.isOrthographicCamera),btn('flightRemove','Remove','','sdDanger'))+
  help('Arc turns around the subject. Dolly moves the camera in a line. Fly over adds height midway. Orbit turns a full circle then cuts. Cut holds the frame until the next shot. Check low passes for obstructions.'):'';
 const head=label('Sequence',n+' / 24 views &nbsp; · &nbsp; '+fmt(sheet.total,1)+' s');
 const intro=help('Press K to add views while building or flying. Shift + K opens this editor. Each unit has its own sequence. Changes use the same saved views as Layout.');
 const empty='<div class="sxBlankShot"><strong>Frame your station</strong>'+help('Capture your current view or start with an automatic flight around the equipment. Add views and adjust the motion between them.')+'</div>';
 const left='<div class="sxCueList">'+head+'<div id="sxShotLine">'+order+'</div>'+
   row(btn('flightAdd','Capture view','','','Append current view',n>=24||!!cam.isOrthographicCamera),btn('flightAuto','Auto flight','','','Append generated views of this plant',n>=24||!model.parts.length))+intro+'</div>';
 const right='<div>'+(n?flightDiagram(sheet,index)+tools:empty)+
  row(btn('flightPlay','▶ Preview','','','Run a temporary copy of your station',!n||!model.parts.length),btn('flightSave','Save sequence','','sdAccent'))+'</div>';
 modal('Flythrough','<div class="sxStory">'+left+right+'</div>',txt(model.district?.label||model.name)+' &nbsp; / &nbsp; Camera');
 if(shot){
  $('sxView_name').value=shot.name;
  const list=$('sxShotLine'),selected=list.children[index];
  list.scrollTop=selected.offsetTop-list.offsetTop-list.clientHeight*.5+selected.clientHeight*.5
 }
 const commit=()=>{
  if(!shot)return true;
  for(const el of root.querySelectorAll('.sxShotFields input'))if(!el.reportValidity())return false;
  const name=$('sxView_name').value.trim();
  if(!name){$('sxView_name').focus();return false}
  const ride={};for(const q of ['time','hold','mode','light','lens'])ride[q]=+$('sxView_'+q).value;
  if(name!==shot.name)shot.name=name;
  if(Object.keys(ride).some(k=>ride[k]!==cfg[k]))shot.ride=ride;
  return true
 };
 S.flightEdit=(k,v)=>{
  if(k!=='flightRemove'&&!commit())return;
  switch(k){
   case 'flightSelect':index=+v;break;
   case 'flightRemove':draft.splice(index,1);break;
   case 'flightFrom':{
    const next=flightGrab(shot.name);next.ride={...flightSpec(shot),lens:next.ride.lens};draft[index]=next;break
   }
   case 'flightMove':[draft[index],draft[index+Number(v)]]=[draft[index+Number(v)],draft[index]];index+=Number(v);break;
   case 'flightAuto':draft.push(...autoFlight(model).slice(0,24-n));index=n;break;
   case 'flightAdd':draft.push(flightGrab('Shot '+(n+1)));index=n;break;
   case 'flightPlay':{
    $('sdModal').close();
    stationStart();
    if(S.stationLive)startFlight(S.stationLive,draft,{index});else flightEditor(draft,index);
    return
   }
   case 'flightSave':{
    $('sdModal').close();S.flightEdit=null;
    if(JSON.stringify(model.views||[])!==JSON.stringify(draft)){
     edit(()=>{if(draft.length)model.views=draft;else delete model.views},'Camera sequence saved',true)
    }
    return
   }
  }
  flightEditor(draft,index)
 }
}
