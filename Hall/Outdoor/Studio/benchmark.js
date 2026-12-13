const samples=[demo(),profile9('atom'),profile9('gas'),profile9('geo'),splitExample(),twin9(),...[1,2].map(n=>{const b=demo();b.cfg.steam=n;b.name=n===1?'Supercritical':'Ultra-supercritical';return b})];
const out=[];
for(const b of samples){
 const good=validBay(b),r=run(b);
 if(!good||!live)throw Error(b.name+' '+good+' '+r.faults.map(f=>f.msg).join('/'));
 const summary={name:b.name,net:s(0),cycle:s(2),eff:s(1),gross:s(3),steam:s(4),reject:s(5),aux:s(14),cw:s(40),feed:s(42),fuel:s(10),om:s(11),length:r.length,installed:s(63),balance:s(86),piping:r.piping};
 const t0=performance.now();
 for(let i=0;i<20;i++)run(b);
 summary.solveMs=(performance.now()-t0)/20;
 out.push(summary)
}
console.log(JSON.stringify(out,null,2))
