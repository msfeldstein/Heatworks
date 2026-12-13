{
 clean();function eightRows(){
 const all=[lakeshore,estuary,northChannel,highMoor,willow,railMill,intertie,highLine];
 return all.map((f,j)=>{
  const b=f(),a=layoutBounds(b.parts).getCenter(new V()),p=b.parts[0];
  const u=layoutPlan(b,{x:p.x+Math.round(75-(j%4)*445-a.x),y:0,z:p.z+Math.round(Math.floor(j/4)*530-a.z-265)},0);
  if(!u)throw Error('cannot place '+b.name);
  return {id:j+1,include:true,unit:u}
 })
}
const eight=stationAssembly('Eight units',eightRows(),1,9);

 check(validBay(eight)&&!addStationUnit(eight,demo()).b,'eight slots only');
 const baseline=JSON.stringify(eight),start=performance.now();
 replace(eight);choose('page','units');
 const rpt=S.report;
 check(rpt.totals.ready===8&&near(rpt.totals.net,4336.834,.01),'all eight units solved');
 choose('campusFit');log('SX stress eight loaded',performance.now()-start);
 await shot(360);choose('campusReport');layout('max station');await shot(361);choose('closeDialog');
 const t=performance.now();choose('stationStart');await pause(850);
 const x=S.stationLive;
 check(x.total.online===8&&near(x.total.net,rpt.totals.net,.0001)&&!projection.badMeshes(),'8 operating units');
 log('SX stress all dispatched',performance.now()-t,projection.stationFx.motors.length,projection.stationFx.trace.length);
 await shot(362);choose('stationTable');layout('eight units');await shot(363);
 choose('stationBack');choose('stationClean');
 const startCam=angle,stamp=performance.now(),samples=[];
 log('SX eight steady');
 await new Promise(resolve=>{
  let prev=stamp;
  function step(){
   const now=performance.now();angle=startCam+.000117*(now-stamp);applyCamera();
   if(prev!==stamp)samples.push(now-prev);prev=now;
   if(now-stamp>=12100)resolve();else requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
 });
 samples.sort((a,b)=>a-b);
 log('SX eight done',samples.length,samples[Math.floor(samples.length*.5)],samples[Math.floor(samples.length*.95)],samples.at(-1));
 tapKey('h','KeyH');choose('stationExit');
 check(JSON.stringify(model)===baseline,'study preserved all siblings');
 for(const id of [6,8,3,4,5,7,2,1]){choose('unitFocus',id);check(validBay(model)&&solution.solved&&model.district.focus===id,'switch '+id);await pause(203)}
 check(stationReport(model).totals.ready===8,'full station remains healthy');
 clean();log('SCALE DONE')
}
