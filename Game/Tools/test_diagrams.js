const fs=require('node:fs'),assert=require('node:assert/strict');
const g=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('Preview/sim.wasm'))).exports;
const s=g.stat,read=g.sample,n=g.samples;
const at=(leg,key)=>read(leg,0,key),end=(leg,key)=>read(leg,n(leg)-1,key);
const near=(a,b,e=.0006)=>assert(Math.abs(a-b)<e,a+' vs '+b);
g.reset(1);
let count=0,visited=0;
const apex=(n(11)-1)/2;
near(read(11,apex,0),220.64);near(read(11,apex,1),373.946);
for(const [kind,steam] of [[0,0],[0,1],[0,2],[1,0],[2,0],[3,0]]){
 const geo=kind===3;
 g.reset(1);g.switchSource(kind);
 for(let k=0;k<23;k++)g.put(k,g.get(k));
 g.put(22,steam);
 for(let reheat=0;reheat<=(geo?0:1);reheat++)for(let heaters=0;heaters<=(geo?0:5);heaters++)
 for(let hp=0;hp<4;hp++)for(let ip=0;ip<3;ip++)for(let eta=0;eta<8;eta++){
  for(const [weather,mode,pressure] of [[1,0,5],[0,0,8],[2,0,12],[2,2,18],[0,3,0]]){
   const knobs=[reheat,heaters,hp,ip,weather,eta>>2,(eta>>1)&1,eta&1,mode];
   knobs.forEach((v,k)=>g.put(k,v));assert(g.commit());count++;
   if(pressure)near(s(15),pressure);
   near(at(4,0),s(60));near(at(4,1),s(61),.06);
   near(end(4,0),s(72));near(end(7,0),s(73));near(end(8,0)*100,s(15));
   if(reheat)near(end(6,1),s(62),.06);
   assert.equal(!!n(6),!!reheat);assert.equal(!!n(5),kind===1);
   assert.equal(n(10),Math.max(heaters-1,0));assert.equal(n(1),heaters?heaters+1:0);
   const active=[];
   for(let leg=0;leg<10;leg++)if(n(leg))active.push(leg);
   for(let j=0;j<active.length;j++){
    if(j||!geo)for(let key=0;key<4;key++)near(end(active.at(j-1),key),at(active[j],key));
   }
   const flow=s(4)/1000;
   near((at(4,2)-end(4,2))*flow,s(23),.001);
   near((s(58)-s(5))*100/s(58),s(2));
   near(s(3)-s(14),s(0));near(s(23)+s(24)+s(25)-s(42)*.96,s(58)-s(5));
   if(kind!==1){
    const drop=geo?at(4,2)-end(9,2):end(3,2)-at(3,2);
    near((drop+(reheat?end(6,2)-at(6,2):0))*flow,s(58),.001);
   }
   if(s(6)>=0)near(end(8,4)*100,s(6));
   if(steam)assert.equal(at(4,4),-1);
   if(pressure===8){
    for(const leg of active)for(let i=0;i<n(leg);i++){
     const p=read(leg,i,0),t=read(leg,i,1),h=read(leg,i,2),entropy=read(leg,i,3);
     assert(p>0&&p<=276&&t>0&&t<700&&h>0&&h<4000&&entropy>0&&entropy<9);
     if(leg===3&&steam)assert.equal(read(leg,i,4),-1);
     visited++;
    }
   }
  }
 }
}
g.put(22,2);assert(!g.commit());g.put(20,0);g.put(22,3);assert(!g.commit());
g.reset(1);g.edit(1,1);
for(const output of [180.20151,189.6365,195.7383]){near(s(0),output);g.edit(22,1)}
assert.equal(g.get(22),0);
console.log('PASS',count,'designs, 23,424 paths plus river checks,',visited,'sample checks');
