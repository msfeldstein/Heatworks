const pxNames={boiler:'Steam supply',cond:'Condenser',expand:'Turbine',reheat:'Reheat',pump:'Feed pump',open:'Open heater',closed:'Closed heater',steam:'Steam header',water:'Water header',valve:'Control valve',process:'Process steam',district:'District heat',separator:'Separator'};
const pxText=n=>'N'+n.id+' · '+pxNames[n.kind]+' · U'+n.unit;
const pxColor=e=>!e.open?'#8e9aa6':e.issue?'#ff946e':e.port==='drain'?'#cfafff':e.port==='tap'?'#f99184':e.start?.v<.004?'#77c6fb':'#f1c66c';
function pxPanel(){
 const g=model.processNet,{cycle:r,rows,totals:t}=stationForecast();
 const back=row(btn('pxExit','‹ Units'),btn('campusFit','Frame site'));
 const entry=rows.filter(rr=>!g?.nodes.some(n=>n.unit===rr.id)).map(rr=>[rr.id,'U'+rr.id+' · '+rr.unit.name]);
 const add=entry.length?section('Link a local cycle',list('px.import',focusId(),entry)+btn('pxImport','Import cycle','','sdFull sdAccent')):'';
 const intro=help('Edit station steam, heaters and returns here. Unit designs remain available for separate trials. The station forecast and dispatch use connected circuits.');
 if(!g)return back+label('Process network')+intro+add;
 const all=g.nodes.map(n=>[n.id,pxText(n)]).concat(g.edges.map(e=>[e.id,'L'+e.id+' · '+e.a+' → '+e.b+(e.open?'':' · closed')]));
 if(!all.some(([id])=>id===S.pxId))S.pxId=all[0]?.[0];
 const n=r.index.get(S.pxId),e=r.edges.find(e=>e.id===S.pxId),o=n||e;
 const f=(key,title,lo,hi,step='any')=>'<div class="cwField">'+field('px.'+key,o[key],title,lo,hi,step)+'</div>';
 const or=html=>'<div class="pxEdit">'+html+'</div>';
 const chip=q=>btn('pxPick',(q.open?'':'× ')+'L'+q.id+' · '+q.a+' → '+q.b,q.id,'sdFull');
 const opt=Object.entries(pxNames).filter(([k])=>!['boiler','cond'].includes(k));
 let body='';
 if(n){
  const linked=n.part,enabled=!n.auto||!linked;
  const editable=!['boiler','cond'].includes(n.kind);
  body=(n.parked?help('Isolated · no flow'):!n.issue?mk('Mass flow',fmt(n.flow,2)+' kg/s')+mk('Outlet',fmt(n.output?.p,3)+' bar · '+fmt(n.output?.t,1)+' °C')+
    (n.shaft?mk('Shaft',fmt(n.shaft,3)+' MW'):'')+(n.pumping?mk('Motor load',fmt(n.pumping/.96,3)+' MW'):'')+
    (n.extract?mk('Extraction',fmt(n.extract,3)+' kg/s'):'')+
    (n.drains?mk('Drains',fmt(n.drains,3)+' kg/s'):'')+
    (['cond','boiler','reheat','process','district'].includes(n.kind)?mk('Heat exchanged',fmt(Math.abs(n.mw),2)+' MWt'):''):'')+
   (linked?help('Follows U'+n.unit+' · equipment '+n.part+'.')+(!editable?'':btn('pxAuto',n.auto?'Unit settings · override':'Restore unit settings','','sdFull')):
    row(f('x','East m',estate.west,estate.east),f('z','South m',estate.north,estate.south),f('y','Level m',-18,100)))+
   (editable&&enabled?or(
     (['steam','water','valve','open','closed','pump','expand','separator'].includes(n.kind)&&!linked?btn('pxAuto',n.auto?'Auto pressure':'Set pressure','','sdFull '+(n.auto?'sdOn':'')):'')+
     (!n.auto&&!['district','process','reheat'].includes(n.kind)?f('p','Pressure bar(a)',.05,300):'')+
     (['pump','expand'].includes(n.kind)?f('eta','Efficiency 0.1–1',.1,1):'')+
     (n.kind==='closed'?f('ttd','Terminal difference K',0,80):'')+
     (n.kind==='reheat'?f('temp','Outlet °C',0,750):'')+
     (['process','district'].includes(n.kind)?row(f('duty','Duty MWt',.01,5000),f('temp','Return °C',0,750),f('price','$/MWhₜ',0,500))+
      mk('Heat sales',n.issue||n.parked?'—':dollars(n.price*n.duty)+'/h')+
      (n.kind==='district'?row(f('supplyC','Supply °C',20,190),f('returnC','Return °C',1,170),f('ttd','Approach K',0,80))+
       row(f('secondary','Pump kPa',0,5000),f('maxFlow','Limit kg/s',1,50000))+
       (!n.issue&&!n.parked?mk('District water',fmt(n.secondaryMass,1)+' kg/s')+mk('Pump load',fmt(n.drive*1000,1)+' kW'):''):''):'')
   ):'')+
   (n.kind==='cond'&&!n.parked&&g.nodes.some(x=>x.kind==='cond'&&x.id!==n.id)?section('Condense another unit here',
     list('px.cond',0,g.nodes.filter(x=>x.kind==='cond'&&x.id!==n.id).map(x=>[x.id,pxText(x)]))+
     btn('pxShareCond','Divert exhaust and hotwell','','sdFull')+help('Closes both ends of the other condenser and transfers its duties here. Ctrl + Z restores the previous routes.')):'')+
   (['expand','reheat','boiler','steam'].includes(n.kind)?section('New extraction',btn('pxBypass','Bypass to condenser','','sdFull')+row(btn('pxTake','District heat','district'),btn('pxTake','Process','process'))+
    help('Starts at 20 MWt and returns condensate to this unit. Edit demand and return temperature on the customer.')):'')+
   section('Connect from N'+n.id,list('px.dest',S.pxDest,g.nodes.filter(t=>t.id!==n.id).map(t=>[t.id,pxText(t)]))+
     row(list('px.from',S.pxFrom||'main',[['main','Outlet'],['tap','Bleed'],['drain','Drain']]),list('px.side',S.pxSide||'in',[['in','Inlet'],['hot','Shell']]))+
     btn('pxLink','Connect ports','','sdFull'))+
   section('Incident lines',r.edges.filter(t=>t.a===n.id||t.b===n.id).map(chip).join(''))
 }else if(e){
  body=row(btn('pxPick','From '+e.a,e.a),btn('pxPick','To '+e.b,e.b),btn('pxValve',e.open?'Close':'Reopen','',e.open?'':'sdDanger'))+
   (!e.issue&&e.open&&e.end?mk('Flow',fmt(e.mass,3)+' kg/s')+mk('Outlet',fmt(e.end.p,3)+' bar · '+fmt(e.end.t,1)+' °C')+
    mk('Velocity',fmt(e.velocity,2)+' m/s')+mk('Pressure drop',fmt(e.dp,4)+' bar')+mk('Heat loss',fmt(e.mass*e.dh,2)+' kW'):'')+
   mk('Length',fmt(e.length,1)+' m')+
   label('Branch control')+list('px.mode',e.mode,[['split','Proportional share'],['free','Balance automatically'],['fixed','Fixed mass flow']])+
   row(e.mode==='free'?'':f('ratio',e.mode==='fixed'?'Rate kg/s':'Weight',.000001,20000),f('open','Opening 0–1',0,1))+
   (e.native?help('Uses local pipe geometry, wall heat and resistance. Replacing the route keeps the original installed for local tests.')+btn('pxDetach','Replace with station pipe','','sdFull'):
    row(f('mm','Bore mm',20,6000),f('count','Barrels',1,32,1),f('level','Route Y m',-18,130))+row(f('k','Minor K',0,1000),f('u','U W/m²K',0,50)))+
   section('Insert inline',list('px.inline',S.pxInline||'valve',opt)+btn('pxInsert','Split at device','','sdFull'))
 }
 const units=[...r.connected].map(id=>[id,'Unit '+id]);
 return back+label('Process network',r.ok?'Balanced':'Check circuit')+
  mk('Station net',fmt(t.net,2)+' MW','sdPass')+mk('Useful heat',fmt(t.heatMW,2)+' MWt')+
  (r.ok?mk('Heat balance',fmt(Math.abs(r.balance)*1000,4)+' kW'):help(txt(o?.issue||r.error||'')))+
  btn('pxDrawing','Station P&amp;ID ↗','','sdFull sdAccent','Open the connected process drawing',!r.nodes.length)+
  (o?list('px.pick',S.pxId,all)+row(btn('pxLocate','Locate'),btn('pxRemove','Remove','','sdDanger','',!!n?.part))+body:'')+
  (units.length?section('Add at camera target',list('px.unit',S.pxUnit||focusId(),units)+list('px.kind',S.pxKind||'steam',opt)+btn('pxAdd','Add device','','sdFull')):'')+
  add+(units.length>=2?section('Join single outlets',row(btn('pxJoin','Main steam','steam'),btn('pxJoin','Condensate','water'))):'')+
  section('Connected scope',mk('Added capital',dollars(r.cost))+mk('Annual heat sales',dollars(t.heatSales*1e6))+
  help('Additional equipment uses preliminary cost allowances. Local cycle rating fixes the heat input. Recheck imported settings after a rebuild.')+
  (units.length?list('px.retire',n?.unit||focusId(),units)+btn('pxRetire','Unlink this unit','','sdFull'):'')+btn('pxDelete','Return to local cycles','','sdFull sdDanger'))+intro
}
function pxSave(g){
 if(!pxValid(g)){inform('Check the selected device or pipe limits.','warn');return false}
 edit(()=>{if(g)model.processNet=g;else delete model.processNet},'Station process updated · Ctrl + Z to undo',true);
 return true
}
function pxField(k,v){
 if(!inSandbox()||!model.processNet)return;
 if(k==='pick'){pxCommand('pxPick',v);return}
 if(k==='import'||k==='retire')return;
 const ui={dest:'pxDest',from:'pxFrom',side:'pxSide',unit:'pxUnit',kind:'pxKind',inline:'pxInline'};
 if(Object.hasOwn(ui,k)){S[ui[k]]=v;return}
 const g=clone(model.processNet),o=[...g.nodes,...g.edges].find(t=>t.id===S.pxId);
 if(!o||!Object.hasOwn(o,k))return;
 o[k]=k==='mode'?v:+v;pxSave(g)
}
function pxCommand(k,v){
 if(!k.startsWith('px'))return false;
 const g=clone(model.processNet||pxEmpty()),id=S.pxId,n=g.nodes.find(o=>o.id===id),e=g.edges.find(o=>o.id===id);
 const select=key=>root.querySelector('[data-sdfield="px.'+key+'"]')?.value;
 const pos=(key,min,max)=>clamp(Math.round(center[key]),min,max);
 try{
  switch(k){
  case 'pxEnter':S.pxPage=true;S.acPage=false;S.cwPage=false;S.pxId=g.nodes[0]?.id;setPage('units');drawPlant();return true;
  case 'pxExit':S.pxPage=false;setPage('units');drawPlant();return true;
  case 'pxDrawing':pxDiagram();return true;
  case 'pxPick':S.pxId=+v;syncUI();markLayer();return true;
  case 'pxImport':{
   const next=pxPlan(model,+(v||select('import')));
   S.pxId=next.nodes[g.nodes.length]?.id;pxSave(next);return true
  }
  case 'pxDelete':S.pxId=null;pxSave(undefined);return true;
  case 'pxRetire':{
   const unit=+select('retire');
   g.nodes=g.nodes.filter(t=>t.unit!==unit);const keys=new Set(g.nodes.map(t=>t.id));
   g.edges=g.edges.filter(t=>keys.has(t.a)&&keys.has(t.b));
   S.pxId=null;pxSave(g.nodes.length?g:undefined);return true
  }
  case 'pxLocate':{
   const r=stationForecast().cycle,route=r.edges.find(t=>t.id===id)?.path;
   const p=n?r.index.get(id)?.pos:route?.[Math.floor(route.length/2)];
   if(!p){inform('No physical position for this tie.','warn');return true}
   if(walking)walkMode(false);center.copy(p);range=n?.part?125:62;applyCamera();markLayer();return true
  }
  case 'pxJoin':S.pxId=pxJoin(g,unitEntries(model),v).id;break;
  case 'pxAdd':{
   const kind=select('kind'),a=pxNode(g,kind,+select('unit'),pos('x',estate.west,estate.east),pos('z',estate.north,estate.south),2);
   if(['expand','valve'].includes(kind))a.auto=false;
   S.pxId=a.id;break
  }
  case 'pxShareCond':pxCondenserTie(g,n,g.nodes.find(a=>a.id===+select('cond')));break;
  case 'pxBypass':{
   const dest=g.nodes.find(t=>t.kind==='cond'&&t.unit===n.unit);
   if(!dest)throw Error('No local condenser.');
   const line=pxEdge(g,n,dest,'tap');line.mode='fixed';line.ratio=5;line.mm=600;
   S.pxId=line.id;break
  }
  case 'pxTake':{
   const p=stationForecast().cycle.index.get(n.id)?.pos;if(!p)return true;
   const a=pxTakeoff(g,n,v);a.x=clamp(p.x+60,estate.west,estate.east);a.z=clamp(p.z+80,estate.north,estate.south);
   S.pxId=a.id;break
  }
  case 'pxLink':{
   const b=g.nodes.find(q=>q.id===+select('dest'));if(!n||!b)return true;
   S.pxId=pxEdge(g,n,b,select('from'),select('side')).id;break
  }
  case 'pxRemove':if(n?.part)return true;
   g.nodes=g.nodes.filter(t=>t.id!==id);g.edges=g.edges.filter(t=>t.id!==id&&t.a!==id&&t.b!==id);S.pxId=e?.a;break;
  case 'pxValve':if(e)e.open=e.open?0:1;break;
  case 'pxDetach':if(e)e.native='';break;
  case 'pxAuto':if(n)n.auto=!n.auto;break;
  case 'pxInsert':{
   const r=stationForecast().cycle.index,p=r.get(e.a).pos.clone().lerp(r.get(e.b).pos,.5);
   const a=pxNode(g,select('inline'),r.get(e.a).unit,p.x,p.z,Math.max(0,p.y));
   pxInsert(g,e,a);S.pxId=a.id;break
  }
  default:return false
  }
  pxSave(g)
 }catch(err){inform(err.message,'warn')}
 return true
}

