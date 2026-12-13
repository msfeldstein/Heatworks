const {lab}=require('../../Studio/yard_lab.cjs');
const data=lab(`
let assertions=0;
const samples=[],capture=(b,t)=>{
  const a=solution.shell,x=a.passing;
  samples.push({unit:b.name,t:clone(t),q:a.duty,flow:a.flow,inlet:a.entering,wetPart:a.wetPart,clean:a.clean,
   velocity:x.velocity,head:x.head,rho:x.rho,re:x.re,film:x.film,U:x.U,area:x.active,ua:x.ua,ps:a.zones.map(z=>z.pressure),gas:a.gas})
 },check=(ok,msg)=>{if(!ok)throw Error(msg);assertions++};
const close=(a,b,eps=1e-6)=>check(Math.abs(a-b)<eps,a+' vs '+b);
for(const fn of [demo,lakeshore,estuary,summit,canyon,cascades,helios,twin9]){
 const b=fn();run(b);
 const p=b.parts.find(o=>o.k==='cond'),prior=JSON.stringify(b),base=s(0);
 const t=p.tubePack=hxInitial(p);
 run(b);const ref=solution.shell;
 check(validBay(b)&&solution.solved&&!solution.faults.length,b.name);
 check(ref.passing.velocity>0&&ref.area>=ref.passing.active-1e-6,'active area');
 close(ref.duty,ref.capacity,.00001);
 close(handlingSpace(p).len,t.length/1000);
 const normal=clone(t),sample=()=>capture(b,t);
 sample();
 t.fouling=240;run(b);check(solution.shell.ua<ref.ua&&solution.shell.limit>=ref.limit,'fouling '+b.name);
 Object.assign(t,normal,{plug:12});run(b);check(solution.shell.passing.head>ref.passing.head&&solution.shell.passing.count<ref.passing.count,'plugs');
 sample();Object.assign(t,normal);t.air=0;run(b);check(!solution.solved&&solution.shell.fault.includes('Air removal'),'loss of air extraction');
 Object.assign(t,normal);t.plug=100;run(b);check(!solution.solved&&solution.shell.fault.includes('lanes'),'no active lanes');
 Object.assign(t,normal);t.passes=3;check(!validBay(b),'unsupported pass count');
 Object.assign(t,normal);t.wall=-1;check(!validBay(b),'negative thickness');
 Object.assign(t,normal);t.length=15000;run(b);close(dims(p)[0],15+4.15*frameFactor(p));close(handlingSpace(p).len,15);
 delete p.tubePack;run(b);check(JSON.stringify(b)===prior,'restore layout');close(s(0),base)
}
{
 const b=lakeshore();run(b);const p=b.parts[5],t=p.tubePack=hxInitial(p);
 run(b);const a=solution.shell,net=s(0),cost=s(8),ports=()=>sockets(p).filter(v=>v.service==='warm'||v.service==='cool');
 check(ports()[1].x<0,'straight return');
 t.mat=1;run(b);check(solution.shell.cost>a.cost,'premium');
 t.zones=2;t.air=2;run(b);check(ports()[1].x>0&&solution.shell.zones[0].pressure<solution.shell.zones[1].pressure,'serial pressures');
 capture(b,t);t.length=14700;t.n=56000;run(b);capture(b,t);
 check(!solution.faults.length,'sized bank');check(solution.shell.cost>2e7,'area capital');
 const f=fleetCreate(b);fleetRates(f);
 const d=dyGroup(f),u=d.units[0];close(u.wellCap,t.well*990);
 for(let i=0;i<1200;i++)dyStep(d);
 close(d.total.net,f.total.net,.0001);
 t.zones=1;t.passes=2;t.out=1;run(b);
 check(solution.faults.some(e=>e.msg.includes('overload')),'box outage can overload motor');
 t.out=0;t.zones=2;t.passes=4;run(b);check(!solution.solved&&solution.shell.fault.includes('velocity'),'excessive velocity');
 const ref=hxTubes({...t,n:20372,od:28,wall:.5,length:13400,passes:1,zones:1},20,25);
 close(ref.area,24013,4)
}
return {assertions,samples}
`);
console.log(JSON.stringify(process.argv.includes('--raw')?data:{assertions:data.assertions,cases:data.samples.length}));
