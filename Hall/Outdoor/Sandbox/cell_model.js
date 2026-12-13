// A physical fan bay is a 16 m field-erected cell. Aligned columns across
// rows share a motor command. Existing 6-cell designs are left untouched.
const refCell={
 flow:28000/3*.003785411784/60,
 range:20/1.8,approach:8/1.8,head:18.41*.3048,
 fan:.745699872*147.5/.95,price:1546000/3*304.7/224.939
};
const bayDuty=refCell.flow*4.18*refCell.range;
function cellSpec(p){return {wide:6,deep:1,control:0,...p.modules}}
function validTower(p){
 const o=p.modules;
 if(o===undefined)return true;
 return p.k==='wet'&&p.cells===true&&o&&typeof o==='object'&&!Array.isArray(o)&&
  Object.entries(o).every(([k,v])=>Number.isInteger(v)&&(k==='wide'?v>=1&&v<=14:k==='deep'?v>=1&&v<=8:k==='control'&&v>=0&&v<=2))
}
function cellSize(p){
 const e=cellSpec(p);return [designNumber(e.wide*16.12+8.77),designNumber((e.deep-1)*24.5+16.68),12.38]
}
function cellSettings(p,b=model){
 const e=cellSpec(p);
 const weather=b.cfg.weather;
 const cond=b.parts.find(q=>q.k==='cond'),approach=(cond?.approach10??60)*.1;
 const n=e.wide*e.deep;
 const factor=clamp(Math.pow(approach/refCell.approach,.32),.79,1.25)*[1,1.086,.895][weather];
 const perCell=bayDuty*factor;
 // Unavailable motors reduce usable capacity but remain an installed cost.
 const open=Array.from({length:e.wide},(_,i)=>i).filter(i=>!((p.fanOff||0)&(1<<i)));
 const price=n*refCell.price*1.245+e.deep*133000;
 return {...e,n,perCell,open,installed:perCell*n,duty:perCell*e.deep*open.length,
  kw:n*refCell.fan,price,approach}
}
function cellArgs(cool){
 if(!cool?.modules)return [0,0,0];
 const a=cellSettings(cool);
 return [a.installed,a.kw*.001,a.price]
}
function cellSchedule(p,mw){
 const spec=cellSettings(p),{wide,deep,control,open}=spec;
 const load=Math.max(0,mw/spec.installed),demand=wide*load;
 let desired=control===0?Math.max(1,Math.floor(demand/.32)):Math.ceil(demand/(control===1?.89:1));
 if(!demand)desired=0;
 const automatic=Math.min(wide,desired),running=open.slice(0,automatic);
 const speed=running.length?(control===2?1:clamp(demand/running.length,.32,1)):0;
 const speeds=Array.from({length:wide},(_,i)=>running.includes(i)?speed:0);
 const factor=running.length*speed**3/wide;
 return {spec,count:wide,speeds,speed,short:demand>running.length+1e-6,automatic,running,load,demand,factor}
}
function fitCoolingCells(p,mw,spare=false){
 const candidates=[];
 const parts=unitEntries(model).flatMap(r=>r.unit.parts.filter(o=>o.id!==p.id||r.id!==(model.district?.focus||1)));
 for(let deep=1;deep<=8;deep++)for(let wide=1;wide<=14;wide++){
  const trial={...p,cells:true,fanOff:0,modules:{wide,deep,control:cellSpec(p).control}};
  const a=cellSettings(trial),count=a.n-(spare?deep:0);
  if(count*a.perCell<mw*1.03||!insideSite(trial)||parts.some(o=>hit(o,trial)))continue;
  const score=a.price+.0004*a.price*Math.abs(wide/deep-2.5);
  candidates.push({trial,score})
 }
 candidates.sort((a,b)=>a.score-b.score);
 const before=model,original=solution,heat=dispatchHeat;
 if(!original?.solved)return candidates[0]?.trial;
 // Prefer a bank that clears suction-grade, routing and thermal checks.
 // Keep the unit selected and restore the actual solver state after trials.
 try{
  for(const item of candidates.slice(0,8)){
   const b=clone(before);Object.assign(b.parts.find(o=>o.id===p.id),item.trial);
   const reading=trialReading(b,b.cfg.weather,100,true);
   if(reading.ready&&reading.clashes===0)return item.trial
  }
  return candidates[0]?.trial
 }finally{model=before;dispatchHeat=heat;solution=calculate()}
}

function smallSet(b,cls,columns,rows=1){
 const src=fieldSource(b),solar=src.furnace===6,p=b.parts.find(q=>q.k==='wet');
 const point=b.parts.find(q=>q.id===5);
 const X=point.x,Z=point.z,r=cls/100;
 for(const q of b.parts)if(canFrame(q)){
  q.frameSize=cls;q.x=designNumber(X+r*(q.x-X));q.z=designNumber(Z+r*(q.z-Z));q.y=q.y>10&&!solar?10.6:designNumber(q.y*r)
 }
 p.modules={wide:columns,deep:rows};p.x=X+(columns*16.12+8.77)*.5+39;p.z=-16;
 return b
}