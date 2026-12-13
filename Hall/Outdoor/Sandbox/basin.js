// Per-unit water balance. Empty entries track the site's climate defaults.
// A zero is a hard constraint, and differs from leaving the field empty.
const waterBounds={use:50000,draw:500,rise:40,out:65,inlet:40,rate:100};
const waterDefaultRate=.30*304.7/229.594;
function validBasin(o){
 return o===undefined||o&&typeof o==='object'&&!Array.isArray(o)&&
  Object.entries(o).every(([k,v])=>Object.hasOwn(waterBounds,k)&&Number.isFinite(v)&&v>=0&&v<=waterBounds[k])
}
function basinDefaults(weather){
 const heat=hxDesignDuty(),bank=s(69);
 return {use:(weather===2?210:500)*heat/275,draw:[9,11,7][weather]*bank/8,
  rise:10,out:34,inlet:[18,8,27][weather],rate:waterDefaultRate}
}
function basinSnapshot(){
 const a=model.cfg.basin||{},w=model.cfg.weather,river=model.parts.some(p=>p.k==='river');
 const rate=a.rate??waterDefaultRate;
 const fall=river?s(28)-s(27):0;
 const actual={use:s(20),draw:river?s(29):0,rise:fall,out:river?s(28):0,inlet:river?s(27):0,
  makeup:s(51),reject:s(5),fan:s(41),pump:s(40),cost:s(39),heat:s(57),net:s(0),hours:s(49),rate};
 const limits={...basinDefaults(w),...a,use:s(67),draw:river?s(30):0};
 const exceeded=['use',...river?['draw','out','rise']:[]].filter(k=>actual[k]>limits[k]);
 return {actual,limits,exceeded,river}
}
function basinIssue(){
 const {actual,limits,exceeded}=basinSnapshot();
 const cause={use:['Evaporation','m³/h'],draw:['Withdrawal','m³/s'],out:['Outfall','°C'],rise:['River rise','K']};
 const text=exceeded.map(k=>{
  const [what,unit]=cause[k];
  return what+' '+actual[k].toFixed(2)+' > '+limits[k].toFixed(2)+' '+unit
 });
 return (text.join(' · ')||'Cooling limit exceeded')+'. See Water budget.'
}
function basinChange(b,spec,all=false){
 if(!validBasin(spec))throw Error('Invalid water assumptions');
 const write=q=>{
  if(Object.keys(spec).length)q.cfg.basin={...spec};
  else delete q.cfg.basin
 };
 write(b);
 if(all&&b.district)for(const r of b.district.others)write(r.unit)
}
function basinCompare(b,settings){
 return fleetScope(()=>{
  const trial=clone(unitOnly(b));
  basinChange(trial,settings);
  const results=[];
  for(const w of [0,1,2]){
   const rows=[];
   for(const pct of [55,65,75,85,95,100]){
    const m=trialReading(trial,w,pct);
    rows.push({...m,water:m.solved?basinSnapshot():null})
   }
   results.push(rows)
  }
  return results
 })
}
