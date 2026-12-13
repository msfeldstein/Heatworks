// Height, shade and contour lines come from the same triangles as the yard.
// Keep the backdrop raster in memory for rapid zoom and pan. The live layers
// use metres, independent of screen density, window size and chart scale.
let reliefImage=null,atlasState=null;
const atlasStops=[
 ['River crossing',[503,54,947],[346,11,442]],
 ['Bridge walk',[397,13.96,782.43],[513,15,782.43],1.72],
 ['Dispatch yard',[-683,41,755],[-755,5,659]],
 ['Main street',[681.3,15.7,731],[618,15.8,731]],
 ['Mill green',[529,106,670],[738,8,530]],
 ['Downstream',[412,115,-594],[457,18,312]],
 ['West overlook',[-1725,185,233],[-320,35,-123]],
 ['Switchyard',[118,71,-472],[-4,10,-675]]
];
function buildContours(){
 if(!surveyGrid||reliefImage)return;
 const B=visitBounds,w=1215,h=978,canvas=document.createElement('canvas');
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{alpha:false}),raster=ctx.createImageData(w,h),rgb=raster.data;
 const heights=new Float32Array(w*h);
 const s=(B.east-B.west)/w;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  heights[j*w+i]=fieldHeight(B.west+(i+.5)*s,B.north+(j+.5)*s)
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=i+j*w,v=heights[k],left=heights[k-(i>0?1:0)],up=heights[k-(j>0?w:0)];
  const slope=(left+up-2*v)*.106;
  const line=v>1.8&&(Math.floor(v/20)!==Math.floor(left/20)||Math.floor(v/20)!==Math.floor(up/20));
  const shade=clamp(1-slope,.61,1.42)*(line?.69:1);
  const wet=v<surveyGrid.water,shallow=clamp((v-surveyGrid.water+2.4)*.38,0,1);
  const a=clamp(v*.0042,0,1),b=clamp((v-125)*.003,0,1),c=clamp((v-350)*.01,0,1);
  rgb[k*4]=wet?21+shallow*31:(42+19*a+65*b+67*c)*shade;
  rgb[k*4+1]=wet?83+shallow*49:(83+34*a+24*b+48*c)*shade;
  rgb[k*4+2]=wet?119+shallow*44:(81+14*a+19*b+57*c)*shade;
  rgb[k*4+3]=255
 }
 ctx.putImageData(raster,0,0);reliefImage=canvas
}
function atlasTransform(){
 const st=atlasState,B=visitBounds,canvas=$('sxTopography');
 const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;
 const scale=st.zoom*Math.max(Math.min(w/4060,h/1800),h/3260);
 const width=w/scale,height=h/scale;
 const bounds=(t,a,b,d)=>d>b-a?(a+b)/2:clamp(t,a+.5*d,b-.5*d);
 st.cx=bounds(st.cx,B.west,B.east,width);
 st.cz=bounds(st.cz,B.north,B.south,height);
 const x=v=>(v-st.cx)*scale+w/2,z=v=>(v-st.cz)*scale+h/2;
 return {canvas,w,h,scale,x,z,rect,
  toWorld:(i,j)=>({x:clamp(st.cx+(i-w/2)/scale,B.west,B.east),z:clamp(st.cz+(j-h/2)/scale,B.north,B.south)}),
  at:e=>({x:clamp(st.cx+(e.clientX-rect.left-w/2)/scale,B.west,B.east),z:clamp(st.cz+(e.clientY-rect.top-h/2)/scale,B.north,B.south)})}
}
function drawValleyMap(){
 if(!$('sxTopography')||!atlasState)return;
 const {canvas,w,h,scale:m,x,z}=atlasTransform(),B=visitBounds,state=atlasState;
 if(!w||!h)return;
 const pixels=1.8;
 canvas.width=Math.round(w*pixels);canvas.height=Math.round(h*pixels);
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.scale(pixels,pixels);
 ctx.fillStyle='#0f2430';ctx.fillRect(0,0,w,h);
 if(reliefImage)ctx.drawImage(reliefImage,x(B.west),z(B.north),4050*m,3260*m);
 const line=(u,v,r,s,ink,width)=>{
  ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x(u),z(v));ctx.lineTo(x(r),z(s));ctx.stroke()
 };
 const box=(u,v,a,b,ink)=>{
  ctx.fillStyle=ink;ctx.fillRect(x(u),z(v),a*m,b*m)
 };
 const tag=(text,a,b,ink='#eaf6ed',align='center')=>{
  ctx.font='600 11.5px "Segoe UI"';ctx.textAlign=align;
  ctx.strokeStyle='#0a2636cb';ctx.lineWidth=3.85;ctx.lineJoin='round';ctx.strokeText(text,a,b);
  ctx.fillStyle=ink;ctx.fillText(text,a,b)
 };
 const disc=(u,v,r,ink)=>{
  ctx.fillStyle=ink;ctx.strokeStyle='#122832';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(x(u),z(v),r,0,2*Math.PI);ctx.fill();ctx.stroke()
 };
 box(-1500,-600,1800,1200,'#152f3eaf');
 const pitch=m>.98?25:m>.46?100:200;
 for(let i=-2200;i<1790;i+=pitch)line(i,-1650,i,1610,'#e4f7f417',.76);
 for(let i=-1600;i<1610;i+=pitch)line(-2260,i,1790,i,'#e4f7f417',.76);
 const road=(u,v,r,s,t=1)=>line(u,v,r,s,'#d1cfaaaf',Math.max(t,m*8));
 for(const d of [-1,1]){
  road(-1509,d*606,309,d*606);road(-600+d*905,-606,-600+d*905,606)
 }
 for(const s of [360,435,510,583,660,731])road(593,s,934,s,.66);
 for(const u of [595,788,930])road(u,359,u,774,.66);
 road(-1792,777,1477,777,1.82);road(-1580,-864,-1580,869);road(681,-1278,681,1284,1.24);
 road(-746,606,-746,777);
 line(264,777,570,777,'#ffe2a4',Math.max(2.87,m*13));
 line(-1956,668,204,668,'#161f22',2.823);
 ctx.setLineDash([3.3,3.3]);line(-1956,668,204,668,'#dedbc4',1.38);
 line(-1536,-707,550,-707,'#c3d9f9',.96);ctx.setLineDash([]);
 box(-55,-673,130,58,'#bdcbd1');box(-620,703,145,22,'#bac4b7');
 for(const u of [829,880])box(u-23,497,46,96,'#b9c2c3');
 for(const u of [617,645,708,733,763])for(const v of [435,510,583,660])for(const f of [-1,1]){
   if(v<520||u>681)box(u-6,v-6+f*18,13,12,'#9caea5')
 }
 tag('Milltown',x(788),z(303));
 tag('RIVER ROAD',x(-271),z(777)+16,'#ecdfc3');
 tag('Switchyard',x(0),z(-744));
 tag('Freight',x(-783),z(777)+16);
 ctx.strokeStyle='#83d7c5bd';ctx.lineWidth=1.36;ctx.strokeRect(x(-1500),z(-600),1800*m,1200*m);


 for(const {unit,id} of unitEntries(model)){
  const tint=unitInk(id);
  for(const run of unit.sitePlan?.runs||[]){
   const [k,a,b,c,d]=run;
   if(k===6||[9,10,13,14].includes(k))box(Math.min(a,c),Math.min(b,d),Math.abs(a-c),Math.abs(b-d),k===6?'#7194a7ad':'#455962');
   else line(a,b,c,d,k===1?'#b9bdbc':'#748c91',Math.max(.8,m*(k===1?7:1)))
  }
  for(const p of unit.parts){
   const [a,b]=size(p);
   box(p.x-a*.5,p.z-b*.5,a,b,tint+(id===focusId()?'fa':'b6'))
  }
  if(!unit.parts.length)continue;
  const centerA=layoutBounds(unit.parts).getCenter(new V());
  tag(unit.name,x(centerA.x),z(centerA.z)-Math.max(17,m*62),tint)
 }
 const a=state.point,r=state.start;
 if(a){
  disc(a.x,a.z,5,'#fff1c3');
  if(r){
   line(a.x,a.z,r.x,r.z,'#ffcd70',2);
   disc(r.x,r.z,5,'#ffcd70')
  }
 }
 const eye=walking?walkPoint:cam.position,loc=walking?eye:center;
 const arrow=(x,y,h,t)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(t);
  ctx.beginPath();ctx.moveTo(0,-h);ctx.lineTo(-h*.66,h*.63);ctx.lineTo(0,h*.411);ctx.lineTo(h*.66,h*.63);ctx.closePath();
  ctx.strokeStyle='#0f2533';ctx.lineWidth=2.8;ctx.stroke();ctx.fillStyle='#f2fbfe';ctx.fill();ctx.restore()
 };
 arrow(x(loc.x),z(loc.z),11,-angle);
 arrow(24,24,9,0);tag('N',24,47);
 const dist=[1000,500,250,100,50,25,10,5].find(q=>m*q<116)||5;
 const l=dist*m;
 ctx.fillStyle='#0a202bbf';ctx.fillRect(11,h-34,l+21,26);
 ctx.fillStyle='#eff8fa';ctx.fillRect(21,h-15,l,2);tag(dist+' m',20+l/2,h-19);
 if(!reliefImage)tag('Reading terrain…',w/2,h*.44);
 const out=$('sxSurveyCoord');
 if(out)out.textContent=(state.zoom>.99?Math.round(state.zoom*100)+'%  ·  ':'')+(walking?'Camera':'Orbit centre')+'  '+Math.round(loc.x)+' E   '+Math.round(-loc.z)+' N'
}
function mapProfile(){
 const {start:r,point:a}=atlasState;
 const info=$('sxTerrainPoint'),chart=$('sxReliefProfile');
 chart.hidden=!r||!a;
 if(!a){info.textContent=atlasState.measure?'Click both ends of a terrain section.':'Click the map to set a destination.';return}
 const y=fieldHeight(a.x,a.z);
 const water=surveyGrid?.water||-2.15;
 const xx=Math.round(a.x),zz=Math.round(-a.z);
 info.textContent=xx+' E   '+zz+' N   ·   '+(y<water?'River  ·  '+(water-y).toFixed(1)+' m depth':y.toFixed(1)+' m grade');
 if(!r)return;
 const dist=Math.hypot(a.x-r.x,a.z-r.z),n=Math.max(81,Math.min(1296,Math.round(dist/2)));
 const values=Array.from({length:n+1},(_,i)=>fieldHeight(r.x+(a.x-r.x)*i/n,r.z+(a.z-r.z)*i/n));
 const min=Math.floor(Math.min(-4,...values)),max=Math.ceil(Math.max(12,...values));
 const yAt=t=>59-(t-min)*48/(max-min);
 const xAt=j=>48+627*j/n;
 const pts=values.map((t,i)=>xAt(i).toFixed(2)+','+yAt(t).toFixed(2)).join(' ');
 const rows=[max,0].map(h=>'<text x="40" y="'+(yAt(h)+3)+'" text-anchor="end">'+h+' m</text><path d="M48 '+yAt(h)+' H675" stroke="#9cc5c461"/>').join('');
 const dy=y-values[0],eq=dist?100*dy/dist:0;
 chart.innerHTML='<svg viewBox="0 0 682 65"><path fill="#417070" stroke="#98dfbf" d="M48 59 L'+pts+' L675 59 Z"/>'+rows+'</svg>';
 info.textContent=dist.toFixed(1)+' m run   ·   '+(dy>0?'+':'')+dy.toFixed(1)+' m rise   ·   '+eq.toFixed(1)+'% mean grade'
}
function atlasZoom(f,e){
 const st=atlasState,t=atlasTransform();
 const p=e?t.at(e):null;
 st.zoom=clamp(st.zoom*f,1,36);
 if(p){
  const next=atlasTransform().at(e);
  st.cx+=p.x-next.x;st.cz+=p.z-next.z
 }
 drawValleyMap()
}
function visitSetup(eye,at,height=0){
 if($('sdModal').open)$('sdModal').close();
 if(inspection)endInspection();if(cutShell)setCut(false);
 if(walking)walkMode(false);
 if(cam.isOrthographicCamera)projectionMode(false);
 const d=new V(...eye).sub(new V(...at));
 if(height>0){walkMode(true);walkHeight=height;walkPoint.set(...eye)}
 center.set(...at);range=clamp(d.length(),.86,6500);
 angle=Math.atan2(d.x,d.z);elevation=clamp(Math.asin(d.y/Math.max(.1,d.length())),-1.46,1.55);
 applyCamera();syncUI();markLayer();atlasState.visit=cam.position.clone()
}
function travelKey(e,k,comb){
 if(!inSandbox()||comb||S.stamp||carry||S.drag||S.bench||S.datum)return false;
 if(k==='n'&&!e.altKey&&!S.sheet&&mode==='move'){
  if(!e.repeat){walkKeys.clear();openAtlas()}return true
 }
 if(walking&&surveyGrid&&['q','e','shift','a','w','d','s',' '].includes(k)){
  if(k===' '){walkHeight=1.72;applyCamera()}else walkKeys.add(k);
  return true
 }
 return false
}

