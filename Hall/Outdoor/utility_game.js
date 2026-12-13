const avDialog=$('avDialog'),avCache=new Map();
let avDisk={g:0,slot:6,c:null},avWork=null,avBusy=false,avTab='bids',avIndex=0,avPanel='',avToast='',avManual=null,avHistory=-1;
const avState=()=>avDisk.c;
function avDesign(i){
 const b=i===3?shiftUnit():profile9(avSites[i].src);
 if(i===1||i===2){
  const keep=model;
  try{model=b;switch11(b.parts.find(p=>p.k==='wet'),i===1?'dry':'hybrid')}
  finally{model=keep}
 }
 b.name=avSites[i].name;return b
}
function avNormalize(b,weather){
 const unit=clone(b);
 Object.assign(unit.cfg,{weather,duty:2,fuel:1,tariff:2,capital:0,allowance:0});
 return unit
}
// calculate() uses the active plant and WASM station as working memory. Restore
// both before returning, even if an invalid design fails a trial.
function avStudy(b,w){
 const key=w+'|'+JSON.stringify(b);
 if(avCache.has(key))return avCache.get(key);
 if(operator)throw Error('Finish the active shift first.');
 const previous=model,prevHeat=dispatchHeat;
 const out={air:b.parts.some(p=>p.k==='dry'),rated:0,fixed:0,points:[],secure:false,issue:'',cap:0};
 try{
  model=avNormalize(b,w);
  for(const load of [55,65,75,85,95,100]){
   dispatchHeat=load/100;solution=calculate();
   if(!solution.solved||solution.faults.length||!(s(0)>0)){
    out.issue=solution.faults[0]?.msg||'No net power at this setting.';continue
   }
   const hours=Math.max(1,s(49)),fixed=game.dispatchFixedOM();
   const cw=model.parts.find(p=>p.k==='cw');
   out.points.push({load,net:s(0),fuel:s(10)*1e6/hours,variable:(s(11)*1e6-fixed)/hours,water:s(51),eff:s(1)});
   out.fixed=fixed/8760;out.cap=s(63)*1e6;out.rated=s(0);
   out.secure=!!(cw&&solution.banks?.get(cw.id)?.redundant);
   if(load===100)out.issue=''
  }
 }finally{
  model=previous;dispatchHeat=prevHeat;solution=calculate()
 }
 if(avCache.size>85)avCache.clear();
 avCache.set(key,out);return out
}
function avPerformance(c){
 return c.fleet.map(u=>{
  if(!u)return null;
  const normal=avStudy(u.b,0),now=avStudy(u.b,avCalendar[c.month][1]);
  return {...now,rated:normal.rated,fixed:normal.fixed,cap:normal.cap,secure:normal.secure}
 })
}
function avRetrofit(before,after){
 const extra=b=>b.parts.reduce((n,p)=>n+Math.max(0,(p.bank?.units.length||1)-1)*(p.k==='pump'?475000:270000),0);
 const a=avStudy(before,0),b=avStudy(after,0);
 return Math.ceil(150000+Math.max(0,b.cap-a.cap)+Math.max(0,extra(after)-extra(before)))
}
function avSelect(i){
 avTab='plants';avIndex=i;avPanel=''
}
function avShow(t=''){
 avToast=t;avPaint();
 if(!avDialog.open)avDialog.showModal()
}
async function avOpen(){
 if(operator||avWork||avBusy||grab||carry){notice('Complete or cancel placement first.');return}
 avBusy=true;
 try{
  avDisk=await avRead(disk);
  avPanel=avDisk.c?'':'start';avTab='bids';avIndex=0;avHistory=-1;
  avShow(avDisk.damaged?avDisk.c?'Recovered the previous checkpoint.':'Career data could not be read. You can start a new year.':'')
 }catch(e){avDialog.close();notice('Career unavailable · '+e.message)}
 finally{avBusy=false}
}
async function avCommit(next){
 if(avBusy)throw Error('Saving in progress.');
 avBusy=true;avDialog.classList.add('avBusy');
 try{avDisk=await avWrite(disk,avDisk,next)}
 finally{avBusy=false;avDialog.classList.remove('avBusy')}
}
function avEnterYard(i){
 if(avWork||operator||avSum(avState()).over)return;
 const b=avState().fleet[i].b;
 avWork={i,keep:{model,old,future,live,sel,line,pending,panel,mode,inspection,showHouse,cutShell,moveTool,walking,
   center:center.clone(),walkPoint:walkPoint.clone(),angle,elevation,range,snap,showGrid,tip,autosave:$('autosave9').textContent}};
 avDialog.close();
 if(walking)walkMode(false);
 if(inspection)endInspection();
 if(cutShell)setCut(false);
 root.classList.add('refitting');
 resetPick();model=avNormalize(b,0);old=[];future=[];showHouse=false;
 $('houseY').classList.remove('on9');sync('Career workshop · Review the retrofit to commit changes.');frame()
}
function avReturn(){
 const p=avWork.keep;
 if(walking)walkMode(false);
 if(inspection)endInspection();
 resetPick();root.classList.remove('refitting');
 ({model,old,future,live,sel,line,pending,panel,mode,inspection,showHouse,cutShell,moveTool,snap,showGrid}=p);
 avWork=null;solution=calculate();
 $('houseY').classList.toggle('on9',showHouse);$('cutY').classList.toggle('on9',cutShell);
 $('gridY').classList.toggle('on9',showGrid);
 if(p.walking){walkMode(true);walkPoint.copy(p.walkPoint)}
 drawPlant();display(p.tip);$('autosave9').textContent=p.autosave;
 center.copy(p.center);angle=p.angle;elevation=p.elevation;range=p.range;applyCamera();
 avPanel='';avTab='plants'
}
function avReview(){
 if(carry||grab){notice('Finish or cancel placement before review.');return}
 avPanel='refit';avShow()
}
function avCandidate(){
 const i=avWork.i,site=avSites[i],original=avState().fleet[i].b;
 const b=avNormalize(model,0);b.name=site.name;
 if(!b.parts.some(p=>p.k===site.src))return {issue:'The '+site.name+' lease requires '+site.type+' as the original source family.'};
 if(!validBay(b))return {issue:'Check the assembly before commissioning.'};
 const baseline=avStudy(original,0),next=avStudy(b,0),season=avStudy(b,avCalendar[avState().month][1]);
 if(next.points.at(-1)?.load!==100)return {issue:next.issue||'Full output must be feasible in mild weather.'};
 return {b,baseline,next,season,cost:avRetrofit(original,b),same:JSON.stringify(b)===JSON.stringify(avNormalize(original,0))}
}
function avLaunchShift(i){
 const c=avState(),p=avPlan(c,avPerformance(c)),peak=p.blocks[1],point=peak.peak.points[i];
 if(!point)throw Error('Pick a dispatched unit.');
 const [days,w]=avCalendar[c.month];
 const b=avNormalize(c.fleet[i].b,w);
 const opts={id:i,b,point,w,month:c.month,price:peak.price,fuel:avFuel(c.month,i),normal:p.normal,net:point.net};
 avDialog.close();
 opPrepare(false,true,opts);
 if(!operator){avShow(avToast||'Unit unavailable.');return}
 $('opName').textContent=avSites[i].name+' · '+avMonths[c.month];
 opNote('Career · peak dispatch repeats on '+p.normal+' of '+days+' days.','ok');
 opPaint()
}
function avShiftSummary(x){
 const a=x.a,q=shiftReport(a);
 opOpen('<small>UTILITY CAREER &nbsp; / &nbsp; '+avMonths[x.career.month]+'</small><h2>Peak shift &nbsp; '+q.score+' / 100</h2>'+
 opPair('Generated',opFixed(a.energy)+' MWh')+opPair('In band',Math.round(q.matched*100)+'%')+
 opPair('Time offline',a.lost+' min')+opPair('Equipment repaired',a.repairs)+
 '<p>The network repeats your performance on '+x.career.normal+' normal days. An operator premium rewards scores over 70. Review fleet revenue and costs before you close the month.</p>'+
 '<div class="opRow">'+opButton('close','Review trends')+opButton('settle','Review settlement','','opMint')+'</div>')
}
function avShiftReturn(complete){
 const {career,a}=operator;
 opEnd();
 avManual=complete?{id:career.id,a}:null;
 avPanel=complete?'settle':'review';
 avShow(complete?'':'Shift abandoned. The month is still open.')
}
$('avButton').onclick=avOpen;
$('avQuote').onclick=avReview;
$('avBack').onclick=()=>{if(!grab&&!carry){avPanel='discard';avShow()}else notice('Complete placement first.')};
$('avImport').onclick=()=>{
 if(!avWork||carry||grab)return;
 const b=avWork.keep.model;
 if(!b.parts.some(p=>p.k===avSites[avWork.i].src)){notice('The sandbox must have the same heat source as the lease.');return}
 replace(avNormalize(b,0))
};
avDialog.addEventListener('cancel',e=>{
 e.preventDefault();if(avBusy)return;
 if(avPanel==='settle'){avPanel='cancelShift';avPaint();return}
 if(avPanel==='cancelShift'){avPanel='settle';avPaint();return}
 if(avWork){avDialog.close();return}
 if(avPanel&&avState()){avPanel='';avPaint();return}
 avDialog.close()
});

