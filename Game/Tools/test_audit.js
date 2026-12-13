// Verify topology independently of the game's required-mask table. All tiles placed.
const assert=require('node:assert/strict'),fs=require('node:fs');
const g=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('Preview/sim.wasm'))).exports;
const s=g.stat,read=g.sample;
const near=(x,y,tol=.0001)=>assert(Math.abs(x-y)<tol,x+' disagrees with '+y);
function set(fields){
 for(let i=0;i<29;i++)g.put(i,fields[i]??g.get(i));
 assert(g.commit())
}
const valid=new Set();
const pair=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[4,6],[0,2],[0,3],[1,3],[1,4],[2,4],[0,4],[0,6],[1,5],[1,6],[2,5],[2,6],[3,5],[3,6],[5,6]];
const paths=[[1,2,3],[1,3],[1,2],[2,3],[1],[2],[3]];
g.reset(1);set({0:0,27:1});
for(let i=0;i<paths.length;i++){
 const path=[0,...paths[i],4,5,0];
 let bits=1<<6;
 for(let j=1;j<path.length;j++){
  const k=pair.findIndex(p=>p.includes(path[j])&&p.includes(path[j-1]));
  assert(k>=0);bits|=1<<k
 }
 g.wire(i);assert.equal(bits,g.get(19));assert(s(75));valid.add(bits);
 set({19:0});
 pair.forEach(([a,b],j)=>{if(bits&(1<<j))assert(g.link(b,a))});
 assert.equal(g.get(23),i);assert.equal(s(26),1)
}
g.wire(0);set({});
// Each possible mask under the matching train if recognized, otherwise the default.
for(let mask=0;mask<2**21;mask++){
 g.put(19,mask);
 const k=[...valid].indexOf(mask);
 g.put(23,k<0?0:k);
 assert(g.commit());assert.equal(!!s(26),k>=0);if(k<0)assert(!s(21)&&!s(75))
}
console.log('PASS 2,097,152 undirected pipe masks, seven connected condensing routes');
let cases=0,starts=0,overdraw=0;
const mid=[0,1,2,3],low=[0,1,2];
for(const [kind,steam] of [[0,0],[0,1],[0,2],[1,0],[2,0],[3,0]]){
 g.reset(1);g.switchSource(kind);set({22:steam,27:1});
 for(let r=0;r<7;r++){
  const tr=paths[r],single=tr.length===1,regen=kind!==3&&!single;
  for(const h of (single?[0,5,6,7]:[0,1,2,3,4])){
   set({24:h});g.wire(r);
   for(const rh of (regen?[0,1]:[0]))for(const n of (regen?[0,1,2,3,4,5]:[0]))
   for(const hi of (tr.includes(1)&&!single?mid:[1]))for(const lo of (r===0||r===3?low:[1]))
   for(let e=0;e<2**tr.length;e++)for(const target of (h>=5?[0]:[1,2,3,4])){
    const fields={0:rh,1:n,2:hi,3:lo,26:target,4:1};
    tr.forEach((machine,j)=>fields[machine+4]=(e>>j)&1);set(fields);cases++;
    assert(s(26));assert(!(s(74)&512));assert.equal(!!s(21),!!(s(75)&&s(76)));
    if(s(21))starts++;
    if(s(74)&32){overdraw++;assert(!s(21))}
    if(!single)assert.equal(s(88)>=s(87),!!(s(74)&32));
    near(s(86),0,.00001);
    near(s(58)+s(42)*.96,s(23)+s(24)+s(25)+s(78)+s(5),.00001);
    near(s(0)+s(14),s(3));near(100*(s(0)+s(78))/s(57),s(79));
    near(s(12)-s(10)-s(11)-s(8)*.0943929257432557,s(9));
    assert(s(79)<=100&&s(0)>0&&s(5)>=0&&s(85)>=0&&s(78)>=0);
    assert.equal(!!g.samples(7),!r);assert.equal(!!g.samples(8),!single);
    const enthalpy=(leg,end)=>read(leg,end?g.samples(leg)-1:0,2);
    const drop=leg=>enthalpy(leg,false)-enthalpy(leg,true);
    near(drop(4)*s(4)/1000,s(22+tr[0]),.001);
    near(read(9,0,0)*100,s(15),.0002);
    if(!single){
     const expanded=(g.samples(5)?read(5,0,4):1)-(s(7)+Math.min(s(88),s(87)))/100;
     near(expanded,s(85)/100,.00001);
     if(!r)near(drop(7)*(g.samples(5)?read(5,0,4):1)*s(4)/1000,s(24),.001);
     if(!g.samples(10))near(drop(8)*expanded*s(4)/1000,s(22+tr.at(-1)),.001);
    }
    for(let j=1;j<=3;j++)if(!tr.includes(j))near(s(22+j),0);
    if(h>=5){assert(s(78)>0);near(s(5)+s(35)+s(40)+s(41)+s(20),0)}
   }
  }
 }
}
console.log('PASS',cases,'train, extraction and backpressure states,',starts,'startable,',overdraw,'overdraws blocked');
g.reset(1);set({1:1,27:1,25:1,28:1,26:1});assert.equal(s(74),64+128+256);assert(!s(21));
set({25:0,28:0,26:0,10:0});assert(s(21)&&!s(77)&&s(9)<0);
set({8:5});assert(s(75)&&!s(76)&&!s(21));set({8:0});
g.wire(4);assert.equal(s(74),12);
set({0:0,1:0,24:1});assert(s(74)&16);
set({24:6,26:2});g.wire(4);assert.equal(s(74),2048);
set({26:0});assert(s(21));assert(g.place(6,-1)&&s(21));
g.put(19,2**21);assert(!g.commit());
console.log('PASS equipment, commercial, permit, backpressure, save bounds')
