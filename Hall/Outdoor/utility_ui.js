// The entire network desk runs inside the game's existing controls canvas.
let avToastTimer;
const avFmt=(n,d=1)=>n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const avMoney=n=>(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?avFmt(Math.abs(n)/1e6,2)+'M':Math.abs(n)>=1000?avFmt(Math.abs(n)/1000,1)+'k':avFmt(Math.abs(n),0));
const avPct=n=>avFmt(n*100)+'%';
const avCol=x=>x?'avGood':'avBad';
const avBtn=(k,label,i=0,cls='',disabled=false)=>'<button class="'+cls+'" data-av="'+k+'" data-i="'+i+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const avPair=(label,value,cls='')=>'<div class="avPair"><span>'+label+'</span><b class="'+cls+'">'+value+'</b></div>';
const avKpi=(label,value,cls='')=>'<div><small>'+label+'</small><strong class="'+cls+'">'+value+'</strong></div>';
const avHint=(s,hot=false)=>'<div class="avHint '+(hot?'avWarn':'')+'">'+s+'</div>';
const avHeading=(label,name)=>'<small>'+label+'</small><h2>'+name+'</h2>';
const avSub=(title,v='')=>'<div class="avSub"><h3>'+title+'</h3><span>'+v+'</span></div>';
const avButtons=(...b)=>'<div class="avActions">'+b.join('')+'</div>';
const avLogo='<div class="avBrand"><svg viewBox="0 0 44 44" width="38" height="38"><rect x="1" y="1" width="42" height="42" rx="11" fill="#76e8c7"/><path d="M8 30L20 10L23 16L15 30H8ZM20 30L27 18L35 30H28L26 27L24 30Z" fill="#112e34"/></svg><div>Alder Valley<small>UTILITY CAREER</small></div></div>';
function avBox(content,wide=false){
 return '<div class="avShade"><div class="avCard '+(wide?'avWide':'')+'">'+content+'</div></div>'
}
function avSplash(){
 return '<div class="avSplash"><svg class="avBackdrop" viewBox="0 0 800 456" preserveAspectRatio="xMidYMid slice">'+avTerrain()+'</svg>'+
 '<div class="avIntro">'+avLogo+'<small>ONE YEAR &nbsp; / &nbsp; FIVE STATIONS &nbsp; / &nbsp; TWO TRANSMISSION LINES</small>'+
 '<h1>Keep the valley<br>powered.</h1><p>Take charge of Riverbend, a single coal station. Bid for larger contracts, lease new plants and prepare for a summer heatwave. Finish the year with a reliable, profitable network.</p>'+
 '<div class="avChoices">'+avDifficulties.map((g,i)=>avBtn('new','<small>'+(i?'CHALLENGE':'FIRST CAREER')+'</small><strong>'+g.name+' →</strong><span>$'+g.cash+'M cash · '+g.stations+' stations<br>'+avFmt(g.goal/1000,2)+' TWh · '+avPct(g.reliable)+' served<br>$'+g.profit+'M profit target</span>',i)).join('')+'</div>'+
 '<div class="avSub"><span>Automatic checkpoints after each decision</span>'+avBtn('exit','Back to assembly')+'</div></div></div>'
}
function avGoals(c){
 const v=avSum(c);
 return '<div class="avGoals">'+[
 ['Energy sold',avFmt(v.sold/1000,0)+' / '+avFmt(v.g.goal,0)+' GWh',v.sold/(1000*v.g.goal)],
 ['Reliability',c.month?avPct(v.reliability)+' / '+Math.round(v.g.reliable*100)+'%':'Goal '+Math.round(v.g.reliable*100)+'%',c.month?v.reliability/v.g.reliable:0],
 ['Net earnings',avMoney(v.profit)+' / $'+v.g.profit+'M',v.profit/(v.g.profit*1e6)],
 ['Stations',v.count+' / '+v.g.stations,v.count/v.g.stations]
 ].map(([k,t,r])=>'<div><small>'+k+'</small><b>'+t+'</b><div class="avTrack"><i style="width:'+Math.min(100,Math.max(0,r*100))+'%"></i></div></div>').join('')+'</div>'
}
function avBids(c,stats,plan){
 const {deal,row}=plan;
 const choices=avOffers.map((_,i)=>{
  const r=i===c.offer?plan:avPlan({...c,offer:i},stats);
  return avBtn('bid','<div><b>'+r.deal.name+'</b><span>'+r.deal.mw+' MW peak</span></div><div><b>$'+avFmt(r.deal.price,1)+'</b><span>per MWh</span></div><div><b class="'+avCol(r.row.margin>=0)+'">'+avMoney(r.row.margin)+'</b><span>'+avPct(r.row.reliability)+' served</span></div>',i,'avBid '+(i===c.offer?'avSelected':''))
 }).join('');
 const alert=row.reliability<avDifficulties[c.k].reliable;
 return avSub('Choose a contract',avBtn('strict',c.strict?'Favor delivery':'Favor margin',0,'avSmall'))+'<p>Compare the projected margin after expenses. Missing an order costs $125 per MWh.</p><div class="avList">'+choices+'</div>'+
 (alert?avHint('Delivery is below your annual target. Bid smaller, add capacity or check the lines.',true):
 avHint(c.month===0?'Start with Town. Review the month to dispatch automatically or operate Riverbend yourself.':deal.name+' meets your reliability goal. Check service windows before committing.'))+
 avButtons(avBtn('forecast','Annual outlook',0),avBtn('balance','Power balance →',0))
}
function avPlants(c,stats,plan){
 const i=avIndex,u=c.fleet[i],site=avSites[i],b=u?.b||avDesign(i),w=avCalendar[c.month][1];
 const rating=avStudy(b,0),hot=avStudy(b,2),q=stats[i]||avStudy(b,w),pt=q.points.at(-1),cool=b.parts.find(p=>coolers.includes(p.k)).k;
 const day=u?plan.row.units[i].days:0;
 const cost=pt?(pt.fuel*avFuel(c.month,i)+pt.variable)/pt.net:0;
 return '<div class="avSwitch">'+avBtn('prev','‹')+'<div><b>'+site.name+'</b><small>'+site.type+' · '+({wet:'Wet tower',dry:'Dry cooling',hybrid:'Hybrid cooling',river:'River cooling'})[cool]+'</small></div>'+avBtn('next','›')+'</div>'+
 '<div class="avDuo">'+avKpi('Available',pt?avFmt(pt.net)+' MW':'Offline',avCol(!!pt))+avKpi('Heatwave',hot.points.length?avFmt(hot.rated)+' MW':'Blocked',hot.rated?'':'avBad')+'</div>'+
 (!q.points.length?avHint(txt(q.issue),true):'')+
 (u?avBtn('yard','Open 3D workshop →',i,'avPrimary avFull'):'')+
 avPair('Mild weather rating',avFmt(rating.rated)+' MW')+
 avPair('Fuel + variable O&M',pt?'$'+avFmt(cost,2)+'/MWh':'—')+
 avPair('Fixed O&M this month',avMoney(rating.fixed*plan.days*24))+
 avPair('Line · '+avLines[site.bus].name,avFmt(100*site.loss)+'% loss')+
 (u?avSub('Condition',u.h+'% → '+plan.row.units[i].health+'%')+
 '<div class="avTrack"><i style="width:'+u.h+'%;background:'+(u.h<58?'#ffae67':'#71e3c3')+'"></i></div>'+
 avPair('Days offline',pt?day+' days'+(u.service?' · planned':day?' · forced':''):plan.days+' · blocked',!pt||day&&!u.service?'avBad':'')+
 (cool==='dry'?'':avPair('CW standby',q.secure?'Protected':'No reserve'))+
 avButtons(avBtn('mode','Mode · '+avMode[u.mode],i),avBtn('service',u.service?'Cancel service':'Service '+avMoney(avServiceCost(i)),i,u.service?'avSelected':''))+
 '<p>Service restores condition with three days offline. Forced outages begin below 58%. Standby idles the unit. Base load prioritizes the highest feasible setpoint.</p>':
 avPair('Refundable deposit',avMoney(site.bond*1e6))+
 avPair('Monthly lease',avMoney(site.rent*1e6))+
 avHint(c.cash<site.bond*1e6?'Need '+avMoney(site.bond*1e6-c.cash)+' more cash.':'Lease runs through December. Fixed O&M and rent apply even while idle.')+
 avBtn('lease','Review lease →',i,'avPrimary avFull',c.cash<site.bond*1e6))+
 avBtn('curve','Inspect operating points',i,'avLink')
}
function avGrid(c,p){
 return avStorage(c,p)+avSub('Transmission','Normal peak')+'<p>Capacity is shared before line losses. The planner only dispatches combinations that fit.</p>'+
 avLines.map((l,j)=>{
  const n=c.lines[j],cap=avCap(c,j),mw=p.blocks[1].peak.flows[j],cost=l.cost[n]*1e6;
  const names=avSites.filter(q=>q.bus===j).map(q=>q.name);
  return '<div class="avLine">'+avSub(l.name,avFmt(mw,0)+' / '+cap+' MW')+
   '<div class="avTrack"><i style="width:'+Math.min(100,mw/cap*100)+'%"></i></div><p>'+names.join(' · ')+'</p>'+
   (cap<l.caps[n]?avHint('Reduced to 75% this month.',true):'')+
   (n===2?'<b>Fully reinforced</b>':avBtn('upgrade','Build to '+l.caps[n+1]+' MW · '+avMoney(cost),j,'avFull',c.cash<cost))+'</div>'
 }).join('')+avHint('Foothills has scheduled work in April. A September storm affects Estuary. Both events reduce transfer capacity for one month.')
}
function avLedger(c){
 const v=avSum(c);
 return avSub('Year to date',c.month+' / 12')+
 avPair('Opening cash',avMoney(v.g.cash*1e6))+avPair('Operating margin',avMoney(c.ledger.reduce((a,r)=>a+r.margin,0)))+
 avPair('Refundable deposits',avMoney(v.deposits))+avPair('Capital spent',avMoney(c.journal.reduce((a,e)=>a+e.cost,0)-v.deposits))+
 avPair('Net earnings',avMoney(v.profit),avCol(v.profit>=0))+
 avSub('Monthly settlements')+(c.ledger.length?'<div class="avList">'+c.ledger.map(r=>avBtn('history','<b>'+avMonths[r.month]+'</b><span>'+avPct(r.reliability)+'</span><b class="'+avCol(r.margin>=0)+'">'+avMoney(r.margin)+'</b>',r.month,'avHistory')).reverse().join('')+'</div>':'<p>Your first settlement will appear here.</p>')+
 (c.journal.length?avSub('Capital & deposits')+c.journal.slice().reverse().map(e=>avPair(avMonths[e.m].slice(0,3)+' · '+txt(e.reason),avMoney(e.cost))).join(''):'')
}
function avReport(r){
 return '<div class="avDuo">'+avKpi('Energy sold',avFmt(r.sold/1000,2)+' GWh')+avKpi('Delivery',avPct(r.reliability))+'</div>'+
 avPair('Revenue',avMoney(r.revenue))+avPair('Fuel / O&M',avMoney(r.fuel)+' / '+avMoney(r.om))+
 avPair('Lease / service',avMoney(r.rent)+' / '+avMoney(r.service))+
 avPair('Shortfall charge',avMoney(r.penalty),r.penalty>1?'avBad':'')+
 (r.manual?avPair('Shift premium · '+r.manual.score+' pts',avMoney(r.bonus),'avGood'):'')+
 (r.charged?avPair('Battery in / out',avFmt(r.charged,0)+' / '+avFmt(r.released,0)+' MWh'):'')+
 avPair('Operating margin',avMoney(r.margin),avCol(r.margin>=0))+avPair('Closing cash',avMoney(r.cash),avCol(r.cash>=0))+
 '<p>'+avFmt(r.generated/1000,2)+' GWh generated · '+avFmt((r.required-r.sold)/1000,2)+' GWh short · '+avFmt(r.water,0)+' m³ makeup</p>'
}
function avReviewMonth(c,p,manual){
 const r=p.row,active=p.blocks[1].peak.points;
 return avBox(avHeading(avMonths[r.month]+' / '+avOffers[r.offer][0]+' contract',manual?'Settle your shift':'Review dispatch')+
 '<div class="avColumns"><div>'+avReport(r)+'</div><div>'+
 avSub(manual?'Actual shift':'Operate the peak')+
 (manual?avHint(avSites[avManual.id].name+' · '+r.manual.lost+' min offline. Results apply to '+p.normal+' normal days.'):
 '<p>Optional 06:00–14:00 shift. Your export and outages replace the forecast for '+p.normal+' normal days. Earn up to $7/MWh extra for tracking.</p>'+
 '<div class="avList">'+active.map((pt,i)=>pt?avBtn('manual','<b>'+avSites[i].name+'</b><span>'+Math.round(pt.net)+' MW &nbsp; →</span>',i,'avHistory'):'').join('')+'</div>')+
 avSub('Availability')+r.units.map((u,i)=>u?avPair(avSites[i].name,u.days+' d out · '+u.health+'% condition'):'').join('')+'</div></div>'+
 (r.cash<0?avHint('Negative cash will end the career.',true):'')+
 avButtons(avBtn(manual?'cancelShift':'back',manual?'Discard shift':'Revise plan'),avBtn('closeMonth',manual?'Apply results & advance':'Auto dispatch & advance →',0,'avPrimary')),true)
}
function avFinish(c){
 const v=avSum(c),rows=c.ledger,high=Math.max(1,...rows.map(r=>Math.abs(r.margin)));
 const bars=rows.map(r=>'<button data-av="history" data-i="'+r.month+'" title="'+avMoney(r.margin)+'"><i style="height:'+Math.abs(r.margin)*46/high+'%;'+(r.margin<0?'top:50%;background:#ff947b':'bottom:50%')+'"></i><small>'+avMonths[r.month].slice(0,3)+'</small></button>').join('');
 return '<div class="avFinish">'+avLogo+avHeading('Board review / '+v.g.name,v.win?'A profitable year':c.cash<0?'Insolvent in '+avMonths[c.month-1]:'Charter targets missed')+
 '<p>'+(v.win?'You supplied the valley and met every board target.':c.cash<0?'The last settlement exhausted your working capital. Check shortfall penalties and fixed costs before the next bid.':'Meet all four targets and finish with positive or zero cash. Review a month to see where your utility fell short.')+'</p>'+
 avGoals(c)+avSub('Monthly operating margin','Select a month for the ledger')+'<div class="avBars">'+bars+'</div>'+
 '<div class="avTotals">'+avKpi('Cash',avMoney(c.cash))+avKpi('Deposits',avMoney(v.deposits))+avKpi('Peak shifts',rows.filter(r=>r.manual).length)+avKpi('Water used',avFmt(rows.reduce((t,r)=>t+r.water,0)/1e6,2)+'M m³')+'</div>'+
 avButtons(avBtn('exit','Return to assembly'),avBtn('restart','New career',0,'avPrimary'))+'</div>'
}

