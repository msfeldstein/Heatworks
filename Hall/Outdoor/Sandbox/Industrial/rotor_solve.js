let rtIteration=null,rtPressures=null;
const rtFactor=p=>rtIteration?.get(p.id)??1;
function rtEfficiency(p,ratio=rtFactor(p)){
 return clamp(Math.round(p.eta*10*ratio),1,1000)
}
function rtBlading(p,ratio=rtFactor(p)){
 if(!p.rotor)return p.rows;
 const target=rtPressures?.get(p.id);
 if(p.rotor.sliding&&p.rows.length&&rtPressures&&!target)return [];
 return p.rows.map(([pressure,stator,wheel,react],i)=>[target?.[i]??pressure,stator,clamp(Math.round(wheel*ratio),1,1000),react])
}
function solveAssembly(){
 const active=model.parts.filter(p=>p.rotor&&turbines.includes(p.k));
 if(!active.length)return rtAssemblyCore();
 const prior=rtIteration,previous=rtPressures;
 try{
  rtIteration=new Map();rtPressures=new Map();
  for(let it=0;it<9;it++){
   const r=rtAssemblyCore();r.rotors=new Map();r.rotorPasses=it+1;
   if(!r.solved)return r;
   let same=true;
   for(const p of active){
    const q=rtSection(p,r);
    if(!q){r.faults.push({id:p.id,msg:'Missing turbine admission state.'});continue}
    let set=null;
    if(p.rotor.sliding&&p.rows.length){
     set=rtAutoRows(p,q)?.map(z=>z[0]);
     if(!set){r.faults.push({id:p.id,msg:'Cannot resolve the sliding pressure schedule. Reduce pairs or use fixed row pressures.'});continue}
     if(!rtPressures.has(p.id)){rtPressures.set(p.id,set);same=false;continue}
    }
    const a=rtLoss(p,q),factor=rtFactor(p);
    const eta=rtEfficiency(p),rows=rtBlading(p);
    r.rotors.set(p.id,{...a,eta,rows,applied:factor});
    const changed=rows.length?rows.some((row,j)=>row[2]!==rtBlading(p,a.factor)[j][2]):eta!==rtEfficiency(p,a.factor);
    if(changed&&Math.abs(factor-a.factor)>.0006){same=false;rtIteration.set(p.id,a.factor)}
    if(set&&set.some((value,j)=>Math.abs(value-rows[j][0])>1)){
     same=false;rtPressures.set(p.id,set)
    }
    for(const msg of a.warnings)r.warnings.push({id:p.id,msg});
    for(const msg of a.faults)r.faults.push({id:p.id,msg})
   }
   if(same||it===8){
    if(!same)r.warnings.push({id:active[0].id,msg:'Flow-path correction did not settle within nine iterations.'});
    return r
   }
  }
 }finally{rtIteration=prior;rtPressures=previous}
}