function pxTrace(){
 const r=S.report?.cycle;if(!r)return '';
 const tags=[];
 for(const e of r.edges){
  if(e.native&&S.pxId!==e.id&&S.pxId!==e.a&&S.pxId!==e.b)continue;
  const pts=e.path.map(screen);
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];if(!a.visible||!b.visible)continue;
   tags.push('<path class="sxUnitPin" data-sd="pxPick" data-val="'+e.id+'" d="M'+a.x+' '+a.y+' L'+b.x+' '+b.y+'" stroke="'+pxColor(e)+'" stroke-width="'+(e.id===S.pxId?5:2)+'" '+(e.open?'':'stroke-dasharray="6 4"')+' fill="none" style="pointer-events:stroke"/>')
  }
 }
 const placed=[];
 for(const n of r.nodes){
  if(!n.pos)continue;
  const p=screen(n.pos);if(!p.inside)continue;
  let y=p.y;for(let i=0;i<12&&placed.some(q=>Math.abs(q.x-p.x)<39&&Math.abs(q.y-y)<24);i++)y-=25;
  placed.push({x:p.x,y});
  tags.push('<g class="sxUnitPin" data-sd="pxPick" data-val="'+n.id+'" transform="translate('+p.x+' '+y+')"><path d="M0 0V'+(p.y-y)+'" stroke="#9fc1c9"/><rect x="-19" y="-10" width="38" height="20" rx="3" fill="#10232e" stroke="'+(n.issue?'#ff946e':n.id===S.pxId?'#ffe28f':'#7ee1ca')+'"/><text text-anchor="middle" y="4" fill="white">N'+n.id+'</text><title>'+pxText(n)+'</title></g>')
 }
 return tags.join('')
}
function pxDiagram(refresh=false){
 const {cycle:r,totals:t}=stationForecast();
 if(!r?.nodes.length)return;
 if(refresh)pdState?.dispose();
 const positions=new Map(),names={steam:'Header',water:'Feed header',valve:'Valve',district:'District',process:'Customer',separator:'Separator'};
 const nodes=r.nodes.map(n=>{
  const data=[['Unit',String(n.unit)]],v=n.issue||n.parked?null:n.output;
  if(n.parked)data.push(['Status','Isolated']);
  if(v)data.push(['Flow',fmt(n.flow,3)+' kg/s'],['Outlet',fmt(v.p,3)+' bar(a)'],['Temperature',fmt(v.t,1)+' °C'],['Enthalpy',fmt(v.h,2)+' kJ/kg']);
  if(!n.issue&&n.shaft)data.push(['Shaft',fmt(n.shaft,3)+' MW']);
  if(!n.issue&&!n.parked&&['process','district'].includes(n.kind))data.push(['Delivery',fmt(n.mw,3)+' MWt'],['Heat rate','$'+fmt(n.price)+'/MWhₜ']);
  const k=n.item?.k||({expand:'lp',reheat:'rh',district:'closed',process:'closed',separator:'open'})[n.kind]||n.kind;
  const ports=['main','tap','drain','in','hot'].map((key,i)=>({key,name:['Outlet','Extraction','Drain','Inlet','Shell'][i],required:false}));
  return {id:n.id,k,name:names[n.kind]||pxNames[n.kind],tag:'U'+n.unit+' · N'+n.id,issues:n.issue?[n.issue]:[],ports,bank:[],data,
   reading:v?{code:'FI',name:'Mass flow',value:fmt(n.flow,1)+' kg/s'}:null}
 });
 const edges=r.edges.map((e,i)=>{
  const a=r.index.get(e.a),water=['pump','cond','open','closed','water','district','process'].includes(a.kind);
  const service=e.port==='drain'?'drain':e.port==='tap'?'tap':water?'water':'steam';
  const data=[['Station line','L'+e.id],['Valve',fmt(100*e.open,0)+'%'],['Length',fmt(e.length,1)+' m']];
  if(e.end&&!e.issue&&e.open)data.push(['Flow',fmt(e.mass,3)+' kg/s'],['Δp',fmt(e.dp,4)+' bar'],['Heat loss',fmt(e.mass*e.dh,3)+' kW']);
  return {i,source:e.a,target:e.b,out:e.port,input:e.side,service,data,issues:e.issue?[e.issue]:!e.open?['Isolated']:[]}
 });
 let y=0;
 for(const id of r.connected){
  const list=r.nodes.filter(n=>n.unit===id);
  const steam=list.filter(n=>['boiler','reheat','expand','steam','separator','valve'].includes(n.kind));
  const water=list.filter(n=>['pump','water','open','closed'].includes(n.kind));
  const clients=list.filter(n=>['district','process'].includes(n.kind));
  const w=Math.max(3,steam.length,water.length);
  for(const [i,n]of steam.entries())positions.set(n.id,{x:20*i,y});
  for(const [i,n]of water.entries())positions.set(n.id,{x:20*(w-i-1),y:y+20});
  for(const [i,n]of clients.entries())positions.set(n.id,{x:20*i,y:y+40});
  for(const n of list)if(n.kind==='cond')positions.set(n.id,{x:w*20,y:y+20});
  y+=clients.length?65:45
 }
 const d={name:model.name+' · Station',qty:1,nodes,edges,solved:r.ok,live:false,faults:r.issues.map(msg=>({msg})),
   stats:[['Station net',fmt(t.net,2)+' MW'],['Heat sold',fmt(t.heatMW,1)+' MWt'],['Heat balance',r.ok?fmt(Math.abs(r.balance)*1000,4)+' kW':'—']]};
 const pick=id=>r.index.has(id)?{node:id}:r.edges.some(e=>e.id===id)?{edge:r.edges.findIndex(e=>e.id===id)}:null;
 const identify=s=>s?.node??r.edges[s?.edge]?.id;
 const button=(k,t)=>'<button data-build="'+k+'">'+t+'</button>';
 const tools={enabled:true,markup(n,e){
  let body=button('pxUndo','Undo')+button('pxRedo','Redo');
  if(n){
   const a=r.index.get(n.id);
   if(['boiler','expand','reheat','steam'].includes(a.kind))body+=button('pxTake','Add district load');
   body+=button('pxStart','Connect from N'+n.id);
   if(S.pxStart&&S.pxStart!==n.id&&r.index.has(S.pxStart))body+='<select id="pxPort"><option value="main">Main outlet</option><option value="tap">Extraction</option><option value="drain">Drain</option></select><select id="pxSide"><option value="in">Inlet</option><option value="hot">Shell</option></select>'+button('pxFinish','Connect N'+S.pxStart+' → N'+n.id)
  }
  if(e)body+=button('pxValve',r.edges[e.i].open?'Isolate line':'Reopen line')+button('pxRemove','Remove station line');
  return '<div class="hwPd">'+body+'</div>'
 },command(k,selection,select){
  S.pxId=identify(selection);
  if(k==='pxStart'){S.pxStart=S.pxId;select(null);return}
  if(k==='pxFinish'){
   const g=clone(model.processNet);
   S.pxId=pxEdge(g,g.nodes.find(o=>o.id===S.pxStart),g.nodes.find(o=>o.id===S.pxId),$('pxPort').value,$('pxSide').value).id;
   S.pxStart=null;pxSave(g)
  }else if(k==='pxUndo'||k==='pxRedo'){if(!model.processNet)return;act(k==='pxUndo'?'undo':'redo')}
  else pxCommand(k,'district');
  if(!model.processNet?.nodes.length){pdDialog.close();return}
  pxDiagram(true)
 }};
 if(!refresh)S.pxStart=null;
 pdKey='';
 pdState=processView(pdDialog,d,s=>{pxCommand('pxPick',identify(s));pxCommand('pxLocate')},pick(S.pxId),positions,tools)
}
function pxDispatch(sim){
 const r=sim.cycle;if(!r)return '';
 const links=r.edges.filter(e=>!e.native||!e.open);
 return '<div class="acBreakers">'+label('Station process · trial only',fmt(sim.total.heatMW,2)+' MWt · '+dollars(sim.total.heatSales)+'/h')+
 '<div>'+links.map(e=>btn('stationValve','L'+e.id+' · '+(e.open?'Isolate':'Reopen'),e.id,e.open?'':'sdAccent',e.a+' → '+e.b,sim.busy)).join('')+'</div>'+
 (r.error?help(txt(r.error)):'')+'</div>'
}
