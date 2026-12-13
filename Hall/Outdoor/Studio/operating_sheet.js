function admissionInspector(p){
 const node=solution.assign?.get(p.id);
 if(!node||node[2]!==0)return '';
 const src=used(p.id,'i')[0];
 if(!src||!sources.includes(find(src[0])?.k))return '';
 const row=solution.runs?.get(model.links.indexOf(src)),governor=row?.governor;
 return cap('Steam admission')+
 num('Nozzle area %','nozzlePct',p.nozzlePct??100,65,145)+
 (governor?.limit?pair('Full-open capacity',fmt(governor.limit,1)+' kg/s')+pair('Valve pressure drop',fmt(governor.drop,2)+' bar'):'')+
 help('100% matches the design steam flow. A different area enables throttling at part load. A small throat can limit full output.')+
 btn('envelope','Test operating range','','sdFull')
}
function operatingSheet(refresh=true){
 const w=S.testWeather??model.cfg.weather,pct=S.testPct??100;
 const b=model;
 if(refresh)S.sweep=designEnvelope(b);
 const rows=S.sweep,findPoint=(n,p)=>rows.find(o=>o.w===n&&o.pct===p);
 const item=findPoint(w,pct);
 const act=governedModel();
 const prompts=rows.map(o=>o.net).filter(Number.isFinite),cap=Math.max(1,...prompts);
 const table='<div class="sdEnvelope"><strong>Heat input</strong>'+dutyLevels.map(p=>'<em>'+p+'%</em>').join('')+
  seasons.map((name,j)=>'<strong>'+name+'</strong>'+dutyLevels.map(l=>{
   const r=findPoint(j,l),chosen=r===item;
   return btn('dutyPoint','<b>'+(r.solved?fmt(r.net,1):'—')+'</b><span>'+(r.ready?fmt(r.eff,2)+'%':'Blocked')+'</span><i style="width:'+clamp((r.net||0)/cap*100,0,100)+'%"></i>',j*1000+l,
     'sdPoint '+(chosen?'sdChosen ':'')+(r.ready?'':'sdDenied'),r.issue||name+' · '+l+'% heat input')
  }).join('')).join('')+'</div>';
 const okay=rows.filter(q=>q.ready).length;
 const years=item.ready?'<div class="sdGradeValues">'+mk('Net output',fmt(item.net,1)+' MW')+mk('Thermal efficiency',fmt(item.eff,2)+'%')+
  mk('Backpressure',fmt(item.cond,2)+' kPa')+mk('House load',fmt(item.aux,2)+' MW')+'</div>':'<p class="sdWarn">'+txt(item.issue)+'</p>';
 const stat=val=>item.solved?val:'—';
 const detail='<div class="sdColumns"><div>'+mk('Main steam',stat(fmt(item.kg,2)+' kg/s'))+
  mk('First train inlet',stat(fmt(item.turbinePressure,2)+' bar(a)'))+mk('Throttle loss',stat(fmt(item.admissionLoss,2)+' bar'))+
  mk('Steam velocity',stat(fmt(item.velocity,1)+' m/s'))+'</div><div>'+
  mk('Evaporation / limit',stat(fmt(item.use,1)+' / '+fmt(item.waterLimit,1)+' m³/h'))+
  mk('Circulation power',stat(fmt(item.cwp,2)+' MW'))+mk('Tower makeup',stat(fmt(item.makeup,1)+' m³/h'))+
  mk('River intake',stat(fmt(item.limit,1)+' m³/s'))+'</div></div>';
 const title='Operating range · '+okay+' / '+rows.length+' feasible';
 const locked=model.parts.some(p=>(p.nozzlePct??100)!==100);
 const control=row('<span>Net MW and efficiency by heat input</span>',btn('govern',act?'Throttle governing ✓':'Fixed admission',act?0:1,act?'sdOn':'',locked?'Restore rated nozzle areas first':'Switch governor model',locked));
 const next=row('<strong>'+seasons[w]+' · '+pct+'% load</strong>',btn('tryDuty','Run in Control room','', 'sdAccent','Start a temporary shift at this load',!item.ready||!!avWork||!!S.job));
 modal(title,control+table+next+years+detail+help((act?
  'Throttling solves the first section of each train against its rated flow capacity. Later section pressures remain fixed.':
  'Fixed admission holds the design inlet pressure apart from actual line losses. Enable throttle governing to solve first-stage pressure at part load.')+
  ' These are steady points. Red cells show a physical or permit limit. Select one for the cause.'),txt(b.name)+' · '+(act?'Governing valve':'Pressure control'))
}
function dutyAction(k,v){
 switch(k){
 case 'envelope':S.testWeather=model.cfg.weather;S.testPct=100;operatingSheet();return true;
 case 'dutyPoint':S.testWeather=Math.floor(+v/1000);S.testPct=+v%1000;operatingSheet(false);return true;
 case 'govern':edit(()=>model.cfg.governor=+v,'Admission control changed',true);operatingSheet();return true;
 case 'tryDuty':{
  const pt=S.sweep.find(o=>o.w===S.testWeather&&o.pct===S.testPct);
  if(!pt?.ready||operator||avWork||S.job)return true;
  $('sdModal').close();opPrepare(false,false,null,pt);return true
 }
 default:return false
 }
}
