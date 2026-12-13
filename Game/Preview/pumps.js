// Flows in m³/s, heads in m, pressures absolute in kPa, power in MW.
// Per-stage curves at nameplate speed. Each housing discharges through
// a check valve into one manifold. No extrapolation beyond the last point.
function vapor12(c){
 const t=c+273.15,x=1-t/647.096;
 return 22064*Math.exp(647.096/t*(-7.85951783*x+1.84408259*x**1.5-11.7866497*x**3+22.6807411*x**3.5-15.9618719*x**4+1.80122502*x**7.5))
}
const pumpModes12=['Duty','Auto standby','Isolated','Tripped'];
const in12=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
function validPump12(b){
 if(!b||!Array.isArray(b.units)||!in12(b.units.length,1,6)||!in12(b.ref,1e-7,500)||!in12(b.fixed,0,15000)||!in12(b.loss,0,5000)||!in12(b.suction,0,300)||!in12(b.level,-100,300)||!in12(b.margin,0,100)||!in12(b.pressure,0,22000)||!in12(b.temp,-1,370)||typeof b.secure!=='boolean'||typeof b.free!=='boolean')return false;
 return b.units.every(u=>u&&Number.isInteger(u.mode)&&in12(u.mode,0,3)&&in12(u.speed,25,150)&&in12(u.limit,.01,1000)&&Number.isInteger(u.stages)&&in12(u.stages,1,40)&&Array.isArray(u.points)&&in12(u.points.length,3,10)&&u.points.every((r,j)=>Array.isArray(r)&&r.length===4&&in12(r[0],0,1000)&&in12(r[1],0,20000)&&in12(r[2],j?1:0,j?100:0)&&in12(r[3],0,500)&&(j?r[0]>u.points[j-1][0]&&r[1]<u.points[j-1][1]:r[0]===0)))
}
function auto12(d){
 const n=d.feed?Math.min(30,Math.ceil(d.h/220)):1;
 const points=[[0,1.26,.24,.68],[.55,1.17,.82,.8],[1,1,1,1],[1.24,.81,.93,1.4],[1.55,.46,.65,2.25]].map(([q,h,e,r])=>[q*d.q,h*d.h/n,q?Math.max(1,d.eta*e):0,r*(d.feed?5:3)]);
 const fixed=d.feed?d.h:d.h*.4,suction=d.feed?0:Math.min(1,d.h*.2);
 return {ref:d.q,fixed,loss:d.h-fixed-suction,pressure:0,temp:-1,level:d.feed?15:2,suction,margin:1,secure:false,free:false,units:[{mode:0,speed:100,limit:d.limit,stages:n,points}]}
}
function characteristics12(u){
 const r=u.speed/100;
 return u.points.map(([q,h,e,n])=>[q*r,h*u.stages*r*r,e,n*r*r])
}
function atHead12(curve,h){
 if(h>=curve[0][1])return [0,0,0];
 for(let j=1;j<curve.length;j++){
  const a=curve[j-1],b=curve[j];
  if(h>=b[1]-1e-9){
   const f=(a[1]-h)/(a[1]-b[1]),mix=i=>a[i]+f*(b[i]-a[i]);
   return [mix(0),mix(2),mix(3)]
  }
 }
 return null
}
function hydraulic12(d,b){
 const pressure=b.pressure||d.pressure,temp=b.temp<0?d.temp:b.temp;
 const pv=d.feed&&b.temp<0?d.pressure:vapor12(temp);
 const available=q=>(pressure-pv)*1000/(9.81*d.rho)+b.level-2*d.y-b.suction*(q/b.ref)**2;
 const system=q=>(d.feed?d.h:b.fixed)+(b.loss+b.suction)*(q/b.ref)**2;
 const curves=b.units.map(characteristics12),free=b.free&&!d.feed&&!d.river;
 function run(mask){
  const ids=curves.map((_,j)=>j).filter(j=>mask&(1<<j));
  const out={mask,ids,flow:0,head:0,power:0,errors:[],rows:[],margin:null,available:available(0)};
  if(!ids.length){out.errors.push('No pumps available.');return out}
  let lo=Math.max(...ids.map(i=>curves[i].at(-1)[1])),hi=Math.max(...ids.map(i=>curves[i][0][1]));
  const sum=h=>ids.reduce((q,i)=>q+(atHead12(curves[i],h)?.[0]||0),0);
  const above=h=>{const q=sum(h);return (free||q<d.q)&&h>system(q)};
  if(above(lo)){hi=lo;out.errors.push('Beyond curve end. Extend the measured range or lower speed.')}
  else for(let j=0;j<54;j++){
   const mid=(lo+hi)/2;
   if(above(mid))hi=mid;else lo=mid
  }
  const head=(lo+hi)/2,flow=sum(head);
  out.head=head;out.flow=flow;out.available=available(flow);
  if(flow<d.q*(1-1e-6))out.errors.push('Short of required flow. Increase speed, stages or online capacity.');
  for(const i of ids){
   const [q,eta,npsh]=atHead12(curves[i],head)||[0,0,0];
   const name='P'+(i+1),power=q>0?d.rho*9.81*q*head/(1e4*eta):0;
   const margin=out.available-npsh;
   out.rows.push({i,q,eta,power,margin,npsh});
   if(q<=1e-10){out.errors.push(name+' check valve closed at this head.');continue}
   out.margin=out.margin===null?margin:Math.min(out.margin,margin);
   if(margin<-1e-6)out.errors.push(name+' cavitation risk · available NPSH below required.');
   else if(margin<b.margin-1e-6)out.errors.push(name+' suction margin below the specified reserve.');
   if(power>b.units[i].limit+1e-8)out.errors.push(name+' motor overload · '+mw(power)+' exceeds '+b.units[i].limit+' MW.');
   out.power+=power
  }
  if(d.feed&&out.power>0){
   out.liftEfficiency=d.rho*9.81*d.q*d.h/(out.power*1e6*.96);
   if(out.liftEfficiency<.05||out.liftEfficiency>1.000001)out.errors.push('Feed lift exceeds the supported efficiency range.')
  }
  return out
 }
 const bits=n=>n.toString(2).split('1').length-1;
 const duty=b.units.reduce((v,u,i)=>u.mode===0?v|(1<<i):v,0);
 const enabled=b.units.reduce((v,u,i)=>u.mode<2?v|(1<<i):v,0);
 const cache=new Map();
 // Keep duty units where possible. Try idle replacements before giving
 // up on a failed, overloaded or insufficient operating combination.
 function dispatch(excluded){
  let first=null;
  const primary=duty&~excluded,options=[];
  for(let n=enabled&~excluded;n;n=(n-1)&enabled&~excluded)options.push(n);
  const score=n=>100*bits(primary&~n)+bits(n&~primary);
  options.sort((a,b)=>score(a)-score(b)||a-b);
  for(const n of options){
   if(bits(primary&~n)>bits(n&~duty))continue;
   if(!cache.has(n))cache.set(n,run(n));
   const state=cache.get(n);
   if(!state.errors.length)return state;
   first??=state
  }
  return first||run(0)
 }
 const s=dispatch(0),losses=s.ids.map(i=>({i,after:dispatch(1<<i)}));
 const redundant=!s.errors.length&&losses.every(x=>!x.after.errors.length);
 const issues=[...s.errors];
 if(b.secure&&!redundant)issues.push('N+1 required. At least one running pump has no adequate backup.');
 return {...s,issues,losses,redundant,curves,pressure,temp,pv,system,d,b,free}
}

