// Constant-bore liquid head profile. Absolute head is referenced to the
// yard datum. Treat local loss K at its physical chainage, distributing
// elbow K along the arc. Reconcile the final sum to the network calculation.
function gradeCurve(r,row,bank,role){
 const f=row.flow,g=9.81,rho=bank.d.rho,perMetre=rho*g/1000;
 const speed=f.velocity*f.velocity/(2*g);
 const warm=role==='return',suction=role==='suction';
 const pv=warm?vapor12(f.inlet.t):bank.pv;
 const extra=bank.b.suction*(bank.flow/bank.b.ref)**2;
 // NPSHa is a total head above saturation evaluated at the pump datum.
 // It includes the suction losses. Recover the upstream grade from that
 // same datum and place the user-entered extra suction loss at the strainer.
 const eye=bank.available+bank.d.y+bank.pv/perMetre;
 let H=suction?eye+f.head+extra:eye+bank.head;
 if(warm)H=r.pts.at(-1).y+101.325/perMetre+speed+f.head;
 const chain=[0],bends=[],events=[],profile=[];
 for(let j=1;j<r.pts.length;j++)chain.push(chain.at(-1)+r.pts[j-1].distanceTo(r.pts[j]));
 for(const elbow of r.elbows){
  const a=chain[elbow.startIndex],b=chain[elbow.endIndex];
  if(b>a)bends.push({a,b,k:elbow.theta/(Math.PI*.5)*row.bend.K})
 }
 for(const o of hardwarePlan(r).placed)
  events.push({x:o.at,k:fittingK(o.item),name:fittings[o.item[0]].name});
 if(suction&&extra>0)events.push({x:r.len*.93,k:0,delta:extra,name:'Suction allowance'});
 const sum=bends.reduce((n,b)=>n+b.k,0)+events.reduce((n,b)=>n+b.k,0);
 const points=[...new Set([0,...chain,...events.map(e=>e.x),r.len])].sort((a,b)=>a-b);
 let local=0,low=null;
 for(const x of points){
  const fraction=x/r.len;
  const point=pointAlong(r,fraction).p;
  const bend=bends.reduce((n,o)=>n+o.k*clamp((x-o.a)/(o.b-o.a),0,1),0);
  const loss=f.pipe*fraction+(sum?f.minor*bend/sum:f.minor*fraction);
  const put=name=>{
   const total=H-loss-local,grade=total-speed;
   const pressure=(grade-point.y)*perMetre,margin=(pressure-pv)/perMetre;
   const entry={x,z:point.y,pressure,margin,grade,total,name,point};
   if(!low||margin<low.margin)low=entry;
   profile.push(entry)
  };
  put('');
  for(const o of events)if(o.x===x){
   local+=o.delta??(sum?f.minor*o.k/sum:0);
   put(o.name)
  }
 }
 return {profile,low,pv,role,perMetre,speed,eye,extra:suction?extra:0}
}
function headChecks(result,fail){
 for(const [i,row] of result.runs){
  if(!row.flow||row.closed||!(row.len>0))continue;
  const l=model.links[i],a=find(l[0]),z=find(l[2]);
  let pump,role;
  if(z.k==='cw'||z.k==='pump'){pump=z;role='suction'}
  else if(a.k==='cw'||a.k==='pump'){pump=a;role='delivery'}
  else if(l[1]==='ret'){pump=model.parts.find(p=>p.k==='cw');role='return'}
  const bank=pump&&result.banks.get(pump.id);
  if(!bank||!(bank.flow>0)||bank.errors.length)continue;
  const grade=row.grade=gradeCurve(route(l),row,bank,role);
  const v=grade.low,tag='Line '+(i+1)+' · '+role+' · ';
  if(v.margin<=0){
   fail(tag+'Pressure reaches vapor pressure at '+v.x.toFixed(1)+' m along the line. Lower the high point or increase supply head.',pump,i)
  }else if(v.margin<1){
   result.warnings.push({msg:tag+'Only '+v.margin.toFixed(2)+' m above vapor pressure. Inspect the line profile.',line:i})
  }
 }
}
