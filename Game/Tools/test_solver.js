const fs=require('node:fs'),assert=require('node:assert/strict');
const g=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('Preview/sim.wasm'))).exports;
const s=g.stat;
const near=(a,b)=>assert(Math.abs(a-b)<1e-6);
g.reset(1);near(s(0),169.29914971);
g.edit(1,1);near(s(0),180.20150689);
near(s(22),17.0953195);
assert.equal(s(18),4);
const record=()=>Array.from({length:57},(_,i)=>s(i));
const old=record();
g.quote(3);near(g.quoted(0),185.41894034);near(g.quoted(9)-s(9),2.49289185);
near(g.quoted(35),6.13658052);near(g.quoted(38),.18856524);
assert.deepEqual(record(),old);assert.equal(g.get(8),0);
near(s(35),11.04584493);near(s(40)+s(41),8.04*s(3)/686);
const dims=[2,6,4,3,3,2,2,2,6,3,4,3];
const n=dims.reduce((a,b)=>a*b);
let pass=0;
for(let k=12;k<20;k++)g.put(k,g.get(k));
for(let i=0;i<n;i++){
 let j=i;
 for(let k=0;k<12;k++){g.put(k,j%dims[k]);j=Math.floor(j/dims[k])}
 assert(g.commit());
 assert(Math.abs(s(2)-(450-s(5))/4.5)<.0001);
 assert(s(3)>s(0)&&s(0)>0&&s(2)>s(1));
 assert(Math.abs(s(12)-s(10)-s(11)-s(8)*.0943929257432557-s(9))<1e-6);
 let sum=0;for(let x=40;x<=48;x++){assert(s(x)>=0);sum+=s(x)}
 near(sum,s(14));near(s(3)-sum,s(0));near(s(0)*s(49)*s(50)/1e6,s(12));
 near(s(38)+s(39)+s(55)+s(56),s(11));near(s(39),s(51)*s(49)*.30*304.7/229.594/1e6);
 near(s(35),(s(36)+s(37))/2);near(s(54),s(35)*.0943929257432557);
 near(s(35),[22.5,57.5,80,12.5,12.5,12.5][g.get(8)]*275*3.41214163/2500*304.7/232.957);
 assert(s(35)>0&&s(35)<=s(8)&&s(38)>0);
 if(g.get(8)===1)near(s(40)+s(41),s(3)*.02);
 if(g.get(8)>=2)near(s(39),0);
 if(g.get(8)>=3){
  assert(Math.abs((s(28)-s(27))*4.18*s(29)-s(5))<1e-6);
  assert(s(20)===0&&s(31)>0&&s(32)>0);near(s(31),s(40));near(s(41),0);
  assert.equal(!!s(33),s(28)<=34&&s(28)-s(27)<=10&&s(29)<=s(30));
  assert(!s(21)||s(33));
  assert(({5:32.88,8:41.51,12:49.42,18:57.80})[s(15)]>=s(28)+6);
 } else assert(s(33)===1&&s(29)===0&&s(32)===0);
 pass+=s(21)
}
g.put(12,g.get(13));assert(!g.commit());
g.reset(1);g.edit(1,1);for(let i=0;i<3;i++)g.edit(8,1);
assert.equal(s(21),1);
const pump=s(31),cap=s(32);
assert(g.place(6,111)&&s(31)<pump&&s(32)<cap);
g.edit(4,-1);assert(!s(33)&&!s(21));
console.log('PASS',n,'operating points,',pass,'feasible designs');
// Every steam path at each cooling / weather combination and investment scope.
let count=0;
for(let kind=0;kind<4;kind++){
 g.reset(1);g.switchSource(kind);
 for(let k=0;k<22;k++)g.put(k,g.get(k));
 const d=[kind===3?1:2,kind===3?1:6,4,3,3,2,2,2,6];
 const cases=d.reduce((a,b)=>a*b,1);
 for(let i=0;i<cases;i++){
  let j=i;
  for(let k=0;k<9;k++){g.put(k,j%d[k]);j=Math.floor(j/d[k])}
  g.put(9,i%3);g.put(10,i%7);g.put(11,(i>>3)%3);
  for(let scope=0;scope<=1;scope++){
   g.put(21,scope);assert(g.commit());count++;
   near(s(2),100*(1-s(5)/s(58)));near(s(1),100*s(0)/s(57));
   near(s(3),s(59)+(s(23)+s(24)+s(25))*.985);
   let aux=0;for(let k=40;k<=48;k++){assert(s(k)>=0);aux+=s(k)}
   near(s(0)+aux,s(3));near(s(12),s(0)*s(49)*s(50)/1e6);
   near(s(9),s(12)-s(11)-s(10)-s(8)*.0943929257432557);
   near(s(64),(s(50)-s(65))*s(0)*s(49)/1e6);
   if(scope){near(s(9),s(64));near(s(8),s(63))}else assert(s(8)<s(63));
   near(s(10),s(66)*s(49)/1e6*(kind===1?s(68):s(57)*3.41214163));
   if(kind===3){near(s(10),0);near(s(4),520*.17597569800776275)}
   if(kind===2){near(s(59),442);assert(s(4)<=145&&s(58)<=535.00001)}
   if(g.get(8)>=3)near((s(28)-s(27))*4.18*s(29),s(5));
   assert(s(0)>0&&s(11)>0&&s(65)>0&&s(58)+s(59)<=s(57)+1e-6);
  }
 }
}
g.put(20,4);assert(!g.commit());g.put(20,3);g.put(0,1);assert(!g.commit());
console.log('PASS',count,'multi-source steam, cooling, load and investment checks')

