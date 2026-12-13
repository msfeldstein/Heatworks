// The renderer is shared by the embedded Unreal controls and the offline sample.
function processView(root,d,locate,initial,prior){
 const esc=pdEscape,nodes=d.nodes,edges=d.edges,by=new Map(nodes.map(n=>[n.id,n]));
 const buckets={Cycle:null,Steam:['steam','tap'],Water:['water','drain','tap'],Cooling:['cool','warm','air'],Shaft:['shaft']};
 let filter='Cycle',selection=null,readouts=true,labels=false,edit=false,zoom=1,tx=0,ty=0,fitZoom=1,viewBox,drag=null,lines=[];
 // Only the schematic coordinates are rearranged. Never change plant geometry.
 const positions=prior||arrangeProcess(d);
 const lineCentres=new Map();
 const point=id=>positions.get(id),el=key=>root.querySelector('[data-ui="'+key+'"]');
 const tag=e=>pdServices[e.service][2]+'-'+String(e.i+1).padStart(3,'0');
 const conn=id=>edges.filter(e=>e.source===id||e.target===id);
 const portText=(id,key)=>by.get(id).ports.find(p=>p.key===key)?.name||'Hotwell';
 const openPorts=n=>n.ports.filter(v=>v.required&&!edges.some(e=>e.source===n.id&&e.out===v.key||e.target===n.id&&e.input===v.key));
 const issues=n=>n.issues.length||openPorts(n).length;
 const status=d.faults.length?d.faults.length+' start issue'+(d.faults.length===1?'':'s'):d.live?'Online':d.solved?'Design point':'Unsolved';
 const groups=Object.keys(buckets);
 const legend=Object.keys(pdServices).filter(k=>edges.some(e=>e.service===k));
 root.innerHTML=`<div class="pdHead">
  <div class="pdTitle"><svg viewBox="0 0 40 40" class="pdLogo" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7H21V19M21 30V35H37V24"/><circle cx="21" cy="24" r="6"/><path d="M2 2L13 12V2L2 12Z M32 24H39V17H32Z"/></svg>
  <div style="min-width:0"><small>Process schematic &nbsp; / &nbsp; P&amp;ID</small><strong>${esc(d.name)}</strong></div></div>
  <span class="pdStatus ${d.faults.length?'pdWarn':''}">● &nbsp;${status}</span>
  <div style="display:flex">${d.stats.map(([k,v])=>`<div class="pdHeadMetric"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
  <button class="pdSideButton" data-ui="sideToggle">Details</button>${locate?'<button data-ui="back" class="pdPrimary">Back to 3D &nbsp; ↗</button>':''}
 </div>
 <div class="pdMain">
  <div class="pdToolbar">${groups.map((k,i)=>`<button data-filter="${k}" aria-pressed="${!i}">${['All systems','Steam','Feedwater','Cooling','Shafts'][i]}</button>`).join('')}
   <div class="pdGap"></div><button class="pdEdit" data-ui="read" aria-pressed="true" title="Calculated indicators">Readings</button>
   <button class="pdEdit" data-ui="labels" aria-pressed="false">Line IDs</button>
   <button class="pdEdit" data-ui="move" aria-pressed="false" title="Rearrange symbols in this view only">Arrange</button>
   <button class="pdEdit" data-ui="reset" title="Restore automatic layout" hidden>Reset</button>
  </div>
  <div class="pdPaper">
   <svg data-ui="canvas" class="pdCanvas" aria-label="Plant process schematic" tabindex="0" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="pdGrid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".97" fill="#6b9aaa" opacity=".22"/></pattern></defs>
    <rect width="100%" height="100%" fill="url(#pdGrid)"/><g data-ui="draw"></g>
   </svg>
   <div class="pdEmpty" ${nodes.length?'hidden':''}>No equipment yet<br>Place a machine in 3D to start the schematic.</div>
   <div class="pdNotice" data-ui="notice"></div>
   <div class="pdFloater"><button data-ui="minus" aria-label="Zoom out">−</button><b data-ui="zoom"></b><button data-ui="plus" aria-label="Zoom in">+</button><button data-ui="fit" title="Fit drawing · Home">Fit</button></div>
  </div>
  <div class="pdLegend">${legend.map(k=>`<span><i style="color:${pdServices[k][1]};${k==='shaft'?'border-top-style:dashed':''}"></i>${pdServices[k][0]}</span>`).join('')}<span class="pdHint">Drag to pan · Wheel to zoom</span></div>
 </div><div class="pdSidebar" data-ui="side"></div>`;
 const svg=el('canvas'),side=el('side'),drawing=el('draw');
 function fit(){
  const w=svg.clientWidth,h=svg.clientHeight;
  if(!w||!h||!viewBox)return;
  const [x1,y1,x2,y2]=viewBox;
  fitZoom=Math.min(1.42,(w-52)/(x2-x1+24),(h-88)/(y2-y1+12));
  zoom=Math.max(.015,fitZoom);tx=w/2-(x1+x2)*zoom/2;ty=(h-24)/2-(y1+y2)*zoom/2;transform()
 }
 function transform(){
  drawing.setAttribute('transform',`translate(${tx} ${ty}) scale(${zoom})`);
  el('zoom').textContent=Math.round(zoom*100)+'%'
 }
 function scaleAt(f,x=svg.clientWidth/2,y=svg.clientHeight/2){
  const z=Math.min(4,Math.max(.015,fitZoom*.45,zoom*f));
  tx=x-(x-tx)*z/zoom;ty=y-(y-ty)*z/zoom;zoom=z;transform()
 }
 function focus(x,y){
  zoom=Math.max(.95,zoom);tx=svg.clientWidth/2-x*zoom;ty=svg.clientHeight/2-y*zoom;transform()
 }
 function symbol(n){
  const {x,y}=point(n.id),fault=issues(n),r=n.reading;
  const meter=r?`<g class="pdReading"><title>${esc(r.name+' · '+r.value)}</title>
   <path d="M-28 -18V-44" stroke="#88b7b8" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>
   <circle cx="-28" cy="-62" r="18" fill="#132e37" stroke="#77beb5" stroke-width="1.5"/>
   <text class="meter" text-anchor="middle" x="-28" y="-58">${r.code}</text>
   <text class="read" x="-4" y="-57" ${r.value.length>10?'textLength="79" lengthAdjust="spacingAndGlyphs"':''}>${esc(r.value)}</text></g>`:'';
  const warning=fault?`<g transform="translate(55 -33)"><circle r="12" fill="#ffc06c"/><path d="M0 -6V2 M0 4V7" stroke="#292018" stroke-width="3"/></g>`:'';
  return `<g transform="translate(${x*12} ${y*12})" class="pdPiece" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.tag+' '+n.name)}"><title>${esc(n.tag+' · '+n.name)}</title>
   <rect data-box="" x="-74" y="-88" width="153" height="184" rx="10"/>${meter}
   <g stroke-linejoin="round" stroke-linecap="round">${pdSymbol(n)}</g>
   <text y="61" text-anchor="middle" class="pdTag">${n.tag}</text>
   <text y="83" class="pdName" text-anchor="middle">${esc(n.name)}</text>${warning}</g>`
 }
 function lineMarkup(e){
  const pts=lines[e.i].map(([x,y])=>[x*12,y*12]),shaft=e.service==='shaft',air=e.service==='air';
  const color=e.issues.length?'#ff725c':pdServices[e.service][1],dash=shaft?'10 5':e.implicit?'3 6':air?'11 4 2 4':'';
  const path='M'+pts.map(p=>p.join(' ')).join(' L');
  // A dark casing at crossings denotes non-joining lines. Place arrows on clear runs.
  let longest=-1,head='',mid;
  for(let i=1;i<pts.length;i++){
   const [a,b]=pts[i-1],[x,y]=pts[i],len=Math.hypot(x-a,y-b);
   if(len>=longest){longest=len;mid=[(x+a)/2,(y+b)/2];head=`<path d="M-8 -5L6 0L-8 5L-5 0Z" fill="${color}" transform="translate(${mid[0]} ${mid[1]}) rotate(${Math.atan2(y-b,x-a)*180/Math.PI})"/>`}
  }
  // Reserve straight spans between crossings. Keep the flow arrow visible.
  if(e.accessories?.length){
   const places=[];
   for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[x,y]=pts[i],len=Math.hypot(x-a,y-b),angle=Math.atan2(y-b,x-a)*180/Math.PI;
    const n=Math.floor((len-16)/27);
    for(let j=0;j<n;j++){
     const t=.5+27*(j-(n-1)/2)/len,u=a+t*(x-a),v=b+t*(y-b);
     if(lines.some((q,id)=>id!==e.i&&q.some(([h,k],z)=>z&&u>=Math.min(h,q[z-1][0])*12-14&&u<=Math.max(h,q[z-1][0])*12+14&&v>=Math.min(k,q[z-1][1])*12-14&&v<=Math.max(k,q[z-1][1])*12+14)))continue;
     places.push('translate('+u+' '+v+') rotate('+angle+')')
    }
   }
   if(places.length>1){
    const items=e.accessories.slice(0,places.length-1);
    const symbols=['<path d="M-10 -7L10 7V-7L-10 7ZM0 0V-10M-5 -10H5"/>',
      '<path d="M-10 -7L6 0L-10 7ZM6 -8V8"/>',
      '<path d="M-10 -7L10 7V-7L-10 7ZM0 0V-10M-5 -10H5"/><circle r="4" fill="currentColor"/>',
      '<path d="M-9 0L0 -8L9 0L0 8ZM-3 5L3 -5"/>','<circle r="9"/><path d="M-3 5V-5H4M-3 0H2"/>'];
    head=items.map((a,j)=>{
     const t=places[Math.floor((j+.5)*places.length/(items.length+1))],c=a.state===2?'#ff716c':a.state?'#ffbf61':color;
     return '<g data-fitting="'+a.j+'" transform="'+t+'" fill="'+pdPaper+'" stroke="'+c+'" color="'+c+'" stroke-width="2" stroke-linejoin="round"><title>'+esc(a.name+' '+a.status)+'</title><circle r="12" stroke="none"/>'+symbols[a.k]+'</g>'
    }).join('')+'<path d="M-8 -5L6 0L-8 5L-5 0Z" fill="'+color+'" transform="'+places.at(-1)+'"/>'
   }
  }
  lineCentres.set(e.i,mid);
  const title=tag(e)+' · '+by.get(e.source).tag+(shaft||air?' — ':' → ')+by.get(e.target).tag+(e.implicit?' · assumed hotwell return':'');
  const ends=[pts[0],pts.at(-1)].map(([x,y],i)=>{
   const p=point(i?e.target:e.source),u=p.x*12,v=p.y*12;
   return `<path d="M${x} ${y}H${u+Math.sign(x-u)*27}V${v}H${u}" stroke="${color}" fill="none" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="3.3" fill="${color}"/>`
  }).join('');
  return `<g class="pdPipe" style="color:${color}" data-edge="${e.i}" tabindex="0" role="button" aria-label="${esc(title)}"><title>${esc(title)}</title>
   <path d="${path}" fill="none" stroke="${pdPaper}" stroke-width="9" stroke-linejoin="round"/>
   <path d="${path}" stroke="${color}" stroke-width="${shaft?2.6:3.1}" class="pdStroke" stroke-dasharray="${dash||'none'}" fill="none" stroke-linejoin="round"/>
   ${ends}${shaft||air?'':head}
   <path d="${path}" fill="none" stroke="transparent" stroke-width="15" style="pointer-events:stroke"/></g>`
 }
 function lineLabels(){
  // Tags sit beside their line. Try both sides and leave a tag to the
  // inspector if it would cover a pipe or a symbol.
  const boxes=[...positions.values()].map(p=>[12*p.x-74,12*p.y-85,12*p.x+78,12*p.y+94]);
  const segments=lines.map(pts=>pts.slice(1).map(([x,y],i)=>{
   const [u,v]=pts[i];return [12*Math.min(x,u),12*Math.min(y,v),12*Math.max(x,u),12*Math.max(y,v)]
  }));
  const avoid=segments.flat().map(([a,b,c,t])=>[a-4,b-4,c+4,t+4]);
  const overlap=(r,q)=>r[0]<q[2]&&q[0]<r[2]&&r[1]<q[3]&&q[1]<r[3];
  return edges.map(e=>{
   const runs=segments[e.i].sort((a,b)=>(b[2]-b[0]+b[3]-b[1])-(a[2]-a[0]+a[3]-a[1]));
   for(const [l,t,r,b] of runs)for(const f of [.5,.45,.55,.32,.68])for(const sign of [-1,1]){
    const vertical=l===r;
    if(r-l+b-t<73)continue;
    const x=l+(r-l)*f+(vertical?sign*16:0),y=t+(b-t)*f+(vertical?0:sign*16);
    const span=tag(e).length*4.2+3,w=vertical?9:span,h=vertical?span:9,q=[x-w,y-h,x+w,y+h];
    if(boxes.some(v=>overlap(q,v))||avoid.some(v=>overlap(q,v)))continue;
    boxes.push(q);
    return '<g data-tag="'+e.i+'" transform="translate('+x+' '+y+') rotate('+(vertical?-90:0)+')"><text class="pdLineId" y="5" text-anchor="middle" style="fill:'+pdServices[e.service][1]+'">'+tag(e)+'</text></g>'
   }
   return ''
  }).join('')
 }
 function rebuild(){
  lines=pipeDrawing(d,positions);
  const xs=[],ys=[];
  for(const p of positions.values()){xs.push(p.x*12-83,p.x*12+88);ys.push(p.y*12-94,p.y*12+105)}
  for(const pts of lines)for(const [x,y] of pts){xs.push(x*12);ys.push(y*12)}
  viewBox=xs.length?[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]:[0,0,1,1];
  drawing.innerHTML=edges.map(lineMarkup).join('')+nodes.map(symbol).join('')+'<g class="pdLineLabels">'+lineLabels()+'</g>';
  tint()
 }
 function tint(){
  const allowed=buckets[filter],selectedNode=selection?.node,selectedEdge=selection?.edge;
  const picked=selectedEdge!=null?edges[selectedEdge]:null;
  const near=new Set(),visible=new Set();
  for(const g of drawing.querySelectorAll('[data-edge]')){
   const e=edges[+g.dataset.edge],ok=!allowed||allowed.includes(e.service);
   if(ok){visible.add(e.source);visible.add(e.target)}
   const adjacent=selectedNode===e.source||selectedNode===e.target||e===picked;
   if(adjacent){near.add(e.source);near.add(e.target)}
   g.classList.toggle('pdActive',adjacent);g.classList.toggle('pdDim',!adjacent&&(!ok||!!selection))
  }
  for(const item of drawing.querySelectorAll('[data-tag]')){
   const e=edges[+item.dataset.tag];
   item.classList.toggle('pdDim',!!selection?e.source!==selectedNode&&e.target!==selectedNode&&e!==picked:allowed&&!allowed.includes(e.service))
  }
  for(const g of drawing.querySelectorAll('[data-node]')){
   const id=+g.dataset.node,current=id===selectedNode||!!picked&&near.has(id);
   g.classList.toggle('pdActive',current);
   g.classList.toggle('pdSoft',!!selection&&!current&&!near.has(id));
   g.classList.toggle('pdDim',!!allowed&&!visible.has(id)&&!current&&!near.has(id))
  }
  el('notice').textContent=edit?'Drag a symbol to move or swap it · layout only':selection?'Highlighted connections · Esc clears selection':d.faults.length?'Amber markers indicate faults or missing connections':'Select equipment or a line for details'
 }
 const facts=rows=>rows.map(([k,v])=>`<div class="pdFact"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('');
 const cap=title=>`<small class="pdGroup">${esc(title)}</small>`;
 const group=children=>`<div class="pdList">${children}</div>`;
 const linkNode=(n,label)=>`<button data-pick="${n.id}"><b>${n.tag}</b>${esc(label||n.name)}${issues(n)?'<span class="pdWarn">!</span>':''}</button>`;
 const warning=msg=>`<div class="pdWarningBox">${esc(msg)}</div>`;
 function details(){
  const n=selection?.node!=null?by.get(selection.node):null,e=selection?.edge!=null?edges[selection.edge]:null;
  let html=`<div class="pdTitleRow"><small>${n?'Equipment':e?'Connection':'Drawing index'}</small>
   <button data-ui="clear" ${selection?'':'class="pdSideButton"'}>${selection?'← All':'Close'}</button></div>`;
  if(n){
   const incident=conn(n.id);
   html+=`<h2>${esc(n.tag)} · ${esc(n.name)}</h2>`;
   if(locate)html+='<button class="pdPrimary" data-ui="locate">Locate in 3D ↗</button>';
   html+=n.issues.map(warning).join('');
   if(!n.issues.length&&openPorts(n).length)html+=warning('Unconnected · '+openPorts(n).map(p=>p.name).join(', '));
   if(n.branch&&d.qty>1)html+=facts([['Train',n.branch]]);
   html+=facts(n.data);
   if(n.bank.length)html+=cap('Pump dispatch')+facts(n.bank.map(u=>[u.name,u.status]));
   html+=cap('Connected lines')+group(incident.map(l=>{
    const out=n.id===l.source,peer=by.get(out?l.target:l.source);
    const dir=['air','shaft'].includes(l.service)?'—':out?'→':'←';
    return `<button data-line="${l.i}"><i style="background:${pdServices[l.service][1]}"></i><span><small style="display:block">${tag(l)}</small>${esc(portText(n.id,out?l.out:l.input))} ${dir} ${peer.tag}${l.implicit?' (default)':''}</span></button>`
   }).join('')||'<p>No lines connected.</p>')
  }else if(e){
   const bidirectional=['shaft','air'].includes(e.service);
   html+=`<h2>${tag(e)} · ${pdServices[e.service][0]}</h2>`;
   if(locate&&!e.implicit)html+='<button class="pdPrimary" data-ui="locate">Locate line in 3D ↗</button>';
   html+=e.issues.map(warning).join('')+facts(e.data);
   if(e.accessories?.length){
    html+=cap('Inline hardware · upstream first')+group(e.accessories.map(a=>{
     const label=a.station==null?'No space':a.station.toFixed(1)+' m';
     return '<button data-fit="'+a.j+'" '+(!locate||a.station==null?'disabled':'')+'><span><small>'+label+' · '+esc(a.status||'Inline')+'</small><br>'+esc(a.name)+'</span>'+(a.station!=null&&locate?' ↗':'')+'</button>'
    }).join(''))
   }
   for(const first of [true,false]){
    const id=first?e.source:e.target;
    html+=cap(bidirectional?(first?'End A':'End B'):first?'From':'To')+group(linkNode(by.get(id),portText(id,first?e.out:e.input)))
   }
   if(e.implicit)html+='<p>The solver sends unconnected closed-heater drains to the hotwell. No physical line was placed.</p>'
  }else{
   html+=`<h2>${nodes.length} parts · ${edges.filter(t=>!t.implicit).length} links</h2>`;
   if(d.faults.length)html+=cap('Startup checks')+group(d.faults.map(f=>f.id||f.line!=null?`<button class="warning" ${f.line!=null?'data-line="'+f.line+'"':'data-pick="'+f.id+'"'}>${esc(f.msg)}</button>`:warning(f.msg)).join(''));
   html+=cap('Equipment')+'<input type="search" data-ui="search" placeholder="Find a tag or machine" aria-label="Find a tag or machine">'+group(nodes.map(n=>linkNode(n)).join(''));
   html+=cap('Drawing key')+'<p>Arrows show flow direction. Crossings do not join. Dashed shafts carry power. Dotted drains return to the hotwell by default.</p><p>PI pressure · TI temperature · FI flow · JI power. Indicators use calculated values. Inline symbols appear where space allows. Select a line to see every installed fitting and locate it in 3D.</p>'
  }
  side.innerHTML=html;side.scrollTop=0;
  const search=el('search');
  if(search)search.oninput=()=>{
   const q=search.value.trim().toLowerCase();
   side.querySelectorAll('button[data-pick]:not(.warning)').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q))
  }
 }
 function select(item,pan=false){
  selection=item;tint();details();
  root.classList.toggle('pdShowSide',!!item);
  if(pan&&item){
   if(item.node!=null){const p=point(item.node);focus(12*p.x,12*p.y)}
   else focus(...lineCentres.get(item.edge))
  }
 }
 function close(item){root.close();if(item&&locate)locate(item)}
 function keyTarget(target){
  const g=target.closest('[data-node],[data-edge]');
  return !g?null:g.dataset.node!=null?{node:+g.dataset.node}:{edge:+g.dataset.edge}
 }
 function pressed(button,on){button.setAttribute('aria-pressed',String(on))}
 root.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.filter){
   filter=b.dataset.filter;root.querySelectorAll('[data-filter]').forEach(q=>pressed(q,q===b));select(null);return
  }
  if(b.dataset.pick!=null)return select({node:+b.dataset.pick},true);
  if(b.dataset.line!=null)return select({edge:+b.dataset.line},true);
  if(b.dataset.fit!=null)return close({...selection,fit:+b.dataset.fit});
  switch(b.dataset.ui){
   case 'clear':select(null);break;
   case 'sideToggle':root.classList.toggle('pdShowSide');break;
   case 'locate':close(selection);break;
   case 'back':close();break;
   case 'fit':fit();break;
   case 'plus':scaleAt(1.23);break;
   case 'minus':scaleAt(.813);break;
   case 'read':readouts=!readouts;pressed(b,readouts);svg.classList.toggle('noRead',!readouts);break;
   case 'labels':labels=!labels;pressed(b,labels);svg.classList.toggle('pdLabels',labels);break;
   case 'move':edit=!edit;pressed(b,edit);el('reset').hidden=!edit;svg.classList.toggle('rearrange',edit);tint();break;
   case 'reset':positions.clear();for(const [id,p] of arrangeProcess(d))positions.set(id,p);rebuild();fit();break
  }
 };
 svg.onwheel=e=>{
  e.preventDefault();const r=svg.getBoundingClientRect();
  scaleAt(Math.exp(-e.deltaY*.0013),e.clientX-r.left,e.clientY-r.top)
 };
 svg.oncontextmenu=e=>e.preventDefault();
 svg.onpointerdown=e=>{
  if(drag)return;
  const item=e.button===0?keyTarget(e.target):null;
  const moving=edit&&item?.node!=null?e.target.closest('[data-node]'):null;
  drag={item,moving,id:e.pointerId,x:e.clientX,y:e.clientY,tx,ty};
  svg.setPointerCapture(e.pointerId)
 };
 svg.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>4)drag.moved=true;
  if(!drag.moved)return;
  if(drag.moving){
   const p=point(drag.item.node);
   drag.moving.setAttribute('transform',`translate(${p.x*12+dx/zoom} ${p.y*12+dy/zoom})`)
  }else{tx=drag.tx+dx;ty=drag.ty+dy;transform()}
 };
 svg.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const a=drag;drag=null;
  if(!a.moved)return select(a.item);
  if(!a.moving)return;
  const id=a.item.node,p=point(id);
  const dx=Math.round((e.clientX-a.x)/(zoom*240)),dy=Math.round((e.clientY-a.y)/(zoom*240));
  const next={x:Math.max(-1500,Math.min(4000,p.x+dx*20)),y:Math.max(-1500,Math.min(4000,p.y+dy*20))};
  for(const [peer,other] of positions)if(peer!==id&&Math.abs(other.x-next.x)<19&&other.y===next.y){
   positions.set(peer,p);next.x=other.x;break
  }
  positions.set(id,next);rebuild()
 };
 svg.onpointercancel=svg.onlostpointercapture=()=>{if(drag?.moving)rebuild();drag=null};
 root.oncancel=e=>{e.preventDefault();if(selection)select(null);else if(locate)close()};
 root.onkeydown=e=>{
  e.stopPropagation();if(e.repeat&&e.key.toLowerCase()==='p')return;
  if(['INPUT','SELECT'].includes(e.target.tagName))return;
  if(e.key==='Enter'&&keyTarget(e.target)){e.preventDefault();select(keyTarget(e.target));return}
  if(e.key==='Home')fit();else if(e.key==='+'||e.key==='=')scaleAt(1.23);
  else if(e.key==='-')scaleAt(.813);else if(e.key.toLowerCase()==='p'&&locate)close()
 };
 root.classList.remove('pdShowSide');
 rebuild();select(initial||null);
 if(!root.open)root.showModal();fit();
 const observer=new ResizeObserver(()=>{if(root.open)fit()});observer.observe(svg);
 root.addEventListener("close",()=>{observer.disconnect();if(root.open)return;root.innerHTML='';root.onclick=null;root.onkeydown=null},{once:true});
 return {positions,lines:()=>lines,select,fit,close}
}
