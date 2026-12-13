// The outlook runs exactly the same closure and wear logic as a committed
// month on an independent copy. It never submits changes to the save bridge.
let avTrial=0;
function avProjection(c,offer){
 const forecast=clone(c);forecast.offer=offer;
 for(let m=c.month;m<12&&!avSum(forecast).over;m++){
  const {row}=avPlan(forecast,avPerformance(forecast));
  avClose(forecast,row)
 }
 return forecast
}
function avSeason(c){
 const forecast=avProjection(c,avTrial),summary=avSum(forecast);
 const deficits=[];
 if(forecast.cash<0)deficits.push('cash');
 if(summary.count<summary.g.stations)deficits.push('stations');
 if(summary.sold<summary.g.goal*1000)deficits.push('energy');
 if(summary.profit<summary.g.profit*1e6)deficits.push('earnings');
 if(summary.reliability<summary.g.reliable)deficits.push('reliability');
 const rows=avCalendar.map((m,i)=>{
  const r=forecast.ledger[i],past=i<c.month,available=c.fleet.reduce((sum,u)=>sum+(u?avStudy(u.b,m[1]).rated:0),0);
  return '<b class="'+(i===c.month?'avGood':'')+'">'+avMonths[i].slice(0,3)+(past?' ✓':'')+'</b><span>'+opClimate[m[1]]+'</span><span>'+(past?'—':avFmt(available,0))+'</span>'+
   '<span>'+(r?avOffer({...c,month:i},r.offer).mw:'—')+'</span>'+
   '<span class="'+(r?avCol(r.reliability>=summary.g.reliable):'')+'">'+(r?avPct(r.reliability):'—')+'</span>'+
   '<span class="'+(r?avCol(r.margin>=0):'')+'">'+(r?avMoney(r.margin):'—')+'</span>'+
   '<span class="'+(r&&r.cash<0?'avBad':'')+'">'+(r?avMoney(r.cash):'—')+'</span><span>'+m[7]+'</span>'
 }).join('');
 return avBox('<div class="avSub">'+avHeading('Planning / annual outlook','Test a contract')+
  '<div class="avSwitch">'+avBtn('trialPrev','‹')+'<b>'+avOffers[avTrial][0]+'</b>'+avBtn('trialNext','›')+'</div></div>'+
  '<p>Assumes this bid for all remaining months, automatic dispatch, current work orders and no new projects. Available MW is before outages, losses and line limits. A check marks a closed month.</p>'+
  '<div class="avCalendar avYear"><small>Month</small><small>Weather</small><small>Avail. MW</small><small>Bid MW</small><small>Served</small><small>Margin</small><small>Cash</small><small>Event</small>'+rows+'</div>'+
  avHint((forecast.cash<0?'Cash runs out in '+avMonths[forecast.month-1]+'. ':'')+
    'Projected '+avFmt(summary.sold/1000,0)+' GWh · '+avPct(summary.reliability)+' served · '+avMoney(summary.profit)+' earned. '+
    (deficits.length?'Below target for '+deficits.join(', ')+'.':'All board targets met.'),!!deficits.length)+
  avButtons(avBtn('back','Back to network'),avBtn('chooseTrial','Select for '+avMonths[c.month]+' only',avTrial,'avPrimary',avTrial===c.offer)),true)
}
