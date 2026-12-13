function sensitivity(b,candidates,mutate,getData){
 if(operator)return [];
 const original=model,last=solution;
 const rows=[];
 try{
  for(const value of candidates){
   model=clone(b);mutate(model,value);
   solution=calculate();
   const ok=solution.solved&&solution.faults.length===0;
   rows.push({value,ok,error:ok?'':solution.faults[0]?.msg||'No feasible cycle',net:ok?s(0):0,
    margin:ok?s(9):null,price:solution.bill?.total,...getData(solution)})
  }
 }finally{
  model=original;solution=calculate();
  if(last?.solved&&!solution.solved)throw Error('The original plant could not be restored.')
 }
 return rows
}
function comparison(title,caption,rows,headers,cells,action,highlight,winner='margin'){
 const feasible=rows.filter(r=>r.ok);
 const best=feasible.reduce((a,b)=>!a||a[winner]<b[winner]?b:a,null);
 const lo=Math.min(...feasible.map(q=>q.net)),high=Math.max(...feasible.map(q=>q.net));
 const head='<div class="sdStudyRow">'+headers.map(x=>'<small>'+x+'</small>').join('')+'</div>';
 const table=rows.map(o=>{
  const values=cells(o),selected=highlight===o.value;
  const pct=high-lo>.0001?((o.net-lo)/(high-lo))*85+15:100;
  const fields=o.ok?values.slice(1).map(x=>'<span>'+x+'</span>').join('')+'<b class="sdMini"><i style="width:'+pct+'%"></i>'+fmt(o.net,2)+'</b>':'<span class="sdBlocked">'+txt(o.error)+'</span>';
  return btn(action,'<b>'+values[0]+'</b>'+fields+'<span>'+(!o.ok?'Blocked':selected?'Current':o===best?'Best':'Use →')+'</span>',o.value,'sdStudyRow '+(selected?'sdCurrent ':'')+(o===best?'sdOn':''),o.ok?'Apply '+values[0]:o.error,!o.ok)
 }).join('');
 modal(title,help(caption)+'<div class="sdStudy">'+head+table+'</div>'+
  help('Select a feasible row to apply it. Best marks the highest annual operating result among the displayed settings. Undo restores the previous design.'),'What-if analysis')
}
function boreStudy(i){
 const r=routeAt(i);if(!r)return;
 const id=r.run.id,sorted=[...new Set(pipeSizes.concat(id))].sort((a,b)=>a-b),j=sorted.indexOf(id);
 const choices=sorted.slice(Math.max(0,j-4),j+5);
 const rows=sensitivity(model,choices,(b,d)=>storeSpec(b,b.links[i],{...(b.pipework?.[lineTag(b.links[i])]||{}),id:d}),m=>{
  const f=m.runs?.get(i)?.flow;
  return {dp:f?.dp,speed:f?.velocity}
 });
 comparison(lineName(i)+' · Bore study','Recalculates the actual route and full plant with '+r.run.count+' parallel run'+(r.run.count>1?'s':'')+'. Capital is the entire yard’s incremental pipe allowance.',rows,
 ['Bore','Speed m/s','Δp kPa','Capital','Result / yr','Net MW','Apply'],
 o=>[o.value+' mm',fmt(o.speed,1),fmt(o.dp*100,2),dollars(o.price),dollars(o.margin*1e6)],'useBore',id)
}
function flowStudy(){
 const p=model.parts.find(p=>p.k==='cond');
 if(!p)return;
 const current=p.flowPct??100;
 const choices=Array.from(new Set([60,70,80,90,100,110,120,130,140,145,current])).sort((a,b)=>a-b);
 const rows=sensitivity(model,choices,(b,v)=>b.parts.find(o=>o.id===p.id).flowPct=v,m=>({
  mw:s(40),shell:s(15),flow:m.shell?.flow,head:m.banks?.get(model.parts.find(q=>q.k==='cw')?.id)?.head}));
 comparison('Circulating water · Flow study','The requested flow changes the coolant temperature rise and minimum backpressure. Higher flow also increases pumping power. Free-running banks may deliver more than requested.',rows,
 ['Demand','Flow m³/s','Head m','Pump MW','kPa(a)','Net MW','Apply'],
 o=>[o.value+'%',fmt(o.flow,2),fmt(o.head,2),fmt(o.mw,3),fmt(o.shell,2)],'useFlow',current)
}
function reviewCommand(k,v){
 const i=+v,d=$('sdModal');
 switch(k){
 case 'closeDialog':d.close();break;
 case 'check':refreshCheck();S.labels='clash';syncUI();break;
 case 'review':openReview(v);break;
 case 'machine':d.close();setPage('parts',false);sdSelect([i]);if(main())aim(main());break;
 case 'showScan':d.close();S.labels='clash';setPage('inspect');break;
 case 'issue':{
  d.close();const o=S.scan[i];if(!o)break;
  if(o.line!=null)sdLine(o.line);else if(o.pid)sdSelect([o.pid]);
  S.focusPoint=o.point;S.labels='clash';
  moveView(o.point,Math.max(15,o.line!=null?routeAt(o.line).diameter*12:24));inform(o.msg,'warn');break
 }
 case 'overlay':{
  const index=modes.findIndex(o=>o[0]===S.labels);
  const m=modes[(index+1)%modes.length];S.labels=m[0];if(S.labels==='clash')refreshCheck();
  inform(m[1]+' overlay');syncUI();break
 }
 case 'grade':gradeSheet(i);break;
 case 'gradeLow':case 'gradePoint':locateGrade(i,k==='gradeLow');break;
 case 'seeBank':{
  const bank=shorePath(find(i));if(inspection)endInspection();
  angle=1.08;elevation=.33;moveView(new V(bank.mouth-6,0,bank.z),50);break
 }
 case 'openLine':sdLine(i);break;
 case 'flowStudy':flowStudy();break;
 case 'useBore':d.close();writeSpec(line,o=>o.id=i,'Bore revised');break;
 case 'useFlow':d.close();edit(()=>model.parts.find(o=>o.k==='cond').flowPct=i,'Cooling flow revised.',true);break;
 default:return false
 }
 return true
}
