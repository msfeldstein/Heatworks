// A station has an ordinary active design plus up to seven sibling designs.
// Each owns its equipment IDs and all of its hydraulic boundaries. Swapping
// focus never rewrites sockets, split ratios, curves or selected waypoints.
// A forecast annotates its own records. Never let those temporary numbers
// or dispatch caches become members of a sibling's serialized design.
const bareRecord=({id,include,unit})=>({id,include,unit});
function unitEntries(b){
 const d=b.district;
 const name=d?.label||b.name;
 return [{id:d?.focus||1,include:d?.include??true,unit:{...unitOnly(b),name}},...(d?.others||[]).map(bareRecord)].sort((a,c)=>a.id-c.id)
}
function stationAssembly(name,rows,id,serial){
 const active=rows.find(r=>r.id===id);if(!active)return null;
 return {...active.unit,name,district:{focus:id,label:active.unit.name,include:active.include,serial,others:rows.filter(r=>r.id!==id).map(bareRecord)}}
}
function validStation(b){
 if(b.district===undefined)return true;
 const d=b.district;
 if(!d||!Array.isArray(d.others)||d.others.length>=unitLimit||!Number.isSafeInteger(d.serial)||d.serial<2||d.serial>1000000||
    typeof d.label!=='string'||d.label.length>48||!d.label.trim()||typeof d.include!=='boolean')return false;
 const seen=new Set();
 if(d.others.some(x=>!x||!x.unit||typeof x.include!=='boolean'||x.unit.district!==undefined||!validBay(x.unit)))return false;
 let parts=0,links=0,works=0;
 for(const {id,unit} of unitEntries(b)){
  if(!Number.isSafeInteger(id)||id<1||id>=d.serial||seen.has(id))return false;
  seen.add(id);parts+=unit.parts.length;links+=unit.links.length;works+=unit.sitePlan?.runs.length||0
 }
 return parts<=200&&links<=620&&works<=380
}
function addStationUnit(current,plant){
 const rows=unitEntries(current),serial=current.district?.serial||2;
 if(rows.length>=unitLimit)return {error:'All eight unit slots are occupied.'};
 const record={id:serial,include:true,unit:clone(unitOnly(plant))};
 // Keep the station's landscape preference when adding a fresh unit.
 if(current.sitePlan?.cover!==undefined||record.unit.sitePlan?.cover!==undefined){
  record.unit.sitePlan??={auto:true,props:true,runs:[]};
  record.unit.sitePlan.cover=coverSetting(current)
 }
 rows.push(record);
 const b=stationAssembly(current.name,rows,serial,serial+1);
 if(!validBay(b))return {error:'Station limit reached. Use up to 200 parts, 620 lines and 380 site runs.'};
 return {b,ids:b.parts.map(o=>o.id)}
}
function campusPlacement(o){
 const p=layoutPlan(o.plan,o.origin,o.turn);
 if(!p)return {error:'Part or site works outside the plot.'};
 if(p.wholeUnit){
  delete p.wholeUnit;
  if(!model.district&&!model.parts.length&&!model.sitePlan?.runs?.length)
   return {b:p,ids:p.parts.map(o=>o.id)}
 }
 return addStationUnit(model,p)
}
function yardProgram(b,action,id,details){
 const rows=unitEntries(b),i=rows.findIndex(r=>r.id===id);
 if(i<0)return null;
 let active=b.district?.focus||1;
 if(action==='focus')active=id;
 else if(action==='rename'){
  const label=String(details||'').trim().slice(0,48);if(!label)return null;
  rows[i]={...rows[i],unit:{...rows[i].unit,name:label}}
 }else if(action==='drop'){
  if(rows.length<2)return null;
  rows.splice(i,1);if(id===active)active=rows[0].id
 }else if(action==='include')rows[i]={...rows[i],include:!rows[i].include};
 else return null;
 const result=stationAssembly(b.name,rows,active,b.district?.serial||2);
 return validBay(result)?result:null
}
function stationClashes(rows){
 const bad=new Set(),items=[];
 for(let i=0;i<rows.length;i++){
  const a=rows[i];
  for(const b of rows.slice(i+1))for(const p of a.unit.parts)for(const q of b.unit.parts){
   if(hit(p,q)){bad.add(a.id);bad.add(b.id);items.push([a.id,p.id,b.id,q.id])}
  }
 }
 const pipes=rows.length>1?campusPipes(blockGeometry(rows)):[];
 const obstructed=new Set();
 for(const p of pipes)if(p.block){bad.add(p.a);bad.add(p.b);obstructed.add(p.a);obstructed.add(p.b)}
 return {bad,items,pipes,obstructed}
}
function stationReport(b){
 const prev=model,heat=dispatchHeat,rows=unitEntries(b),conflicts=stationClashes(rows);
 const totals={net:0,aux:0,gross:0,heat:0,capital:0,cooling:0,hours:0,water:0,energy:0,cost:0,sales:0,ready:0,blocked:0,unpriced:0};
 try{
  for(const row of rows){
   const u=row.unit,m=trialReading(u,u.cfg.weather,100);
   row.value=m;
   const priced=m.solved&&Number.isFinite(m.installed);
   if(priced)totals.capital+=m.installed;else totals.unpriced++;
   if(conflicts.bad.has(row.id)){m.issue=conflicts.obstructed.has(row.id)?'Line collision between units':'Equipment overlaps another unit';m.ready=false}
   if(priced&&(!row.include||!m.ready))totals.cost+=m.installed*annualRecovery+game.dispatchFixedOM()/1e6;
   if(!row.include)continue;
   if(!m.ready){totals.blocked++;continue}
   totals.ready++;totals.net+=m.net;totals.aux+=m.aux;totals.gross+=m.gross;totals.heat+=m.heat;
   totals.water+=m.makeup;totals.energy+=m.net*s(49);totals.cost+=s(10)+s(11)+m.installed*annualRecovery;
   totals.sales+=s(50)*m.net*s(49)/1e6;totals.cooling+=s(41)+s(40)
  }
  totals.eff=totals.heat>0?100*totals.net/totals.heat:NaN;
  totals.lcoe=totals.energy>0?totals.cost*1e6/totals.energy:NaN;
  return {rows,totals,conflicts}
 }finally{model=prev;dispatchHeat=heat;solution=calculate()}
}
