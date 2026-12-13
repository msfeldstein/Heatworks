function frameKitFields(run,v){
 const k=v.fit;
 if(!k)return btn('kitBuild','Build out interior','','sdFull sdAccent','Add a structural grid, operating deck, lift and services');
 const f=(i,label,min,max)=>field('work.'+i,run[i],label,min,max,1);
 const idx=(i,label,options)=>'<label><span>'+label+'</span>'+list('work.'+i,run[i],options.map((n,j)=>[j,n]))+'</label>';
 const metre=(i,label,min,max)=>field('kit.'+i,run[i]/10,label,min,max,.1);
 return section('Frame · '+k.bays+' bays',row(btn('kitGrid','Show grid','',S.shopGrid?'sdOn':''),btn('kitRemove','Strip kit'))+
  metre(12,'Bay target · m',4,20)+label('Actual pitch',units(k.grid))+
  idx(14,'Operating floor',['None','Grating','Cast deck'])+metre(13,'Deck level · m',2.5,v.h-5)+
  (k.floor?idx(15,'Lift',['None','Two stops'])+metre(20,'Laydown · m',0,Math.min(v.span-5,25)):'')+
  (k.lift?btn('kitRide','Walk to lift · G','','sdFull','Start on the landing. Press G to ride.'):'' )+
  f(18,'Roof bay · 0 off',0,k.bays)+(k.hatch?idx(19,'Roof hatch',['Fitted','Removed']):'')+
  label('Frame and services',dollars(k.allowance)))+
  section('Building services',f(16,'Ventilation banks',0,16)+label('Online demand',k.ventilationKW+' kW')+
  f(17,'Cable tray tiers',0,5)+f(21,'Conduits',0,8)+label('Tray / conduit',bare(k.cableLength)+' / '+bare(k.conduitLength)+' m')+
  help('One bank adds 15 kW while the block operates. Steel and cost are planning allowances. The floor is cut around machines and lines at deck height.'))
}
function frameKitCommand(k,v){
 if(!inSandbox())return false;
 if(k==='kitSnap'){
  const p=main();if(!p)return true;
  const point=snapGrid(model,p,50);
  if(!point){inform('No fitted hall grid or foundation within 50 m.','warn');return true}
  shiftParts(new V(point.x-p.x,v==='3d'?point.y-p.y:0,point.z-p.z));return true
 }
 const run=siteSettings().runs[S.patch];
 if(run?.[0]!==6)return false;
 switch(k){
 case 'kitBuild':workCommit(S.patch,equipHall(model,run));S.shopGrid=true;syncUI();return true;
 case 'kitRemove':S.shopGrid=false;workCommit(S.patch,run.slice(0,12));return true;
 case 'kitGrid':S.shopGrid=!S.shopGrid;syncUI();markLayer();return true;
 case 'kitRide':{
  const h=houseInfo(run);if(!h.fit?.lift)return true;
  if(inspection)endInspection();if(cutShell)setCut(false);
  walkMode(true);walkPoint.copy(hallLift(h,1.72));trailInfo={level:0};
  angle=Math.PI-h.r*Math.PI/2;elevation=-.09;applyCamera();
  notice('Freight lift · G changes floor · Esc returns to the yard');return true
 }
 }
 return false
}
function useLift(){
 if(!inSandbox()||!walking)return false;
 if(S.lift)return true;
 for(const {v} of shopEntries()){
  if(!v.fit?.lift)continue;
  const pt=hallLift(v),d=Math.hypot(walkPoint.x-pt.x,walkPoint.z-pt.z);
  if(d>2.8)continue;
  const y=walkPoint.y-walkHeight,dest=Math.abs(y-v.fit.y)<1.4?0:v.fit.y;
  if(dest&&Math.abs(y)>1.4)continue;
  S.lift={pt,from:y,dest,start:performance.now(),duration:Math.max(1300,v.fit.y*145)};
  walkKeys.clear();walkHeight=1.72;notice('Lift · '+(dest?'Operating floor':'Ground')+' · '+units(dest));return true
 }
 return false
}
function moveLift(){
 const c=S.lift;
 if(!c)return false;
 const t=clamp((performance.now()-c.start)/c.duration,0,1);
 const h=c.from+(c.dest-c.from)*t*t*(3-2*t);
 trailInfo={level:h};walkPoint.set(c.pt.x,h+1.72,c.pt.z);
 applyCamera();dirty=true;
 if(t>=1){S.lift=null;notice('Lift landing · G changes level · WASD to walk')}
 return true
}
function structureOverlay(){
 if(!S.shopGrid||S.insideShop||S.page!=='site'||S.drag||S.exc||!inSandbox())return '';
 const run=siteSettings().runs[S.patch];if(run?.[0]!==6)return '';
 const v=houseInfo(run),k=v.fit;if(!k)return '';
 let svg='';
 const half=v.span/2-.751,ink='#99e9f5',h=k.floor?k.y:0;
 for(const z of [-half,0,half])svg+=worldLine(shopLocal(v,-v.len/2,z,h),shopLocal(v,v.len/2,z,h),ink,1,'5 5');
 for(let j=0;j<=k.bays;j++){
  const u=-v.len/2+.64+j*k.grid,a=shopLocal(v,u,-half,h),b=shopLocal(v,u,half,h);
  svg+=worldLine(a,b,ink,1,'5 5')+marker(a,ink,3)+marker(b,ink,3);
  if(v.len/k.bays/depthScale(a)>27)svg+=chip(projected(a),'G'+(j+1),ink,-19)
 }
 return svg
}