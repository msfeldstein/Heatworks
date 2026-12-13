function dyVisibleUnit(id){
 const sim=studio.S.stationLive;
 return sim?.dynamic?.units.find(u=>u.id===(id??sim.watch))
}
function dyMachinePlan(plan,id){
 const u=dyVisibleUnit(id);
 if(!u)return plan;
 const q=plan.rows;
 for(let j=0;j<q.length;j+=6){
  const p=model.parts.find(o=>o.id===q[j]),i=q[j+1],rated=q[j+5];
  if(!p)continue;
  let speed=0;
  if(p.k==='gen')speed=u.speed;
  else if(p.k==='pump'||p.k==='cw'){
   const water=p.k==='cw',bank=u.banks[water?'cool':'feed'].find(b=>b.id===p.id);
   const key=bank?.units[i];
   speed=key?.on&&!key.trip?(water?u.cooling:u.feed)*(p.bank?.units[i]?.speed??100)/100:0
  }else if(p.k==='gsu')speed=u.breaker?q[j+2]/rated:0;
  else speed=(solution.fans?.speeds[i]||0)*u.cooling;
  q[j+2]=rated*speed;
  // The dynamic solver already models shaft inertia and motor acceleration.
  q[j+3]=.16;q[j+4]=.25
 }
 const c=plan.cooling=coolingSignal(true);
 c[5]*=u.cooling;c[6]*=u.cooling;
 c[7]*=clamp(u.read.out/u.ref.kg,0,1);
 for(let j=9;j<c.length;j++)if(j<15||j>=18)c[j]*=u.cooling;
 return plan
}
