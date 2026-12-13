// Commissions use their own alternating, verified generations. A draft in
// the parts yard cannot replace the sandbox, site or utility career.
const portfolio={slot:8,generation:0,data:{v:1,sites:{}},problem:'',busy:false,failed:false};
function readCommission(raw,slot){
 if(!raw)return null;
 try{
  const {g,data,hash}=JSON.parse(raw);
  if(!Number.isSafeInteger(g)||g<1||typeof data!=='string'||hash!==avHash('C1|'+g+'|'+data))return null;
  const parsed=JSON.parse(data);
  if(parsed.v!==1||typeof parsed.sites!=='object'||!parsed.sites||Array.isArray(parsed.sites))return null;
  for(const [k,o] of Object.entries(parsed.sites)){
   if(!/^\d$/.test(k)||!commissions[+k]||!validBay(o.draft)||!Number.isSafeInteger(o.edits)||o.edits<0||
     (o.best&&(!Number.isFinite(o.best.score)||!Number.isFinite(o.best.net)||!validBay(o.best.design))))return null
  }
  return {slot,generation:g,data:parsed}
 }catch{return null}
}
async function getCommissions(){
 const raw=await Promise.all([disk.readslot(7),disk.readslot(8)]);
 const ok=raw.map((v,i)=>readCommission(v,i+7)).filter(Boolean).sort((a,b)=>b.generation-a.generation);
 if(ok.length)Object.assign(portfolio,ok[0]);
 if(ok.length<raw.filter(Boolean).length){
  portfolio.problem=ok.length?'One damaged checkpoint. Loaded the most recent intact generation.':'The commissioning files are unreadable. Original copies preserved.';
  portfolio.locked=!ok.length
 }
}
let writes=getCommissions().catch(()=>{portfolio.problem='Could not read commission progress.';portfolio.locked=true});
function checkpoint(){
 const payload=JSON.stringify(portfolio.data);
 const revision=portfolio.revision=(portfolio.revision||0)+1;
 if(S.job)$('autosave9').textContent='Saving commission…';
 writes=writes.then(async()=>{
  if(portfolio.locked)throw Error('Commission storage unavailable.');
  const g=portfolio.generation+1,slot=portfolio.slot===7?8:7;
  const packet=JSON.stringify({g,data:payload,hash:avHash('C1|'+g+'|'+payload)});
  if(!await disk.writeslot(slot,packet)||await disk.readslot(slot)!==packet)throw Error('Commission write failed.');
  portfolio.slot=slot;portfolio.generation=g;portfolio.failed=false;portfolio.problem='';
  if(S.job&&portfolio.revision===revision)$('autosave9').textContent='Commission saved'
 }).catch(e=>{
  portfolio.failed=true;
  portfolio.problem='Progress is in memory only. Check the storage drive and retry.';
  if(S.job){$('autosave9').textContent='Commission not saved';inform(portfolio.problem,'warn')}
  console.error(e.message)
 });
 return writes
}
function draftChange(){
 const job=S.job;
 if(!job)return false;
 const record=portfolio.data.sites[job.i];
 if(JSON.stringify(record.draft)!==JSON.stringify(model))record.edits++;
 record.draft=clone(model);job.proof=null;job.latest=false;
 checkpoint();jobRibbon();return true
}
function yardReturnState(){
 return {model,old,future,sel,line,panel,live,mode,inspection,cutShell,moveTool,showHouse,showGrid,snap,walking,
   center:center.clone(),walk:walkPoint.clone(),angle,elevation,range,ortho:!!cam.isOrthographicCamera,
   status:$('autosave9').textContent,state:{...S,drag:null,probe:null,timer:null,job:null}}
}
function restoreYard(keep){
 if(walking)walkMode(false);resetPick();
 model=keep.model;old=keep.old;future=keep.future;sel=keep.sel;line=keep.line;panel=keep.panel;
 live=keep.live;mode=keep.mode;inspection=keep.inspection;cutShell=keep.cutShell;moveTool=keep.moveTool;
 showHouse=keep.showHouse;showGrid=keep.showGrid;snap=keep.snap;
 clearTimeout(S.timer);Object.assign(S,keep.state);S.job=null;
 root.classList.remove('sdWorking');root.classList.toggle('rackClosed',!S.expanded);
 $('sdTask').hidden=true;$('sdStatus').hidden=true;
 projectionMode(keep.ortho);projection.yardLight(S.time);projection.ambience(S.volume/100);
 center.copy(keep.center);angle=keep.angle;elevation=keep.elevation;range=keep.range;
 walking=keep.walking;walkPoint.copy(keep.walk);
 solution=calculate();drawPlant();display('Back in the sandbox');applyCamera();$('autosave9').textContent=keep.status;
 S.compassYaw=null;syncUI()
}
async function enterCommission(i){
 if(!!S.job||avWork||operator||carry||grab||S.drag||pending||!commissions[i])return;
 await writes;
 if(S.job||avWork||operator||carry||grab||portfolio.locked)return;
 const keep=yardReturnState();
 const record=portfolio.data.sites[i]??={draft:tender(i),edits:0,best:null};
 $('sdModal').close();
 if(walking)walkMode(false);resetPick();projectionMode(false);
 live=false;cutShell=false;showHouse=false;moveTool=false;showGrid=false;
 old=[];future=[];model=clone(record.draft);mode='move';
 S.job={i,keep,proof:null};S.ids=[];S.tool='select';S.measureA=S.cursor=S.focusPoint=S.probe=null;
 S.labels='none';S.pipeTab='shape';S.selectedPoint=0;S.filter='all';
 root.classList.add('sdWorking');
 setPage('inspect',false);sync('Commission started. Open the brief for objectives.');frame();jobBrief()
}
async function leaveCommission(){
 if(!S.job||operator)return;
 const job=S.job;
 if(carry||grab||S.drag){inform('Complete placement before leaving.','warn');return}
 await writes;
 if(S.job!==job)return;
 $('sdModal').close();
 restoreYard(job.keep);
 if(portfolio.failed)inform(portfolio.problem,'warn')
}
function jobRibbon(){
 const job=S.job,el=$('sdTask');if(!el)return;
 el.hidden=!job;if(!job)return;
 const brief=commissions[job.i],record=portfolio.data.sites[job.i],r=job.proof;
 el.innerHTML='<small>'+(record.best?'✓ Accepted':'Commission '+brief.code)+'</small><strong>'+brief.name+'</strong>'+
   '<span>'+(r?r.count+' / '+r.metrics.length+' checks passed':brief.target)+'</span>'+
   row(btn('brief','Brief'),btn('prove','Test design','','sdAccent'))
}
