const utilityNames={tower:'Basin',return:'Condenser',tank:'Reservoir',user:'Service',tee:'Tee',wye:'Wye',header:'Manifold'};
const utilityLabel=n=>n.id+' · '+utilityNames[n.kind]+(n.unit?' U'+n.unit:'');
function utilitySketch(h,r){
 const group=[[],[],[]],points=new Map(),w=272;
 for(const n of h.nodes)group[n.kind==='tower'||n.kind==='tank'?0:n.kind==='return'||n.kind==='user'?2:1].push(n);
 const height=Math.max(96,Math.max(...group.map(g=>g.length))*47+10);
 group.forEach((g,i)=>g.forEach((n,j)=>points.set(n.id,[33+i*103,height*(j+.5)/g.length])));
 const line=h.lines.map(e=>{
  const a=points.get(e.a),b=points.get(e.b),entry=r.routes.find(t=>t.id===e.id);
  const ink=e.id===S.tie?'#f6db82':entry?.issue?'#ed8d78':!e.open?'#5e737b':'#54ccb9';
  const t=(a[0]+b[0])/2+(a[0]===b[0]?24:0);
  return '<g data-sd="cwPick" data-val="'+e.id+'"><title>Pair '+e.id+'</title><path d="M'+a.join(' ')+' H'+t+' V'+b[1]+' H'+b[0]+'" fill="none" stroke="'+ink+'" stroke-width="'+(e.id===S.tie?4:2)+'" '+(!e.open?'stroke-dasharray="4 4"':'')+'/></g>'
 }).join('');
 const symbols=h.nodes.map(n=>{
  const [x,y]=points.get(n.id),selected=n.id===S.tie,ink=selected?'#ffd389':r.ports.find(t=>t.id===n.id)?.issue?'#e39780':'#95cad6';
  return '<g transform="translate('+x+' '+y+')" data-sd="cwPick" data-val="'+n.id+'"><rect x="-30" y="-17" width="60" height="34" rx="5" fill="#112a37" stroke="'+ink+'"/><text text-anchor="middle" fill="'+ink+'" font-size="10" y="-3">'+(n.kind==='return'?'Cond.':utilityNames[n.kind])+'</text><text text-anchor="middle" fill="white" y="11" font-size="11">'+(n.unit?'U'+n.unit+' · ':'')+n.id+'</text></g>'
 }).join('');
 return '<div class="cwLayout"><svg viewBox="0 0 '+w+' '+height+'">'+line+symbols+'</svg></div>'
}
function headerPanel(){
 const {network:r,rows,totals:t}=stationForecast(),h=model.headers;
 const back=row(btn('cwExit','‹ Units'),btn('campusFit','Frame site'));
 const note=help('Paired cold and warm branches connect wet tower basins to condenser loops. Extra transfer pumps serve the station. Test plant keeps its isolated local loop.');
 if(!h)return back+label('Cooling network')+note+row(btn('cwAuto','Connect wet units','','sdAccent'),btn('cwBlank','Draw my own'));
 const menu=h.nodes.map(n=>[n.id,utilityLabel(n)]),all=menu.concat(h.lines.map(e=>[e.id,e.id+' · Pair '+e.a+' → '+e.b]));
 const first=all.some(([i])=>i===S.tie)?S.tie:all[0]?.[0];
 const n=h.nodes.find(t=>t.id===first),e=h.lines.find(t=>t.id===first),o=n||e;
 const f=(key,title,lo,hi,step='any',value=o[key])=>'<div class="cwField">'+field('cw.'+key,value,title,lo,hi,step)+'</div>';
 const info=r.ports.find(t=>t.id===first)||r.routes.find(t=>t.id===first),m=info?.reading;
 let body='';
 if(n){
  body=(m?mk('Available Δp',fmt(m.p-101.325,1)+' kPa')+mk('Inflow / draw',fmt(m.external/997,3)+' m³/s')+mk('Inlet water',fmt(m.h/4.18,1)+' °C'):'')+
   (n.unit?help('Follows unit '+n.unit+' · equipment '+n.part):row(f('x','East m',estate.west,estate.east),f('z','South m',estate.north,estate.south),f('y','Level m',-18,100)))+
   (['tower','tank','user'].includes(n.kind)?f('capacity',n.kind==='user'?'Demand m³/s':'Limit m³/s',0,500):'')+
   (n.kind==='tank'?f('temp','Water °C',0,90):'')+
   (['tank','tower','return','user'].includes(n.kind)?f('pressure',n.kind==='return'||n.kind==='user'?'Required kPa abs':'Supply kPa abs',1,5000):'')+
   (h.nodes.length>1?label('From '+utilityLabel(n)+' to')+list('cw.to',S.cwTo,menu.filter(([i])=>i!==n.id))+row(btn('cwLink','Add pair'),btn('cwPump','With pump')):'')
 }else if(e){
  body=row(btn('cwPick','From '+e.a,e.a),btn('cwPick','To '+e.b,e.b),btn('cwSwap','Reverse'))+
   (m?mk('Flow',fmt(m.m/997,3)+' m³/s')+mk('Velocity',fmt(m.u,2)+' m/s')+mk('Pair loss',fmt(m.drop,1)+' kPa')+mk('Power',fmt(m.work/1000,3)+' MW'):'')+
   mk('Combined run',fmt(info.length,1)+' m')+mk('Allowance',dollars(info.amount))+
   row(btn('cwValve',e.open?'Isolate':'Reopen','',e.open?'':'sdDanger'),btn('cwCheck',e.check?'Check valve':'Two-way','',e.check?'sdOn':''))+
   row(f('mm','Bore mm',50,7500),f('n','Parallel',1,24,1),f('level','Route Y m',-18,120))+
   row(f('open','Open 0–1',0,1),f('k','Minor K',0,500))+
   row(f('head','Shutoff kPa',0,3000),f('ref','Rated kg/s',1,500000),f('eta','Efficiency',.1,1))+
   help('A positive shutoff head adds a forward pump. Head drops 24% at rated flow.')
 }
 const ties=[];
 for(const {id,unit} of rows)for(const p of unit.parts){
  const kind=p.k==='wet'?'tower':p.k==='cond'?'return':'';
  if(kind&&!h.nodes.some(t=>t.kind===kind&&t.unit===id&&t.part===p.id))ties.push([kind+'.'+id+'.'+p.id,'U'+id+' · '+utilityNames[kind]+' '+p.id])
 }
 return back+label('Cooling network',r.ok?r.standby?'Idle':'Balanced':'Check system')+
   mk('Station export',fmt(t.net,2)+' MW','sdPass')+mk('Transfer',fmt(r.pump,2)+' MW')+
   (r.demand?mk('Throughput',fmt(r.demand,2)+' m³/s')+mk('Supply → return',fmt(r.cold,1)+' → '+fmt(r.warm,1)+' °C'):'')+
   (r.issues.length?help(txt(r.issues.slice(0,3).join(' · '))):'')+
   utilitySketch(h,r)+
   (o?list('cw.pick',first,all)+row(btn('cwAim','Locate'),btn('cwRemove','Remove','','sdDanger'))+body:'')+
   section('Add at camera target',list('cw.new',S.cwKind||'header',Object.entries(utilityNames).slice(2).concat(ties))+btn('cwAdd','Add node','','sdFull'))+
   section('Cost allowance',mk('Installed',dollars(r.cost))+mk('Fixed service / yr',dollars(r.cost*.015))+help('Screening estimates. Service uses 1.5% of installed cost per year.'))+
   note+row(btn('cwAuto','Rebuild layout'),btn('cwDelete','Remove circuit','','sdDanger'))
}
function saveHeader(h,msg){
 if(!validHeader(h)){inform('Check positions, endpoints and station limits.','warn');return}
 edit(()=>{if(h)model.headers=h;else delete model.headers},msg,true)
}
function headerField(key,v){
 if(!inSandbox()||!model.headers)return;
 if(key==='pick'){headerCommand('cwPick',v);return}
 if(key==='new'){S.cwKind=v;return}
 if(key==='to'){S.cwTo=+v;return}
 const h=clone(model.headers),o=[...h.nodes,...h.lines].find(t=>t.id===S.tie)||h.nodes[0];
 if(!o||!Object.hasOwn(o,key)||!Number.isFinite(+v))return;
 o[key]=+v;saveHeader(h,'Transfer network recalculated')
}
function headerCommand(k,v){
 if(!k.startsWith('cw'))return false;
 const h=clone(model.headers||{next:1,nodes:[],lines:[]}),r=stationForecast().network;
 const n=h.nodes.find(t=>t.id===S.tie)||(!h.lines.some(e=>e.id===S.tie)?h.nodes[0]:null);
 const e=h.lines.find(t=>t.id===S.tie);
 switch(k){
 case 'cwPanel':S.cwPage=true;S.tie=h.nodes[0]?.id;setPage('units');return true;
 case 'cwExit':S.cwPage=false;setPage('units');return true;
 case 'cwPick':S.tie=+v;markLayer();syncUI();return true;
 case 'cwBlank':break;
 case 'cwDelete':S.tie=0;saveHeader(undefined,'Local cooling restored');return true;
 case 'cwAuto':{
  const auto=utilityReady(model);
  if(!auto.nodes.length){inform('First build a working wet-cooled unit.','warn');return true}
  S.tie=auto.nodes.at(-1).id;saveHeader(auto,'Connected wet cooling loops');return true
 }
 case 'cwAim':{
  const pt=n?r?.ports.find(t=>t.id===n.id)?.pos:r?.routes.find(t=>t.id===e?.id)?.cold[1];
  if(pt){center.copy(pt);if(n&&!n.unit)center.z+=5;range=85;applyCamera();markLayer()}else inform('Tie no longer has a 3D position.','warn');
  return true
 }
 case 'cwAdd':{
  const [kind,unit,part]=root.querySelector('[data-sdfield="cw.new"]').value.split('.');
  const add=utilityNode(h,kind,clamp(Math.round(center.x),estate.west,estate.east),clamp(Math.round(center.z),estate.north,estate.south));
  if(unit){
   const item=unitEntries(model).find(row=>row.id===+unit),rated=utilityRating(item.unit);
   Object.assign(add,{unit:+unit,part:+part,capacity:Math.min(500,(rated?.flow||1)*1.03),temp:rated?.temp??23})
  }
  S.tie=add.id;S.cwKind='header';break
 }
 case 'cwRemove':{
  const id=n?.id||e?.id;
  h.nodes=h.nodes.filter(t=>t.id!==id);h.lines=h.lines.filter(t=>t.id!==id&&t.a!==id&&t.b!==id);
  S.tie=h.nodes[0]?.id;break
 }
 case 'cwValve':if(e)e.open=e.open?0:1;break;
 case 'cwCheck':if(e)e.check=!e.check;break;
 case 'cwSwap':if(e)[e.a,e.b]=[e.b,e.a];break;
 case 'cwLink':case 'cwPump':{
  const dest=h.nodes.find(t=>t.id===+root.querySelector('[data-sdfield="cw.to"]').value);
  if(!n||!dest)return true;
  S.tie=utilityLink(h,n,dest,n.unit?n.capacity:dest.capacity,k==='cwPump').id;break
 }
 default:return false
 }
 saveHeader(h,'Cooling network updated · Ctrl + Z to undo');return true
}

