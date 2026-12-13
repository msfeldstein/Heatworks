function houseTools(){
 if(!inSandbox())return '';
 const n=shopEntries().length,fit=fitShop(model,[],solution.paths);
 const selected=S.ids.length>0;
 const head=section('Buildings · '+n,
  row(btn('shopFit','Enclose train',0,'','Fit structure to turbine, generator and condenser',!fit),btn('shopFit','Selection',1,'','Fit selected items',!selected))+
  row(btn('brush','Draw hall',6,S.tool==='civil'&&S.brush===6?'sdOn':''),btn('shopHide',showHouse&&n?'Show halls':n?'Hide halls':'Preview'))+
  help('Draw a rectangle at least 14 m across or use a fit tool. Select site work to drag a corner, move it or change its size.'));
 return (siteSettings().runs[S.patch]?selectedWork(S.patch):'')+head
}
const houseCovers=['Complete','Roof off','Cutaway','Structure'];
function selectedWork(i){
 const run=siteSettings().runs[i],v=patchInfo(run);
 const drop=btn('dropWork','Remove',i,'sdDanger');
 const top=row(btn('shopFocus','Frame'),btn('shopNone','Deselect'),drop);
 const input=(j,name,min,max)=>field('work.'+j,run[j],name,min,max,1);
 const bounds='<div class="sxCoords">'+input(1,'X₁',estate.west,estate.east)+input(2,'Z₁',estate.north,estate.south)+input(3,'X₂',estate.west,estate.east)+input(4,'Z₂',estate.north,estate.south)+'</div>';
 const commands=row(btn('workRepeat','Duplicate'),btn('workTurn','Turn 90°'));
 let inner=top+mk('Estimate',dollars(v.cost));
 if(v.k===6){
  const detail=shopConflicts(model,v,solution.paths);
  const select=(j,n,values)=>'<label><span>'+n+'</span>'+list('work.'+j,run[j],values.map((s,i)=>[i,s]))+'</label>';
  inner+=row(...houseCovers.map((label,j)=>btn('shopSkin',['Full','Open','Cut','Steel'][j],j,run[10]===j?'sdOn':'',label)))+
    input(5,'Height · m',10,90)+select(7,'Cladding',['Lake blue','Patina','Oxide','Precast','Brick'])+
    select(6,'Long face',['South','West','North','East'])+
    select(9,'End doors',['Closed','Delivery end','Both open'])+
    select(8,'Bridge crane',['None','Service','Heavy lift'])+(v.crane?input(11,'Crane travel · %',0,100):'')+
    row(btn('shopInterior','Inside'),btn('shopHook','Crane view','','','',!v.crane))+
    mk('Equipment inside',detail.covered.length)+mk('Piped openings',detail.lines.cuts.flat().length)+mk('Roof penetrations',detail.lines.roof.length)+
    (detail.issues.length?'<p class="sdWarn">'+txt(detail.issues[0].label)+'</p>':mk('Machine clearance','Clear','sdPass'))+
    help('Cover changes visibility only. The crane envelope assumes a parked hook. Wall openings follow active pipe routes.')
 }
 inner+=bounds+commands;
 return section(v.opt.name+' · '+txt(patchLabel(v)),'<div class="sxPower">'+inner+'</div>')
}
function workCommit(i,next,copy=false){
 const v=patchInfo(next);
 if(!v.valid){inform(v.k===6?'Keep both sides ≥ 14 m, span ≤ 124 m and length ≤ 270 m.':'Check the site edge and axis.','warn');syncUI();return false}
 const probe=clone(model);
 (probe.sitePlan??={auto:true,props:true,runs:[]}).runs[i]=next;
 if(!validBay(probe)){inform('Check site or hall limits and try again.','warn');syncUI();return false}
 S.patch=i;S.insideShop=false;
 if(v.k===6){showHouse=false;$('houseY').classList.remove('on9')}
 changeSite(q=>q.runs[i]=next,(copy?'Placed ':'Updated ')+v.opt.name+' · '+dollars(v.cost));markLayer();return true
}
function workField(j,value){
 const run=siteSettings().runs[S.patch]?.slice();if(!run||!Number.isInteger(+value))return;
 run[j]=+value;
 if(run[0]===6&&+j===6&&houseInfo(run).span>124){inform('Choose a shorter cross span.','warn');syncUI();return}
 workCommit(S.patch,run)
}
function viewShop(v,view='fit'){
 if(inspection)endInspection();if(walking)walkMode(false);
 projectionMode(false);
 const inside=view==='inside',crane=view==='hook';S.insideShop=inside||crane;
 if(v.k!==6){moveView(new V(v.x,.1,v.z),Math.max(14,2.35*Math.hypot(v.w,v.depth)));return}
 if(inside||crane){
  const high=v.h-v.cross;
  const u=crane?(v.len-8)*(.01*v.travel-.5):0;
  const decks=model.parts.filter(p=>turbines.includes(p.k)&&Math.abs(p.x-v.x)<=v.w/2&&Math.abs(p.z-v.z)<=v.depth/2);
  const floor=decks.length?Math.max(...decks.map(o=>o.y+4.1*frameFactor(o))):high*.64;
  const eye=shopLocal(v,clamp(u+v.len*(crane?.265:.416),-v.len*.4,v.len*.42),v.span*(crane?.31:.37),crane?high-.73:Math.min(high-1.1,Math.max(3.5,floor+Math.min(6.7,v.span*.17))));
  center.copy(shopLocal(v,u-(crane?0:v.len*.128),0,crane?high+.37:Math.max(1,Math.min(floor,high-1.58))));
  const off=eye.clone().sub(center);
  angle=Math.atan2(off.x,off.z);range=off.length();elevation=Math.asin(off.y/range)
 }else{
  angle=.62-v.r*Math.PI/2;elevation=.383;center.set(v.x,v.h*.43,v.z);
  range=Math.max(38,1.64*v.len,1.88*v.span,v.h*2.53)
 }
 applyCamera();markLayer()
}
function shopActions(k,v){
 const run=siteSettings().runs[S.patch]?.slice();
 const a=run&&patchInfo(run);
 switch(k){
 case 'shopHide':
  if(inspection)endInspection();
  houseMode(!showHouse);syncUI();return true;
 case 'shopFit':{
  const next=fitShop(model,+v?S.ids:[],solution.paths);
  if(!next){inform('Try a smaller equipment group or move it away from the plot boundary.','warn');return true}
  if(inspection)endInspection();
  setTool('select');if(workCommit(siteSettings().runs.length,next,true)){viewShop(houseInfo(next));$('sdPage').scrollTop=0}
  return true
 }
 case 'shopNone':S.patch=-1;S.insideShop=false;syncUI();markLayer();return true;
 case 'shopSkin':workField(10,v);return true;
 case 'shopFocus':case 'shopInterior':case 'shopHook':
  if(a)viewShop(a,k==='shopFocus'?'fit':k==='shopHook'?'hook':'inside');return true;
 case 'workTurn':{
  if(!run)return true;
  const x=a.x,z=a.z;
  const next=run.slice();
  for(const j of [1,3]){
   next[j]=Math.round(x-(run[j+1]-z));
   next[j+1]=Math.round(z+(run[j]-x))
  }
  if(next[0]===6)next[6]=(next[6]+1)%4;
  if(next[0]===18&&[1,2].includes(next[9]))next[9]=3-next[9];
  workCommit(S.patch,next);return true
 }
 case 'workRepeat':{
  if(!run)return true;
  for(const [dx,dz] of [[0,a.depth+4],[a.w+4,0],[0,-a.depth-4],[-a.w-4,0]]){
   const next=run.slice();
   for(const j of [1,3]){next[j]+=Math.round(dx);next[j+1]+=Math.round(dz)}
   if(!patchInfo(next).valid)continue;
   workCommit(siteSettings().runs.length,next,true);return true
  }
  inform('No room for another copy beside this one.','warn');return true
 }
 }
 return false
}


