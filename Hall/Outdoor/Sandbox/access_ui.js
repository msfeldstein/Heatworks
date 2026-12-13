function accessTools(){
 if(!inSandbox())return '';
 const count=raisedWorks(model).length;
 return section('Elevated works · '+count,row(...[16,17].map(k=>btn('brush',siteKinds[k].name,k,S.tool==='civil'&&S.brush===k?'sdOn':'')))+
  row(...[18,19].map(k=>btn('brush',siteKinds[k].name,k,S.tool==='civil'&&S.brush===k?'sdOn':'')))+
  (S.tool==='civil'&&accessKind(S.brush)?
   help(['Drag a centerline in any direction. Match both ends to landings.',
    'Drag from the lower to the upper end. Adjust either elevation after placement.',
    'Drag opposite corners. Join a walk or flight at an edge for a gate.',
    'Drag along X or Z. Assign existing lines to the rack after placement.'][S.brush-16])+btn('endBrush','Done drawing · Esc','','sdFull'):
   help('Draw a walk or stair to the edge of a deck. Endpoints snap to nearby landings.'))
 )
}
function accessFields(i,v,run){
 const number=(j,name,min,max)=>field('elev.'+j,run[j]/10,name,min,max,.1);
 const pick=(j,name,listA)=>'<label><span>'+name+'</span>'+list('work.'+j,run[j],listA.map((q,n)=>[n,q]))+'</label>';
 const support=field('work.8',v.pitch,'Bay spacing · m',3,16,1);
 const m=v.rack?'Bottom beam':'Elevation';
 const dims=(v.stair?row(number(5,'Start · m',0,45),number(6,'End · m',0,45)):number(6,m+' · m',1,45))+
  (!v.deck?number(7,'Width · m',1,v.rack?15:5.5):'')+
  (v.stair?mk('Rise / tread',fmt(Math.abs(v.rise)*1000/v.count,0)+' / '+fmt(1000*v.tread,0)+' mm')+
   mk('Flights',v.flights+'  ·  '+v.count+' steps'):support);
 const coating=pick(10,'Finish',['Grey · gold rail','Galvanized','Teal · gold rail','Blue · tread plate']);
 const guard=v.rack?field('work.9',v.rails,'Levels · 2.5 m pitch',1,4,1):pick(9,'Railings',v.deck?['Full perimeter','X sides','Z sides','None']:['Both','Side A','Side B','None']);
 const tally=mk('Frame steel',fmt(v.steelKg/1000,1)+' t')+mk('Steelwork',dollars(v.framing))+
  mk('Floor stock',dollars(v.floor))+mk('Footings',dollars(v.footings))+mk('Fittings',dollars(v.fittings));
 const warnings=accessProblems(model,solution.paths).filter(r=>r.idx===i);
 const note=warnings.length?warnings.slice(0,3).map(c=>'<p class="sdWarn">'+txt(c.label)+'</p>').join(''):mk(v.rack?'Equipment screen':'Walking clearance','Clear','sdPass');
 const buttons=v.rack?rackControls(v):row(btn('deckVisit','Walk here',i,'sdAccent'),btn('deckLook','Look along',i));
 return buttons+dims+guard+coating+note+tally+
  help('Screening estimates only. Bracing, fabrication and labor are game allowances. A clear screen does not establish structural capacity.')
}
function accessField(j,raw){
 const i=S.patch;
 const run=siteSettings().runs[i]?.slice();
 if(!run||!accessKind(run[0])||![5,6,7].includes(j))return;
 run[j]=Math.round(+raw*10);
 if(j===6&&run[0]!==17)run[5]=run[6];
 workCommit(i,run)
}
function accessVisit(i,look){
 const raw=siteSettings().runs[i];
 if(!raw||!accessKind(raw[0]))return;
 const v=accessInfo(raw);
 if(v.rack)return;
 if(walking)walkMode(false);
 if(inspection)endInspection();
 projectionMode(false);setTool('select');S.patch=-1;S.insideShop=false;
 const u=look?-v.len*.5-3:-v.len*.5+.243;
 const y=accessLevel(v,u);
 const start=accessLocal(v,u,0,y+(look?3.2:1.72));
 angle=Math.atan2(-v.ux,-v.uz);
 if(look){
  center.copy(accessLocal(v,.18*v.len,0,accessLevel(v,.18*v.len)+.53));
  range=start.distanceTo(center);
  elevation=Math.asin((start.y-center.y)/range)
 }else{
  walkMode(true);trailInfo={level:y};walkPoint.copy(start);
  angle=Math.atan2(-v.ux,-v.uz);elevation=v.stair?-v.slope+.044:.074
 }
 applyCamera();syncUI();markLayer()
}
function accessSnap(k,from,to){
 const works=raisedWorks(model);
 const landing=p=>{
  let best=null,dist=3.4;
  const tryAt=(x,z,h)=>{
   const d=Math.hypot(x-p.x,z-p.z);if(d>=dist)return;
   best={x:Math.round(x),z:Math.round(z),h};dist=d
  };
  for(const v of works){
   if(v.rack)continue;
   if(v.deck){
    const x=clamp(p.x,v.x-v.w/2,v.x+v.w/2),z=clamp(p.z,v.z-v.depth/2,v.z+v.depth/2);
    for(const f of [-1,1]){
     tryAt(v.x+f*v.w/2,z,v.h);
     tryAt(x,v.z+f*v.depth/2,v.h)
    }
   }else{tryAt(v.a,v.b,v.low);tryAt(v.c,v.d,v.h)}
  }
  return best
 };
 if(k>=18||!snap)return accessPatch(k,from,to);
 const a=landing(from),b=landing(to);
 const raw=accessPatch(k,a||from,b||to);
 if(k===16&& (a||b))raw[5]=raw[6]=Math.round((a||b).h*10);
 if(k===17){
  if(a)raw[5]=Math.round(a.h*10);
  if(b)raw[6]=Math.round(b.h*10);
  if(!b&&a)raw[6]=0
 }
 return raw
}
function accessGhost(v,ink,cuts=false){
 const contour=side=>{
  const left=-v.len*.5,right=v.len*.5;
  const high=v.rack?(v.rails-1)*2.5:0;
  return [accessLocal(v,left,side*v.span*.5,v.low+high),accessLocal(v,right,side*v.span*.5,v.h+high)]
 };
 const a=contour(-1),b=contour(1),points=[a[0],a[1],b[1],b[0]];
 let svg='';
 for(let j=0;j<4;j++){
  const p=points[j],q=points[(j+1)%4],low=p.clone().setY(.14);
  svg+=worldLine(p,q,ink,2.2)+worldLine(p,low,ink,1.3,'4 4');
  svg+=worldLine(low,q.clone().setY(.14),ink,.9,'3 6')
 }
 if(v.stair)for(const f of accessSteps(v))if(f.n){
  for(let q=0;q<f.n;q+=3){
   const n=f.x+q*v.tread,y=accessLevel(v,n);
   svg+=worldLine(accessLocal(v,n,-v.span/2,y),accessLocal(v,n,v.span/2,y),ink,1.44)
  }
 }
 const pp=projected(new V(v.x,(v.low+v.h)/2,v.z));
 if(pp)svg+=chip(pp,v.opt.name+'  ·  '+fmt(v.len,1)+' m  ·  '+fmt(v.h,1)+' m high  ·  '+dollars(v.cost),ink,-28);
 return svg
}
