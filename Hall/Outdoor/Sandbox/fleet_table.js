function stationTrace(sim){
 const data=sim.series,slots=Math.max(12,data.length);
 const w=722,h=116,tall=Math.max(1,...data.map(row=>Math.max(row.net,row.demand)));
 const x=i=>45+i*(w-52)/slots,y=m=>h-95*m/tall;
 let a='',d='';
 for(let i=0;i<data.length;i++){
  const q=data[i],u=x(i);let base=0;
  for(const [j,m] of q.byUnit.entries()){
   a+='<rect x="'+(u+2)+'" width="'+(x(i+1)-u-4)+'" y="'+y(base+m)+'" height="'+(y(0)-y(m))+'" fill="'+unitInk(sim.rows[j].id)+'"><title>Trial '+(i+1)+' · '+txt(sim.rows[j].unit.name)+' · '+fmt(m,2)+' MW</title></rect>';
   base+=m
  }
  d+=(i?'L':'M')+u+' '+y(q.demand)+' H'+x(i+1)
 }
 const grid=[0,.5,1].map(scale=>'<text x="38" y="'+(y(tall*scale)+3)+'">'+Math.round(scale*tall)+'</text><path d="M45 '+y(tall*scale)+' H719" stroke="#62868d77"/>').join('');
 return '<svg viewBox="0 0 722 128" class="sxTrace"><g fill="#adcad4" font-size="11" text-anchor="end">'+grid+'</g>'+a+
  '<path d="'+d+'" stroke="black" stroke-opacity=".55" stroke-width="3" fill="none"/><path d="'+d+'" stroke="white" stroke-width="1.6" stroke-dasharray="5,3" fill="none"/></svg>'
}
function dispatchDialog(){
 const sim=S.stationLive;if(!sim)return;
 const t=sim.total,p=sim.plan,busy=!!sim.busy;
 const select=(id,caption,v,options)=>'<label>'+caption+'<select id="'+id+'" '+(busy?'disabled':'')+'>'+options.map(([k,title])=>'<option value="'+k+'" '+(v===k?'selected':'')+'>'+title+'</option>').join('')+'</select></label>';
 const input=(id,label,value,max)=>'<label>'+label+'<input type="number" step="any" min="0" placeholder="No limit" max="'+max+'" value="'+value+'" id="'+id+'" '+(busy?'disabled':'')+'></label>';
 const controls='<div class="sxOrders">'+input('sxDemand','Target MW',sim.demand,100000)+
  input('sxRate','Price $/MWh',sim.price,10000)+input('sxWaterLimit','Makeup cap m³/h',sim.waterCap??'',500000)+
  select('sxConditions','Weather',sim.weather,[[-1,'As built'],[0,'Mild'],[1,'Cold'],[2,'Hot']])+
  select('sxObjective','Minimize',sim.measure,[['cost','Running cost'],['makeup','Makeup water'],['heat','Heat input']])+
  btn('stationMatch',busy?'Checking…':'Match target','','sdAccent','Find a feasible combination of unit loads',busy)+'</div>';
 const headers=['Unit','Heat','Net MW','Loads MW','Water m³/h','Fuel $/h','Variable $/h','Fixed $/h','Dispatch'];
 const rows=sim.rows.map(r=>{
  const m=r.point,q=(value,d=1)=>r.on?fmt(value,d):'—';
  return '<tr><td>'+btn('stationUnit',unitTag(r.id,r.unit.name),r.id,'sxPickPlant','Frame unit',busy)+'</td>'+
   '<td><select data-heat="'+r.id+'" aria-label="Unit '+r.id+' heat input" '+(busy||r.out?'disabled':'')+'>'+
    [0,...Array.from({length:46},(_,i)=>55+i)].map(v=>'<option value="'+v+'" '+(v===r.load?'selected':'')+'>'+(v?v+'%':'Off')+'</option>').join('')+'</select></td>'+
   '<td class="'+(r.on?'sdPass':'')+'">'+(r.on?q(m.net,2):r.out?'Out':r.load?'Blocked':'Off')+'</td>'+
   [q(m.aux,2),q(m.makeup,0),q(m.fuel,0),q(m.service,0),r.priced?fmt(r.fixed,0):'—'].map(v=>'<td>'+v+'</td>').join('')+
   '<td>'+row(btn('stationHold',r.held?'Held':'Auto',r.id,r.held?'sdOn':'','Keep this heat setting during a search',busy||r.out),btn('stationOut',r.out?'Restore':'Trip',r.id,r.out?'sdAccent':'','Simulate a unit outage',busy))+'</td></tr>'
 }).join('');
 const table='<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table>';
 const cost=t.unpriced?'Incomplete':'$'+fmt(t.fixed+t.cost,0)+'/h';
 const legend=p?'Trial '+fmt(p.net,2)+' MW · '+(p.feasible?p.net>p.bandEnd?'minimum load causes surplus':'within target band':'target missed under current limits')+
   ' · '+fmt(p.visited,0)+' candidates'+(p.reduced?' · grouped search':''):'Each bar shows one trial. The dashed line is the target.';
 const notes=sim.rows.filter(r=>r.load&&!r.out&&!r.on).map(r=>'<p class="sdWarn">'+txt(r.unit.name)+' · '+txt(r.point.issue)+'</p>').join('');
 const summary=()=>label('Station export',fmt(t.net,2)+' MW')+mk('Balance',t.delta<-.001?'Short by '+fmt(-t.delta,2)+' MW':fmt(t.delta,2)+' MW surplus',t.delta<-.001?'sdWarn':'sdPass')+
  mk('Running cost',cost)+mk('Operating margin',t.unpriced?'Incomplete':'$'+fmt(t.margin,0)+'/h')+
  mk(sim.waterCap===null?'Makeup water':t.makeup>sim.waterCap+1e-8?'Over cap':'Makeup / cap',fmt(t.makeup,1)+(sim.waterCap===null?'':' / '+fmt(sim.waterCap,0))+' m³/h',t.makeup>(sim.waterCap??Infinity)+1e-8?'sdWarn':'')+mk('Input',fmt(t.heat,1)+' MWt');
 const result='<div class="sxDispatchResult"><div>'+stationTrace(sim)+'<div id="sxSearchState">'+(sim.note||legend)+'</div></div><div id="sxSettlement">'+summary()+'</div></div>';
 const footer=help('Heat is a percentage of rated input. Off units retain fixed service. The search tries Off and 55–100% in 1% steps, holds your locked settings and skips blocked points. It favors reaching the target within 0.5% or 0.5 MW, whichever is larger. Large searches group similar outputs and may miss a cheaper solution.')+
  help('The optional cap constrains the search across all tower makeup. Manual trials can exceed it. No shared hydraulics, startup delay, ramp limits or storage dispatch. Price applies to all export. Running cost includes fuel, variable and fixed O&M. Margin excludes capital recovery.')+
  row(btn('stationReset','Reset trial','','','Restore design weather and initial loads',busy),btn('stationBigTrip','Trip largest','','','Remove the largest online generator group',!t.online||busy),btn('stationBack','Back to 3D','','sdAccent'));
 modal('Dispatch board','<div class="sxDispatchTable">'+controls+table+notes+result+footer+'</div>',txt(sim.design.name)+' &nbsp; / &nbsp; Sandbox trial');
 const change=()=>{
  if(sim.busy)return;
  const target=$('sxDemand'),price=$('sxRate');
  if(!target.value||!price.value||!target.reportValidity()||!price.reportValidity())return;
  const cap=$('sxWaterLimit');
  if(!cap.reportValidity())return;
  sim.waterCap=cap.value===''?null:+cap.value;
  const met=+$('sxConditions').value;
  sim.demand=+target.value;sim.price=+price.value;sim.weather=met;sim.measure=$('sxObjective').value;
  sim.plan=null;sim.note='';
  stationApply('',false);dispatchDialog()
 };
 for(const el of document.querySelectorAll('#sxConditions,#sxObjective'))el.onchange=change;
 for(const el of document.querySelectorAll('#sxDemand,#sxRate,#sxWaterLimit')){
  el.oninput=()=>{
   if(!el.checkValidity())return;
   if(el.id==='sxWaterLimit')sim.waterCap=el.value===''?null:+el.value;
   else{if(!el.value)return;sim[el.id==='sxDemand'?'demand':'price']=+el.value}
   sim.plan=null;sim.note='';
   $('sxSearchState').textContent='Press Enter to update the totals or choose Match target.'
  };
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();change()}}
 }
 for(const el of root.querySelectorAll('[data-heat]'))el.onchange=()=>{
  if(sim.busy)return;
  sim.rows.find(r=>r.id===+el.dataset.heat).load=+el.value;sim.plan=null;sim.note='';
  stationApply();dispatchDialog()
 }
}