function workDrag(e,grip){
 if(S.page!=='site'||!inSandbox())return;
 const a=siteCursor(e),raw=siteSettings().runs[S.patch];
 if(!a||!raw)return;
 e.preventDefault();e.stopPropagation();if(e.isTrusted)root.setPointerCapture(e.pointerId);
 S.drag={kind:'civil',pointer:e.pointerId,start:stagePoint(e),a,grip,raw:raw.slice(),patch:raw.slice(),work:S.patch};markLayer()
}
function dragWork(e,g){
 const m=siteCursor(e);if(!m)return;
 const [k,x,z,u,w]=g.raw;
 const dx=m.x-g.a.x,dz=m.z-g.a.z;
 const next=g.raw.slice();
 if(g.grip==='shift'){
  next[1]+=dx;next[2]+=dz;next[3]+=dx;next[4]+=dz
 }else if(g.grip==='high'){
  const scale=depthScale(new V((x+u)/2,next[5],(z+w)/2));
  next[5]=clamp(Math.round(g.raw[5]+(g.start.y-stagePoint(e).y)*scale/Math.max(.28,Math.cos(elevation))),10,90)
 }else if(siteKinds[k].style==='pad'){
  next[+g.grip[0]]+=dx;next[+g.grip[1]]+=dz
 }else if(x===u)next[g.grip==='12'?2:4]+=dz;
 else next[g.grip==='12'?1:3]+=dx;
 g.patch=next;markLayer()
}
function workHandles(run,v){
 const [k,x,z,u,d]=run;
 if(!inSandbox()||S.tool==='civil'&&!S.drag?.patch)return '';
 const editable=!S.drag&&S.patch>=0&&mode==='move'&&!carry;
 const ink=v.valid?'#7df3d5':'#ff866d';
 let out='';
 const dot=(where,key,title,accent=false)=>{
  const pt=screen(where);
  if(!editable||!pt.inside)return;
  out+='<g class="sdGrip" data-work="'+key+'" transform="translate('+pt.x+' '+pt.y+')"><title>'+title+'</title><circle r="'+(accent?11:8)+'" fill="#132c38" stroke="'+ink+'" stroke-width="2"/><path d="'+(accent?'M-6 0H6M0 -6V6':'M-3 -3H3V3H-3Z')+'" fill="none" stroke="'+ink+'" stroke-width="1.7"/></g>'
 };
 const bottom=[new V(x,.2,z),new V(u,.2,z),new V(u,.2,d),new V(x,.2,d)];
 if(k===6){
  const top=bottom.map(p=>p.clone().setY(v.h));
  for(let j=0;j<4;j++)out+=worldLine(top[j],bottom[j],ink,1.6,'4 4')+worldLine(top[j],top[(j+1)%4],ink,2);
  out+=chip(projected(top[1]),v.h+' m',ink,-21);
  if(elevation<1.33)dot(top[1],'high','Change eaves height',true)
 }
 for(let j=0;j<4;j++)if(v.pad||!(j%2))dot(bottom[j],['12','32','34','14'][j],'Drag a corner or endpoint');
 dot(new V(v.x,.23,v.z),'shift','Move footprint',true);
 return out
}