// Isolated native checks using the stock working layouts and a closed heater.
try{
 const run=$('test9');
 function unpack(){
  const packet=cycleStreams(),records=[];
  for(let i=0;i<packet.length;){
   const [fluid,n,d,style,flux,seed]=packet.slice(i,i+6);
   if(n<2||n>1024||d<=0||flux<=0||flux>1||fluid<0||fluid>3||style<0||style>4||i+6+n*3>packet.length)throw Error('Invalid stream header');
   records.push({fluid,n,d,style,flux,seed});
   i+=6+n*3
  }
  if(!packet.every(Number.isFinite))throw Error('Nonfinite trace');
  return records
 }
 for(const design of [twin9(),profile9('atom'),profile9('geo'),profile9('gas'),demo()]){
  replace(design);run.click();
  const ledger=cycleLedger(),records=unpack();
  check(live&&ledger.links.size===records.length&&records.length>0,'pipes match ledger '+design.name);
  check(Math.abs(ledger.trains.reduce((n,x)=>n+x.mass,0)-s(4))<.001,'steam mass '+design.name);
  for(const t of ledger.trains){
   for(const h of t.heaters)check(Math.abs(h.inlet+h.bleed+h.received-h.outlet-h.drain)<1e-5,'heater mass balance');
  }
  run.click();check(!cycleStreams().length,'stop '+design.name)
 }
 replace(demo());run.click();
 const net=s(0),initial=JSON.stringify(model);
 angle=.48;elevation=.55;range=94;center.set(-21,10,0);applyCamera();await snap(31);
 const main=route(model.links.find(l=>l[0]===4&&l[1]==='s'));
 center.copy(main.pts[Math.floor(main.pts.length/2)]);angle=.33;elevation=.27;range=17;applyCamera();await snap(29);
 const shots=[[2,32,.38,.32],[4,33,.34,.31],[5,34,.39,.37],[7,35,.4,.26],[3,36,.26,.18],[8,37,.36,.35],[6,38,.47,.48]];
 for(const [id,n,yaw,tilt] of shots){
  choosePart(id);act('inspect');act('waterCut');
  const streams=unpack(),p=find(id);
  check(live&&inspection.section&&streams.length>=3,'section flow '+p.k);
  if(id===4)check(streams.some(s=>s.fluid===2),'IP bleed');
  if(id===7)check(streams.some(s=>s.style===3)&&streams.some(s=>s.fluid===2),'counterflow over trays');
  angle=yaw;elevation=tilt;frameEquipment(p,true);
  await snap(n);
  if(id===7){
   document.querySelector('[data-do="trayDetail"]').click();
   check(Math.abs(center.y-find(id).y-6.19)<.01,'tray detail');
   await snap(30);document.querySelector('[data-do="resetSection"]').click();
   check(range>9,'restore heater framing')
  }
  if(id===5){
   const toggle=()=>document.querySelector('[data-do="traceCycle"]').click();
   toggle();check(live&&!cycleStreams().length&&speedStill(),'rotor stays on when flow hidden');
   await pause(330);toggle();check(unpack().length===streams.length,'restore paths')
  }
  act('inspect')
 }
 check(JSON.stringify(model)===initial&&net===s(0),'inspection leaves model and net export intact');
 const closed=demo();closed.parts[6].k='closed';replace(closed);choosePart(7);act('inspect');act('waterCut');run.click();
 const m=cycleLedger().section.get(7),records=unpack();
 check(live&&m.drain>0&&Math.abs(m.inlet-m.outlet)<1e-6,'closed heater separates shell and tube flows');
 check(records.some(x=>x.fluid===3)&&records.some(x=>x.fluid===1&&x.n>=10),'U-bends and drains');
 angle=.32;elevation=.34;frameEquipment(find(7),true);await snap(39);await snap(40);
 run.click();check(!cycleStreams().length&&inspection.section,'stopped in section');
 log('PROCESS FLOW DONE');replace(demo());
 function speedStill(){const rows=drivePlan().rows;return rows.some((r,i)=>i%6===2&&r>0)}
}catch(e){console.error('OUTDOOR fail stream '+e.stack)}
return;
