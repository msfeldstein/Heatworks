function overlapTitle(o){
 return 'U'+o.a+' · L'+(o.i+1)+' / U'+o.b+' · '+(o.j===null?'part '+o.pid:'L'+(o.j+1))
}
function stationClearances(){
 const {conflicts:c}=stationForecast(),hits=c.pipes;
 const closed=hits.filter(o=>o.block).length;
 const table=hits.slice(0,84).map((o,i)=>{
  const machine=o.j===null,ink=o.block?'sdWarn':'';
  const action=(side,name)=>btn('stationInspect',name,i+':'+side,'','Focus this unit in the editor');
  return '<tr><td>'+txt(overlapTitle(o))+'</td><td class="'+ink+'">'+(o.block?'Blocked':machine?'Envelope':'Narrow')+'</td>'+
   '<td>'+(machine?'Review':fmt(o.gap*1000,0)+' mm')+'</td><td>'+coordinate(o.point)+'</td>'+
   '<td>'+row(action(0,'U'+o.a),action(1,'U'+o.b))+'</td></tr>'
 }).join('');
 const equipment=c.items.map(([a,i,b,j])=>row(btn('unitConflict','U'+a+' part '+i,a+'-'+i),'overlaps',btn('unitConflict','U'+b+' part '+j,b+'-'+j))).join('');
 const parts=table?'<table><thead><tr><th>Contact</th><th>Effect</th><th>Gap</th><th>Position</th><th>Inspect</th></tr></thead><tbody>'+table+'</tbody></table>':help('No close approaches between piping and other units.');
 const content=label('Across units',closed+' line conflicts · '+c.items.length+' equipment overlaps')+parts+equipment+
  help('The station check compares pipe and shaft cylinders across units. More than 10 mm of overlap blocks both affected units in the station trial. Gaps under 180 mm and equipment envelope contacts trigger a review. Clearance screening excludes railings, posts, cables and buried river connections.')+
  help('Choose the affected unit to focus a line or part. Find path includes neighboring lines. Use the unit’s own Checks tab to inspect local routing.');
 modal('Station clearances','<div class="sxDispatchTable">'+content+'</div>','Site engineering')
}
function inspectNeighbor(token){
 const [i,j]=token.split(':').map(Number);
 const o=stationForecast().conflicts.pipes[i];if(!o)return;
 const id=j?o.b:o.a,index=j?o.j:o.i;
 if($('sdModal').open)$('sdModal').close();
 if(walking)walkMode(false);
 if(inspection)endInspection();
 if(id!==focusId())reviseStation('focus',id);
 if(index===null){sdSelect([o.pid]);setPage('layout')}
 else{sdLine(index);setPage('lines')}
 refreshCheck();S.labels='clash';S.focusPoint=o.point.clone();S.overlapPoint=o;
 angle=.46;elevation=.34;moveView(o.point,Math.max(12,(o.r.radius+(o.s?.radius||0))*12));syncUI();markLayer()
}
