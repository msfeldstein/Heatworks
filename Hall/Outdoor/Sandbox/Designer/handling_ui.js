function maintenancePanel(){
 const p=main(),options=model.parts.filter(o=>serviceTypes.includes(o.k));
 if(!inSandbox()||!options.length)return '';
 if(!S.maintenance)return btn('serviceOpen','Maintenance clearances','','sdFull');
 const machine=options.find(o=>o.id===S.maintenance)||options[0];
 const study=serviceStudy(model,machine,solution.paths);
 const risks=options.map(q=>[q,serviceStudy(model,q,solution.paths)]).filter(([,r])=>r.obstructions.length);
 const issue=study.obstructions[0],tone=issue?'sdWarn':'sdPass';
 const g=findGrade(model,machine);
 return section('Maintenance clearances',list('servicePick',machine.id,options.map(q=>[q.id,title(q)]))+
   row(btn('serviceFrame','Frame'),btn('serviceClose','Close'))+
   label(study.label,units(study.len))+
   '<b class="'+tone+'">'+(issue?study.obstructions.length+' obstructions':'No conflicts found')+'</b>'+
   (!study.vertical?row(btn('serviceDir','− End',-1,study.direction===-1?'sdOn':''),btn('serviceDir','+ End',1,study.direction===1?'sdOn':'')):'')+
   study.obstructions.map((t,i)=>btn('serviceVisit',txt(t.note),i,'sdFull')).join('')+
   (g&&study.obstructions.some(x=>x.note==='Retaining wall')?btn('serviceExtend','Extend pit to fit…','','sdFull sdAccent'):'')+
   help('Checks envelopes, pit walls, hall walls and overhead space, and nearby lines in this unit. Assumes local attachments are removed. Review lifting access and supports separately.')+
   label('Review unit',risks.length+' of '+options.length)+
   risks.map(([q,s])=>btn('serviceItem',txt(title(q))+' · '+s.obstructions.length,q.id,'sdFull')).join(''))
}
function serviceCommands(k,v){
 if(!inSandbox())return false;
 const p=find(S.maintenance);
 if(k==='serviceOpen'){
  const q=serviceTypes.includes(main()?.k)?main():model.parts.find(q=>serviceTypes.includes(q.k));
  if(!q)return true;
  S.maintenance=q.id;S.exc=null;S.patch=-1;setTool('select');syncUI();$('sdPage').scrollTop=0;return true
 }
 if(!p)return false;
 const study=()=>serviceStudy(model,p,solution.paths);
 switch(k){
 case 'serviceItem':S.maintenance=+v;syncUI();$('sdPage').scrollTop=0;return serviceCommands('serviceFrame','');
 case 'serviceVisit':moveView(study().obstructions[+v]?.at,17);return true;
 case 'serviceClose':S.maintenance=null;syncUI();return true;
 case 'serviceDir':edit(()=>p.pullSide=+v,'Removal direction chosen.',true);return true;
 case 'serviceFrame':{
  const region=workBounds(p).union(study().box);
  moveView(region.getCenter(new V()),Math.max(15,region.getSize(new V()).length()*1.63));return true
 }
 case 'serviceExtend':{
  const g=findGrade(model,p);if(g)gradeEdit(model.grades.indexOf(g),allowanceForPull(model,g,p));return true
 }
 }
 return false
}
function serviceOverlay(){
 const p=find(S.maintenance);
 if(S.page!=='site'||!p||S.exc||!inSandbox())return '';
 const {box,obstructions,point,label}=serviceStudy(model,p,solution.paths);
 const tint=obstructions.length?'#ff9972':'#7fefc8',a=box.min,b=box.max;
 let svg='';
 const pts=Array.from({length:8},(_,i)=>new V(i&1?a.x:b.x,i&2?a.y:b.y,i&4?a.z:b.z));
 for(const [i,q]of pts.entries())for(const k of [1,2,4])if(i&k){
  svg+=worldLine(q,pts[i-k],'#102531cc',4)+worldLine(q,pts[i-k],tint,1.8,'7 3')
 }
 for(const {at} of obstructions)svg+=marker(at,tint,6);
 return svg+chip(projected(point),label+' · '+(obstructions.length?'Review':'Clear'),tint)
}
