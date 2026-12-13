const assert=require('node:assert/strict'),fs=require('fs');
const g=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('Preview/sim.wasm'))).exports;
const s=g.stat,m=g.branchMetric;
const close=(a,b,tol=1e-6)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
function design(t,h=[],pairs={}){
 const d=Array(642).fill(0);d[0]=t.length;d[1]=h.length;
 t.flat().forEach((v,i)=>d[2+i]=v);h.flat().forEach((v,i)=>d[66+i]=v);
 for(const [k,rows] of Object.entries(pairs)){
  d[114+k*33]=rows.length;
  rows.flat().forEach((v,i)=>d[115+k*33+i]=v)
 }
 return d
}
const t=[[30000,900,540,1],[7000,920,0,2],[0,880,0,3]],h=[[2,1,0,0]];
const first=design(t,h), second=design([[24000,865,520,1],[5000,895,410,2],[0,853,0,3]]);
const rows=[[65000,945,912,500],[0,968,909,410]], detailed=design(t,h,{0:rows});
function run(a,b,c,settings={},sb=40,sc=25){
 g.reset(1);g.existingPut(settings.existing||0);
 for(let k=0;k<29;k++)g.put(k,settings[k]??(k===27?1:g.get(k)));
 a.forEach((v,i)=>g.planPut(i,v));
 [b,c].forEach((u,b)=>{g.splitPut(b+1,u?(b?sc:sb):0);(u||[0,0]).forEach((v,i)=>g.branchPut(b+1,i,v))});
 assert(g.commit());
 return Array.from({length:100},(_,i)=>s(i))
}
function balance(){
 assert(!(s(74)&(4096|512)),'solver error '+g.planMetric(0,0,0));
 let sum=0,work=0;
 for(let b=0;b<s(93);b++){
  const share=m(b,4,0,0);sum+=share;
  let branch=0;
  for(let i=0;i<g.branchGet(b,0);i++){
   branch+=m(b,1,i,1);
   let rowWork=0;
   const count=g.branchGet(b,114+i*33);
   for(let j=0;j<count;j++){
    const value=c=>m(b,5,i*8+j,c);
    assert(value(3)>=-1e-8&&value(4)>=-1e-8&&value(2)>0);
    rowWork+=value(2)
   }
   if(count)close(rowWork*m(b,1,i,0),m(b,1,i,1))
  }
  close(branch,m(b,4,1,0));
  work+=branch*share*s(4)/1000
 }
 close(sum,1);close(work,s(23)+s(24)+s(25));close(work*.985+s(59),s(3));
 close(s(86),0);close(s(0)+s(14),s(3));close(s(58)+s(42)*.96,work+s(5)+s(78));
 close(s(38)+s(39)+s(55)+s(56)+s(92),s(11));close(s(96),s(90)+s(91));
 close(s(9),s(12)-s(11)-s(10)-s(8)*.0943929257432557);
 close(s(64),(s(50)-s(65))*s(0)*s(49)/1e6)
}
const a=run(first),b=run(second);
assert(a[96]===0&&b[91]>0);
const bare=run(first,null,null,{existing:2}),cold=run(first,null,null,{existing:1});
close(bare[8]-a[8],a[94]+a[95]);close(cold[8]-a[8],a[95]);close(cold[65],bare[65]);close(a[65],bare[65]);
const ab=run(first,second);balance();
const total=1/(.6/a[4]+.4/b[4]);close(total,s(4));
close(total*(.6*a[3]/a[4]+.4*b[3]/b[4]),s(3));close(s(58),450);
const aa=run(first,first);balance();
close(a[0],aa[0]);close(a[4],aa[4]);close(aa[70],a[70]*2);
assert(aa[90]>0&&aa[91]>0&&aa[9]<a[9]);
run(first,second,detailed);balance();assert.equal(s(99),2);const base=s(0);
const three=run(detailed);balance();assert(three[90]>a[90]);
const changed=structuredClone(detailed);changed[116]=700;run(changed);balance();assert(s(0)<three[0]);
changed[116]=945;changed[117]=750;run(changed);balance();assert(s(0)<three[0]);
run(first,second,changed);balance();assert(s(0)<base);
changed[115]=20000;run(first,changed);assert(!s(21)&&g.planMetric(0,0,0)===14&&m(0,4,3,0)===1);
run(first,first,first,{},60,50);assert(!s(21)&&g.planMetric(0,0,0)===15);
run(first,second,detailed,{24:2});balance();assert(s(78)>0);
run(first,second,detailed,{24:6,19:63});balance();assert(s(78)>0&&s(5)===0);
const plain=design([[0,900,0,3]]);
run(first,plain);balance();close(s(19),a[19]);close(s(20),s(5)*1.65);
run(plain,null,null,{19:376,23:6});balance();close(s(96),0);assert(s(98)<0);
run(plain,null,null,{19:376,23:6,21:1});balance();close(s(96),s(98));close(s(9),s(64));
let count=0;
for(let plant=0;plant<6;plant++)for(let cool=0;cool<6;cool++)for(let heat=0;heat<=4;heat++)for(let mode=0;mode<2;mode++)for(const ratio of [5,20,42,67]){
 const kind=Math.min(3,plant)===plant?plant:0,geo=kind===3;
 const p=[30,11,30,2.5][kind],q=[7,3,7,.9][kind],temp=[540,258,585,0][kind];
 const x=[[p*1000,894,temp,1],[q*1000,910,0,2],[0,880,0,3]];
 const y=design(x,geo?[]:h,{1:[[0,945,942,420]],2:[[0,933,910,540]]});
 const z=design(x,[],{0:[[0,910,875,0]]});
 run(y,z,design(x),{0:geo?0:1,8:cool,20:kind,21:mode,22:plant>=4?plant-3:0,24:heat},ratio,20);
 balance();if(mode)close(s(9),s(64));count++
}
g.branchPut(1,114,9);assert(!g.commit());
console.log('PASS',count,'parallel cases, flow allocation, row losses, branch faults, process steam and economics')