function feedDuty12(p,i){
 const read=j=>bm8(i,6,0,j),rho=read(2),h=read(3);
 if(!rho||!h)return null; // Geothermal uses the wellfield return.
 const q=s(4)*bm8(i,4,0,0)/rho;
 return {feed:true,y:p.y,q,rho,h,pressure:100*read(0),temp:read(1),eta:78.72,limit:Math.max(1,Math.ceil(1.6*rho*9.81*q*h/787200))}
}
function coolingDuty12(p){
 const loop=circuit11(),river=loop.river,rho=1000,q=loop.flow;
 const h=s(40)*1e6*(river?.7:.8)/(rho*9.81*q);
 return {feed:false,river,y:p.y,q,rho,h,pressure:101.325,temp:river?s(27):[23,14,30][model.cfg.weather],eta:p.eta,limit:p.rating}
}
function banks12(result,fail,cw){
 const map=result.banks=new Map(),eff=[.82,.82,.82];
 const feeds=model.parts.filter(p=>p.k==='pump');
 // A change to the final liquid lift changes the heat required per kg.
 // Iterate at fixed source duty before evaluating the shaft and cooling.
 for(let step=0;step<15;step++){
  let change=0;
  for(const p of feeds){
   const i=result.assign.get(p.id)[0],d=feedDuty12(p,i);
   if(!d)continue;
   const station=hydraulic12(d,p.bank||auto12(d));map.set(p.id,station);
   const next=station.errors.length?eff[i]:Math.min(1,station.liftEfficiency);
   change=Math.max(change,Math.abs(next-eff[i]));eff[i]=next
  }
  if(change<1e-8)break;
  if(step===14){fail('Feed pump operating point did not converge.',feeds[0]);result.solved=false;return}
  game.feedBanks(...eff);
  if(broken7()){
   result.solved=false;
   fail('Feed pump adjustment made the steam cycle infeasible. Check pressure, lift and heater temperatures.',feeds[0]);return
  }
 }
 convertPower(result,fail);
 let electric=0;
 if(cw){
  const d=coolingDuty12(cw),station=hydraulic12(d,cw.bank||auto12(d));
  map.set(cw.id,station);electric=station.power
 }
 let trip=false;
 for(const [id,bank] of map)for(const issue of bank.issues){
  trip=true;const part=find(id);
  fail((part.k==='cw'&&issue.includes('overload')?'CW pump overload':title(part))+' · '+issue,part)
 }
 game.pumpLoad(electric,trip?1:0)
}

