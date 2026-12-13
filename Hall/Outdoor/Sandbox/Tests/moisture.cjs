const {lab}=require('../../Studio/yard_lab.cjs');
const result=lab(`
let count=0,worst=0;const samples=[];
const check=(yes,msg)=>{if(!yes)throw Error(msg);count++};
const near=(a,b,tol=1e-6)=>check(Math.abs(a-b)<tol,a+' vs '+b);
for(const fn of [lakeshore,estuary,demo,helios,canyon,summit,twin9]){
 const b=fn();run(b);const p=b.parts.find(p=>p.k==='rh'),net=s(0),old=JSON.stringify(b),cap=s(63);
 p.msr=msInitial();run(b);
 check(validBay(JSON.parse(JSON.stringify(b)))&&s(63)>cap,'vessel rating and cost');
 const save=JSON.stringify(b);
 const t=p.msr;
 for(const capture of t.steam?[0,75,90,99,100]:[0,99]){
  t.capture=capture;
  for(const load of [1,.75,.55]){
   run(b,load);const q=solution.vessels.get(p.id);
   check(solution.solved&&!solution.faults.length,b.name+' '+capture+' '+load);
   const cold=b.links.findIndex(l=>l[2]===p.id&&l[3]==='i'),m=solution.runs.get(cold).flow.mass;
   near(q.m,m);near(q.forward+q.drain,m);
   near(q.heat,game.reheatReading(q.b,q.i,6)*s(4)*bm8(q.b,4,0,0)*.001,2e-5);
   near(q.w.p-q.out.p,q.dp,1e-6);
   near(q.h0,game.reheatReading(q.b,q.i,3),.00001);
   const mass=cycleLedger().links;near(m-q.drain,b.links.reduce((v,l,i)=>l[0]===p.id&&l[1]==='s'?v+mass.get(i):v,0),1e-5);
   samples.push({...q,load,capture,name:b.name})
  }
 }
 p.msr=JSON.parse(save).parts.find(t=>t.id===p.id).msr;
 run(b);b.processNet=pxPlan(b,1);
 function station(){
  const f=fleetCreate(b);fleetRates(f);
  check(!f.cycle.error&&f.total.online>0,b.name+' '+f.cycle.error);
  near(f.cycle.balance,0,.00001);near(f.total.net,s(0),.0001);
  worst=Math.max(worst,Math.abs(f.total.net-s(0)));
  const v=f.cycle.nodes.find(n=>n.part===p.id);
  if(p.msr)near(v.drains,solution.vessels.get(p.id).drain,.001)
 }
 station();msChange(b,p,null);run(b);station();near(s(0),net);
 msChange(b,p,msInitial());run(b);station();
 delete b.processNet;
 p.msr.capture=-1;check(!validBay(b),'reject corrupt capture');
 p.msr.capture=99;p.msr.tubes=1;check(!validBay(b),'reject bad tube count');
 delete p.msr;run(b);near(s(0),net);check(JSON.stringify(b)===old,'undo')
}
const b=lakeshore();run(b);const p=b.parts[2];
for(const [field,value,issue]of [['drain',40,'flooded'],['foul',90,'area'],['source',240,'temperature'],['tubes',12500,'fit']]){
 p.msr=msInitial();p.msr[field]=value;run(b);check(solution.faults.some(e=>e.msg.includes(issue)),issue)
}
return {samples,count,worst}
`);
console.log(process.argv.includes('--raw')?JSON.stringify(result):[result.count,result.samples.length,result.worst]);
