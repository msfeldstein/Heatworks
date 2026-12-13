function hxEditor(p){
 if(!inSandbox())return '';
 const a=solution.shell,t=p.tubePack;
 if(!t)return airOnly11(model)?help('An air-cooled installation has no circulating water bundle.'):
  btn('hxBuild','Design tube bundle','','sdFull sdAccent','Size tube banks from the current surface area');
 const tab=S.tubeView||'tubes',m=a?.passing;
 const input=(key,title)=>field('hx.'+key,t[key],title,...hxLimits[key]);
 const pick=(key,title,opts)=>'<label>'+title+list('hx.'+key,t[key],opts)+'</label>';
 const tabs=row(...[['tubes','Tubes'],['shell','Shell'],['duty','Results']].map(([id,name])=>btn('hxTab',name,id,id===tab?'sdAccent':'')));
 const shape=hxShape(p);
 let body=pair('Footprint',fmt(shape.width,2)+' × '+fmt(shape.depth,2)+' m');
 if(tab==='tubes')body+=pick('mat','Material',hxAlloys.map(([n],i)=>[i,n]))+
  input('n','Total tubes')+input('length','Tube length mm')+input('od','OD mm')+input('wall','Wall mm')+input('pitch','Pitch / OD')+
  pick('passes','Water passes',[[1,'1 · straight'],[2,'2 · return'],[4,'4 · double return']])+
  input('plug','Plugged %')+input('fouling','Fouling · 10⁻⁶ m²K/W')+
  help('Count includes plugs. Each zone and pass uses the same number of active tubes. Leftovers are spare. A straight pass can move the return nozzle to the far end.');
 if(tab==='shell')body+=pick('zones','Pressure zones',[[1,'Single'],[2,'Two in series'],[3,'Three in series']])+
  pick('boxes','Waterboxes',[[1,'Undivided'],[2,'Split']])+
  (t.boxes===2?pick('out','Isolation',[[0,'All available'],[1,'Half isolated']]):'')+
  input('well','Hotwell m³')+pick('air','Air removal',[[0,'Out of service'],[1,'60 kg/h'],[2,'120 kg/h'],[3,'200 kg/h']])+
  input('leak','Air ingress kg/h')+
  help('Zones are separate condensing bays with sequential water flow and equal heat shares. Turbine performance uses their mean exhaust pressure.');
 if(tab==='duty'&&m)body+=pair('Tube metal',fmt(m.weight/1000,1)+' t')+
  pair('Reynolds number',fmt(m.re,0))+pair('Film coefficient',fmt(m.film,0)+' W/m²K')+
  pair('Overall U',fmt(m.U,0)+' W/m²K')+pair('Water head',fmt(m.head,2)+' m')+
  pair('Air extraction',fmt(1000*a.airMW,0)+' kW')+
  (a.fault?'':a.zones.map((z,i)=>pair('Bay '+(i+1)+' · kPa(a)',fmt(z.pressure,2))+
    pair('Water '+(i+1),fmt(z.inlet,1)+' → '+fmt(z.outlet,1)+' °C')).join(''))+
  pair('Retube allowance',dollars(a.retube*m.price))+
  help('Retubing uses an EPRI 500 MW cost range and a historical brass to titanium price ratio. Area scaling, other alloys, shell and vacuum equipment premiums are estimates. Retubing is a maintenance estimate, excluded from installed cost.');
 if(m)body+=pair('Active tubes',fmt(m.count,0))+
  pair('Active area',fmt(m.active,0)+' m²')+pair('Velocity',fmt(m.velocity,2)+' m/s')+
  pair('Tube loss',fmt(m.drop,1)+' kPa')+(a.fault?'<p class="warn12">'+txt(a.fault)+'</p>':'');
 if(airOnly11(model))body+=help('Water bundle bypassed while an air cooler is installed.');
 return '<div class="hxDetail">'+cap('Surface condenser')+tabs+body+
  row(btn('hxBuild','Resize'),btn('hxReset','Standard shell'))+help('Resize starts a new tube design from the current installed surface. Standard shell restores the area control.')+'</div>'
}
function hxEdit(key,value){
 const p=find(sel);if(!p?.tubePack||!Object.hasOwn(hxLimits,key)||!inSandbox())return;
 edit(()=>{
  p.tubePack[key]=+value;
  if(p.tubePack.boxes===1)p.tubePack.out=0
 },'Bundle updated · recheck piping and tube removal',true)
}
function hxCommand(k,v){
 if(!['hxTab','hxBuild','hxReset'].includes(k))return false;
 const p=find(sel);if(p?.k!=='cond')return true;
 const reveal=()=>{const side=$('panel9'),q=side.querySelector('.hxDetail');if(q)side.scrollTop+=q.getBoundingClientRect().top-side.getBoundingClientRect().top-58};
 if(k==='hxTab'){
  S.tubeView=v;display('',true);reveal();return true
 }
 S.tubeView='tubes';
 edit(()=>{if(k==='hxBuild')p.tubePack=hxInitial(p);else delete p.tubePack},'Condenser changed · Ctrl + Z to undo',true);
 reveal();return true
}
