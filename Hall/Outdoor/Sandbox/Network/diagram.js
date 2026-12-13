// The schematic edits the same unit and history as the 3D workspace.
// Moving a symbol is deliberately distinct from moving a physical base.
function diagramTools(){
 let start=null,confirm=null,message='';
 const state={enabled:false,markup,command};
 const ready=()=>studio.inSandbox()&&!live&&!inspection&&!walking&&!cutShell&&!carry&&!studio.S.drag&&!studio.S.bench&&!studio.S.stamp&&!studio.S.datum;
 const button=(code,label,off=false)=>'<button data-build="'+code+'" '+(off?'disabled':'')+'>'+pdEscape(label)+'</button>';
 const options=(id,items)=>'<select id="'+id+'">'+items.map(([key,name])=>'<option value="'+pdEscape(String(key))+'">'+pdEscape(name)+'</option>').join('')+'</select>';
 function available(p,v){
  const links=used(p.id,v.key);
  return !links.length||v.key==='b'||v.key==='h'||links.every(l=>canRepeat(v,l,find))
 }
 function targets(p){
  const from=find(start?.id),pin=from&&portAt(from,start.key);
  if(!pin||!p)return [];
  return sockets(p).filter(t=>{
   const l=join(pin,t);
   return l&&!model.links.some(q=>lineTag(q)===lineTag(l))&&available(p,t)&&available(from,pin)&&
    (!used(from.id,pin.key).length||['h','b'].includes(pin.key)||canRepeat(pin,l,find))&&
    (!used(p.id,t.key).length||['h','b'].includes(t.key)||canRepeat(t,l,find))
  })
 }
 function markup(n,e){
  if(!ready())return '';
  if(!state.enabled)return '<div class="hwPd">'+button('mode','Edit plant on diagram')+'</div>';
  const p=n&&find(n.id),l=e&&!e.implicit&&model.links[e.i];
  let html='<div class="hwPd"><div>'+button('undo','Undo',!old.length)+button('redo','Redo',!future.length)+button('mode','Finish')+'</div>';
  if(message)html+='<p role="status">'+pdEscape(message)+'</p>';
  if(start){
   const a=find(start.id),v=a&&portAt(a,start.key);
   if(!a||!v){start=null;return markup(n,e)}
   const dest=targets(p);
   html+='<strong>'+pdEscape(title(a)+' · '+v.label)+'</strong>';
   if(dest.length)html+=options('hwPort',dest.map(t=>[t.key,t.label]))+button('join','Connect to '+title(p));
   else html+='<p>Select a compatible machine on the drawing.</p>';
   const peers=model.parts.filter(q=>targets(q).length);
   if(peers.length)html+=options('hwPeer',peers.map(q=>[q.id,title(q)]))+button('peer','Select destination');
   else html+='<p>No compatible free ports. Add a machine or disconnect a line first.</p>';
   return html+button('cancel','Cancel connection')+'</div>'
  }
  if(p){
   const pins=sockets(p).filter(t=>available(p,t));
   if(pins.length)html+=options('hwPort',pins.map(v=>[v.key,(v.out?'Out · ':'In · ')+v.label]))+button('start','Start connection');
   html+='<div class="hwPdCoords">'+['x','z','y'].map(k=>'<label>'+k.toUpperCase()+'<input type="number" step="any" required id="hwPos'+k+'" value="'+p[k]+'"></label>').join('')+'</div>';
   html+=button('move','Set 3D base · m',p.fixed)+button('remove',confirm===p.id?'Confirm removal':'Remove machine',p.fixed)
  }else if(l){
   html+=button('unlink',confirm==='line'+e.i?'Confirm disconnect':'Disconnect line');
   if(!isShaft(l))html+=button('bore','Edit pipe in 3D')
  }
  const kinds=Object.keys(types).filter(k=>!['mirror','gsu','bay','bess'].includes(k));
  html+=options('hwNew',kinds.map(k=>[k,card(k)]))+button('add','Place in free space',model.parts.length>=yardLimit)+
   '<p>Changes update the 3D plant and draft. Arrange moves symbols only.</p>';
  return html+'</div>'
 }
 function command(key,item,select,refresh,root){
  if(!ready())return;
  const p=find(item?.node),i=item?.edge,l=model.links[i];
  const read=id=>root.querySelector('#'+id)?.value;
  const fail=msg=>{message=msg;select(item)};
  message='';
  if(key==='mode'){state.enabled=!state.enabled;start=confirm=null;select(item);root.classList.toggle('pdShowSide',state.enabled||!!item);return}
  if(key==='cancel'){start=confirm=null;select(item);return}
  if(key==='start'&&p){start={id:p.id,key:read('hwPort')};confirm=null;select(item);return}
  if(key==='peer'){select({node:+read('hwPeer')},true);return}
  if(key==='bore'&&l){pdState.close({edge:i});studio.sdLine(i);return}
  const before=JSON.stringify(model);
  let target=item;
  if(key==='undo'||key==='redo'){
   if(key==='undo')history9(old,future);else history9(future,old);
   target=null
  }else{
   const b=clone(model);
   switch(key){
   case 'join':{
    const q=find(start?.id),t=targets(p).find(v=>v.key===read('hwPort'));
    const next=q&&t&&join(portAt(q,start.key),t);
    if(!next)return fail('No compatible destination selected.');
    b.links.push(next);target={edge:b.links.length-1};break
   }
   case 'add':{
    if(b.parts.length>=yardLimit)return fail('This unit is full.');
    const k=read('hwNew');if(!Object.hasOwn(types,k))return;
    const q=freshMachine(k),[w,d]=size(q),a=p||{x:center.x,z:center.z};
    const peers=unitEntries(b).flatMap(o=>o.unit.parts);
    let placed=false;
    for(let n=0;!placed&&n<70;n++)for(let j=0;j<Math.max(1,n*8);j++){
     const t=2*Math.PI*j/(n*8||1);
     q.x=Math.round(a.x+Math.cos(t)*n*Math.max(w*.52+1.5,4));
     q.z=Math.round(a.z+Math.sin(t)*n*Math.max(d*.52+1.5,4));
     if(insideSite(q)&&!peers.some(o=>hit(q,o))){placed=true;break}
    }
    if(!placed)return fail('No free spot nearby. Try another anchor.');
    b.parts.push(q);b.next++;target={node:q.id};break
   }
   case 'unlink':if(!l)return;if(confirm!=='line'+i){confirm='line'+i;return fail('Disconnect both endpoints?')}b.links.splice(i,1);target={node:l[0]};break;
   case 'remove':
    if(!p||p.fixed)return;
    if(confirm!==p.id){confirm=p.id;return fail('Remove machine and attached lines?')}
    b.parts=b.parts.filter(t=>t.id!==p.id);b.links=b.links.filter(t=>t[0]!==p.id&&t[2]!==p.id);target=null;break;
   case 'move':{
    if(!p||p.fixed)return;
    const delta=new V();
    for(const axis of ['x','y','z']){
     const v=read('hwPos'+axis);if(v===''||!Number.isFinite(+v))return fail('Enter three positions.');
     delta[axis]=+v-p[axis]
    }
    if(!changeLayout(b,[p.id],rigidMove(p,delta)))return fail('Check locks, dimensions and plot limits.');
    break
   }
   default:return
   }
   pruneLayout(b);
   if(!validBay(b))return fail('This change conflicts with existing ports or site limits.');
   resetPick();edit(()=>model=b,'Schematic updated.',true)
  }
  start=confirm=null;
  message=JSON.stringify(model)!==before?'3D plant updated.':'No change.';
  refresh(target)
 }
 return state
}
