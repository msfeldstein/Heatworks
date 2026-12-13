const {lab}=require('../../Studio/yard_lab.cjs');
const record=lab(String.raw`
let checks=0,profiles=0;
const near=(a,b,t=1e-6)=>Math.abs(a-b)<t;
function assert(val,msg){checks++;if(!val)throw Error(msg)}
const b=helios(),p=b.parts[0];
for(const sun of [0,1,2])for(const store of [0,1,7,10,15,18])for(let start=0;start<24;start++)for(const flux of [320,600,980]){
 p.field={sun,store,start,flux};
 const x=towerBalance(b,p),r=x.r;
 assert(near(r.initial,r.end),'cyclic state');
 assert(near(r.heat,r.use+r.leak+r.waste),'salt tank accounting');
 assert(r.use<=x.heat*16+.001&&r.hours<=16.0001,'purpose window');
 assert(r.day.every(q=>q.state>=0&&q.state<=r.capacity+1e-6&&q.q<=120&&q.use<=q.request+.0001),'physical constraints');
 profiles++
}
p.field={flux:910,store:6,sun:1,start:7};
run(b);
assert(live&&near(s(49),solution.green.r.hours*365),'solar production ceiling');
assert(s(10)===0&&near(s(58),s(57)*.98),'steam block heat');
assert(s(63)>140&&s(63)<300,'capital scaling');
const augmented=layGrid(b,true).b;run(augmented);
const sample=storageBoundary(augmented,dayProfiles[0][1],0);
const day=storageDispatch(augmented,sample,{start:40,reserve:10,wear:5,prices:dispatchShapes[0][1]});
assert(day.hours.every(h=>h.net+.0001>=h.charge&&h.exported>=0),'no buying power during darkness');
const u=sawmill(),wood=u.parts[0];
let last=1000;
for(let water=20;water<=60;water++){
 wood.field={water,hhv:19.8,tonne:42};
 run(u);const v=solution.green;
 assert(validBay(u)&&live&&s(0)<=last+.00001,'damp fuel '+water);last=s(0);
 assert(near(s(10)*1e6/s(49),v.rate*42,.003),'wood purchasing units');
 assert(near(s(58),s(57)*v.efficiency),'wood steam heat')
}
const t=demo();run(t);
const tower=find(9);tower.cells=true;
for(let r=1;r<=8;r++)for(let n=1;n<=14;n++){
 tower.modules={wide:n,deep:r};
 const q=cellSettings(tower),v=cellSchedule(tower,250);
 assert(v.speeds.length===n&&v.running.length<=n,'fan map');
 assert(near(v.factor,v.running.length*v.speed**3/n),'affinity laws');
 assert(v.short===(q.duty<250),'duty check')
}
return {checks,profiles,referenceCellMW:bayDuty,referenceDriveKW:refCell.fan}
`);
console.log(record);
