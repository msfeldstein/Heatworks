// The same station solver supplies every operating point. We retain the
// installed plant and fixed service for the full year, even in blocked bins.
// Hours are illustrative dispatch scenarios, not historical weather records.
const yearPlans=[
 {name:'Selected conditions',bins:null},
 {name:'Seasonal baseload',bins:[[0,100,.6],[1,100,.25],[2,100,.15]]},
 {name:'Load following',bins:[[0,100,.25],[0,75,.30],[1,85,.2],[1,65,.10],[2,95,.1],[2,65,.05]]},
 {name:'Hot summer',bins:[[0,85,.40],[1,100,.10],[2,100,.35],[2,75,.15]]}
];
const yearSinks={wet:'Wet tower',hybrid:'Hybrid',dry:'Air cooled',river:'River'};
const annualRecovery=.0943929257432557;
function yearCard(b,rules){
 const sink=b.parts.find(p=>coolers.includes(p.k));
 const bins=yearPlans[rules.plan].bins||[[rules.weather,100,1]];
 const normal=trialReading(b,0,100,true);
 if(!normal.solved)return {error:normal.issue};
 const service=()=>s(92)-.015*s(98);
 const fixed=game.dispatchFixedOM()/1e6-service(),capital=s(63),hours=s(49);
 const result={capital,hours,cooler:s(35),heater:s(70),basis:s(50),fixed,
   recovery:capital*annualRecovery,clashes:normal.clashes,source:b.parts.find(p=>sources.includes(p.k)).k,
   kind:sink?.k,run:0,net:0,aux:0,heat:0,fuel:0,variable:0,water:0,intake:0,makeup:0,fan:0,cw:0,points:[]};
 for(const [w,pct,portion] of bins){
  const point=trialReading(b,w,pct),h=portion*hours;
  result.points.push({w,pct,h,issue:point.issue,net:point.net,ready:point.ready});
  if(!point.ready)continue;
  result.run+=h;result.net+=s(0)*h;result.aux+=s(14)*h;result.heat+=s(57)*h;
  result.fuel+=s(10)*portion;
  result.variable+=(s(11)-game.dispatchFixedOM()/1e6)*portion;
  result.water+=s(39)*portion;
  result.makeup+=s(51)*h;result.intake+=s(29)*h*3600;
  result.fan+=s(41)*h;result.cw+=s(40)*h
 }
 result.blocked=Math.max(0,hours-result.run);
 result.eff=result.heat?100*result.net/result.heat:NaN;
 return result
}
function yearPrice(r,price,fuelIndex){
 if(r.error)return r;
 const fuel=r.fuel*fuelIndex/100,cost=r.recovery+r.fixed+r.variable+fuel;
 const revenue=r.net*price/1e6,margin=revenue-cost;
 return {...r,fuel,cost,revenue,margin,lcoe:r.net>0?cost*1e6/r.net:NaN}
}
function sinkSwap(b,k){
 const prev=model;
 try{
  model=clone(b);
  const site=model.parts.find(p=>coolers.includes(p.k));
  if(!site)return null;
  switch11(site,k);pruneLayout(model);
  const clear=()=>insideSite(site)&&!model.parts.some(p=>p!==site&&hit(p,site));
  const {x,z}=site;
  if(!clear()){
   search:for(let r=2;r<=150;r+=2)for(let j=0;j<48;j++){
    site.x=x+Math.round(r*Math.cos(Math.PI*j/24));
    site.z=z+Math.round(r*Math.sin(Math.PI*j/24));
    if(clear())break search
   }
   if(!clear())return null
  }
  return validBay(model)?model:null
 }finally{model=prev}
}
function yearStudy(b,reference,plan){
 const prev=model,heat=dispatchHeat;
 const rules={plan,weather:b.cfg.weather};
 try{
  const plants=[clone(b)];
  if(reference){
   const other=clone(reference);
   for(const k of ['tariff','fuel','duty','weather'])other.cfg[k]=b.cfg[k];
   plants.push(other)
  }
  const current=b.parts.find(p=>coolers.includes(p.k))?.k;
  const variants=Object.keys(yearSinks).filter(k=>k!==current);
  if(current)for(const kind of variants)plants.push(sinkSwap(b,kind));
  return plants.map((plant,j)=>{
   const key=j===0?'Current':reference&&j===1?'Pinned':null;
   if(!plant)return {label:yearSinks[variants[j-(reference?2:1)]],error:'No footprint available for this heat sink.'};
   const kind=plant.parts.find(p=>coolers.includes(p.k))?.k;
   const before=b.parts.find(p=>p.k===current),after=plant.parts.find(p=>p.k===kind);
   const shift=!key&&before&&after?Math.hypot(before.x-after.x,before.z-after.z):0;
   return {label:key||yearSinks[kind],key,plant,shift,...yearCard(plant,rules)}
  })
 }finally{model=prev;dispatchHeat=heat;solution=calculate()}
}