// A bank sits on the selected skid. Preview all edits locally until Apply.
const f12=(x,n=3)=>Number.isFinite(x)?Number(x.toFixed(n)).toString():'—';
const ids12=v=>v.ids.map(i=>'P'+(i+1)).join(' + ')||'None';
const readiness12=v=>v.issues.length?'Blocked':v.redundant?'N+1 ready':'No reserve';
function bankPanel12(p){
 const v=solution.banks?.get(p.id);
 if(!v&&p.k==='pump'&&model.parts.some(t=>t.k==='geo'))return '<p>Geothermal reinjection is included in the wellfield load.</p>';
 const open=button('curves','Pump workshop ↗','mint9');
 if(!v)return (p.bank?open+button('auto12','Reset to automatic'):'<p>Complete the plant circuit to size an initial pump curve.</p>');
 return open+pair('Bank',p.bank?v.b.units.length+' installed':'Auto-sized')+pair('Running',ids12(v))+pair('Reserve',v.redundant?'N+1 ready':'Unprotected')+
 pair('Flow',f12(v.flow,4)+' m³/s')+pair('Head',f12(v.head,1)+' m')+pair('Bank input',mw(v.power))+pair('Min. NPSH margin',v.margin===null?'—':fixed(v.margin,2)+' m')+
 (v.issues.length?'<p class="no9">'+txt(v.issues[0])+'</p>':'')+(p.bank?button('auto12','Reset to automatic'):'')
}
function pumpChart12(v,active,detail){
 const u=v.curves[active],row=v.rows.find(r=>r.i===active);
 const curves=v.ids.map(i=>v.curves[i]),bound=Math.max(0,...curves.map(c=>c.at(-1)[1])),top=Math.max(...u.map(p=>p[1]),...curves.map(c=>c[0][1]));
 const total=[];
 if(curves.length)for(const h of [bound,...curves.flatMap(c=>c.map(p=>p[1])).filter(h=>h>=bound)].sort((a,b)=>b-a)){
  total.push([curves.reduce((sum,c)=>sum+(atHead12(c,h)?.[0]||0),0),h])
 }
 const maxQ=1.08*(detail?u.at(-1)[0]:Math.max(v.d.q,u.at(-1)[0],...total.map(p=>p[0]))),maxH=detail?100:1.12*Math.max(top,v.system(v.d.q)),maxN=Math.max(1,...u.map(p=>p[3]),v.available)*1.16;
 const x=q=>52+q/maxQ*484,y=h=>218-h/maxH*187;
 let svg='<svg viewBox="0 0 590 265" aria-label="Pump performance plot" role="img"><defs><clipPath id="clip12"><rect x="52" y="26" width="485" height="193"/></clipPath></defs>';
 const text=(a,b,t,color='#aec3d3',align='middle')=>'<text fill="'+color+'" x="'+a+'" y="'+b+'" text-anchor="'+align+'">'+t+'</text>';
 const path=(points,color,width=2,dash='')=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-dasharray="'+dash+'" points="'+points.map(([q,h])=>x(q)+','+y(h)).join(' ')+'"/>';
 const dot=(q,h,c)=>'<circle cx="'+x(q)+'" cy="'+y(h)+'" r="4.4" fill="'+c+'" stroke="#10212c" stroke-width="1.7"/>';
 for(let i=0;i<=5;i++){
  const h=i*maxH/5,q=i*maxQ/5;
  svg+=path([[0,h],[maxQ,h]],'#29414f',1)+path([[q,0],[q,maxH]],'#233946',1)+text(46,y(h)+4,f12(h,maxH>100?0:1),undefined,'end')+text(x(q),235,f12(q,maxQ<1?3:1));
  if(detail)svg+=text(544,y(h)+4,f12(i*maxN/5,1),'#ff9e76','start')
 }
 svg+=text(52,16,detail?'Efficiency (%)':'Head (m)','#9bc8d2','start')+text(294,257,'Flow (m³/s)')+(detail?text(536,16,'NPSH (m)','#ff9e76','end'):'')+'<g clip-path="url(#clip12)">';
 const mark=(idx,scale,color)=>{
  const data=u.map(r=>[r[0],r[idx]*scale]);
  return path(data,color,2.4)+data.map(([q,h])=>dot(q,h,color)).join('')
 };
 if(detail){
  svg+=mark(2,1,'#57e8bf')+mark(3,100/maxN,'#ffb756')+path([[0,100*v.available/maxN],[maxQ,100*v.available/maxN]],'#94c6ff',1.8,'5 4');
  if(row)svg+=path([[row.q,0],[row.q,100]],'#ecf5fc',1,'4 4')
 }else{
  svg+=path(Array.from({length:91},(_,i)=>[maxQ*i/90,v.system(maxQ*i/90)]),'#ffb756',2.5);
  svg+=path([[v.d.q,0],[v.d.q,maxH]],'#90aaba',1.3,'4 4')+path(total,'#54e2c1',4)+mark(1,1,'#87baff');
  if(v.flow>0)svg+=path([[v.flow,v.system(v.flow)],[v.flow,v.head]],'#fff',1.5,'3 2')+dot(v.flow,v.head,'#ffffff');
  if(row)svg+=dot(row.q,v.head,'#96caff')
 }
 return svg+'</g></svg><div class="legend12">'+(detail?'<span>Efficiency</span><span>NPSH required</span><span>NPSH available</span>':'<span>Running bank</span><span>System</span><span>P'+(active+1)+'</span><span>● Operating point</span>')+'</div>'
}
function pumpWorkshop12(p){
 const saved=solution.banks?.get(p.id),d=saved?.d;
 let b=clone(p.bank||saved.b),index=0,detail=false;
 const get=s=>files.querySelector(s);
 const val=n=>Number(n.toPrecision(7));
 function field(label,key,value,min,max,step='any'){
  return '<label>'+label+'<input required type="number" step="'+step+'" min="'+min+'" max="'+max+'" value="'+val(value)+'" data-field="'+key+'"></label>'
 }
 function preview(){
  const valid=validPump12(b)&&[...files.querySelectorAll('[data-field]')].every(el=>el.validity.valid);
  get('#apply12').disabled=!valid;
  get('#error12').textContent=valid?'':'Check the allowed ranges. Start at zero flow, increase flow and decrease head at each point.';
  if(!valid){get('#read12').innerHTML='<p>Correct the curve to update the hydraulic preview.</p>';return}
  if(!d){get('#read12').innerHTML='<p>Reconnect the plant or reset the pump to restore the operating preview.</p>';return}
  const v=hydraulic12(d,b),t=(a,x)=>'<div><small>'+a+'</small><strong>'+x+'</strong></div>';
  const render=()=>'<div class="bar12"><b>Hydraulic preview</b><button id="plot12">'+(detail?'Head & flow':'Efficiency & NPSH')+'</button></div>'+
    pumpChart12(v,index,detail)+
    '<div class="meters12">'+t('Delivered / required · m³/s',f12(v.flow,4)+' / '+f12(d.q,4))+t('Head · m',f12(v.head,1))+t('Bank input',mw(v.power))+'</div>'+
    '<div class="bar12"><b>Running · '+ids12(v)+'</b><b class="'+(v.issues.length?'no9':v.redundant?'yes9':'warn12')+'">'+readiness12(v)+'</b></div>'+
    v.issues.map(e=>'<div class="fail12">'+txt(e)+'</div>').join('')+
    '<div class="table12"><b>Unit</b><b>m³/s</b><b>η %</b><b>MW</b><b>NPSHr</b><b>Margin</b>'+
    v.rows.map(r=>'<b>P'+(r.i+1)+(b.units[r.i].mode===1?' ↑':'')+'</b><span>'+f12(r.q,4)+'</span><span>'+f12(r.eta,1)+'</span><span>'+f12(r.power)+'</span><span>'+fixed(r.npsh,2)+'</span><span class="'+(r.margin<b.margin?'no9':'yes9')+'">'+fixed(r.margin,2)+' m</span>').join('')+'</div>'+
    '<p>Available NPSH <b>'+fixed(v.available,2)+' m</b> · suction '+f12(v.temp,1)+' °C · '+f12(v.pressure,2)+' kPa abs · vapor '+f12(v.pv,2)+' kPa</p>'+
    (v.rows.some(r=>b.units[r.i].mode===1)?'<div class="yes9">↑ Automatic standby engaged</div>':'')+
    '<div class="reserve12"><b>Single-pump outages</b>'+v.losses.map(r=>'<div>Loss of P'+(r.i+1)+' → '+ids12(r.after)+' <span class="'+(r.after.errors.length?'no9':'yes9')+'">'+(r.after.errors.length?txt(r.after.errors[0]):'Holds duty')+'</span></div>').join('')+'</div>';
  get('#read12').innerHTML=render();
  get('#plot12').onclick=()=>{detail=!detail;preview()}
 }
 function show(){
  const u=b.units[index],pNo='P'+(index+1),canAdd=b.units.length<6;
  const control=(id,t,on=true)=>'<button id="'+id+'" '+(on?'':'disabled')+'>'+t+'</button>';
  dialog9('Pump workshop · '+title(p),'<div id="shop12"><div class="controls12"><div class="bar12">'+
   b.units.map((a,i)=>'<button class="'+(i===index?'mint9':'')+'" title="'+pumpModes12[a.mode]+'" data-unit="'+i+'">P'+(i+1)+' · '+['Run','Auto','Off','Trip'][a.mode]+'</button>').join('')+'</div>'+
   '<div class="bar12">'+control('parallel12','+ Parallel',canAdd)+control('backup12','+ Standby',canAdd)+control('drop12','Remove '+pNo,b.units.length>1)+'</div>'+
   '<div class="fields12"><label>Dispatch<select id="mode12">'+pumpModes12.map((m,i)=>'<option '+(i===u.mode?'selected':'')+' value="'+i+'">'+m+'</option>').join('')+'</select></label>'+
   field('Speed %','u.speed',u.speed,25,150)+field('Stages','u.stages',u.stages,1,40,1)+field('Motor MW','u.limit',u.limit,.01,1000)+'</div>'+
   '<div class="bar12"><b>'+pNo+' · rated-speed curve</b>'+control('point12','+ Point',u.points.length<10)+'</div>'+
   '<div class="curve12"><b>Q · m³/s</b><b>m / stage</b><b>η wire %</b><b>NPSHr · m</b><b></b>'+
   u.points.map((row,i)=>row.map((n,j)=>field('','r.'+i+'.'+j,n,i&&j===2?1:0,!i&&j===2?0:[1000,20000,100,500][j])).join('')+'<button data-del="'+i+'" '+(!i||u.points.length<=3?'disabled':'')+'>×</button>').join('')+'</div>'+
   '<div class="bar12"><b>System & suction</b>'+control('trip12',u.mode===3?'Restore '+pNo:'Trip '+pNo)+'</div>'+
   '<div class="fields12">'+field('Ref. m³/s','ref',b.ref,.0000001,500)+(p.k==='cw'?field('Static m','fixed',b.fixed,0,15000):'<label>Lift · m<strong>'+f12(d?.h,1)+'</strong></label>')+
   field('Other loss m','loss',b.loss,0,5000)+field('Level m','level',b.level,-100,300)+field('Suct. loss m','suction',b.suction,0,300)+field('NPSH min Δ','margin',b.margin,0,100)+field('kPa abs','pressure',b.pressure,0,22000)+field('Water °C','temp',b.temp,-1,370)+'</div>'+
   '<p>0 kPa and −1 °C follow the plant. Level is relative to the floor. Losses add at reference flow. NPSH min Δ sets the required extra margin in metres.</p>'+
   '<label><input type="checkbox" id="nplus12" '+(b.secure?'checked':'')+'> Require N+1 to start</label>'+
   (d&&!d.feed&&!d.river?'<label><input type="checkbox" id="free12" '+(b.free?'checked':'')+'> Allow excess flow</label>':'')+'</div>'+
   '<div id="read12"></div></div><div class="bar12"><span id="error12"></span><button class="mint9" id="apply12">Apply pump bank</button></div>');
  files.querySelectorAll('[data-field]').forEach(el=>{
   el.setAttribute('aria-label',el.parentElement.textContent||pNo+' curve '+el.dataset.field);
   el.oninput=()=>{
    const [key,i,j]=el.dataset.field.split('.'),n=el.valueAsNumber;
    if(key==='r')u.points[i][j]=n;else if(key==='u')u[i]=n;else b[key]=n;
    preview()
   }
  });
  files.querySelectorAll('[data-unit]').forEach(el=>el.onclick=()=>{if(!validPump12(b))return;index=+el.dataset.unit;show()});
  files.querySelectorAll('[data-del]').forEach(el=>el.onclick=()=>{u.points.splice(+el.dataset.del,1);show()});
  get('#mode12').onchange=e=>{u.mode=+e.target.value;show()};
  get('#trip12').onclick=()=>{u.mode=u.mode===3?0:3;show()};
  get('#drop12').onclick=()=>{b.units.splice(index,1);index=0;show()};
  get('#nplus12').onchange=e=>{b.secure=e.target.checked;preview()};
  if(get('#free12'))get('#free12').onchange=e=>{b.free=e.target.checked;preview()};
  for(const [id,mode] of [['parallel12',0],['backup12',1]])get('#'+id).onclick=()=>{
   if(!validPump12(b)||!canAdd)return;
   index=b.units.length;b.units.push({...clone(u),mode});show()
  };
  get('#point12').onclick=()=>{
   if(!validPump12(b))return;
   let i=1;for(let k=2;k<u.points.length;k++)if(u.points[k][0]-u.points[k-1][0]>u.points[i][0]-u.points[i-1][0])i=k;
   u.points.splice(i,0,u.points[i].map((v,j)=>j===2?Math.max(1,(v+u.points[i-1][j])/2):(v+u.points[i-1][j])/2));show()
  };
  get('#apply12').onclick=()=>{
   if(!validPump12(b))return;
   files.close();edit(()=>p.bank=b,'Pump bank saved. Test the plant to check the new operating point.')
  };
  preview()
 }
 show()
}

