function cellInspector(p){
 if(!inSandbox()||p.k!=='wet')return '';
 let html=cap('Mechanical draft layout');
 if(!p.modules)return html+btn('cellEnable','Design a cell bank','','sdFull')+
   help('Build rows of individually sized fan bays. The physical count sets heat rejection capacity, footprint and cost.');
 const a=cellSettings(p),duty=solution.solved?s(5):NaN;
 html+=field('bank9.wide',a.wide,'Fans per row',1,14,1)+field('bank9.deep',a.deep,'Parallel rows',1,8,1)+
   list('bank9.control',a.control,[[0,'Distribute · VFD'],[1,'Stage · VFD'],[2,'Stage · fixed speed']])+
   mk('Physical cells',a.n)+mk('Per cell',fmt(a.perCell,2)+' MWt')+mk('Available',fmt(a.duty,1)+' MWt')+
   mk('Installed fans',fmt(a.kw,0)+' kW')+mk('Field installation',dollars(a.price))+
   (Number.isFinite(duty)?mk('Total cooling',dollars(s(35)*1e6))+mk('Required heat',fmt(duty,2)+' MWt')+
   mk('One column lost',fmt(a.duty-a.deep*a.perCell-duty,1)+' MWt left',a.duty-a.deep*a.perCell<duty?'sdWarn':'sdPass'):'')+
   row(btn('cellSize','Fit duty',0),btn('cellSize','Spare column',1))+
   btn('cellDisable','Return to standard bank','','sdFull')+
   help('Each F number controls a column across all rows. Fit duty reserves 3% capacity and restores all drives. A tight condenser approach or hot day reduces available duty.');
 return '<div class="sxPower">'+html+'</div>'
}
function changeCell(k,v){
 const p=main();if(!p||p.k!=='wet'||!inSandbox())return;
 let q=clone(p);
 if(k==='fit'){
  const requested=solution.solved?s(5):hxDesignDuty();
  q=fitCoolingCells(p,requested,!!+v);
  if(!q){inform('No clear footprint for this rating here. Move the bank or size it manually.','warn');return}
 }else if(k==='disable'){
  delete q.modules;delete q.fanOff;q.cells=true
 }else{
  q.cells=true;
  q.modules=cellSpec(p);
  if(k==='enable'){
   const mw=solution.solved?s(5):hxDesignDuty();
   const ref=fitCoolingCells(p,mw,false);
   if(ref)q=ref;else q.modules={wide:4,deep:1}
  }else q.modules[k]=+v;
  if(q.fanOff)q.fanOff&=(1<<q.modules.wide)-1
 }
 if(p.fixed&&dims(p).join()!==dims(q).join()||!insideSite(q)||!validTower(q)){
  inform(p.fixed?'Unlock the fan bank in Index before resizing.':'The bank extends beyond the plot.','warn');display('',true);return
 }
 edit(()=>{delete p.modules;delete p.fanOff;Object.assign(p,q)},'Cooling layout updated',true);
 if(inspection)frameEquipment(p);
 if(solution.faults.length)inform(solution.faults[0].msg,'warn');else $('sdStatus').hidden=true
}
function cellAction(k,v){
 if(k==='cellEnable'||k==='cellDisable'||k==='cellSize'){
  changeCell(k==='cellSize'?'fit':k==='cellEnable'?'enable':'disable',v);return true
 }
 return false
}