function avPopup(c,p,stats){
 const i=avIndex,site=avSites[i],m=c.month,back=avBtn('back','Cancel');
 if(avPanel==='start')return avSplash();
 if(avPanel==='history'){
  const r=c.ledger[avHistory];
  return avBox(avHeading('Closed contract / '+avOffers[r.offer][0],avMonths[r.month])+avReport(r)+avButtons(avBtn('back','Back')))
 }
 if(avPanel==='help')return avBox(avHeading('Field guide','Run the utility')+
 '<p><b>1 &nbsp; Choose a monthly bid.</b> Meet peak demand for eight hours. Night and evening orders use 64% and 83% of that demand for eight hours each. Energy beyond the order earns nothing.</p>'+
 '<p><b>2 &nbsp; Expand before summer.</b> Riverbend’s wet cooling fails in the heatwave. Lease a hybrid station or redesign cooling in the workshop. Watch shared line limits.</p>'+
 '<p><b>3 &nbsp; Manage wear.</b> Check condition every month. Service ahead of forced outages. Work at different stations runs in parallel at the start of each month.</p>'+
 '<p>Use Grid to reinforce lines or buy city storage. Select the block totals to see the power balance. Favor delivery prioritizes reliability over fuel savings.</p>'+
 '<p><b>4 &nbsp; Review dispatch.</b> Let the planner operate, or take the peak shift. Its metered output repeats on days with no planned or forced outages.</p>'+
 '<p><b>5 &nbsp; Meet all four targets.</b> Reliability is total MWh sold divided by total MWh ordered. Earnings deduct upgrades and retrofits. Refundable lease deposits count as assets. Negative month-end cash ends the year.</p>'+
 '<p>Career choices autosave. In-progress shifts and unapproved designs are temporary. Prices, weather and wear are gameplay assumptions.</p>'+
 avButtons(avBtn('back','Got it',0,'avPrimary')));
 if(avPanel==='balance')return avBalance(c,p);
 if(avPanel==='batteryQuote')return avBatteryQuote(c,p,stats);
 if(avPanel==='forecast')return avSeason(c);
 if(avPanel==='review'||avPanel==='settle')return avReviewMonth(c,p,!!avManual);
 if(avPanel==='cancelShift')return avBox(avHeading('Peak dispatch','Discard shift results?')+'<p>Return to the previous monthly plan. No costs or rewards from this shift will apply.</p>'+avButtons(avBtn('settle','Keep results'),avBtn('drop','Discard results')));
 if(avPanel==='restart')return avBox(avHeading('Career save','Start over?')+'<p>A new career replaces the current year. Your sandbox and assembly library stay separate.</p>'+avButtons(back,avBtn('start','Choose difficulty')));
 if(avPanel==='lease'){
  const copy=clone(c);avChange(copy,'acquire',i,avDesign(i));
  const q=avPlan(copy,avPerformance(copy));
  return avBox(avHeading('Operating lease',site.name)+avPair('Deposit today',avMoney(site.bond*1e6))+avPair('Rent per month',avMoney(site.rent*1e6))+avPair('Cash after signing',avMoney(copy.cash))+
   avPair('New monthly margin',avMoney(q.row.margin),avCol(q.row.margin>=0))+avPair('Change in delivery',avPct(p.row.reliability)+' → '+avPct(q.row.reliability))+
   avHint('The lease takes effect now and runs through December. Rent and fixed O&M accrue while idle.')+avButtons(back,avBtn('acquire','Sign lease',i,'avPrimary')))
 }
 if(avPanel==='upgrade'){
  const j=avHistory,l=avLines[j],copy=clone(c);avChange(copy,'line',j);
  const r=avPlan(copy,stats).row;
  return avBox(avHeading('Transmission project',l.name+' reinforcement')+avPair('Cost today',avMoney(c.cash-copy.cash))+
   avPair('Current month limit',avCap(c,j)+' → '+avCap(copy,j)+' MW')+avPair('Change in margin',avMoney(r.margin-p.row.margin))+
   avHint('The line enters service immediately. Check the full year for future constraints.')+avButtons(back,avBtn('line','Approve upgrade',j,'avPrimary')))
 }
 if(avPanel==='curve'){
  const q=stats[i]||avStudy(avDesign(i),avCalendar[m][1]);
  return avBox(avHeading(site.name+' / '+opClimate[avCalendar[m][1]],'Operating points')+
   '<div class="avCalendar"><small>Heat</small><small>Net MW</small><small>Eff.</small><small>$/MWh</small><small>Water m³/h</small>'+
   q.points.map(v=>'<b>'+v.load+'%</b><span>'+avFmt(v.net)+'</span><span>'+avFmt(v.eff)+'%</span><span>'+avFmt((v.variable+v.fuel*avFuel(m,i))/v.net,2)+'</span><span>'+avFmt(v.water)+'</span>').join('')+'</div><p>Feasible settings only. Costs include fuel and variable O&M before transmission losses. Water is makeup flow.</p>'+
   (q.issue?avHint(txt(q.issue),true):'')+avButtons(avBtn('back','Close')),true)
 }
 return ''
}
function avWorkPanel(c){
 if(avPanel==='discard')return avBox(avHeading('Station workshop','Discard changes?')+'<p>The commissioned station stays unchanged.</p>'+avButtons(avBtn('resume','Keep editing'),avBtn('revert','Discard work')));
 const v=avCandidate(),i=avWork.i;
 return avBox(avHeading('Commissioning / '+avSites[i].name,'Review retrofit')+
  (v.issue?avHint(txt(v.issue),true):avPair('Mild net output',avFmt(v.baseline.rated)+' → '+avFmt(v.next.rated)+' MW')+
   avPair('Current month',avFmt(v.season.rated)+' MW')+avPair('Heatwave capacity',avFmt(avStudy(v.b,2).rated)+' MW')+
   avPair('Commissioning cost',avMoney(v.same?0:v.cost))+avPair('Cash available',avMoney(c.cash))+
   avHint(v.same?'Change the design before commissioning.':v.cost>c.cash?'Not enough cash for this retrofit.':'Cost includes $150k for the outage plus increases in installed cost and additional pump units. Market and weather settings follow the career.'))+
  avButtons(avBtn('resume','Keep editing'),avBtn('install','Commission',i,'avPrimary',!!v.issue||v.same||v.cost>c.cash)))
}
function avDesk(c,stats,p){
 const m=avCalendar[c.month],r=p.row;
 const tabs=[['bids','Contracts'],['plants','Stations'],['grid','Grid'],['ledger','Ledger']];
 return '<div class="avFrame"><div class="avHead">'+avLogo+
 '<div class="avTime">'+avBtn('forecast',avMonths[c.month]+' &nbsp; / &nbsp; '+opClimate[m[1]]+' ▾')+'<div>'+avMonths.map((_,i)=>'<i class="'+(i<=c.month?'lit':'')+'"></i>').join('')+'</div></div>'+
 avKpi('Available cash',avMoney(c.cash))+avBtn('help','Guide')+avBtn('restart','New year')+avBtn('exit','Assembly ↗')+'</div>'+
 '<div class="avMain"><div class="avBoard"><div class="avMapBar"><small>Regional grid &nbsp; / &nbsp; Normal peak</small><span>● &nbsp; Dispatch &nbsp;&nbsp; <b>● &nbsp; Idle</b> &nbsp;&nbsp; <em>○ &nbsp; Available lease</em></span></div>'+
 '<div class="avViewport">'+avMap(c,stats,p)+'</div>'+
 '<div class="avBrief"><b>'+m[7]+'</b><span>'+m[8]+'</span></div>'+
 '<button class="avLoad" data-av="balance" title="Open the power balance">'+p.blocks.map(b=>'<div><small>'+b.name+' &nbsp; $'+avFmt(b.price,0)+'/MWh</small><b class="'+avCol(b.net>=b.demand)+'">'+avFmt(b.net,0)+' <em>/ '+avFmt(b.demand,0)+' MW</em></b></div>').join('')+'<div><small>Month margin ↗</small><b class="'+avCol(r.margin>=0)+'">'+avMoney(r.margin)+'</b></div></button></div>'+
 '<div class="avSide"><div class="avTabs">'+tabs.map(([k,v])=>avBtn(k,v,0,avTab===k?'avSelected':'')).join('')+'</div><div class="avBody">'+
 ({bids:avBids,plants:avPlants,grid:(_,s,p)=>avGrid(c,p),ledger:()=>avLedger(c)})[avTab](c,stats,p)+'</div>'+
 '<div class="avCommit">'+avBtn('review','Review '+avMonths[c.month]+' dispatch →',0,'avPrimary avFull')+'</div></div></div>'+
 '<div class="avFoot">'+avGoals(c)+'<small>✓ &nbsp; CHECKPOINT '+avDisk.g+'</small></div></div>'
}
function avPaint(){
 const c=avState();
 const last=avDialog.querySelector('.avBody')?.scrollTop||0;
 let html='';
 if(avWork)html=avWorkPanel(c);
 else if(!c||avPanel==='start')html=avSplash();
 else if(avSum(c).over)html=avFinish(c)+avPopup(c);
 else{
  const stats=avPerformance(c),p=avPlan(c,stats,avManual);
  html=avDesk(c,stats,p)+avPopup(c,p,stats)
 }
 avDialog.innerHTML=html+(avToast?'<button class="avToast" data-av="dismiss">'+txt(avToast)+' &nbsp; ×</button>':'');
 if(avDialog.querySelector('.avBody')&&avDialog.dataset.prev===avTab+(avTab==='plants'?avIndex:''))avDialog.querySelector('.avBody').scrollTop=last;
 clearTimeout(avToastTimer);
 if(avToast)avToastTimer=setTimeout(()=>avDialog.querySelector('.avToast')?.remove(),5400);
 avDialog.dataset.prev=avTab+(avTab==='plants'?avIndex:'');
 const frame=avDialog.querySelector('.avFrame,.avFinish');
 if(frame&&avPanel)frame.inert=true
}
async function avAction(k,i){
 if(avBusy)return;
 avToast='';const c=avState();
 if(k==='exit'||k==='resume'){avDialog.close();avPanel='';return}
 if(k==='back'){avPanel=''}
 if(k==='start')avPanel='start';
 if(k==='new'){
  await avCommit(avNew(avDesign(0),i));
  avPanel='';avTab='bids';avIndex=0;avManual=null
 }
 if(['bids','plants','grid','ledger'].includes(k))avTab=k;
 if(k==='forecast')avTrial=c.offer;
 if(k==='trialPrev'||k==='trialNext')avTrial=(avTrial+avOffers.length+(k==='trialNext'?1:-1))%avOffers.length;
 if(k==='chooseTrial'){k='bid';i=avTrial;avTab='bids'}
 if(k==='site')avSelect(i);
 if(k==='prev'||k==='next')avSelect((avIndex+(k==='next'?1:4))%5);
 if(['batteryQuote','balance','lease','curve','review','help','forecast','restart','cancelShift','settle','history','upgrade'].includes(k)){
  avPanel=k;avHistory=i
 }
 if(k==='yard'){avEnterYard(i);return}
 if(k==='revert')avReturn();
 if(k==='drop'){avManual=null;avPanel=''}
 if(k==='manual'){avLaunchShift(i);return}
 if(k==='install'){
  const v=avCandidate();
  if(v.issue||v.same)throw Error(v.issue||'No design changes.');
  const next=clone(c);
  avChange(next,'refit',avWork.i,v.b,v.cost);
  await avCommit(next);avReturn();avToast='Retrofit commissioned · '+avMoney(v.cost)
 }
 if(['battery','strict','release','acquire','bid','service','mode','line'].includes(k)){
  const next=clone(c);
  avChange(next,k==='bid'?'offer':k,i,k==='acquire'?avDesign(i):null);
  await avCommit(next);if(k!=='strict')avPanel='';
  if(k==='strict')avToast=next.strict?'Favor delivery · prioritize serving the full order even at higher cost.':'Favor margin · minimize costs including shortfall charges.';
  if(k==='acquire')avSelect(i)
 }
 if(k==='closeMonth'){
  const r=avPlan(c,avPerformance(c),avManual).row,next=clone(c);
  avClose(next,r);await avCommit(next);
  avManual=null;avPanel='';avTab='bids';
  if(!avSum(next).over)avToast=avMonths[r.month]+' settled · '+avMoney(r.margin)+' · '+avPct(r.reliability)+' served'
 }
 avPaint()
}
avDialog.addEventListener('click',e=>{
 const b=e.target.closest('[data-av]');
 if(!b||avBusy||b.disabled||!avDialog.open)return;
 avAction(b.dataset.av,+b.dataset.i||0).catch(e=>{avToast=e.message;avPaint()})
});
window.addEventListener('keydown',e=>{
 if(avDialog.open&&['Enter',' '].includes(e.key)&&e.target.closest('.avNode')){
  e.preventDefault();e.target.closest('.avNode').dispatchEvent(new MouseEvent('click',{bubbles:true}))
 }
},true);
window.addEventListener('keydown',e=>{if(avDialog.open)e.stopImmediatePropagation()},true);

