function msInspector(p){
 if(!inSandbox())return '';
 const t=p.msr;
 if(!t)return btn('msDesign','Design separator / reheater','','sdFull sdAccent');
 const q=solution.vessels?.get(p.id),tab=S.msTab||'shell';
 const input=(key,title)=>field('ms.'+key,t[key],title,...msLimits[key],1);
 const tabs=row(...[['shell','Vessel'],['bundle','Bundle'],['duty','Duty']].map(([k,v])=>btn('msTab',v,k,k===tab?'sdAccent':'')));
 let v=pair('Bundle area',fmt(msArea(t),0)+' m²');
 if(tab==='shell')v+=row(input('shells','Shells'),input('length','Tube run · m'))+
  row(input('diam','Shell Ø · mm'),input('drain','Drain Ø · mm'))+input('capture','Moisture removed · %')+
  help('The cold line carries wet steam. Condensate returns to the condenser through the station drain.');
 else if(tab==='bundle')v+=row(input('tubes','Tubes / shell'),input('od','Tube Ø · mm'))+
  row(input('stages','Stages'),input('foul','Fouling · %'))+
  '<label>Heating service'+list('ms.steam',t.steam,[[1,'Steam · main temperature limit'],[0,'External hot gas']])+'</label>'+
  input('source','Hot side · °C')+help('Draws from the cycle heat budget. The steam option limits temperature without a separate extraction line.');
 else v+=q?.w?pair('Wet inlet',fmt(q.m,2)+' kg/s')+pair('Inlet quality',q.w.x<0?'Superheated':fmt(q.w.x*100,2)+' %')+
  pair('Drain / limit',fmt(q.drain,1)+' / '+fmt(q.capacity,1)+' kg/s')+
  pair('Hot outlet',fmt(q.forward,2)+' kg/s')+pair('Shell loss',fmt(q.dp*100,2)+' kPa')+pair('Steam speed',fmt(q.speed,1)+' m/s')+
  pair('Heat input',fmt(q.heat,2)+' MW')+pair('Approach',fmt(q.margin,2)+' °C')+
  pair('Required area',Number.isFinite(q.needed)?fmt(q.needed,0)+' m²':'Temperature cross')+
  q.zones.map((z,i)=>pair('Stage '+(i+1),fmt(z.t,1)+' °C · '+fmt(z.heat,1)+' MW')).join(''):help('Connect and solve the steam train for a rating.');
 return '<div class="msDetail">'+cap('Moisture separation & reheat')+tabs+v+
  (q?.fault?'<p class="warn12">'+txt(q.fault)+'</p>':'')+
  pair('Added equipment',dollars(msCost(p)))+pair('Added O&M / yr',dollars(.012*msCost(p)))+
  row(btn('msDesign','Reset vessel'),btn('msRemove','Standard'))+'</div>'
}
function msEdit(key,v){
 const p=find(sel);
 if(inSandbox()&&p?.msr&&Object.hasOwn(msLimits,key))edit(()=>p.msr[key]=+v,'Vessel rating updated',true)
}
function msCommand(k,v){
 if(!['msTab','msDesign','msRemove'].includes(k))return false;
 const p=find(sel);if(p?.k!=='rh')return true;
 if(k==='msTab'){S.msTab=v;display('',true)}
 else{
  S.msTab='shell';
  const t=k==='msDesign'?msInitial():null;
  edit(()=>msChange(model,p,t),t?'Separator installed · check routing':'Standard reheat restored',true)
 }
 const side=$('panel9'),q=side.querySelector('.msDetail');
 if(q)side.scrollTop+=q.getBoundingClientRect().top-side.getBoundingClientRect().top-58;
 return true
}
