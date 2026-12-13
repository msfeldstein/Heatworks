// Regional contracts are gameplay scenarios in USD. The power, fuel and water
// points fed into this module come from the same solver as the construction yard.
const avSites=[
 {name:'Riverbend',src:'fire',type:'Coal steam',bus:0,loss:.018,bond:0,rent:0,h:83,x:173,y:213},
 {name:'Ash Springs',src:'geo',type:'Geothermal',bus:0,loss:.032,bond:5,rent:.32,h:95,x:127,y:91},
 {name:'Eastgate',src:'gas',type:'Combined cycle',bus:1,loss:.022,bond:21,rent:2.8,h:92,x:669,y:143},
 {name:'North Fork',src:'fire',type:'Hybrid coal',bus:0,loss:.025,bond:8,rent:1.1,h:87,x:370,y:68},
 {name:'Lighthouse',src:'atom',type:'Nuclear PWR',bus:1,loss:.014,bond:49,rent:8.2,h:98,x:628,y:361}
];
const avLines=[{name:'Foothills',caps:[210,340,465],cost:[3,6]},{name:'Estuary',caps:[560,1090,1800],cost:[8,17]}];
const avMonths=['January','February','March','April','May','June','July','August','September','October','November','December'];
// days, weather, load factor, price factor, gas and coal multipliers, corridor limit, operations brief.
const avCalendar=[
 [31,1,1,1.04,1.28,1,0,'Cold start','Win the town supply contract. Add generation before bidding for a larger district.'],
 [28,1,.96,1,1.18,1,0,'Winter reserve','A strong heating season keeps gas expensive. Check the cost of running the night block.'],
 [31,0,.91,.96,.94,1,0,'Spring melt','A lighter load makes this a good month for work on the cooling circuit.'],
 [30,0,.88,.94,.85,.97,1,'Line work','Foothills transfer capacity falls to 75% during the rebuild. Reinforcing the line still helps.'],
 [31,0,.98,1,.88,1,0,'New connections','Industrial demand is rising. Try a larger contract and check the peak shortfall before signing.'],
 [30,0,1.04,1.06,.94,1.04,0,'Summer preparation','Inspect cooling redundancy. July and August use the hottest solver weather preset.'],
 [31,2,1.12,1.24,1.23,1.1,0,'Heat advisory','Cooling limits can block a unit at full duty. Review its available load points or change the design.'],
 [31,2,1.1,1.19,1.28,1.08,0,'Low river','Heat and high gas prices persist. Check water use and peak capacity.'],
 [30,0,.96,.97,.92,1,2,'Coastal storm','Estuary transfer capacity drops to 75% for the month. Check the east bank before committing.'],
 [31,0,.90,.93,.86,.95,0,'Service window','Prepare worn equipment for winter. A planned service takes three days.'],
 [30,1,1,1.04,1.14,1,0,'First frost','Heating demand returns. Compare the remaining delivery target to projected sales.'],
 [31,1,1.09,1.16,1.32,1.06,0,'Winter peak','Final settlement. Finish solvent and meet both delivery and reliability targets.']
];
const avOffers=[['Town',145,79],['County',204,82],['Valley',365,82],['Metro',660,79],['Interstate',1120,75],['Regional',1620,72]];
const avBlocks=[['Night',.64,.81],['Peak',1,1.26],['Evening',.83,1]];
const avDifficulties=[
 {name:'Cooperative',cash:18,goal:2200,reliable:.94,profit:10,stations:2},
 {name:'Independent',cash:12,goal:3950,reliable:.97,profit:24,stations:3}
];
// The battery is on the city side of both lines. Energy is measured at the
// point of connection. Each representative day starts and ends empty.
const avBattery={mw:25,mwh:100,eff:.95,price:12e6,cycling:3,max:4};
const avPolicy=['Peak','Evening','Hold'];
const avMode=['Auto','Base load','Standby'];
const avCap=(c,j)=>avLines[j].caps[c.lines[j]]*(avCalendar[Math.min(11,c.month)][6]===j+1?.75:1);
const avFuel=(m,i)=>i===2?avCalendar[m][4]:avSites[i].src==='fire'?avCalendar[m][5]:1;
function avStation(b,i){
 return {b,h:avSites[i].h,mode:0,service:false}
}
function avNew(b,k=0){
 return {v:1,k,month:0,cash:avDifficulties[k].cash*1e6,offer:0,storage:0,release:0,strict:false,lines:[0,0],fleet:[avStation(b,0),null,null,null,null],ledger:[],journal:[]}
}
function avSum(c){
 const g=avDifficulties[c.k],sum=k=>c.ledger.reduce((v,r)=>v+r[k],0);
 const sold=sum('sold'),required=sum('required'),count=c.fleet.filter(Boolean).length;
 const reliability=required?sold/required:1;
 // Operating leases have refundable deposits. Construction and service are expenses.
 const deposits=avSites.reduce((v,q,i)=>v+(c.fleet[i]?q.bond*1e6:0),0);
 const profit=c.cash+deposits-g.cash*1e6;
 const over=c.month===12||c.cash<0;
 return {g,sold,required,profit,deposits,count,reliability,over,win:over&&c.cash>=0&&count>=g.stations&&sold>=g.goal*1000&&reliability>=g.reliable&&profit>=g.profit*1e6}
}
function avOffer(c,n=c.offer){
 const m=avCalendar[Math.min(11,c.month)],o=avOffers[n];
 return {name:o[0],mw:Math.round(o[1]*m[2]),price:o[2]*m[3]}
}
function avServiceCost(i){return [420000,165000,780000,395000,1290000][i]}
function avDowntime(unit,perf){
 if(unit.service)return 3;
 const weak=perf.secure||perf.air?0:2;
 if(unit.h<20)return 19+weak;
 if(unit.h<40)return 7+weak;
 if(unit.h<58)return 2+weak;
 return 0
}
function avSpend(c,cost,reason){
 if(!Number.isFinite(cost)||cost<0||cost>c.cash)throw Error('Insufficient cash for this project.');
 c.cash-=cost;c.journal.push({m:c.month,cost,reason})
}
function avChange(c,kind,i,b,quote){
 if(avSum(c).over)throw Error('The year has closed.');
 const site=avSites[i],unit=c.fleet[i];
 if(kind==='acquire'&&!unit&&site&&b){
  avSpend(c,site.bond*1e6,site.name+' lease deposit');c.fleet[i]=avStation(b,i)
 }else if(kind==='line'&&avLines[i]&&c.lines[i]<2){
  avSpend(c,avLines[i].cost[c.lines[i]]*1e6,avLines[i].name+' reinforcement');c.lines[i]++
 }else if(kind==='refit'&&unit&&b){
  avSpend(c,quote,site.name+' retrofit');unit.b=b
 }else if(kind==='battery'&&c.storage<avBattery.max){
  avSpend(c,avBattery.price,'Alder City battery');c.storage++
 }else if(kind==='release'&&avPolicy[i])c.release=i;
 else if(kind==='strict')c.strict=!c.strict;
 else if(kind==='offer'&&avOffers[i])c.offer=i;
 else if(kind==='mode'&&unit)unit.mode=(unit.mode+1)%3;
 else if(kind==='service'&&unit)unit.service=!unit.service;
 else throw Error('This action is no longer available.')
}
// Each delivery block uses one combination of physically solved setpoints.
// MW limits apply before losses. Plants on a common line compete for capacity.
function avCombinations(c,stats,offline){
 const caps=avLines.map((_,i)=>avCap(c,i)),flows=[0,0],points=Array(5).fill(null),list=[];
 const visit=(i,net,fuel,variable,water)=>{
  if(i===5){list.push({net,fuel,variable,water,points:points.slice(),flows:flows.slice()});return}
  const a=c.fleet[i];
  if(!a||a.mode===2||offline&(1<<i)||!stats[i].points.length){points[i]=null;visit(i+1,net,fuel,variable,water);return}
  const site=avSites[i],j=site.bus,pool=stats[i].points;
  // Base load requests priority for the highest feasible point on the corridor.
  let sent=false;
  for(let k=pool.length-1;k>=0;k--){
   const p=pool[k];
   if(flows[j]+p.net>caps[j]+1e-6)continue;
   sent=true;points[i]=p;
   const prev=flows[j];flows[j]+=p.net;
   visit(i+1,net+p.net*(1-site.loss),fuel+p.fuel*avFuel(c.month,i),variable+p.variable,water+p.water);
   flows[j]=prev;
   if(a.mode===1)break
  }
  if(!sent||a.mode!==1){points[i]=null;visit(i+1,net,fuel,variable,water)}
 };
 visit(0,0,0,0,0);return list
}
function avBest(list,demand,price,strict,extra=0,minimum=0){
 let value=-Infinity,plan=null;
 for(const p of list){
  if(p.net<minimum-1e-8)continue;
  const served=Math.min(demand,p.net+extra);
  const v=served*(price+125+(strict?2000:0))-p.variable-p.fuel;
  if(v>value){value=v;plan=p}
 }
 return {plan,value}
}
function avDay(c,list,blocks){
 const best=(j,q=0,min=0)=>avBest(list,blocks[j].demand,blocks[j].price,c.strict,q,min);
 const initial=blocks.map((_,j)=>best(j));
 const picks=initial.map(v=>v.plan),power=[0,0,0];
 const target=1+c.release;
 if(!c.storage||target>2)return {picks,power};
 const {mw,mwh,eff,cycling}=avBattery;
 const limit=Math.min(mw*eff*eff,mwh*eff/8)*c.storage;
 let high=initial[0].value+initial[target].value;
 // Evaluate alternative night commitments in eighths of available energy.
 // Only charge for the actual next-block shortfall. No export credits for spill.
 for(let k=1;k<=8;k++){
  const maxOut=k*limit/8;
  const peak=best(target,maxOut);
  const discharge=Math.min(maxOut,Math.max(0,blocks[target].demand-peak.plan.net));
  if(!discharge)continue;
  const charge=discharge/(eff*eff),night=best(0,0,blocks[0].demand+charge);
  if(!night.plan)continue;
  const objective=night.value+peak.value-discharge*cycling;
  if(objective>high){
   high=objective;picks[0]=night.plan;picks[target]=peak.plan;power[0]=-charge;power[target]=discharge
  }
 }
 return {picks,power}
}
function avMeter(out,net,demand,price,h){
 const sold=Math.min(demand,net);
 out.sold+=sold*h;out.required+=demand*h;
 out.revenue+=sold*price*h;
 out.penalty+=(demand-sold)*125*h;
 out.spill+=Math.max(0,net-demand)*h
}
function avPlan(c,stats,manual=null){
 const month=c.month,[days]=avCalendar[month],deal=avOffer(c);
 const outage=stats.map((p,i)=>p?avDowntime(c.fleet[i],p):0);
 const cuts=[...new Set([0,...outage,days])].sort((a,b)=>a-b);
 const row={month,offer:c.offer,sold:0,required:0,generated:0,revenue:0,penalty:0,spill:0,lineLoss:0,curtailed:0,charged:0,released:0,fuel:0,om:0,water:0,rent:0,service:0,bonus:0,
  units:stats.map((p,i)=>p?{mw:0,mwh:0,days:stats[i].points.length?outage[i]:days,health:0}:null)};
 const blocks=avBlocks.map(([name,factor,tariff])=>({name,demand:deal.mw*factor,price:deal.price*tariff,net:0,peak:null,gross:0,sold:0,loss:0,power:0,units:Array(5).fill(0)}));
 for(let i=0;i<5;i++)if(stats[i]){
  row.om+=stats[i].fixed*days*24;row.rent+=avSites[i].rent*1e6;
  if(c.fleet[i].service)row.service+=avServiceCost(i)
 }
 for(let d=1;d<cuts.length;d++){
  const offline=outage.reduce((v,n,i)=>v|(n>=cuts[d]?1<<i:0),0),n=cuts[d]-cuts[d-1];
  const list=avCombinations(c,stats,offline);
  const {picks,power}=avDay(c,list,blocks);
  for(const [j,b] of blocks.entries()){
   const p=picks[j],h=n*8,battery=power[j];
   row.charged+=Math.max(0,-battery)*h;
   row.released+=Math.max(0,battery)*h;
   row.om+=Math.max(0,battery)*h*avBattery.cycling;
   b.power+=battery*n/days;
   const meter=(net,time)=>{
    const mw=net+battery;
    b.net+=mw*time/(days*8);
    b.sold+=Math.min(mw,b.demand)*time/(days*8);
    avMeter(row,mw,b.demand,b.price,time)
   };
   if(!offline)b.peak=p;
   const i=manual?.id,focus=j===1&&!offline&&manual&&p.points[i];
   const add=(id,mw,time,exported=mw)=>{
    const out=mw*time;
    row.units[id].mwh+=out;row.generated+=out;row.curtailed+=(mw-exported)*time;
    const loss=exported*time*avSites[id].loss;
    row.lineLoss+=loss;b.loss+=loss/(days*8);
    b.gross+=out/(days*8);b.units[id]+=out/(days*8)
   };
   p.points.forEach((q,k)=>{if(q&&(!focus||k!==i))add(k,q.net,h)});
   row.fuel+=p.fuel*h;row.om+=p.variable*h;row.water+=p.water*h;
   if(!focus){meter(p.net,h);continue}
   // Repeat the player's eight-hour peak on normal days only. Settlement
   // recomputes regional delivery for every interval, capped by line headroom.
   const site=avSites[i],room=avCap(c,site.bus)-p.flows[site.bus]+focus.net;
   const other=p.net-focus.net*(1-site.loss),fuel=avFuel(month,i);
   if(manual.a.history.length!==96)throw Error('Finish the shift before settling.');
   row.manual={id:i,score:shiftReport(manual.a).score,lost:manual.a.lost,trips:manual.a.trips};
   for(const r of manual.a.history){
    const hours=n/12;
    const exportMW=Math.min(room,r.net);
    meter(other+exportMW*(1-site.loss),hours);
    row.fuel+=(r.fuel-focus.fuel*fuel)*hours;
    row.om+=(r.om-stats[i].fixed-focus.variable)*hours;
    row.water+=(r.water-focus.water)*hours;
    row.bonus+=Math.min(exportMW,focus.net)*Math.max(0,(row.manual.score-70)/30)*7*hours;
    add(i,r.net,hours,exportMW)
   }
  }
 }
 for(let i=0;i<5;i++)if(stats[i]){
  const r=row.units[i],u=c.fleet[i];
  r.mw=blocks[1].peak.points[i]?.net||0;
  const duty=r.mwh/Math.max(1,stats[i].rated*days*24);
  const wear=1+Math.round(duty*9)+(row.manual?.id===i?2*row.manual.trips:0);
  r.health=Math.max(0,(u.service?100:u.h)-wear)
 }
 const balance=row.generated-row.lineLoss-row.curtailed-row.charged+row.released-row.spill-row.sold;
 if(Math.abs(balance)>1e-4||!Number.isFinite(balance))throw Error('Monthly energy balance failed.');
 row.cost=row.fuel+row.om+row.rent+row.service+row.penalty;
 row.margin=row.revenue+row.bonus-row.cost;
 row.cash=c.cash+row.margin;
 row.reliability=row.sold/row.required;
 return {row,blocks,deal,days,normal:days-Math.max(...outage)}
}
function avClose(c,row){
 if(c.month!==row.month||avSum(c).over||!Number.isFinite(row.cash))throw Error('This contract is closed.');
 c.cash=row.cash;c.month++;c.ledger.push(row);
 c.fleet.forEach((u,i)=>{if(u){u.h=row.units[i].health;u.service=false}})
}
