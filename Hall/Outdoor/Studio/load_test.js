// Operating envelope. Demand points use the same circuit, pump curves,
// admission and dispatch solver as Control Room. No edits to the source.
const dutyLevels=[55,65,75,85,95,100],seasons=['Mild','Cold','Heatwave'];
function trialReading(b,w,pct,check=false){
 model=clone(b);model.cfg.weather=w;dispatchHeat=pct*.01;
 solution=calculate();
 const solved=solution.solved&&s(0)>0;
 const issue=solution.faults[0]?.msg||'';
 const ready=solved&&!solution.faults.length;
 const value=k=>solved?s(k):NaN;
 const runs=Array.from(solution.runs?.values()||[]);
 const inlet=runs.find(o=>o.at?.[1]===0&&o.at[2]===0);
 const bank=solution.banks?.get(model.parts.find(o=>o.k==='cw')?.id);
 const gov=inlet?.governor;
 const pressure=gov?.pressure??inlet?.flow?.outlet?.p;
 const suction=runs.find(r=>r.grade?.role==='suction'&&r.service==='cool')?.grade.low.margin;
 const clashes=check&&solved?routeClearances().filter(o=>o.severe||o.kind==='part'||o.kind==='bend').length:NaN;
 return {w,pct,suction,clashes,piping:solution.bill?.total,solved,ready,issue:issue||(ready?'':'Incomplete heat cycle'),
  net:value(0),gross:value(3),eff:value(1),kg:value(4),heat:value(57),aux:value(14),cond:value(15),use:value(20),makeup:value(51),
  budget:value(8),installed:value(63),lcoe:value(65),waterLimit:value(67),limit:value(29),cwp:value(40),
  turbinePressure:pressure,admissionLoss:gov?.drop||0,entropy:gov?.entropy||0,moisture:value(6)<0?0:100-value(6),
  reserve:bank?.redundant||false,margin:bank?.margin,velocity:inlet?.flow?.velocity,
  warnings:solution.warnings?.map(w=>w.msg)||[],balance:value(86)}
}
function evaluatePoints(b,points){
 const previous=model,heat=dispatchHeat;
 try{return points.map(([w,pct,check])=>trialReading(b,w,pct,check))}
 finally{model=previous;dispatchHeat=heat;solution=calculate()}
}
function designEnvelope(b){
 return evaluatePoints(b,seasons.flatMap((_,w)=>dutyLevels.map(load=>[w,load])))
}
