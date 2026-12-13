function coverControls(){
 if(!inSandbox())return '';
 const style=coverSetting(model),opts=['Clear','Belts','Woods'];
 return section('Valley grounds',row(...opts.map((c,i)=>btn('coverMode',c,i,style===i?'sdOn':'')))+
  btn('serviceRoad','Connect road…','','sdFull sdAccent')+help('Natural cover retreats from construction on every unit. Clear opens the whole parcel. Road connections are editable site work.'))
}
function roadPreview(scene,path){
 const lines=scene.roads.map(({v:a,id})=>'<path stroke="'+unitInk(id)+'" stroke-width="8" d="M'+a.a+' '+a.b+'L'+a.c+' '+a.d+'"/>').join('');
 const blocks=scene.blocks.map(([a,b,c,d])=>'<rect x="'+a+'" y="'+b+'" width="'+(c-a)+'" height="'+(d-b)+'"/>').join('');
 const proposed=path?.runs.length?'<polyline points="'+path.bends.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#ffd375" stroke-width="10" stroke-linejoin="round"/>'+
  path.bends.map(([x,z])=>'<circle cx="'+x+'" cy="'+z+'" r="14" fill="#ffdf88" stroke="#725d2d" stroke-width="4"/>').join(''):'';
 return '<svg class="sxRoadMap" viewBox="-1530 -626 1860 1252"><rect x="-1504" y="-605" width="1809" height="1210" fill="#183342" stroke="#adc6cb" stroke-width="10"/><path d="M-600 -600V600M-1500 0H300" stroke="#365358" stroke-width="3"/>'+lines+
  '<g fill="#818d9a">'+blocks+'</g>'+proposed+'<text x="-1460" y="-532" fill="#e3e9df" font-size="46" font-weight="bold">N ↑</text></svg>'
}
function roadDialog(which='near',anchor=-1){
 const scene=roadScene(model,solution.paths,anchor),path=connectRoad(scene,which);
 const opts=[['near','Nearest perimeter'],['east','East · River'],['south','South · Crossing'],['west','West · Highway'],['north','North · Grid']];
 const different=new Set(scene.roads.map(r=>r.id));
 for(const r of unitEntries(model))if(r.id!==scene.focus&&different.has(r.id))opts.push([r.id,'Unit '+r.id+' · '+r.unit.name]);
 const choices=[[-1,'Any service lane'],...scene.roads.filter(r=>r.id===scene.focus&&r.i>=0).map(r=>[r.i,'Road '+(r.i+1)+' · '+fmt(r.v.length,0)+' m'])];
 const pick=(id,label,v,opts)=>'<label>'+label+'<select id="'+id+'">'+opts.map(([k,word])=>'<option value="'+k+'" '+(String(v)===String(k)?'selected':'')+'>'+txt(word)+'</option>').join('')+'</select></label>';
 const probe=clone(model);
 probe.sitePlan??={auto:true,props:true,runs:[]};
 if(path)probe.sitePlan.runs.push(...path.runs);
 const ok=path?.runs.length&&validBay(probe);
 const reason=!scene.starts.length?'Enable base works or draw a road to connect from.':!path?'No clear path. Change the destination or move a low obstruction.':!path.runs.length?'These roads already meet.':!ok?'Too many site runs for this station.':'';
 modal('Connect road','<div class="sxRoadLink">'+roadPreview(scene,path)+'<div>'+
  pick('sxRoadFrom','Starting lane',anchor,choices)+pick('sxRoadTo','Destination',which,opts)+
  (ok?mk('Distance',fmt(path.metres,0)+' m')+mk('New roads',path.runs.length)+mk('Site allowance',dollars(path.price)):help(reason))+
  btn('roadLay','Build connection','','sdFull sdAccent','Lay as separate editable runs',!ok)+
  help('Gold marks the proposed road. Gray marks low obstructions. The planner reserves 4.8 m above the road and favors fewer turns. Check junctions, corners and overhead clearances before driving equipment through.')+
  '</div></div>',txt(model.district?.label||model.name)+'   /   Site');
 const change=()=>roadDialog($('sxRoadTo').value,+$('sxRoadFrom').value);
 $('sxRoadFrom').onchange=change;$('sxRoadTo').onchange=change;
 S.roadLay=()=>{
  if(!ok)return;
  $('sdModal').close();S.roadLay=null;
  const index=model.sitePlan?.runs.length||0;
  changeSite(site=>site.runs.push(...path.runs),'Service road added');
  S.patch=index;syncUI()
 }
}
function landscapeCommand(k,v){
 if(k==='coverMode'){
  edit(()=>{
   for(const q of [model,...model.district?.others.map(o=>o.unit)||[]]){
    q.sitePlan??={auto:true,props:true,runs:[]};
    q.sitePlan.cover=+v
   }
  },'Station grounds updated',true);
  return true
 }
 if(k==='serviceRoad'){roadDialog('near',model.sitePlan?.runs[S.patch]?.[0]===1?S.patch:-1);return true}
 if(k==='roadLay'&&$('sxRoadTo')){S.roadLay();return true}
 return false
}
