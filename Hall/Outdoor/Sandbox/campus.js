const campusColors=['#72e7c6','#f7c369','#89c7ff','#ee91af','#d5b1ff','#a9db73','#f0a477','#80d5df'];
const unitInk=id=>campusColors[(id-1)%campusColors.length];
const focusId=()=>model.district?.focus||1;
function campusOptions(){
 const defaults=[demo,lakeshore,canyon,summit,twin9,cascades];
 return defaults.map(fn=>fn()).concat(shelf.plans)
}
function mappedStation(rows){
 const map=rows.map(({id,unit})=>{
  if(!unit.parts.length)return '';
  const ink=unitInk(id),bounds=layoutBounds(unit.parts),c=bounds.getCenter(new V());
  const draw=unit.parts.map(p=>{
   const [w,d]=size(p);
   return '<rect x="'+(p.x-w/2)+'" y="'+(p.z-d/2)+'" width="'+Math.max(12,w)+'" height="'+Math.max(12,d)+'"/>'
  }).join('');
  const offset=c.z< -450?130:-103;
  const x=clamp(c.x,-1425,225),y=c.z+offset;
  return '<g data-sd="unitJump" data-val="'+id+'" fill="'+ink+'" stroke="'+ink+'"><title>'+txt(unit.name)+'</title>'+draw+
   '<path d="M'+c.x+' '+c.z+' L'+x+' '+y+'" stroke-width="9"/><circle cx="'+x+'" cy="'+y+'" r="61" stroke="'+(id===focusId()?'white':ink)+'" stroke-width="9"/>'+
   '<text x="'+x+'" y="'+(y+28)+'" font-size="85" font-weight="700" fill="#122231" stroke="none" text-anchor="middle">'+id+'</text></g>'
 }).join('');
 return '<svg id="sxMap" aria-label="Survey map" viewBox="-1540 -630 1880 1260"><defs><pattern id="sxQuad" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M0 200V0H200" stroke="#315264" fill="none" stroke-width="8"/></pattern></defs>'+
 '<rect width="1800" height="1200" x="-1500" y="-600" stroke="#739099" fill="url(#sxQuad)" stroke-width="10"/><rect width="26" height="1200" x="314" y="-600" fill="#5292b1"/>'+map+
 '<g font-size="72" fill="#b4cbd4"><text x="-1450" y="-490">↑ N</text><text x="-1450" y="535">200 m</text></g></svg>'
}
function stationForecast(){
 const signature=JSON.stringify(model);
 if(S.reportKey!==signature){
  S.report=stationReport(model);S.reportKey=signature
 }
 return S.report
}
const unitTag=(id,label)=>'<span class="sxCode" style="--unit:'+unitInk(id)+'">'+id+'</span><span>'+txt(label)+'</span>';
function campusPanel(){
 const {totals:t,rows}=stationForecast();
 const enabled=rows.length<unitLimit;
 const cards=rows.map(({id,unit,include,value:r})=>{
  const focus=focusId()===id;
  return '<div class="sxUnit'+(focus?' sxFocus':'')+'">'+
    btn('unitJump',unitTag(id,unit.name),id,'sxUnitName','Frame '+unit.name)+
    mk(focus?'Editing':'Parked',!include?'Excluded':r.ready?fmt(r.net,2)+' MW':'Blocked',!include?'':r.ready?'sdPass':'sdWarn')+
    (!r.ready?help(txt(r.issue)):'')+
    row(btn(focus?'unitBuild':'unitFocus',focus?'Build':'Edit unit',id,focus?'sdOn':''),btn('unitInclude',include?'Exclude':'Include',id),btn('unitDetails','•••',id,'','Rename or remove'))+'</div>'
 }).join('');
 return label('Station',rows.length+' / '+unitLimit+' units')+mappedStation(rows)+
  row(btn('campusFit','Frame all'),btn('campusSurvey','Site map'))+
  (rows.length>1?btn('stationScan','Clearances · '+(stationForecast().conflicts.pipes.length+stationForecast().conflicts.items.length),'','sdFull '+(stationForecast().conflicts.bad.size?'sdDanger':'')):'')+
  section('Station forecast',mk('Net export',fmt(t.net,2)+' MW','sdPass')+mk('Ready',t.ready+' of '+rows.length)+
   btn('campusReport','Compare units','','sdFull')+help('Select a number to frame a unit. Click the grid to move the camera. Edit one unit at a time.'))+
  (enabled?section('New unit',btn('campusClone','Copy active unit','','sdFull sdAccent','',!model.parts.length)+
    '<select id="sxNewUnit" aria-label="Source design">'+campusOptions().map((p,i)=>'<option value="'+i+'">'+txt(p.name)+'</option>').join('')+'</select>'+
    row(btn('campusAdd','Place design'),btn('campusBlank','Empty unit'))):'')+
  cards+help('Each unit has independent boilers, cooling and utilities. Test plant operates the unit being edited. P&ID and headline meters follow that unit.')
}
function campusFit(plan=false){
 const ps=unitEntries(model).flatMap(r=>r.unit.parts);
 if(!ps.length){frame();return}
 endInspection();if(walking)walkMode(false);
 if(plan)setView('plan');
 else{angle=.41;elevation=.57;projectionMode(false)}
 fitParts(ps)
}
function campusReport(){
 const {totals:t,rows,conflicts}=stationForecast();
 const cols=['Unit','Forecast','Gross MW','House MW','Net MW','Net η','Installed','Water m³/h','LCOE'];
 const records=rows.map(({id,unit,value:v,include})=>{
  const ready=v.ready&&include;
  const values=[btn('unitJump',unitTag(id,unit.name),id,'sxUnitName'),!include?'Excluded':!v.ready?'Blocked':'Included',
   ...[v.gross,v.aux,v.net].map(x=>ready?fmt(x,2):'—'),ready?fmt(v.eff,2)+'%':'—',dollars(v.installed*1e6),ready?fmt(v.makeup,1):'—',ready?'$'+fmt(v.lcoe):'—'];
  return '<tr>'+values.map(x=>'<td>'+x+'</td>').join('')+'</tr>'
 }).join('');
 const all=['Station',t.ready+' ready',fmt(t.gross),fmt(t.aux),fmt(t.net),fmt(t.eff)+'%',dollars(t.capital*1e6),fmt(t.water,1),Number.isFinite(t.lcoe)?'$'+fmt(t.lcoe):'—'];
 const clash=conflicts.items.map(([a,p,b,q])=>'<div class="sdRow">'+btn('unitConflict','Unit '+a+' · part '+p+' overlaps unit '+b+' · part '+q,a+'-'+p,'sdDanger')+'</div>');
 const body='<div class="sxReport"><div class="sxReportGrid"><table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+records+'</tbody><tfoot><tr>'+all.map(c=>'<td>'+c+'</td>').join('')+'</tr></tfoot></table></div>'+
  '<div class="sxStats">'+mk('Heat input',fmt(t.heat,1)+' MWt')+mk('Fan and CW load',fmt(t.cooling,2)+' MW')+mk('Annual energy',fmt(t.energy/1000,1)+' GWh')+mk('Annual cost',dollars(t.cost*1e6))+mk('Sales less cost',dollars((t.sales-t.cost)*1e6))+'</div>'+
  (t.unpriced?'<p class="sdWarn">'+t.unpriced+' incomplete units omitted from capital and fixed costs.</p>':'')+
  help('Forecast at each unit’s chosen weather and rated heat input. Net efficiency uses total heat input. Annual energy and sales use each unit’s own operating hours and tariff. Water is makeup. LCOE is in $/MWh.')+
  help('Installed cost uses full new-build estimates. Excluded and blocked units add no power, but priced assets still carry capital recovery and fixed service. No shared cooling, fuel discounts or grid constraints are assumed.')+
  (conflicts.pipes.length?btn('stationScan','Inspect '+conflicts.pipes.length+' contacts between units','','sdFull'):'')+
  (clash.length?label('Space conflicts',clash.length)+clash.slice(0,30).join(''):'')+'</div>';
 modal('Station comparison',body,'Unit engineering')
}


