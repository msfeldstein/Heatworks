const {lab}=require('../../Studio/yard_lab.cjs'),assert=require('node:assert/strict');
lab(`
const b=lakeshore(),raw=fitShop(b,[],run(b).paths),net=s(0),cost=civilCost(b);
const kit=equipHall(b,raw);
assert.equal(raw.length,12);assert.equal(kit.length,22);
b.sitePlan??={auto:true,props:true,runs:[]};b.sitePlan.runs.push(kit);
const h=houseInfo(kit),lift=hallLift(h);
assert.equal(h.fit.y,27);
assert.equal(floorAt(b,lift.x,lift.z,0),null);
assert.equal(floorAt(b,lift.x,lift.z,27),27);
assert.equal(floorAt(b,200,200,27),null);
assert(civilCost(b)>cost+h.fit.allowance);
for(let fan=0;fan<=16;fan++){
 kit[16]=fan;
 assert(run(b).solved);assert(Math.abs(s(0)-net+fan*.015)<1e-9);
 assert.equal(hallVentKW(b),fan*15);
}
for(const pitch of [40,70,100,140,200]){
 kit[12]=pitch;
 const h=houseInfo(kit);
 for(let i=1;i<=h.fit.bays;i++){
  kit[18]=i;kit[19]=1;
  const x=houseInfo(kit),cut=hallHatch(x);
  assert(cut[2]>cut[0]&&cut[0]>-x.len/2&&cut[2]<x.len/2&&validBay(b));
  const p=shopLocal(x,-x.len*.5+.64+i*x.fit.grid,0),result=snapGrid(b,p,.1);
  assert(result&&Math.abs(result.x-p.x)<1e-5&&Math.abs(result.z-p.z)<1e-5)
 }
}
for(const [index,value]of [[12,12],[13,1010],[14,0],[15,2],[16,17],[17,7],[18,50],[19,2],[20,999],[21,12]]){
 const t=clone(b);t.sitePlan.runs.at(-1)[index]=value;assert(!validBay(t))
}
for(let turn=0;turn<4;turn++){
 const shifted=layoutPlan(b,{x:-700,y:0,z:0},turn);
 assert(validBay(shifted));assert.equal(hallVentKW(shifted),240);
 assert(run(shifted).solved)
}
assert(Math.abs(run(lakeshore()).solved&&s(0)-net)<1e-8);
const c=lakeshore(),g=fitGrade(c,[6]),pit=reviseGrade(c,g,-1,[6]).trial;
const pull=b=>serviceStudy(b,b.parts.find(p=>p.id===6),run(b).paths);
assert(pull(pit).obstructions.some(o=>o.note==='Retaining wall'));
const extended=reviseGrade(pit,allowanceForPull(pit,g,pit.parts.find(p=>p.id===6)),0).trial;
assert(!pull(extended).obstructions.length);
assert(civilCost(extended)>civilCost(pit));
console.log('PASS 17 ventilation load points, 5 frame spacings, hatch sweep, grid, lifts, 4 rotations, retaining wall and extension')
`,{assert})
