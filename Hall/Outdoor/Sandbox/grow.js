// Extend a partial cycle in one edit. A new machine is always a fresh
// proposal; the selected socket cannot silently replace an existing line.
function freeGrowth(from,part,port){
 const next=join(from,{...port,id:-1});if(!next)return false;
 const taken=used(from.id,from.key);
 return !taken.length||['b','h'].includes(from.key)||
   (acceptBranch(from)&&canRepeat(from,next,id=>id===-1?part:find(id)))
}
function extendOffers(from){
 if(!from||model.parts.length>=yardLimit)return [];
 const source=model.parts.find(a=>sources.includes(a.k)),ref=find(from.id);
 const offers=[];
 for(const k of Object.keys(types)){
  const p=freshMachine(k);
  if(canFrame(p)&&ref?.frameSize)p.frameSize=ref.frameSize;
  const plan={...blank(),parts:[p],next:p.id+1,cfg:clone(model.cfg),name:card(k)};
  const ports=portalList(plan);
  for(const [anchor,{v}] of ports.entries()){
   if(!freeGrowth(from,p,v))continue;
   offers.push({plan,anchor,name:card(k),label:v.label,from,sort:k==='gen'&&from.service==='shaft'?0:1})
  }
 }
 for(const plan of shelf.plans){
  const ports=portalList(plan);
  for(const [anchor,{v,p}] of ports.entries()){
   if(freeGrowth(from,p,v))offers.push({plan,anchor,name:plan.name,label:title(p)+' · '+v.label,from,sort:2})
  }
 }
 return offers.sort((a,b)=>a.sort-b.sort)
}
function growPanel(){
 if(!inSandbox()||!pending)return '';
 const choices=extendOffers(pending);if(!choices.length)return '';
 return '<div class="sxGrow"><b>Add and connect</b>'+
  '<select id="sxGrowPick" aria-label="New machine and port">'+choices.map((o,i)=>'<option value="'+i+'">'+txt(o.name)+'  /  '+txt(o.label)+'</option>').join('')+'</select>'+
  btn('growMachine','Preview connected part','','sdFull sdAccent')+'</div>'
}
function growMachine(){
 const item=extendOffers(pending)[+$('sxGrowPick').value];if(!item)return;
 const {plan,anchor,from}=item;
 const incoming=portalList(plan)[anchor],onto=find(from.id);
 const pair={from:incoming.p.id,to:from.id,source:incoming.v.key,target:from.key};
 const p=plan.parts[0];
 const out=direction(onto,from),at=socketLoc(onto,from);
 const sizeOf=size(p),m=Math.max(sizeOf[0],sizeOf[1]);
 const preferred=from.service==='shaft'?1.5:Math.max(1.8,Math.min(6,m/5));
 let mate=matePlan(plan,incoming.v,onto,from,0,preferred);
 if(mate&&!layoutPlan(plan,mate.origin,mate.turn))mate=null;
 if(!mate&&from.service==='shaft'){inform('No room for this shaft at the selected orientation or height.','warn');return}
 const spot=mate?.origin||{x:designNumber(at.x+(out.x||(!out.z?1:0))*(m*.5+4)),y:0,z:designNumber(at.z+out.z*(m*.5+4))};
 beginStamp(plan,false,spot);
 const o=S.stamp;if(!o)return;
 Object.assign(o,{pair,anchor,gap:preferred,turn:mate?.turn||0,loose:!mate});
 if(!mate)o.origin.y=clamp(o.origin.y,0,80);
 syncUI();redrawStamp(true);
 if(o.quick.trial.length)fitParts([onto,...o.quick.trial])
}
function previewMate(o){
 if(!o.pair||!o.quick.trial.length||o.quick.error)return '';
 const old=model,{to,target,from,source}=o.pair;
 try{
  const p=o.quick.trial.find(p=>p.id===from);
  if(!p)return '';
  const moved={...p,id:old.next};
  model={...old,parts:[...old.parts,moved]};
  const a=portAt(find(to),target),b=portAt(moved,source),next=join(a,b);
  if(!next)return '';
  model.links=[...old.links,next];
  const r=buildRun(next),c=r.service==='shaft'?r.straight?'#ffdb79':'#ff6f65':'#8affd3';
  let draw='';
  for(let j=1;j<r.pts.length;j++)draw+=worldLine(r.pts[j-1],r.pts[j],'#0f2334',6)+worldLine(r.pts[j-1],r.pts[j],c,3,'6 2');
  draw+=chip(projected(pointAlong(r,.5).p),units(r.len,1),c,19);
  return draw
 }finally{model=old}
}
function toggleMate(o){
 if(o.loose){
  const port=o.pair.to+'-'+o.pair.target,old=o.pair;
  o.loose=false;aimMate(o,port);
  if(!o.pair){o.pair=old;o.loose=true}
 }else o.loose=true
}
