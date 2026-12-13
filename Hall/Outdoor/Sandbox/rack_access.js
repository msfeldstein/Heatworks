// Place ordinary manual waypoints on a rack. The path immediately goes
// through the existing elbow, span, heat loss, pressure and price checks.
function rackPaths(v,paths=solution.paths){
 const segments=[];
 if(!paths)return segments;
 for(const [i,l] of model.links.entries()){
  const p=paths.get(lineTag(l));if(!p?.run)continue;
  const radius=p.diameter*.5+.082;
  for(let j=1;j<p.pts.length;j++){
   const a=p.pts[j-1],b=p.pts[j],u=accessCoord(v,a.x,a.z),w=accessCoord(v,b.x,b.z);
   const length=Math.min(v.len/2,Math.max(u.u,w.u))-Math.max(-v.len/2,Math.min(u.u,w.u));
   if(length<Math.min(v.len*.37,2.01)||Math.abs(a.y-b.y)>.02||Math.abs(w.v-u.v)>.03||Math.abs(u.v)>v.span/2+radius)continue;
   const tier=Math.round((a.y-radius-v.h)/2.5);
   const offset=a.y-radius-v.h-2.5*tier;
   if(tier<0||tier>=v.rails||Math.abs(offset)>.227)continue;
   segments.push({i,tier,length,radius,offset:u.v})
  }
 }
 return segments
}
function rackStrokes(v,r,i,tier,alignment,lanes){
 const radius=r.diameter*.5+.082;
 if(radius*2+.39>v.span||radius*2>2.13&&tier+1<v.rails)return {issue:'This run needs a wider rack or a high open tier.'};
 const span=v.span*.5-.195-radius;
 const choices=[0];
 for(let q=1;q< Math.ceil(span/.05);q++)choices.push(q*.05,-q*.05);
 if(alignment===1)choices.sort((a,b)=>a-b);
 if(alignment===2)choices.sort((a,b)=>b-a);
 const occupied=lanes.filter(p=>p.i!==i&&p.tier===tier);
 const offset=choices.find(s=>occupied.every(p=>Math.abs(s-p.offset)>=radius+p.radius+.166));
 if(offset===undefined)return {issue:'No empty lane on this tier. Try another level or increase the width.'};
 const start=accessCoord(v,r.pts[0].x,r.pts[0].z);
 const end=accessCoord(v,r.pts.at(-1).x,r.pts.at(-1).z);
 const order=start.u<end.u?1:-1;
 const edge=v.len*.5;
 const h=v.h+tier*2.5+radius;
 const points=[-order,order].map(sign=>accessLocal(v,sign*edge,offset,h));
 return {points,h,offset,axis:v.along?'yzx':'yxz'}
}
function rackControls(v){
 const allowed=[];
 for(let i=0;i<model.links.length;i++){
  const r=routeAt(i);if(r?.run&&!r.run.hood&&r.service!=='air')allowed.push([i,lineName(i)])
 }
 if(!allowed.length)return help('Add a process line first to route pipework along the rack.');
 const lanes=rackPaths(v);
 const choices=(name,id,entries,idx)=>'<label><span>'+name+'</span><select id="'+id+'">'+entries.map(([i,s])=>'<option value="'+i+'" '+(i===idx?'selected':'')+'>'+txt(s)+'</option>').join('')+'</select></label>';
 return choices('Pipe to support','sxSeat',allowed,line>=0?line:allowed[0][0])+
  row(choices('Tier','sxTier',Array.from({length:v.rails},(_,j)=>[j,fmt(v.h+j*2.5,1)+' m']),0),
   choices('Bias','sxBias',[[0,'Center'],[1,'Left'],[2,'Right']],0))+
  btn('rackPreview','Preview on rack','','sdFull sdAccent')+
  mk('Aligned lines',new Set(lanes.map(p=>p.i)).size)+
  help('The preview places two editable waypoints. Check elbows and fit before applying. Moving the rack later leaves the pipe in place.')
}
function elevatedCommands(k,v){
 if(k==='deckLook'||k==='deckVisit'){accessVisit(+v,k==='deckLook');return true}
 if(k==='rackPreview'){
  const rack=patchInfo(siteSettings().runs[S.patch]),i=+$('sxSeat').value,r=routeAt(i);
  if(!r?.run)return true;
  const result=rackStrokes(rack,r,i,+$('sxTier').value,+$('sxBias').value,rackPaths(rack));
  if(result.issue){inform(result.issue,'warn');return true}
  line=i;sel=null;S.ids=[];S.patch=-1;
  startBench('sketch');const d=S.bench;
  if(d){d.strokes=result.points;d.level=+result.h.toFixed(3);d.turn=result.axis;updateSketch(d);markLayer();
   inform('Previewing rack at '+fmt(result.h,2)+' m · Inspect elbows and Apply to keep this route.')}
  return true
 }
 return false
}
