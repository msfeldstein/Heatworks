// This project is a temporary set of pipe edits. Keep the embedded solver,
// inspector and on-disk model on the installed design until Apply.
function startBench(kind){
 if(!inSandbox()||S.drag||carry)return;
 if(S.stamp)stopStamp();
 if(S.bench)endBench();
 const batches=kind==='batch',r=batches?null:routeAt(line);
 if(!batches&&(!r?.run||r.run.hood||r.service==='air'))return;
 if(walking)walkMode(false);
 if(live){live=false;drawPlant();display()}
 setTool('select');
 const level=batches?6:Math.ceil(Math.max(r.pts[0].y,r.pts.at(-1).y)+Math.max(2,r.diameter*2));
 const d=S.bench={
  kind,i:line,r,strokes:[],cursor:null,undo:[],turn:'xyz',rule:'short',level:clamp(level,-18,150),
  clearance:.25,ceiling:150,changes:new Map(),samples:new Map(),tasks:[],chosen:new Set(),notes:[],
  summary:null,blocked:false,issues:[],base:{cost:solution.bill?.total,net:solution.solved?s(0):null},
  mode:'lines',request:0,initial:JSON.stringify(model)
 };
 if(batches){
  d.i=-1;d.mode='repair';
  const hits=routeClearances(solution.paths);
  for(let i=0;i<model.links.length;i++){
   const p=routeAt(i);if(!p?.run||p.run.hood||p.service==='air')continue;
   const touched=hits.filter(h=>h.line===i||h.other===i);
   d.tasks.push({i,p,touched});
   if(touched.length)d.chosen.add(i)
  }
 }
 d.saved={affected:[]};
 S.tool='select';S.page='lines';panel='';S.ids=[];S.probe=null;
 display();$('sdPage').scrollTop=0;
 if(kind==='trace')retrace(d);
 else if(!batches)updateSketch(d)
}
function endBench(){
 const d=S.bench;if(!d)return;
 clearTimeout(d.clock);S.bench=null;d.request++;
 projection.endDrag();redraw()
}
function stopBench(){
 const prior=S.bench;endBench();
 if(prior?.r&&model.links[prior.i])sdLine(prior.i);else syncUI()
}
function benchDesign(d){
 const b=clone(model);
 for(const [i,spec] of d.changes)storeSpec(b,b.links[i],clone(spec));
 return b
}
function benchPropose(d,immediate=false){
 clearTimeout(d.clock);
 const probe=benchDesign(d);
 d.summary=null;d.issues=[];d.blocked=false;
 d.saved.affected=[...d.changes.keys()];
 sendProposal(d,probe);markLayer();
 if(!d.changes.size){syncBenchStatus();return}
 const perform=()=>{
  if(d!==S.bench)return;
  const previous=model;
  try{
   model=probe;
   const result=calculate();
   const newCost=result.bill?.total,newNet=result.solved?s(0):NaN;
   const checks=routeClearances(result.paths).filter(o=>d.changes.has(o.line)||d.changes.has(o.other));
   const rows=[...d.changes.keys()].map(i=>{
    const r=result.runs?.get(i),actual=result.paths?.get(lineTag(model.links[i]))||route(model.links[i]);
    return {i,actual,loss:r?.flow?.dp*100,len:actual.len,check:checks.find(c=>c.line===i||c.other===i)}
   });
   d.summary={net:newNet,delta:d.base.net==null?NaN:newNet-d.base.net,quote:newCost-d.base.cost,checks,rows,fault:result.faults[0]?.msg};
   d.issues=checks;
   d.blocked=!!(result.faults.length||!result.solved||checks.length);
   for(const item of rows)d.samples.set(item.i,item.actual)
  }finally{model=previous;solution=calculate()}
  syncBenchStatus();markLayer()
 };
 if(immediate)perform();else d.clock=setTimeout(perform,155)
}
function benchStats(d){
 if(d.busy)return help('Searching line '+d.at+' of '+d.chosen.size+'…');
 if(!d.summary)return d.problem?'<div class="sdWarn">'+txt(d.problem)+'</div>':help(d.changes.size?'Checking clearances and solving…':'Waiting for a proposed path.');
 const t=d.summary,delta=(x,unit,n=2)=>(x>0?'+':'')+fmt(x,n)+unit;
 const status=t.fault||t.checks[0]?.msg;
 return label('Trial',d.changes.size+' lines')+
  mk('Net output',fmt(t.net,3)+' MW')+
  (Number.isFinite(t.delta)?mk('Export Δ',delta(t.delta,' MW',3)):'')+
  mk('Pipe capital Δ',(t.quote>0?'+':'')+dollars(t.quote))+
  (t.rows.length===1?mk('Pressure loss',fmt(t.rows[0].loss,2)+' kPa')+mk('Length',units(t.rows[0].len)):'')+
  '<span class="'+(status?'sdWarn':'sdPass')+'">'+(status?txt(status):'Clear at screening tolerance')+'</span>'+
  (d.notes.length?help(txt(d.notes.join(' · '))):'')
}
function syncBenchStatus(){
 const d=S.bench,status=$('sxResult');
 if(!d||!status)return;
 status.innerHTML=benchStats(d);
 const button=root.querySelector('[data-sd="benchApply"]');
 if(button)button.disabled=!!(d.busy||!d.changes.size||!d.summary)
}
function benchPanel(){
 const d=S.bench,batch=d.kind==='batch',free=d.kind==='sketch';
 const heading=batch?'Route a set':free?'Draw path':'Find path';
 const tools=label(heading,batch?d.chosen.size+' chosen':lineName(d.i))+
  row(btn('benchApply','Apply','','sdAccent sdGrow','Apply all changes',!!(d.busy||!d.summary||!d.changes.size)),btn('benchExit','Cancel'))+
  '<div class="sdSection" id="sxResult">'+benchStats(d)+'</div>';
 const elevation=field('bench.level',d.level,'Level · m',-18,150,.01);
 const levelInput=elevation+row(btn('benchLift','− 1 m',-1),btn('benchLift','+ 1 m',1),btn('benchLevel','Pick Y','',d.pickY?'sdOn':''));
 if(free){
  return tools+
   section('Work plane',levelInput+
    list('bench.turn',d.turn,[['xyz','X then Z'],['zyx','Z then X'],['direct','Direct · allow slope']])+
    row(btn('benchTop','Plan'),btn('benchIso','3D'),btn('benchFrame','Frame'))+
    help('Click to add corners from the inlet. Q / E changes level, R swaps order, Backspace undoes. Enter applies the yellow route.'))+
   section('Waypoints · '+d.strokes.length,row(btn('benchUndo','Undo point','','','',!d.strokes.length),btn('benchClear','Clear'))+
    '<div class="sdNodes">'+d.strokes.map((p,j)=>btn('benchPoint',j+1,j,'',coordinate(p))).join('')+'</div>'+
    help('Pick Y samples a surface height. Hold Alt for fine steps. Shift aligns to the last point. The last span connects to the other nozzle.'))
 }
 const rule=section('Routing',list('bench.rule',d.rule,[['short','Shortest practical'],['rack','Prefer rack level'],['trench','Prefer trench']])+
  (d.rule!=='short'?elevation:'')+
  field('bench.clearance',d.clearance,'Gap · m',.18,5,.01)+field('bench.ceiling',d.ceiling,'Ceiling · m',3,150,.1)+
  btn('benchTrace',d.busy?'Searching…':'Search corridors','','sdFull sdAccent','Search around equipment and lines',!!d.busy)+
  help('The search follows nozzle axes. It favors few bends and can miss narrow passages. Check supports and the trial result. Keep a warning to experiment.'));
 if(!batch)return tools+rule+row(btn('benchTop','Plan'),btn('benchIso','3D'),btn('benchFrame','Frame'))+btn('benchSketch','Switch to drawing','','sdFull');
 const lines=d.tasks.map(({i,p,touched})=>{
  const checked=d.chosen.has(i);
  const item=d.summary?.rows.find(q=>q.i===i);
  const state=item?item.check?'Issue':'New':touched.length?touched.length+' conflicts':p.run.spec.via?'Pinned':services[p.service][0];
  return btn('benchSelect',lineName(i)+'  '+txt(state),i,checked?'sdOn':'',lineTitle(i),!!d.busy)
 }).join('');
 return tools+rule+section('Lines',row(btn('benchSet','Issues','repair'),btn('benchSet','All','all'),btn('benchSet','None','none'))+
  row(btn('benchSet','Cooling','cool'),btn('benchSet','Steam','steam'),btn('benchSet','Water','water'))+
  '<div class="sxBatches">'+lines+'</div>'+help('Lines are routed in order, large bores first. Unsuccessful lines retain their existing paths. Choosing pinned lines replaces their waypoints.'))
}


