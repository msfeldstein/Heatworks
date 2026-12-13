// Keep at most one generation of machines alive between edits. Scene
// descriptions still go through the regular renderer and motion bindings.
// Any change in pump dispatch, construction details, sockets, cut state,
// shaft neighbors or LOD must invalidate the affected local geometry.
let oldModules=new Map(),activeModules=new Map(),assemblyStamp='';
function beginAssemblyPass(){
 oldModules=activeModules;activeModules=new Map();
 assemblyStamp=JSON.stringify([model.parts.map(o=>[o.id,o.k]),model.cfg,cutShell,inspection?.id,inspection?.section,showHouse])
}
function mountedMachine(p){
 const row=solution?.banks?.get(p.id);
 const signature=JSON.stringify([p,model.links.filter(l=>l[0]===p.id||l[2]===p.id),row?.b?.units,row?.ids]);
 let record=oldModules.get(p.id);
 if(!record||record.stamp!==assemblyStamp||record.signature!==signature){
  record={signature,stamp:assemblyStamp,group:module9(p)}
 }
 oldModules.delete(p.id);
 activeModules.set(p.id,record);
 record.group.visible=true;
 return record.group
}
