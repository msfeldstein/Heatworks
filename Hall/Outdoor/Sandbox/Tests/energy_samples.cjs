// The independent reference calculation uses the actual solver boundaries.
// Only line and pump conditions cross the interface, never a turbine state.
const {lab}=require('../../Studio/yard_lab.cjs');
const output=lab(String.raw`
function simple(i){let b=i===5?sawmill():i===6?helios():reactorPlan(i);delete b.pipework;delete b.groups;delete b.views;b.cfg.governor=0;
b.parts=b.parts.filter(p=>p.k==='mirror'||[1,5,6,8,9,10,11].includes(p.id));b.links=b.links.filter(l=>b.parts.some(p=>p.id===l[0])&&b.parts.some(p=>p.id===l[2]));b.links.push([1,'s0',5,'i'],[6,'w0',8,'f']);if(!b.links.some(isShaft))b.links.push([5,'R',10,'drive']);const prev=model;model=b;const r=shaftLayout(b,5,1.65);model=prev;return r.b||b}
const data=[];
for(let i=0;i<7;i++){
 const b=simple(i);run(b);
 if(!validBay(b)||!live)throw Error('Failed to build calibration loop '+i+' '+solution.faults.map(q=>q.msg));
 const losses={};
 for(const [j,r] of solution.runs)if(r.at)losses[r.at[1]]={dp:r.flow.dp,dh:r.flow.dh};
 data.push({name:b.name,losses,thermal:s(57),steam:s(58),base:s(60),temp:s(61),
  feed:solution.banks.get(8).liftEfficiency,eff:find(5).eta/100,gen:find(10).eta/100,cond:s(15)*.01,
  heat:s(58),h:game.linePort(0,0,0,2),s:game.linePort(0,0,0,3),flow:s(4),quality:s(6),
  turbine:s(25),reject:s(5),pump:s(42),gross:s(3),others:s(14)-s(42),net:s(0),eta:s(1)})
}
return data
`);
console.log(JSON.stringify(output))
