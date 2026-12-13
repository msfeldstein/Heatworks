const opDialog=$('opDialog');
const opCash=n=>(n<0?'−':'')+'$'+Math.round(Math.abs(n)).toLocaleString('en-US');
const opFixed=n=>Math.abs(n)<.05?'0.0':n.toFixed(1);
const opButton=(action,label,n='',cls='')=>'<button class="'+cls+'" data-op="'+action+'" data-n="'+n+'">'+label+'</button>';
const opPair=(a,b)=>'<div class="opRow"><span>'+a+'</span><b>'+b+'</b></div>';
function opOpen(html){
 opDialog.innerHTML=html;
 if(!opDialog.open)opDialog.showModal()
}
function opBrief(){
 if(grab||carry){notice('Finish or cancel placement before starting a shift.');return}
 const issue=solution.faults[0]?.msg||(!solution.solved?'Complete a working assembly to operate it.':'');
 opOpen('<small>CONTROL ROOM &nbsp; / &nbsp; DAY SHIFT &nbsp; 06:00 – 14:00</small><h2>Take the controls</h2>'+
 '<p>Track seven grid orders through a change in weather. Heat ramps by five points every five minutes. Use the forecast to start ramping early.</p>'+
 '<div class="opGoals"><div><b>±5% of full MW</b>Allowed deviation</div><div><b>80% of shift</b>Time in band</div><div><b>≤15 minutes</b>Offline time</div></div>'+
 '<label><input id="opFaults" type="checkbox" checked> Include equipment failures</label><p>Dispatch one repair crew at a time. Resume the clock for repairs, and reconnect after a trip. A lower heat setting can allow early restart.</p>'+
 '<div class="opChoices">'+opButton('training','<small>TRAINING UNIT</small><b>North Fork</b>Hybrid tower · spare pump')+
 '<button data-op="mine" '+(issue?'disabled':'')+'><small>MY ASSEMBLY</small><b>'+txt(model.name)+'</b>'+(!issue?opFixed(s(0))+' MW at full load':'Startup blocked')+'</button></div>'+
 '<div id="opProblem" role="alert">'+txt(issue)+'</div><div class="opRow"><span>Your draft stays intact. Approx. 4 min at 1×.</span>'+opButton('close','Cancel')+'</div>')
}
function opMount(){
 if(!$('opNav'))stage.insertAdjacentHTML('beforeend','<div class="op-only" id="opNav">'+
 ['Train','Plant','Cooling'].map((name,i)=>opButton('camera',name,['train','plant','cool'][i])).join('')+'</div><div class="op-only" id="opState"></div><div class="op-only" id="opForecast"></div>');
 $('opName').textContent=model.name;
 root.querySelector('[data-op=leave]').textContent=operator.career?'‹  Network':'‹  Assembly';
 $('opHold').checked=operator.hold;
 $('opDesk').scrollTop=0;$('opEvents').scrollTop=0;
 $('opSlider').oninput=e=>{if(!operator.done)opSetLoad(+e.target.value);opPaint()};
 $('opHold').onchange=e=>operator.hold=e.target.checked
}
function opChart(x){
 const r=$('opChart'),w=Math.max(280,r.clientWidth),h=Math.max(75,r.clientHeight);
 const X=t=>53+(w-79)*t/shiftLength,Y=m=>9+(h-34)*(1-m/(x.base*1.1));
 const path=(d,c,attr='')=>'<path d="'+d+'" fill="none" stroke="'+c+'" '+attr+'/>';
 const label=(x,y,t,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'">'+t+'</text>';
 let svg='<svg width="100%" height="100%" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Net export and scheduled demand in megawatts">';
 for(let i=0;i<=8;i++){
  svg+=path('M'+X(60*i)+' 6V'+Y(0),'#263944')+label(X(60*i),h-6,shiftTime(60*i))
 }
 for(const f of [0,.5,1]){
  const y=Y(x.base*f);
  svg+=path('M52 '+y+'H'+X(480),'#324551')+label(43,y+4,Math.round(x.base*f),'end')
 }
 const order=shiftSchedule.map(([t,p],i)=>(i?'V':'M'+X(t)+' ')+Y(x.base*p/100)+'H'+X(shiftSchedule[i+1]?.[0]||480)).join('');
 svg+=path(order,'#f5bf64','stroke-width="2" stroke-dasharray="7 4"');
 const now=X(x.a.minutes);
 const trace=x.a.history.map((a,i)=>(i?'V':'M'+X(0)+' ')+Y(a.net)+'H'+X(a.minute+5)).join('');
 if(trace)svg+='<path d="'+trace+'V'+Y(0)+'H53Z" fill="#50e4c0" opacity=".09"/>'+path(trace,'#60e7c4','stroke-width="2.6"');
 svg+=path('M'+now+' 4V'+Y(0),'#d9eff5','opacity=".68"')+'<circle r="4" fill="#69ffda" cx="'+now+'" cy="'+Y(x.read.net)+'"/>';
 r.innerHTML=svg+'</svg>'
}
function opPaint(){
 const x=operator;if(!x)return;
 const {a,read:r}=x,report=shiftReport(a),o=shiftOrder(a.minutes,x.base,x.price),next=shiftSchedule.find(q=>q[0]>a.minutes);
 const waitFans=x.training&&x.problems.some(p=>p.type==='fans')&&next?.[1]>x.load;
 const lead=next?Math.round(Math.abs(next[1]-o.percent)/(2*shiftRamp))*shiftStep:0;
 const diff=r.net-o.target,good=Math.abs(diff)<=x.base*shiftTolerance+1e-7;
 const stat=(k,v,units,cls='')=>'<div><small>'+k+'</small><strong class="'+cls+'">'+v+' <em>'+units+'</em></strong></div>';
 $('opClock').innerHTML='<b>'+shiftTime(a.minutes)+'</b> / 14:00';
 $('opRun').textContent=x.done?'Results':x.paused?x.started?'▶   Resume':'▶   Start shift':'Ⅱ   Pause';
 for(const b of root.querySelectorAll('[data-op="rate"],[data-op="camera"]'))b.classList.toggle('opActive',b.dataset.n===x.view||+b.dataset.n===x.rate);
 $('opStats').innerHTML=stat('Net export',opFixed(r.net),'MW',live?'opGreen':'opRed')+stat('Grid order',opFixed(o.target),'MW','opGold')+
 stat('Deviation',(diff>=.05?'+':'')+opFixed(diff),'MW',good?'opGreen':'opRed')+stat('Thermal eff.',opFixed(r.efficiency),'%')+
 stat('House load',opFixed(r.aux),'MW')+stat('Shift margin',opCash(report.margin),'',report.margin<0?'opRed':'');
 $('opState').innerHTML='<b class="'+(live?'opGreen':'opRed')+'">● &nbsp;'+(live?'ONLINE':'TRIPPED')+'</b> &nbsp; / &nbsp; '+(x.done?'COMPLETE':x.paused?'PAUSED':x.rate+'× LIVE');
 $('opForecast').innerHTML='<span><small>CURRENT &nbsp; '+o.percent+'%</small><b>'+opFixed(o.price)+' $/MWh</b></span>'+
 (next?'<span><small>NEXT &nbsp; '+shiftTime(next[0])+'</small><b>'+opFixed(next[1]*x.base/100)+' MW</b></span>'+'<span><small>'+(waitFans?'After repair':x.command===next[1]?'Queued':(a.minutes>=next[0]-lead)?'Ramp now':'Ramp at '+shiftTime(next[0]-lead))+'</small>'+opButton('next','Set to '+next[1]+'%',next[1])+'</span>':'<b>Final order · 14:00 handover</b>');
 for(const b of $('opDesk').querySelectorAll('input'))b.disabled=x.done;
 $('opLoad').textContent=x.command+'%';
 $('opSlider').value=x.command;
 $('opActual').textContent=(x.tripped?'Restart at ':'Actual ')+x.load+'%';
 root.querySelector('[data-op="match"]').textContent='Set to '+o.percent+'%';
 const issues=x.problems.map((p,i)=>'<div class="opIssue"><b>'+txt(p.name)+'</b>'+
 (x.crew===p?'<span>Repair · '+(p.finish-a.minutes)+' min left</span>':x.crew?'<span>Waiting for crew</span>':opButton('crew','Send crew · '+p.duration+' min',i))+'</div>').join('');
 $('opAlarm').innerHTML=(x.tripped?'<div class="opTrip"><b>Unit offline</b> '+(x.ready?opButton('reset','Reconnect grid','','opMint'):'<div>'+txt(x.block)+'</div>'+(x.derate?opButton('derate','Try restart at '+x.derate+'%'):'' ))+'</div>':'')+issues+
 (x.paused&&x.crew?'<div class="opGold">Resume the clock to complete repairs.</div>':'');
 const count=fanCount(x.cool),bank=x.bank,cfg=model.cfg;
 const enabled=Array.from({length:count},(_,i)=>!((x.cool.fanOff||0)&(1<<i))).filter(Boolean).length;
 const choices=(action,items,index)=>'<div class="opGroup">'+items.map((name,i)=>opButton(action,name,i,index===i?'opActive':'')).join('')+'</div>';
 $('opSink').innerHTML='<div class="opRow"><small>CONDENSER &nbsp; / &nbsp; kPa</small><b class="opGold">'+opClimate[cfg.weather]+'</b></div>'+
 choices('pressure',['Auto','5','8','12','18'],cfg.pressure)+
 (x.cool.k==='river'?choices('intake',['Design flow','75%','125%'],cfg.intake):'')+
 opPair('Backpressure',live?r.kpa.toFixed(2)+' kPa':'—')+opPair('Steam flow',opFixed(r.steam)+' kg/s')+
 (count?opPair('Fans available',enabled+' / '+count):'')+
 (bank?opPair('CW pumps online',live?ids12(bank):'—')+opPair('Pump reserve',bank.redundant?'N+1 ready':'Unprotected'):'');
 $('opScore').textContent='In band  '+Math.round(report.matched*100)+'%  ·  Down '+a.lost+' min';
 const scrolled=$('opEvents').scrollTop;
 $('opEvents').innerHTML=x.events.map(e=>'<div class="'+e.kind+'"><time>'+shiftTime(e.at)+'</time><span>'+txt(e.message)+'</span></div>').join('');
 $('opEvents').scrollTop=scrolled;
 for(const b of root.querySelectorAll('#opDesk button,#opForecast button,[data-op=rate]'))b.disabled=x.done;
 opChart(x)
}
function opSummary(){
 if(operator.career)return avShiftSummary(operator);
 const {a}=operator,q=shiftReport(a);
 opOpen('<small>14:00 &nbsp; / &nbsp; HANDOVER REPORT</small><h2 class="'+(q.pass?'opGreen':'opGold')+'">'+(q.pass?'Shift passed':'Targets missed')+' &nbsp; '+q.score+' / 100</h2>'+
 '<div class="opGoals"><div><b>'+Math.round(q.matched*100)+'%</b>In band · goal 80%</div><div><b>'+a.lost+' min</b>Offline · limit 15</div><div><b>'+a.repairs+' fixed</b>'+a.trips+' unit trip'+(a.trips===1?'':'s')+'</div></div>'+
 opPair('Generated / delivered',opFixed(a.energy)+' / '+opFixed(a.sold)+' MWh')+opPair('Order shortfall',opFixed(a.required-a.sold)+' MWh')+
 opPair('Makeup water',opFixed(a.water)+' m³')+opPair('Energy sales',opCash(a.revenue))+opPair('Fuel / O&M',opCash(a.fuel)+' / '+opCash(a.om))+
 opPair('Operating margin',opCash(q.margin))+
 '<p>Only ordered energy earns revenue. Score weights are 55% tracking, 25% uptime and 20% energy delivered.</p><p>'+
 (a.lost>15?'Send the repair crew immediately. Check cooling pressure and reconnect as soon as the unit is ready.':q.matched<.8?'Lead large orders by half the ramp time. Use + and − to trim export after a change in weather.':'Try the same shift with a different heat source or cooling system.')+'</p>'+
 '<div class="opRow">'+opButton('close','Review trends')+opButton('retry','Replay shift')+opButton('end',operator.career?'Return to network':'Return to assembly','','opMint')+'</div>')
}
function opLeave(){
 if(operator.done)return opSummary();
 operator.paused=true;opPaint();
 opOpen('<small>CONTROL ROOM &nbsp; / &nbsp; '+shiftTime(operator.a.minutes)+'</small><h2>End this shift early?</h2><p>Shift progress will be discarded. Your original assembly and camera will be restored.</p><div class="opRow">'+opButton('close','Keep playing')+opButton('end',operator.career?'Return to network':'Return to assembly','','opMint')+'</div>')
}
function opRun(){
 const x=operator;if(!x)return;
 if(x.done)return opSummary();
 x.started=true;x.paused=!x.paused;x.last=performance.now();opPaint()
}
$('opsY').onclick=opBrief;
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-op]');if(!b)return;
 const k=b.dataset.op,n=b.dataset.n,x=operator;
 if(k==='close')return opDialog.close();
 if(k==='mine'||k==='training')return opPrepare(k==='training',$('opFaults').checked);
 if(!x)return;
 if(k==='retry'){opEnd();opBrief();return opPrepare(opStart.training,opStart.incident)}
 if(k==='settle'&&x.done&&x.career)return avShiftReturn(true);
 if(k==='end')return x.career?avShiftReturn(false):opEnd();
 if(k==='leave')return opLeave();
 if(k==='run')return opRun();
 if(k==='camera'){opCamera(n);opPaint();return}
 if(x.done)return;
 if(k==='rate'){x.rate=+n;x.last=performance.now()}
 if(k==='crew')opDispatchCrew(+n);
 if(k==='derate'&&x.derate)opSetLoad(x.derate);
 if(k==='reset'&&x.ready&&x.tripped){x.tripped=false;opResolve();opNote('Unit synchronized to grid.','ok')}
 if(k==='minus'||k==='plus')opSetLoad(x.command+(k==='plus'?1:-1));
 if(k==='match')opSetLoad(shiftOrder(x.a.minutes,x.base,x.price).percent);
 if(k==='next')opSetLoad(+n);
 if(k==='pressure'||k==='intake'){
  model.cfg[k]=+n;
  opNote((k==='pressure'?'Condenser pressure':'River flow')+' · '+b.textContent+(k==='pressure'&&+n?' kPa':'')+'.');
  opResolve()
 }
 opPaint()
});
window.addEventListener('keydown',e=>{
 if(!active||(!operator&&!opDialog.open))return;
 e.stopImmediatePropagation();
 if(opDialog.open)return;
 if(e.key==='Escape'){e.preventDefault();opLeave()}
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)opRun()}
},true);
window.addEventListener('resize',()=>{if(operator)opChart(operator)});
