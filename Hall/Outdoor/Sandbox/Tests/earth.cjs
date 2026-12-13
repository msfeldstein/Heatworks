const {lab}=require('../../Studio/yard_lab.cjs'),assert=require('node:assert/strict');
lab(`
const base=lakeshore(),g=fitGrade(base,[6]),p=gradeQuantities(g);
assert(p.area===630&&p.cut===4252.5&&p.fill===0);assert(Math.abs(p.concrete-683.76)<1e-7);
assert(Math.abs(p.cost-402746.4)<1e-4);
assert.equal(gradeQuantities({...g,y:2}).fill,787.5);
const net0=run(base).solved&&s(0),before=civilCost(base);
const {trial}=reviseGrade(base,g,-1,[6]);
assert(validBay(trial)&&trial.parts.find(p=>p.id===6).y===-6);
const solved=run(trial);assert(solved.solved&&!solved.faults.length);
assert(Math.abs(net0-s(0))>.01);assert(Math.abs(civilCost(trial)-before-p.cost)<1e-4);
console.log('Lakeshore net before/after MW',net0,s(0),'cut m³',p.cut,'estimate',p.cost);
const saved=JSON.parse(JSON.stringify(trial));assert(validBay(saved));
assert(reviseGrade(trial,null,0).error);
assert(reviseGrade(trial,g,-1).error);
assert(reviseGrade(base,{...g,w:3},-1,[6]).error);
assert(reviseGrade(base,{...g,y:-19},-1,[6]).error);
assert(reviseGrade(base,{...g,x:-1500},-1).error);
const locked=clone(base);locked.parts.find(p=>p.id===6).fixed=true;
assert(reviseGrade(locked,g,-1,[6]).error);
const plan=copySelection(trial,[6]);assert(plan.grades&&validBay(plan));
assert(!layoutPlan(trial,{x:-685,y:0,z:315},1)); // tower beyond the south boundary
for(let turn=0;turn<4;turn++){
 const moved=layoutPlan(trial,{x:-685,y:0,z:0},turn);assert(moved&&validBay(moved));
 assert.equal(moved.grades[0].w,turn%2?g.d:g.w);
 const copies=stampSelection(base,plan,{origin:{x:-365,z:-72,y:-6},turn,cols:2,dx:90});
 assert(copies.b,copies.error);assert.equal(copies.b.grades.length,2);
}
assert(!copySelection(trial,[4,5]).grades);
const rect={w:-100,e:100,n:-100,s:100},cuts=[g,{...g,x:50},{...g,x:-100}];
const pieces=trimApron(rect,cuts);
assert.equal(pieces.reduce((sum,b)=>sum+(b.e-b.w)*(b.s-b.n),0),40000-630*2.5);
for(const [i,a] of pieces.entries())for(const b of pieces.slice(i+1).concat(cuts.map(gradeBox)))assert(a.w>=b.e||a.e<=b.w||a.n>=b.s||a.s<=b.n);
const drop=reviseGrade(trial,null,0,[6]);assert.deepEqual(drop.trial,base);
console.log('PASS pit roundtrip, boundaries, lock, slab, cut and fill, cost, paving partition and plan transforms')
`,{assert})
