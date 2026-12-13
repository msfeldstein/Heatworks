// Shared controls for all outdoor editing tools. Isolated inside hall9.
const studio=(()=>{
const S={
 page:'parts',tool:'select',ids:[],step:.5,aisle:1.2,snapAlign:true,focusPoint:null,measureA:null,cursor:null,
 drag:null,selectedPoint:0,read:null,showRulers:true,portSnap:true,linesIndex:-1,scan:[],preview:null,
 labels:'none',selectionMode:false,expanded:true,layerDirty:true,sheet:false,hover:null,compassYaw:null,
 currentReview:null,filter:'all',showClear:false,section:'all',viewMode:'solid',
 quick:null,time:0,volume:0,views:true,dragPending:null
};
const svgNS='http://www.w3.org/2000/svg', axes=['x','z','y'];
const names={x:'X',y:'Y',z:'Z'},colors={x:'#ff8870',y:'#80e7b8',z:'#6cc5ff'};
const axisLabels={x:'East',z:'South',y:'Height'};
const symbols={
 site:'M3 8l9-5 9 5-9 5-9-5M3 12l9 5 9-5M3 16l9 5 9-5',
 parts:'M4 7l8-4 8 4v10l-8 4-8-4ZM4 7l8 4 8-4M12 11v10',
 layout:'M12 3v18M3 12h18M9 6l3-3 3 3M18 9l3 3-3 3M15 18l-3 3-3-3M6 15l-3-3 3-3',
 lines:'M3 8h8a5 5 0 0 1 5 5v8M3 4h8a9 9 0 0 1 9 9v8M5 2v8M14 19h8',
 inspect:'M3 19h18M5 15l4-5 3 2 6-8M16 4h3v3M3 4v15',
 tape:'M3 16L16 3l5 5L8 21ZM7 12l2 2M10 9l3 3M13 6l2 2',
 box:'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8Z',
 plus:'M4 12h16M12 4v16',
 view:'M2 12Q12-3 22 12Q12 27 2 12ZM9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
 arrow:'M4 12h16M13 5l7 7-7 7',
 focus:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M12 8v8M8 12h8',
 camera:'M2 7h6l2-3h4l2 3h6v13H2ZM8 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 fit:'M3 18h18M6 14V4M12 14V9M18 14V6',
 layers:'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
 check:'M4 12l5 5L20 6',x:'M6 6l12 12M18 6L6 18',
 sound:'M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 5q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6l-6 6',
 sun:'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
 rotate:'M4 10a8 8 0 1 1 2 8M4 4v6h6',duplicate:'M8 8h12v12H8ZM15 8V4H4v11h4',
 orbit:'M2 12c0-8 20-8 20 0S2 20 2 12ZM12 2c-8 0-8 20 0 20s8-20 0-20ZM12 12h.01',
 home:'M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10',
 magnet:'M4 4v9a8 8 0 0 0 16 0V4h-5v9a3 3 0 1 1-6 0V4ZM4 8h5M15 8h5',
 trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
};
const icon=(k,w=18)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>';
const btn=(k,label='',value='',cls='',hint='',disabled=false)=>'<button data-sd="'+k+'" data-val="'+txt(value)+'" class="'+cls+'" '+(hint?'title="'+txt(hint)+'" aria-label="'+txt(hint)+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>';
const field=(k,value,label,lo,hi,step=.01)=>'<label><span>'+txt(label)+'</span><input type="number" data-sdfield="'+k+'" value="'+value+'" min="'+lo+'" max="'+hi+'" step="'+step+'" required></label>';
const list=(k,v,options)=>'<select data-sdfield="'+k+'" aria-label="'+k+'">'+options.map(([x,label])=>'<option value="'+x+'" '+(String(v)===String(x)?'selected':'')+'>'+txt(label)+'</option>').join('')+'</select>';
const row=(...a)=>'<div class="sdRow">'+a.join('')+'</div>';
const label=(a,b='')=>'<div class="sdLabel"><span>'+a+'</span><b>'+b+'</b></div>';
const section=(a,body)=>'<div class="sdSection">'+label(a)+body+'</div>';
const help=s=>'<p class="sdHelp">'+s+'</p>';
const mk=(a,b,c='')=>'<div class="sdMetric"><span>'+a+'</span><b class="'+c+'">'+b+'</b></div>';
const lineName=i=>'L'+String(i+1).padStart(2,'0');
const fmt=(v,p=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{minimumFractionDigits:p,maximumFractionDigits:p}):'—';
const bare=n=>Number(n.toFixed(3));
const dollars=n=>!Number.isFinite(n)?'—':(n<0?'−':'')+'$'+(Math.abs(n)>=1e6?fmt(Math.abs(n)/1e6,2)+'M':Math.abs(n)>=1000?fmt(Math.abs(n)/1e3,1)+'k':fmt(Math.abs(n),0));
const units=(v,p=2)=>fmt(v,p)+' m';
const safe=()=>active&&!operator&&!avDialog.open&&!opDialog.open&&!files.open&&!pdDialog.open&&!$('diagrams').open&&!$('sdModal').open;
const enabled=()=>safe()&&!walking&&!inspection&&!cutShell;
const selected=()=>S.ids.map(find).filter(Boolean);
const main=()=>find(sel)||selected()[0];
const stagePoint=e=>{const r=stage.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
function screen(p){
 const pt=p.clone().project(cam);
 return {x:(pt.x+1)*lastWidth/2,y:(1-pt.y)*lastHeight/2,visible:pt.z>-1&&pt.z<1,inside:pt.z>-1&&pt.z<1&&Math.abs(pt.x)<1&&Math.abs(pt.y)<1}
}
function inform(message,kind=''){
 const el=$('sdStatus');el.className=kind;el.textContent=message;el.hidden=false;
 clearTimeout(S.timer);S.timer=setTimeout(()=>el.hidden=true,3700)
}
function redraw(){
 dirty=true;S.layerDirty=true
}
function setTool(tool){
 S.tool=tool;S.measureA=null;S.cursor=null;S.hover=null;
 if(walking)walkMode(false);
 if(carry)clearCarry();
 if(mode!=='move'){act('move')}
 if(tool!=='select')moveTool=false;
 toolbar();syncRibbon();redraw()
}
function setPage(page,refresh=true){
 if(page!=='layout'&&['box','tape'].includes(S.tool))setTool('select');
 if(page!=='site'){S.patch=-1;if(S.tool==='civil')setTool('select')}
 if(page!=='lines'&&S.tool==='via')setTool('select');
 S.page=page;S.expanded=true;
 S.draft=null;S.hover=null;
 root.classList.remove('rackClosed');
 $('sdPage').scrollTop=0;
 if(refresh)syncUI()
}
function sdSelect(ids,msg=''){
 const chosen=[...new Set(ids.filter(i=>!!find(i)))];
 resetPick();S.ids=chosen;sel=chosen[0]||null;
 if(sel&&chosen.length===1)panel='part';
 drawPlant();display(msg)
}
function routeAt(i){
 return model.links[i]?(solution?.paths?.get(lineTag(model.links[i]))||route(model.links[i])):null
}
function sdLine(i,keep=false){
 if(!model.links[i])return;
 S.probe=null;S.ids=[];S.selectedPoint=0;S.draft=null;
 if(!keep)S.tool='select';
 const pipe=!isShaft(model.links[i]);
 if(pipe)setPage('lines',false);
 resetPick();line=i;panel='pipe';drawPlant();display()
}
function moveView(p,dist=0){
 if(!p)return;
 if(walking)walkMode(false);
 center.copy(p);if(dist)range=clamp(dist,.75,6500);applyCamera()
}
function coordinate(p){return ['x','z','y'].map(k=>k.toUpperCase()+' '+fmt(p[k],2)).join('  ·  ')}
function syncRibbon(){
 const st=$('sdPalette');
 const multi=S.ids.length>1;
 const keys=[
  ['box','Box','box','Box select · B'],
  ['tape','Measure','tape','Measure · M'],
  ['arrange','Adjust','layout','Position & arrange · J'],
  ['overlay','Data','layers','Cycle line data · V']
 ];
 st.innerHTML=keys.map(([k,title,g,t])=>btn(k,icon(g,16)+'<span>'+title+'</span>','',S.tool===k||k==='arrange'&&S.page==='layout'||k==='overlay'&&S.labels!=='none'?'sdOn':'',t)).join('')+
  (multi?'<strong>'+S.ids.length+' selected</strong>':'');
 $('sdFold').textContent=S.expanded?'‹':'›';
 root.classList.toggle('sdBusy',!!carry||mode==='pipe'||walking||!!inspection||!!cutShell);
 root.classList.toggle('sdEditing',enabled()&&mode==='move'&&!carry&&['layout','lines'].includes(S.page));
 root.classList.toggle('sdPointing',['box','via','tape','civil'].includes(S.tool)&&!carry&&mode==='move');
 root.dataset.rack=S.page;
 for(const el of $('sdTabs').children)el.classList.toggle('sdCurrent',el.dataset.val===S.page)
}
function syncUI(){
 if(!model||operator)return;
 if(sel&&!S.ids.includes(sel))S.ids=[sel];
 if(!sel||line>=0)S.ids=[];
 S.ids=S.ids.filter(i=>find(i));
 if((walking||inspection||mode!=='move'||carry)&&S.tool!=='select'){S.tool='select';S.measureA=S.cursor=null}
 if(S.linesIndex!==line){S.selectedPoint=0;S.linesIndex=line;S.draft=null}
 const el=$('sdPage'),y=el.scrollTop;
 el.hidden=S.page==='parts';
 syncRibbon();
 if(!el.hidden){
  el.innerHTML=(S.page==='layout'?layoutPage():S.page==='lines'?pipesPage():S.page==='site'?sitePage():reviewPage());
  el.scrollTop=y
 }
 redraw()
}
