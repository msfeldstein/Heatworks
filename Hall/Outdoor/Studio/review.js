const modes=[['none','Solid'],['mass','Mass flow'],['temperature','Temperature'],['pressure','Pressure loss'],['speed','Velocity'],['wall','Heat leak'],['clash','Clearances']];
function displayFlow(f,key){
 if(!f)return '—';
 switch(key){
 case 'temperature':return fmt(f.inlet.t,1)+' °C';
 case 'pressure':return fmt(f.dp*100,2)+' kPa';
 case 'speed':return fmt(f.velocity,1)+' m/s';
 case 'wall':return fmt(f.wall,1)+' kW';
 default:return fmt(f.mass,1)+' kg/s'
 }
}
function dataColor(item,key){
 if(!item?.flow)return '#90a4af';
 const f=item.flow,val={temperature:f.inlet.t/550,pressure:f.dp/1.1,speed:f.velocity/(item.hood?180:['tap','steam'].includes(item.service)?70:4),wall:f.wall/30,mass:f.mass/Math.max(1,s(4))}[key]||0;
 const colors=['#70baff','#56ddd0','#b9ea99','#ffd377','#ff9375','#ff716e'];
 return colors[Math.max(0,Math.min(colors.length-1,Math.floor(val*5)))]
}
function dataOverlay(){
 if(!S.labels||S.labels==='none')return '';
 let svg='';
 const boxes=[];
 const bubble=(pt,text,color,i,k='pickLine')=>{
  const pos=screen(pt);if(!pos.inside)return;
  const w=text.length*6.9+16;
  const x=clamp(pos.x,w/2+12,lastWidth-w/2-78),y=clamp(pos.y-18,109,lastHeight-143);
  for(const d of [0,26,-26,52,-52,78,-78,104,-104,130,-130]){
   if(y+d<95||y+d>lastHeight-125||boxes.some(b=>Math.abs(b.x-x)<(w+b.w)/2+3&&Math.abs(b.y-y-d)<25))continue;
   boxes.push({x,y:y+d,w});
   svg+='<g class="sdGrip" data-sd="'+k+'" data-val="'+i+'">'+pixelLine([pos.x,pos.y],[x,y+d],color,1.3)+marker(pt,color,3)+chip([x,y+d],text,color,0)+'</g>';break
  }
 };
 if(S.labels==='clash'){
  S.scan.forEach((o,i)=>bubble(o.point,(i+1)+' · '+({stand:'Support',line:'Overlap',fit:'Fitting',part:'Envelope',bend:'Bend',edge:'Site edge',service:'Access'})[o.kind],o.severe?'#ff9c84':'#ffd892',i,'issue'));
  if(S.focusPoint)svg+=marker(S.focusPoint,'#ff7654',10);
  return svg
 }
 const entries=[...(solution.runs?.values()||[])];
 if(line>=0)entries.sort((a,b)=>(b.i===line)-(a.i===line));
 for(const item of entries){
  const r=routeAt(item.i),color=dataColor(item,S.labels);
  if(!r||!item.flow)continue;
  for(let j=1;j<r.pts.length;j++)svg+=worldLine(r.pts[j-1],r.pts[j],color,2.4);
  if(S.labels==='wall'&&!item.flow.wall)continue;
  const mid=pointAlong(r,.51);
  bubble(mid.p,lineName(item.i)+'  '+displayFlow(item.flow,S.labels),color,item.i)
 }
 return svg
}
function shellInspector(p){
 const a=solution.shell;
 let html=cap('Heat exchanger')+num('Area %','areaPct',p.areaPct??100,65,200)+num('Cleanliness %','cleanPct',p.cleanPct??90,50,100);
 const sink=model.parts.find(q=>coolers.includes(q.k));
 if(sink&&['wet','hybrid'].includes(sink.k))html+=num('CW demand %','flowPct',p.flowPct??100,60,145)+num('Concentration','cycles',p.cycles??4,2,8)+
  '<label>Tower approach K<input type="number" data-sdfield="approach" value="'+((p.approach10??60)/10)+'" min="3" max="12" step="0.1" required></label>';
 if(!a||!solution.solved)return html+help('Complete the cycle to inspect condenser performance.');
 return html+pair('Backpressure',fmt(s(15),2)+' kPa(a)')+pair('Min. feasible',fmt(a.limit,2)+' kPa(a)')+
 pair('Surface',fmt(a.area,0)+' m²')+pair('UA',fmt(a.ua,2)+' MW/K')+
 pair('Terminal difference',fmt(a.approachOut,2)+' K')+pair('Extra capital',dollars(a.cost))+
 btn('review','Thermal balance','hx','sdFull sdAccent')+
 (a.wet?btn('flowStudy','Compare cooling flows','','sdFull'):'')
}
function pipeInspector(i,r){
 if(!r.run||r.service==='air')return '';
 const row=solution.runs?.get(i),f=row?.flow,quote=solution.bill?.items.get(i);
 const info=cap('Built specification')+pair('Inside Ø',(r.run.count>1?r.run.count+' × ':'')+r.run.id+' mm')+
 pair('Insulation',r.run.jacket+' mm')+pair('Elbow equivalents',fmt(r.turns,1))+
 (quote?pair('Pipe supports',quote.stands+' · '+dollars(quote.rack))+pair('Installed allowance',dollars(quote.total)):'')+btn('openLine','Edit pipe in 3D',i,'sdFull sdAccent');
 if(!f)return info;
 const vapor=['steam','tap'].includes(row.service);
 return info+cap('Hydraulics')+pair('Speed',displayFlow(f,'speed'))+pair('Dynamic loss',displayFlow(f,'pressure'))+
 pair('Straight / fittings',fmt(f.pipe,2)+' / '+fmt(f.minor,2)+' m')+pair('Height change',units(r.pts.at(-1).y-r.pts[0].y))+
 pair('Reynolds',f.re.toExponential(2))+pair('Darcy f',fmt(f.factor,5))+
 (!row.hood?pair('Free movement',fmt(metalStats(row,r).growth,1)+' mm')+btn('metal','Growth & wall section',i,'sdFull'):'')+
 (row.grade?pair('Min. vapor margin',units(row.grade.low.margin))+btn('grade','View head profile',i,'sdFull '+(row.grade.low.margin<=0?'sdDanger':'sdAccent')):'')+
 (vapor?pair('Upstream',fmt(f.inlet.p,3)+' bar(a)')+pair('Downstream',fmt(row.hood?s(15)/100:f.outlet.p,3)+' bar(a)'):'')+
 (f.wall?cap('Heat transfer')+pair('Wall loss',displayFlow(f,'wall'))+pair('In / out °C',fmt(f.inlet.t,1)+' / '+fmt(f.outlet.t,1))+
 pair('Skin estimate',fmt(f.surface,1)+' °C'):'')+
 ((solution.warnings||[]).filter(w=>w.line===i).map(w=>'<p class="sdWarn">'+txt(w.msg)+'</p>').join(''))
}
function refreshCheck(){
 S.scan=routeClearances(solution.paths);
 S.scanRev=revision;S.scanModel=model;S.focusPoint=null
}
function scanIssues(items=S.scan){
 if(!items.length)return help('No envelope conflicts in the current selection.');
 return items.map(a=>btn('issue',txt(a.msg),S.scan.indexOf(a),'sdIssue '+(a.severe?'sdDanger':''))).join('')
}
function reviewPage(){
 if(S.scanRev!==revision||S.scanModel!==model)refreshCheck();
 const alerts=solution.faults||[],warn=solution.warnings||[];
 const jump=a=>a.line!=null?btn('pickLine',txt(a.msg),a.line,'sdIssue'):a.id?btn('machine',txt(a.msg),a.id,'sdIssue'):help(txt(a.msg));
 return section('Live overlay',list('labels',S.labels,modes)+help('Select a marker to follow its line. Values reflect the current operating point.'))+
  section('Engineering',btn('annual','Annual comparison','','sdFull')+btn('envelope','Operating range','','sdFull sdAccent')+((r=>r?btn('grade','Hydraulic profiles',r.i,'sdFull'):'')([...(solution.runs?.values()||[])].find(r=>r.grade?.role==='suction'&&r.service==='cool')))+btn('review','Energy & auxiliary loads','power','sdFull')+btn('review','Condenser performance','hx','sdFull')+
   btn('review','Line schedule','lines','sdFull')+btn('review','Quantities & cost','cost','sdFull'))+
  section('Startup · '+alerts.length,(alerts.length?alerts.map(jump).join(''):help('All startup checks passed.')))+
  section('Clearance · '+S.scan.length,row(btn('check','Scan'),btn('review','Review','clash'))+scanIssues(S.scan.slice(0,4)))+
  (warn.length?section('Operating advice',warn.slice(0,10).map(jump).join('')):'')
}
function panelSummary(){
 if(!solution.solved)return '';
 return cap('Engineering check')+pair('Balance residual',Math.abs(s(86)).toExponential(1)+' MW')+
 pair('Heat lost to air',fmt(solution.pipeHeat*1000,1)+' kW')+pair('Condenser',fmt(s(15),2)+' kPa(a)')+
 btn('review','Energy and loads →','power','sdFull')+btn('review','Review clearances','clash','sdFull')
}
function modal(title,body,context='Engineering'){
 const d=$('sdModal');
 d.innerHTML='<div class="sdModalHead"><div><small>'+context+'</small><h2>'+txt(title)+'</h2></div>'+btn('closeDialog',icon('x'),'','','Close')+'</div><div class="sdModalBody">'+body+'</div>';
 if(!d.open)d.showModal()
}
function energySheet(){
 const rows=[['Cycle pumps',42],['Circulating pumps',40],['Cooling fans',41],['Fuel handling',43],['Draft fans',44],['Emissions',45],['Site services',46],['Transformer',47]];
 const shaft=s(23)+s(24)+s(25),thermal=solution.pipeHeat;
 const output=s(3),input=s(57),steamHeat=s(58),scale=100/input;
 const terms=[['Net electricity',s(0),'#72e4bd'],['House loads',s(14),'#ffc75f'],['Useful heat',s(78),'#ceadfd'],['Condenser',s(5),'#63b0f3'],['Other losses',input-output-s(78)-s(5),'#657d8f']];
 const check=s(58)+s(42)*.96-shaft-s(5)-s(78)-thermal;
 return '<div class="sdBar">'+terms.map(([k,v,c])=>'<i title="'+k+'" style="width:'+Math.max(0,v*scale)+'%;background:'+c+'"></i>').join('')+'</div>'+
 row(...terms.map(([k,v,c])=>'<div><small>'+k+'</small><strong style="color:'+c+'">'+fmt(v,2)+'</strong></div>'))+
 '<div class="sdColumns"><div>'+label('Steam circuit','MW')+mk('Heat to working fluid',fmt(steamHeat,3))+mk('Pump work to fluid',fmt(s(42)*.96,3))+
 mk('Turbine shaft output',fmt(shaft,3))+mk('Line heat loss',fmt(thermal,4))+mk('Condenser duty',fmt(s(5),3))+mk('Process extraction',fmt(s(78),3))+
 mk('Unaccounted',Math.abs(check).toExponential(2),Math.abs(check)<1e-6?'sdPass':'sdWarn')+
 label('Station','MW')+mk('Total input',fmt(input,3))+mk('Gas turbine output',fmt(s(59),3))+
 mk('Steam generator loss',fmt(shaft+s(59)-s(3),3))+mk('Gross electricity',fmt(s(3),3))+mk('Net export',fmt(s(0),3),'sdPass')+'</div>'+
 '<div>'+label('Electrical demand','MW')+rows.map(([k,j])=>mk(k,fmt(s(j),3))).join('')+
 mk('Total house load',fmt(s(14),3))+mk('Share of gross',fmt(100*s(14)/s(3),2)+'%')+
 label('Model')+mk('Network iterations',solution.iterations)+mk('Final relative change',solution.residual?.toExponential(1))+
 help('Pump work entering the fluid excludes motor losses. Electrical demand includes the motors. The steam balance includes wall heat separately.')+'</div></div>'
}
function shellSheet(){
 const a=solution.shell;if(!a?.C)return help('Choose a working condenser.');
 const cond=model.parts.find(p=>p.k==='cond');
 return '<div class="sdColumns"><div>'+label('Heat transfer')+
 mk('Condensing duty',fmt(a.duty,2)+' MW')+mk('Effective area',fmt(a.area,0)+' m²')+mk('Conductance UA',fmt(a.ua,2)+' MW/K')+
 mk('Capacity rate',fmt(a.C,2)+' MW/K')+mk('NTU',fmt(a.ua/a.C,3))+mk('Effectiveness',fmt(a.epsilon*100,2)+'%')+
 mk('Log mean ΔT',fmt(a.lmtd,2)+' K')+
 mk('Calculated limit',fmt(a.limit,2)+' kPa(a)')+mk('Operating point',fmt(s(15),2)+' kPa(a)')+
 mk('Saturation',fmt(a.saturation,2)+' °C')+mk('Terminal difference',fmt(a.approachOut,2)+' K')+'</div>'+
 '<div>'+label(a.air?'Air side':a.river?'Intake and outfall':'Cooling circuit')+
 mk('Inlet / outlet',fmt(a.entering,1)+' / '+fmt(a.outlet,1)+' °C')+
 (!a.air?mk('Water flow',fmt(a.flow,2)+' m³/s'):'')+
 (a.wet?mk('Evaporation',fmt(s(20),1)+' m³/h')+mk('Blowdown',fmt(a.blowdown,1)+' m³/h')+mk('Makeup',fmt(s(51),1)+' m³/h'):'')+
 mk('Pump input',fmt(s(40),2)+' MW')+mk('Fans',fmt(s(41),2)+' MW')+mk('Surface addition',dollars(a.cost))+
 help('Constant condensing temperature. Automatic control uses a 5 kPa floor and a 50 kPa ceiling. Hybrid cooling combines a wet fraction with an equivalent dry section. The air-side coefficient is an estimate.')+
 btn('machine','Select condenser →',cond.id,'sdFull sdAccent')+(a.wet?btn('flowStudy','Compare flow settings','','sdFull'):'')+'</div></div>'
}
function scheduleSheet(cost){
 const rows=[];
 for(const [i,l] of model.links.entries()){
  if(isShaft(l))continue;
  const r=routeAt(i),row=solution.runs?.get(i),quote=solution.bill?.items.get(i),f=row?.flow;
  const v=cost?[units(quote?.metres??r.len,1),dollars(quote?.straight),dollars(quote?.bends),dollars(quote?.cladding),dollars((quote?.fittings||0)+(quote?.rack||0)),dollars(quote?.total)]:
   [r.run.count+' × '+r.run.id,fmt(f?.mass,1),fmt(f?.inlet.t,1),fmt(f?.velocity,1),fmt(f?.dp*100,2),fmt(f?.wall,1)];
  rows.push(btn('pickLine','<b>'+lineName(i)+'</b><span>'+lineTitle(i)+'</span>'+v.map(x=>'<span>'+x+'</span>').join(''),i,'sdTableRow',lineTitle(i)))
 }
 const headers=['Line','Service',...(cost?['Installed','Pipe','Bends','Lagging','Fit + rack','Gross']:['Bore mm','kg/s','Inlet °C','m/s','Δp kPa','Loss kW'])];
 return '<div class="sdTable"><div class="sdTableRow">'+headers.map(a=>'<small>'+a+'</small>').join('')+'</div>'+rows.join('')+'</div>'+
 (cost&&solution.bill?'<div class="sdColumns"><div>'+mk('Route cost',dollars(solution.bill.market))+mk('Site works',dollars(solution.bill.civil))+mk('Included allowance',dollars(solution.bill.covered))+'</div>'+
 '<div>'+mk('Extra installed capital',dollars(solution.bill.total))+mk('Inspection & upkeep / yr',dollars(solution.pipeOM*1e6))+'</div></div>'+
 help('Shared steam runs count once. Unit rates and the initial $1.43M allowance are game estimates. Fittings are incremental.'):help('Pressure loss includes wall friction and local fittings. Gaps in the data indicate an incomplete circuit or a line outside the heat balance.'))
}
function openReview(tab,i=-1){
 if(tab==='clash'){
  refreshCheck();const issues=i<0?S.scan:S.scan.filter(q=>q.line===i||q.other===i);
  modal('Clearance review',help('The review tests pipe envelopes, equipment bounds, local elbows, fittings and the condenser tube-pull path. Shared headers can overlap. These are advisory layout checks.')+
   scanIssues(issues)+btn('showScan','Show on plant','','sdFull sdAccent'),'Constructability · '+issues.length+' items');return
 }
 const nav=row(...[['power','Energy'],['hx','Condenser'],['lines','Lines'],['cost','Cost']].map(([k,v])=>btn('review',v,k,tab===k?'sdOn':'')));
 const body=['lines','cost'].includes(tab)?scheduleSheet(tab==='cost'):!solution.solved?help(solution.faults[0]?.msg?txt(solution.faults[0].msg):'Solve the plant first.'):tab==='hx'?shellSheet():energySheet();
 modal(({power:'Energy balance',hx:'Condenser performance',lines:'Line schedule',cost:'Installed quantities'})[tab],nav+body,txt(model.name)+' · '+(solution.faults.length?'Check design':'Calculated'))
}

function bankInspector(p){
 const shore=shorePath(p);
 return cap('Off-site works')+pair('Bank conduits',units(shore.total,1))+
  pair('Intake / outfall',units(shore.each,1)+' each')+
  (solution.solved?pair('Withdrawal',fmt(s(29),2)+' m³/s')+pair('River return',fmt(s(28),2)+' °C')+
  pair('Source works',dollars(s(35)*1e6)):'')+
  help('A buried pair connects this station to the river. Distance changes the source allowance and pumping head.')+
  btn('seeBank','View river structures',p.id,'sdFull')
}
