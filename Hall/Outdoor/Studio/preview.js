// Show the machines in their proposed positions while a handle is held.
// The engine owns the transient batch. Only a three-number translation
// crosses the game bridge on each pointer move. No edits to the user's
// layout, undo history or save file until the drag is committed.
function startPreview(g){
 if(g.started||live)return;
 g.started=true;
 const nodes=[],affected=[],loose=[],picked=new Set(S.ids);
 if(g.kind==='part')for(const id of picked){
  const o=objects.get(id);if(o?.visible)nodes.push(o)
 }
 for(const group of pipes.children){
  const i=group.userData.index,l=model.links[i];
  if(!l||!group.visible)continue;
  if(g.kind==='via'?i!==line:!picked.has(l[0])&&!picked.has(l[2]))continue;
  affected.push(i);
  if(g.kind==='part'&&picked.has(l[0])&&picked.has(l[2]))nodes.push(group);
  else loose.push(group)
 }
 g.saved={affected,nodes,loose};
 projection.startDrag(nodes);
 for(const o of [...nodes,...loose])o.visible=false;
 g.base={net:solution.solved?s(0):null,cost:solution.bill?.total,len:solution.bill?.metres};
}
function endPreview(g){
 clearTimeout(g?.wake);
 if(!g?.started)return;
 for(const o of [...g.saved.nodes,...g.saved.loose])o.visible=true;
 projection.endDrag();g.started=false;dirty=true
}
function trialModel(g){
 const probe=clone(model);
 if(g.via){
  const spec=probe.pipework[lineTag(probe.links[line])];
  spec.via[S.selectedPoint]=g.via.toArray()
 }else if(!g.move?.inside||!changeLayout(probe,S.ids,rigidMove(main(),g.move.delta),false))return null;
 return probe
}
function sendProposal(g,probe){
 const previous=model,rows=[],outlines=[];
 try{
  model=probe;
  for(const [i,l] of model.links.entries()){
   const moved=g.saved.affected.includes(i);
   const path=moved?route(l):solution.paths?.get(lineTag(l))||route(l);
   const {service,pts,diameter,run}=path;
   if(!run){
    if(moved&&!path.straight)outlines.push({points:pts,color:'#ff8658'});
    continue
   }
   const c=moved?(isCWLine(service)?0xffef94:0xffef95):services[service][2];
   rows.push(c,pts.length,diameter,run.jacket?4:run.spec.finish||0);
   for(const p of pts)rows.push(p.x,p.y,p.z);
   if(moved&&path.flaws?.length)outlines.push({points:pts,color:'#ff8658'})
  }
  projection.proposal(rows);
  g.outlines=outlines
 }finally{model=previous}
}
function predictCost(g,probe){
 if(S.drag!==g||live||!g.started)return;
 const previous=model,base=g.base;
 try{
  model=probe;
  const trial=calculate(),delta=(v,unit,precision=2)=>(v>0?'+':'')+fmt(v,precision)+' '+unit;
  const money=trial.bill?.total-base.cost;
  g.bad=!trial.solved||trial.faults.length>0;
  if(g.bad)g.estimate=trial.faults[0]?.msg||'Incomplete circuit';
  else if(Number.isFinite(money)){
   g.estimate=[delta(trial.bill.metres-base.len,'m',1),(money>0?'+':'')+dollars(money),base.net==null?fmt(s(0))+' MW':delta(s(0)-base.net,'MW',3)].join('  ·  ')
  }
 }finally{
  model=previous;solution=calculate();markLayer()
 }
}
function updatePreview(g){
 if(live||(!g.move&&!g.via))return;
 const key=(g.move?.delta||g.via).toArray().join(',');
 if(key===g.lastKey)return;
 g.lastKey=key;g.estimate=null;clearTimeout(g.wake);
 startPreview(g);
 if(g.move)projection.translate(g.move.delta);
 const probe=trialModel(g);
 if(!probe)return;
 sendProposal(g,probe);
 g.wake=setTimeout(()=>predictCost(g,probe),170)
}
function previewIssues(g){
 let svg='';
 for(const {points,color} of g?.outlines||[]){
  for(let j=1;j<points.length;j++)svg+=worldLine(points[j-1],points[j],color,3,'6 4')
 }
 return svg
}
