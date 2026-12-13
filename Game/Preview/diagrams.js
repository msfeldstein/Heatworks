// Diagram states belong to the exact table row chosen by Station::Solve.
;(()=>{
const dialog=$('diagrams');
const colors=['#61beff','#e8bf71','#61beff','#ff9c54','#62ebc3','#c3adff','#ff9c54','#62ebc3','#62ebc3','#61beff','#e8bf71'];
const legs=['Condensate pump','Feedwater heating','Feed pump','Heat addition','HP expansion','Separation','Reheat','IP expansion','LP expansion','Condensation','LP extraction','Saturation'];
const charts=['T–s','h–s','p–h'];
const fmt=(v,n=2)=>Number(v.toFixed(n)).toLocaleString('en-US',{maximumFractionDigits:n});
const delta=(v,n=2)=>(v>0?'+':'')+fmt(v,n);
let branch8=0,mode=0,pinned=null,live,focus=0;
function capture(){
 branch8=Math.min(branch8,count8()-1);
 const sample8=(k,i,j)=>bm8(branch8,k,i,j);
 const paths=Array.from({length:12},(_,leg)=>Array.from({length:custom7()&&leg!==11?0:game.samples(leg)},(_,i)=>{
  const [p,t,h,s,x]=[0,1,2,3,4].map(k=>game.sample(leg,i,k));
  return {p,t,h,s,x,leg,i}
 }));
 const labels=['Condensate pump','Open heater','Feed pump','Main steam','HP outlet','Dry steam','Hot reheat','IP outlet','LP exhaust',flash()?'Condensate return':'Condenser outlet'];
 const tr=route6().map(i=>['','HP','IP','LP'][i]);
 labels[4]=tr[0]+(single6()?' exhaust':' outlet');labels[8]=tr.at(-1)+' exhaust';
 if(back6())labels[9]='Process return';
 legs[4]=tr[0]+' expansion';legs[8]=tr.at(-1)+' expansion';
 legs[9]=back6()?'Process heat':'Condensation';
 const stations=[];
 function mark(pt,name){pt.name=name;pt.num=stations.push(pt)}
 if(custom7()){
  const segments=[];let prev;
  for(let i=0;i<sample8(0,2,0);i++){
   const [p,t,h,s,x,leg,label]=[0,1,2,3,4,5,6].map(c=>sample8(3,i,c));
   const pt={p,t,h,s,x,leg,i};paths[leg].push(pt);
   if(prev){
    if(segments.at(-1)?.leg!==leg)segments.push({leg,path:[prev]});
    segments.at(-1).path.push(pt)
   }
   prev=pt;
   if(label)mark(pt,label<100?['','Condensate lift','Main steam','Separated steam',back6()?'Process return':'Condenser outlet'][label]:label<200?'H'+(label-99)+' outlet':label<300?'Pump after H'+(label-199):label<400?'T'+(label-299)+' outlet':label<500?'Reheat T'+(label-399):'T'+(Math.floor((label-500)/8)+1)+' rotor '+((label-500)%8+1))
  }
  return {paths,segments,stations,name:titles[source()]+' · '+(count8()>1?'Train '+letters8[branch8]+' · '+Math.round(sample8(4,0,0)*100)+'% flow':desc7()),power:s(0),eff:s(1),cycle:s(2),cost:s(65),cap:s(63),p:s(60),t:s(61),pressure:s(15),heater:heater7(),rh:s(62)}
 }
 if(flash())mark(paths[4][0],'Flash steam');
 for(let leg=0;leg<=9;leg++){
  const path=paths[leg];if(!path.length)continue;
  if(leg===1)for(let i=1;i<path.length-1;i++)mark(path[i],'Closed heater '+i);
  if(leg===8)paths[10].forEach((pt,i)=>mark(pt,tr.at(-1)+' bleed '+(i+1)));
  mark(path.at(-1),labels[leg])
 }
 const name=(source()===0?settings[22][get(22)+1]+' coal':titles[source()])+' · '+tr.join('–');
 return {paths,stations,name,power:s(0),eff:s(1),cycle:s(2),cost:s(65),cap:s(63),p:s(60),t:s(61),pressure:s(15),heater:get(1),rh:s(62)}
}
function axes(){
 const top=Math.max(live.t,pinned?.t||0);
 const ph=mode===2,ts=mode===0;
 const xmax=ph?4000:9,ymax=ts?(top<=280?420:700):ph?400:4000;
 const width=800,height=444,left=74,right=780,y0=388,y1=24;
 const X=x=>left+(right-left)*x/xmax;
 const Y=y=>y0-(y0-y1)*(ph?Math.log(y/.03)/Math.log(ymax/.03):y/ymax);
 const xy=q=>[X(ph?q.h:q.s),Y(ph?q.p:ts?q.t:q.h)];
 const ticks=(max,d)=>Array.from({length:Math.floor(max/d)+1},(_,i)=>i*d);
 const xTicks=ticks(xmax,ph?500:1),yTicks=ph?[.05,.1,.3,1,3,10,30,100,300]:ticks(ymax,ts?(top<=280?60:100):500);
 const xTitle=ph?'Specific enthalpy  h  (kJ/kg)':'Specific entropy  s  (kJ/kg·K)';
 const yTitle=ph?'Pressure  p  (bar absolute, log)':ts?'Temperature  T  (°C)':'Specific enthalpy  h  (kJ/kg)';
 const grid=xTicks.map(x=>'<path d="M'+X(x)+' '+y0+'V'+y1+'"/><text x="'+X(x)+'" y="408">'+x+'</text>').join('')+
 yTicks.map(y=>'<path d="M'+left+' '+Y(y)+'H'+right+'"/><text x="62" y="'+(Y(y)+4)+'" style="text-anchor:end">'+y+'</text>').join('');
 const line=arr=>'M'+arr.map(pt=>xy(pt).map(v=>v.toFixed(2)).join(',')).join('L');
 function plot(data,ghost){
  return (data.segments||data.paths.slice(0,10).map((path,leg)=>({path,leg}))).map(({path,leg:j})=>{
   if(!path.length)return '';
   const stroke=ghost?'#bac6db':colors[j];
   let svg='<path d="'+line(path)+'" stroke="'+stroke+'" stroke-width="'+(ghost?2:3.2)+'" '+(ghost?'stroke-dasharray="6 5" opacity=".72"':'')+'/>';
   if(!ghost&&[3,4,6,7,8,9].includes(j)){
    const i=Math.floor((path.length-1)*.54);
    const [a,b]=xy(path[i]),[c,d]=xy(path[i+1]);
    const angle=Math.atan2(d-b,c-a)*180/Math.PI;
    svg+='<path d="M-5 -5L5 0L-5 5" stroke="'+stroke+'" stroke-width="2.5" transform="translate('+((a+c)/2)+' '+((b+d)/2)+') rotate('+angle+')"/>';
   }
   return svg
  }).join('')
 }
 const dome=live.paths[11].filter(pt=>!ph||pt.p>=.03),critical=xy(dome[(dome.length-1)/2]);
 let svg='<svg viewBox="0 0 '+width+' '+height+'" id="steamPlot" aria-label="'+xTitle+' against '+yTitle+'">'+
 '<g class="grid5">'+grid+'</g><g class="axis5"><text x="427" y="437">'+xTitle+'</text><text transform="translate(17 206) rotate(-90)">'+yTitle+'</text></g>'+
 '<path d="'+line(dome)+'" fill="#448ba31a" stroke="#77a9be" stroke-width="1.5" stroke-dasharray="4 3"/>'+
 '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+(pinned?plot(pinned,true):'')+plot(live,false)+'</g>'+
 '<g transform="translate('+critical.join(' ')+')"><path d="M0 -5L5 0L0 5L-5 0Z" fill="#f7e9bd"/><title>Critical point · 373.946 °C · 220.64 bar</title></g>';
 const labels=[];
 const coords=live.stations.map(xy);
 live.stations.forEach((pt,i)=>{
  const [x,y]=coords[i],color=colors[pt.leg];
  let loc;
  for(const r of [17,31,47,63]){
   for(const theta of [-.8,.8,-2.35,2.35,0,Math.PI,1.57,-1.57]){
    const xx=x+Math.cos(theta)*r,yy=y+Math.sin(theta)*r;
    if(xx<left+4||xx>right-4||yy<y1-6||yy>y0-5)continue;
    if(labels.some(([u,v])=>Math.hypot(u-xx,v-yy)<22)||coords.some(([u,v])=>Math.hypot(u-xx,v-yy)<13))continue;
    loc=[xx,yy];break
   }
   if(loc)break
  }
  loc=loc||[x+15,y-14];labels.push(loc);
  svg+='<g data-state="'+i+'"><path d="M'+x+' '+y+'L'+loc.join(' ')+'" stroke="'+color+'"/><circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+color+'" stroke="#0b1d27"/><circle cx="'+loc[0]+'" cy="'+loc[1]+'" r="9.7" fill="#0b222e" stroke="'+color+'"/><text x="'+loc[0]+'" y="'+(loc[1]+4)+'" fill="'+color+'">'+pt.num+'</text><title>'+pt.name+'</title></g>'
 });
 svg+='<circle id="probe" r="7" fill="none" stroke="#fff" stroke-width="2" pointer-events="none"/></svg>';
 return {svg,xy}
}
function showState(pt,xy){
 const [x,y]=xy(pt),ring=$('probe');ring.setAttribute('cx',x);ring.setAttribute('cy',y);
 const phase=pt.x>=0?(pt.x===1?'Saturated vapor':pt.x===0?'Saturated liquid':fmt(pt.x*100,2)+'% dry'):pt.p>220.64?(pt.t>373.946?'Supercritical fluid':'Compressed liquid'):pt.leg<=2||pt.leg===3&&pt.h<2100?'Compressed liquid':'Superheated vapor';
 $('probeInfo').innerHTML='<b style="color:'+colors[pt.leg]+'">'+(pt.num?pt.num+' · '+pt.name:legs[pt.leg])+'</b><div>'+phase+'</div>'+
  [['Pressure',fmt(pt.p,4)+' bar'],['Temperature',fmt(pt.t,2)+' °C'],['Enthalpy',fmt(pt.h,2)+' kJ/kg'],['Entropy',fmt(pt.s,4)+' kJ/kg·K']].map(([k,v])=>line(k,v)).join('');
 dialog.querySelectorAll('.state5').forEach(b=>b.classList.toggle('current',+b.dataset.state===pt.num-1))
}
function fill(){
 const selected=live?.stations[focus]?.name;
 live=capture();
 const same=live.stations.findIndex(q=>q.name===selected);
 focus=same>=0?same:Math.max(0,live.stations.findIndex(q=>q.name==='Main steam'));
 const {svg,xy}=axes();
 const metrics=[[s(75)?'Grid export':'Reference only','power','MW'],['Net efficiency','eff','%'],['Steam cycle','cycle','%'],['New build cost','cost','$/MWh']];
 const controls=[20,...(source()===0?[22]:[]),...(custom7()||flash()?[]:[0,1]),...(back6()?[]:[8])].map(k=>{
  const labels=k===8?coolingNames:settings[k].slice(1);
  return '<label>'+settings[k][0]+'<select data-cycle="'+k+'">'+labels.map((name,i)=>'<option value="'+i+'" '+(get(k)===i?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'
 }).join('');
 const warn=!s(75)?' · Blocked, reference only':!s(76)?' · Water limit':s(78)?' · '+fmt(s(78),1)+' MWth delivered':'';
 const subtitle=live.name+' · '+fmt(live.p)+' bar · '+fmt(live.t,1)+' °C · '+live.pressure+' kPa exhaust'+warn;
 const ref=pinned?pinned.name+' · '+fmt(pinned.p)+' bar · '+pinned.pressure+' kPa · '+pinned.heater+(pinned.heater===1?' heater · ':' heaters · ')+(pinned.rh?'reheat':'no reheat'):'';
 dialog.innerHTML='<div class="row"><div><h2>Cycle charts</h2><div class="hint5">'+subtitle+'</div></div><div class="group">'+charts.map((n,i)=>'<button data-axis="'+i+'" class="'+(mode===i?'active':'')+'">'+n+'</button>').join('')+'<button id="pin5">'+(pinned?'Clear reference':'Pin reference')+'</button><button id="done5" class="main">Done</button></div></div>'+
 '<div class="controls5">'+(count8()>1?'<label>Steam path · plant totals below<select id="path8">'+branches8().map(b=>'<option value="'+b+'" '+(branch8===b?'selected':'')+'>Train '+letters8[b]+' · '+fixed(bm8(b,4,1,0)*s(4)*bm8(b,4,0,0)/1000,1)+' MW shaft</option>').join('')+'</select></label>':'')+controls+'</div>'+
 '<div class="metrics5">'+metrics.map(([title,key,unit])=>'<div><small>'+title+'</small><strong>'+fixed(live[key])+' '+unit+'</strong>'+(pinned?'<span style="color:var(--'+((live[key]-pinned[key])*(key==='cost'?-1:1)<0?'amber':'mint')+')">'+delta(live[key]-pinned[key])+' '+(unit==='%'?'pp':unit)+'</span>':'')+'</div>').join('')+'</div>'+
 '<div class="plotwrap5"><div><div class="key5">'+[['#ff9c54','Heat input'],['#62ebc3','Expansion'],['#61beff','Cooling & pumps'],['#e8bf71','Heaters'],['#77a9be','Saturation'],['#f7e9bd','◆ Critical point']].filter((_,i)=>!(flash()&&i===0)&&!(heater7()===0&&i===3)).map(([c,v])=>'<span style="color:'+c+'">'+v+'</span>').join('')+'</div>'+svg+
 '<div class="hint5">'+(pinned?'<b>– – Reference</b> &nbsp; '+ref:'Pin a reference, then change a setting to compare paths and performance.')+'</div></div>'+
 '<div class="inspector5"><div id="probeInfo"></div><div class="states5">'+live.stations.map((pt,i)=>'<button class="state5" data-state="'+i+'"><b style="color:'+colors[pt.leg]+'">'+pt.num+'</b> '+pt.name+'</button>').join('')+'</div></div></div>'+
 '<div class="row bottom5"><div class="hint5">Hover over a curve or choose a state. Changes apply to your design. '+(flash()?'Only the flashed steam path is shown. The return goes to the field.':source()===1&&!single6()?'The separator follows the HP turbine. Drains are omitted.':get(22)?'Once-through heating above 220.64 bar has no boiling plateau.':'The main path omits drain return lines.')+'</div><button id="csv5">Export states ↓</button></div>';
 if(!$('bay9').hidden)dialog.querySelectorAll('[data-cycle]').forEach(el=>{el.disabled=true;el.title='Change equipment in the assembly hall.'});
 const points=live.paths.slice(0,11).flat().map(pt=>[pt,...xy(pt)]);
 const plot=$('steamPlot');
 const reset=()=>showState(live.stations[focus],xy);
 reset();
 plot.onpointermove=e=>{
  const target=e.target.closest('[data-state]');
  if(target){showState(live.stations[+target.dataset.state],xy);return}
  const m=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse());
  let dist=25,point;
  for(const [pt,x,y] of points){const d=Math.hypot(m.x-x,m.y-y);if(d<dist){point=pt;dist=d}}
  if(point)showState(point,xy);else reset()
 };
 plot.onpointerleave=reset;
 dialog.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>{focus=+b.dataset.state;reset();dialog.querySelector('.state5.current').scrollIntoView({block:'nearest'})});
 dialog.querySelectorAll('[data-axis]').forEach(b=>b.onclick=()=>{mode=+b.dataset.axis;fill()});
 $('pin5').onclick=()=>{pinned=pinned?null:live;fill()};
 $('done5').onclick=()=>dialog.close();
 $('csv5').onclick=()=>{
  const csv=['State,Location,Pressure_bar_abs,Temperature_C,Enthalpy_kJ_kg,Entropy_kJ_kg_K,Vapor_mass_fraction',...live.stations.map(q=>[q.num,q.name,fixed(q.p,5),fixed(q.t,3),fixed(q.h,4),fixed(q.s,6),q.x<0?'':fixed(q.x,6)].join(','))].join('\r\n');
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='Heatworks-'+live.name.replace(/[^a-zA-Z]+/g,'-')+'-'+live.p+'bar.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}
dialog.onchange=e=>{
 if(e.target.id==='path8'){branch8=+e.target.value;fill();return}
 if(!e.target.hasAttribute('data-cycle'))return;
 const k=+e.target.dataset.cycle,v=+e.target.value;
 record(snapshot());if(k===20)game.switchSource(v);else for(let i=0;i<7&&get(k)!==v;i++)game.edit(k,1);
 if(broken7()){dialog.close();refresh(issue7().join(' · '));return}
 refresh('Cycle updated. Use Undo to return to the previous design.');fill();
 dialog.querySelector('[data-cycle="'+k+'"]')?.focus({preventScroll:true})
};
$('charts').onclick=()=>{if(broken7()){editor7();return}fill();dialog.showModal();dialog.scrollTop=0}
})();

