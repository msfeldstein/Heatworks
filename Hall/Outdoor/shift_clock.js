// Dispatch is a sequence of solved five-minute intervals. Clock and settlement
// are independent of rendering frequency and of the player's time multiplier.
const defaultOrders=[[0,80,.95],[60,95,1.25],[150,70,.78],[210,86,1.05],[270,100,1.65],[360,75,.88],[420,94,1.32]];
let shiftSchedule=defaultOrders;
const shiftLength=480,shiftStep=5,shiftRamp=5,shiftTolerance=.05;
function shiftTime(min){
 const m=Math.round(min)+360;
 return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
function shiftOrder(at,base,price){
 const interval=shiftSchedule.findLast(q=>q[0]<=at);
 return {target:base*interval[1]/100,price:price*interval[2],percent:interval[1]}
}
function shiftAccount(){
 return {minutes:0,onTarget:0,lost:0,energy:0,required:0,sold:0,revenue:0,fuel:0,om:0,water:0,loss:0,trips:0,repairs:0,history:[]}
}
function settleShift(account,row,base){
 if(account.minutes>=shiftLength)return;
 const hours=shiftStep/60,delivered=Math.min(row.net,row.target),error=Math.abs(row.net-row.target)/base;
 account.history.push({...row,minute:account.minutes});
 account.minutes+=shiftStep;
 account.onTarget+=error<=shiftTolerance+1e-8?shiftStep:0;
 account.lost+=row.online?0:shiftStep;
 account.energy+=row.net*hours;account.required+=row.target*hours;account.sold+=delivered*hours;
 account.revenue+=delivered*row.price*hours;
 account.om+=row.om*hours;account.fuel+=row.fuel*hours;
 account.water+=row.water*hours;
 account.loss+=Math.min(1,error/.20)*shiftStep
}
function shiftReport(a){
 const uptime=1-a.lost/(a.minutes||1),matched=a.onTarget/(a.minutes||1),delivery=a.sold/(a.required||1);
 const score=a.minutes?Math.round(55*(1-a.loss/a.minutes)+25*uptime+20*delivery):0;
 return {score,uptime,matched,delivery,margin:a.revenue-a.fuel-a.om,pass:a.minutes===shiftLength&&matched>=.80&&a.lost<=15}
}
