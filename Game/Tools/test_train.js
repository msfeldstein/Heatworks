const assert=require('node:assert/strict'),fs=require('fs');
const g=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('Preview/sim.wasm'))).exports;
const s=g.stat,m=g.planMetric,near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,x+' vs '+y);
const three=[[30000,900,540,1],[7000,920,0,2],[0,880,0,3]];
const many=[[40000,900,540,1],[12000,915,490,2],[6000,900,0,2],[2000,870,0,3],[500,870,0,3],[0,850,0,3]];
const bank=[[5,0,30,0],[4,0,30,1],[3,1,0,0],[2,0,40,3],[1,0,40,4]];
function build(t,h=[],fields={}){
 g.reset(1);
 for(let k=0;k<29;k++)g.put(k,fields[k]??(k===27?1:g.get(k)));
 g.planPut(0,t.length);g.planPut(1,h.length);
 t.flat().forEach((v,i)=>g.planPut(2+i,v));
 h.flat().forEach((v,i)=>g.planPut(66+i,v));
 assert(g.commit());
}
function balance(){
 assert(!m(0,0,0),'error '+m(0,0,0)+' at '+m(0,1,0));
 assert(!(s(74)&512),'balance fault');
 near(s(86),0);near(s(0)+s(14),s(3));near((s(23)+s(24)+s(25))*.985+s(59),s(3));
 near(s(58)+s(42)*.96,s(23)+s(24)+s(25)+s(5)+s(78));
 let work=0,bleed=0,h=0;
 for(let i=0;i<g.planGet(0);i++){work+=m(1,i,1);bleed+=m(1,i,2)}
 for(let i=0;i<g.planGet(1);i++)h+=m(2,i,0);
 near(work*s(4)/1000,s(23)+s(24)+s(25));near(h,bleed);near(100*h,s(7));
 near(100*(1-h-m(0,3,0)),s(87)||100);
 for(let k=0;k<90;k++)assert(Number.isFinite(s(k)));
 for(let i=0;i<m(0,2,0);i++)for(let j=0;j<5;j++)assert(Number.isFinite(m(3,i,j)));
}
build(many,bank);balance();assert(s(21));const profit=s(9),power=s(0);
console.log('Example',s(0),s(1),s(7),s(70),s(9));
build(many,bank.map(([a,b,c])=>[a,b,c,0]));balance();assert(profit!==s(9)&&power!==s(0));
build(many,[[5,1,0,0],[3,1,0,0],[2,1,0,0]]);balance();
build(many,[[5,0,30,0],[4,0,50,1]]);balance();
build(many,[[3,1,0,0],[3,0,50,1]]);assert.equal(m(0,0,0),9);
build(many,[[3,0,150,0],[3,1,0,0]]);balance();
build(many,[[3,0,30,1]]);assert.equal(m(0,0,0),10);
build(many,[[6,0,30,0]]);assert.equal(m(0,0,0),6);
build(many,[[2,1,0,0],[4,1,0,0]]);assert.equal(m(0,0,0),7);
build([[0,900,300,1]]);assert.equal(m(0,0,0),3);
build([[500,900,0,1],[800,900,0,1],[0,900,0,3]]);assert.equal(m(0,0,0),2);
build([[30000,900,200,1],three[1],three[2]]);assert.equal(m(0,0,0),4);
build(three,[],{23:1});assert(s(74)&8192);
build(three,[],{24:6,19:63});balance();assert(s(21)&&s(78)>0&&!s(5));
build(many,bank,{24:4});balance();assert(s(74)&32);
build([[0,880,0,3]],[],{23:6,19:376});balance();assert(s(75));
let count=0,worst=0;
for(let kind=0;kind<=3;kind++)for(let cls=0;cls<=(kind?0:2);cls++)for(let cooler=0;cooler<6;cooler++)for(let weather=0;weather<3;weather++)for(let heater=0;heater<=(kind===3?0:1);heater++)for(let rh=0;rh<=(kind===3?0:1);rh++){
 const fields={20:kind,22:cls,8:cooler,4:weather,0:rh,1:heater};
 const p1=[30,11,30,2.5][kind],p2=[7,3,7,.9][kind],temp=[cls===1?593:cls===2?649:540,258,585,0][kind];
 build([],[],fields);const old=s(2);
 build([[1000*p1,900,rh*temp,1],[1000*p2,920,0,2],[0,880,0,3]],heater?[[2,1,0,0]]:[],fields);
 balance();worst=Math.max(worst,Math.abs(old-s(2)));count++
}
console.log('Compared',count,'cases with fixed IF97 paths, max cycle efficiency difference in percentage points',worst);
assert(worst<.05);
for(let i=0;i<500;i++){
 const n=3+i%14;
 const train=Array.from({length:n},(_,j)=>[Math.round(140000*Math.pow(.2/140,(j+1)/n)),780+(i*53+j*13)%180,0,j===0?1:j===1?2:3]);
 const heaters=Array.from({length:Math.min(n-1,i%13)},(_,j)=>[n-1-j,0,35,j]);
 build(train,heaters,{8:i%6,4:i%3,24:i%4});balance()
}
g.planPut(0,17);assert(!g.commit());g.planPut(0,5);g.planPut(1,13);assert(!g.commit());
console.log('PASS custom pressure splits, multiple reheat, heaters, drains, faults and 500 off-grid designs')

