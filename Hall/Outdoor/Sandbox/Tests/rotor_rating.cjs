const {lab}=require('../../Studio/yard_lab.cjs');
const result=lab(`
let assertions=0,worstPower=0;const data=[];
const check=(ok,message)=>{if(!ok)throw Error(message);assertions++};
const near=(a,b,e=1e-7)=>check(Math.abs(a-b)<=e,a+' vs '+b);
for(const fn of [demo,lakeshore,estuary,summit,canyon,cascades,splitExample,helios,twin9]){
 const b=fn();run(b);const original=JSON.stringify(b),base=s(0);
 const parts=b.parts.filter(p=>turbines.includes(p.k));
 for(const p of parts)p.rotor=rtInitial(p,solution);
 run(b);check(!solution.faults.length&&solution.rotors.size===parts.length,b.name+' default package');
 for(const p of parts){
  const q=solution.rotors.get(p.id);p.rows=rtAutoRows(p,q);p.rotor.sliding=1;
  check(p.rows?.length===p.rotor.pairs,'pressure pairs');
  const [w,,h]=dims(p),ports=sockets(p);
  near(ports.find(a=>a.key==='R').x,w/2);near(ports.find(a=>a.key==='i').y,h);
  near(ports.find(a=>a.key==='L').y,4*frameFactor(p));
  check(handlingSpace(p).vertical&&handlingSpace(p).box.max.y>h+p.y,'lift')
 }
 const frozen=JSON.stringify(b);check(validBay(JSON.parse(frozen)),'saved structure');
 for(const load of [1,.75,.55]){
  run(b,load);
  check(solution.solved&&!solution.faults.length&&solution.rotorPasses<=6,b.name+' · '+load);
  for(const p of parts){
   const q=solution.rotors.get(p.id);
   near(q.stages.reduce((sum,z)=>sum+z.dh,0),q.work,1e-5);
   near(q.area*q.axial,q.volume);near(q.torque*q.rpm*Math.PI/30,q.kw);
   check(q.rows.length===p.rows.length&&q.stages.at(-1).dest===q.exit&&q.inertia.energy>0,'actual row states');
   data.push({plant:b.name,k:p.k,t:p.rotor,kg:q.kg,rpm:q.rpm,rows:q.rows,
    pin:q.pin,h:q.h,pex:q.exit,work:q.work,axial:q.axial,tip:q.tip,stress:q.stress,kw:q.kw})
  }
  check(JSON.stringify(b)===frozen,'mechanics preserve user settings');
 }
 b.processNet=pxPlan(b,1);run(b);
 const f=fleetCreate(b);
 for(const load of [100,75,55]){
  run(b,load/100);const expected=s(0);f.rows[0].load=load;fleetRates(f);
  check(f.total.online===1&&f.cycle.ok,b.name+' connected '+f.cycle.error);
  near(expected,f.total.net,.001);worstPower=Math.max(worstPower,Math.abs(expected-f.total.net))
 }
 delete b.processNet;for(const p of parts){delete p.rotor;p.rows=[]}run(b);
 near(s(0),base);check(JSON.stringify(b)===original,'legacy round trip')
}
{
 const b=lakeshore();run(b);const p=b.parts[3];p.rotor=rtInitial(p,solution);run(b);
 const s0=s(0),cost=s(8),t=p.rotor,design=clone(t);
 t.flows=1;run(b);check(s(0)<s0-7&&solution.rotors.get(4).axial>320,'single flow penalty');
 t.span=210;run(b);check(solution.faults.some(x=>x.msg.includes('Exit area')),'choked annulus');
 Object.assign(t,design);t.clearance=3;run(b);const dirty=s(0);
 t.seal=2;run(b);check(dirty<s0&&s(0)>dirty&&s(8)>cost,'seal economics');
 t.stages=[null,{span:10,angle:0,blades:40,guides:48}];run(b);check(solution.faults.some(x=>x.msg.includes('throat velocity')),'constrained interstage');
 delete t.stages;Object.assign(t,design);
 t.pairs=0;check(!validBay(b),'reject impossible count');t.pairs=5;
 t.bore=240;run(b);check(solution.faults.some(x=>x.msg.includes('torsion')),'shaft shear');
 Object.assign(t,design);const gen=b.parts.find(o=>o.k==='gen');
 gen.rpm=3600;run(b);check(solution.faults.some(x=>x.msg.includes('Tip speed')),'overspeed');
 gen.rpm=1800;run(b);near(s(0),s0);
 const hp=b.parts[1];hp.rotor=rtInitial(hp,solution);run(b);hp.rows=rtAutoRows(hp,solution.rotors.get(hp.id));
 run(b,.55);check(!solution.solved,'fixed pressure infeasible');
 hp.rotor.sliding=1;run(b,.55);check(solution.solved&&!solution.faults.length,'sliding ratio recovers');
 run(b);const f=fleetCreate(b);fleetRates(f);const d=dyGroup(f),u=d.units[0];
 check(u.config.inertia>5,'modeled inertia');
 dyTrip(u,'breaker');for(let i=0;i<2200;i++)dyStep(d);
 near(u.read.rpm,3);near(u.read.gearLoad,32);
 for(let i=0;i<1600;i++)dyStep(d);
 near(u.read.rpm,0);near(u.read.gearLoad,0)
}
return {assertions,worstPower,data}
`);
console.log(JSON.stringify(process.argv.includes('--raw')?result:{assertions:result.assertions,cases:result.data.length,worstMW:result.worstPower}));