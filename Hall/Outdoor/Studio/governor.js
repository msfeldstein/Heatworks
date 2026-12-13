// First steam section of each train. Calibrate full-open swallowing
// capacity at nameplate, then close an isenthalpic governor upstream of
// the stage until the off-design mass flow satisfies the ellipse law.
// Intermediate section pressures are controlled setpoints in this model.
let designAdmissions=null;
function coneCapacity(p,v,out){
 return Math.sqrt(Math.max(0,(p-out)*(p+out)/(p*v)))
}
function ratedAdmissions(r){
 const map=new Map();
 if(!r.solved||!r.runs)return map;
 for(const row of r.runs.values()){
  if(row.at?.[1]!==0||row.at[2]!==0||!row.flow)continue;
  const [j]=row.at,o=row.flow.outlet,out=bm8(j,1,0,5);
  const factor=coneCapacity(o.p,o.v,out);
  if(factor>0)map.set(j,{p:o.p,v:o.v,back:out,kg:row.flow.mass,C:row.flow.mass/factor})
 }
 return map
}
function governFlow(row){
 if(!designAdmissions||row.at[1]!==0||row.at[2]!==0)return 0;
 const j=row.at[0],f=row.flow,steam=f.outlet;
 const reference=designAdmissions.get(j);
 if(!reference){row.governor={invalid:true};return 0}
 const casing=find(model.links[row.i][2]),area=(casing.nozzlePct??100)/100;
 const exit=bm8(j,1,0,5),K=area*reference.C;
 const flow=p=>K*coneCapacity(p,game.lineWater(p,steam.h,0,4),exit);
 const limit=K*coneCapacity(steam.p,steam.v,exit);
 let pressure=steam.p;
 if(limit>f.mass*1.0000001){
  let lo=exit,hi=steam.p;
  for(let i=0;i<30;i++){
   const p=.5*(lo+hi);
   if(flow(p)>f.mass)hi=p;else lo=p
  }
  pressure=hi
 }
 const point=waterPH(pressure,steam.h);
 const drop=steam.p-pressure;
 row.governor={reference,area,exit,limit,required:f.mass,pressure,drop,state:point,entropy:point.s-steam.s,
  unused:limit-f.mass,residual:flow(pressure)-f.mass};
 return drop
}
function governedModel(){
 return model.cfg.governor===1||model.parts.some(p=>p.nozzlePct&&p.nozzlePct!==100)
}
function validGovernor(b){
 return [undefined,0,1].includes(b.cfg?.governor)&&b.parts.every(p=>p.nozzlePct===undefined||
   Number.isInteger(p.nozzlePct)&&p.nozzlePct>=65&&p.nozzlePct<=145)
}
