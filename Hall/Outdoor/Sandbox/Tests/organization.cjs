const {lab}=require('../../Studio/yard_lab.cjs'),assert=require('node:assert/strict');
lab(`
const a=lakeshore();
a.layers=[{id:1,name:'Main train',parent:0,ids:[2,10]},{id:2,name:'LP deck',parent:1,ids:[4,5,12]}];
assert(validBay(a));assert.deepEqual(layerParts(a,1),[2,10,4,5,12]);
for(const fail of [p=>p[0].parent=2,p=>p[1].parent=2,p=>p[1].ids.push(2),p=>p[0].name='<bad>',p=>p[0].parent=44]){
 const bad=clone(a);fail(bad.layers);assert(!validBay(bad))
}
const plan=copySelection(a,[4,5,12]);
assert(validBay(plan)&&plan.layers.length===2);
for(const k of ['x','z']){
 const f=reflectedPlan(plan,k);assert(f&&validBay(f));const back=reflectedPlan(f,k);
 assert.deepEqual(back,plan);
 for(let turn=0;turn<4;turn++){
  const snap=stampSelection(a,f,{origin:{x:-190,y:27,z:145},linkSource:[4,5,12],cols:2,dx:110,turn});
  const b=snap.b;assert(b,snap.error);assert(validBay(b));assert.equal(b.layers.length,6);
  assert.equal(b.patterns.length,3);
  const q=id=>b.parts.find(p=>p.id===id),id=snap.groups[1][1],old=clone(b),anchor=q(id).x;
  q(5).eta=82;q(5).alias='Second';q(5).rows=[];
  assert(!patternEdits(old,b));assert.equal(q(id).eta,82);assert.equal(q(id).x,anchor);assert(!q(id).alias);
  const saved=JSON.parse(JSON.stringify(b));assert(validBay(saved));
  q(5).eta=83;q(id).eta=84;assert(patternEdits(saved,b));
  assert(!patternJoin(b,[2,5]));assert(!patternJoin(b,[5,892]));
 }
}
const b=clone(a);assert(changeLayout(b,[4,5],rigidMove(b.parts[0],new V(0,1,75)),true));
assert.equal(b.layers.length,4);assert(validBay(b));
assert.equal(copySelection(b,[6]).layers,undefined);
console.log('PASS layer membership, invalid trees, linked arrays, conflicts, reflection and persistence')
`,{assert})
