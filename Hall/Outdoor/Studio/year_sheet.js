// In-memory snapshots stay separate from undo and design slots.
function yearSheet(refresh=false){
 const y=S.year;
 if(refresh)y.rows=yearStudy(model,S.pinned,y.plan);
 const rows=y.rows.map(q=>yearPrice(q,y.price,y.index)),a=rows[y.pick],base=rows[0];
 const money=n=>dollars(n*1e6);
 const controls='<div class="sdYearFields">'+list('year.plan',y.plan,yearPlans.map((v,i)=>[i,v.name]))+
  field('year.price',y.price,'Sale $/MWh',0,1000,.1)+field('year.index',y.index,'Fuel %',0,500,1)+
  btn('pinYear',S.pinned?'Update pin':'Pin current design','','','Remember this design until you leave the game',!!base.error)+
  (S.pinned?btn('unpinYear','Clear pin'):'')+'</div>';
 const headers=['Compare','Sink $M','Net GWh','Lost h','Makeup ML','Intake GL','$/MWh','Result $M'];
 const table='<div class="sdYearTable"><div>'+headers.map(t=>'<small>'+t+'</small>').join('')+'</div>'+
 rows.map((r,i)=>{
  const title=r.label+(r.key&&r.kind?' · '+yearSinks[r.kind]:'');
  const fields=r.error?'<span class="sdWarn" style="grid-column:2 / -1">'+txt(r.error)+'</span>':
   [fmt(r.cooler),fmt(r.net*.001,1),fmt(r.blocked,0),fmt(r.makeup*.001,0),fmt(r.intake/1e6,2),fmt(r.lcoe),fmt(r.margin)].map((v,j)=>'<span class="'+(j===2&&r.blocked>1?'sdWarn':'')+'">'+v+'</span>').join('');
  return btn('pickYear','<b>'+title+'</b>'+fields,i,i===y.pick?'sdOn':'',title)
 }).join('')+'</div>';
 const delta=a.margin-base.margin;
 const info=(!a.error&&y.pick&&!base.error)?'   ·   '+(delta>=0?'+':'')+money(delta)+' vs current':'';
 const title='<strong>'+txt(a.plant?.name||a.label)+(a.kind?'   /   '+yearSinks[a.kind]:'')+info+'</strong>';
 const action=a.key||a.error?'':btn('useYear','Apply '+a.label+' ↗',y.pick,'sdAccent');
 const binDetails=a.error?'':a.points.map(t=>'<div class="sdBin" title="'+txt(t.issue||'Feasible')+'"><span>'+seasons[t.w]+'  '+t.pct+'%</span><b>'+fmt(t.h,0)+' h</b><strong class="'+(t.ready?'sdPass':'sdWarn')+'">'+(t.ready?fmt(t.net,2)+' MW':'Blocked')+'</strong></div>').join('');
 const changes=[a.shift>0?'Sink moved '+units(a.shift,1)+' to fit the plot.':'',a.clashes>0?a.clashes+' clearance flags. Review before building.':'',...new Set((a.points||[]).map(t=>t.issue).filter(Boolean))].filter(Boolean);
 const detail=a.error?help(txt(a.error)):'<div class="sdColumns"><div>'+label('Annual cash flow','New build')+
  mk('Installed plant',money(a.capital))+mk('Annual capital recovery',money(a.recovery))+
  mk('Fuel',money(a.fuel))+mk('Fixed O&M',money(a.fixed))+mk('Variable O&M incl. makeup',money(a.variable))+
  mk('Electricity sales',money(a.revenue))+mk('Annual result',money(a.margin),a.margin>=0?'sdPass':'sdWarn')+'</div><div>'+
  label('Dispatch',fmt(a.run,0)+' / '+fmt(a.hours,0)+' h')+binDetails+mk('Net efficiency',a.run?fmt(a.eff)+'%':'—')+
  mk('Pumps + fans · cooling',fmt((a.fan+a.cw)*.001,2)+' GWh')+mk('All house loads',fmt(a.aux*.001,2)+' GWh')+
  (changes.length?'<p class="sdWarn">'+txt(changes.join(' '))+'</p>':'')+'</div></div>';
 modal('Annual design comparison',controls+table+row(title,action)+detail+
 help('Pin a design, edit the yard and return here to compare. Both use the current duty hours, weather, fuel tier and study prices. These are illustrative schedules. Blocked hours earn nothing and retain fixed costs. Capital recovery is 9.44% per year.')+
 help('Switching to air cooling removes the water loop. Switching back builds a new one. Applying a sink is one undoable edit. The pin lasts for this session. Prices here only affect this study.'),'Economics   /   '+yearPlans[y.plan].name)
}
function yearAction(k,v){
 switch(k){
 case 'annual':
  S.year={plan:S.year?.plan??1,price:S.year?.price??(solution.solved?s(50):65),index:S.year?.index??100,pick:0};
  yearSheet(true);break;
 case 'pinYear':S.pinned=clone(model);S.year.pick=1;yearSheet(true);break;
 case 'unpinYear':S.pinned=null;S.year.pick=0;yearSheet(true);break;
 case 'pickYear':S.year.pick=+v;yearSheet();break;
 case 'useYear':{
  const study=S.year.rows[+v];
  if(study?.key||!study?.plant||study.error)return true;
  $('sdModal').close();replace(clone(study.plant));setPage('inspect');
  inform(study.label+' applied · Undo restores the original layout');break
 }
 default:return false
 }
 return true
}
