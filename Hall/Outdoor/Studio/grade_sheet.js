// The player can follow a section on the head plot back to the yard.
function gradeSheet(index){
 const record=solution.runs?.get(index),grade=record?.grade;
 if(!grade)return;
 const {profile,low,pv,perMetre}=grade;
 const left=66,right=905,top=30,bottom=288;
 const fmtP=n=>fmt(n,n>100?0:1);
 const view=profile.map(o=>({...o,floor:o.z+pv/perMetre}));
 const all=view.flatMap(o=>[o.floor,o.total,o.grade,o.z]);
 const min=Math.min(0,...all),max=Math.max(...all);
 const rough=(max-min)/5,scale=10**Math.floor(Math.log10(rough));
 const step=([1,1.5,2,2.5,3,4,5,6,8,10].find(n=>n*scale>=rough)||10)*scale;
 const lower=Math.floor(min/step)*step,upper=Math.ceil(max/step)*step;
 const x=v=>left+(right-left)*v/record.len;
 const y=v=>bottom-(bottom-top)*(v-lower)/(upper-lower);
 let svg='<svg id="sdGradeChart" viewBox="0 0 930 335" role="img" aria-label="Absolute hydraulic grade and pipe centre along the route">';
 const tx=(u,v,s,a='middle',c='#a8bfcf')=>'<text x="'+u+'" y="'+v+'" text-anchor="'+a+'" fill="'+c+'">'+s+'</text>';
 for(let v=lower;v<=upper+1e-5;v+=step)svg+=pixelLine([left,y(v)],[right,y(v)],'#304958')+tx(left-11,y(v)+5,fmtP(v),'end');
 svg+=tx(left,17,'m head','start')+tx(right,bottom+39,'Distance along route · m','end');
 for(let i=0;i<=5;i++){
  const u=x(i*record.len/5);
  svg+=pixelLine([u,top],[u,bottom],'#334758')+tx(u,bottom+20,fmt(i*record.len/5,1));
 }
 const corners=k=>view.map(o=>[x(o.x),y(o[k])].join(','));
 const curve=(k,col,w,style='')=>'<polyline points="'+corners(k).join(' ')+'" stroke="'+col+'" stroke-width="'+w+'" stroke-linejoin="round" fill="none" stroke-dasharray="'+style+'"/>';
 svg+='<polygon points="'+[...corners('z'),...corners('floor').reverse()].join(' ')+'" fill="#ff695e" fill-opacity=".22"/>';
 svg+=curve('total','#9eb6fc',1.7,'6 4')+curve('grade','#68e9ce',3.2)+curve('floor','#ff8974',2,'5 3')+curve('z','#fcbd68',2.9);
 for(const o of view.filter(o=>o.name))svg+=pixelLine([x(o.x),top],[x(o.x),bottom],'#cedeec6a',1,'5 4')+
    '<circle cx="'+x(o.x)+'" cy="'+y(o.grade)+'" r="4" fill="#e4faff"><title>'+txt(o.name)+'</title></circle>';
 svg+='<g id="sdGradeCursor"></g></svg>';
 const controls=[...solution.runs.values()].filter(q=>q.grade).map(q=>btn('grade',lineName(q.i)+' · '+q.grade.role,q.i,q.i===index?'sdOn':'' )).join('');
 const issue=low.margin<0;
 const body='<div class="sdGradeChoice">'+controls+'</div>'+
  '<div class="sdGradeValues">'+mk('Velocity head',units(grade.speed))+mk('Vapor pressure',fmt(pv,2)+' kPa(a)')+
  mk('Lowest margin',units(low.margin),issue?'sdBad':'sdGood')+mk('At distance',units(low.x))+'</div>'+
  '<div class="sdGradeKey"><i>Hydraulic grade</i><i>Total head</i><i>Pipe centre</i><i>Vapor limit</i></div>'+svg+
  '<div class="sdGradeChoice" id="sdGradeReadout"></div>'+
  row(btn('gradeLow','Locate minimum margin',index,'sdAccent'),btn('gradePoint','Inspect cursor in 3D',index),btn('pickLine','Edit route',index))+
  help((issue?'The profile falls below the vapor limit. Pressure there cannot be maintained by a continuous liquid column. ':'')+
   'Move across the chart to trace the line. Absolute pressure head equals hydraulic grade minus pipe elevation. The vapor limit adds the liquid vapor pressure head to that elevation. Values below the limit indicate a failed single-phase calculation.')+
  help('Each pump supplies the head datum for its adjacent pipes. Return lines work back from an atmospheric outlet. The pump bank’s extra suction loss is applied near the pump. This steady-flow check excludes pressure surges.');
 modal(lineName(index)+' · '+lineTitle(index),body,'Water circuit   /   Head profile');
 const chart=$('sdGradeChart');
 function track(o){
  S.gradePoint=o.point;
  const u=x(o.x),color=o.margin>0?'#8af4dc':'#ff9278';
  $('sdGradeCursor').innerHTML=pixelLine([u,top],[u,bottom],color,1.6)+[o.z,o.grade].map(v=>'<circle cx="'+u+'" cy="'+y(v)+'" r="5" fill="'+color+'" stroke="#112733" stroke-width="2"/>').join('');
  $('sdGradeReadout').innerHTML='<b>'+units(o.x)+'</b><span>Elevation '+units(o.z)+'</span><span>Pressure '+(o.pressure>0?fmt(o.pressure,1)+' kPa(a)':'No liquid solution')+'</span><b style="color:'+color+'">Margin '+units(o.margin)+'</b>'
 }
 track(low);
 chart.onpointermove=e=>{
  const rect=chart.getBoundingClientRect();
  const t=clamp(((e.clientX-rect.left)*930/rect.width-left)/(right-left),0,1)*record.len;
  const j=view.findIndex(a=>a.x>=t);
  if(j<=0){track(view[j===0?0:view.length-1]);return}
  const a=view[j-1],b=view[j],alpha=(t-a.x)/Math.max(1e-8,b.x-a.x);
  const obj={x:t,point:a.point.clone().lerp(b.point,alpha)};
  for(const k of ['grade','margin','pressure','z'])obj[k]=a[k]+(b[k]-a[k])*alpha;
  track(obj)
 }
}
function locateGrade(i,low=true){
 const record=solution.runs?.get(i),target=low?record?.grade?.low.point:S.gradePoint;
 $('sdModal').close();sdLine(i);
 if(target){S.probe={point:target,i};moveView(target,Math.max(12,record.diameter*10));inform('Line profile · Select Edit pipe to change the route.')}
}
