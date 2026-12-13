const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['shift_clock','utility','utility_store'].map(n=>fs.readFileSync(path.join(__dirname,n+'.js'),'utf8')).join('\n');
const lib=new Function('validBay',source+';return {avNew,avCap,avChange,avPlan,avSum,avClose,avWrite,avRead,avPack,avSites,avValid,avDowntime,avCombinations}')(()=>true);
const {avNew,avCap,avChange,avPlan,avSum,avClose,avWrite,avRead,avPack,avSites,avValid,avDowntime,avCombinations}=lib;
const unit=i=>({parts:[{k:avSites[i].src}]});
const point=net=>({load:100,net,fuel:net*18,variable:net*3,water:net*2});
const perf=net=>({points:[point(net/2),point(net)],rated:net,fixed:150,secure:false});
const close=(v,x)=>assert(Math.abs(v-x)<1e-5*Math.max(1,x),v+' != '+x);
const a=avNew(unit(0)),one=[perf(160),null,null,null,null];
assert(avValid(a));
const q=avPlan(a,one);
close(q.row.required,145*31*8*(.64+1+.83));
close(q.row.reliability,1);
close(q.row.cash,a.cash+q.row.margin);
close(q.row.water,2*q.row.generated);
close(q.row.generated*.982,q.row.spill+q.row.sold);
close(q.row.margin,q.row.revenue-q.row.cost);
assert.throws(()=>avChange(a,'acquire',4,unit(4)));assert.equal(a.cash,18e6);
const full=structuredClone(a);full.cash=200e6;
for(let i=1;i<5;i++)avChange(full,'acquire',i,unit(i));
const stats=[160,65,640,180,940].map(perf);
let checks=0;
for(let m=0;m<12;m++){
 full.month=m;
 for(let level=0;level<3;level++){
  full.lines=[level,level];
  for(const mode of [0,1,2]){
   full.fleet[3].mode=mode;
   const ls=avCombinations(full,stats,1<<4);
   for(const item of ls){
    assert(item.flows[0]<=avCap(full,0)&&item.flows[1]<=avCap(full,1));
    assert(!item.points[4]);if(mode===2)assert(!item.points[3]);
    close(item.net,item.points.reduce((v,p,i)=>v+(p?p.net*(1-avSites[i].loss):0),0));checks++
   }
   for(let bid=0;bid<6;bid++){
    full.offer=bid;
    const r=avPlan(full,stats).row;
    assert(r.sold>=0&&r.sold<=r.required+1e-6);
    close(r.cost,r.fuel+r.om+r.service+r.penalty+r.rent);
    close(r.penalty,(r.required-r.sold)*125);
    close(r.generated,r.units.reduce((t,u)=>t+u.mwh,0));
    close(r.water,r.generated*2)
   }
  }
 }
}
assert.equal(avDowntime({h:30},{secure:false})-avDowntime({h:30},{secure:true}),2);
const store=structuredClone(a);
avChange(store,'battery',0);
assert.equal(store.cash,6e6);
store.offer=1;
const sh=avPlan(store,one),no=avPlan({...store,storage:0},one);
assert(sh.row.released>0&&sh.row.reliability>no.row.reliability);
close(sh.row.charged*.95**2,sh.row.released);
assert(sh.row.charged*.95<=31*100+1e-8);
close(sh.row.sold+sh.row.lineLoss+sh.row.spill+sh.row.charged-sh.row.released,sh.row.generated);
avChange(store,'release',1);const late=avPlan(store,one);
assert(late.blocks[2].power>0&&!late.blocks[1].power);
avChange(store,'release',2);close(avPlan(store,one).row.sold,no.row.sold);
const b=structuredClone(a);
b.fleet[0].h=8;const forced=avPlan(b,one);avChange(b,'service',0);
const fixed=avPlan(b,one);
assert(fixed.row.service>0&&fixed.row.units[0].days===3);
assert(fixed.row.sold>forced.row.sold&&fixed.row.units[0].health>90);
avClose(b,fixed.row);assert(!b.fleet[0].service);assert.throws(()=>avClose(b,fixed.row));
const offline={id:0,a:{minutes:480,lost:480,trips:1,sold:0,required:1000,onTarget:0,loss:480,history:Array.from({length:96},()=>({net:0,fuel:0,om:150,water:0}))}};
const outage=avPlan(a,one,offline);
close(q.row.generated-outage.row.generated,160*31*8);
close(outage.row.fuel,outage.row.generated*18);
close(outage.row.om,150*31*24+outage.row.generated*3);
assert(outage.row.margin<q.row.margin);
assert.throws(()=>avPlan(a,one,{...offline,a:{history:[]}}));
const bad=structuredClone(a);bad.offer=5;
avClose(bad,avPlan(bad,one).row);assert(avSum(bad).over&&!avSum(bad).win);
(async()=>{
 const slots=[],d={readslot:async n=>slots[n]||'',writeslot:async(n,s)=>{slots[n]=s;return true}};
 const first=await avWrite(d,await avRead(d),a);
 const second=await avWrite(d,first,b);
 assert.notEqual(first.slot,second.slot);assert.deepEqual((await avRead(d)).c,b);
 slots[second.slot]=slots[second.slot].replace('cash','cush');
 const recovered=await avRead(d);assert(recovered.damaged);assert.deepEqual(recovered.c,a);
 await assert.rejects(avWrite({...d,writeslot:async()=>false},recovered,b));
 await assert.rejects(avWrite({...d,writeslot:async()=>true},recovered,b));
 assert.throws(()=>avPack({...b,month:3},8));
 console.log('PASS utility | '+checks+' feasible fleet combinations | 648 monthly plans | settlement, service, manual outages, insolvency, checkpoint recovery')
})().catch(e=>{console.error(e);process.exitCode=1});
