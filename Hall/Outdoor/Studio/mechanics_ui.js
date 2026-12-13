function openPipeStudy(i){
 const r=routeAt(i),record=solution.runs?.get(i);
 if(!record||!r.run||r.run.hood)return;
 const {bore,outer,od,wall,flow:f,count}=record;
 const info=metalStats(record,r,solution.bill?.items.get(i)?.metres);
 const ring=(d,c)=>'<circle cx="108" cy="105" r="'+(87*d/od)+'" fill="'+c+'"/>';
 const section='<div class="sdGradeValues"><svg viewBox="0 0 216 221" width="204" role="img" aria-label="One barrel cross section">'+
  ring(od,'#9baab2')+ring(Math.max(outer,od*.97),'#c99c60')+ring(outer,'#617f93')+ring(bore,services[record.service][1])+
  '<path d="M'+(108-87*bore/od)+' 105 h'+(174*bore/od)+'" stroke="#163343" stroke-width="2" stroke-dasharray="3 2"/>'+
  '<text x="108" y="95" fill="#0b2233" text-anchor="middle" font-size="14" font-weight="700">'+Math.round(1000*bore)+' mm</text>'+
  '<text x="108" y="214" text-anchor="middle" fill="#d3e2e8">'+count+' × Ø '+fmt(od*1000,1)+' mm OD</text></svg><div style="flex:1">'+
  mk('Wall / barrel',fmt(wall*1000,1)+' mm')+mk('Insulation',record.jacket+' mm')+
  mk('Steel',fmt(info.installed,2)+' t')+mk('Internal volume',fmt(info.volume,2)+' m³')+'</div><div style="flex:1">'+
  mk('Filled line weight',f?fmt(info.weight,2)+' kN/m':'—')+
  mk('Steel per metre',fmt(info.steelMass,1)+' kg/m')+
  mk('Insulation mass',fmt(info.jacketMass,1)+' kg/m')+
  mk('Hoop stress estimate',f?fmt(info.hoop,1)+' MPa':'—')+'</div></div>';
 const rates=loopOptions(r);
 const legs=hardwarePlan(r).straight.sort((a,b)=>b.length-a.length).slice(0,6);
 const movement=f?'<div class="sdGradeValues">'+mk('Installed at',fmt(info.erect,0)+' °C')+mk('Fluid mean',fmt(info.trans,0)+' °C')+
   mk('Free expansion',fmt(info.strain,2)+' mm/m')+mk('Whole line',fmt(info.growth,0)+' mm')+'</div>'+
   legs.map(v=>'<div class="sdLeg">'+mk('At '+units(v.start,1),units(v.length,1))+
    '<span><i style="width:'+100*v.length/legs[0].length+'%"></i></span><b>'+fmt(v.length*info.strain,1)+' mm</b></div>').join(''):
   help('Run a feasible steam cycle to compute the wall temperature and movement.');
 const loop=rates.length?row('<strong>Insert loop</strong>',...rates.map((o,k)=>btn('makeLoop',o.label,k)))+
  help('Creates a pinned U-bend '+units(rates[0].width)+' wide and '+units(rates[0].depth)+' deep on the longest suitable straight. Review the new elbows, clearance and cost.'):
  help('No suitable straight for a loop. Use the Shape tools to make room or draw custom bends.');
 modal(lineName(i)+' · Pipe section & movement',section+movement+'<div style="margin:20px 0">'+loop+'</div>'+
  help('Growth is the free change in developed length. Local movements depend on restraints, guides and anchor positions. The hoop estimate uses differential pressure with thick-cylinder geometry. This is a screening calculation, without a code allowable, fatigue, creep or flexibility analysis.'+
   (info.extrapolated?' Expansion above 304 °C is extrapolated.':'')),lineTitle(i))
}
function makeLoop(k){
 const r=routeAt(line),o=loopOptions(r)[k];
 if(!o)return;
 const work=solution.bill?.total,before=r.len;
 $('sdModal').close();S.selectedPoint=o.idx;S.pipeTab='shape';S.tool='select';S.labels='clash';
 writeSpec(line,d=>{d.via=o.via;d.axis='direct'},'Expansion loop installed. Review clearance.');
 refreshCheck();moveView(o.point,Math.max(16,7*o.depth));
 const changed=routeAt(line);
 const cost=solution.bill?.total-work;
 inform('Loop · '+units(changed.len-before)+' added · '+dollars(cost)+' · '+S.scan.length+' layout issues',S.scan.length?'warn':'');
 syncUI()
}
