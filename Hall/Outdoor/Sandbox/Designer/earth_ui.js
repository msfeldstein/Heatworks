let dirtKey='';
function terrainRevision(){
 const holes=gradeList(model).filter(g=>g.y<0).map(gradeBox);
 const next=JSON.stringify(holes);
 if(next!==dirtKey){
  projection.excavate(holes.flatMap(q=>[q.w,q.n,q.e,q.s]));dirtKey=next
 }
}
function gradeTools(){
 if(!inSandbox())return '';
 const count=model.grades?.length||0;
 return section('Earthworks · '+count,row(btn('soilFit','Fit base','','','Fit a slab around selected machines',!S.ids.length),btn('soilDraw','Draw pit'))+
  (S.ids.length?'':help('Select equipment first to fit a base, or draw a rectangular area.'))+
  (model.grades||[]).map((g,i)=>btn('soilEdit',(g.y<0?'Pit ':g.y>0?'Pad ':'Slab ')+(i+1)+' · '+bare(g.y)+' m',i,'sdFull')).join('')+
  (count?label('Civil allowance',dollars(gradeCost(model))):''))
}
function gradeEdit(index,g,seat=false){
 if(!g)return;
 S.patch=-1;setTool('select');
 S.exc={g:clone(g),index,seat};
 syncUI();$('sdPage').scrollTop=0;markLayer()
}
function gradePreview(c){
 return reviseGrade(model,c.g,c.index,c.seat?S.ids:[])
}
function gradePanel(){
 const c=S.exc,g=c.g,metrics=gradeQuantities(g),test=gradePreview(c);
 const input=(k,name,lo,hi)=>field('soil.'+k,g[k],name,lo,hi,'any');
 const signed=(g.y>0?'+':'')+bare(g.y);
 return section(c.index<0?'New earthwork':'Edit earthwork',row(btn('soilApply','Apply','','sdAccent sdGrow','Commit as one edit',!!test.error),btn('soilCancel','Cancel'))+
   (test.error?'<p class="sdWarn">'+txt(test.error)+'</p>':'')+
   label('Finished grade',signed+' m')+row(btn('soilMode','Pit',-6),btn('soilMode','Slab',0),btn('soilMode','Fill',2))+
   input('y','Level · m',-18,12)+input('slab','Slab · m',.12,4)+
   (S.ids.length?btn('soilSeat',(c.seat?'✓ Seat ':'Seat ')+S.ids.length+' on slab','',c.seat?'sdFull sdOn':'sdFull'):'')+
   help('Seat moves each selected machine to the finished level. Rerun the plant to check exhaust and pump suction.'))+
   section('Footprint',input('x','East · m',estate.west,estate.east)+input('z','South · m',estate.north,estate.south)+
    input('w','Width · m',3,320)+input('d','Depth · m',3,320)+btn('soilFrame','Frame footprint','','sdFull'))+
   section('Construction estimate',label('Area',fmt(metrics.area,1)+' m²')+
    label(metrics.fill?'Fill':'Cut',fmt(metrics.fill||metrics.cut,1)+' m³')+label('Concrete',fmt(metrics.concrete,1)+' m³')+
    input('soil','Soil $/m³',0,100000)+input('concrete','Cast $/m³',0,1000000)+
    label('Allowance',dollars(metrics.cost))+help('Editable game rates for bulk earth and concrete only. Excludes groundwater, underpinning and design loads.'))+
   (c.index<0?'':btn('soilRemove','Remove and restore grade','','sdFull sdDanger','',''))
}
function gradeCommands(k,v){
 if(!inSandbox())return false;
 const c=S.exc;
 switch(k){
 case 'soilFit':gradeEdit(-1,fitGrade(model,S.ids),true);return true;
 case 'soilEdit':gradeEdit(+v,model.grades?.[+v]);return true;
 case 'soilDraw':{
  S.brush=0;S.patch=-1;setTool('civil');S.excDraw=true;syncUI();
  inform('Drag between opposite corners. Review grade before applying.');return true
 }
 case 'soilMode':if(c)c.g.y=+v;break;
 case 'soilCancel':S.exc=null;break;
 case 'soilFrame':if(c)moveView(new V(c.g.x,c.g.y,c.g.z),2.1*Math.max(c.g.w,c.g.d,Math.abs(c.g.y)));return true;
 case 'soilSeat':if(c)c.seat=!c.seat;break;
 case 'soilApply':case 'soilRemove':{
  if(!c)return true;
  let result;
  if(k==='soilApply')result=gradePreview(c);
  else{
   const inside=model.parts.filter(p=>findGrade(model,p)===model.grades[c.index]&&p.y===model.grades[c.index].y);
   result=reviseGrade(model,null,c.index,inside.map(p=>p.id))
  }
  if(result.error){inform(result.error,'warn');return true}
  S.exc=null;edit(()=>model=result.trial,'Earthworks updated. Undo restores grade and equipment.',true);return true
 }
 default:return false
 }
 syncUI();markLayer();return true
}
function previewGrade(){
 const c=S.exc;if(!c||S.page!=='site'||!inSandbox())return '';
 const g=c.g,box=gradeBox(g),stroke=gradePreview(c).error?'#ff816c':'#ffcf79';
 const base=[[box.w,box.n],[box.e,box.n],[box.e,box.s],[box.w,box.s]].map(([x,z])=>new V(x,.14,z));
 const lower=base.map(v=>v.clone().setY(g.y));
 let svg='';
 for(const [i,p]of base.entries()){
  const j=(i+1)%4;
  svg+=worldLine(p,base[j],stroke,1.8)+worldLine(p,lower[i],stroke,1,'4 3')+worldLine(lower[i],lower[j],stroke,2,'7 3')
 }
 return svg+chip(projected(new V(g.x,g.y,g.z)),bare(g.w)+' × '+bare(g.d)+' m · Y '+bare(g.y)+' m',stroke,-6)
}
