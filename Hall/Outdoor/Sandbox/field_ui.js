function fieldInspector(p){
 if(!inSandbox()||p.k!=='fire'&&p.k!=='mirror')return '';
 const e=fieldOptions(p),opt=(k,name)=>field('heat.'+k,e[k],name,...fieldLimits[k]);
 const choice=(k,n,opts)=>'<label><span>'+n+'</span>'+list('heat.'+k,e[k],opts.map((name,j)=>[j,name]))+'</label>';
 const hdr=p.k==='mirror'?'':cap('Heat supply')+list('heat.unit',p.furnace||0,[[0,'Pulverized coal'],[5,'Bubbling bed · wood'],[6,'Molten salt · solar']]);
 if(!p.furnace&&p.k!=='mirror')return hdr;
 const source=fieldSource();
 if(p.k==='mirror'){
  const w=source?.furnace===6?towerBalance(model,source):null,f=w?.m.find(q=>q.id===p.id);
  return '<div class="sxPower">'+cap('Heliostat patch')+opt('rows','Rows')+opt('cols','Columns')+opt('pitch','Pitch · m')+
    opt('clean','Cleanliness · %')+choice('track','Tracking',['Stowed','Aim at receiver'])+
    mk('Reflectors',e.rows*e.cols)+mk('Aperture',fmt(120*e.rows*e.cols,0)+' m²')+
    mk('Equipment','$'+fmt(e.rows*e.cols*120*139/1e6,2)+'M')+
    (f?mk('Slant distance',fmt(f.distance,1)+' m')+mk('Noon collection',fmt(f.noon,2)+' MWt')+buttonGroupSolar(p):
    help('Add a solar salt tower to this unit. The patch will aim automatically.'))+'</div>'
 }
 if(p.furnace===5){
  const v=woodBalance(p);
  return '<div class="sxPower">'+hdr+cap('Wood chips')+opt('water','Moisture · wet %')+opt('tonne','Price · $/tonne')+
   opt('hhv','Dry HHV · MJ/kg')+mk('Energy delivered',fmt(v.energy,2)+' GJ/t')+
   mk('Chip demand',fmt(v.rate*dispatchHeat,2)+' t/h')+mk('Fuel rate','$'+fmt(v.fuel,2)+' / MMBtu')+
   mk('Boiler efficiency',fmt(v.efficiency*100,1)+'%')+mk('Steam heat',fmt(v.steam*dispatchHeat,2)+' MWt')+
   help('Fixed fuel heat input. Wet wood increases the mass delivered and the energy lost to evaporation. This boiler has no reheater.')+'</div>'
 }
 const v=towerBalance(model,p);
 return '<div class="sxPower">'+hdr+cap('Solar field')+buttonGroupSolar(p)+
   choice('sun','Solar arc',['High · 65°','Medium · 51°','Low · 32°'])+opt('flux','Noon DNI · W/m²')+opt('height','Receiver · m')+
   opt('store','Salt storage · h')+opt('start','Start hour · local')+
   mk('Heliostats',fmt(v.count,0))+mk('Aperture',fmt(v.area,0)+' m²')+
   mk('Noon receiver',fmt(v.noon.net,2)+' MWt')+mk('Power block',fmt(v.noon.net>=5?v.heat:0,2)+' MWt')+
   mk('Equivalent hours',fmt(v.r.hours,2)+' / day')+
   mk('Capital adjustment',dollars(v.cost))+
   help('A design-noon calculation. Efficiency uses heat drawn from salt. Storage and sunlight limit equivalent hours. Camera lighting does not change solar input.')+'</div>'
}
function buttonGroupSolar(p){
 return row(btn('saltDay','Heat chart'),btn('saltTrace',S.solarMarks?'Hide rays':'Aim lines','',S.solarMarks?'sdOn':''))+
   (p.k==='mirror'?row(btn('saltTower','Tower'),btn('saltPanel','Mirror close-up')):row(btn('saltFill','Lay out field'),btn('saltHead','Receiver')))
}
function thermalEdit(key,value){
 const p=main();if(!p||!inSandbox())return;
 const next=clone(p);
 if(key==='unit'){
  if(+value)next.furnace=+value;else delete next.furnace;
  delete next.field
 }else next.field={...p.field,[key]:+value};
 const resized=dims(next).join()!==dims(p).join();
 if(!validField(next)||!insideSite(next)||resized&&p.fixed){
  inform(p.fixed?'Unlock the part in Index before resizing.':'Outside the plot or beyond the field limits.','warn');display('',true);return
 }
 edit(()=>{
  if(next.field)p.field=next.field;else delete p.field;
  if(next.furnace)p.furnace=next.furnace;else delete p.furnace
 },'Thermal equipment revised',true);
 if(inspection&&resized)frameEquipment(p);
 if(solution.faults.length)inform(solution.faults[0].msg,'warn');else $('sdStatus').hidden=true
}
function fieldRays(){
 if(!S.solarMarks||!inSandbox()||mode!=='move'||carry||S.drag||S.page==='units')return '';
 const src=fieldSource();if(src?.furnace!==6)return '';
 const target=receiverCenter(src);
 let svg='';
 for(const p of model.parts){
  if(p.k!=='mirror'||masked(p))continue;
  const a=new V(p.x,p.y+7.7,p.z),r=mirrorMetrics(p,target);
  const mw=collectorAt(r,sunVector(12,fieldOptions(src).sun),fieldOptions(src).flux);
  if(mw)svg+=worldLine(a,target,p.id===sel?'#fffbc4':'#ffe29c86',p.id===sel?3:1.32,'7 5');
  const p0=screen(a);if(!p0.inside)continue;
  const ink=mw?'#ffd989':'#dda0a4';
  svg+='<g class="sxUnitPin" data-sd="saltPick" data-val="'+p.id+'">'+chip([p0.x,p0.y],fmt(mw,1)+' MWt',ink,-9)+'</g>'
 }
 return svg+chip(projected(target),'Receiver','#f5fbff',-11)
}


