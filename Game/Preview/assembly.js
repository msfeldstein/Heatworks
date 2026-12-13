const hall9=(()=>{
 const root=$('bay9'),files=$('files9'),key9='heatworks.bay.1',presets9='heatworks.shelf.1';
 let model,entry,siteCopy,active=false,live=false,mode='move',panel='',sel=null,line=-1,pending=null,ghost=null,carry=null,grab=null,snap=true,old=[],future=[],solution,tip='',arms=[],objects=new Map(),glints=[],markers=[],hotSpot=null,validSpot=false,revision=0;
 const clone=o=>structuredClone(o),txt=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 function write(k,data){try{localStorage.setItem(k,JSON.stringify(data));return true}catch{return false}}
 /*PUMPS12*/
 /*MODEL9*/
 model=demo();
 /*WORLD9*/
 const center=new V(0,3,0);
 let angle=.42,elevation=.51,range=44,lastWidth=0,lastHeight=0,dirty=true;
 const cloneMat=(c,opacity)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false});
 const okMat=cloneMat(0x74f7c6,.43),badMat=cloneMat(0xff684a,.54);
 const pencil=mesh(cube,gold,0,0,0,1,1,1,bayScene);pencil.visible=false;pencil.castShadow=false;
 const cover=new T.Group();bayScene.add(cover);
 function applyCamera(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  if(w!==lastWidth||h!==lastHeight){gpu.setPixelRatio(Math.min(1.75,devicePixelRatio));gpu.setSize(w,h,false);lastWidth=w;lastHeight=h}
  cam.aspect=w/h;cam.position.set(Math.sin(angle)*Math.cos(elevation)*range,Math.sin(elevation)*range,Math.cos(angle)*Math.cos(elevation)*range).add(center);
  cam.lookAt(center);cam.updateProjectionMatrix();cam.updateMatrixWorld();visibility();dirty=true
 }
 function frame(full=true){
  if(full){angle=.36;elevation=.53}
  const ps=model.parts,xx=ps.map(p=>p.x),zz=ps.map(p=>p.z);
  const low=ps.length?Math.min(...xx):-17,high=ps.length?Math.max(...xx):17,near=ps.length?Math.min(...zz):-6,far=ps.length?Math.max(...zz):6;
  center.set((low+high)/2,ps.length?Math.max(...ps.map(p=>p.y+size(p)[2]))*.28:1,(near+far)/2+.8);
  range=clamp(Math.max(39,(high-low+14)*1.75*stage.clientHeight/stage.clientWidth,(far-near+9)*1.66),24,152);
  applyCamera()
 }
 function aim(p){if(p){center.set(p.x,p.y+size(p)[2]*.44,p.z);range=clamp(size(p)[2]*3.6,17,40);applyCamera()}}
 function zoomBy(factor){range=clamp(range*factor,7,160);applyCamera()}
 const thumbnails=new Map();
 function icons(){
  if(thumbnails.size)return;
  const temp=new T.Scene(),ic=new T.OrthographicCamera(-5,5,4,-4,.1,65);
  temp.add(new T.HemisphereLight(0xf2faff,0xc9d6d7,2.38));
  const key=new T.DirectionalLight(0xfff2d9,2.6);key.position.set(4,9,6);temp.add(key);
  gpu.setPixelRatio(1);gpu.setSize(168,124,false);gpu.setClearColor(0,0);
  for(const k of Object.keys(types)){
   const item=module9(make(k,0,0,1));temp.add(item);
   const [,w,d,h]=types[k],span=Math.max(h*.93+d*.45,(w+d*.5)*.85)*1.09;
   ic.left=-span*.68;ic.right=-ic.left;ic.top=span/2;ic.bottom=-ic.top;
   ic.position.set(8,6+h*.5,13);ic.lookAt(0,h*.47,0);ic.updateProjectionMatrix();
   gpu.render(temp,ic);thumbnails.set(k,surface.toDataURL());temp.remove(item)
  }
  lastWidth=0
 }
 function catalog(){
  const q=$('search9').value.toLowerCase().trim(),groups=[...new Set(Object.values(types).map(a=>a[4]))];
  $('catalog9').innerHTML=groups.map(title=>{
   const keys=Object.keys(types).filter(k=>types[k][4]===title&&(card(k)+' '+title+' '+k+' '+({atom:'nuclear pwr',fire:'coal',geo:'geothermal',gas:'natural gas combined cycle',cw:'circulating cooling water pump'}[k]||'')).toLowerCase().includes(q));
   return !keys.length?'':cap(title)+'<div class="cards9">'+keys.map(k=>'<button data-part="'+k+'" title="Place '+card(k)+'"><img draggable="false" alt="" src="'+thumbnails.get(k)+'">'+card(k)+'</button>').join('')+'</div>'
  }).join('')||'<p>No matching parts</p>';
 }
 function pose(item,p){item.position.set(p.x,p.y,p.z);item.rotation.y=-p.r*Math.PI/2}
 const arrow11=new T.ConeGeometry(.57,1,24);
 function drawPlant(){
  rig.clear();pipes.clear();objects.clear();glints=[];
  for(const p of model.parts){
   const item=module9(p);pose(item,p);rig.add(item);objects.set(p.id,item);
   if(p.y){
    const [w,d]=size(p);
    if(p.k==='lp'&&p.y>=5){
     for(const z of [-1,1]){
      box(iron,p.x,p.y-.12,p.z+z*2.35,w+.25,.3,.4,rig);
      for(const x of [-1,1])box(iron,p.x+x*2.5,p.y/2,p.z+z*2.35,.26,p.y,.26,rig)
     }
     continue
    }
    for(const x of [-1,1])for(const z of [-1,1]){
     box(iron,p.x+x*(w/2-.35),p.y/2,p.z+z*(d/2-.35),.24,p.y,.24,rig);
     box(gold,p.x+x*(w/2-.35),.4,p.z+z*(d/2-.35),.38,.82,.38,rig)
    }
   }
  }
  model.links.forEach((l,i)=>{
   const {pts,len,service,straight,diameter}=route(l),c=line===i?0xffef95:services[service][2];
   const group=new T.Group();group.userData.index=i;pipes.add(group);
   if(service==='shaft'){
    const [p,q]=pts;
    if(len<.001)return;
    if(!straight){
     for(let j=0;j<9;j++)beam(group,0xff4238,p.clone().lerp(q,j/9).toArray(),p.clone().lerp(q,(j+.52)/9).toArray(),.17,true);
     return
    }
    const dir=q.clone().sub(p).normalize();
    beam(group,steel,p.toArray(),q.toArray(),.56,true);
    for(const [f,r,h,color] of [[.5,.91,.52,c],[.24,1.02,.09,iron],[.76,1.02,.09,iron],[.43,.95,.055,ink],[.57,.95,.055,ink]]){
     const mid=p.clone().lerp(q,f);cy(color,mid.x,mid.y,mid.z,r,len*h,group).quaternion.setFromUnitVectors(up,dir)
    }
    return
   }
   const rad=diameter;
   if(service==='warm'||service==='cool'){
    let j=1;
    for(let k=2;k<pts.length;k++)if(pts[k].distanceTo(pts[k-1])>pts[j].distanceTo(pts[j-1]))j=k;
    const center=pts[j].clone().lerp(pts[j-1],.5),dir=pts[j].clone().sub(pts[j-1]);
    if(dir.length()>1.4)mesh(arrow11,service==='cool'?0xc4ffef:0xffd6b6,center.x,center.y,center.z,1.08,1.07,1.08,group).quaternion.setFromUnitVectors(up,dir.normalize())
   }
   for(let j=1;j<pts.length;j++){
    const a=pts[j-1],b=pts[j],dir=b.clone().sub(a).normalize(),dist=a.distanceTo(b);
    beam(group,c,a.toArray(),b.toArray(),rad,true);
    if(j<pts.length-1)mesh(sphere,c,b.x,b.y,b.z,rad*1.01,rad*1.01,rad*1.01,group);
    for(let t=1.4;t<dist-.35;t+=3.8){
     const mid=a.clone().addScaledVector(dir,t);
     cy(iron,mid.x,mid.y,mid.z,rad*1.24,.13,group).quaternion.setFromUnitVectors(up,dir);
     if(Math.abs(dir.y)<.05&&mid.y>1&&!model.parts.some(p=>Math.abs(mid.x-p.x)<size(p)[0]/2+.35&&Math.abs(mid.z-p.z)<size(p)[1]/2+.35)){box(iron,mid.x,mid.y/2,mid.z,.1,mid.y,.1,group);box(steel,mid.x,.08,mid.z,.55,.15,.55,group)}
    }
   }
   const dot=mesh(sphere,0xffffef,0,0,0,rad*1.39,rad*1.39,rad*1.39,bayScene);
   dot.visible=false;dot.castShadow=false;group.add(dot);glints.push({pts,len,dot})
  });
  gpu.shadowMap.needsUpdate=true;dirty=true
 }
 const puffs=Array.from({length:15},()=>{const a=new T.Mesh(sphere,cloneMat(0xf6ffff,.2));a.visible=false;bayScene.add(a);return a});
 function render9(time){
  if(!active||$('diagrams').open)return;
  if(stage.clientWidth!==lastWidth||stage.clientHeight!==lastHeight)applyCamera();
  if(!dirty&&!live)return;
  // Ports above one another (especially the condenser neck and LP hood)
  // still need independent hit targets in plan view.
  const occupied=[];
  for(const {el,v,p,leader} of markers){
   const pt=(v?socketLoc(p,v):new V(p.x,p.y+size(p)[2]+.56,p.z)).project(cam);
   el.hidden=Math.abs(pt.x)>1||Math.abs(pt.y)>1||pt.z>1;
   const x=(pt.x+1)*lastWidth/2,y=(1-pt.y)*lastHeight/2;
   let dx=0,dy=0;
   if(leader){
    if(!el.hidden&&!el.classList.contains('muted9')){
     const free=()=>occupied.every(([u,w])=>(u-x-dx)**2+(w-y-dy)**2>=23**2);
     for(let j=0;j<48&&!free();j++){
      const r=24*(1+Math.floor(j/8)),angle=j*Math.PI/4;
      dx=r*Math.cos(angle);dy=r*Math.sin(angle)
     }
     occupied.push([x+dx,y+dy])
    }
    leader.hidden=!dx&&!dy;
    if(!leader.hidden)leader.style.cssText='position:absolute;height:2px;background:'+services[v.service][1]+';left:'+x+'px;top:'+y+'px;width:'+Math.hypot(dx,dy)+'px;transform-origin:left center;transform:rotate('+Math.atan2(dy,dx)+'rad)'
   }
   el.style.left=x+dx+'px';el.style.top=y+dy+'px'
  }
  for(const {dot,pts,len} of glints){
   dot.visible=live;if(!live)continue;
   let s=(time*.004)%len;
   for(let i=1;i<pts.length;i++){const d=pts[i-1].distanceTo(pts[i]);if(s<=d){dot.position.copy(pts[i-1]).lerp(pts[i],s/d);break}s-=d}
  }
  const cooling=model.parts.find(p=>['wet','hybrid'].includes(p.k));
  puffs.forEach((o,i)=>{
   o.visible=live&&!!cooling;if(!o.visible)return;
   const t=(time/4800+i/15)%1,h=1.65+4*t;
   o.position.set(cooling.x+t*t*5,cooling.y+size(cooling)[2]+t*7,cooling.z+.45*Math.sin(t*5+i));
   o.scale.set(h,h*.78,h);o.material.opacity=.29*(1-t)
  });
  gpu.render(bayScene,cam);dirty=false
 }
 function mark(){
  $('ports9').replaceChildren();markers=[];cover.clear();dirty=true;
  for(const p of model.parts){
   const selected=p.id===sel,conflict=solution.faults.some(a=>a.id===p.id);
   if(selected||conflict&&panel==='test'){
    const [w,d]=size(p),color=selected?gold:safety;
    for(const sign of [-1,1]){
     box(color,p.x+sign*w/2,p.y+.23,p.z,.135,.16,d+.17,cover);
     box(color,p.x,p.y+.23,p.z+sign*d/2,w+.15,.16,.135,cover)
    }
   }
   if(selected&&!ghost&&mode!=='pipe'){
    const el=document.createElement('div');el.className='pin9';el.textContent=title(p);$('ports9').append(el);markers.push({el,p});
   }
   if(mode!=='pipe'&&!ghost)continue;
   for(const v of sockets(p)){
    if(ghost&&p.id===carry.id)continue;
    const el=document.createElement('button'),chosen=pending?.key===v.key&&pending?.id===v.id;
    el.className='socket9'+(chosen?' active9':pending&&!join(v,pending)?' muted9':'');
    el.style.setProperty('--socket',services[v.service][1]);el.setAttribute('aria-label',title(p)+' · '+v.label);
    if(v.service==='shaft')el.classList.add('shaft10');
    el.textContent=v.service==='shaft'?'⚙':used(v.id,v.key).length?'•':v.out?'›':'+';
    el.onclick=()=>connect(v);el.dataset.socket=p.id+'-'+v.key;
    if(ghost){
     if(!snap||carry.insert>=0||!spare(v)||!sockets(carry).some(a=>join(a,v)&&spare(a)))el.classList.add('muted9');
     else {el.onclick=()=>attach9(p,v);el.classList.add('match9')}
    }else el.onpointerdown=e=>{if(e.button===0){e.preventDefault();grab={kind:'wire',v,pointer:e.pointerId,x:e.clientX,y:e.clientY};root.setPointerCapture(e.pointerId)}};
    const leader=document.createElement('i');$('ports9').prepend(leader);$('ports9').append(el);markers.push({el,p,v,leader})
   }
  }
 }
 const cap=name=>'<div class="category9">'+name+'</div>';
 const pair=(n,v)=>'<div class="pair9">'+n+'<b>'+v+'</b></div>';
 const button=(act,label,cls='')=>'<button data-do="'+act+'" class="'+cls+'">'+label+'</button>';
 const num=(label,k,value,min,max,step=1)=>'<label>'+label+'<input type="number" required data-num="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
 const choice=(label,k,values,value)=>'<label>'+label+'<select data-opt="'+k+'">'+values.map((t,j)=>'<option value="'+j+'" '+(j===value?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const opt=(k,j)=>choice(settings[j][0],k,settings[j].slice(1),model.cfg[k]);
 function waterPanel11(){
  if(!solution.solved)return '';
  const loop=circuit11(),pump=model.parts.find(p=>p.k==='cw'),bank=solution.banks?.get(pump?.id);
  if(loop&&bank&&bank.flow>0){loop.rise*=loop.flow/bank.flow;loop.flow=bank.flow}
  if(!loop)return cap('Direct air cooling')+pair('Fan load',mw(s(41)));
  return cap(loop.river?'Once-through cooling':'Circulating water')+
   (sel===pump.id?'':button('gen-'+pump.id,title(pump)+' · Inspect'))+
   pair(loop.river?'Intake flow':'Est. circulation',fixed(loop.flow,2)+' m³/s')+
   pair(loop.river?'Water rise':'Est. rise',fixed(loop.rise,1)+' °C')+
   (loop.river?pair('Intake / outfall',fixed(s(27),1)+' / '+fixed(s(28),1)+' °C'):pair('Makeup water',fixed(s(51),1)+' m³/h'))+
   pair('Pump input',mw(s(40)))+pair('Operating units',bank?ids12(bank):'—')+
   pair('Cooling fans',mw(s(41)))+pair('Pump energy / yr',fixed(s(40)*s(49)/1000,2)+' GWh')+
   (bank?.issues?.length?'<p class="no9">Pump bank fault · startup blocked</p>':'')
 }
 function coolingHelp11(){
  const site=model.parts.find(p=>coolers.includes(p.k)),cond=model.parts.find(p=>p.k==='cond');
  if(!site||!cond)return '<p>Place a condenser and a cooling system.</p>';
  const dry=site.k==='dry',river=site.k==='river';
  const ready=dry?used(cond.id,'air').length:used(cond.id,'c').length&&used(cond.id,'ret').length&&used(site.id,'k').length;
  return (dry?'<p>Direct air cooling uses a dry equipment link and fans. No water pump is needed.</p>':
   '<p style="color:#53f6d9">'+(river?'Intake':'Cold basin')+' → CW pump → condenser</p><p style="color:#ff9372">Condenser → '+(river?'river outfall':'warm distribution inlet')+'</p>')+
   (!ready?button('loop',dry?'Connect air cooler':'Connect cooling loop','mint9'):'')
 }
 function panelHTML(){
  const cfg=model.cfg,p=find(sel),good=solution.solved;
  let label='Plant settings',body='';
  if(panel==='test'){
   label=live?'Plant online':solution.faults.length?'Start blocked':'Preflight';
   body=solution.faults.map(a=>'<button class="fault9" '+(a.line!=null?'data-do="line-'+a.line+'"':'data-focus="'+(a.id||0)+'"')+'>'+txt(a.msg)+'</button>').join('')||'<p class="yes9">All circuits connected. Equipment and cooling checks passed.</p>';
   if(good)body+=cap('Plant performance')+pair('Grid output',mw(s(0)))+pair('Thermal efficiency',fixed(s(1))+'%')+pair('Cycle efficiency',fixed(s(2))+'%')+pair('Gross electrical',mw(s(3)))+pair('House load',mw(s(14)))+(model.parts.some(p=>p.k==='gas')?pair('Gas turbine',mw(s(3)-solution.electric)):'')+cap('Turbine generators')+solution.machines.map(m=>button('gen-'+m.generator.id,title(m.generator)+' · '+mw(m.mw)+' ('+fixed(m.mw/m.generator.rating*100,0)+'%)','gen10')).join('')+pair('Shaft input',mw(solution.electric+solution.loss))+pair('Conversion loss',mw(solution.loss))+cap('Steam circuit')+pair('Steam',fixed(s(4),1)+' kg/s')+pair('Process heat',fixed(s(78),1)+' MWth')+pair('Rejection',fixed(s(5),1)+' MWth')+pair('Feedwater bleed',fixed(s(7),1)+'%')+waterPanel11()+(s(89)?'<p class="no9">High moisture at a turbine exhaust.</p>':'')+cap('Annual finances')+pair('Installed',money(s(8)))+pair('Fuel',money(s(10)))+pair('O&M',money(s(11)))+pair('Annual result',money(s(9)))+pair('New build cost','$'+fixed(s(65))+'/MWh')+button('chart','Cycle charts ↗')+button('send','Copy design to site');
   else body+='<p>Choose a fault to locate its component. You can save an unfinished design.</p>';
  }else if(panel==='part'&&p){
   label=title(p);
   const a=solution.assign.get(p.id),[b,type,index]=a||[],unit=solution.units[b],f=col=>bm8(b,type,index,col),isLast=type===1&&index===unit?.t.length-1,flow=good&&a?s(4)*bm8(b,4,0,0):0;
   body='<div class="group">'+button('focus','Focus')+button('copy','Duplicate')+'</div>'+pair('Height',p.y*2+' m')+pair('Rotation',p.r*90+'°');
   if(sources.includes(p.k))body+=choice('Source','source',['Coal','Nuclear','Gas combined','Geothermal'],sources.indexOf(p.k))+(p.k==='fire'?opt('steam',22):'')+choice('Parallel trains','qty',['One','Two','Three'],cfg.qty-1)+(good?pair('Main steam',fixed(s(60),1)+' bar')+pair('Temperature',fixed(s(61),1)+' °C'):'');
   if(coolers.includes(p.k))body+=choice('Cooling','sink',['Wet tower','Hybrid','Air cooler','Direct river'],coolers.indexOf(p.k))+(p.k==='river'?choice('Intake','intake',['Design','75%','125%'],cfg.intake):'')+opt('capacity',28);
   if(p.k==='cw'||p.k==='pump')body+=bankPanel12(p);
   if(p.k==='cw'&&!p.bank)body+=num('Motor limit · MW','rating',p.rating,.1,200,.1)+num('Efficiency %','eta',p.eta,1,100,.1);
   if(p.k==='cw'||coolers.includes(p.k)||p.k==='cond'){
    body+=coolingHelp11()+waterPanel11();
    if(p.k==='cw')body+='<p>Each skid shares two headers. Edit curves and add parallel or standby pumps in the workshop.</p>';
    if(coolers.includes(p.k)&&p.k!=='dry')body+='<p>Switching to air cooling removes the water pump and piping. Undo restores them.</p>'
   }
   if(turbines.includes(p.k)){
    body+=choice('Casing','group',['HP','IP','LP'],turbines.indexOf(p.k))+(isLast?pair('Exhaust',good?s(15)+' kPa':'Automatic'):num('Exit · bar','p',p.p,.05,160,.001))+(p.rows.length?pair('Blade pairs',p.rows.length):num('Efficiency %','eta',p.eta,.1,100,.1))+button('blades','Edit blade rows');
    if(good&&a)body+=pair('Shaft power',mw(f(1)*flow/1000))+pair('Steam in',fixed(f(0)*flow,1)+' kg/s')+pair('Outlet',fixed(f(3),1)+' °C');
   }
   if(p.k==='gen'){
    const m=solution.machines.find(m=>m.generator===p);
    body+=num('Rating · MWe','rating',p.rating,1,5000)+num('Efficiency %','eta',p.eta,1,100,.1);
    if(m&&good)body+=pair('Shaft input',mw(m.shaft))+pair('Electrical output',mw(m.mw))+pair('Loss',mw(m.shaft-m.mw))+pair('Loading',fixed(100*m.mw/p.rating,1)+'%')+(m.mw>p.rating?'<p class="no9">Overloaded · startup blocked</p>':'');
    if(m)body+=cap('Coupled turbines')+m.drives.map(t=>button('gen-'+t.id,title(t))).join('');
    body+='<p>Rating limits terminal output. Generator cost is bundled with the turbine package.</p>'
   }
   if(turbines.includes(p.k)){
    const m=solution.machines.find(m=>m.drives.includes(p));
    if(m)body+=button('gen-'+m.generator.id,'Shaft → '+title(m.generator));
    else if(['R','L'].some(key=>spare(portAt(p,key))))body+=button('attach','＋ Attach generator','mint9')
   }
   if(p.k==='rh')body+=num('Target °C','hot',p.hot,1,750);
   if(p.k==='closed')body+=num('Approach K','ttd',p.ttd,0,80,.1)+'<p>Unconnected drains return to the hotwell.</p>';
   if(heaters.includes(p.k)&&good&&a)body+=pair('Bleed steam',fixed(f(0)*flow,1)+' kg/s')+pair('Heater duty',fixed(f(3)*flow/1000,1)+' MWth');
   if(p.k==='cond')body+=opt('pressure',26);
   if(p.k==='pump')body+=opt('head',25);
   body+=cap('Connections')+sockets(p).map(v=>{
    const links=used(p.id,v.key),peer=links.length?find(links[0][links[0][0]===p.id?2:0]):null;
    return '<button class="port9" data-port9="'+v.key+'"><b style="color:'+services[v.service][1]+'">'+(v.service==='shaft'?'⚙ ':v.out?'↑ ':'↓ ')+v.label+'</b><span>'+(peer?title(peer)+(links.length>1?' +'+(links.length-1):''):'Connect')+'</span></button>'
   }).join('')+'<p>Choose a port to connect it. Gold shaft ends must face each other.</p>'+button('remove','Remove part')
  }else if(panel==='pipe'&&line>=0){
   const link=model.links[line],info=route(link);label=services[info.service][0]+' line';
   body+=pair('From',title(find(link[0])))+pair('To',title(find(link[2])))+pair('Length',fixed(info.len*2,1)+' m')+button('remove','Disconnect pipe');
   if(info.service==='shaft'){
    label='Shaft coupling';
    body=pair('Driver',title(find(link[0])))+pair('Coupled to',title(find(link[2])))+pair('Gap',fixed(info.len*2,2)+' m')+(info.straight?'<p class="yes9">Aligned</p>':'<p class="no9">Shaft ends must face each other on a common centerline.</p>'+button('align','Align '+title(find(link[2])),'mint9'))+button('remove','Disconnect shaft')
   }
   if(['cool','warm'].includes(info.service))body+=coolingHelp11()+waterPanel11();
   const list=info.service==='steam'?['hp','ip','lp','rh']:info.service==='water'?['open','closed','pump']:[];
   if(list.length)body+=cap('Insert into this line')+list.map(k=>button('insert-'+k,'＋ '+card(k))).join('')+'<p>Place the new part. Both ends of this line will reconnect automatically.</p>'
  }else if(mode==='pipe'&&panel==='connect'){
   label='Connections';body+='<p>Join gold shaft ends in a straight line with one generator per shaft. Or select a turbine and use Attach generator.</p><p>Pick two matching sockets. Filled sockets are connected. Repeat a pair to disconnect. A new connection replaces the old one on a single-use port.</p>'+Object.values(services).map(([name,c])=>'<b style="color:'+c+'">● &nbsp; '+name+'</b>').join('')+cap('Circuits')+'<p>Source → turbines and reheaters → condenser → heaters → pump → source. Connect each heater to a turbine bleed. The last turbine exhaust cannot feed a heater.</p><p>Cooling water stays separate from the steam circuit.</p>'+coolingHelp11()+button('move','Done connecting')
  }else{
   body+=choice('Parallel trains','qty',['One','Two','Three'],cfg.qty-1)+(cfg.qty>1?num('Train B %','share1',cfg.shares[0],1,99):'')+(cfg.qty>2?num('Train C %','share2',cfg.shares[1],1,99):'')+
    choice('Heat delivery','process',settings[24].slice(1,6),cfg.process)+opt('weather',4)+opt('pressure',26)+opt('head',25)+opt('capacity',28)+cap('Economics')+opt('capital',21)+(cfg.capital?'':choice('Existing','allowance',['Turbine + RH','Turbine only','Neither'],cfg.allowance))+opt('duty',9)+opt('tariff',10)+choice('Fuel price','fuel',['Low','Reference','High'],cfg.fuel)+cap('Assembly')+pair('Pipe length',solution.length+' m')+
    '<p>Sandbox waives contract targets. Equipment and water limits still apply. Long pipes add cost and house load.</p>'+button('test','Inspect results')+(good?button('chart','Cycle charts ↗')+button('send','Copy design to site'):'')
  }
  return '<div class="row"><h2>'+label+'</h2>'+button('close','×')+'</div>'+body
 } function notice(msg=''){
  $('tip9').textContent=msg||(ghost?'Place on the floor or click a lit socket · R rotate · Q / E height · Esc cancel':mode==='pipe'?pending?'Choose the matching '+services[pending.service][0].toLowerCase()+' socket.':'Pick two sockets of the same color to connect.':live?'Plant online · select equipment to inspect performance':!model.parts.length?'Choose a part, then click the floor to place it.':model.parts.some(p=>turbines.includes(p.k))&&!model.parts.some(p=>p.k==='gen')?'Select a turbine → Attach generator, or open the project menu for working examples.':'Drag equipment to move it · Select a pipe to insert a part')
 }
 function toolbar(){
  $('move9').classList.toggle('on9',mode==='move'&&!ghost);$('pipe9').classList.toggle('on9',mode==='pipe');$('snap9').classList.toggle('on9',snap);
  const p=carry||find(sel);
  for(const id of ['rotate','down','up','copy'])$(id+'9').disabled=!p||id==='copy'&&!!carry;
  $('delete9').disabled=(!sel&&line<0)||!!ghost;
  $('level9').textContent=(p?.y||0)*2+' m';
  $('back9').disabled=!old.length;$('forward9').disabled=!future.length;
  for(const el of $('catalog9').querySelectorAll('button'))el.classList.toggle('on9',el.dataset.part===carry?.k)
 }
 function display(msg='',keep=false){
  const prior=stage.clientWidth;
  const side=$('panel9'),scroll=side.scrollTop;side.hidden=!panel;
  side.innerHTML=panel?panelHTML():'';side.scrollTop=keep?scroll:0;
  if(prior&&stage.clientWidth!==prior)range=clamp(range*Math.pow(prior/stage.clientWidth,.82),7,160);
  const ready=solution.solved,h=(k,v)=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>';
  $('stats9').innerHTML=h(live?'Grid export':'Net forecast',ready?mw(s(0)):'— MW')+h('Efficiency',ready?fixed(s(1))+'%':'—')+h(model.cfg.capital?'New build':'Retrofit',ready?displayCap(s(8)):'—')+h('Annual result',ready?money(s(9)):'—')+h('Piping',solution.length+' m');
  $('pieces9').textContent=model.parts.length+' placed';$('title9').textContent=model.name;
  const n=solution.faults.length;
  $('status9').textContent=(n?'●  '+n+' start issue'+(n===1?'':'s'):live?'●  Online':'●  Ready to test')+'   ↗';$('status9').className=n?'no9':'yes9';
  $('test9').textContent=live?'■   Stop plant':'▶   Test plant';$('test9').classList.toggle('running9',live);
  notice(msg);toolbar();applyCamera();mark()
 }
 function resetPick(){sel=null;line=-1;mode='move';pending=null;panel='';grab=null;clearCarry()}
 function sync(msg='',keep=false){
  live=false;solution=calculate();drawPlant();display(msg,keep);revision++;
  $('autosave9').textContent=write(key9,model)?'Draft saved locally':'Browser storage unavailable'
 }
 function edit(fn,msg='',keep=false){
  const prev=clone(model);
  fn();if(!validBay(model)){model=prev;display('Invalid part values. Check the controls.',true);return}
  old.push(prev);if(old.length>60)old.shift();future=[];sync(msg,keep)
 }
 function history9(from,to){
  if(!from.length)return;
  resetPick();to.push(clone(model));model=from.pop();sync('Restored assembly.')
 }
 function clearCarry(){
  if(ghost)bayScene.remove(ghost);
  if(carry&&objects.has(carry.id))objects.get(carry.id).visible=true;
  ghost=null;carry=null;hotSpot=null;pencil.visible=false;dirty=true
 }
 function startCarry(p,insertion=-1){
  if(!find(p.id)&&model.parts.length>=160){notice('Assembly limit reached · 160 parts');return}
  clearCarry();mode='move';pending=null;carry=clone(p);carry.insert=insertion;
  ghost=module9(p);ghost.visible=false;bayScene.add(ghost);
  ghost.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=false;o.material=okMat}});
  if(objects.has(p.id))objects.get(p.id).visible=false;
  validSpot=false;toolbar();mark();notice()
 }
 function arm(k){
  resetPick();display();const p=make(k,0,0,model.next);
  const source=model.parts.find(a=>sources.includes(a.k));
  if(k==='cw'){p.eta=nominal11(liquid11(model)?.k);p.rating=source?.k==='atom'?25:5}
  if(k==='gen')p.rating=defaultMW(source?.k);
  if(source){
   const j=sources.indexOf(source.k),i=turbines.indexOf(k);
   if(i>=0)p.p=[[30,7,.8],[11,3,.65],[30,7,.8],[2.5,.9,.3]][j][i];
   p.hot=[540,258,585,540][j]
  }
  startCarry(p)
 }
 function rayAt(e){
  const b=surface.getBoundingClientRect();
  caster.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),cam);
  return e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom
 }
 function onPlane(e,y){
  if(!rayAt(e))return null;
  return caster.ray.intersectPlane(new T.Plane(up,-y),new V())
 }
 function pick9(e){
  rayAt(e);bayScene.updateMatrixWorld();
  for(const hit of caster.intersectObjects([rig,pipes],true)){
   let item=hit.object;
   while(item&&item.parent!==pipes&&item.parent!==rig)item=item.parent;
   if(item?.userData.id)return {id:item.userData.id};
   if(item?.userData.index!=null)return {index:item.userData.index}
  }
  return {}
 }
 let cursor=null;
 function preview9(e){
  if(!ghost)return;
  if(e)cursor={clientX:e.clientX,clientY:e.clientY};
  const v=cursor&&onPlane(cursor,carry.y);
  hotSpot=null;pencil.visible=false;
  if(!v){ghost.visible=false;validSpot=false;dirty=true;return}
  const step=snap?.5:.05,quant=x=>Math.round(x/step)*step;
  carry.x=quant(v.x+(grab?.dx||0));carry.z=quant(v.z+(grab?.dz||0));
  const [w,d]=size(carry);
  if(snap&&carry.insert<0){
   let best=1.82;
   for(const item of model.parts){
    if(item.id===carry.id)continue;
    const canLift=!find(carry.id)&&item.y!==carry.y&&(turbines.includes(carry.k)||carry.k==='gen');
    const projected=canLift?onPlane(cursor,item.y):null;
    if(Math.hypot(item.x-carry.x,item.z-carry.z)>11&&(!projected||Math.hypot(item.x-projected.x,item.z-projected.z)>11))continue;
    for(const a of sockets(carry))for(const b of sockets(item)){
     const next=join(a,b);if(!next||!spare(a)||!spare(b)||direction(carry,a).dot(direction(item,b))>-.95)continue;
     const u=socketLoc(carry,a),q=socketLoc(item,b),end=q.clone().addScaledVector(direction(item,b),1.5);
     if(direction(carry,a).y||direction(item,b).y)continue;
     const drive=a.service==='shaft'&&projected,dist=drive?Math.hypot(projected.x+u.x-carry.x-end.x,projected.z+u.z-carry.z-end.z):u.distanceTo(end);
     if(dist<best&&(drive||Math.abs(u.y-q.y)<1.6)){
      best=dist;hotSpot={x:end.x-u.x,z:end.z-u.z,a,b,next,item,q}
     }
    }
   }
   if(hotSpot){
    if(hotSpot.a.service==='shaft')hotSpot.height=hotSpot.item.y;
    carry.x+=hotSpot.x;carry.z+=hotSpot.z;
    const start=socketLoc({...carry,y:hotSpot.height??carry.y},hotSpot.a),dir=hotSpot.q.clone().sub(start);
    pencil.position.copy(start).lerp(hotSpot.q,.5);pencil.scale.set(.32,dir.length(),.32);
    pencil.quaternion.setFromUnitVectors(up,dir.normalize());pencil.visible=true
   }
  }
  const shown={...carry,y:hotSpot?.height??carry.y};ghost.visible=true;pose(ghost,shown);
  validSpot=Math.abs(carry.x)+w/2<=39&&Math.abs(carry.z)+d/2<=26;
  const overlap=model.parts.some(item=>item.id!==carry.id&&hit(shown,item));
  ghost.traverse(o=>{if(o.isMesh)o.material=validSpot&&!overlap?okMat:badMat});
  notice(!validSpot?'Outside build area':overlap?'Overlapping parts · place anyway or lift with E':hotSpot?'Snap to '+title(hotSpot.item)+' · '+hotSpot.b.label+'  —  G disables snapping':carry.insert>=0?'Click to insert into the selected line.':'');
  dirty=true
 }
 function align10([id,key,id2,key2]){
  const p=find(id),q=find(id2),a=portAt(p,key),b=portAt(q,key2),dir=direction(p,a);
  for(let r=0;r<4;r++){
   const candidate={...q,r,y:p.y};
   if(direction(candidate,b).dot(dir)>-.99)continue;
   const [dx,dz]=offset(candidate,b.x,b.z),[w,d]=size(candidate);
   for(const gap of [1.35,.8,.35,2,3]){
    const end=socketLoc(p,a).addScaledVector(dir,gap);
    candidate.x=end.x-dx;candidate.z=end.z-dz;
    if(Math.abs(candidate.x)+w/2>39||Math.abs(candidate.z)+d/2>26||model.parts.some(o=>o!==q&&(hit(candidate,o)||o!==p&&segmentHits(socketLoc(p,a),end,o,.34))))continue;
    edit(()=>Object.assign(q,candidate),'Moved '+title(q)+' into alignment.');return
   }
  }
  notice('Move obstructions away from the shaft end and try again.')
 }
 function attach9(other,port){
  if(!carry||carry.id===other.id)return false;
  const dir=direction(other,port),end=socketLoc(other,port).addScaledVector(dir,1.65);
  for(const a of sockets(carry)){
   const next=join(a,port);if(!next||!spare(a)||!spare(port))continue;
   for(let j=0;j<4;j++){
    const candidate={...carry,r:(carry.r+j)%4};
    if(port.service!=='shaft'&&(dir.y||direction(candidate,a).y||candidate.k==='lp'&&other.k==='cond')){
     const side=dir.y?new V(1,0,0).applyAxisAngle(up,j*Math.PI/2):dir;
     const [w,d]=size(candidate),[ow,od]=size(other);
     candidate.x=other.x+side.x*((w+ow)/2+1.5);candidate.z=other.z+side.z*((d+od)/2+1.5);
     if(candidate.k==='lp'&&other.k==='cond'&&other.y<=13){
      candidate.x=end.x;candidate.z=end.z;candidate.y=other.y+5
     }else if(candidate.k==='cond'&&other.k==='lp'&&other.y>=5){
      const [x,z]=offset(candidate,a.x,a.z);candidate.x=other.x-x;candidate.z=other.z-z;candidate.y=other.y-5
     }
    }else{
    if(direction(candidate,a).dot(dir)>-.95)continue;
    const [dx,dz]=offset(candidate,a.x,a.z);
    candidate.x=end.x-dx;candidate.z=end.z-dz;candidate.y=other.y;
    }
    const [w,d]=size(candidate);
    if(Math.abs(candidate.x)+w/2>39||Math.abs(candidate.z)+d/2>26||model.parts.some(b=>b.id!==candidate.id&&hit(candidate,b)))continue;
    carry=candidate;hotSpot={next};validSpot=true;drop9();return true
   }
  }
  notice('No free space at this port. Place the part elsewhere and use Connect.');return false
 }
 function drop9(){
  if(!validSpot||!carry)return;
  const p={...carry,y:hotSpot?.height??carry.y},index=p.insert,link=hotSpot?.next,existing=find(p.id);delete p.insert;
  clearCarry();sel=p.id;line=-1;panel='part';
  edit(()=>{
   if(existing)Object.assign(existing,p);
   else {model.parts.push(p);model.next++}
   if(index>=0){
    const [a,ak,b,bk]=model.links[index],steam=turbines.includes(p.k)||p.k==='rh';
    model.links.splice(index,1,[a,ak,p.id,steam?'i':'f'],[p.id,steam?'s':'w',b,bk])
   }else if(link)model.links.push(link)
  },link?'Snapped and connected.':index>=0?'Inserted into the circuit.':title(p)+' placed.')
 }
 function connect(v){
  if(ghost)clearCarry();
  mode='pipe';
  if(!pending){pending=v;panel='connect';sel=null;line=-1;display();return}
  if(v.id===pending.id&&v.key===pending.key){pending=null;display();return}
  const next=join(pending,v);
  if(!next&&pending.service==='cool'&&v.service==='cool'){notice('Connect the cold outlet to CW pump suction, then the discharge to the condenser.');return}
  if(!next){notice('Match pipe colors and directions, or join a turbine shaft to another gold end.');return}
  const repeat=model.links.some(l=>l.every((x,i)=>x===next[i]));
  pending=null;
  edit(()=>{
   model.links=model.links.filter(l=>!(repeat?l.every((x,i)=>x===next[i]):isShaft(next)?used(next[0],next[1]).includes(l)||used(next[2],next[3]).includes(l):(next[1]!=='b'&&l[0]===next[0]&&l[1]===next[1])||(next[3]!=='h'&&l[2]===next[2]&&l[3]===next[3])));
   if(!repeat)model.links.push(next)
  },repeat?'Disconnected.':'Connected · choose the next socket.')
 }
 function act(k){
  const p=carry||find(sel);
  if(k==='undo'||k==='redo'){history9(k==='undo'?old:future,k==='undo'?future:old);return}
  if(k.startsWith('gen-')){choosePart(+k.slice(4));return}
  if(k.startsWith('line-')){resetPick();line=+k.slice(5);panel='pipe';drawPlant();display();return}
  if(k==='loop'){
   pending=null;edit(()=>buildLoop11(model));
   if(liquid11(model)&&!model.parts.some(p=>p.k==='cw'))notice('Make room for a CW pump, then connect the loop.');
   return
  }
  if(k==='align'&&line>=0){align10(model.links[line]);return}
  if(k==='attach'&&p&&!ghost){
   const part=genPart(model.next,0,0,p.y,p.r,model.parts.find(o=>sources.includes(o.k))?.k);
   startCarry(part);
   if(!carry)return;
   for(const key of ['R','L'])if(attach9(p,portAt(p,key)))return;
   notice('No room at either end. Move the turbine or place the generator and connect it manually.');return
  }
  if(k==='focus'){aim(p);return}
  if(['rotate','up','down'].includes(k)&&p){
   const adjust=()=>{if(k==='rotate')p.r=(p.r+1)%4;else p.y=clamp(p.y+(k==='up'?1:-1),0,18)};
   if(carry){adjust();toolbar();preview9()}else edit(adjust,'',true);
   return
  }
  if(k==='snap'){snap=!snap;toolbar();preview9();if(!carry)notice(snap?'Grid and socket snapping on.':'Free placement · socket snapping off.');return}
  if(k==='remove'&&!ghost&&(p||line>=0)){
   const index=line;resetPick();edit(()=>{
    if(p){model.parts=model.parts.filter(y=>y!==p);model.links=model.links.filter(l=>l[0]!==p.id&&l[2]!==p.id)}
    else model.links.splice(index,1)
   },'Removed. Undo restores all connections.');return
  }
  if(k==='copy'&&p&&!ghost){
   const copy=clone(p);copy.id=model.next;resetPick();display();startCarry(copy);return
  }
  if(k.startsWith('insert-')&&line>=0){
   const index=line;resetPick();display();startCarry(make(k.slice(7),0,0,model.next),index);return
  }
  if(k==='curves'&&p){pumpWorkshop12(p);return}
  if(k==='auto12'&&p){edit(()=>delete p.bank,'Automatic pump sizing restored. Undo restores your bank.');return}
  if(k==='blades'&&p){bladeDialog(p);return}
  if(k==='chart'&&solution.solved){
   setupSource();$('charts').click();
   document.querySelectorAll('[data-cycle]').forEach(e=>{e.disabled=true;e.title='Change the equipment in the assembly hall.'});return
  }
  if(k==='send'&&solution.solved){
   dialog9('Copy to site','<p>The site receives the thermodynamic design, including all trains, heaters and blade pairs. It groups the equipment on the standard site tiles and recalculates pipe lengths. The site assumes integrated generators at 98.5% efficiency. The site uses a standard cooling pump and groups both cooling lines. Individual pumps, curves and generator settings stay in the saved assembly.</p><p>The current site edit can be restored with Undo.</p><button id="confirm9" class="mint9">Copy and open site</button>');
   $('confirm9').onclick=()=>{files.close();exit9(true)};return
  }
  resetPick();if(k==='pipe'){mode='pipe';panel='connect'}else if(['test','settings'].includes(k))panel=k;
  drawPlant();display()
 }
 function choosePart(id){
  resetPick();sel=id;panel='part';drawPlant();display()
 }
 function focusIssue(id){
  const p=find(id);if(p){choosePart(id);aim(p)}
  else act('settings')
 }
 const input9=e=>{
  const v=e.target,p=find(sel),c=model.cfg;
  if(v.dataset.num){
   if(!v.checkValidity()){v.reportValidity();return}
   const k=v.dataset.num;
   edit(()=>{if(k.startsWith('share'))c.shares[+k.at(-1)-1]=+v.value;else p[k]=+v.value},'',true)
  }else if(v.dataset.opt){
   const k=v.dataset.opt,n=+v.value;
   edit(()=>{
    if(k==='qty'){
     c.qty=n+1;
     model.links=model.links.filter(l=>portAt(find(l[0]),l[1])&&portAt(find(l[2]),l[3]))
    }else if(k==='sink')switch11(p,coolers[n]);
    else if(['source','group'].includes(k))p.k=(k==='source'?sources:turbines)[n];
    else c[k]=n
   },'',true)
  }
 };
 function dialog9(name,body){
  files.innerHTML='<div class="row"><h2>'+name+'</h2><button class="plain9" aria-label="Close">×</button></div>'+body;
  files.querySelector('.plain9').onclick=()=>files.close();if(!files.open)files.showModal()
 }
 function bladeDialog(p){
  const rows=clone(p.rows);
  function show(){
   dialog9('Blade rows · '+title(p),'<p>Pairs replace section efficiency. Pressure must fall toward the next rotor. The last rotor follows the section outlet.</p><div class="row9grid"><b>Exit bar</b><b>Stator %</b><b>Rotor %</b><b>Reaction %</b><b></b>'+
   rows.map((r,i)=>r.map((n,j)=>!j&&i===rows.length-1?'<span>Auto</span>':'<input required aria-label="Pair '+(i+1)+' field '+(j+1)+'" data-j="'+j+'" data-i="'+i+'" type="number" value="'+n/(j?10:1000)+'" min="'+(!j?.05:j===3?0:.1)+'" max="'+(j?100:160)+'" step="'+(j?.1:.001)+'">').join('')+'<button data-cut="'+i+'">×</button>').join('')+'</div><div class="row"><button id="addRow9" '+(rows.length>=8?'disabled':'')+'>+ Add pair</button><button id="confirm9" class="mint9">Apply rows</button></div>');
   const save=()=>{
    for(const e of files.querySelectorAll('input')){
     if(!e.reportValidity())return false;
     rows[+e.dataset.i][+e.dataset.j]=Math.round(+e.value*(+e.dataset.j?10:1000))
    }return true
   };
   files.querySelectorAll('[data-cut]').forEach(el=>el.onclick=()=>{if(save()){rows.splice(+el.dataset.cut,1);show()}});
   $('addRow9').onclick=()=>{if(save()){
    if(rows.length){
     const a=solution.assign.get(p.id),unit=a&&solution.units[a[0]],j=a?.[2],prev=rows.length>1?rows.at(-2)[0]:j?unit.t[j-1][0]:solution.solved?s(60)*1000:140000;
     rows.at(-1)[0]=Math.min(160000,Math.round(Math.sqrt(prev*(unit&&j===unit.t.length-1?(solution.solved?s(15)*10:80):p.p*1000))))
    }
    rows.push([0,960,Math.min(1000,Math.round(p.eta*10/.98)),500]);show()
   }};
   $('confirm9').onclick=()=>{if(save()){files.close();edit(()=>p.rows=rows)}}
  }show()
 }
 function projects(saveAs=false){
  const library=read(presets9,[]),list=Array.isArray(library)?library.map(upgrade11).filter(validBay):[];
  if(saveAs){
   dialog9('Save assembly','<p>Save an independent copy in this browser. Draft changes also save automatically.</p><input id="name9" maxlength="48" aria-label="Assembly name"><p id="error9"></p><button id="confirm9" class="mint9">Save copy</button>');
   $('name9').value=model.name;$('name9').select();
   $('confirm9').onclick=()=>{
    const name=$('name9').value.trim();
    if(!name||list.some(b=>b.name===name)){$('error9').textContent='Enter a new name for this assembly.';return}
    const copy=clone(model);copy.name=name;
    if(!write(presets9,[...list,copy])){$('error9').textContent='Local storage unavailable.';return}
    model.name=name;write(key9,model);files.close();display('Saved '+name+'.')
   };return
  }
  dialog9('Assembly library','<p>Choose a starting point or a saved copy. Undo restores the previous draft.</p><div class="row"><button id="blank9">Empty floor</button><button id="rebuild9" '+(siteCopy?'':'disabled')+'>Rebuild from site</button></div><p>Rebuild lays out the current site’s train settings with fresh connections. Backpressure headers and incomplete train data stay in Site view.</p>'+cap('Working examples')+'<div class="examples9"><button id="demo9">Coal steam</button><button data-profile="atom">Nuclear</button><button data-profile="gas">Combined cycle</button><button data-profile="geo">Geothermal</button><button id="twin9">Twin turbines</button><button id="reserve12">Pump redundancy</button></div>'+cap('Saved assemblies')+(list.length?list.map((b,i)=>'<button class="file9" data-file="'+i+'">'+txt(b.name)+' · '+b.parts.length+' parts</button>').join(''):'<p>Use Save as to keep multiple experiments.</p>'));
  $('reserve12').onclick=()=>{
   const b=demo(),cw=b.parts.find(p=>p.k==='cw');
   b.name='Redundant cooling';
   const preset=auto12({q:6.2,h:20,eta:80,limit:1.5});
   const unit=preset.units[0];
   for(const point of unit.points)point[0]*=.55;
   preset.units=[unit,clone(unit),{...clone(unit),mode:1}];
   cw.bank=preset;replace(b);choosePart(cw.id)
  };
  $('rebuild9').onclick=()=>{if(siteCopy)replace(clone(siteCopy))};
  files.querySelectorAll('[data-profile]').forEach(el=>el.onclick=()=>replace(profile9(el.dataset.profile)));
  $('blank9').onclick=()=>replace(blank());$('demo9').onclick=()=>replace(demo());$('twin9').onclick=()=>replace(twin9());
  files.querySelectorAll('[data-file]').forEach(el=>el.onclick=()=>replace(clone(list[+el.dataset.file])))
 }
 function replace(b){
  if(files.open)files.close();resetPick();edit(()=>model=b);frame()
 }
 function twin9(){
  const b=blank();b.name='Twin flow';b.cfg.qty=2;b.cfg.shares[0]=45;
  b.parts=[make('fire',-17,-3,1),make('cond',15,-3,2,0,3),make('wet',22,-12,3),make('hp',-8,-6,4),make('rh',-6,-13,5),make('lp',-1.5,-6,6),make('hp',-8,1,7),make('lp',-1.5,1,8),make('open',1,7,9),make('pump',-10,7,10),make('pump',-4,13,11),genPart(12,5.5,-6,0,0,'fire'),genPart(13,5.5,1,0,0,'fire')];
  b.parts[3].p=7;b.next=14;
  b.links=[[1,'s0',4,'i'],[4,'s',5,'i'],[5,'s',6,'i'],[6,'s',2,'i0'],[1,'s1',7,'i'],[7,'s',8,'i'],[8,'s',2,'i1'],[2,'w0',9,'f'],[4,'b',9,'t'],[9,'w',10,'f'],[10,'w',1,'f0'],[2,'w1',11,'f'],[11,'w',1,'f1']];
  loop11(b,b.parts[2],b.parts[1],pump11(b,22,-3,3));
  connectShaft(b,[b.parts[3],b.parts[5]],b.parts[11]);connectShaft(b,[b.parts[6],b.parts[7]],b.parts[12]);return b
 } function enter9(){
  if(active)return;
  entry=snapshot();siteCopy=fromSite9();active=true;root.hidden=false;live=false;old=[];future=[];
  model=upgrade11(read(key9,null));if(!validBay(model))model=demo();
  resetPick();icons();catalog();sync();frame();render9(0)
 }
 function exit9(send=false){
  if(!active)return;
  const draft=send?solution.draft:entry;active=false;root.hidden=true;resetPick();
  if(send){edits.push(entry);tab=0}
  restore(draft);frameCamera();refresh(send?'Assembly copied onto standard site tiles. Undo restores your previous site.':'Returned to site. Reopen Assembly to resume the 3D draft.')
 }
 function bind(){
  $('assemble9').onclick=enter9;$('exit9').onclick=()=>exit9(false);
  $('panel9').onchange=input9;
  $('panel9').onclick=e=>{
   const btn=e.target.closest('button');if(!btn)return;
   if(btn.dataset.do)act(btn.dataset.do);
   else if(btn.dataset.port9)connect(portAt(find(sel),btn.dataset.port9));
   else if(btn.dataset.focus)focusIssue(+btn.dataset.focus)
  };
  for(const [id,action] of Object.entries({move:'move',pipe:'pipe',rotate:'rotate',copy:'copy',down:'down',up:'up',snap:'snap',delete:'remove',back:'undo',forward:'redo',status:'test',detail:'settings'}))$(id+'9').onclick=()=>act(action);
  $('projects9').onclick=()=>projects();$('save9').onclick=()=>projects(true);$('empty9').onclick=()=>replace(blank());
  $('guide9').onclick=()=>dialog9('Inside the assembly hall','<p>Drag parts from the rack or select a part and click to place. Drag an installed machine to move it. Pipes follow the sockets. Press R to turn, Q / E to lower or raise, C to copy, Delete to remove and Esc to cancel. G toggles grid and port snapping.</p><p>When placing a part, click a highlighted socket to snap and connect. Use Connect to click or drag between matching colors. For a first build, connect boiler → turbine → condenser → pump → boiler. Select the tower and choose Connect cooling loop. Or place a CW pump and connect basin → suction, discharge → condenser and warm outlet → tower. Select the turbine and choose Attach generator. For a shared shaft, join the gold ends on adjacent turbines first. Mount an LP turbine at 10 m or higher to exhaust downward into a condenser. Select a pipe to insert equipment. Closed heater drains default to the hotwell.</p><p>For parallel paths, set the train count in Plant settings, then match A, B or C ports on the source and condenser. Select a turbine to edit blade rows. Select the CW or feed pump to open the Pump workshop. Add duty or standby units, trip a pump, and check the head, flow and NPSH margins. An outlet feeding the condenser follows the exhaust target.</p><p>Click Test plant for checks and live flow. Drag the floor to orbit, use right drag to pan and the wheel to zoom. Home frames your build. Ctrl Z and Ctrl Y undo and redo.</p><p>Your draft saves in this browser. The project name opens the assembly library. Site view returns to your previous plant. Copy design to site transfers the cycle to the standard layout.</p>');
  $('test9').onclick=()=>{
   if(live){live=false;act('move');notice('Plant stopped.');return}
   live=!solution.faults.length;act('test');if(!live)notice(solution.faults[0]?.msg||'Start blocked.')
  };
  $('search9').oninput=catalog;
  $('home9').onclick=()=>frame();$('top9').onclick=()=>{angle=0;elevation=1.563;applyCamera()};
  $('plus9').onclick=()=>zoomBy(.8);$('minus9').onclick=()=>zoomBy(1.25);
  $('catalog9').onpointerdown=e=>{
   const btn=e.target.closest('[data-part]');if(!btn||e.button!==0)return;
   e.preventDefault();arm(btn.dataset.part);grab={kind:'catalog',x:e.clientX,y:e.clientY,pointer:e.pointerId};root.setPointerCapture(e.pointerId)
  };
  $('catalog9').onclick=e=>{const b=e.target.closest('[data-part]');if(e.detail===0&&b)arm(b.dataset.part)};
  surface.oncontextmenu=e=>e.preventDefault();
  surface.onpointerdown=e=>{
   const pan=e.shiftKey||e.button!==0;
   const hit=pan||ghost||mode==='pipe'?{}:pick9(e);
   const p=find(hit.id),v=p?onPlane(e,p.y):null;
   grab={kind:pan?'pan':ghost?'place':p?'part':'orbit',pointer:e.pointerId,x:e.clientX,y:e.clientY,a:angle,tilt:elevation,center:center.clone(),hit,dx:v?p.x-v.x:0,dz:v?p.z-v.z:0};
   if(ghost&&!pan)preview9(e);root.setPointerCapture(e.pointerId)
  };
  root.onpointermove=e=>{
   if(!active||files.open)return;
   if(!grab){if(ghost)preview9(e);return}
   if(grab.pointer!==e.pointerId)return;
   const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
   if(Math.hypot(dx,dy)>4)grab.moved=true;
   if(grab.kind==='wire'){
    if(grab.moved){const {v}=grab,p=find(v.id),start=socketLoc(p,v),end=onPlane(e,start.y);
     if(end){pencil.visible=true;pencil.position.copy(start).lerp(end,.5);pencil.scale.set(.13,start.distanceTo(end),.13);pencil.quaternion.setFromUnitVectors(up,end.sub(start).normalize());dirty=true}
    }return
   }
   if(grab.kind==='catalog'||grab.kind==='place'){preview9(e);return}
   if(!grab.moved)return;
   if(grab.kind==='part'){
    if(!ghost)startCarry(find(grab.hit.id));preview9(e);return
   }
   if(grab.kind==='pan'){
    const scale=range*.65/lastHeight,y=dy/Math.max(.32,Math.sin(elevation));
    center.x=clamp(grab.center.x-scale*(dx*Math.cos(angle)+y*Math.sin(angle)),-39,39);
    center.z=clamp(grab.center.z-scale*(-dx*Math.sin(angle)+y*Math.cos(angle)),-26,26)
   }else{angle=grab.a-dx*.006;elevation=clamp(grab.tilt+dy*.005,.12,1.563)}
   applyCamera()
  };
  root.onpointerup=e=>{
   const g=grab;if(!g||g.pointer!==e.pointerId)return;
   if(g.kind==='wire'){
    pencil.visible=false;dirty=true;
    const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-socket]');
    if(g.moved&&el){
     const [id,key]=el.dataset.socket.split('-');pending=g.v;connect(portAt(find(id),key))
    }else connect(g.v)
   }else if(g.kind==='place'||g.kind==='catalog'||g.kind==='part'&&g.moved){
    preview9(e);if(validSpot)drop9();else if(g.kind==='part'){clearCarry();display('Move canceled.')}
   }else if(!g.moved&&g.kind!=='pan'){
    if(g.hit.id)choosePart(g.hit.id);
    else if(g.hit.index!=null){resetPick();panel='pipe';line=g.hit.index;drawPlant();display()}
    else if(mode==='pipe'){pending=null;mark();notice()}
    else act('close')
   }
   grab=null
  };
  root.onpointercancel=()=>{grab=null;clearCarry();display()};
  surface.onwheel=e=>{e.preventDefault();zoomBy(Math.exp(e.deltaY*.001));if(ghost)preview9(e)};
  window.addEventListener('keydown',e=>{
   if(!active||files.open||$('diagrams').open||e.target.closest('input,select,textarea'))return;
   const k=e.key.toLowerCase(),action=({r:'rotate',c:'copy',delete:'remove',backspace:'remove',q:'down',e:'up',escape:'move',g:'snap','1':'move','2':'pipe',z:e.shiftKey?'redo':'undo',y:'redo'})[k];
   if((e.ctrlKey||e.metaKey)&&!['z','y','s'].includes(k))return;
   if(k==='s'&&(e.ctrlKey||e.metaKey)){e.preventDefault();projects(true)}
   else if(k==='home'){e.preventDefault();frame()}
   else if(action){e.preventDefault();act(action)}
  });
 }
 bind();
 return {enter:enter9,render:render9,get active(){return active}};
})();

