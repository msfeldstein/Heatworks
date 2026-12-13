function frameReactor(p,opened){
 angle=(opened?.15:.54)-p.r*Math.PI/2;
 elevation=opened?.174:.29;frameEquipment(p);
 range*=1.075;applyCamera();
 if(inspection)inspection.detail=-1;markLayer()
}
function sectionKey(d){
 const item=objects.get(inspection?.id),spots=item?.userData.lecture||[];
 const chosen=spots[inspection.detail];
 return '<div class="sxLesson">'+
  row(btn('rxPoint','Fit section',-1),btn('rxNames',inspection.unmarked?'Labels off':'Labels','',''+(inspection.unmarked?'':'sdOn')))+
  '<div class="sxGuide">'+spots.map((q,j)=>btn('rxPoint','<span style="color:'+q.color+'">'+(j+1)+'</span> '+txt(q.label),j,j===inspection.detail?'sdOn':'')).join('')+'</div>'+
  help(txt(chosen?.note||d.cycle))+
  '<div class="sxStreams"><span>Steam</span><span>Feedwater</span>'+(d.id==='abwr'||d.id==='small'?'':'<span>Heat transfer</span>')+'</div>'+
  button('traceCycle',inspection.noFlow?'Show flow':'Hide flow')+
  (solution.solved?mk(live?'Steam flow':'Design flow',fmt(s(4),1)+' kg/s'):'')+
  help('Simplified section. Flow shows direction. Only the steam cycle and external equipment are solved.')+'</div>'
}
function reactorSpot(v){
 if(!inspection?.section)return;
 const p=find(inspection.id);if(p?.k!=='atom')return;
 const item=objects.get(p.id),spot=item?.userData.lecture?.[v];
 if(!spot){frameReactor(p,true);display('',true);return}
 inspection.detail=v;
 const pt=item.localToWorld(new V(...spot.pos));
 center.copy(pt);range=spot.r*1.17;
 angle=(v===3?.28:v===4?.16:v===2?-.24:.13)-p.r*Math.PI/2;
 elevation=.17;applyCamera();display('',true);markLayer()
}
function reactorAnnotations(){
 const p=inspection?.section&&find(inspection.id);
 if(!p||p.k!=='atom'||operator||S.tour)return false;
 const item=objects.get(p.id),spots=item?.userData.lecture;
 if(!spots)return false;
 $('sdLayer').hidden=false;$('sdReadout').hidden=true;
 const claimed=[];
 $('sdOverlay').innerHTML=inspection.unmarked?'':spots.map((q,j)=>{
  const pt=item.localToWorld(new V(...q.pos)),a=screen(pt);
  if(!a.inside)return '';
  const side=a.x<lastWidth*.43||j===0?-1:1;
  const w=q.label.length*7.22+42;
  const x=clamp(a.x+side*133,w/2+12,lastWidth-w/2-84);
  let y=clamp(a.y+(j%2?39:-41),95,lastHeight-130);
  for(let i=0;i<6&&claimed.some(o=>Math.abs(o.x-x)<(w+o.w)/2+6&&Math.abs(y-o.y)<32);i++)y+=36;
  if(y>lastHeight-78)return '';
  claimed.push({x,y,w});
  return marker(pt,q.color,4)+pixelLine([a.x,a.y],[x,y],q.color,1.3)+
   '<g class="sxUnitPin" transform="translate('+x+' '+y+')" data-sd="rxPoint" data-val="'+j+'"><rect x="'+(-w/2)+'" y="-13" width="'+w+'" height="26" rx="5" fill="#0c202bf5" stroke="'+q.color+'"/>'+
   '<text text-anchor="middle" fill="'+q.color+'" y="4">'+(j+1)+'  '+txt(q.label)+'</text></g>'
 }).join('');
 return true
}