function reviseStation(action,id,value){
 const next=yardProgram(model,action,id,value);
 if(!next)return;
 if($('sdModal').open)$('sdModal').close();
 resetPick();S.ids=[];S.page='units';S.tool='select';
 if(walking)walkMode(false);if(cutShell)setCut(false);
 edit(()=>model=next,action==='focus'?'Editing unit '+id:'Unit list updated · Ctrl + Z to undo',true);
 if(action==='focus'||action==='drop')frame()
}
function unitDialog(id,remove=false){
 const item=unitEntries(model).find(x=>x.id===id);if(!item)return;
 const name=txt(item.unit.name);
 const body=remove?help('Remove '+name+' and its site works from the station? Ctrl + Z restores the unit.'):
  '<label class="sxName">Unit label<input required maxlength="48" id="sxLabel" value="'+name+'"></label>';
 modal('Unit '+id,'<div class="sxPlanDialog">'+body+row(
  remove?btn('unitDrop','Remove unit',id,'sdDanger'):btn('unitDropAsk','Remove…',id,'sdDanger','',!model.district?.others.length),
  remove?btn('closeDialog','Cancel'):btn('unitRename','Apply name',id,'sdAccent'))+'</div>','Station');
 if(!remove){
  const t=$('sxLabel');t.focus();t.select();
  t.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();command('unitRename',String(id))}}
 }
}
function mapTap(e){
 if(!inSandbox()||S.page!=='units'||e.target.closest('[data-sd]'))return;
 const m=e.target.closest('#sxMap');if(!m)return;
 const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.getScreenCTM().inverse());
 if(walking)walkMode(false);
 center.set(clamp(pos.x,estate.west,estate.east),8,clamp(pos.y,estate.north,estate.south));
 range=clamp(range,120,620);applyCamera();markLayer()
}
function campusCommand(k,v){
 const id=+v,rows=unitEntries(model);
 switch(k){
 case 'campusAdd':beginStamp(campusOptions()[+$('sxNewUnit').value],true);break;
 case 'campusClone':{
  const base=rows.find(r=>r.id===focusId()).unit;
  const plan={...base,name:(base.name.slice(0,36)+' · '+(model.district?.serial||2))};
  beginStamp(plan,true);break
 }
 case 'campusBlank':{
  const empty=blank();empty.name='Unit '+(model.district?.serial||2);
  const result=addStationUnit(model,empty);
  if(!result.b){inform(result.error,'warn');break}
  resetPick();setPage('parts',false);edit(()=>model=result.b,'New unit ready to build');
  break
 }
 case 'unitJump':{
  if($('sdModal').open)$('sdModal').close();
  const r=rows.find(u=>u.id===id);if(!r?.unit.parts.length)break;
  if(walking)walkMode(false);
  fitParts(r.unit.parts);markLayer();break
 }
 case 'unitDetails':unitDialog(id);break;
 case 'unitDropAsk':unitDialog(id,true);break;
 case 'unitDrop':reviseStation('drop',id);break;
 case 'unitRename':if($('sxLabel').value.trim())reviseStation('rename',id,$('sxLabel').value);else inform('Use a non-empty unit name.','warn');break;
 case 'unitInclude':reviseStation('include',id);break;
 case 'unitFocus':reviseStation('focus',id);break;
 case 'unitBuild':setPage('parts');frame();break;
 case 'unitConflict':{
  const [unit,part]=v.split('-').map(Number);
  if(unit!==focusId())reviseStation('focus',unit);
  $('sdModal').close();sdSelect([part]);setPage('layout');aim(find(part));break
 }
 case 'campusFit':campusFit();break;
 case 'stationScan':stationClearances();break;
 case 'stationInspect':inspectNeighbor(v);break;
 case 'campusReport':campusReport();break;
 case 'campusSurvey':campusFit(true);break;
 default:return false
 }
 return true
}
function campusOverlay(){
 if(S.page!=='units'||!inSandbox()||S.drag||carry||S.stamp)return '';
 const marks=[],used=[];
 for(const r of unitEntries(model)){
  if(!r.unit.parts.length)continue;
  const box=layoutBounds(r.unit.parts),c=box.getCenter(new V());c.y=box.max.y;
  const p=screen(c);if(!p.inside)continue;
  let y=clamp(p.y-22,80,lastHeight-120),x=clamp(p.x,76,lastWidth-93);
  for(let i=0;i<8&&used.some(a=>Math.abs(a.x-x)<150&&Math.abs(a.y-y)<31);i++)y+=32;
  used.push({x,y});
  const active=focusId()===r.id,ink=unitInk(r.id);
  const tag=r.unit.name.split(' · ')[0],name=tag.length>16?tag.slice(0,15)+'…':tag;
  marks.push('<path stroke="'+ink+'" d="M'+x+' '+y+'L'+p.x+' '+p.y+'"/><g transform="translate('+x+' '+y+')" class="sxUnitPin" data-sd="'+(active?'unitJump':'unitFocus')+'" data-val="'+r.id+'"><rect x="-76" y="-13" width="152" height="26" rx="5" fill="#10212cf5" stroke="'+ink+'" stroke-width="'+(active?2:1)+'"/><text x="0" text-anchor="middle" y="4" fill="'+ink+'">'+r.id+'  '+txt(name)+'</text><title>'+(active?'Center':'Edit')+' unit '+r.id+'</title></g>')
 }
 return marks.join('')
}