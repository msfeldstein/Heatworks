function showPaths(i){
 S.pathList=pathChoices(i);
 drawPaths(S.pathList.chosen.length>1?1:0)
}
function pathDrawing(a,b,plan){
 const points=r=>{
  let len=0;
  return r.pts.map((p,j)=>{
   if(j)len+=p.distanceTo(r.pts[j-1]);
   return plan?[p.x,p.z]:[len,-p.y]
  })
 };
 const original=points(a),trial=points(b),items=[...original,...trial],xs=items.map(p=>p[0]),ys=items.map(p=>p[1]);
 if(!plan)ys.push(0);
 const min=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-min,h=Math.max(...ys)-top;
 const scale=Math.min(396/Math.max(1,w),134/Math.max(1,h));
 const x=u=>228+(u-min-w*.5)*scale,y=v=>99+(v-top-h*.5)*scale;
 const poly=(p,c,s,d='')=>'<polyline points="'+p.map(([u,v])=>x(u)+','+y(v)).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+s+'" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="'+d+'"/>';
 const title=plan?'PLAN   /   NORTH ↑':'ELEVATION   /   DEVELOPED LENGTH';
 return '<svg class="sdPathPlot" viewBox="0 0 456 178">'+
   '<text x="15" y="20" fill="#a9c1cc" font-size="11" letter-spacing="1">'+title+'</text>'+
   (!plan?pixelLine([12,y(0)],[446,y(0)],'#4e6d7f',1.5,'2 4'):'')+
   poly(original,'#4a748b',6)+poly(trial,'#66e2c4',2.8)+
   [trial[0],trial.at(-1)].map(([u,v],i)=>'<circle cx="'+x(u)+'" cy="'+y(v)+'" r="4" stroke="#103046" stroke-width="2" fill="'+(i?'#ffc576':'#b0fff1')+'"/>').join('')+'</svg>'
}
function drawPaths(j){
 const {chosen,total,i}=S.pathList,selected=chosen[j],base=chosen[0];
 const label=['Layout','Length m','Loss kPa','Net MW','Plot issues','Capital Δ','Startup'];
 const table='<div class="sdAlternates"><div>'+label.map(k=>'<small>'+k+'</small>').join('')+'</div>'+
 chosen.map((o,k)=>{
  const delta=o.quote-base.quote,fields='<b>'+o.name+'</b><span>'+fmt(o.r.len,1)+'</span><span>'+fmt(o.loss,2)+'</span><span>'+fmt(o.net,3)+'</span><span class="'+(o.hits.length?'sdWarn':'')+'">'+o.hits.length+'</span><span>'+(k?(delta>0?'+':'')+dollars(delta):'—')+'</span><span class="'+(o.ready?'sdPass':'sdWarn')+'">'+(o.ready?'Ready':'Check')+'</span>';
  return btn('pathOption',fields,k,k===j?'sdOn':'',o.name)
 }).join('')+'</div>';
 const preview='<div class="sdColumns">'+pathDrawing(base.r,selected.r,true)+pathDrawing(base.r,selected.r,false)+'</div>';
 const caption=row('<span>Elevation '+units(selected.low,1)+' to '+units(selected.high,1)+'   ·   '+fmt(selected.r.turns,1)+' × 90°'+
  (selected.margin!=null?'   ·   '+units(selected.margin,2)+' above vapor':'')+'</span>',btn('applyPath','Use this path',j,'sdAccent','Apply as one edit',!j));
 const issues=[selected.error,...selected.hits.slice(0,2).map(h=>h.msg)].filter(Boolean);
 modal(lineName(i)+' · Compare paths',table+preview+caption+
  (issues.length?'<div class="sdWarn">'+issues.map(txt).join(' · ')+'</div>':'')+
  help('Teal shows the selected path over the original in blue. Amber marks the outlet. Choose a path to inspect it. This search compares a sample of corridors. Check support, access, grade and thermal movement before startup.'),
  total+' candidates   /   '+lineTitle(i))
}
function acceptPath(j){
 const {chosen,i}=S.pathList,trial=chosen[j];
 if(i!==line||j===0||!trial)return;
 $('sdModal').close();S.selectedPoint=0;S.tool='select';S.labels='clash';S.probe=null;
 edit(()=>storeSpec(model,model.links[i],clone(trial.spec)),trial.name+' · Path installed',true);
 refreshCheck();focusLine(i);syncUI()
}
