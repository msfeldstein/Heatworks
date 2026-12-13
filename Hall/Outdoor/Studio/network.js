// Link -> train port mapping. The trace and branch mass ledger are rebuilt
// on every iteration. No assumed 100% boiler flow on extraction legs.
function fluidPoint(fn){
 return {p:fn(0),t:fn(1),h:fn(2),s:fn(3),v:fn(4),mu:fn(5),x:fn(6)}
}
const waterPH=(p,h)=>fluidPoint(i=>game.lineWater(p,h,0,i));
function pipeLocation(l,result){
 const a=find(l[0]),z=find(l[2]),from=result.assign.get(a.id),to=result.assign.get(z.id);
 if(to?.[3]!==undefined&&l[3]==='i')return [to[0],8,to[3]];
 if(from?.[3]!==undefined&&z.k==='cond'&&l[1]==='s')return [from[0],9,from[3]];
 if(l[1]==='b'&&to)return [to[0],3,to[2]];
 if(l[1]==='d'&&from)return [from[0],5,from[2]];
 if(z.k==='cond'&&from&&l[1]==='s')return [from[0],2,0];
 if(to?.[1]===1&&l[3]==='i')return [to[0],0,to[2]];
 if(to?.[1]===3)return [to[0],1,to[2]];
 if(to?.[1]===2&&l[3]==='f')return [to[0],4,to[2]];
 if(to?.[1]===6)return [to[0],6,0];
 if(from?.[1]===6||from?.[1]===2&&sources.includes(z.k))return [from[0],7,0];
 return null
}
function studyLines(result){
 result.runs=new Map();result.warnings=[];result.headInlet=[0,0,0];
 for(const [i,unit] of result.units.entries()){
  if(unit.feedAt!==undefined)game.finalFeedStart(i,unit.feedAt);
  if(unit.legacyLift){
   const p=model.parts.find(q=>q.k==='pump'&&result.assign.get(q.id)?.[0]===i);
   result.warnings.push({msg:'Train '+letters8[i]+' · Equivalent lift before the closed heaters. For explicit piping, move the feed pump ahead of this bank.',id:p?.id})
  }
 }
 for(const [i,l] of model.links.entries()){
  if(isShaft(l))continue;
  const r=route(l),profile=pipeProfile(l,r),at=pipeLocation(l,result);
  const record={...profile,i,at,flow:null};
  if(!profile.hood&&profile.len>0&&!profile.closed&&['steam','tap'].includes(profile.service))record.steps=steamSteps(profile,r);
  result.runs.set(i,record)
 }
}
function reportRuns(result,fail){
 for(const row of result.runs.values()){
  const f=row.flow,l=model.links[row.i];
  const label='Line '+(row.i+1)+' · '+services[row.service][0]+' · ';
  const warn=msg=>result.warnings.push({msg:label+msg,line:row.i});
  const block=msg=>fail(label+msg,find(l[0]),row.i);
  if(row.closed){block('Valve shut. Open it to restore the circuit.');continue}
  if(!f)continue;
  if(f.limited){block('Insufficient pressure or heat at the outlet. Increase bore or reduce losses.');continue}
  const steam=row.service==='steam'||row.service==='tap';
  const threshold=row.hood?180:steam?(f.inlet.x>=0?40:70):isCWLine(row.service)?3.2:4;
  if(steam&&f.velocity>350){block('Screening velocity above 350 m/s. Increase flow area.');continue}
  if(f.velocity>threshold)warn('High velocity '+f.velocity.toFixed(1)+' m/s. Try a larger bore or another parallel run.');
  if(steam&&f.drop>.10)warn('Friction consumes '+Math.round(f.drop*100)+'% of inlet pressure.');
  if(f.surface>65&&f.wall>1)warn('Hot cladding at '+Math.round(f.surface)+' °C. Consider more insulation.');
  if(row.service==='drain'&&find(l[2]).k!=='cond'){
   const a=result.assign.get(l[2]),dest=bm8(a[0],2,a[2],1);
   if(f.inlet.p-f.dp-f.inlet.v**-1*lineGravity*row.dz/1e5<=dest)block('Drain cannot reach this shell pressure.')
  }
  const gov=row.governor;
  if(gov?.invalid)block('No full-load reference for governor calibration. Check the design point.');
  else if(gov&&gov.unused<-.0001*gov.required)block('Steam exceeds full-open nozzle capacity. Increase admission area or reduce load.');
  if(row.parallel)warn('Parallel outlets are balanced to the most restrictive branch.')
 }
 result.pipeHeat=game.lineBalance(0);result.pipeOM=game.lineBalance(1)
}
function balanceRuns(result,fail){
 const totals=new Map(),masses=cycleLedger(result).links;
 const ambient=[19,5,34][model.cfg.weather];
 for(const row of result.runs.values()){
  if(!row.at)continue;
  const [b,leg,i]=row.at;
  const rate=masses.get(row.i);
  if(!rate||rate<1e-7)continue;
  const point=fluidPoint(j=>game.linePort(b,leg,i,j));
  if(!point.p)continue;
  const f=row.flow=transferRun(row,point,rate,ambient,waterPH);
  if(row.closed||f.limited||!Number.isFinite(f.dp)||f.dh>1000||f.dp>300){
   fail('Line '+(row.i+1)+(row.closed?' is closed. Open or remove the shut valve.':' has insufficient pressure or flow area. Check the bore, valve and parallel run count.'),find(model.links[row.i][0]),row.i);
   return -1
  }
  if(leg===6)result.headInlet[b]=f.head;
  const key=row.at.join('/');
  let item=totals.get(key);
  if(!item){item={rows:[],dp:0,energy:0,mass:0,at:row.at};totals.set(key,item)}
  item.rows.push(row);
  item.dp=Math.max(item.dp,f.dp+governFlow(row));item.mass+=rate;item.energy+=f.wall
 }
 let residual=0;
 for(const item of totals.values()){
  const row=item.rows[0],dp=item.dp,dh=item.energy/item.mass;
  if(item.rows.length>1)for(const r of item.rows)r.parallel=true;
  const diff=Math.max(Math.abs(dp-(row.lastDP||0))/Math.max(.01,dp),Math.abs(dh-(row.lastDH||0))/Math.max(.1,dh));
  residual=Math.max(residual,diff);
  row.lastDP=dp;row.lastDH=dh;
  if(!game.lineCorrection(...item.at,dp,dh)){
   fail('Line '+(row.i+1)+' exceeds the supported state range.',find(model.links[row.i][0]),row.i);
   return -1
  }
 }
 return residual
}
function coolingLosses(q,warm=null){
 let head=0,suction=0,metres=0,fit=0;
 const legs=[],hx=hxSettings();
 for(const [i,l] of model.links.entries()){
  if(!['k','del','ret'].includes(l[1]))continue;
  const profile=pipeProfile(l,route(l));
  const t=hx.entering;
  const temp=l[1]==='ret'?(warm??(hx.river?s(28):t+10/hx.flowRatio)):t;
  const inlet=fluidPoint(j=>game.lineWater(1.01325,temp,1,j));
  const flow=friction(profile,q,1/inlet.v,inlet.mu);
  legs.push({i,flow:{...flow,mass:q/inlet.v,inlet,outlet:inlet,wall:0,surface:inlet.t}});
  fit+=flow.minor;head+=flow.head;metres+=profile.len;
  if(l[1]==='k')suction+=flow.head
 }
 return {head,suction,metres,fit,legs}
}
function yardEstimate(){
 const spans=new Map(),items=new Map();
 let metres=0,market=0,hardware=0;
 for(const [i,l] of model.links.entries()){
  if(isShaft(l))continue;
  const routeData=route(l),path=pipeProfile(l,routeData);
  const run=installedLength(l,routeData,spans);
  const quote=estimatePipeMoney(path,run);
  const posts=standPlan(routeData);
  const erection=posts.reduce((sum,o)=>sum+o.price,0)*(routeData.len?run/routeData.len:0);
  quote.total+=erection;quote.rack=erection;quote.stands=posts.length;
  items.set(i,{...quote,metres:run});metres+=run;
  market+=quote.total-quote.fittings;hardware+=quote.fittings
 }
 // The 260 m base allowance covers a reference mixed-service rack. Fittings
 // placed by the player are incremental even on short assemblies.
 const covered=Math.min(market,260*5500);
 const civil=civilCost(model);
 return {items,metres,civil,market:market+hardware,covered,total:market-covered+hardware+civil}
}