function atlasCommand(k,v){
 if(k==='atlas'){openAtlas();return true}
 if(!atlasState||!k.startsWith('atlas'))return false;
 const st=atlasState;
 if(k==='atlasWind'){
  S.wind=((S.wind||0)+1)%windSettings.length;driftAir();
  root.querySelector('[data-sd="atlasWind"]').textContent='Drift · '+windSettings[S.wind][0];return true
 }
 if(k==='atlasStop'){
  const [,eye,at,h]=atlasStops[+v];
  visitSetup(eye,at,h);return true
 }
 if(k==='atlasReset'){
  st.cx=-235;st.cz=-20;st.zoom=1;drawValleyMap();return true
 }
 if(k==='atlasZoom'){atlasZoom(+v);return true}
 if(k==='atlasMeasure'){
  st.measure=!st.measure;st.start=st.point=null;
  const b=root.querySelector('[data-sd="atlasMeasure"]');
  b.classList.toggle('sdOn',st.measure);b.textContent=st.measure?'End profile':'Profile';
  drawValleyMap();mapProfile();
  if(st.measure)$('sxTerrainPoint').textContent='Click the two ends of a terrain section.';
  return true
 }
 if(k==='atlasReturn'){
  const {eye,at,h,ortho}=st.home;
  visitSetup(eye,at,h);if(ortho)projectionMode(true);return true
 }
 if(k==='atlasGo'){
  const p=st.point;
  if(!p){$('sxTerrainPoint').textContent='Choose a destination on the map first.';return true}
  const y=travelHeight(p.x,p.z,true),f=v==='walk'?1.72:v==='drone'?45:0;
  const yaw=angle;
  if(f){
   visitSetup([p.x,y+f,p.z],[p.x-190*Math.sin(yaw),y+(f>2?-42:1),p.z-190*Math.cos(yaw)],f)
  }else visitSetup([p.x+118*Math.sin(yaw),y+112,p.z+118*Math.cos(yaw)],[p.x,y+3,p.z]);
  return true
 }
 return false
}
function openAtlas(){
 if(S.stamp||S.drag||S.bench||S.datum||carry){inform('Finish the current placement first.','warn');return}
 walkKeys.clear();
 const home={eye:cam.position.toArray(),at:walking?cam.position.clone().addScaledVector(cam.getWorldDirection(new V()),25).toArray():center.toArray(),h:walking?walkHeight:0,ortho:cam.isOrthographicCamera};
 if(!atlasState)atlasState={cx:-235,cz:-20,zoom:1,home};
 const st=atlasState;
 if(!walking&&center.x>=-1500&&center.x<=300&&Math.abs(center.z)<600&&!(st.visit&&st.visit.distanceTo(cam.position)<.05))st.home=home;
 st.measure=false;st.start=null;
 const side=atlasStops.map(([title],i)=>btn('atlasStop',title,i)).join('');
 const main='<div class="sxAtlasView"><div class="sxAtlasCanvas"><canvas id="sxTopography" aria-label="Valley elevation and station map"></canvas>'+
  '<div class="sxMapTools">'+btn('atlasZoom','+','1.65')+btn('atlasZoom','−','0.60606')+btn('atlasReset','Fit')+btn('atlasMeasure','Profile')+'</div>'+
  '<div id="sxSurveyCoord"></div></div><div id="sxReliefProfile" hidden></div>'+
  '<div class="sxMapRead"><div id="sxTerrainPoint"></div>'+btn('atlasGo','Orbit','orbit','sdAccent')+btn('atlasGo','Walk','walk')+btn('atlasGo','Drone','drone')+'</div></div>';
 modal('Valley survey','<div class="sxAtlas">'+main+'<div class="sxPlaces">'+label('Landmarks','')+side+
  btn('atlasWind','Drift · '+windSettings[S.wind||0][0],'','','Plume drift only. Does not change engineering weather.')+btn('atlasReturn','Back to plant','','sdAccent')+'</div></div>'+
  '<div class="sxAtlasNote">Click to pin a place. Drag to pan. Scroll to zoom. Contours every 20 m. Heights relative to plant grade.</div>'+
  '<div class="sxAtlasNote">On foot or flying, drag to look. WASD moves. Shift speeds up. Q lowers, E raises and Space lands. Press N for the map.</div>','Outdoor Works   /   01');
 const canvas=$('sxTopography');
 let drag=null;
 canvas.onwheel=e=>{e.preventDefault();atlasZoom(Math.exp(-clamp(e.deltaY,-260,260)*.0026),e)};
 canvas.onpointerdown=e=>{
  e.preventDefault();e.stopPropagation();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:st.cx,cz:st.cz,scale:atlasTransform().scale};
  if(e.pointerId>0)try{canvas.setPointerCapture(e.pointerId)}catch{}
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=(e.clientX-drag.x),dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>3)drag.moved=true;
  if(drag.moved){
   st.cx=drag.cx-dx/drag.scale;st.cz=drag.cz-dy/drag.scale;drawValleyMap()
  }
 };
 canvas.onpointercancel=()=>{drag=null};
 canvas.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  if(!drag.moved){
   const point=atlasTransform().at(e);
   if(st.measure&&st.point&&!st.start)st.start=st.point;else st.start=null;
   st.point=point;mapProfile();drawValleyMap()
  }
  drag=null
 };
 const build=()=>{
  if(!canvas.isConnected)return;
  buildContours();drawValleyMap();mapProfile()
 };
 const observer=new ResizeObserver(()=>drawValleyMap());
 observer.observe(canvas);
 $('sdModal').addEventListener('close',()=>observer.disconnect(),{once:true});
 build();if(!surveyGrid)readSurvey().then(build)
}