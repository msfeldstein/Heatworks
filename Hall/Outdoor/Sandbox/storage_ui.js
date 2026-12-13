function storagePlot(r,hour){
 const x=t=>64+t*39,y0=155;
 const maxPower=Math.max(...r.hours.map(h=>Math.max(h.net,h.exported)),1)*1.09;
 const y=v=>y0-v/maxPower*126;
 const top=Math.max(1,...r.hours.map(h=>h.price)),bottom=Math.min(0,...r.hours.map(h=>h.price));
 const py=v=>260-67*(v-bottom)/(top-bottom),sy=v=>y0-123*v/r.capacity;
 const text=(x,y,name,c='#a5becd',t='middle',size=12)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+t+'" fill="'+c+'" font-size="'+size+'">'+name+'</text>';
 const stroke=(points,col,w,dash='')=>'<polyline points="'+points.join(' ')+'" stroke-width="'+w+'" stroke="'+col+'" fill="none" stroke-linejoin="round" stroke-dasharray="'+dash+'"/>';
 let svg='<svg id="sxStoragePlot" viewBox="0 0 1052 297" role="img" aria-label="Export, battery energy and price by hour"><rect width="1052" height="297" rx="8" fill="#10222f"/>';
 svg+='<rect id="sxHourBand" x="'+x(hour)+'" y="22" width="39" height="253" fill="#537382" opacity=".24"/>';
 for(let i=0;i<=4;i++){
  const v=maxPower*i/4;
  svg+=pixelLine([64,y(v)],[1000,y(v)],'#304a5a',1)+text(53,y(v)+4,fmt(v,0),'#adc4cf','end')+text(1008,y(v)+4,25*i+'%','#c9afff','start')
 }
 svg+=text(53,17,'MW','#aac7d4','end')+text(1008,17,'SOC','#d6bfff','start')+
  text(52,181,'$/MWh','#b6cedc','end')+text(53,py(top)+4,fmt(top,0),'#dfc891','end')+
  text(53,py(bottom)+4,fmt(bottom,0),'#dfc891','end')+pixelLine([64,py(0)],[1000,py(0)],'#527184',1.2);
 for(const h of r.hours){
  const a=x(h.t);
  svg+=pixelLine([a,25],[a,266],'#35516466',.82);
  svg+=text(a+19.5,284,String(h.t).padStart(2,'0'));
  svg+='<rect x="'+(a+4)+'" width="31" y="'+Math.min(py(0),py(h.price))+'" height="'+Math.max(.2,Math.abs(py(h.price)-py(0)))+'" rx="1" fill="'+(h.price<0?'#e98774':'#b69968')+'" opacity=".83"/>';
  svg+='<rect x="'+(a+2)+'" width="35" y="'+Math.min(y(h.net),y(h.exported))+'" height="'+Math.abs(y(h.net)-y(h.exported))+'" fill="'+(h.charge?'#62adff':'#62e7b4')+'" opacity=".8"/>'
 }
 for(const [key,ink] of [['net','#acc6d6'],['exported','#89fbd6']])svg+=stroke(r.hours.flatMap(h=>[x(h.t)+','+y(h[key]),x(h.t+1)+','+y(h[key])]),ink,key==='net'?1.55:2.6,key==='net'?'4 3':'');
 svg+=stroke([x(0)+','+sy(r.initial),...r.hours.map(h=>x(h.t+1)+','+sy(h.stored))],'#d6b2ff',2);
 return svg+'</svg>'
}
function dayStatus(t){
 const a=S.market.result.hours[t],b=S.market;
 if(!a||!$('sxHourStats'))return;
 b.hover=t;
 $('sxHourBand').setAttribute('x',64+t*39);
 $('sxHourStats').innerHTML='<strong>'+String(t).padStart(2,'0')+':00</strong>'+
  '<span>$'+fmt(a.price)+'/MWh</span><span>'+fmt(a.net,1)+' MW plant</span><span>'+
  (a.charge?'Charge '+fmt(a.charge,1)+' MW':a.discharge?'Discharge '+fmt(a.discharge,1)+' MW':'Battery idle')+'</span>'+
  '<span>'+fmt(a.stored,1)+' MWh stored</span><b>'+fmt(a.exported,1)+' MW grid</b>'
}
function marketControls(o){
 const edit=(name,caption,choices,index)=>'<label>'+caption+list('market.'+name,index,choices.map((q,j)=>[j,q[0]]))+'</label>';
 return '<div class="sxMarketFields">'+
  edit('shape','Price scenario',dispatchShapes.concat([['Custom']]),o.shape)+edit('profile','Plant heat',dayProfiles.concat([['Custom']]),o.profile)+
  edit('weather','Weather',[['Mild'],['Cold'],['Hot']],o.weather)+field('market.start',o.start,'Start %',0,100,1)+
  field('market.reserve',o.reserve,'Reserve %',0,100,1)+field('market.wear',o.wear,'Wear $/MWh',0,500,1)+'</div>'
}
function hourControls(o){
 const i=o.focus;
 return '<div class="sxMarketFields sxMarketHour">'+list('market.focus',i,Array.from({length:24},(_,i)=>[i,String(i).padStart(2,'0')+':00']))+
  field('market.price',o.prices[i],'Price $/MWh',-500,2000,1)+field('market.heat',o.weights[i],'Heat %',55,100,1)+
  btn('marketReset','Reset day')+btn('oneLine','One-line')+'</div>'
}
function storageStudy(reset=true){
 if(reset)S.market={shape:0,profile:0,weather:model.cfg.weather,start:50,reserve:10,wear:0,prices:[...dispatchShapes[0][1]],weights:[...dayProfiles[0][1]],focus:18,hover:18};
 const o=S.market,key=JSON.stringify([model,o.weights,o.weather]);
 if(o.cacheKey!==key){o.boundary=storageBoundary(model,o.weights,o.weather);o.cacheKey=key}
 const r=o.result=storageDispatch(model,o.boundary,o);
 let content=marketControls(o);
 if(r.error)content+='<div class="sdWarn">'+txt(r.error)+'</div>'+hourControls(o);
 else{
  content+='<div class="sxLegend"><span>Plant</span><span style="color:#74f1c8">Grid export</span><span style="color:#75bcff">Charging</span><span style="color:#dbbaff">State of charge</span><span style="color:#e8c881">Price</span><small>Click a column to edit the hour</small></div>'+
   storagePlot(r,o.focus)+'<div class="sxLegend" id="sxHourStats"></div>'+hourControls(o)+
   '<div class="sxStats">'+mk('Energy in',fmt(r.charge,2)+' MWh')+mk('Energy out',fmt(r.discharge,2)+' MWh')+
   mk('Storage loss',fmt(r.loss,2)+' MWh')+mk('Equivalent cycles',fmt(r.cycles,2))+
   mk('Daily gain',dollars(r.margin),'sdPass')+mk('Annual change',dollars(r.annual),r.annual>=0?'sdPass':'sdWarn')+
   mk('Equipment + link',dollars(r.capital))+mk('Annual recovery',dollars(r.recovery))+mk('Fixed service',dollars(r.fixed))+'</div>'+
   (Math.abs(r.lineDelta)>.0001?help('The export line changes its daily losses by '+fmt(r.lineDelta*1000,1)+' kWh at the chosen dispatch. The calculation includes this in the gain.'):'' )+
   help('A daily schedule maximizes the change in sales less wear. No energy imports. Start and end charge must match. Market prices are examples. Thermal setpoints are independent steady hours without ramp limits.')+
   (fieldSource()?.furnace===6?help('Solar thermal export is limited by the selected salt profile. Partial generation hours use average AC power.'):'')+
   help('Annual change repeats this day for '+fmt(r.days,1)+' operating days and subtracts asset recovery and fixed service. The steady plant forecast keeps storage idle. Multiple banks are scheduled sequentially within local export limits.')
 }
 modal('Battery dispatch','<div class="sxReport sxDispatch">'+content+'</div>','Daily study   /   Hourly intervals');
 if(r.error)return;
 const plot=$('sxStoragePlot');
 const at=e=>{
  const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse());
  return clamp(Math.floor((pos.x-64)/39),0,23)
 };
 plot.onpointermove=e=>dayStatus(at(e));
 plot.onpointerleave=()=>dayStatus(o.focus);
 plot.onclick=e=>{o.focus=at(e);dayStatus(o.focus);const el=root.querySelector('.sxMarketHour');el.outerHTML=hourControls(o)};
 dayStatus(o.focus)
}
function marketChange(key,v){
 const o=S.market;
 if(!o)return;
 const n=Number(v);
 if(key==='price'){o.prices[o.focus]=n;o.shape=dispatchShapes.length}
 else if(key==='heat'){o.weights[o.focus]=n;o.profile=dayProfiles.length}
 else o[key]=n;
 if(key==='shape'&&dispatchShapes[n])o.prices=[...dispatchShapes[n][1]];
 if(key==='profile'&&dayProfiles[n])o.weights=[...dayProfiles[n][1]];
 if(key==='reserve'&&o.start<o.reserve)o.start=o.reserve;
 if(key==='start'&&o.start<o.reserve)o.reserve=o.start;
 storageStudy(false)
}
