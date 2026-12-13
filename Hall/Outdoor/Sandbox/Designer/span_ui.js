function spanPanel(parts){
 if(!inSandbox())return '';
 const pair=parts.length===2,[a,b]=parts;
 const focus=new Set(S.ids),edges=model.spans||[];
 const relevant=edges.map((r,i)=>({r,i})).filter(({r})=>!focus.size||focus.has(r.a)||focus.has(r.b));
 if(!pair&&!relevant.length)return '';
 let body='';
 if(pair){
  body=label(txt(title(a)),'→ '+txt(title(b)))+help('Signed base offsets in metres. Set moves the second side. Either end can drive a linked axis afterward.');
  for(const k of axes){
   const index=edges.findIndex(r=>r.k===k&&(r.a===a.id&&r.b===b.id||r.b===a.id&&r.a===b.id));
   const locked=index>=0,name=axisLabels[k],value=designNumber(b[k]-a[k]);
   body+='<div class="hwAxis"><b style="color:'+colors[k]+'">'+k.toUpperCase()+'</b>'+
    '<input id="hwSpan'+k+'" aria-label="'+name+' offset in metres" type="number" required min="-2400" max="2400" step="any" value="'+value+'">'+
    btn('setSpan',locked?'Set':'Link',k,locked?'sdOn':'','Drive '+name+' offset')+
    (locked?btn('dropSpan','×',index,'','Release '+name+' dimension'):btn('zeroSpan','0',k,'','Align and link '+name))+'</div>'
  }
 }
 const extra=relevant.filter(({r})=>!pair||!focus.has(r.a)||!focus.has(r.b));
 if(extra.length)body+=help('Select a dimension to edit its offset.')+extra.map(({r,i})=>
  row(btn('selectSpan',r.k.toUpperCase()+' · #'+r.a+' → #'+r.b+' · '+bare(r.d)+' m',i,'sdGrow','Select linked pair'),btn('dropSpan','×',i,'','Release dimension'))).join('');
 return section('Driving dimensions',body)
}
function spanButtons(k,v){
 if(!['setSpan','dropSpan','selectSpan','zeroSpan'].includes(k))return false;
 if(S.stamp||S.datum||S.drag||!enabled())return true;
 if(k==='selectSpan'||k==='dropSpan'){
  const edge=model.spans?.[+v];if(!edge)return true;
  if(k==='selectSpan'){sdSelect([edge.a,edge.b]);fitParts(selected());$('sdPage').scrollTop=0}
  else edit(()=>{model.spans.splice(+v,1);if(!model.spans.length)delete model.spans},'Dimension released. Positions retained.',true);
  return true
 }
 const input=$('hwSpan'+v);if(!input||S.ids.length!==2||k!=='zeroSpan'&&!input.reportValidity())return true;
 const result=driveSpan(model,S.ids[0],S.ids[1],v,k==='zeroSpan'?0:input.valueAsNumber);
 if(result.error)inform(result.error,'warn');
 else edit(()=>model=result.trial,axisLabels[v]+' linked · '+result.followers.size+' on the moving side.',true);
 return true
}
function spanOverlay(){
 if(!inSandbox()||S.page!=='layout'||!S.showRulers||S.tool!=='select'||S.stamp||S.datum||!enabled()||!S.ids.length)return '';
 let output='';
 const preview=S.drag?.move?.probe;
 for(const r of (preview||model).spans||[]){
  if(!S.ids.includes(r.a)&&!S.ids.includes(r.b))continue;
  const part=id=>preview?.parts.find(p=>p.id===id)||find(id);
  const p=part(r.a),q=part(r.b);if(!p||!q||masked(p)||masked(q))continue;
  const start=new V(p.x,p.y,p.z),end=new V(q.x,q.y,q.z),k=r.k,color=colors[k];
  const tip=start.clone();tip[k]=end[k];
  const mid=start.clone().lerp(tip,.5);
  if(!screen(mid).inside)continue;
  const dy={x:-33,y:25,z:51}[k];
  output+=worldLine(end,tip,color,1.4,'4 3')+worldLine(start,tip,'#061b29',4)+worldLine(start,tip,color,2)+marker(start,color)+marker(tip,color)+
   chip(projected(mid),k.toUpperCase()+'  '+bare(r.d)+' m',color,dy)
 }
 return output
}
