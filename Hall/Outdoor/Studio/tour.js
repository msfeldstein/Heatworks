// A guided view uses a temporary assembly. Only "Build a copy" writes
// to the sandbox, through a single reversible editor operation.
function openGallery(){
 if(S.job||operator||avWork||S.drag||grab||carry||pending||S.tour)return;
 if(files.open)files.close();
 const cards=yardCollection.map((ref,i)=>btn('tourStart',plaque({code:'0'+(i+1),discipline:ref.tag,name:ref.name,photo:ref.photo},'Explore live   →')+
 '<div class="sdDescription">'+ref.text+'</div>',i,'sdProjectCard',ref.name));
 const custom='<div class="sdNotes"><small>CURRENT YARD</small><strong style="font-size:22px">'+txt(model.name)+'</strong>'+
  '<p>Inspect your own installation from new angles. The tour restores the current camera on exit.</p>'+
   btn('tourStart','Tour my plant',-1,'sdAccent','Tour this draft',!model.parts.length)+'</div>';
 modal('Plant tours','<div class="sdProjects">'+cards.join('')+custom+'</div>'+help('Each example runs in a temporary yard. Choose Build a copy to edit it in the sandbox. Undo brings back your previous design.'),'Outdoor Works   /   Design library')
}
function tourScenes(){
 const parts=model.parts,one=k=>parts.find(q=>q.k===k);
 const source=parts.find(q=>sources.includes(q.k)),cool=parts.find(q=>coolers.includes(q.k));
 const island=parts.filter(p=>turbines.includes(p.k)||['gen','cond'].includes(p.k));
 const lp=one('lp'),turb=lp||one('hp'),con=one('cond'),generator=one('gen');
 const all=[];
 function add(title,caption,description,ps,yaw,tilt,light,zoom=1,inspect=false,cut=false){
  const group=ps.filter(Boolean);if(!group.length)return;
  all.push({title,caption,description,group,yaw,tilt,light,zoom,inspect,cut})
 }
 const num=(v,d=1)=>live?fmt(s(v),d):'—';
 const reactors=source?.k==='atom',nr=parts.filter(q=>q.k==='lp').length;
 add(model.name,'Overview',live?num(0)+' MW net  ·  '+num(1,2)+'% thermal efficiency  ·  '+units(solution.length,0)+' routed':'Offline · '+(solution.faults[0]?.msg||'Complete the plant to run.'),parts,
  reactors?.5:.36,.375,0,1.06);
 add(source?title(source):'Steam supply','Heat input',num(57)+' MW input  ·  '+num(60,1)+' bar(a)  ·  '+num(61)+' °C',[source],-.77,.245,1,1.17);
 add('Turbine island','Power train',nr+' LP '+(nr===1?'casing':'casings')+'  ·  '+num(4)+' kg/s steam  ·  '+num(3)+' MW gross',island,-.47,.245,1,1.09);
 add('Steam expansion','Rotor cutaway',num(25)+' MW LP shaft output  ·  '+num(15,2)+' kPa condenser',[turb],-.45,.225,0,1.11,true,true);
 add('Electrical conversion','Generator cutaway',num(3)+' MW gross  ·  '+num(14,2)+' MW station loads',[generator],.8,.24,0,1.14,true,true);
 add('Condensing steam','Condenser cutaway',num(5)+' MW rejected  ·  '+num(15,2)+' kPa(a)',[con],1.05,.28,0,1.12,true,true);
 const heater=one('closed')||one('open');
 add('Feedwater heating',heater?.k==='closed'?'Closed heater cutaway':'Deaerator cutaway',num(7)+'% of main flow extracted  ·  '+num(42,2)+' MW cycle pumps',[heater],.54,.255,0,1.09,true,true);
 add('Circulation','Pump cutaway',num(40,2)+' MW circulating pumps',[one('cw')],.92,.29,0,1.11,true,true);
 add('Heat rejection','Cooling system',cool?.k==='river'?num(29,1)+' m³/s withdrawal  ·  '+num(28)+' °C river return':num(51,1)+' m³/h makeup  ·  '+num(41,2)+' MW fans',[cool],-.65,.32,0,1.14);
 if(cool?.k==='river'){
  const bank=shorePath(cool);
  add('Intake and outfall','Riverside works',units(bank.total,0)+' of buried conduits  ·  '+num(40,2)+' MW pumps',[cool],1.12,.21,1);
  all.at(-1).river=bank
 }
 add('Evening shift','Station lighting',num(0)+' MW exported  ·  '+num(14,2)+' MW behind the meter',island,.46,.28,2,1.16);
 for(const shot of all.filter(o=>o.inspect)){
  const p=shot.group[0],bank=turbines.includes(p.k)?turbines:heaters.includes(p.k)?heaters:['cw','pump'].includes(p.k)?['cw','pump']:[p.k];
  shot.machines=[p,...parts.filter(a=>a!==p&&bank.includes(a.k))];shot.at=0
 }
 return all
}
function machineCaption(p){
 if(!live)return title(p)+'  ·  Offline';
 const a=solution.assign.get(p.id),f=n=>sectionMetric(a,n);
 const mass=a?s(4)*bm8(a[0],4,0,0):0;
 const out=(...v)=>[title(p),...v].join('   ·   ');
 if(turbines.includes(p.k)&&a){
  const quality=f(4);
  return out(fmt(f(0)*mass,1)+' kg/s',fmt(f(1)*mass/1000,2)+' MW shaft',fmt(f(5),3)+' bar(a) exhaust',
     quality>=0&&quality<=1?fmt(quality*100,1)+'% dry':'Superheated')
 }
 if(heaters.includes(p.k)&&a)return out(fmt(f(0)*mass,2)+' kg/s bleed',fmt(f(3)*mass/1000,2)+' MW heat',fmt(f(2),1)+' °C water outlet');
 if(p.k==='gen'){
  const g=solution.machines.find(t=>t.generator.id===p.id);
  if(g)return out(fmt(g.shaft,1)+' MW shaft',fmt(g.mw,1)+' MW electrical',p.rating+' MW rating')
 }
 if(p.k==='cond')return out(fmt(s(5),1)+' MW rejected',fmt(s(15),2)+' kPa(a)',fmt(solution.shell?.saturation,1)+' °C saturation');
 const bank=solution.banks.get(p.id);
 if(bank)return out(fmt(bank.flow,3)+' m³/s',fmt(bank.head,1)+' m head',fmt(bank.power,2)+' MW',fmt(bank.margin,2)+' m NPSH margin');
 return title(p)
}
function beginTour(index){
 if(S.tour||S.job||avWork||operator||S.drag||grab||carry||pending)return;
 const keep=yardReturnState();
 const next=index===-1?clone(model):yardCollection[index].make();
 $('sdModal').close();
 if(walking)walkMode(false);resetPick();projectionMode(false);
 live=false;cutShell=false;showGrid=false;showHouse=false;moveTool=false;
 model=next;solution=calculate();live=solution.solved&&!solution.faults.length;
 S.tour={index,keep,scenes:tourScenes(),auto:true,spin:true,hidden:false,start:0};
 S.ids=[];S.tool='select';S.labels='none';S.sheet=true;
 root.classList.add('sdPhoto','sdTouring');
 $('sdCinema').hidden=false;
 tourShot(0)
}
function tourShot(j){
 const x=S.tour;if(!x)return;
 x.i=(j+x.scenes.length)%x.scenes.length;
 const shot=x.scenes[x.i],part=shot.group[0];
 inspection=shot.inspect?{id:part.id,section:shot.cut,noFlow:!!x.noFlow,center:center.clone(),angle,elevation,range}:null;
 angle=shot.yaw-(shot.inspect?part.r*Math.PI/2:0);elevation=shot.tilt;
 x.light=shot.light;projection.yardLight(x.light);
 drawPlant();mark();
 if(shot.river){center.set(shot.river.mouth-4,.6,shot.river.z);range=50}
 else if(shot.inspect)frameEquipment(part,true);
 else if(x.i===0&&x.index===3){
  fitParts(model.parts.filter(o=>!['river','cw'].includes(o.k)))
 }else fitParts(shot.group);
 range*=shot.zoom;applyCamera();
 x.start=x.last=performance.now();x.time=0;x.gesture=null;cinemaUI()
}
function cinemaUI(){
 const x=S.tour;if(!x)return;
 const shot=x.scenes[x.i],host=$('sdCinema');
 host.classList.toggle('sdClean',x.hidden);
 const current=shot.group[0];
 const controls=(shot.machines?.length>1?btn('tourMachine','Next unit  ·  '+(shot.at+1)+' / '+shot.machines.length):'')+
  (live&&shot.inspect&&current.k!=='gen'&&current.k!=='cw'?btn('tourFlow',x.noFlow?'Show flow':'Hide flow'):'');
 const lamp=['Day','Sunset','Night','Cloud'][x.light];
 host.innerHTML='<div class="sdTourTop"><span><i></i> '+(live?'PLANT ONLINE':'OFFLINE')+'</span>'+
   controls+btn('tourLamp',icon('sun',16)+lamp)+btn('tourSound',icon(S.volume?'sound':'mute',16)+S.volume+'%')+
   btn('tourHide','Hide · H')+(x.index>=0?btn('tourAdopt','Build a copy','','sdAccent'):'')+btn('tourEnd','Exit · Esc')+'</div>'+
   '<div class="sdTourTitle"><small>'+txt(shot.caption)+'   /   '+String(x.i+1).padStart(2,'0')+' OF '+x.scenes.length+'</small>'+
   '<h2>'+txt(shot.title)+'</h2><p>'+txt(shot.inspect?machineCaption(current):shot.description)+'</p></div>'+
   '<div class="sdTourControl">'+btn('tourPrev','‹','','','Previous view')+btn('tourPause',x.auto?'Pause':'Play')+btn('tourNext','›','','','Next view')+'</div>'+
   '<div class="sdReel">'+x.scenes.map((f,i)=>btn('tourPick','<span>'+txt(f.caption)+'</span><i></i>',i,i===x.i?'on':'',f.caption)).join('')+'</div>'
}
function runCinema(now){
 const x=S.tour;if(!x)return;
 const dt=Math.min(.08,Math.max(0,(now-x.last)/1000));x.last=now;
 if(x.auto){
  x.time+=dt;angle+=dt*(inspection?.064:.036);applyCamera();
  const el=$('sdCinema').querySelector('.sdReel .on i');
  if(el)el.style.transform='scaleX('+Math.min(1,x.time/12)+')';
  if(x.time>=12)tourShot(x.i+1)
 }
}
function endTour(adopt=false){
 const x=S.tour;if(!x)return;
 const b=model;S.tour=null;S.sheet=false;
 $('sdCinema').hidden=true;$('sdCinema').innerHTML='';
 root.classList.remove('sdTouring','sdPhoto');
 restoreYard(x.keep);
 if(adopt&&x.index>=0){
  replace(b);setPage('parts');inform('Editable copy · Undo returns to your previous draft.')
 }
}
function tourAction(k,v){
 switch(k){
 case 'showcase':openGallery();return true;
 case 'tourStart':beginTour(+v);return true
 }
 if(!S.tour)return false;
 const x=S.tour;
 switch(k){
 case 'tourEnd':endTour();return true;
 case 'tourAdopt':endTour(true);return true;
 case 'tourMachine':{
  const shot=x.scenes[x.i];if(!shot?.machines?.length)return true;
  shot.at=(shot.at+1)%shot.machines.length;
  const p=shot.machines[shot.at];shot.group=[p];
  if(heaters.includes(p.k))shot.caption=p.k==='closed'?'Closed heater cutaway':'Deaerator cutaway';
  if(['pump','cw'].includes(p.k))shot.title=p.k==='cw'?'Circulation':'Feedwater pumping';
  x.auto=false;tourShot(x.i);return true
 }
 case 'tourFlow':if(inspection){x.noFlow=!x.noFlow;inspection.noFlow=x.noFlow;drawPlant();mark();applyCamera()}break;
 case 'tourLamp':x.light=(x.light+1)%4;projection.yardLight(x.light);break;
 case 'tourSound':S.volume=(S.volume+25)%100;projection.ambience(S.volume/100);break;
 case 'tourPause':x.auto=!x.auto;break;
 case 'tourHide':x.hidden=!x.hidden;break;
 case 'tourPick':tourShot(+v);return true;
 case 'tourPrev':case 'tourNext':tourShot(x.i+(k==='tourPrev'?-1:1));return true;
 default:return true
 }
 cinemaUI();return true
}
function cinemaKeys(e){
 const k={Escape:'tourEnd',KeyH:'tourHide',KeyL:'tourLamp',Space:'tourPause',ArrowLeft:'tourPrev',ArrowRight:'tourNext'}[e.code];
 e.stopImmediatePropagation();e.preventDefault();if(k&&!e.repeat)tourAction(k,'')
}
function bindCinema(){
 const el=$('sdCinema');
 el.addEventListener('pointerdown',e=>{
  const x=S.tour;if(!x||e.target!==el)return;
  if(x.hidden){x.hidden=false;cinemaUI();return}
  if(e.isTrusted)el.setPointerCapture(e.pointerId);
  x.auto=false;x.gesture={u:e.clientX,v:e.clientY,angle,elevation};cinemaUI()
 });
 el.addEventListener('pointermove',e=>{
  const g=S.tour?.gesture;
  if(!g)return;
  angle=g.angle-.004*(e.clientX-g.u);elevation=clamp(g.elevation+.004*(e.clientY-g.v),.028,1.55);applyCamera()
 });
 for(const id of ['lostpointercapture','pointerup','pointercancel'])el.addEventListener(id,()=>{if(S.tour)S.tour.gesture=null});
 el.addEventListener('wheel',e=>{
  if(!S.tour)return;e.preventDefault();e.stopPropagation();
  range=clamp(range*Math.exp(clamp(e.deltaY,-420,420)*.00135),.85,2050);applyCamera()
 },{passive:false})
}
