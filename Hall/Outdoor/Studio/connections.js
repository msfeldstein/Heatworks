// Preview the same socket pairing and replacement rules used at commit.
// A curated list in the inspector provides a second way to target small
// ports when several turbine casings overlap in the view.
const wireCode=v=>v.id+'-'+v.key;
function wireEnd(code){
 if(!code)return;
 const [id,key]=code.split('-'),p=find(+id);
 return p&&sockets(p).find(v=>v.key===key)
}
function pairOffer(first,last){
 const link=join(first,last);if(!link)return null;
 const same=model.links.findIndex(l=>lineTag(l)===lineTag(link));
 const replaces=model.links.map((l,i)=>[l,i]).filter(([l])=>isShaft(link)?
  used(link[0],link[1]).includes(l)||used(link[2],link[3]).includes(l):
  !keepSocket(l,link,true)||!keepSocket(l,link,false)).map(q=>q[1]);
 const path=same>=0?routeAt(same):route(link);
 const needs=isShaft(link)&&!path.straight;
 return {link,path,same,replaces,needs,action:same>=0?'Disconnect':replaces.length?'Replace':needs?'Needs alignment':'Connect'}
}
function wireMatch(v){
 if(carry)return true;
 if(pending)return wireCode(v)===wireCode(pending)||!!join(v,pending);
 const f=S.wireFilter||'open';
 if(f==='open')return !used(v.id,v.key).length;
 if(f==='cooling')return ['warm','cool','air'].includes(v.service);
 if(f==='water')return ['water','drain'].includes(v.service);
 if(f==='steam')return ['steam','tap'].includes(v.service);
 return f==='all'||f===v.service
}
function wireCard(v,offer){
 const p=find(v.id),id=wireCode(v),usedNow=used(v.id,v.key);
 const badge=services[v.service][1],fig=offer?offer.path.len:0;
 const label=offer?offer.action+' · '+units(fig,1):usedNow.length?usedNow.length+' linked':'Available';
 const status=offer&&(offer.same>=0||offer.replaces.length||offer.needs)?' sdSwap':'';
 return '<div class="sdPairCard" style="--c:'+badge+'"><button data-sd="wireCommit" data-val="'+id+'" data-wire="'+id+'" class="sdSocket'+status+'"><b>'+txt(title(p))+'</b><span>'+txt(v.label)+'</span><small>'+label+'</small></button>'+
 '<button data-sd="wireAim" data-wire="'+id+'" data-val="'+id+'" title="Frame socket">'+icon('focus',15)+'</button></div>'
}
function wirePanel(){
 S.wireHover=null;
 const all=model.parts.flatMap(p=>sockets(p)),open=all.filter(v=>!used(v.id,v.key).length);
 if(!pending){
  const filter=S.wireFilter||'open',list=all.filter(wireMatch);
  const options=[['open','Open'],['all','All'],['steam','Steam'],['water','Feed'],['cooling','Cooling'],['shaft','Shafts']];
  return '<div class="sdWireTools">'+options.map(([k,label])=>btn('wireFilter',label,k,k===filter?'sdOn':'')).join('')+'</div>'+
    help('Pick two ports here or in the yard. Hover to preview a route. Select a connected pair again to disconnect it.')+
    cap('Available sockets · '+open.length)+(list.length?'<div class="sdConnections">'+list.map(v=>wireCard(v,null)).join('')+'</div>':
    help('No ports in this filter. Choose All to rewire a connection.'))
 }
 const start=find(pending.id);
 const pos=socketLoc(start,pending);
 const distance=v=>socketLoc(find(v.id),v).distanceTo(pos);
 const choices=all.filter(v=>join(pending,v)).sort((a,b)=>distance(a)-distance(b));
 return '<div class="sdWireOrigin">'+label(services[pending.service][0],txt(title(start)))+
  '<strong>'+txt(pending.label)+'</strong>'+row(btn('wireAim','Frame',wireCode(pending)),btn('wireClear','Cancel'))+'</div>'+
  cap('Compatible · '+choices.length)+
  (choices.length?'<div class="sdConnections">'+choices.map(v=>wireCard(v,pairOffer(pending,v))).join('')+'</div>':
  help('No compatible end. Add equipment or choose a different port.'))
}
function wireAction(k,v){
 switch(k){
 case 'wireFilter':S.wireFilter=v;display();return true;
 case 'wireCommit':{const node=wireEnd(v);if(node)connect(node);return true}
 case 'wireClear':pending=null;display();return true;
 case 'wireAim':{
  const o=wireEnd(v);if(!o)return true;
  const target=socketLoc(find(o.id),o);
  if(pending&&pending.id!==o.id){
   const origin=socketLoc(find(pending.id),pending);
   moveView(target.clone().lerp(origin,.5),Math.max(15,2.25*target.distanceTo(origin)))
  }else moveView(target,17);
  S.wireHover=v;markLayer();return true
 }
 default:return false
 }
}
function socketHover(e){
 if(mode!=='pipe'||carry)return;
 const el=(grab?.kind==='wire'?document.elementFromPoint(e.clientX,e.clientY):e.target)?.closest?.('[data-wire],[data-socket]');
 const hit=el?.dataset.wire||el?.dataset.socket;
 if(hit!==S.wireHover){S.wireHover=hit;markLayer()}
}
function wireLayer(){
 const from=grab?.kind==='wire'&&grab.moved?grab.v:pending;
 const end=wireEnd(S.wireHover),offers=from&&end&&join(from,end);
 let svg='',summary='';
 for(const tip of [from,end]){
  if(!tip)continue;
  const p=find(tip.id);if(!p)continue;
  const pt=socketLoc(p,tip),color=services[tip.service][1],at=projected(pt);
  if(at)svg+='<circle cx="'+at[0]+'" cy="'+at[1]+'" r="21" fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="4 4"/>'+
    chip(at,title(p)+' · '+tip.label,color,tip===from?-35:36)
 }
 if(offers){
  const info=pairOffer(from,end),{path}=info;
  const color=info.same>=0?'#ff9379':info.needs||info.replaces.length?'#ffc471':'#80f1ca';
  for(let j=1;j<path.pts.length;j++){
   svg+=worldLine(path.pts[j-1],path.pts[j],'#091c279e',5)+worldLine(path.pts[j-1],path.pts[j],color,3,'8 2')
  }
  const origin=pointAlong(path,.5).p;
  svg+=chip(projected(origin),units(path.len,1),color,-20);
  const what=info.same>=0?' '+lineName(info.same):info.replaces.length?' '+info.replaces.map(lineName).join(', '):'';
  summary=info.action+what+' · '+services[from.service][0]+(path.run?' · '+path.run.id+' mm · '+fmt(path.turns,1)+' bends':'')
 }else if(from)summary='Choose a '+services[from.service][0].toLowerCase()+' connection';
 return {svg,summary}
}
