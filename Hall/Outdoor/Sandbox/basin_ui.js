function basinDialog(){
 if(!inSandbox()||S.stationLive)return;
 const settings=model.cfg.basin||{};
 const sink=model.parts.find(p=>coolers.includes(p.k));
 const river=sink?.k==='river',dry=sink?.k==='dry';
 const normal=basinDefaults(model.cfg.weather);
 const climate=['Mild','Cold','Hot'];
 const field=(key,caption,desc)=>{
  const has=Object.hasOwn(settings,key);
  const def=solution.solved?fmt(normal[key],key==='rate'?3:2):'Automatic';
  return '<label>'+caption+'<input type="number" min="0" max="'+waterBounds[key]+'" placeholder="'+def+'" value="'+(has?settings[key]:'')+'" step="any" data-basin="'+key+'"><small>'+desc+'</small></label>'
 };
 const fields=field('use','Evaporation · m³/h','Tower water loss')+
  field('rate','Makeup · $/m³','Water supply charge')+
  field('draw','Withdrawal · m³/s','River intake limit')+
  field('inlet','Intake · °C','River temperature')+
  field('rise','Rise · K','Allowed temperature rise')+
  field('out','Return · °C','Maximum outfall temperature');
 const buttons=row(btn('basinClear','Defaults'),model.district?btn('basinAll','Apply to each unit','','','Use the same per-unit limits and price for each unit in this station'):'',btn('basinApply','Apply to this unit','','sdAccent'));
 const intro=help('Leave fields empty for climate defaults. A number overrides all three climates. Zero is a hard limit. Water charges apply to makeup, including blowdown. The river returns the full intake flow.');
 modal('Water budget','<div class="sxWater">'+
  '<div>'+label('Unit '+focusId(),climate[model.cfg.weather])+'<div class="sxWaterForm">'+fields+'</div>'+intro+buttons+'</div>'+
  '<div id="sxBasinStats"></div></div>',txt(model.district?.label||model.name)+' &nbsp; / &nbsp; Sandbox assumptions');
 let trial=null;
 const shown=()=>[...root.querySelectorAll('[data-basin]')];
 const preview=()=>{
  const inputs=shown(),invalid=inputs.find(el=>!el.checkValidity());
  if(invalid){invalid.reportValidity();return null}
  return Object.fromEntries(inputs.filter(el=>el.value!=='').map(el=>[el.dataset.basin,+el.value]))
 };
 const refresh=()=>{
  const spec=preview();if(!spec)return;
  trial=basinCompare(model,spec);
  const bands=trial.map((rows,i)=>'<strong>'+climate[i]+'</strong>'+rows.map((m,j)=>{
   const v=river?m.water?.actual.out:m.water?.actual.use;
   return btn('basinPoint','<small>'+m.pct+'%</small>'+(m.solved?fmt(v,river?1:0):'—'),i+':'+j,m.ready?'sxWithin':m.water?.exceeded.length?'sxOver':'sxOther',m.ready?'Ready · '+fmt(m.net,1)+' MW':m.issue)
  }).join('')).join('');
  $('sxBasinStats').innerHTML=label('Operating points',river?'Outfall °C':'Evaporation m³/h')+
    '<div class="sxWaterTrial">'+bands+'</div>'+help('Choose a point for its heat balance. Amber exceeds a water limit. Gray indicates a different fault. Numbers are diagnostic when blocked.')+'<div id="sxBasinPoint"></div>';
  detail(model.cfg.weather,5)
 };
 const detail=(i,j)=>{
  const m=trial[i][j],w=m.water;
  for(const b of root.querySelectorAll('[data-sd="basinPoint"]'))b.classList.toggle('sdOn',b.dataset.val===i+':'+j);
  let v=label(climate[i]+' · '+m.pct+'% heat',m.ready?'Ready':'Blocked');
  if(w){
   const a=w.actual,c=w.limits;
   const check=(key,caption,u)=>mk(caption,fmt(a[key],2)+' / '+fmt(c[key],2)+' '+u,w.exceeded.includes(key)?'sdWarn':'sdPass');
   v+=mk('Net / rejected heat',fmt(a.net,2)+' MW / '+fmt(a.reject,2)+' MWt')+
      mk('CW pumps / fans',fmt(a.pump,2)+' MW / '+fmt(a.fan,2)+' MW');
   if(w.river)v+=check('draw','Withdrawal / limit','m³/s')+mk('Intake water',fmt(a.inlet,2)+' °C')+check('rise','Rise / limit','K')+check('out','Outfall / limit','°C');
   else if(dry)v+=help('Air cooling takes no river water or tower makeup in this model.');
   else v+=check('use','Evaporation / limit','m³/h')+
      mk('Makeup / blowdown',fmt(a.makeup,1)+' / '+fmt(a.makeup-a.use,1)+' m³/h')+
      mk('Annual water bill','$'+fmt(a.cost*1e6,0)+' · '+fmt(a.hours,0)+' h')+mk('Levelized cost','$'+fmt(m.lcoe,2)+'/MWh');
  }
  $('sxBasinPoint').innerHTML=v+(m.ready?'':'<p class="sdWarn">'+txt(m.issue)+'</p>')
 };
 for(const f of shown())f.onchange=refresh;
 S.basinAction=(k,v)=>{
  if(k==='basinPoint'){detail(...v.split(':').map(Number));return}
  if(k==='basinClear'){for(const f of shown())f.value='';refresh();return}
  const spec=preview();if(!spec)return;
  $('sdModal').close();edit(()=>basinChange(model,spec,k==='basinAll'),'Water assumptions applied',true)
 };
 refresh()
}
