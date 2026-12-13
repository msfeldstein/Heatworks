const pdDialog=document.createElement('dialog');
pdDialog.id='processY';pdDialog.setAttribute('aria-label','Plant process schematic');document.body.append(pdDialog);
let pdState=null,pdKey='';
function openProcess(){
 if(!active||pdDialog.open||files.open||$('diagrams').open||grab)return;
 if(walking)walkKeys.clear();
 const snap=processData();
 const key=JSON.stringify([model.name,model.cfg.qty,model.parts.map(p=>[p.k,p.id]),model.links]);
 const initial=sel&&find(sel)?{node:sel}:line>=0&&model.links[line]?{edge:line}:null;
 pdState=processView(pdDialog,snap,item=>{
  if(walking)walkMode(false);
  if(cutShell)setCut(false);
  if(showHouse)houseMode(false);
  if(item.node!=null){const p=find(item.node);choosePart(p.id);aim(p)}
  else{
   const l=model.links[item.edge];if(!l)return;
   act('line-'+item.edge);fitParts([find(l[0]),find(l[2])]);
   if(item.fit!=null){studio.command('pipeTab','items');studio.command('itemLook',String(item.fit))}
  }
 },initial,key===pdKey?pdState?.positions:null);
 pdKey=key
}
$('processButtonY').onclick=openProcess;
