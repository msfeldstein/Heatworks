const siteSettings=()=>model.sitePlan||{auto:true,props:true,runs:[]};
function patchLabel(v){
 return v.pad?v.w+' × '+v.depth+' m':fmt(v.length,0)+' m'
}
function sitePage(){
 const plan=siteSettings(),items=plan.runs.map(patchInfo);
 const conflicts=siteConflicts(model,solution.paths);
 const equipment=section('Automatic site',row(btn('apron','Base works','',plan.auto?'sdOn':''),btn('props','Crew','',plan.props?'sdOn':''))+
  help('Includes an apron and two service roads around the machinery. Hide base works to start with grass.'));
 const brushes=section('Site work',row(btn('bearing','Plan','plan'),btn('bearing','Isometric','iso'))+
  '<div class="sdBrushes">'+siteKinds.map((v,i)=>btn('brush','<b>'+v.name+'</b><small>$'+v.rate+'/'+v.unit+'</small>',i,
    S.tool==='civil'&&S.brush===i?'sdOn':'' )).join('')+'</div>'+
  (S.tool==='civil'?btn('endBrush','Done drawing · Esc','','sdFull sdAccent'):'')+
  help('Pick a tool and drag on the ground. Lines follow the longer axis on a 1 m grid. Each placement is a separate cost estimate, including overlaps.'));
 return equipment+brushes+
  section('Allowances · '+items.length,mk('Site extras',dollars(civilCost(model)))+
   items.map((v,i)=>row(btn('selectWork',v.opt.name+' · '+patchLabel(v),i,'sdGrow '+(S.patch===i?'sdOn':'')),btn('dropWork','×',i,'','Remove site element'))).join(''))+
  section('Access · '+conflicts.length,conflicts.length?conflicts.slice(0,16).map((o,i)=>btn('access',txt(o.label),i,'sdFull sdDanger')).join(''):
   help('No obstructions detected on hand-drawn lanes. Roads screen 4.8 m of clear height. Machine envelopes and piping are checked, excluding foundations and posts.'))
}
function changeSite(f,msg){
 edit(()=>{model.sitePlan??={auto:true,props:true,runs:[]};f(model.sitePlan)},msg,true)
}
function siteAction(k,v){
 const i=+v;
 switch(k){
 case 'apron':changeSite(p=>p.auto=!p.auto,'Base works revised');break;
 case 'props':changeSite(p=>p.props=!p.props,'Crew visibility updated');break;
 case 'brush':
  if(walking)walkMode(false);if(inspection)endInspection();
  if(cutShell)setCut(false);
  if(elevation<.12)setView('iso');
  S.patch=-1;
  if(S.tool==='civil'&&S.brush===i)setTool('select');
  else{S.brush=i;setTool('civil')}
  syncUI();break;
 case 'endBrush':setTool('select');syncUI();break;
 case 'selectWork':{
  S.patch=i;const p=patchInfo(siteSettings().runs[i]);
  setTool('select');moveView(new V(p.x,0,p.z),Math.max(12,Math.max(p.w,p.depth)*1.9));syncUI();break
 }
 case 'dropWork':S.patch=-1;changeSite(p=>p.runs.splice(i,1),'Removed site work');break;
 case 'access':{
  const issue=siteConflicts(model,solution.paths)[i];
  if(issue){S.patch=issue.idx;moveView(issue.point,29);inform(issue.label,'warn');syncUI()}
  break
 }
 default:return false
 }
 return true
}
function siteCursor(e){
 const pos=onPlane(e,0);if(!pos)return null;
 pos.x=Math.round(pos.x);pos.z=Math.round(pos.z);return pos
}
function startBrush(e){
 const a=siteCursor(e);
 e.stopPropagation();e.preventDefault();if(!a)return;
 S.drag={pointer:e.pointerId,kind:'civil',a,start:stagePoint(e)};
 if(e.isTrusted)root.setPointerCapture(e.pointerId);markLayer()
}
function extendBrush(e,g){
 const b=siteCursor(e);
 if(b){g.patch=sitePatch(S.brush,g.a,b);S.cursor=b}
 markLayer()
}
function commitBrush(g){
 if(!g.patch)return;
 const v=patchInfo(g.patch);
 if(siteSettings().runs.length>=240){inform('This layout already has 240 site elements.','warn');return}
 if(!v.valid){inform('Keep the whole footprint in the plot. Lines need 2 m of length.','warn');return}
 S.patch=-1;
 changeSite(p=>p.runs.push(g.patch),v.opt.name+' · '+patchLabel(v)+' · '+dollars(v.cost))
}
function siteLayer(){
 if(S.page!=='site')return '';
 const raw=S.drag?.patch||siteSettings().runs[S.patch];
 let svg='';
 if(raw){
  const v=patchInfo(raw),c=v.valid?v.opt.color:'#ff8869';
  const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>new V(v.x+a*v.w/2,.12,v.z+b*v.depth/2));
  const projectedPoints=pts.map(projected);
  if(projectedPoints.every(Boolean))svg+='<polygon points="'+projectedPoints.map(a=>a.join(',')).join(' ')+'" stroke="'+c+'" stroke-width="2" fill="'+c+'" fill-opacity=".28"/>';
  svg+=chip(projected(new V(v.x,.3,v.z)),v.opt.name+'  ·  '+patchLabel(v)+'  ·  '+dollars(v.cost),c,-15)
 }
 if(S.tool==='civil'&&S.cursor)svg+=marker(S.cursor,'#fcde86',6);
 return svg
}
