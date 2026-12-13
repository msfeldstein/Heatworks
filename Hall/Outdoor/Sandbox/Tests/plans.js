{
 clean();
 const {shelf,shelfReady}=studio;
 await shelfReady;
 check(shelf.ready&&!shelf.locked,'library ok');
 const prior=JSON.stringify(model);
 choose('page','layout');sdSelect([2,4,5,10]);choose('planSave');await pause(120);
 check($('sdModal').open,'save prompt');$('sxName').value='Rotor set '+shelf.g;
 const count=shelf.plans.length;await shot(115);choose('planConfirm');await pause(330);
 check(shelf.plans.length===count+1&&shelf.plans[count].links.filter(isShaft).length===3,'saved train');
 const data=await disk.readslot(shelf.slot);
 check(unpackShelf(data).plans.length===count+1&&!unpackShelf(data.replace('Rotor','Truck')),'checksum');
 layout('shelf');await shot(116);
 choose('planPlace',count);check(S.stamp,'placing');
 enter('stamp.rows',2);enter('stamp.dz',20);
 const coords=o=>{for(const t of root.querySelectorAll('[data-coordinate="plan"]'))t.value=o[t.dataset.dim];choose('stampMove')};
 coords({x:-85,y:11,z:-60});choose('stampYaw','1');
 layout('array');await shot(117);choose('stampCommit');
 check(model.parts.length===19&&S.ids.length===8&&validBay(model)&&model.links.filter(isShaft).length===9,'linked array');await shot(118);
 act('undo');check(JSON.stringify(model)===prior,'undo stamp');
 sdSelect([10]);tapKey('c','KeyC',{ctrlKey:true});tapKey('v','KeyV',{ctrlKey:true});
 check(S.stamp&&S.stamp.plan.parts.length===1,'copy part');
 tapKey('r','KeyR');check(S.stamp.turn===1,'keyboard rotate');
 tapKey('Escape','Escape');check(!S.stamp&&JSON.stringify(model)===prior,'cancel');
 sdSelect([10]);choose('page','parts');choose('page','layout');choose('deleteSet');
 check(!find(10),'remove original generator');
 choose('page','plans');choose('planPaste');
 enter('stamp.anchor',0);enter('stamp.target','5-R');
 check(S.stamp.pair&&S.stamp.pair.to===5,'mated generator');
 await shot(119);choose('stampCommit');
 check(model.parts.length===11&&model.links.filter(isShaft).length===3&&solution.solved,'insert aligned generator');
 choose('page','plans');choose('planRemove',count);await pause(150);choose('planConfirm');await pause(340);
 check(shelf.plans.length===count&&model.parts.length===11,'library independent');
 const l=lakeshore();replace(l);const net=s(0);
 for(let i=0;i<4;i++){
  const shifted=layoutPlan(l,{x:-800,y:0,z:5},i);
  check(shifted&&validBay(shifted),'Lakeshore transforms '+i);
  replace(shifted);log('SX lake',i,s(0),s(86));
  check(solution.solved&&Math.abs(net-s(0))<.1,'Lakeshore power '+i)
 }
 await shot(120);clean();
 log('PLANS DONE')
}
