// Surface-condenser model. One condensing stream and one finite-capacity
// coolant give Cr = 0. Conductance is specified at the reference flow.
const hxDesignDuty=()=>({fire:275,gas:315,geo:190,atom:2300})[model.parts.find(p=>sources.includes(p.k))?.k]||275;
function validShell(p){
 return p.k!=='cond'||[['areaPct',65,200],['cleanPct',50,100],['flowPct',60,145],['cycles',2,8],['approach10',30,120]].every(([key,lo,hi])=>p[key]===undefined||Number.isInteger(p[key])&&p[key]>=lo&&p[key]<=hi)
}
function hxSettings(){
 const station=model.parts.find(p=>p.k==='cond'),sink=model.parts.find(p=>coolers.includes(p.k));
 const weather=model.cfg.weather,heat=hxDesignDuty(),river=sink.k==='river',air=sink.k==='dry',hybrid=sink.k==='hybrid',wet=!air&&!river;
 const scale=(station.areaPct??100)*.01,clean=(station.cleanPct??90)*.01;
 const cycles=station.cycles??4,flowRatio=wet?(station.flowPct??100)*.01:1,approach=(station.approach10??60)*.1;
 const wetPart=hybrid?.63/1.65:air?0:1;
 const m3s=river?s(29):s(5)*wetPart/41.8*flowRatio;
 const entering=river?s(27):air?[24,10,39][weather]:[17,8,24][weather]+approach;
 return {weather,heat,river,air,wet,hybrid,scale,clean,cycles,flowRatio,approach,wetPart,m3s,entering}
}
function condenserDuty(x,rejection,flow=x.m3s){
 const {heat,river,air,hybrid,wet,scale,clean,approach,wetPart,entering}=x;
 // Hybrid uses an equivalent parallel dry section sharing a terminal steam
 // temperature. Its air-side effectiveness is represented by a higher TTD.
 const nominalWater=river?s(69):heat*wetPart/41.8;
 const refC=air?heat/15:4.18*nominalWater/wetPart;
 const C=air?refC:4.18*flow/wetPart;
 const ttd=air?16:river?6:hybrid?16.4:8.5;
 const ua0=refC*Math.log1p(heat/(refC*ttd));
 const coeff=air?42:2800;
 const area=ua0*1e6/coeff*scale;
 // The 0.55 exponent and 90% design cleanliness are gameplay assumptions.
 // Tube area changes via length / additional surface at the same flow area.
 const ua=ua0*scale*(clean/.9)*Math.pow(C/refC,.55);
 const epsilon=-Math.expm1(-ua/C);
 const rise=rejection/C;
 const outlet=entering+rise,terminal=entering+rise/epsilon;
 const required=vapor12(terminal);
 const limit=Math.max(5,required);
 const cost=heat*1e6*(air?.15:.047)*Math.max(0,Math.pow(scale,.72)-1)+
   (wet?heat*34000*Math.max(0,Math.pow(6/approach,1.25)-1):0);
 return {...x,flow,C,refC,area,ua,ua0,epsilon,rise,outlet,terminal,limit,required,cost}
}
function exchangeStep(result,cw,fail){
 const x=hxSettings();
 let flow=x.m3s;
 if(cw?.bank?.free&&!x.river){
  const station=hydraulic12(coolingDuty12(cw),cw.bank);
  if(!station.errors.length)flow=station.flow
 }
 const shell=condenserDuty(x,s(5),flow);
 const cond=model.parts.find(p=>p.k==='cond');
 const old=result.shell?.limit||0;
 result.shell=shell;
 if(!(shell.limit>=5&&shell.limit<=50&&shell.terminal<82&&shell.terminal>0)||
     !game.heatSinkDuty(shell.limit,shell.cost,shell.cycles)){
  fail('Condenser cannot reject the heat below 50 kPa. Increase transfer area, cleanliness or coolant flow.',cond);
  return -1
 }
 return Math.abs(shell.limit-old)/Math.max(5,shell.limit)
}
function finishExchange(result){
 const a=result.shell;
 const ts=game.lineWater(s(15)*.01,0,2,1);
 a.saturation=ts;a.approachOut=ts-a.outlet;
 a.duty=s(5);
 a.blowdown=s(51)-s(20);
 a.lmtd=a.approachOut>0?a.rise/Math.log1p(a.rise/a.approachOut):0;
 a.capacity=a.epsilon*a.C*(ts-a.entering);
 if(a.approachOut<3)result.warnings.push({msg:'Condenser terminal difference below 3 °C. Check available surface and conditions.',id:model.parts.find(p=>p.k==='cond').id})
}
function recirculation(){
 const h=hxSettings();
 if(h.air)return null;
 return {river:h.river,flow:h.m3s,rise:h.river?s(28)-s(27):10/h.flowRatio}
}