function solarDayDialog(refresh=true){
 const source=fieldSource();
 if(source?.furnace!==6)return;
 if(refresh)S.heatStudy={id:source.id,e:fieldOptions(source),base:JSON.stringify(model)};
 const study=S.heatStudy,e=study.e;
 const b=clone(model),p=fieldSource(b);p.field=clone(e);
 const v=towerBalance(b,p);
 study.proposed=b;study.solved=v;
 const r=v.r,text=(x,y,t,ink='#b8d1de',anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="'+ink+'" font-size="13">'+t+'</text>';
 const x=i=>58+39*i,y=mw=>290-1.92*mw;
 let plot='<svg viewBox="0 0 1057 336" class="sxSolarPlot" aria-label="Daily thermal storage forecast" font-family="Segoe UI"><rect width="1057" height="336" fill="#0b1c28" rx="7"/>';
 for(let i=0;i<=6;i++){
  plot+=text(42,y(i*20)+4,i*20,'#b0c8cc','end')+pixelLine([58,y(i*20)],[994,y(i*20)],'#385260',1);
  plot+=text(1007,y(i*20)+4,fmt(r.capacity*i/6,0),'#ddc2ff','start')
 }
 plot+=text(44,36,'MWt','#d9eaf9','end')+text(1008,36,'MWh','#d9eaf9','start');
 const point=a=>a.map(p=>p[0]+','+p[1]).join(' ');
 const line=(a,c,w)=>'<polyline points="'+point(a)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
 for(const t of r.day){
  const left=x(t.t);
  plot+=text(left+19,313,String(t.t).padStart(2,'0'))+
    '<g><title>'+t.t+' h · '+fmt(t.q,1)+' MWt sun · '+fmt(t.charge,1)+' MWt to tanks · '+fmt(t.use,1)+' MWt used</title>'+
    '<rect x="'+(left+3)+'" y="'+y(t.q)+'" width="33" height="'+(1.92*t.q)+'" fill="#d2a352" opacity=".72"/>'+
    '<rect x="'+(left+3)+'" y="'+y(t.q)+'" width="33" height="'+(1.92*t.waste)+'" fill="#cd785d" opacity=".87"/></g>';
  if(t.request)plot+=pixelLine([left,y(t.request)],[left+37,y(t.request)],'#fff9dd',1.5,'3 5')
 }
 plot+=line(r.day.flatMap(t=>[[x(t.t),y(t.use)],[x(t.t+1),y(t.use)]]),'#82f5cc',3);
 if(r.capacity)plot+=line([[x(0),y(120*r.initial/r.capacity)],...r.day.map(t=>[x(t.t+1),y(120*t.state/r.capacity)])],'#d3affb',3);
 plot+='</svg>';
 const input=(k,label)=>field('thermal.'+k,e[k],label,...fieldLimits[k]);
 const settings='<div class="sxMarketFields"><label>Sun path'+list('thermal.sun',e.sun,[[0,'High · 65°'],[1,'Medium · 51°'],[2,'Low · 32°']])+'</label>'+
  input('flux','Noon DNI · W/m²')+input('height','Receiver · m')+input('store','Storage hours')+input('start','Dispatch start')+'</div>';
 const units=n=>fmt(n,1)+' MWh';
 const info='<div class="sxStats">'+mk('Receiver harvest',units(r.heat))+mk('Heat used',units(r.use))+mk('Of that from storage',units(r.fromTank))+
   mk('Salt losses',units(r.leak))+mk('Spilled heat',units(r.waste))+mk('Tank capacity',units(r.capacity))+
   mk('Midnight storage',units(r.initial))+mk('Equivalent hours',fmt(r.hours,2)+' / day')+mk('Capital change',dollars(v.cost-towerBalance(model,source).cost))+'</div>';
 const body=settings+'<div class="sxLegend"><span style="color:#ffd590">Collected heat</span><span style="color:#e7876b">Spilled</span><span style="color:#82f5cc">Block input</span><span style="color:#ddc2ff">Salt inventory</span><small>Local solar time</small></div>'+plot+info+
   help('Repeating day with a 16-hour generation window. Defocusing avoids '+fmt(r.defocus,1)+' MWh of excess tower input. Block demand is '+fmt(v.heat,1)+' MWt. Partial hours count in full-load equivalents. Annual sales use the lesser of the selected duty and this solar budget.')+
   (v.noon.net<5?'<div class="sdWarn">Not enough sunlight at noon for a stable steam cycle.</div>':'')+
   row(btn('closeDialog','Cancel'),btn('saltRestore','Reset study'),btn('saltCommit','Use settings','','sdAccent'));
 modal('Solar heat balance','<div class="sxReport sxDispatch">'+body+'</div>','Thermal storage   /   '+fmt(v.area,0)+' m² aperture')
}
function fieldFillPreview(o={count:12,perSide:10,pitch:21}){
 const result=arraySolar(model,o.count,o.perSide,o.pitch);
 S.fillSolar={o,result,base:JSON.stringify(model)};
 const inputs='<div class="sxMarketFields">'+field('array.count',o.count,'Patches',1,48,1)+field('array.perSide',o.perSide,'Mirrors per side',2,14,1)+field('array.pitch',o.pitch,'Pitch · m',18,32,1)+'</div>';
 const title='Field layout';
 if(result.error){modal(title,inputs+help(result.error),'Heliostat field');return}
 const v=result.green;
 const body='<svg viewBox="-1520 -620 1840 1240" style="width:100%;height:43vh"><rect x="-1500" y="-600" width="1800" height="1200" fill="#122531" stroke="#829eab" stroke-width="5"/>'+
   unitEntries(result.b).flatMap(row=>row.unit.parts.map(p=>{
    const [w,d]=size(p),color=row.id!==focusId()?'#75828e':result.ids.includes(p.id)?'#78ecc8':p.furnace?'#fed478':'#84adc5';
    return '<rect x="'+(p.x-w/2)+'" y="'+(p.z-d/2)+'" width="'+w+'" height="'+d+'" fill="'+color+'" fill-opacity=".74" stroke="'+color+'" stroke-width="2"/>'
   })).join('')+'</svg>';
 const p=fieldSource();
 modal(title,'<div class="sxReport">'+inputs+body+
 '<div class="sxStats">'+mk('New patches',result.ids.length+' / '+o.count)+mk('New field cost',dollars(v.cost-towerBalance(model,p).cost))+
 mk('Noon heat',fmt(v.noon.net,2)+' MWt')+mk('Daily use',fmt(v.r.use,1)+' MWh')+'</div>'+
 help('Green marks the proposed additions. Auto placement ranks open grids by approximate midday heat collection. The receiver can collect up to 120 MWt.')+
 row(btn('closeDialog','Cancel'),btn('saltPlant','Add patches','','sdAccent'))+'</div>','Heliostat field   /   Site plan')
}

function sunAction(k,v){
 if(!inSandbox()||!k.startsWith('salt'))return false;
 const current=fieldSource();
 const jump=(a,rad,az,t)=>{
  projectionMode(false);center.copy(a);range=rad;angle=az;elevation=t;S.solarMarks=false;applyCamera();markLayer()
 };
 switch(k){
 case 'saltDay':case 'saltRestore':solarDayDialog();break;
 case 'saltFill':fieldFillPreview();break;
 case 'saltPlant':
 case 'saltCommit':{
  const add=k==='saltPlant',rec=add?S.fillSolar:S.heatStudy;
  const b=add?rec.result.b:rec.proposed;
  if(rec.base!==JSON.stringify(model)||!b)return true;
  if(!add&&current.fixed&&fieldOptions(current).height!==rec.e.height){$('sdModal').close();inform('Unlock the tower in Index before changing height.','warn');return true}
  $('sdModal').close();
  edit(()=>model=b,add?'Mirror fields placed':'Solar settings saved',true);
  if(add){S.solarMarks=true;frame();markLayer()}
  break
 }
 case 'saltTrace':if(inspection)endInspection();S.solarMarks=!S.solarMarks;display('',true);if(S.solarMarks)frame();markLayer();break;
 case 'saltTower':if(!current)return true;
  if(inspection)endInspection();choosePart(current.id);aim(current);break;
 case 'saltPick':if(find(v))choosePart(+v);break;
 case 'saltHead':if(current)jump(receiverCenter(current),85,.98,.11);break;
 case 'saltPanel':{
  const p=main(),e=fieldOptions(p),[dx,dz]=offset(p,(e.cols%2?0:.5)*e.pitch,(e.rows/2-.5)*e.pitch);
  const c=new V(p.x+dx,p.y+7.7,p.z+dz);
  const n=current?.furnace===6?receiverCenter(current).sub(c).normalize().add(sunVector(12,fieldOptions(current).sun)).normalize():new V(0,1,0);
  jump(c,32,Math.atan2(n.x,n.z)+.364,clamp(Math.asin(n.y)-.143,.43,1.186));break
 }
 case 'saltShow':case 'saltWood':
  if($('sdModal').open)$('sdModal').close();
  if(inspection)endInspection();
  setPage('parts',false);replace(k==='saltShow'?helios():sawmill());angle=.66;elevation=.44;frame();break;
 default:return false
 }
 return true
}