function avBalance(c,p){
 const r=p.row,peak=Math.max(...p.blocks.flatMap(b=>[b.gross,b.demand,b.net]),1);
 let plots='';
 for(const b of p.blocks){
  const x=b.units.map((v,i)=>v?'<i title="'+avSites[i].name+' · '+avFmt(v)+' MW" style="height:'+100*v/peak+'%;background:'+avColors[i]+'"></i>':'').join('');
  plots+='<div class="avStack"><div class="avStackTop"><b>'+b.name+'</b><span>$'+avFmt(b.price,0)+'/MWh</span></div>'+
   '<div class="avPlot"><div>'+x+'</div><div><i style="height:'+100*b.sold/peak+'%;background:#83ebc6"></i><i style="height:'+100*(b.demand-b.sold)/peak+'%;background:#c27867"></i></div></div>'+
   '<div class="avStackTop"><span>Station</span><span>Order</span></div>'+
   avPair('Net plant',avFmt(b.gross)+' MW')+avPair('Line losses',avFmt(b.loss)+' MW')+
   avPair(b.power<0?'Charge':'Discharge',avFmt(Math.abs(b.power))+' MW')+
   avPair('Delivered',avFmt(b.sold)+' MW')+avPair('Demand',avFmt(b.demand)+' MW')+'</div>'
 }
 const key=c.fleet.map((v,i)=>v?'<span style="color:'+avColors[i]+'">■ '+avSites[i].name+'</span>':'').join(' ');
 return avBox(avHeading(avMonths[c.month]+' / average MW per eight-hour block','Power balance')+
  '<div class="avKey">'+key+' <span class="avGood">■ Delivered</span> <span class="avBad">■ Short</span></div>'+
  '<div class="avPlots">'+plots+'</div>'+
  avHint('Monthly energy · '+avFmt(r.generated/1000,2)+' GWh net generation − '+avFmt(r.lineLoss/1000,2)+' GWh line losses − '+avFmt((r.charged-r.released)/1000,2)+' GWh storage losses − '+avFmt((r.spill+r.curtailed)/1000,2)+' GWh curtailed = '+avFmt(r.sold/1000,2)+' GWh sold.')+
  avButtons(avBtn('strict',c.strict?'Priority · Delivery':'Priority · Margin',0,'avSelected'),avBtn('back','Back to network')),true)
}
const avColors=['#ffbf6b','#8cbbed','#cfadfb','#edd877','#60c6c5'];
function avStorage(c,p){
 const {charged,released}=p.row;
 return avSub('City battery',c.storage?25*c.storage+' MW / '+100*c.storage+' MWh':'Not installed')+
 '<p>Charge overnight from the grid and cover peak or evening shortfalls. Each module stores 100 MWh with 90.25% round-trip efficiency.</p>'+
 (c.storage?avButtons(...avPolicy.map((k,i)=>avBtn('release',k,i,c.release===i?'avSelected':'')))+
 avPair('Charge / discharge',avFmt(charged,0)+' / '+avFmt(released,0)+' MWh'):'')+
 (c.storage<avBattery.max?avBtn('batteryQuote','Add 25 MW · '+avMoney(avBattery.price),0,'avFull',c.cash<avBattery.price):avHint('All four storage modules installed.'))
}
function avBatteryQuote(c,p,stats){
 const next=clone(c);avChange(next,'battery',0);
 const r=avPlan(next,stats).row;
 return avBox(avHeading('Alder City / distribution','Add storage')+avPair('Capital cost',avMoney(avBattery.price))+
  avPair('Installed after purchase',next.storage*25+' MW / '+next.storage*100+' MWh')+
  avPair('This month’s discharge',avFmt(r.released,0)+' MWh')+
  avPair('Change in margin',avMoney(r.margin-p.row.margin))+
  avPair('Delivery',avPct(p.row.reliability)+' → '+avPct(r.reliability))+
  avHint('Each day starts and ends empty. Charging requires spare nighttime delivery. Storage cycles only when it improves your dispatch objective. Cycling costs $3 per MWh discharged.')+
  avButtons(avBtn('back','Cancel'),avBtn('battery','Build storage',0,'avPrimary')))
}