function utilityTrace(){
 const r=S.report?.network;
 if(!r)return '';
 const shapes=[],labels=[];
 for(const e of r.routes){
  const selected=S.tie===e.id;
  for(const hot of [0,1]){
   const ink=e.issue?'#ff917b':!e.open?'#a9b5be':hot?'#ffc477':'#6decff';
   const pts=(hot?e.warm:e.cold).map(screen);
   for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];if(!a.visible||!b.visible)continue;
    shapes.push('<path class="sxUnitPin" data-sd="cwPick" data-val="'+e.id+'" d="M'+a.x+' '+a.y+' L'+b.x+' '+b.y+'" fill="none" style="pointer-events:stroke" stroke="'+ink+'" opacity="'+(selected?1:.7)+'" stroke-width="'+(selected?4:2)+'" '+(e.open?'':'stroke-dasharray="5 4"')+'/>')
   }
  }
 }
 for(const n of r.ports){
  if(!n.pos)continue;
  const p=screen(n.pos);if(!p.inside)continue;
  labels.push('<g class="sxUnitPin" data-sd="cwPick" data-val="'+n.id+'" transform="translate('+p.x+' '+p.y+')"><circle r="12" stroke="'+(n.issue?'#ff876a':S.tie===n.id?'#ffe07e':'#79cdde')+'" stroke-width="2" fill="#112a37"/><text font-size="12" y="4" fill="white" text-anchor="middle">'+n.id+'</text></g>')
 }
 return shapes.join('')+labels.join('')
}
