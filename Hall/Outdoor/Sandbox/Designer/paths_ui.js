function pathPanel(d){
 const top=list('bench.objective',d.objective||'price',pathGoals)+btn('comparePaths',d.testing?'Checking '+d.testing:'Compare corridors','','sdFull sdAccent','Evaluate cost, loss, length and access for alternative routes',d.busy);
 const rows=(d.alternatives||[]).map((a,j)=>{
  const loss=Number.isFinite(a.dp)?fmt(a.dp,2)+' kPa':'No flow';
  const issues=a.crosses.length?' · '+a.crosses.length+' pull zones':'';
  return btn('candidatePath','<b>'+txt(a.name)+(a.errors?' · check':'')+'</b><small>'+units(a.length,1)+' · '+dollars(a.price)+'</small><small>'+loss+issues+'</small>',j,'hwOption sdFull '+(d.chosenPath===a?'sdOn':''),'Preview this route')
 });
 return section('Compare routes',top+rows.join('')+help(rows.length?'Clear designs rank first. Access favors clear removal zones, reachable fittings and low runs. The best candidate depends on the search area.':'Test alternatives at the current bore and clearance. Select one to preview it before applying.'))
}
function pickAlternative(d,j){
 const a=d.alternatives?.[j];if(!a||d.busy)return;
 d.chosenPath=a;d.changes.clear();d.samples.clear();d.changes.set(d.i,a.spec);d.samples.set(d.i,a.r);
 d.problem='';d.notes=[a.name+' · '+a.crosses.length+' removal conflicts · '+a.difficult+' elevated or buried fittings'];
 benchPropose(d,true);syncUI()
}
async function compareAlternatives(d){
 if(!d||d.busy||d.kind!=='trace')return;
 invalidateBench(d);
 const job=d.request,eligible=routeFamilies(d.i,d);
 d.busy=true;d.testing='1 / '+eligible.length;syncUI();
 const found=[],known=new Set();
 try{
  for(let i=0;i<eligible.length;i++){
   if(S.bench!==d||job!==d.request)return;
   await new Promise(done=>setTimeout(done,10));
   if(S.bench!==d||job!==d.request)return;
   const a=chooseCorridor(d.i,eligible[i]);
   if(a){
    const key=JSON.stringify(a.spec.via);
    if(!known.has(key)){found.push(a);known.add(key)}
   }
   d.testing=(i+1)+' / '+eligible.length;syncUI()
  }
 }catch(e){d.problem='Could not compare this run. Check endpoints and sizing.';console.error('Pipe comparison '+e.message)}
 finally{
  if(S.bench===d&&job===d.request){
   d.busy=false;d.testing='';
   if(found.length){
    d.alternatives=bestPaths(found,d.objective||'price');
    pickAlternative(d,0)
   }else{d.problem||='No corridor found. Reduce the clearance or try drawing.';syncUI()}
  }
 }
}