function invalidateBench(d){
 d.request++;d.changes.clear();d.samples.clear();d.problem='';d.notes=[];d.busy=false;
 benchPropose(d);syncUI()
}
async function retrace(d){
 if(d.busy)return;
 invalidateBench(d);
 const ticket=d.request;
 const order=d.kind==='batch'?d.tasks.filter(x=>d.chosen.has(x.i)).sort((a,b)=>b.p.diameter-a.p.diameter):[{i:d.i,p:d.r}];
 if(!order.length){d.problem='Select a line first.';syncBenchStatus();return}
 const trial=clone(model);
 let failed=0,visited=0,t0=performance.now();
 d.busy=true;d.at=1;
 const rule={kind:d.rule,level:d.level,ceiling:d.ceiling,clearance:d.clearance};
 for(const {i} of order){
  if(ticket!==d.request||S.bench!==d)return;
  const prev=model,cache=pathCache;
  try{
   model=trial;pathCache=new Map();
   const found=corridorTrace(i,rule);
   if(found){
    visited+=found.visits;
    d.changes.set(i,found.spec);d.samples.set(i,found.r);storeSpec(model,model.links[i],found.spec)
   }else failed++
  }finally{model=prev;pathCache=cache}
  if(performance.now()-t0>25){
   syncBenchStatus();await new Promise(done=>setTimeout(done,0));t0=performance.now()
  }
  d.at++
 }
 if(ticket!==d.request||d!==S.bench)return;
 d.busy=false;
 if(!d.changes.size)d.problem='No corridor found. Try reducing clearance or drawing by hand.';
 if(failed)d.notes.push(failed+' unchanged');
 d.visits=visited;benchPropose(d,true);syncUI()
}
function updateSketch(d){
 const l=model.links[d.i],a=find(l[0]),b=find(l[2]),r=d.r;
 const {run}=r;
 const p=r.pts[0],q=r.pts.at(-1),u=direction(a,portAt(a,l[1])),v=direction(b,portAt(b,l[3]));
 const stub=Math.max(1.15,run.diameter*run.bend.ratio)*1.11;
 const points=[p.clone().addScaledVector(u,stub),...d.strokes,q.clone().addScaledVector(v,stub)];
 const via=points.map(pt=>pt.toArray().map(n=>Math.round(n*1000000)/1e6));
 const spec={...run.spec,via,axis:d.turn};
 if(!validPipeSpec(spec)){inform('Move away from the site boundary or reduce the number of points.','warn');return}
 d.changes.set(d.i,spec);
 const sample=manualRun({...run,spec},p,q,u,v,stub);
 d.samples.set(d.i,sample);
 benchPropose(d);syncUI()
}
function sketchHover(e){
 const d=S.bench;
 if(!d||d.kind!=='sketch'||grab)return;
 let p;
 if(d.pickY)p=pick9(e).point?.clone();
 else{
  p=onPlane(e,d.level);
  if(p){
   const step=e.altKey?.01:snap?S.step:.05,last=d.strokes.at(-1)||d.r.pts[0];
   for(const k of ['x','z'])p[k]=designNumber(Math.round(p[k]/step)*step);
   if(e.shiftKey){const k=Math.abs(p.x-last.x)<Math.abs(p.z-last.z)?'x':'z';p[k]=last[k]}
   if(!parcelFits(p.x,p.z))p=null
  }
 }
 d.cursor=p;markLayer()
}
function sketchClick(e){
 const d=S.bench;sketchHover(e);
 if(!d.cursor){inform('Aim at the work plane inside the plot.','warn');return}
 if(d.pickY){
  d.level=clamp(+d.cursor.y.toFixed(2),-18,150);d.pickY=false;d.cursor=null;syncUI();return
 }
 if(d.strokes.length>=22){inform('A sketch allows 22 points plus two nozzle leads.','warn');return}
 if(d.strokes.at(-1)?.distanceTo(d.cursor)<.005)return;
 d.strokes.push(d.cursor.clone());updateSketch(d)
}
function benchOverlay(d){
 let svg='';
 const r=d.r;
 if(r){
  for(let i=1;i<r.pts.length;i++)svg+=worldLine(r.pts[i-1],r.pts[i],'#94d6ff',2,'5 4');
  for(const [j,p] of [r.pts[0],r.pts.at(-1)].entries())svg+=marker(p,'#7cebd3',6)+chip(projected(p),j?'To':'From','#7cebd3',-23)
 }
 if(d.kind==='sketch'){
  const path=d.samples.get(d.i),a=d.strokes.at(-1)||new V(...path.run.spec.via[0]);
  for(const [i,p] of d.strokes.entries())svg+=marker(p,'#ffd783',5)+chip(projected(p),String(i+1),'#ffe78a',-19);
  if(d.cursor){
   const c=d.cursor,ink='#74f1c9';
   svg+=marker(c,ink,5)+worldLine(c,new V(c.x,0,c.z),'#bbdffe',1.5,'4 4');
   if(!d.pickY){
    let pos=a.clone();
    if(d.turn!=='direct')for(const k of d.turn){
     const next=pos.clone();next[k]=c[k];svg+=worldLine(pos,next,ink,2.5,'5 3');pos=next
    }else svg+=worldLine(a,c,ink,2.5,'5 3');
    svg+=chip(projected(c),units(d.turn==='direct'?a.distanceTo(c):a.manhattanDistanceTo(c)),ink,24)
   }
  }
 }
 for(const issue of d.issues.slice(0,24))if(issue.point)svg+=marker(issue.point,'#ff826d',7);
 $('sdOverlay').innerHTML=svg;
 const out=$('sdReadout');out.hidden=false;out.classList.toggle('sdWarning',!!(d.problem||d.blocked));
 out.textContent=d.pickY?'Pick a surface to set the work plane':d.kind==='sketch'&&d.cursor?coordinate(d.cursor)+'  ·  Click to add   Enter to apply':
   d.problem||d.summary?.fault||d.issues[0]?.msg||'Yellow shows proposed lines   ·   Esc to cancel'
}
function benchChange(k,v){
 const d=S.bench;if(!d)return;
 d[k]=['turn','rule'].includes(k)?v:Number(v);
 if(k==='rule'){
  if(v==='trench')d.level=-4;
  if(v==='rack'&&d.level<0)d.level=8
 }
 if(d.kind==='sketch'){d.cursor=null;updateSketch(d)}else invalidateBench(d)
}


