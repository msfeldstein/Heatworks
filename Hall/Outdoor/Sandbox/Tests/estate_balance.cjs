const {lab}=require('../../Studio/yard_lab.cjs');
const result=lab(String.raw`
function eightRows(){
 const all=[lakeshore,estuary,northChannel,highMoor,willow,railMill,intertie,highLine];
 return all.map((f,j)=>{
  const b=f(),a=layoutBounds(b.parts).getCenter(new V()),p=b.parts[0];
  const u=layoutPlan(b,{x:p.x+Math.round(75-(j%4)*445-a.x),y:0,z:p.z+Math.round(Math.floor(j/4)*530-a.z-265)},0);
  if(!u)throw Error('cannot place '+b.name);
  return {id:j+1,include:true,unit:u}
 })
}
const eight=stationAssembly('Eight units',eightRows(),1,9);
let checks=0,roads=0,budgets=0,poses=0;
function check(v,why){if(!v)throw Error(why);checks++}
const near=(a,b,e=1e-7)=>Math.abs(a-b)<e;
const badBasin=[{use:NaN},{rise:41},{rate:-1},{draw:501},{inlet:41},{out:80},[],{invalid:3},null];
for(const invalid of badBasin){
 const b=demo();b.cfg.basin=invalid;check(!validBay(b),'invalid water save')
}
for(const setting of [null,{mode:5},{hold:-1},{time:0},{lens:10},{light:4}]){
 const b=demo();b.views=autoFlight(b);const v=b.views[0];
 v.ride=setting?{...v.ride,...setting}:null;check(!validBay(b),'invalid camera')
}
for(const f of [lakeshore,willow,highMoor,canyon,cascades,summit,helios,sawmill,railMill,intertie,twin9,northChannel,estuary,doubleNetwork,highLine,demo,northbank,()=>eight]){
 const b=f();run(b);const prior=JSON.stringify(b),net=s(0);
 check(live&&validBay(b),'operating gallery plant');
 const status=stationReport(b);
 check(JSON.stringify(b)===prior&&status.totals.ready>0,'forecast does not annotate saved records');
 const views=autoFlight(b),sheet=flightSheet(views);
 check(validBay({...b,views}),'generated route');
 for(const a of sheet.frames){
  for(let i=0;i<60;i++){
   const k=flightPose(sheet,a.start+i/60*(a.end-a.start));
   poses++;
   check(k.i===a.i&&Number.isFinite(k.eye.length()+k.aim.length()+k.yaw+k.lens),'finite camera');
   check(near(k.eye.distanceTo(k.aim),k.range,.00001),'focal distance');
   if(!i)check(k.eye.distanceTo(a.eye)<.00001,'key pose')
  }
 }
 const zone=coverInputs(b),trees=clearStand(zone);
 check(trees.every(([x,z])=>!zone.zones.some(([a,b,c,d])=>x>a&&x<c&&z>b&&z<d)),'no growth near equipment');
 const scene=roadScene(b,solution.paths);
 for(const k of ['near','west','north','south','east']){
  const o=connectRoad(scene,k);
  if(!o)continue;
  const copy=clone(b);
  copy.sitePlan??={runs:[],props:true,auto:true};
  const count=copy.sitePlan.runs.length,before=civilCost(copy);
  copy.sitePlan.runs.push(...o.runs);
  check(validBay(copy)&&near(civilCost(copy),before+o.price,.01),'road quote');
  check(siteConflicts(copy,solution.paths).every(v=>v.idx<count),'road clearance · '+copy.name+' / '+k);
  check(o.runs.every(r=>patchInfo(r).valid),'plot bounds');roads++
 }
 if(!b.district){
  for(const v of [{rate:.01,use:175,inlet:20,draw:5,out:34,rise:6},{use:0,rate:2.5,inlet:12,draw:10,out:35,rise:9}]){
   const matrix=basinCompare(b,v);
   check(near(s(0),net),'restore active solver');
   for(const row of matrix.flat()){
    budgets++;
    check(!!row.water,'water trace');
    const {actual:a,river,exceeded}=row.water;
    check(near(a.cost*1e6,a.makeup*a.hours*a.rate,.01),'makeup cost');
    check(near(a.rate,v.rate),'tariff');
    check(!exceeded.length||!row.ready,'exceeded cap blocks start');
    if(river)check(near(a.inlet,v.inlet)&&near(a.out,a.inlet+a.reject/4.18/a.draw,.0001),'river heat')
   }
  }
 }
 check(prior===JSON.stringify(b)&&near(s(0),net),'study isolation')
}
const b=layoutPlan(cascades(),{x:-1340,z:202,y:0},0);run(b);
check(live&&s(34)>2500&&near(s(34),shorePath(b.parts.find(p=>p.k==='river')).total),'western reach');
const r=stationReport(eight);
check(validBay(eight)&&r.totals.ready===8&&near(r.totals.net,4336.834,.01),'eight plants');
check(!addStationUnit(eight,demo()).b,'ninth blocked');
check(!validBay({...eight,district:{...eight.district,serial:8}}),'ID reuse');
return {checks,roads,budgets,poses}
`);
console.log(result);
