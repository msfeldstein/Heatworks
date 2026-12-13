// Persist experimental settings even when the resulting station cannot start.
settings[23]=['Wire preset','HP → IP → LP','HP → LP','HP → IP','IP → LP','HP only','IP only','LP only'];
settings[24]=['Heat delivery','Power only','Extract 10%','Extract 25%','Extract 50%','Extract 80%','Backpressure 1 bar','Backpressure 3 bar','Backpressure 5 bar'];
settings[25]=['Pump head Δp','Auto','5 bar','60 bar','160 bar','250 bar','310 bar'];
settings[26]=['Exhaust target','Auto','5 kPa','8 kPa','12 kPa','18 kPa'];
settings[27]=['Start rules','Contract','Sandbox'];
settings[28]=['Sink capacity','Design + 15%','50%','75%','100%','125%'];
const routes6=[[1,2,3],[1,3],[1,2],[2,3],[1],[2],[3]];
const route6=()=>routes6[get(23)],single6=()=>custom7()?branches8().some(b=>game.branchGet(b,0)===1):get(23)>=4;
const back6=()=>get(24)>=5&&(custom7()||single6()),sandbox6=()=>!!get(27);
const pipeName6=([a,b])=>devices[a]+(b===6?' ↔ ':' → ')+devices[b];
function warnings6(){
 const bits=s(74),issues=[];
 if(broken7())issues.push(issue7());
 if(bits&8192)issues.push(['Casing mismatch','Rewire to match the casing groups in your custom train.']);
 function add(bit,name,reason){if(bits&bit)issues.push([name,reason])}
 for(let j=0;j<ends.length;j++){
  const need=!!(s(80)&(1<<j)),e=ends[j];
  if(need&&!linked(j)){
   const missing=e.filter(d=>cell(d)<0);
   issues.push(['Missing line · '+pipeName6(e),missing.length?'Place '+missing.map(d=>devices[d]).join(' and ')+', then connect the ports.':'Join these two tiles using Pipe.'])
  }
  if(!need&&linked(j))issues.push(['Extra line · '+pipeName6(e),'This path does not fit the selected train. Toggle the red line off or finish an alternate route.'])
 }
 add(4,'No reheater crossover','Turn reheat off or select multiple turbine casings.');
 add(8,'No heater extraction port','Choose None under Heater train or add a second casing.');
 add(16,'Incompatible heat delivery',single6()?'Extraction needs at least two sections per train. Try backpressure.':'Backpressure uses a single casing in this model. Choose a single preset and disable reheat and heaters.');
 add(32,'Steam overdraw','Requested '+s(88)+'% of inlet steam. Only '+fixed(s(87))+'% remains. Reduce extraction or remove a heater.');
 add(64,'Insufficient pump pressure','The pump train can supply '+fixed(s(83))+' bar. It needs at least '+fixed(s(82))+' bar. Increase the rating or select Auto.');
 add(128,'Condenser too warm','Requested '+s(15)+' kPa. '+(s(81)?'The lowest modeled pressure is '+s(81)+' kPa. Choose Auto or change the sink.':'No pressure in the model meets the required approach.'));
 add(256,'Heat sink overloaded','The condenser rejects '+fixed(s(5),1)+' MWth into a '+fixed(s(84),1)+' MWth system. Increase capacity or supply process heat.');
 add(512,'Cycle balance failed','Check energy and mass flows. This combination has no accepted solution.');
 add(1024,'No electricity left to export','The generator cannot cover the internal electrical loads.');
 add(2048,'Conflicting exhaust settings','Set Exhaust target to Auto. The process header sets backpressure.');
 return issues
}
function status6(){
 if(!s(75))return 'Start blocked';
 if(!s(76))return 'Water limit exceeded';
 if(!s(77))return sandbox6()?'Sandbox ready':'Contract unmet';
 return 'Ready to start'
}
function panel6(){
 const issues=warnings6();
 return '<div class="lab6"><div class="summary"><small>Commissioning test</small><strong class="'+(s(21)?'good':'warn')+'">'+(running?'Online':status6())+'</strong></div>'+
 option(27)+'<p class="tip">Sandbox keeps equipment and water limits. You can run at a loss or below contract output.</p>'+
 section('Steam routing')+button7()+(custom7()?line('Custom',desc7())+'<button id="quick7">Return to standard controls</button>':'')+option(24)+(custom7()?line('Site route',settings[23][metric7(0,4,0)+1]):option(23))+
 '<button id="wire6">Rewire placed equipment</button><p class="tip">Rewiring replaces site pipes. Use Pipe on any two tiles to experiment. Red lines are outside this route. Undo restores the last edit.</p>'+
 (custom7()||flash()?'':option(0)+option(1))+
 section('Equipment limits')+(flash()?'':option(25))+option(26)+(back6()?'':option(28))+
 '<p class="tip">Ratings test installed equipment. Changing a test limit does not change capital costs.</p>'+
 section('Start checks')+line('Equipment',s(75)?'Pass':issues.length+' faults',s(75)?'good':'warn')+line('Water limits',s(76)?'Pass':'Fail',s(76)?'good':'warn')+
 line('Contract',s(77)?'Pass':'Unmet',s(77)?'good':'warn')+
 '<button id="report6">Inspect test report ↗</button>'+
 (s(89)?'<p class="tip warn">Exhaust moisture exceeds 12%. Review blade wear in the report.</p>':'')+
 section('Try a layout')+'<button id="cogen6">Heat & power · two casings</button><button id="process6">Backpressure · single casing</button><button id="fail6">Troubleshoot a failed start</button></div>'
}
function report6(){
 if(broken7()){modal('Commissioning / Start blocked','<div class="fault6"><b>'+issue7()[0]+'</b><div>'+issue7()[1]+'</div></div><p>Open the steam train workshop to repair this design. No power is dispatched.</p>');return}
 const issues=warnings6(),test=line('Net electric potential',mw(s(0)))+line('Useful heat',fixed(s(78),1)+' MWth')+
 (count8()>1?branches8().map(b=>line('Train '+letters8[b]+' · shaft',mw(bm8(b,4,1,0)*s(4)*bm8(b,4,0,0)/1000))).join(''):'')+
 line('Total useful efficiency',fixed(s(79))+'%')+line('Steam heat input',fixed(s(58),1)+' MWth')+
 line('Condenser duty',fixed(s(5),1)+' MWth')+line('Shaft power',mw(s(23)+s(24)+s(25)))+
 line('Pump work',mw(s(42)*.96))+line('Energy residual',fixed(Math.abs(1000*s(86)),4)+' kW')+
 (!single6()?line('Available for extraction',fixed(s(87))+'%')+line('Final exhaust flow',fixed(s(85))+'%'):'')+
 (!back6()?line('Lowest exhaust target',s(81)+' kPa'):'');
 const problems=issues.map(([name,reason])=>'<div class="fault6"><b>'+name+'</b><div>'+reason+'</div></div>').join('');
 const permits=goals().slice(4).filter(([ok])=>!ok).map(([,n])=>'<div class="fault6">Water limit · '+n+'</div>').join('');
 const misses=goals().slice(1,4).filter(([ok])=>!ok).map(([,n])=>'<div class="check warn">○ '+n+'</div>').join('');
 modal('Commissioning   /   '+(running?'Online':status6()),'<div class="report6"><div><div class="summary">'+titles[source()]+' &nbsp; · &nbsp; '+(count8()>1?count8()+' parallel trains':settings[23][get(23)+1])+' &nbsp; · &nbsp; '+settings[24][get(24)+1]+'</div>'+
 section('Equipment & routing')+(problems||'<div class="good">✓ Modeled equipment checks passed</div>')+
 (s(89)?'<p class="tip">Wear warning · A train exceeds 12% moisture. Combined exhaust is '+fixed(100-s(6),1)+'% moisture. Check the last-stage design and reheat.</p>':'')+
 (s(85)<10?'<p class="tip">Very little steam reaches the exhaust. Minimum flow and ventilation heating need separate review.</p>':'')+
 section('Water limits')+(permits||'<span class="good">✓ Within scenario limits</span>')+
 section('Contract')+(!s(75)||!s(76)?'<div class="warn">Not eligible until equipment and water checks pass.</div>':misses||'<div class="good">✓ Power, budget and annual result pass</div>')+
 '<p class="tip">'+(sandbox6()?'In Sandbox you can miss the commercial targets.':'Use Sandbox to test designs below the contract targets.')+'</p></div><div class="box">'+
 section(s(75)?'Design balance':'Reference only · no operation')+test+
 '<p class="tip">'+(s(75)?'':'Failed layouts show the selected train calculation with any excess extraction capped. No electricity is dispatched. ')+
 'The residual checks steam energy conservation. Useful efficiency includes exported electricity and process heat. Heat delivery assumes a matching customer. Heat revenue and customer equipment costs are excluded.</p></div></div>',true)
}
function bind6(){
 $('report6').onclick=report6;
 $('wire6').onclick=()=>{record(snapshot());game.wire(custom7()?metric7(0,4,0):get(23));first=-1;refresh('Applied the selected route to placed equipment.')};
 const example=(r,h,fail)=>{
  const old=snapshot();if(custom7())restore({...old,train:null});record(old);first=-1;
  const set=(k,v)=>{for(let i=0;i<8&&get(k)!==v;i++)game.edit(k,1)};
  set(27,1);set(24,h);set(25,0);set(26,0);set(28,0);
  set(0,r>=4||flash()?0:1);set(1,r>=4||flash()?0:1);set(8,0);game.wire(r);
  if(fail){set(28,1);set(26,1);if(!flash())set(25,1)}
  refresh('Test layout applied. Undo restores the prior design.');$('scroll').scrollTop=0;report6()
 };
 $('cogen6').onclick=()=>example(1,2,false);
 $('process6').onclick=()=>example(4,6,false);
 $('fail6').onclick=()=>example(0,0,true)
}