function benchButtons(k,v){
 const d=S.bench;
 if(k==='benchTrace'){if(d)retrace(d);else startBench('trace');return true}
 if(k==='benchSketch'){startBench('sketch');return true}
 if(k==='benchBatch'){startBench('batch');return true}
 if(!d)return false;
 switch(k){
 case 'benchExit':stopBench();break;
 case 'benchFrame':focusLine(d.i);break;
 case 'benchTop':setView('plan');focusLine(d.i);break;
 case 'benchIso':projectionMode(false);setView('iso');focusLine(d.i);break;
 case 'benchPoint':moveView(d.strokes[+v],Math.max(12,range*.72));break;
 case 'benchLevel':d.pickY=!d.pickY;d.cursor=null;syncUI();break;
 case 'benchLift':benchChange('level',clamp(d.level+Number(v),-18,150));break;
 case 'benchClear':d.strokes.length=0;updateSketch(d);break;
 case 'benchUndo':d.strokes.pop();updateSketch(d);break;
 case 'benchSelect':if(d.chosen.has(+v))d.chosen.delete(+v);else d.chosen.add(+v);invalidateBench(d);break;
 case 'benchSet':{
  d.chosen.clear();
  for(const {i,p,touched} of d.tasks){
   if(v==='all'||v==='repair'&&touched.length||v==='cool'&&isCWLine(p.service)||v==='water'&&p.service==='water'||
    v==='steam'&&['steam','tap'].includes(p.service))d.chosen.add(i)
  }
  invalidateBench(d);break
 }
 case 'benchApply':{
  if(JSON.stringify(model)!==d.initial){stopBench();inform('Line changed. Open the routing tools again.','warn');break}
  if(d.busy||!d.changes.size)break;
  if(!d.summary)benchPropose(d,true);
  const proposal=benchDesign(d);
  if(!validBay(proposal)){inform('Cannot install this route.','warn');break}
  endBench();S.selectedPoint=0;S.labels=d.blocked?'clash':'none';
  edit(()=>model=proposal,'Installed '+d.changes.size+' paths · Ctrl + Z to undo',true);
  if(d.blocked){refreshCheck();inform(d.summary?.fault||d.issues[0]?.msg||'Review the startup checks.','warn')}
  if(d.i>=0)sdLine(d.i);
  break
 }
 default:
  if(!['projection','fold','bearing','light','sound'].includes(k)){endBench();syncUI()}
  return false
 }
 return true
}
function benchKey(e,k,comb){
 const d=S.bench;
 if(k==='escape'){stopBench();return true}
 if(k==='enter'){benchButtons('benchApply');return true}
 if(d.kind==='sketch'){
  if(k==='q'||k==='e')benchButtons('benchLift',k==='q'?-1:1);
  if(k==='backspace'||comb&&k==='z')benchButtons('benchUndo');
  if(k==='r')benchChange('turn',d.turn==='xyz'?'zyx':'xyz');
  if(k==='f')focusLine(d.i)
 }
 return true
}
