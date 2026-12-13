const {lab}=require('../../Studio/yard_lab.cjs'),assert=require('node:assert/strict');
lab(`
const source=lakeshore(),orig=JSON.stringify(source);
function link(b,i,j,k,d){
 const t=driveSpan(b,i,j,k,d);
 assert(t.trial,t.error);assert(validBay(t.trial));return t.trial
}
let b=link(source,4,5,'x',20);b=link(b,5,12,'x',20);
const at=(b,id)=>b.parts.find(p=>p.id===id);
assert(driveSpan(b,4,12,'x',40).error);
assert(driveSpan(b,4,5,'x',-2000).error);
assert(driveSpan(b,4,4,'z',0).error);
assert(driveSpan(b,4,5,'y',Infinity).error);
assert.equal(JSON.stringify(source),orig);
const locked=clone(b);at(locked,12).fixed=true;
assert.match(driveSpan(locked,4,5,'x',21).error,/locked/);
assert.equal(at(link(locked,5,4,'x',-21),4).x,-26);
const malformed=clone(b);malformed.spans[0].a=999;assert(!validBay(malformed));
const changed=link(b,5,4,'x',-23.45);
assert.equal(at(changed,4).x,-28.45);
assert(validBay(JSON.parse(JSON.stringify(changed))));
assert.equal(at(link(b,4,5,'x',25),12).x,20);
const selection=copySelection(b,[4,5,12]);assert.equal(selection.spans.length,2);
assert.equal(copySelection(b,[4]).spans,undefined);
for(let turn=0;turn<4;turn++){
 const r=layoutPlan(selection,{x:-190,z:60,y:24},turn);
 assert(r&&validBay(r));assert.equal(r.spans[0].k,turn%2?'z':'x');
 const placed=stampSelection(b,selection,{origin:{x:-200,z:50,y:24},turn,rows:2,dz:100});
 assert(placed.b,placed.error);assert.equal(placed.b.spans.length,6);
 for(const edge of placed.b.spans.slice(2))assert(placed.groups.some(g=>g.includes(edge.a)&&g.includes(edge.b)));
}
const copy=clone(b);
assert(changeLayout(copy,[4,5,12],rigidMove(at(b,4),new V(0,0,55)),true));
assert.equal(copy.spans.length,4);assert(validBay(copy));
assert(changeLayout(copy,[12],rigidMove(at(copy,12),new V(-1.5,2,0))));
assert.equal(at(copy,4).x,-26.5);assert.equal(at(copy,4).y,27);
assert.equal(at(copy,12).y,29);assert(validBay(copy));
assert.equal(at(copy,13).x,-25);
const dropped=clone(b);dropped.parts=dropped.parts.filter(p=>p.id!==5);
pruneSpans(dropped);assert(!dropped.spans);
for(let i=0;i<50;i++){
 const d=i*.125+18.5,r=link(b,4,5,'x',d);
 assert.equal(at(r,12).x,d-5);
}
console.log('PASS driving dimensions: chains, rotation, arrays, reverse, locks, ranges, roundtrip and pruning');
`,{assert});
