function steamSheet(i,mode=0){
 const entry=solution.runs?.get(i),f=entry?.flow,trace=f?.profile;
 if(!trace||trace.length<2)return;
 const cols=[['p','Pressure','bar(a)',3],['t','Temperature','°C',3],['v','Velocity','m/s',2],['h','Enthalpy','kJ/kg',3],['wall','Heat lost','kW',2]];
 const [key,name,unit,digits]=cols[mode],xs=trace.map(t=>t[key]);
 let lo=Math.min(...xs),hi=Math.max(...xs);
 const pad=Math.max(.0005,(hi-lo)*.09);
 lo-=pad;hi+=pad;
 const left=100,right=902,top=35,bottom=271;
 const x=u=>left+(right-left)*u/entry.len,y=v=>bottom-(bottom-top)*(v-lo)/(hi-lo);
 const text=(a,b,title,anchor='middle',color='#a9c4d2')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'" fill="'+color+'">'+title+'</text>';
 const events=trace.filter(p=>p.name&&p.drop>0);
 const worst=events.reduce((u,v)=>!u||u.drop<v.drop?v:u,null);
 const totalLocal=events.reduce((s,v)=>s+v.drop,0);
 let svg='<svg id="sdGradeChart" viewBox="0 0 930 318" role="img" aria-label="Steam state versus distance">'+text(left,19,unit,'start')+text(right,309,'Distance along route · m','end');
 for(let j=0;j<=5;j++){
  const val=lo+(hi-lo)*j/5,h=y(val),a=x(entry.len*j/5);
  svg+=pixelLine([left,h],[right,h],'#304958')+text(left-10,h+4,fmt(val,digits),'end')+
   pixelLine([a,top],[a,bottom],'#304958')+text(a,bottom+19,fmt(entry.len*j/5,1))
 }
 const curve=trace.map(o=>x(o.x)+','+y(o[key]));
 svg+='<polygon points="'+[left+','+bottom,...curve,right+','+bottom].join(' ')+'" fill="#68e9ce" opacity=".08"/>'+
  '<polyline points="'+curve.join(' ')+'" stroke="#68e9ce" stroke-linejoin="round" fill="none" stroke-width="3"/>';
 let rightmost=-1;
 for(const item of events){
  const u=x(item.x),v=y(item[key]),c=item===worst?'#ffc471':'#a8c6ff';
  svg+=pixelLine([u,top],[u,bottom],c,1.3,'3 4')+'<circle cx="'+u+'" cy="'+v+'" r="4" fill="'+c+'"><title>'+txt(item.name)+'</title></circle>';
  if(item===worst||u>rightmost+76&&(!worst||Math.abs(u-x(worst.x))>95)){
   svg+=text(clamp(u,147,864),20,txt(item.name),'middle',c);rightmost=u
  }
 }
 svg+='<g id="sdGradeCursor"></g></svg>';
 const controls=cols.map((q,j)=>btn('steamVar',q[1],j,j===mode?'sdOn':'')).join('');
 const measures='<div class="sdGradeValues">'+mk('Mass flow',fmt(f.mass,2)+' kg/s')+mk('Line loss',fmt(f.dp*100,2)+' kPa')+
  mk('Local losses',fmt(totalLocal*100,2)+' kPa')+mk('Through wall',fmt(f.wall,2)+' kW')+'</div>';
 const controls2=row(btn('steamSpot','Locate cursor in 3D',i,'sdAccent'),worst?btn('steamMax','Largest local loss · '+fmt(worst.drop*100,2)+' kPa',i):'',btn('pickLine','Edit pipe',i));
 modal(lineName(i)+' · Steam profile','<div class="sdGradeChoice">'+controls+'</div>'+measures+svg+
  '<div class="sdGradeChoice" id="sdGradeReadout"></div>'+controls2+
  help('Move over the chart to inspect the nearest calculated state. Fittings and bends appear as constant-enthalpy pressure steps. The trace ends before the turbine governor. Smooth offsets and unplaced fittings have distributed losses.'),lineTitle(i));
 const chart=$('sdGradeChart');
 S.steamInspect={i,worst};
 const at=o=>{
  S.steamInspect.point=o;
  const u=x(o.x),v=y(o[key]);
  $('sdGradeCursor').innerHTML=pixelLine([u,top],[u,bottom],'#ecffff',1.6)+'<circle cx="'+u+'" cy="'+v+'" r="5" fill="white" stroke="#123348" stroke-width="2"/>';
  $('sdGradeReadout').innerHTML='<b>'+units(o.x)+'</b><span>'+fmt(o.p,3)+' bar(a)</span><span>'+fmt(o.t,2)+' °C</span><span>'+fmt(o.v,2)+' m/s</span><span>'+fmt(o.h,2)+' kJ/kg</span><b>'+txt(o.name||'Pipe')+(o.name&&o.drop?' · −'+fmt(o.drop*100,2)+' kPa':'')+'</b>'
 };
 at(worst||trace.at(-1));
 chart.onpointermove=e=>{
  const box=chart.getBoundingClientRect(),u=(e.clientX-box.left)*930/box.width;
  const t=clamp((u-left)/(right-left),0,1)*entry.len;
  let nearest=trace[0];
  for(const o of trace){
   if(Math.abs(o.x-t)<Math.abs(nearest.x-t)||nearest.x===o.x&&o.x<=t)nearest=o
  }
  at(nearest)
 }
}
function findSteamPoint(i,max){
 const f=S.steamInspect;
 if(!f||f.i!==i)return;
 const spot=max?f.worst:f.point;
 if(!spot)return;
 const r=routeAt(i),q=pointAlong(r,spot.x/r.len).p;
 $('sdModal').close();sdLine(i);S.probe={point:q,i};moveView(q,Math.max(6,r.diameter*8));
 inform((spot.name||'Pipe')+' · '+fmt(spot.p,3)+' bar(a) · '+fmt(spot.t,2)+' °C')
}
