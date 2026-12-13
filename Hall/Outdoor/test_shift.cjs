const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'shift_clock.js'),'utf8');
vm.runInNewContext(src+String.raw`
const close=(a,b)=>assert(Math.abs(a-b)<1e-7);
assert.equal(shiftTime(0),'06:00');assert.equal(shiftTime(480),'14:00');
assert.equal(shiftOrder(205,100,20).percent,70);
assert.equal(shiftOrder(210,100,20).price,21);
function simulate(ratio,downtime=0){
 const a=shiftAccount();
 for(let i=0;i<100;i++){
  const o=shiftOrder(5*i,100,50),online=i*5>=downtime;
  settleShift(a,{...o,online,net:online?o.target*ratio:0,fuel:online?20:0,om:10,water:online?3:0},100)
 }
 return a
}
const a=simulate(1),b=simulate(2),c=simulate(0,480);
assert.equal(a.history.length,96);assert.equal(a.minutes,480);
close(a.required,697.5);close(a.energy,a.sold);close(a.water,24);close(a.om,80);
close(shiftReport(a).margin,a.revenue-240);
assert.equal(shiftReport(a).score,100);assert(shiftReport(a).pass);
close(b.revenue,a.revenue);assert(!shiftReport(b).pass);
assert.equal(shiftReport(c).score,0);assert.equal(c.lost,480);
assert(shiftReport(simulate(1,15)).pass);assert(!shiftReport(simulate(1,20)).pass);
`,{assert});
console.log('PASS shift settlement, demand boundaries, energy cap, outage, scoring and overtime');
