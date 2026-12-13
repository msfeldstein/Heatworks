// Search straight, orthogonal and raised/lowered corridors. Keep an
// inexpensive geometric round separate from the smaller coupled solve set.
function pathChoices(i){
 const l=model.links[i],base=route(l),{run}=base;
 const a=find(l[0]),b=find(l[2]),A=portAt(a,l[1]),B=portAt(b,l[3]);
 const p=base.pts[0],q=base.pts.at(-1),u=direction(a,A),v=direction(b,B);
 const step=Math.max(1.15,run.diameter*run.bend.ratio),gap=step*2.4;
 const candidates=[],known=new Set();
 const paths=new Map();
 for(const link of model.links)if(!isShaft(link)&&link!==l)paths.set(lineTag(link),route(link));
 const add=(name,r,spec,group)=>{
  if(!validPipeSpec(spec)||!r||r.len<.02)return;
  const key=r.corners.map(t=>t.toArray().map(n=>n.toFixed(2)).join(',')).join(';');
  if(known.has(key))return;
  known.add(key);
  paths.set(lineTag(l),r);
  const hits=routeClearances(paths,i).filter(o=>o.line===i||o.other===i);
  const low=Math.min(...r.pts.map(o=>o.y)),high=Math.max(...r.pts.map(o=>o.y));
  const feet=standPlan(r).reduce((s,t)=>s+t.price,0);
  const profile=pipeProfile(l,r);
  const cost=estimatePipeMoney(profile,r.len).total+feet;
  const score=hits.length*1e9+hits.filter(o=>o.severe).length*1e9+cost+profile.turns*4000;
  candidates.push({name,r,spec,group,hits,high,low,cost,score})
 };
 const current=clone(run.spec);
 add('Current',base,current,'current');
 if(current.via){
  const spec=clone(current);delete spec.via;delete spec.axis;
  const prev=model;
  try{model=clone(prev);storeSpec(model,l,spec);add('Automatic',buildRun(l),spec,'auto')}
  finally{model=prev}
 }
 const gen=(name,points,group,axis='direct')=>{
  const via=points.map(c=>c.toArray().map(designNumber)),spec={...current,via,axis};
  if(!validPipeSpec(spec))return;
  const r=manualRun({...run,spec},p,q,u,v,step);
  if(r.flaws.some(t=>t.includes('reversal')))return;
  add(name,r,spec,group)
 };
 const cw=isCWLine(base.service);
 for(const scale of [1.22,2.6]){
  const x=p.clone().addScaledVector(u,step*scale),z=q.clone().addScaledVector(v,step*scale);
  gen('Sloping run',[x,z],'grade');
  for(const ax of ['xyz','zyx','xzy','zxy','yxz','yzx'])gen('Square · '+ax.toUpperCase(),[x,z],'square',ax);
  const h=Math.max(x.y,z.y);
  const levels=[h+gap,h+2*gap];
  if(cw)levels.push(-step-1.75,-step*2.6-1.75);
  else if(Math.min(x.y,z.y)>2*gap)levels.push(Math.min(x.y,z.y)-gap);
  for(const y of levels)for(const j of ['x','z']){
   const m=x.clone().setY(y),n=z.clone().setY(y),c=m.clone();c[j]=n[j];
   const type=y<0?'Trench':y>h?'High rack':'Low rack';
   gen(type+' · '+y.toFixed(1)+' m',[x,m,c,n,z],type)
  }
  for(const j of ['z','x'])for(const sign of [-1,1]){
   const out=sign===1?Math.max(x[j],z[j]):Math.min(x[j],z[j]);
   const name=j==='z'?sign>0?'South':'North':sign>0?'East':'West';
   for(const offset of [gap,gap*2.7]){
    const m=x.clone(),n=z.clone();m[j]=n[j]=out+offset*sign;
    gen(name+' bypass',[x,m,n,z],name)
   }
  }
 }
 const prev=model,chosen=[],groups=new Set();
 for(const c of candidates.sort((a,b)=>a.group==='current'?-1:b.group==='current'?1:a.score-b.score)){
  if(groups.has(c.group))continue;
  groups.add(c.group);chosen.push(c);if(chosen.length===7)break
 }
 try{
  for(const o of chosen){
   model=clone(prev);storeSpec(model,l,o.spec);
   const r=calculate(),row=r.runs?.get(i),f=row?.flow;
   o.loss=f?.dp*100;o.margin=row?.grade?.low.margin;
   o.quote=r.bill?.total;o.net=r.solved?s(0):NaN;
   o.error=r.faults.find(x=>x.line===i)?.msg||r.faults[0]?.msg||'';
   o.ready=r.solved&&!o.error
  }
 }finally{model=prev;solution=calculate()}
 return {i,chosen,total:candidates.length}
}
