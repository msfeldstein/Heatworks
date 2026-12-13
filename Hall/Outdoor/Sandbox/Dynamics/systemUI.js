function dySystemPanel(d,u){
 const s=d.services,g=s.grid,h=s.water;
 const name=(list,id)=>{
  const p=list.find(n=>n.id===id);
  return p?.unit?'U'+p.unit+' '+p.kind:p?.kind+' '+id
 };
 const lines=(list,edges,isGrid)=>edges.map(e=>{
  const key=isGrid?'Feeder ':'CW pair ',active=isGrid?e.closed:!!e.open;
  return '<div class="dySwitch"><div><small>'+key+e.id+' · '+txt(name(list,e.a))+' / '+txt(name(list,e.b))+'</small>'+
   '<strong data-dy="'+(isGrid?'wire.':'line.')+e.id+'"></strong></div>'+
   dyBtn(isGrid?'Wire':'Line',isGrid?(active?'Open':'Close'):(active?'Isolate':'Restore'),e.id,!active)+'</div>'
 }).join('');
 return '<div class="dyCtrl">'+label('Unit '+u.id+' services')+
 dyPair('Terminal voltage','volts')+dyPair('Cooling supply','flow')+dyPair('Return temperature','warm')+
 dyPair('Header differential','head')+
 (d.sinks.some(q=>q.sources.some(x=>x.u===u))?dyPair('Common condenser','sharedSink'):'')+
 (d.steamLinks.some(q=>q.members.includes(u))?label('Crossover change')+dyPair('Steam import','steamTie')+dyPair('Steam energy','steamHeat')+dyPair('Liquid import','returnTie'):'')+
 label('Station balance')+dyPair('Transfer pumps','transfer')+dyPair('AC losses','loss')+
 dyPair('Shed demand','unserved')+dyPair('Site auxiliaries','utility')+
 '<div class="dyPermit" data-dy="network"></div>'+
 help('Trial switching only. A lost feeder trips a disconnected generator. Loss of shared circulation raises condenser pressure until the supply returns or the unit trips.')+
 (g?.edges.length?label('Switchyard',g.edges.length+' feeders')+lines(g.nodes,g.edges,true):help('Use the station electrical editor to connect feeders.'))+
 (h?.lines.length?label('Cooling distribution',h.lines.length+' pairs')+lines(h.nodes,h.lines,false):help('Connect cooling headers from the Units page to operate their valves.'))+'</div>'
}
function dySystemMeter(d,u,key){
 const s=d.services,v=u.read;
 if(key.startsWith('wire.')){
  const edge=s.ac?.edges.find(e=>e.id===+key.slice(5));
  if(!edge?.closed)return 'Open';
  if(!edge.meter||edge.issue)return 'No supply';
  return fmt(edge.meter.p,2)+' MW · '+fmt(edge.meter.load*100,1)+'% rated'
 }
 if(key.startsWith('line.')){
  const e=s.cw?.routes.find(t=>t.id===+key.slice(5));
  if(!e?.open)return 'Isolated';
  if(s.ac?.motorTrip)return 'Motor off';
  return e.reading?fmt(e.reading.m/997,2)+' m³/s · '+fmt(e.reading.u,2)+' m/s':'No flow'
 }
 switch(key){
  case 'sharedSink':{const g=d.sinks.find(q=>q.sources.some(x=>x.u===u));return 'U'+g.sink.id+' · '+fmt(g.sink.read.reject,1)+' MWt'}
  case 'steamTie':return fmt(v.cross,2)+' kg/s';
  case 'steamHeat':return fmt(v.crossHeat,2)+' MWt';
  case 'returnTie':return fmt(v.liquidTie,2)+' kg/s';
  case 'volts':return s.ac?.nodes.some(n=>n.unit===u.id)?fmt(v.bus,3)+'%':'Local grid';
  case 'flow':return fmt(v.cwFlow,2)+' m³/s';
  case 'warm':return v.cwFlow>0?fmt(v.returnC,1)+' °C':'—';
  case 'head':return v.head?fmt(v.head,2)+' kPa':'—';
  case 'loss':case 'transfer':case 'utility':case 'unserved':return fmt(d.total[key],3)+' MW';
  case 'network':return s.ac?.error||s.cw?.reason.get(u.id)||s.cw?.error||
   (s.grid||s.water?'Services available':'Independent unit services')
 }
 return '—'
}
function dyPortPanel(d,u){
 const i=d.port||0,t=u.config.ports[i],z=u.ports[i];
 const key='port.'+i+'.',f=(k,name,lo,hi)=>dyField(key+k,t[k],name,lo,hi);
 const options=[[0,'This unit'],...d.units.filter(o=>o.id!==u.id).map(o=>[o.id,'U'+o.id+' · '+o.name])];
 if(!options.some(o=>o[0]===t.source))options.push([t.source,'U'+t.source+' unavailable']);
 return '<div class="dyCtrl">'+dyList('portIndex',i,u.config.ports.map((p,j)=>[j,(j+1)+' · '+p.tag+' / '+dyTags[p.signal][0]]),'Instrument')+
  '<div class="dyField"><label><span>Tag · up to 12 characters</span><input type="text" data-sdfield="dy.'+key+'tag" maxlength="12" required value="'+txt(t.tag)+'"></label></div>'+
  dyList(key+'source',t.source,options,'Source')+dyList(key+'signal',t.signal,dySignalMenu(u,true),'Measured signal')+
  row(f('lo','Range low',-100000,99999),f('hi','Range high',-99999,100000))+
  row(f('scale','Gain',.05,5),f('bias','Offset',-10000,10000),f('lag','Lag s',0,300))+
  dyPair('Actual','raw')+dyPair('Indicated','indicated')+dyPair('Signal quality','quality')+
  row(dyBtn('PortFreeze',z?.frozen?'Release signal':'Freeze signal','',!!z?.frozen),dyBtn('PortReset','Clear fault'))+
  dyField('drift',z?.slope||0,'Drift per minute · trial only',-5000,5000)+
  row(dyBtn('PortShow','Plot signal'),dyBtn('PortLoop','Use in '+dyLoops[d.loop]))+
  help('Sensor tags can drive control loops, logic, trends and yard meters. Changing an instrument resets its trace. Faults stay in the trial. A missing source holds automatic output at its last position.')+'</div>'
}
