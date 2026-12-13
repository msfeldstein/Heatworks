const acKinds={unit:'Unit',bus:'Busbar',load:'Service',grid:'Grid tie',motor:'CW motor'};
function acName(n){return n.id+' · '+(n.unit?'Unit '+n.unit:acKinds[n.kind])}
function acDiagram(report,live=false){
 const cols=[[],[],[]],at=new Map();
 for(const n of report.nodes)cols[n.unit?0:n.kind==='bus'?1:2].push(n);
 const h=Math.max(112,58*Math.max(...cols.map(c=>c.length)));
 cols.forEach((c,j)=>c.forEach((n,i)=>at.set(n.id,[34+108*j,h*(i+.5)/c.length])));
 const parts=[];
 for(const e of report.edges){
  const [x,y]=at.get(e.a),[u,v]=at.get(e.b);
  const near=x===u,bend=near?(x>150?-47:47):0;
  const mx=(x+u)/2+bend,my=(y+v)/2;
  const ink=e.issue?'#fa967a':!e.closed?'#9aaab3':e.meter?.load>.85?'#f4c46d':'#77dbc1';
  const selected=!live&&e.id===S.acPick;
  const path='M'+x+' '+y+' H'+mx+' V'+v+' H'+u;
  parts.push('<g data-sd="'+(live?'stationBreaker':'acSelect')+'" data-val="'+e.id+'"><title>F'+e.id+' · '+(e.closed?fmt(e.meter?.p,1)+' MW':'Open')+'</title>'+
   '<path d="'+path+'" stroke="'+(selected?'white':ink)+'" fill="none" stroke-width="'+(selected?3:1.75)+'" '+(e.closed?'':'stroke-dasharray="4 4"')+'/>'+
   '<rect x="'+(mx-10)+'" y="'+(my-8)+'" width="20" height="16" rx="2" stroke="'+ink+'" fill="'+(e.closed?'#21434a':'#101c25')+'"/>'+
   '<text x="'+mx+'" y="'+(my+3)+'" font-size="10" text-anchor="middle" fill="white">'+e.id+'</text></g>')
 }
 for(const n of report.nodes){
  const [x,y]=at.get(n.id),ink=n.issue?'#fa907a':n.id===S.acPick?'#ffdb87':'#9fd7ed';
  const name=n.unit?'U'+n.unit:acKinds[n.kind];
  parts.push('<g transform="translate('+x+' '+y+')" '+(live?'':'data-sd="acSelect" data-val="'+n.id+'"')+'><rect x="-32" y="-20" width="64" height="40" rx="4" stroke="'+ink+'" fill="#142c38"/>'+
    '<text fill="'+ink+'" font-size="10" text-anchor="middle" y="-4">'+name+' · '+n.id+'</text>'+
    '<text fill="white" font-size="10" text-anchor="middle" y="11">'+(n.meter?fmt(n.meter.pu*n.kv,1)+' kV':'No power')+'</text></g>')
 }
 return '<div class="cwLayout acDiagram"><svg viewBox="0 0 284 '+h+'">'+parts.join('')+'</svg></div>'
}
function acPanel(){
 const {ac:r,rows,totals:t}=stationForecast(),g=model.stationGrid;
 const back=row(btn('acExit','‹ Units'),btn('campusFit','Frame site'));
 const intro=help('Join unit delivery points to a shared bus and grid tie. Local generator and transformer losses are already included. A disconnected unit can still be saved.');
 if(!g)return back+label('Station electrical')+intro+row(btn('acAuto','Connect units','','sdAccent'),btn('acBlank','Start empty'));
 const menu=g.nodes.map(n=>[n.id,acName(n)]),all=menu.concat(g.edges.map(e=>[e.id,'F'+e.id+' · '+e.a+' → '+e.b]));
 if(!all.some(([id])=>id===S.acPick))S.acPick=all[0]?.[0];
 const n=g.nodes.find(t=>t.id===S.acPick),e=g.edges.find(t=>t.id===S.acPick),o=n||e;
 const info=(n?r.nodes:r.edges).find(t=>t.id===S.acPick),m=info?.meter;
 const f=(k,label,lo,hi,step='any')=>'<div class="cwField">'+field('ac.'+k,o[k],label,lo,hi,step)+'</div>';
 let box='';
 if(n){
  const type=n.kind;
  box=(m?mk('Voltage',fmt(m.pu*n.kv,2)+' kV')+mk('Angle',fmt(m.angle,4)+'°')+
   mk('Injection',fmt(m.p,2)+' MW')+mk('Reactive',fmt(m.q,2)+' Mvar'):'')+
   (n.unit?help('Follows unit '+n.unit+' at its local export.'):row(f('x','East m',estate.west,estate.east),f('z','South m',estate.north,estate.south)))+
   row(f('kv','Nominal kV',2,800),f('rate','Limit MVA',.1,25000))+
   (type==='grid'?f('ref','Grid voltage pu',.85,1.15):row(type==='load'?f('mw','Demand MW',0,5000):'',f('mvar',['load','motor'].includes(type)?'Draw Mvar':'Inject Mvar',-5000,5000)))+
   (g.nodes.length>1?label('New circuit to')+list('ac.to',S.acEnd,menu.filter(([id])=>id!==n.id))+row(btn('acLink','Feeder'),btn('acXf','Transformer')):'')
 }else if(e){
  box=row(btn('acSelect','From '+e.a,e.a),btn('acSelect','To '+e.b,e.b),btn('acFlip','Reverse'))+
   row(btn('acTrip',e.closed?'Open breaker':'Close breaker','',e.closed?'':'sdDanger'),btn('acType',e.xf?'Transformer':'Cable','',e.xf?'sdOn':''))+
   (m?mk('Sending',fmt(m.p,2)+' MW')+mk('Receiving',fmt(m.toP,2)+' MW')+mk('Loss',fmt(m.loss*1000,2)+' kW')+
    mk('Per circuit',fmt(m.amps,1)+' A')+mk('Loading',fmt(m.load*100,1)+'%',m.load>1?'sdWarn':'sdPass'):'')+
   mk('Route',fmt(info.km*1000,1)+' m')+mk('Installed',dollars(info.amount))+
   row(f('copies','Circuits',1,12,1),f('amps','Each A',10,12000),f('rate','Each MVA',.1,20000))+
   row(f('r','R Ω/km',.0001,3),f('x','X Ω/km',.0001,4))+
   (e.xf?row(f('zpct','Z %',1,35),f('copper','R %',.01,5),f('tap','Tap pu',.8,1.2)):'')
 }
 const types=[['bus','Busbar'],['grid','Grid tie'],['load','Station service']];
 if(!g.nodes.some(q=>q.kind==='motor'))types.push(['motor','Cooling transfer motors']);
 for(const rr of rows)if(acSource(rr)&&!g.nodes.some(q=>q.unit===rr.id))types.push(['unit.'+rr.id,'Unit '+rr.id+' delivery']);
 return back+label('Station electrical',r.ok?'Balanced':'Fault')+mk('Station net',fmt(t.net,2)+' MW','sdPass')+
  mk('Feeder loss',fmt(r.loss,3)+' MW')+mk('New service',fmt(r.load,2)+' MW')+
  (r.issues.length?help(txt(r.issues.slice(0,2).join(' · '))):'')+
  (o?acDiagram(r)+list('ac.pick',S.acPick,all)+row(btn('acLocate','Locate'),btn('acRemove','Remove','','sdDanger'))+
  (info.issue?help('Pre-trip · '+txt(info.issue)):'')+box:'')+
  section('At camera target',list('ac.kind',S.acKind||'bus',types)+btn('acAdd','Add terminal','','sdFull'))+
  section('Network allowance',mk('Installed',dollars(r.cost))+mk('Fixed service / yr',dollars(r.cost*.012))+help('Provisional cost model. Service loads run continuously. Adding the CW motor terminal transfers existing pumping demand to this bus.'))+
  intro+row(btn('acAuto','Rebuild'),btn('acDelete','Remove network','','sdDanger'))
}
function acSave(g,msg='Station network recalculated'){
 if(!validAC(g)){inform('Check ratings, positions and network limits.','warn');return}
 edit(()=>{if(g)model.stationGrid=g;else delete model.stationGrid},msg,true)
}
function acField(key,v){
 if(!inSandbox()||!model.stationGrid)return;
 if(key==='pick'){acCommand('acSelect',v);return}
 if(key==='to'){S.acEnd=+v;return}
 if(key==='kind'){S.acKind=v;return}
 const g=clone(model.stationGrid),o=[...g.nodes,...g.edges].find(t=>t.id===S.acPick);
 if(!o||!Object.hasOwn(o,key)||!Number.isFinite(+v))return;
 o[key]=+v;acSave(g)
}
function acCommand(k,v){
 if(!k.startsWith('ac'))return false;
 const g=clone(model.stationGrid||{next:1,nodes:[],edges:[]});
 const n=g.nodes.find(t=>t.id===S.acPick),e=g.edges.find(t=>t.id===S.acPick);
 switch(k){
 case 'acPanel':S.acPage=true;S.cwPage=false;S.acPick=g.nodes[0]?.id;setPage('units');return true;
 case 'acExit':S.acPage=false;setPage('units');return true;
 case 'acBlank':break;
 case 'acAuto':{
  const auto=acLayout(model);
  if(!auto.nodes.length){inform('Place a generator or an export bay first.','warn');return true}
  S.acPick=auto.nodes[0].id;acSave(auto,'Built a shared switchyard');return true
 }
 case 'acDelete':S.acPick=0;acSave(undefined,'Independent export restored');return true;
 case 'acSelect':S.acPick=+v;markLayer();syncUI();return true;
 case 'acLocate':{
  const r=stationForecast().ac;
  const p=n?r.nodes.find(q=>q.id===n.id)?.pos:r.edges.find(q=>q.id===e?.id)?.pts[0];
  if(!p){inform('Missing terminal','warn');return true}
  if(walking)walkMode(false);center.copy(p);range=68;applyCamera();markLayer();return true
 }
 case 'acAdd':{
  const [kind,id]=root.querySelector('[data-sdfield="ac.kind"]').value.split('.');
  const node=acNode(g,kind,center.x,center.z,unitEntries(model).find(r=>r.id===+id));
  S.acPick=node.id;S.acKind='bus';break
 }
 case 'acRemove':
  g.nodes=g.nodes.filter(t=>t.id!==S.acPick);
  g.edges=g.edges.filter(t=>![t.id,t.a,t.b].includes(S.acPick));S.acPick=g.nodes[0]?.id;break;
 case 'acLink':case 'acXf':{
  const dest=g.nodes.find(t=>t.id===+root.querySelector('[data-sdfield="ac.to"]').value);
  if(!n||!dest)return true;
  const feeder=acEdge(g,n,dest);feeder.xf=k==='acXf';S.acPick=feeder.id;break
 }
 case 'acFlip':if(e)[e.a,e.b]=[e.b,e.a];break;
 case 'acTrip':if(e)e.closed=!e.closed;break;
 case 'acType':if(e)e.xf=!e.xf;break;
 default:return false
 }
 acSave(g);return true
}
function acTrace(){
 const r=S.report?.ac;if(!r)return '';
 const tags=[];
 for(const e of r.edges){
  const pts=e.pts.map(screen),ink=e.issue?'#fd8970':!e.closed?'#c1ccd4':e.id===S.acPick?'white':'#ffce69';
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];if(!a.visible||!b.visible)continue;
   tags.push('<path class="sxUnitPin" data-sd="acSelect" data-val="'+e.id+'" d="M'+a.x+' '+a.y+' L'+b.x+' '+b.y+'" stroke="'+ink+'" stroke-width="'+(e.id===S.acPick?5:3)+'" '+(e.closed?'':'stroke-dasharray="6 4"')+' fill="none" style="pointer-events:stroke"/>')
  }
 }
 for(const n of r.nodes){
  if(!n.pos)continue;
  const p=screen(n.pos);if(!p.inside)continue;
  tags.push('<g class="sxUnitPin" data-sd="acSelect" data-val="'+n.id+'" transform="translate('+p.x+' '+p.y+')"><rect x="-21" y="-11" width="42" height="22" rx="3" fill="#182831" stroke="'+(n.issue?'#ff9170':n.id===S.acPick?'white':'#ffce69')+'"/><text text-anchor="middle" y="4" fill="white">'+(n.unit?'U':'B')+(n.unit||n.id)+'</text></g>')
 }
 return tags.join('')
}
function acDispatch(sim){
 const g=sim.ac;if(!g)return '';
 const roster=g.edges.map(e=>btn('stationBreaker','F'+e.id+' · '+(e.closed?(e.issue?'Trip':fmt(e.meter?.load*100,0)+'%'):'Open'),e.id,
  !e.closed?'sdAccent':e.issue?'sdDanger':'','Switch '+e.a+' → '+e.b+' for this trial',sim.busy)).join('');
 return '<div class="acBreakers">'+label('Station breakers · trial only',fmt(g.loss,3)+' MW loss · '+fmt(g.load,2)+' MW service')+
  '<div>'+roster+'</div>'+(g.issues.length?help(txt(g.issues.slice(0,3).join(' · '))):'')+'</div>'
}
